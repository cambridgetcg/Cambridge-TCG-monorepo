import { Prisma } from "@prisma/client";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import prisma from "~/db.server";
import {
  type BillingRail,
  getBillingPageData,
  getMerchantPlanSummary,
  processDueUsageCharges,
  requirePlanFeature,
  syncMerchantSubscription,
} from "~/lib/billing.server";
import { ensureMerchant, findConnection, setRunning } from "~/lib/merchant.server";
import { Money } from "~/lib/money";
import type { OrderFacts, RefundFacts } from "~/lib/order-facts";
import { recordOrder } from "~/lib/record-order.server";
import { recordRefund } from "~/lib/refunds.server";
import { deleteTier, resolveTier } from "~/lib/tiers.server";
import {
  activeVipPassForCustomer,
  createVipPassProductRecord,
  expireDueVipPassGrants,
  getMembershipsPageData,
  proxyVipPassForBuyer,
  setVipPassProductActive,
} from "~/lib/vip-pass.server";
import { hasTestDatabase, resetDatabase } from "./helpers/database";

const SHOP = "sprint1-billing.myshopify.com";
const BUYER = "8101";
const PASS_PRODUCT_GID = "gid://shopify/Product/99001";
const PASS_VARIANT_GID = "gid://shopify/ProductVariant/99001";
const PASS_LINE_ITEM_GID = "gid://shopify/LineItem/99001";
const ORDER_GID = "gid://shopify/Order/99001";
const REFUND_GID = "gid://shopify/Refund/99001";
const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date();

async function seedShop() {
  await ensureMerchant({ shop: SHOP, name: "Sprint 1 Shop", currency: "GBP", timezone: "Europe/London", now: new Date(NOW.getTime() - 30 * DAY) });
  const conn = await findConnection(SHOP);
  if (!conn) throw new Error("no connection");
  const bronze = await prisma.tier.create({
    data: { merchantId: conn.merchantId, name: "Bronze", minSpend: new Prisma.Decimal("0"), cashbackPercent: new Prisma.Decimal("5.00"), position: 0 },
  });
  const gold = await prisma.tier.create({
    data: { merchantId: conn.merchantId, name: "Gold", minSpend: new Prisma.Decimal("500"), cashbackPercent: new Prisma.Decimal("10.00"), position: 1 },
  });
  expect(await setRunning(conn.merchantId, true)).toEqual({ ok: true });
  return { conn: { ...conn, running: true }, bronze, gold };
}

function passOrderFacts(price = "49.00", paidAt = NOW): OrderFacts {
  const zero = { amount: new Money("0"), shopAmount: new Money("0") };
  const total = { amount: new Money(price), shopAmount: new Money(price) };
  return {
    externalOrderId: ORDER_GID,
    name: "#9901",
    externalCustomerId: BUYER,
    currency: "GBP",
    shopCurrency: "GBP",
    test: false,
    cancelledAt: null,
    orderedAt: paidAt,
    paidAt,
    financialStatus: "PAID",
    total,
    // VIP Pass SKU is excluded from cashback base & tier spend like a gift card.
    productValue: zero,
    storeCreditUsed: zero,
    giftCardUsed: zero,
    refundedProductValue: zero,
    refunds: [],
    vipPassPurchases: [
      {
        externalProductId: PASS_PRODUCT_GID,
        externalLineItemId: PASS_LINE_ITEM_GID,
        grossAmount: new Money(price),
        currency: "GBP",
      },
    ],
  };
}

describe.skipIf(!hasTestDatabase)("Sprint 1 billing and Paid VIP Passes on Postgres", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("defaults to Free (6% fee), syncs Growth/Pro subscriptions, gates features, and falls back to Free on cancellation", async () => {
    const { conn } = await seedShop();

    const freeSummary = await getMerchantPlanSummary(conn.merchantId, prisma, NOW);
    expect(freeSummary).toMatchObject({ planKey: "free", status: "active", membershipFeeBps: 600, membershipFeePercentLabel: "6%" });
    await expect(requirePlanFeature(conn.merchantId, "core_cashback")).resolves.toMatchObject({ allowed: true, currentPlan: "free" });
    await expect(requirePlanFeature(conn.merchantId, "weekly_missions")).resolves.toMatchObject({ allowed: false, requiredPlan: "growth" });
    await expect(requirePlanFeature(conn.merchantId, "white_label_widget")).resolves.toMatchObject({ allowed: false, requiredPlan: "pro" });

    const growth = await syncMerchantSubscription(
      conn.merchantId,
      {
        planKey: "growth",
        status: "active",
        billingInterval: "monthly",
        shopifySubscriptionId: "gid://shopify/AppSubscription/101",
        shopifyUsageLineItemId: "gid://shopify/AppSubscriptionLineItem/101",
        usageCappedAmount: "500.00",
        usageCurrency: "USD",
        currentPeriodEndsAt: new Date(NOW.getTime() + 30 * DAY),
      },
      prisma,
      NOW,
    );
    expect(growth).toMatchObject({ planKey: "growth", status: "active", membershipFeeBps: 300, usageCappedAmount: "500.00" });
    await expect(requirePlanFeature(conn.merchantId, "weekly_missions")).resolves.toMatchObject({ allowed: true, currentPlan: "growth" });
    await expect(requirePlanFeature(conn.merchantId, "white_label_widget")).resolves.toMatchObject({ allowed: false, requiredPlan: "pro" });

    const cancelled = await syncMerchantSubscription(
      conn.merchantId,
      {
        planKey: "growth",
        status: "cancelled",
        billingInterval: null,
        shopifySubscriptionId: null,
        shopifyUsageLineItemId: null,
        usageCappedAmount: null,
        usageCurrency: null,
        currentPeriodEndsAt: null,
      },
      prisma,
      NOW,
    );
    expect(cancelled).toMatchObject({ planKey: "free", status: "cancelled", membershipFeeBps: 600 });
  });

  it("grants a VIP Pass on paid order, protects the linked tier from deletion, bills after 24 h grace, and expires on schedule", async () => {
    const { conn, bronze, gold } = await seedShop();
    await syncMerchantSubscription(
      conn.merchantId,
      {
        planKey: "growth",
        status: "active",
        billingInterval: "monthly",
        shopifySubscriptionId: "gid://shopify/AppSubscription/202",
        shopifyUsageLineItemId: "gid://shopify/AppSubscriptionLineItem/202",
        usageCappedAmount: "500.00",
        usageCurrency: "GBP",
        currentPeriodEndsAt: new Date(NOW.getTime() + 30 * DAY),
      },
      prisma,
      NOW,
    );

    const passProduct = await createVipPassProductRecord(conn.merchantId, {
      tierId: gold.id,
      externalProductId: PASS_PRODUCT_GID,
      externalVariantId: PASS_VARIANT_GID,
      productHandle: "gold-vip-pass",
      title: "Gold VIP Pass",
      price: "49.00",
      currency: "GBP",
      durationDays: 30,
    });

    // Tier linked to a VIP Pass cannot be deleted.
    await expect(deleteTier(conn.merchantId, gold.id)).resolves.toEqual({ ok: false, reason: "linked_vip_pass" });

    // Paid order grants the pass immediately, promotes the £0-spend buyer to Gold, and queues a 3% usage fee (£1.47) after 24 h grace.
    const recorded = await recordOrder(conn, passOrderFacts("49.00", NOW), "live");
    expect(recorded).toMatchObject({ status: "recorded", payoutId: null, noCashback: "nothing_to_pay_on" });
    if (recorded.status !== "recorded") throw new Error("expected recorded");

    const buyerRow = await prisma.customer.findUniqueOrThrow({ where: { id: recorded.customerId } });
    expect(buyerRow.tierId).toBe(gold.id);

    // resolveTier preserves Gold while the VIP Pass is active even though 12-month spend is £0.
    await resolveTier(recorded.customerId, { now: NOW });
    expect((await prisma.customer.findUniqueOrThrow({ where: { id: recorded.customerId } })).tierId).toBe(gold.id);

    // Proxy and admin page loaders expose the active pass and usage stats.
    const proxy = await proxyVipPassForBuyer(conn.merchantId, recorded.customerId, [bronze, gold], NOW);
    expect(proxy).toMatchObject({
      active: true,
      tierName: "Gold",
      availableOffer: { title: "Gold VIP Pass", price: "49.00", currency: "GBP", productHandle: "gold-vip-pass" },
    });
    const membershipsPage = await getMembershipsPageData(conn.merchantId, NOW);
    expect(membershipsPage.summary).toMatchObject({ activeHolders: 1, gross30d: "49.00", feeEstimate30d: "1.47", currency: "GBP" });
    const billingPage = await getBillingPageData(conn.merchantId, NOW);
    expect(billingPage.usageThisCycle).toMatchObject({ passSalesCount: 1, grossAmount: "49.00", feeAmount: "1.47" });

    // Inside the 24 h grace window, nothing is billed yet.
    const rail: BillingRail = {
      recordUsageCharge: vi.fn<BillingRail["recordUsageCharge"]>(async () => ({
        outcome: "recorded",
        usageRecordId: "gid://shopify/AppUsageRecord/701",
      })),
    };
    const earlyRun = await processDueUsageCharges(async () => ({ rail }), { now: new Date(NOW.getTime() + 12 * 60 * 60 * 1000) });
    expect(earlyRun.recorded).toBe(0);
    expect(rail.recordUsageCharge).not.toHaveBeenCalled();

    // After 24 h, the usage charge is sent once with deterministic idempotencyKey.
    const afterGrace = new Date(NOW.getTime() + 25 * 60 * 60 * 1000);
    const dueRun = await processDueUsageCharges(async () => ({ rail }), { now: afterGrace });
    expect(dueRun).toMatchObject({ recorded: 1, waived: 0, needsLook: 0, problems: 0 });
    expect(rail.recordUsageCharge).toHaveBeenCalledTimes(1);
    const repeatRun = await processDueUsageCharges(async () => ({ rail }), { now: afterGrace });
    expect(repeatRun.recorded).toBe(0);

    // After 30 days, expireDueVipPassGrants expires the grant and resolveTier returns the buyer to Bronze.
    const afterExpiry = new Date(NOW.getTime() + 31 * DAY);
    const expiredCustomers = await expireDueVipPassGrants(afterExpiry);
    expect(expiredCustomers).toEqual([recorded.customerId]);
    await expect(activeVipPassForCustomer(conn.merchantId, recorded.customerId, [bronze, gold], afterExpiry)).resolves.toBeNull();
    await resolveTier(recorded.customerId, { now: afterExpiry });
    expect((await prisma.customer.findUniqueOrThrow({ where: { id: recorded.customerId } })).tierId).toBe(bronze.id);

    // Archiving the product toggles active cleanly.
    await expect(setVipPassProductActive(conn.merchantId, passProduct.id, false)).resolves.toBe(true);
    await expect(proxyVipPassForBuyer(conn.merchantId, recorded.customerId, [bronze, gold], afterExpiry)).resolves.toBeNull();
  });

  it("revokes the VIP Pass and waives the pending usage charge when the pass line item is refunded", async () => {
    const { conn, bronze, gold } = await seedShop();
    await createVipPassProductRecord(conn.merchantId, {
      tierId: gold.id,
      externalProductId: PASS_PRODUCT_GID,
      externalVariantId: PASS_VARIANT_GID,
      productHandle: "gold-vip-pass",
      title: "Gold VIP Pass",
      price: "49.00",
      currency: "GBP",
      durationDays: 365,
    });

    const recorded = await recordOrder(conn, passOrderFacts("49.00", NOW), "live");
    if (recorded.status !== "recorded") throw new Error("expected recorded");

    const refund: RefundFacts = {
      externalRefundId: REFUND_GID,
      productValue: { amount: new Money("0"), shopAmount: new Money("0") },
      refundedAt: new Date(NOW.getTime() + 2 * 60 * 60 * 1000),
      completesOrder: true,
      moneyPending: false,
      refundedLineItemIds: [PASS_LINE_ITEM_GID],
    };
    const refunded = await recordRefund(conn, ORDER_GID, refund, prisma, refund.refundedAt);
    expect(refunded.status).toBe("recorded");

    const grant = await prisma.vipPassGrant.findFirstOrThrow({ where: { merchantId: conn.merchantId, orderId: recorded.orderId } });
    expect(grant).toMatchObject({ status: "revoked", revokedReason: "refunded" });

    const charge = await prisma.billingUsageCharge.findFirstOrThrow({ where: { merchantId: conn.merchantId, vipPassGrantId: grant.id } });
    expect(charge.state).toBe("waived");

    await resolveTier(recorded.customerId, { now: refund.refundedAt });
    expect((await prisma.customer.findUniqueOrThrow({ where: { id: recorded.customerId } })).tierId).toBe(bronze.id);
  });
});
