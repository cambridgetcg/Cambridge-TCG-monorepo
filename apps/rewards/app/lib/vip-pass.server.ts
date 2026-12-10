import type { Prisma, PrismaClient } from "@prisma/client";
import type { Decimal } from "decimal.js";
import prisma from "~/db.server";
import {
  type MerchantPlanSummary,
  type UpgradeSavingsRecommendation,
  calculateUsageFee,
  recommendedPlanUpgrade,
} from "./billing";
import { enqueueUsageChargeForGrant, getMerchantPlanSummary, waivePendingUsageChargesForGrant } from "./billing.server";
import { Money, fromDb, roundMoney } from "./money";
import type { VipPassPurchaseFact } from "./order-facts";
import { UUID } from "./uuid";

type Db = PrismaClient | Prisma.TransactionClient;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface VipPassProductRow {
  id: string;
  tierId: string;
  tierName: string;
  tierCashbackPercent: string;
  externalProductId: string;
  externalVariantId: string;
  productHandle: string;
  title: string;
  price: string;
  currency: string;
  durationDays: number | null;
  active: boolean;
  activeHolders: number;
}

export interface MembershipsPageData {
  plan: MerchantPlanSummary;
  tiers: Array<{ id: string; name: string; minSpend: string; cashbackPercent: string }>;
  products: VipPassProductRow[];
  summary: {
    activeHolders: number;
    gross30d: string;
    feeEstimate30d: string;
    currency: string;
  };
  upgradeSavings: UpgradeSavingsRecommendation | null;
}

/** Backward-compatible `vipPass` extension appended to `/api/proxy/membership`. */
export interface ProxyVipPass {
  active: boolean;
  tierName: string | null;
  expiresAt: string | null;
  availableOffer: {
    title: string;
    price: string;
    currency: string;
    productHandle: string;
  } | null;
}

/**
 * Every Shopify Product GID registered as a VIP Pass for `merchantId`
 * (active AND archived), so `order-source.server.ts` excludes pass line items
 * from cashback base and tier spend by authoritative DB product ID (never title).
 */
export async function vipPassProductIdsForMerchant(merchantId: string, db: Db = prisma): Promise<Set<string>> {
  const rows = await db.vipPassProduct.findMany({
    where: { merchantId },
    select: { externalProductId: true },
  });
  return new Set(rows.map((r) => r.externalProductId));
}

/**
 * Loader contract for `/app/memberships` (`app.memberships.tsx`).
 */
export async function getMembershipsPageData(
  merchantId: string,
  now: Date = new Date(),
  db: Db = prisma,
): Promise<MembershipsPageData> {
  const since30d = new Date(now.getTime() - 30 * DAY_MS);
  const [merchant, plan, tiers, products, activeGrantCounts, recentGrants] = await Promise.all([
    db.merchant.findUniqueOrThrow({ where: { id: merchantId }, select: { currency: true } }),
    getMerchantPlanSummary(merchantId, db, now),
    db.tier.findMany({
      where: { merchantId },
      orderBy: [{ minSpend: "asc" }, { position: "asc" }, { id: "asc" }],
      select: { id: true, name: true, minSpend: true, cashbackPercent: true },
    }),
    db.vipPassProduct.findMany({
      where: { merchantId },
      orderBy: [{ active: "desc" }, { createdAt: "desc" }],
      include: { tier: { select: { name: true, cashbackPercent: true } } },
    }),
    db.vipPassGrant.groupBy({
      by: ["vipPassProductId"],
      where: {
        merchantId,
        status: "active",
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      _count: { _all: true },
    }),
    db.vipPassGrant.findMany({
      where: {
        merchantId,
        status: { in: ["active", "expired"] },
        startsAt: { gte: since30d },
      },
      select: { grossSaleAmount: true },
    }),
  ]);

  const holderMap = new Map(activeGrantCounts.map((g) => [g.vipPassProductId, g._count._all]));
  const totalHolders = activeGrantCounts.reduce((acc, g) => acc + g._count._all, 0);
  const gross30d = recentGrants.reduce((acc, g) => acc.plus(fromDb(g.grossSaleAmount)), new Money(0));
  const feeEstimate30d = calculateUsageFee(gross30d, plan.membershipFeeBps, merchant.currency);

  return {
    plan,
    tiers: tiers.map((t) => ({
      id: t.id,
      name: t.name,
      minSpend: fromDb(t.minSpend).toFixed(0),
      cashbackPercent: fromDb(t.cashbackPercent).toFixed(0),
    })),
    products: products.map((p) => ({
      id: p.id,
      tierId: p.tierId,
      tierName: p.tier.name,
      tierCashbackPercent: fromDb(p.tier.cashbackPercent).toFixed(0),
      externalProductId: p.externalProductId,
      externalVariantId: p.externalVariantId,
      productHandle: p.productHandle,
      title: p.title,
      price: roundMoney(fromDb(p.price), p.currency).toFixed(2),
      currency: p.currency,
      durationDays: p.durationDays,
      active: p.active,
      activeHolders: holderMap.get(p.id) ?? 0,
    })),
    summary: {
      activeHolders: totalHolders,
      gross30d: roundMoney(gross30d, merchant.currency).toFixed(2),
      feeEstimate30d: roundMoney(feeEstimate30d, merchant.currency).toFixed(2),
      currency: merchant.currency,
    },
    upgradeSavings: recommendedPlanUpgrade(plan.planKey, gross30d, merchant.currency),
  };
}

/**
 * Persist a newly created Shopify VIP Pass Product linked to an existing merchant tier.
 */
export async function createVipPassProductRecord(
  merchantId: string,
  input: {
    tierId: string;
    externalProductId: string;
    externalVariantId: string;
    productHandle: string;
    title: string;
    price: Decimal | string;
    currency: string;
    durationDays: number | null;
  },
  db: Db = prisma,
) {
  const price = new Money(input.price);
  if (!price.gt(0)) throw new RangeError("VIP Pass price must be positive");
  if (input.durationDays !== null && (!Number.isInteger(input.durationDays) || input.durationDays <= 0)) {
    throw new RangeError("VIP Pass durationDays must be a positive whole number or null");
  }
  return db.vipPassProduct.create({
    data: {
      merchantId,
      tierId: input.tierId,
      externalProductId: input.externalProductId,
      externalVariantId: input.externalVariantId,
      productHandle: input.productHandle,
      title: input.title.trim(),
      price: price.toFixed(4),
      currency: input.currency,
      durationDays: input.durationDays,
      active: true,
    },
  });
}

/** Toggle active/archived state for a merchant's VIP Pass Product. */
export async function setVipPassProductActive(
  merchantId: string,
  productId: string,
  active: boolean,
  db: Db = prisma,
): Promise<boolean> {
  if (!UUID.test(merchantId) || !UUID.test(productId)) return false;
  const { count } = await db.vipPassProduct.updateMany({
    where: { id: productId, merchantId },
    data: { active },
  });
  return count === 1;
}

/**
 * Create idempotent `VipPassGrant` rows and queued `BillingUsageCharge` rows
 * for every VIP Pass line item in a paid order.
 * Returns the granted tier IDs so the caller can immediately upgrade the buyer if higher.
 */
export async function grantVipPassesForOrder(
  tx: Prisma.TransactionClient,
  i: {
    merchantId: string;
    customerId: string;
    orderId: string;
    purchases: readonly VipPassPurchaseFact[];
    paidAt: Date;
    now: Date;
  },
): Promise<Array<{ grantId: string; tierId: string }>> {
  if (i.purchases.length === 0) return [];
  const productIds = [...new Set(i.purchases.map((p) => p.externalProductId))];
  const products = await tx.vipPassProduct.findMany({
    where: { merchantId: i.merchantId, externalProductId: { in: productIds } },
    select: { id: true, tierId: true, externalProductId: true, durationDays: true },
  });
  if (products.length === 0) return [];
  const byExternalId = new Map(products.map((p) => [p.externalProductId, p]));

  const granted: Array<{ grantId: string; tierId: string }> = [];
  for (const purchase of i.purchases) {
    const product = byExternalId.get(purchase.externalProductId);
    if (!product) continue;
    const expiresAt = product.durationDays !== null ? new Date(i.paidAt.getTime() + product.durationDays * DAY_MS) : null;
    const inserted = await tx.vipPassGrant.createManyAndReturn({
      data: [
        {
          merchantId: i.merchantId,
          customerId: i.customerId,
          vipPassProductId: product.id,
          tierId: product.tierId,
          orderId: i.orderId,
          externalLineItemId: purchase.externalLineItemId,
          grossSaleAmount: purchase.grossAmount.toFixed(),
          currency: purchase.currency,
          startsAt: i.paidAt,
          expiresAt,
          status: "active",
        },
      ],
      skipDuplicates: true,
      select: { id: true, tierId: true },
    });
    if (inserted.length === 0) continue;
    const row = inserted[0];
    await enqueueUsageChargeForGrant(tx, {
      merchantId: i.merchantId,
      vipPassGrantId: row.id,
      grossAmount: purchase.grossAmount,
      currency: purchase.currency,
      now: i.now,
    });
    granted.push({ grantId: row.id, tierId: row.tierId });
  }
  return granted;
}

/**
 * Revoke active VIP Pass grants whose line items were refunded and waive any pending usage charges.
 */
export async function revokeVipPassesForRefund(
  tx: Prisma.TransactionClient,
  i: {
    merchantId: string;
    orderId: string;
    refundedLineItemIds: readonly string[];
    now: Date;
  },
): Promise<number> {
  if (i.refundedLineItemIds.length === 0) return 0;
  const grants = await tx.vipPassGrant.findMany({
    where: {
      merchantId: i.merchantId,
      orderId: i.orderId,
      externalLineItemId: { in: [...i.refundedLineItemIds] },
      status: "active",
    },
    select: { id: true },
  });
  if (grants.length === 0) return 0;
  const grantIds = grants.map((g) => g.id);
  await tx.vipPassGrant.updateMany({
    where: { merchantId: i.merchantId, id: { in: grantIds }, status: "active" },
    data: { status: "revoked", revokedAt: i.now, revokedReason: "refunded" },
  });
  for (const grantId of grantIds) {
    await waivePendingUsageChargesForGrant(tx, i.merchantId, grantId);
  }
  return grantIds.length;
}

/**
 * Nightly pass helper: mark active grants past `expiresAt` as `expired` and
 * return the distinct affected customer IDs so `api.cron.tiers` re-resolves them.
 */
export async function expireDueVipPassGrants(now: Date = new Date(), db: Db = prisma): Promise<string[]> {
  const expired = await db.vipPassGrant.findMany({
    where: { status: "active", expiresAt: { not: null, lte: now } },
    select: { id: true, customerId: true },
  });
  if (expired.length === 0) return [];
  await db.vipPassGrant.updateMany({
    where: { id: { in: expired.map((g) => g.id) }, status: "active" },
    data: { status: "expired" },
  });
  return [...new Set(expired.map((g) => g.customerId))];
}

/**
 * Highest-cashback active unexpired VIP Pass grant held by a customer,
 * tie-broken by higher minSpend, or null if none.
 */
export async function activeVipPassForCustomer<T extends { id: string; name: string; minSpend: Decimal; cashbackPercent: Decimal }>(
  merchantId: string,
  customerId: string,
  tiers: readonly T[],
  now: Date = new Date(),
  db: Db = prisma,
): Promise<{ tier: T; expiresAt: Date | null } | null> {
  const grants = await db.vipPassGrant.findMany({
    where: {
      merchantId,
      customerId,
      status: "active",
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    select: { tierId: true, expiresAt: true },
  });
  if (grants.length === 0) return null;
  const tierMap = new Map(tiers.map((t) => [t.id, t]));
  let best: { tier: T; expiresAt: Date | null } | null = null;
  for (const grant of grants) {
    const tier = tierMap.get(grant.tierId);
    if (!tier) continue;
    if (
      !best ||
      tier.cashbackPercent.gt(best.tier.cashbackPercent) ||
      (tier.cashbackPercent.eq(best.tier.cashbackPercent) && tier.minSpend.gt(best.tier.minSpend))
    ) {
      best = { tier, expiresAt: grant.expiresAt };
    }
  }
  return best;
}

/**
 * Backward-compatible `vipPass` object for `/api/proxy/membership`.
 * Returns null if the store has no active pass products and the buyer holds no active pass,
 * keeping existing proxy responses clean for Free stores not using Paid Memberships.
 */
export async function proxyVipPassForBuyer<T extends { id: string; name: string; minSpend: Decimal; cashbackPercent: Decimal }>(
  merchantId: string,
  customerId: string | null,
  tiers: readonly T[],
  now: Date = new Date(),
  db: Db = prisma,
): Promise<ProxyVipPass | null> {
  const [held, offers] = await Promise.all([
    customerId ? activeVipPassForCustomer(merchantId, customerId, tiers, now, db) : Promise.resolve(null),
    db.vipPassProduct.findMany({
      where: { merchantId, active: true },
      orderBy: [{ price: "asc" }, { createdAt: "asc" }],
      take: 1,
      select: { title: true, price: true, currency: true, productHandle: true },
    }),
  ]);
  const offer = offers[0] ?? null;
  if (!held && !offer) return null;
  return {
    active: held !== null,
    tierName: held?.tier.name ?? null,
    expiresAt: held?.expiresAt ? held.expiresAt.toISOString() : null,
    availableOffer: offer
      ? {
          title: offer.title,
          price: roundMoney(fromDb(offer.price), offer.currency).toFixed(2),
          currency: offer.currency,
          productHandle: offer.productHandle,
        }
      : null,
  };
}
