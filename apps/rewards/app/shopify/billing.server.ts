import {
  type BillingInterval,
  DEFAULT_USAGE_CAP_USD,
  type PlanBillingStatus,
  type PlanKey,
  parseSubscriptionName,
  planDefinition,
  shopifySubscriptionName,
} from "~/lib/billing";
import type { BillingRail, SubscriptionSnapshot, UsageChargeRailAnswer } from "~/lib/billing.server";
import { Money } from "~/lib/money";
import { askShopify } from "./ask.server";
import {
  type GraphqlClient,
  RewardsAppSubscriptionCreate,
  RewardsAppUsageCapUpdate,
  RewardsAppUsageRecordCreate,
  RewardsCurrentAppSubscriptions,
} from "./graphql";

/**
 * Shopify Billing API adapter (Sprint 1):
 * - Creates recurring + usage app subscriptions (`appSubscriptionCreate`)
 * - Reads active subscriptions (`currentAppInstallation.activeSubscriptions`)
 * - Updates usage capped amounts (`appSubscriptionLineItemUpdate`)
 * - Records idempotent Paid VIP Pass usage charges (`appUsageRecordCreate`)
 */

const BILLING_TIMEOUT_MS = 10_000;

type Rec = Record<string, unknown>;
const asRecord = (v: unknown): Rec | null => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Rec) : null);

function firstUserError(payload: Rec | null): string | null {
  const errors = payload?.userErrors;
  if (!Array.isArray(errors) || errors.length === 0) return null;
  const first = asRecord(errors[0]);
  return typeof first?.message === "string" ? first.message : "Shopify rejected the billing request";
}

function mapShopifyStatus(status: unknown): PlanBillingStatus {
  switch (String(status ?? "").toUpperCase()) {
    case "ACTIVE":
      return "active";
    case "PENDING":
      return "pending";
    case "FROZEN":
      return "frozen";
    case "CANCELLED":
    case "DECLINED":
    case "EXPIRED":
      return "cancelled";
    default:
      return "pending";
  }
}

/**
 * Parse a Shopify `AppSubscription` GraphQL node into our `SubscriptionSnapshot`,
 * or null if the subscription name is not a recognized RewardsPro Sprint 1 plan.
 */
export function parseShopifySubscriptionNode(node: unknown): SubscriptionSnapshot | null {
  const sub = asRecord(node);
  if (!sub || typeof sub.id !== "string" || typeof sub.name !== "string") return null;
  const parsed = parseSubscriptionName(sub.name);
  if (!parsed) return null;

  let interval: BillingInterval | null = parsed.interval;
  let usageLineItemId: string | null = null;
  let usageCappedAmount: string | null = null;
  let usageCurrency: string | null = null;

  const lineItems = Array.isArray(sub.lineItems) ? sub.lineItems : [];
  for (const rawItem of lineItems) {
    const item = asRecord(rawItem);
    const details = asRecord(asRecord(item?.plan)?.pricingDetails);
    if (!item || !details) continue;
    if (details.__typename === "AppRecurringPricing") {
      if (details.interval === "ANNUAL") interval = "annual";
      else if (details.interval === "EVERY_30_DAYS") interval = "monthly";
    } else if (details.__typename === "AppUsagePricing" && typeof item.id === "string") {
      usageLineItemId = item.id;
      const cap = asRecord(details.cappedAmount);
      if (typeof cap?.amount === "string") usageCappedAmount = cap.amount;
      if (typeof cap?.currencyCode === "string") usageCurrency = cap.currencyCode;
    }
  }

  const currentPeriodEndsAt =
    typeof sub.currentPeriodEnd === "string" && !Number.isNaN(Date.parse(sub.currentPeriodEnd))
      ? new Date(sub.currentPeriodEnd)
      : null;

  return {
    planKey: parsed.planKey,
    status: mapShopifyStatus(sub.status),
    billingInterval: parsed.planKey === "free" ? null : interval,
    shopifySubscriptionId: sub.id,
    shopifyUsageLineItemId: usageLineItemId,
    usageCappedAmount: usageCappedAmount ? new Money(usageCappedAmount) : null,
    usageCurrency,
    currentPeriodEndsAt,
  };
}

/**
 * Create a Shopify Billing subscription for Growth ($29/mo or $290/yr + 3% VIP Pass fee),
 * Pro ($79/mo or $790/yr + 1.5% VIP Pass fee), or Free Paid-Memberships usage-only (6% VIP Pass fee).
 */
export async function createMerchantSubscription(
  admin: GraphqlClient,
  input: {
    planKey: PlanKey;
    interval: BillingInterval;
    returnUrl: string;
    usageCapUsd?: number;
    test?: boolean;
  },
): Promise<{ confirmationUrl: string; subscriptionId: string }> {
  const def = planDefinition(input.planKey);
  const cappedAmount = input.usageCapUsd && input.usageCapUsd > 0 ? input.usageCapUsd : DEFAULT_USAGE_CAP_USD;
  const lineItems: Array<Record<string, unknown>> = [];

  if (input.planKey !== "free") {
    const amount = input.interval === "annual" ? def.annualPriceUsd : def.monthlyPriceUsd;
    lineItems.push({
      plan: {
        appRecurringPricingDetails: {
          interval: input.interval === "annual" ? "ANNUAL" : "EVERY_30_DAYS",
          price: { amount, currencyCode: "USD" },
        },
      },
    });
  }

  lineItems.push({
    plan: {
      appUsagePricingDetails: {
        cappedAmount: { amount: cappedAmount, currencyCode: "USD" },
        terms: `RewardsPro Paid VIP Pass fee (${def.membershipFeePercentLabel} of net Paid VIP Pass sales; $0 upfront).`,
      },
    },
  });

  const body = asRecord(
    await askShopify(
      admin,
      RewardsAppSubscriptionCreate,
      {
        name: shopifySubscriptionName(input.planKey, input.planKey === "free" ? null : input.interval),
        returnUrl: input.returnUrl,
        lineItems,
        test: input.test ?? process.env.NODE_ENV !== "production",
      },
      BILLING_TIMEOUT_MS,
    ),
  );
  if (body?.errors) throw new Error("Shopify rejected appSubscriptionCreate with GraphQL errors");
  const payload = asRecord(asRecord(body?.data)?.appSubscriptionCreate);
  const userError = firstUserError(payload);
  if (userError) throw new Error(`Shopify refused subscription creation: ${userError}`);
  const confirmationUrl = payload?.confirmationUrl;
  const subscriptionId = asRecord(payload?.appSubscription)?.id;
  if (typeof confirmationUrl !== "string" || typeof subscriptionId !== "string") {
    throw new Error("Shopify answered appSubscriptionCreate without confirmationUrl or subscription id");
  }
  return { confirmationUrl, subscriptionId };
}

/**
 * Fetch the store's currently active RewardsPro subscription from Shopify, or null if none.
 */
export async function fetchActiveMerchantSubscription(admin: GraphqlClient): Promise<SubscriptionSnapshot | null> {
  const body = asRecord(await askShopify(admin, RewardsCurrentAppSubscriptions, {}, BILLING_TIMEOUT_MS));
  if (body?.errors) throw new Error("Shopify rejected RewardsCurrentAppSubscriptions with GraphQL errors");
  const installation = asRecord(asRecord(body?.data)?.currentAppInstallation);
  const subs = Array.isArray(installation?.activeSubscriptions) ? installation.activeSubscriptions : [];
  for (const sub of subs) {
    const parsed = parseShopifySubscriptionNode(sub);
    if (parsed && parsed.status === "active") return parsed;
  }
  return null;
}

/**
 * Request a new monthly capped amount on an active usage billing line item.
 */
export async function updateMerchantUsageCap(
  admin: GraphqlClient,
  input: { usageLineItemId: string; cappedAmountUsd: number },
): Promise<{ confirmationUrl: string }> {
  const body = asRecord(
    await askShopify(
      admin,
      RewardsAppUsageCapUpdate,
      {
        id: input.usageLineItemId,
        cappedAmount: { amount: input.cappedAmountUsd, currencyCode: "USD" },
      },
      BILLING_TIMEOUT_MS,
    ),
  );
  if (body?.errors) throw new Error("Shopify rejected appSubscriptionLineItemUpdate with GraphQL errors");
  const payload = asRecord(asRecord(body?.data)?.appSubscriptionLineItemUpdate);
  const userError = firstUserError(payload);
  if (userError) throw new Error(`Shopify refused usage cap update: ${userError}`);
  const confirmationUrl = payload?.confirmationUrl;
  if (typeof confirmationUrl !== "string") {
    throw new Error("Shopify answered appSubscriptionLineItemUpdate without confirmationUrl");
  }
  return { confirmationUrl };
}

/**
 * Shopify implementation of `BillingRail` (`appUsageRecordCreate` with native `idempotencyKey`).
 */
export function createShopifyBillingRail(admin: GraphqlClient): BillingRail {
  return {
    async recordUsageCharge(i): Promise<UsageChargeRailAnswer> {
      try {
        const body = asRecord(
          await askShopify(
            admin,
            RewardsAppUsageRecordCreate,
            {
              subscriptionLineItemId: i.usageLineItemId,
              price: { amount: i.amount.toFixed(2), currencyCode: i.currency },
              description: i.description,
              idempotencyKey: i.idempotencyKey,
            },
            BILLING_TIMEOUT_MS,
          ),
        );
        if (body?.errors) {
          return { outcome: "unclear", message: "Shopify returned GraphQL errors on appUsageRecordCreate" };
        }
        const payload = asRecord(asRecord(body?.data)?.appUsageRecordCreate);
        const userError = firstUserError(payload);
        if (userError) {
          return { outcome: "refused", permanent: true, message: userError };
        }
        const usageRecordId = asRecord(payload?.appUsageRecord)?.id;
        if (typeof usageRecordId !== "string" || usageRecordId === "") {
          return { outcome: "unclear", message: "Shopify answered appUsageRecordCreate without a record id" };
        }
        return { outcome: "recorded", usageRecordId };
      } catch (error) {
        return {
          outcome: "unclear",
          message: error instanceof Error ? error.message : String(error),
        };
      }
    },
  };
}
