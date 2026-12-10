/**
 * Cambridge TCG membership & data-API plan catalogue
 * (docs/decisions/2026-12-08-membership-plans-and-live-billing.md).
 *
 * Every plan gets the same derived market data (ctcg.market-derived/v1),
 * never a provider's own raw prices; paid tiers add scale, full history,
 * active portfolio monitoring, batch crosswalk resolution, cross-market
 * spread radar, and commercial redisplay rights. The free floor stays
 * generous enough for a collector or small shop.
 *
 * Server-agnostic: no database, environment or Stripe access. Bump
 * DATA_API_PLANS_VERSION when any value below changes.
 */

export const DATA_API_PLANS_VERSION = "data-api-plans/2026-12-08.1" as const;

export const DATA_API_PLAN_IDS = ["free", "collector", "pro", "business"] as const;
export type DataApiPlanId = (typeof DATA_API_PLAN_IDS)[number];

export type DataApiFeature =
  | "reference-prices"
  | "reference-history"
  | "indices"
  | "premiums"
  | "daily-export"
  | "batch-identity-resolve"
  | "portfolio-alerts"
  | "portfolio-risk-digest"
  | "cross-market-radar"
  | "commercial-redisplay";

const FREE_FEATURES: readonly DataApiFeature[] = Object.freeze([
  "reference-prices",
  "reference-history",
  "indices",
  "premiums",
  "daily-export",
  "batch-identity-resolve",
  "portfolio-alerts",
]);

const COLLECTOR_FEATURES: readonly DataApiFeature[] = Object.freeze([
  ...FREE_FEATURES,
  "portfolio-risk-digest",
]);

const PRO_FEATURES: readonly DataApiFeature[] = Object.freeze([
  ...COLLECTOR_FEATURES,
  "cross-market-radar",
]);

const BUSINESS_FEATURES: readonly DataApiFeature[] = Object.freeze([
  ...PRO_FEATURES,
  "commercial-redisplay",
]);

export interface DataApiLimits {
  requestsPerMinutePerKey: number;
  requestsPerMonthPerAccount: number;
  /** Reference and index history served; null is the full history. */
  historyDays: number | null;
  maxActiveKeys: number;
  /** Maximum items accepted in one POST /api/v1/identity/resolve/batch call. */
  maxBatchResolveSize: number;
  /** Maximum active portfolio price alerts; null is unlimited. */
  maxActiveAlerts: number | null;
}

export interface DataApiPlan extends DataApiLimits {
  id: DataApiPlanId;
  name: string;
  summary: string;
  /** Monthly, GBP minor units (pence), excluding VAT. */
  price: { amountPence: number; currency: "GBP"; interval: "month"; vat: "excluded"; proposed: false };
  features: readonly DataApiFeature[];
  permittedUse: string;
}

export interface DataApiEntitlement extends DataApiLimits {
  planId: DataApiPlanId;
  catalogueVersion: typeof DATA_API_PLANS_VERSION;
  features: readonly DataApiFeature[];
}

const price = (amountPence: number) => ({
  amountPence,
  currency: "GBP",
  interval: "month",
  vat: "excluded",
  proposed: false,
}) as const;

export const DATA_API_PLANS: Readonly<Record<DataApiPlanId, Readonly<DataApiPlan>>> = Object.freeze({
  free: Object.freeze({
    id: "free",
    name: "Free",
    summary: "Open card lookup, personal collection tracking, and a generous free data API floor.",
    price: price(0),
    requestsPerMinutePerKey: 30,
    requestsPerMonthPerAccount: 100_000,
    historyDays: 365,
    maxActiveKeys: 5,
    maxBatchResolveSize: 25,
    maxActiveAlerts: 5,
    features: FREE_FEATURES,
    permittedUse: "Your own use, including pricing your own stock.",
  }),
  collector: Object.freeze({
    id: "collector",
    name: "Collector",
    summary: "Unlimited portfolio price & reprint-risk alerts, full history, and supporter access.",
    price: price(700),
    requestsPerMinutePerKey: 60,
    requestsPerMonthPerAccount: 250_000,
    historyDays: null,
    maxActiveKeys: 5,
    maxBatchResolveSize: 100,
    maxActiveAlerts: null,
    features: COLLECTOR_FEATURES,
    permittedUse: "Personal collecting, portfolio monitoring, and non-commercial scripts.",
  }),
  pro: Object.freeze({
    id: "pro",
    name: "Pro",
    summary: "High-quota data API & MCP access, batch SKU crosswalks, and cross-market spread radar.",
    price: price(1900),
    requestsPerMinutePerKey: 120,
    requestsPerMonthPerAccount: 1_000_000,
    historyDays: null,
    maxActiveKeys: 10,
    maxBatchResolveSize: 500,
    maxActiveAlerts: null,
    features: PRO_FEATURES,
    permittedUse: "Internal business use, apps, and active cross-market trading.",
  }),
  business: Object.freeze({
    id: "business",
    name: "Business",
    summary: "Commercial redisplay rights, highest API & batch throughput, and multi-key team scale.",
    price: price(7900),
    requestsPerMinutePerKey: 600,
    requestsPerMonthPerAccount: 10_000_000,
    historyDays: null,
    maxActiveKeys: 25,
    maxBatchResolveSize: 2_000,
    maxActiveAlerts: null,
    features: BUSINESS_FEATURES,
    permittedUse: "Commercial redisplay, with attribution.",
  }),
});

/** The limits an account holds. null (no active subscription) is free.
 * Anything else unknown, undefined included, is a programming error rather
 * than a quiet change of plan. */
export function entitlementFor(planId: DataApiPlanId | null): DataApiEntitlement {
  const id = planId === null ? "free" : planId;
  if (!(DATA_API_PLAN_IDS as readonly string[]).includes(id)) throw new TypeError(`Unknown data-API plan: ${String(id)}`);
  const plan = DATA_API_PLANS[id];
  return Object.freeze({
    planId: plan.id,
    catalogueVersion: DATA_API_PLANS_VERSION,
    requestsPerMinutePerKey: plan.requestsPerMinutePerKey,
    requestsPerMonthPerAccount: plan.requestsPerMonthPerAccount,
    historyDays: plan.historyDays,
    maxActiveKeys: plan.maxActiveKeys,
    maxBatchResolveSize: plan.maxBatchResolveSize,
    maxActiveAlerts: plan.maxActiveAlerts,
    features: plan.features,
  });
}
