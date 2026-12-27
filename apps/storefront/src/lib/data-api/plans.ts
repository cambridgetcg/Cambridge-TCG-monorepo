/**
 * Cambridge TCG membership & data-API plan catalogue
 * (docs/decisions/2026-12-08-membership-plans-and-live-billing.md).
 *
 * Every plan gets the same derived market data (ctcg.market-derived/v1),
 * never a provider's own raw prices; paid tiers add scale, full history,
 * daily exports, a weekly portfolio risk digest, larger batch crosswalk
 * resolution, and commercial redisplay rights. The free floor stays generous
 * enough for a collector or small shop.
 *
 * Server-agnostic: no database, environment or Stripe access. Bump
 * DATA_API_PLANS_VERSION when any value below changes.
 */

export const DATA_API_PLANS_VERSION = "data-api-plans/2026-12-27.1" as const;

export const DATA_API_PLAN_IDS = ["free", "collector", "pro", "business"] as const;
export type DataApiPlanId = (typeof DATA_API_PLAN_IDS)[number];
export const DATA_API_BILLING_INTERVALS = ["month", "year"] as const;
export type DataApiBillingInterval = (typeof DATA_API_BILLING_INTERVALS)[number];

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

/** Features members keep in their plan but nothing offers for sale: both need
 * CardRush prices, which Cambridge stopped collecting on 27 December 2026
 * (docs/decisions/2026-12-27-plans-and-held-cardrush-prices.md). Entitlement
 * checks read a plan's `features`; whatever sells a plan leaves these out.
 * reference-prices, reference-history and premiums need CardRush prices too,
 * but stay listed: every plan can still read the rows already made. */
export const HELD_NOT_SOLD: readonly DataApiFeature[] = Object.freeze(["cross-market-radar", "portfolio-alerts"]);

const FREE_FEATURES: readonly DataApiFeature[] = Object.freeze([
  "reference-prices",
  "reference-history",
  "indices",
  "premiums",
  "batch-identity-resolve",
  "portfolio-alerts",
]);

const COLLECTOR_FEATURES: readonly DataApiFeature[] = Object.freeze([
  ...FREE_FEATURES,
  "daily-export",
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
  /** Annual (2 months free), GBP minor units (pence), excluding VAT. */
  annualPrice: { amountPence: number; currency: "GBP"; interval: "year"; vat: "excluded"; proposed: false };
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

const annualPrice = (amountPence: number) => ({
  amountPence,
  currency: "GBP",
  interval: "year",
  vat: "excluded",
  proposed: false,
}) as const;

export const DATA_API_PLANS: Readonly<Record<DataApiPlanId, Readonly<DataApiPlan>>> = Object.freeze({
  free: Object.freeze({
    id: "free",
    name: "Free",
    summary: "Open card lookup, personal collection tracking, and a generous free data API & MCP floor.",
    price: price(0),
    annualPrice: annualPrice(0),
    requestsPerMinutePerKey: 30,
    requestsPerMonthPerAccount: 25_000,
    historyDays: 30,
    maxActiveKeys: 2,
    maxBatchResolveSize: 15,
    maxActiveAlerts: 5,
    features: FREE_FEATURES,
    permittedUse: "Your own use, including pricing your own stock.",
  }),
  collector: Object.freeze({
    id: "collector",
    name: "Collector",
    summary: "Full derived history, daily CSV/NDJSON exports, and a weekly portfolio risk digest.",
    price: price(700),
    annualPrice: annualPrice(7_000),
    requestsPerMinutePerKey: 60,
    requestsPerMonthPerAccount: 150_000,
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
    summary: "High-quota data API & MCP access and large batch SKU crosswalks.",
    price: price(1900),
    annualPrice: annualPrice(19_000),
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
    annualPrice: annualPrice(79_000),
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
