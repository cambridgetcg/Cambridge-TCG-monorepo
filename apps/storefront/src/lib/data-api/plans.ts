/**
 * Data-API plan catalogue (docs/plans/tcg-data-platform/paid-data-api.md §4).
 *
 * Tailored for traders, independent card shops, and TCG app builders (Yu,
 * 2026-12-08). Every plan sells derived market data (ctcg.market-derived/v1),
 * never a provider's own raw prices; paid plans add history depth, daily bulk
 * exports (CSV/NDJSON), batch size, scale, and commercial redisplay rights.
 * During Free Beta (while no paid checkout is on sale), daily export stays
 * open to Free accounts via betaFeatures.
 *
 * Internal IDs stay free | pro | business to match migration 0142 and Stripe
 * product metadata; the business plan displays as "Builder".
 *
 * Server-agnostic: no database, environment or Stripe access. Bump
 * DATA_API_PLANS_VERSION when any value below changes.
 */

export const DATA_API_PLANS_VERSION = "data-api-plans/2026-12-08.1" as const;

export const DATA_API_PLAN_IDS = ["free", "pro", "business"] as const;
export type DataApiPlanId = (typeof DATA_API_PLAN_IDS)[number];

export type DataApiFeature = "reference-prices" | "reference-history" | "indices" | "premiums" | "daily-export";
const CORE_FEATURES: readonly DataApiFeature[] = Object.freeze(["reference-prices", "reference-history", "indices", "premiums"]);
const ALL_FEATURES: readonly DataApiFeature[] = Object.freeze(["reference-prices", "reference-history", "indices", "premiums", "daily-export"]);
const BETA_EXPORT_FEATURES: readonly DataApiFeature[] = Object.freeze(["daily-export"]);
const NO_BETA_FEATURES: readonly DataApiFeature[] = Object.freeze([]);

export interface DataApiLimits {
  requestsPerMinutePerKey: number;
  requestsPerMonthPerAccount: number;
  /** Reference and index history served; null is the full history. */
  historyDays: number | null;
  maxActiveKeys: number;
  /** Maximum canonical SKUs accepted in a single reference batch request. */
  maxBatchSkus: number;
}

export interface DataApiPrice {
  amountPence: number;
  currency: "GBP";
  interval: "month" | "year";
  vat: "excluded";
  proposed: boolean;
}

export interface DataApiPlan extends DataApiLimits {
  id: DataApiPlanId;
  name: string;
  audience: string;
  /** Monthly, GBP minor units (pence), excluding VAT. */
  price: DataApiPrice & { interval: "month" };
  /** Annual (10× monthly = 2 months free), GBP minor units (pence), excluding VAT; null on Free. */
  annualPrice: (DataApiPrice & { interval: "year" }) | null;
  /** Steady-state features included with this plan. */
  features: readonly DataApiFeature[];
  /** Features temporarily opened during Free Beta while checkout is not on sale. */
  betaFeatures: readonly DataApiFeature[];
  permittedUse: string;
}

export interface DataApiEntitlement extends DataApiLimits {
  planId: DataApiPlanId;
  catalogueVersion: typeof DATA_API_PLANS_VERSION;
  features: readonly DataApiFeature[];
  betaFeaturesApplied: readonly DataApiFeature[];
}

const monthlyPrice = (amountPence: number) =>
  Object.freeze({ amountPence, currency: "GBP" as const, interval: "month" as const, vat: "excluded" as const, proposed: false });
const annualPrice = (amountPence: number) =>
  Object.freeze({ amountPence, currency: "GBP" as const, interval: "year" as const, vat: "excluded" as const, proposed: false });

export const DATA_API_PLANS: Readonly<Record<DataApiPlanId, Readonly<DataApiPlan>>> = Object.freeze({
  free: Object.freeze({
    id: "free", name: "Free", audience: "Collectors, testing, personal AI agents, and small shops pricing stock manually",
    price: monthlyPrice(0), annualPrice: null,
    requestsPerMinutePerKey: 30, requestsPerMonthPerAccount: 50_000, historyDays: 90, maxActiveKeys: 5, maxBatchSkus: 25,
    features: CORE_FEATURES,
    betaFeatures: BETA_EXPORT_FEATURES,
    permittedUse: "Personal use, research, non-commercial projects, and pricing your own stock. Interactive agent/MCP use allowed; no commercial redisplay or AI training.",
  }),
  pro: Object.freeze({
    id: "pro", name: "Pro", audience: "Traders and independent card shops",
    price: monthlyPrice(1500), annualPrice: annualPrice(15000),
    requestsPerMinutePerKey: 120, requestsPerMonthPerAccount: 300_000, historyDays: null, maxActiveKeys: 10, maxBatchSkus: 100,
    features: ALL_FEATURES,
    betaFeatures: NO_BETA_FEATURES,
    permittedUse: "Internal business use (shops, repricing, buylists, trading) and non-commercial community apps with attribution. No commercial redisplay or AI training.",
  }),
  business: Object.freeze({
    id: "business", name: "Builder", audience: "TCG apps, bots, and commercial products",
    price: monthlyPrice(4900), annualPrice: annualPrice(49000),
    requestsPerMinutePerKey: 300, requestsPerMonthPerAccount: 2_000_000, historyDays: null, maxActiveKeys: 25, maxBatchSkus: 250,
    features: ALL_FEATURES,
    betaFeatures: NO_BETA_FEATURES,
    permittedUse: "Commercial redisplay with attribution and server-side caching of daily snapshots. No competing pricing-API resale or AI training.",
  }),
});

/** The limits an account holds. null (no active subscription) is free.
 * Anything else unknown, undefined included, is a programming error rather
 * than a quiet change of plan. */
export function entitlementFor(
  planId: DataApiPlanId | null,
  options: { includeBetaFeatures?: boolean } = {},
): DataApiEntitlement {
  const id = planId === null ? "free" : planId;
  if (!(DATA_API_PLAN_IDS as readonly string[]).includes(id)) throw new TypeError(`Unknown data-API plan: ${String(id)}`);
  const plan = DATA_API_PLANS[id];
  const applyBeta = options.includeBetaFeatures === true && plan.betaFeatures.length > 0;
  const features = applyBeta
    ? Object.freeze([...new Set<DataApiFeature>([...plan.features, ...plan.betaFeatures])])
    : plan.features;
  return Object.freeze({
    planId: plan.id, catalogueVersion: DATA_API_PLANS_VERSION,
    requestsPerMinutePerKey: plan.requestsPerMinutePerKey, requestsPerMonthPerAccount: plan.requestsPerMonthPerAccount,
    historyDays: plan.historyDays, maxActiveKeys: plan.maxActiveKeys, maxBatchSkus: plan.maxBatchSkus,
    features,
    betaFeaturesApplied: applyBeta ? plan.betaFeatures : NO_BETA_FEATURES,
  });
}
