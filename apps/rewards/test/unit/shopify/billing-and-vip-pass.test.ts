import { describe, expect, it, vi } from "vitest";
import { Money } from "~/lib/money";
import { createMerchantSubscription, createShopifyBillingRail, parseShopifySubscriptionNode } from "~/shopify/billing.server";
import { RewardsAppSubscriptionCreate, RewardsAppUsageRecordCreate, type GraphqlClient } from "~/shopify/graphql";
import { factsFromOrderNode } from "~/shopify/order-source.server";

describe("VIP Pass cashback exclusion in order-source.server", () => {
  const VIP_PRODUCT_GID = "gid://shopify/Product/999001";
  const MERCH_PRODUCT_GID = "gid://shopify/Product/999002";

  const orderNode = {
    id: "gid://shopify/Order/555001",
    name: "#555001",
    test: false,
    createdAt: "2026-12-09T10:00:00Z",
    processedAt: "2026-12-09T10:00:00Z",
    cancelledAt: null,
    displayFinancialStatus: "PAID",
    currencyCode: "GBP",
    presentmentCurrencyCode: "GBP",
    taxesIncluded: true,
    customer: { id: "gid://shopify/Customer/7001" },
    totalPriceSet: { shopMoney: { amount: "149.00" }, presentmentMoney: { amount: "149.00" } },
    totalTipReceivedSet: { shopMoney: { amount: "0.00" }, presentmentMoney: { amount: "0.00" } },
    lineItems: {
      nodes: [
        {
          id: "gid://shopify/LineItem/1",
          quantity: 1,
          currentQuantity: 1,
          isGiftCard: false,
          product: { id: VIP_PRODUCT_GID },
          originalTotalSet: {
            shopMoney: { amount: "49.00", currencyCode: "GBP" },
            presentmentMoney: { amount: "49.00", currencyCode: "GBP" },
          },
          discountAllocations: [],
        },
        {
          id: "gid://shopify/LineItem/2",
          quantity: 1,
          currentQuantity: 1,
          isGiftCard: false,
          product: { id: MERCH_PRODUCT_GID },
          originalTotalSet: {
            shopMoney: { amount: "100.00", currencyCode: "GBP" },
            presentmentMoney: { amount: "100.00", currencyCode: "GBP" },
          },
          discountAllocations: [],
        },
      ],
    },
    transactions: [
      {
        gateway: "shopify_payments",
        status: "SUCCESS",
        kind: "SALE",
        processedAt: "2026-12-09T10:00:00Z",
        amountSet: { shopMoney: { amount: "149.00" }, presentmentMoney: { amount: "149.00" } },
      },
    ],
    refunds: [],
  };

  it("excludes registered VIP Pass SKUs from cashback base while keeping merchandise lines earning normally", () => {
    const facts = factsFromOrderNode(
      orderNode,
      "GBP",
      { refunds: [] },
      { excludedProductIds: new Set([VIP_PRODUCT_GID]) },
    );

    expect(facts.productValue.amount.toFixed(2)).toBe("100.00");
    expect(facts.productValue.shopAmount.toFixed(2)).toBe("100.00");
    expect(facts.vipPassPurchases).toEqual([
      {
        externalProductId: VIP_PRODUCT_GID,
        externalLineItemId: "gid://shopify/LineItem/1",
        grossAmount: new Money("49.00"),
        currency: "GBP",
      },
    ]);
  });

  it("records refunded VIP Pass line item IDs so refunds revoke the grant even with £0 product value", () => {
    const refundNode = {
      id: "gid://shopify/Refund/8801",
      createdAt: "2026-12-09T11:00:00Z",
      refundLineItems: {
        pageInfo: { hasNextPage: false },
        nodes: [{ lineItem: { id: "gid://shopify/LineItem/1" }, quantity: 1, restockType: "NO_RESTOCK" }],
      },
      refundShippingLines: { nodes: [] },
      transactions: {
        nodes: [
          {
            kind: "REFUND",
            status: "SUCCESS",
            amountSet: { shopMoney: { amount: "49.00" }, presentmentMoney: { amount: "49.00" } },
          },
        ],
      },
    };

    const facts = factsFromOrderNode(
      orderNode,
      "GBP",
      { refunds: [refundNode] },
      { excludedProductIds: new Set([VIP_PRODUCT_GID]) },
    );

    expect(facts.refunds[0].productValue.amount.toFixed(2)).toBe("0.00");
    expect(facts.refunds[0].refundedLineItemIds).toEqual(["gid://shopify/LineItem/1"]);
  });
});

describe("Shopify Billing adapter", () => {
  it("parses active recurring + usage subscription nodes into SubscriptionSnapshot", () => {
    const snapshot = parseShopifySubscriptionNode({
      id: "gid://shopify/AppSubscription/42",
      name: "RewardsPro Growth (Monthly)",
      status: "ACTIVE",
      currentPeriodEnd: "2027-01-09T00:00:00Z",
      lineItems: [
        {
          id: "gid://shopify/AppSubscriptionLineItem/1",
          plan: { pricingDetails: { __typename: "AppRecurringPricing", interval: "EVERY_30_DAYS", price: { amount: "29.0", currencyCode: "USD" } } },
        },
        {
          id: "gid://shopify/AppSubscriptionLineItem/2",
          plan: { pricingDetails: { __typename: "AppUsagePricing", cappedAmount: { amount: "500.0", currencyCode: "USD" }, balanceUsed: { amount: "12.0", currencyCode: "USD" }, terms: "3%" } },
        },
      ],
    });

    expect(snapshot).toMatchObject({
      planKey: "growth",
      status: "active",
      billingInterval: "monthly",
      shopifySubscriptionId: "gid://shopify/AppSubscription/42",
      shopifyUsageLineItemId: "gid://shopify/AppSubscriptionLineItem/2",
      usageCurrency: "USD",
    });
    expect(snapshot?.usageCappedAmount?.toString()).toBe("500");
  });

  it("creates Growth monthly subscription with both recurring ($29) and usage ($500 cap) line items", async () => {
    const graphql = vi.fn(async (query: string, opts?: { variables?: Record<string, unknown> }) => {
      expect(query).toBe(RewardsAppSubscriptionCreate);
      expect(opts?.variables).toMatchObject({
        name: "RewardsPro Growth (Monthly)",
        returnUrl: "https://rewardspro-production.vercel.app/app/billing",
      });
      return {
        json: async () => ({
          data: {
            appSubscriptionCreate: {
              confirmationUrl: "https://shop.myshopify.com/admin/charges/confirm",
              appSubscription: { id: "gid://shopify/AppSubscription/99" },
              userErrors: [],
            },
          },
        }),
      };
    });
    const admin = { graphql } satisfies GraphqlClient;

    await expect(
      createMerchantSubscription(admin, {
        planKey: "growth",
        interval: "monthly",
        returnUrl: "https://rewardspro-production.vercel.app/app/billing",
      }),
    ).resolves.toEqual({
      confirmationUrl: "https://shop.myshopify.com/admin/charges/confirm",
      subscriptionId: "gid://shopify/AppSubscription/99",
    });
  });

  it("sends deterministic idempotencyKey via appUsageRecordCreate", async () => {
    const graphql = vi.fn(async (query: string, opts?: { variables?: Record<string, unknown> }) => {
      expect(query).toBe(RewardsAppUsageRecordCreate);
      expect(opts?.variables).toMatchObject({
        subscriptionLineItemId: "gid://shopify/AppSubscriptionLineItem/2",
        idempotencyKey: "vip-pass-fee:grant-1",
        price: { amount: "2.94", currencyCode: "USD" },
      });
      return {
        json: async () => ({
          data: {
            appUsageRecordCreate: {
              appUsageRecord: { id: "gid://shopify/AppUsageRecord/777" },
              userErrors: [],
            },
          },
        }),
      };
    });
    const rail = createShopifyBillingRail({ graphql });

    await expect(
      rail.recordUsageCharge({
        usageLineItemId: "gid://shopify/AppSubscriptionLineItem/2",
        amount: new Money("2.94"),
        currency: "USD",
        description: "RewardsPro Paid VIP Pass fee (6%)",
        idempotencyKey: "vip-pass-fee:grant-1",
      }),
    ).resolves.toEqual({ outcome: "recorded", usageRecordId: "gid://shopify/AppUsageRecord/777" });
  });
});
