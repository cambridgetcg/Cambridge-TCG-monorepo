import "server-only";
import { DATA_API_PLAN_IDS, type DataApiBillingInterval, type DataApiPlanId } from "../plans";
import { dataApiCheckoutIntake, type DataApiBillingMode, type DataApiCheckoutIntake } from "../posture";

/**
 * Membership & data-API billing configuration
 * (docs/decisions/2026-12-08-membership-plans-and-live-billing.md).
 *
 * Supports Stripe test mode (rk_test_ / sk_test_) and live mode (rk_live_ / sk_live_).
 * The billing environment is derived strictly from the configured Stripe key;
 * live checkout refuses a test key, test checkout refuses a live key, and
 * webhooks refuse cross-mode events.
 */

export const DATA_API_STRIPE_API_VERSION = "2026-02-25.clover" as const;

/** Every plan but free is sold by subscription (0153's plan_id CHECK). */
export type DataApiPaidPlanId = Exclude<DataApiPlanId, "free">;
export const DATA_API_PAID_PLAN_IDS: readonly DataApiPaidPlanId[] = Object.freeze(
  DATA_API_PLAN_IDS.filter((id): id is DataApiPaidPlanId => id !== "free"),
);

export type DataApiBillingConfigurationReason = "not_configured" | "invalid_configuration";

export interface DataApiBillingEnvironment {
  readonly DATA_API_STRIPE_SECRET_KEY?: string;
  readonly DATA_API_STRIPE_WEBHOOK_SECRET?: string;
  readonly DATA_API_STRIPE_PRICE_COLLECTOR?: string;
  readonly DATA_API_STRIPE_PRICE_PRO?: string;
  readonly DATA_API_STRIPE_PRICE_BUSINESS?: string;
  readonly DATA_API_STRIPE_PRICE_COLLECTOR_ANNUAL?: string;
  readonly DATA_API_STRIPE_PRICE_PRO_ANNUAL?: string;
  readonly DATA_API_STRIPE_PRICE_BUSINESS_ANNUAL?: string;
  readonly DATA_API_STRIPE_PORTAL_CONFIGURATION?: string;
  readonly DATA_API_STRIPE_AUTOMATIC_TAX?: string;
  readonly DATA_API_CHECKOUT_INTAKE?: string;
}

export interface DataApiBillingConfig {
  readonly environment: DataApiBillingMode;
  readonly livemode: boolean;
  readonly apiVersion: typeof DATA_API_STRIPE_API_VERSION;
  readonly secretKey: string;
  readonly webhookSecret: string;
  /** Monthly Stripe price ids per paid plan. */
  readonly prices: Readonly<Record<DataApiPaidPlanId, string>>;
  /** Optional annual Stripe price ids per paid plan (all-or-none so monthly live billing stays uninterrupted during rollout). */
  readonly annualPrices: Readonly<Record<DataApiPaidPlanId, string>> | null;
  /** The billing portal configuration every portal session is pinned to
   * (bpc_...), or null while unset: the portal then opens for no one, and
   * checkout sells nothing a subscriber could not manage there. */
  readonly portalConfigurationId: string | null;
  /** When true, Checkout passes automatic_tax and tax_id_collection for VAT. */
  readonly automaticTax: boolean;
  readonly intake: DataApiCheckoutIntake;
}

export class DataApiBillingConfigurationError extends Error {
  readonly code: DataApiBillingConfigurationReason;

  constructor(code: DataApiBillingConfigurationReason, message: string) {
    super(message);
    this.name = "DataApiBillingConfigurationError";
    this.code = code;
  }
}

const PATTERNS = Object.freeze({
  testSecretKey: /^(?:rk|sk)_test_[A-Za-z0-9_]{16,240}$/,
  liveSecretKey: /^(?:rk|sk)_live_[A-Za-z0-9_]{16,240}$/,
  webhookSecret: /^whsec_[A-Za-z0-9_]{16,240}$/,
  priceId: /^price_[A-Za-z0-9]{8,64}$/,
  portalConfigurationId: /^bpc_[A-Za-z0-9]{8,64}$/,
});

const CREDENTIAL_KEYS = [
  "DATA_API_STRIPE_SECRET_KEY",
  "DATA_API_STRIPE_WEBHOOK_SECRET",
  "DATA_API_STRIPE_PRICE_COLLECTOR",
  "DATA_API_STRIPE_PRICE_PRO",
  "DATA_API_STRIPE_PRICE_BUSINESS",
] as const;

const ANNUAL_PRICE_KEYS = [
  "DATA_API_STRIPE_PRICE_COLLECTOR_ANNUAL",
  "DATA_API_STRIPE_PRICE_PRO_ANNUAL",
  "DATA_API_STRIPE_PRICE_BUSINESS_ANNUAL",
] as const;

function processEnvironment(): DataApiBillingEnvironment {
  return {
    DATA_API_STRIPE_SECRET_KEY: process.env.DATA_API_STRIPE_SECRET_KEY,
    DATA_API_STRIPE_WEBHOOK_SECRET: process.env.DATA_API_STRIPE_WEBHOOK_SECRET,
    DATA_API_STRIPE_PRICE_COLLECTOR: process.env.DATA_API_STRIPE_PRICE_COLLECTOR,
    DATA_API_STRIPE_PRICE_PRO: process.env.DATA_API_STRIPE_PRICE_PRO,
    DATA_API_STRIPE_PRICE_BUSINESS: process.env.DATA_API_STRIPE_PRICE_BUSINESS,
    DATA_API_STRIPE_PRICE_COLLECTOR_ANNUAL: process.env.DATA_API_STRIPE_PRICE_COLLECTOR_ANNUAL,
    DATA_API_STRIPE_PRICE_PRO_ANNUAL: process.env.DATA_API_STRIPE_PRICE_PRO_ANNUAL,
    DATA_API_STRIPE_PRICE_BUSINESS_ANNUAL: process.env.DATA_API_STRIPE_PRICE_BUSINESS_ANNUAL,
    DATA_API_STRIPE_PORTAL_CONFIGURATION: process.env.DATA_API_STRIPE_PORTAL_CONFIGURATION,
    DATA_API_STRIPE_AUTOMATIC_TAX: process.env.DATA_API_STRIPE_AUTOMATIC_TAX,
    DATA_API_CHECKOUT_INTAKE: process.env.DATA_API_CHECKOUT_INTAKE,
  };
}

// Vercel sometimes stores values with trailing whitespace.
function trimmed(env: DataApiBillingEnvironment, key: keyof DataApiBillingEnvironment): string {
  return env[key]?.trim() ?? "";
}

function invalid(message: string): never {
  throw new DataApiBillingConfigurationError("invalid_configuration", message);
}

/** The configured Stripe billing settings (test or live), or a
 * DataApiBillingConfigurationError. Messages name the variable at fault, never
 * its value. */
export function readDataApiBillingConfig(environment?: DataApiBillingEnvironment): DataApiBillingConfig {
  const env = environment ?? processEnvironment();
  const values = Object.fromEntries(CREDENTIAL_KEYS.map(key => [key, trimmed(env, key)])) as Record<(typeof CREDENTIAL_KEYS)[number], string>;
  if (CREDENTIAL_KEYS.every(key => values[key] === "")) {
    throw new DataApiBillingConfigurationError("not_configured", "Data-API billing is not configured.");
  }

  let billingMode: DataApiBillingMode;
  if (PATTERNS.testSecretKey.test(values.DATA_API_STRIPE_SECRET_KEY)) {
    billingMode = "test";
  } else if (PATTERNS.liveSecretKey.test(values.DATA_API_STRIPE_SECRET_KEY)) {
    billingMode = "live";
  } else {
    return invalid("DATA_API_STRIPE_SECRET_KEY must be a Stripe test or live key (rk_test_, sk_test_, rk_live_, or sk_live_).");
  }

  if (!PATTERNS.webhookSecret.test(values.DATA_API_STRIPE_WEBHOOK_SECRET)) {
    return invalid("DATA_API_STRIPE_WEBHOOK_SECRET must be a whsec_ signing secret.");
  }

  const prices: Record<DataApiPaidPlanId, string> = {
    collector: values.DATA_API_STRIPE_PRICE_COLLECTOR,
    pro: values.DATA_API_STRIPE_PRICE_PRO,
    business: values.DATA_API_STRIPE_PRICE_BUSINESS,
  };
  if (!PATTERNS.priceId.test(prices.collector)) return invalid("DATA_API_STRIPE_PRICE_COLLECTOR must be a price_ id.");
  if (!PATTERNS.priceId.test(prices.pro)) return invalid("DATA_API_STRIPE_PRICE_PRO must be a price_ id.");
  if (!PATTERNS.priceId.test(prices.business)) return invalid("DATA_API_STRIPE_PRICE_BUSINESS must be a price_ id.");
  if (new Set(Object.values(prices)).size !== DATA_API_PAID_PLAN_IDS.length) {
    return invalid("The Collector, Pro, and Business plans need different price ids.");
  }

  const annualValues = Object.fromEntries(ANNUAL_PRICE_KEYS.map(key => [key, trimmed(env, key)])) as Record<(typeof ANNUAL_PRICE_KEYS)[number], string>;
  const anyAnnual = ANNUAL_PRICE_KEYS.some(key => annualValues[key] !== "");
  let annualPrices: Readonly<Record<DataApiPaidPlanId, string>> | null = null;
  if (anyAnnual) {
    const candidate: Record<DataApiPaidPlanId, string> = {
      collector: annualValues.DATA_API_STRIPE_PRICE_COLLECTOR_ANNUAL,
      pro: annualValues.DATA_API_STRIPE_PRICE_PRO_ANNUAL,
      business: annualValues.DATA_API_STRIPE_PRICE_BUSINESS_ANNUAL,
    };
    if (!PATTERNS.priceId.test(candidate.collector)) return invalid("DATA_API_STRIPE_PRICE_COLLECTOR_ANNUAL must be a price_ id.");
    if (!PATTERNS.priceId.test(candidate.pro)) return invalid("DATA_API_STRIPE_PRICE_PRO_ANNUAL must be a price_ id.");
    if (!PATTERNS.priceId.test(candidate.business)) return invalid("DATA_API_STRIPE_PRICE_BUSINESS_ANNUAL must be a price_ id.");
    const allPrices = [...Object.values(prices), ...Object.values(candidate)];
    if (new Set(allPrices).size !== DATA_API_PAID_PLAN_IDS.length * 2) {
      return invalid("Every monthly and annual plan price id must be distinct.");
    }
    annualPrices = Object.freeze(candidate);
  }

  // Optional, unlike the rest: unset, billing still verifies events, and the portal and checkout stay shut.
  const portalConfigurationId = env.DATA_API_STRIPE_PORTAL_CONFIGURATION?.trim() ?? "";
  if (portalConfigurationId !== "" && !PATTERNS.portalConfigurationId.test(portalConfigurationId)) {
    return invalid("DATA_API_STRIPE_PORTAL_CONFIGURATION must be a bpc_ portal configuration id.");
  }

  const automaticTax = env.DATA_API_STRIPE_AUTOMATIC_TAX?.trim() === "on";

  return Object.freeze({
    environment: billingMode,
    livemode: billingMode === "live",
    apiVersion: DATA_API_STRIPE_API_VERSION,
    secretKey: values.DATA_API_STRIPE_SECRET_KEY,
    webhookSecret: values.DATA_API_STRIPE_WEBHOOK_SECRET,
    prices: Object.freeze(prices),
    annualPrices,
    portalConfigurationId: portalConfigurationId === "" ? null : portalConfigurationId,
    automaticTax,
    // posture.ts reads only DATA_API_CHECKOUT_INTAKE from what it is given.
    intake: dataApiCheckoutIntake(environment === undefined ? process.env : (env as unknown as NodeJS.ProcessEnv)),
  });
}

export type DataApiBillingConfigInspection =
  | { readonly ok: true; readonly config: DataApiBillingConfig }
  | { readonly ok: false; readonly reason: DataApiBillingConfigurationReason };

export function inspectDataApiBillingConfig(environment?: DataApiBillingEnvironment): DataApiBillingConfigInspection {
  try {
    return Object.freeze({ ok: true as const, config: readDataApiBillingConfig(environment) });
  } catch (error) {
    if (!(error instanceof DataApiBillingConfigurationError)) throw error;
    return Object.freeze({ ok: false as const, reason: error.code });
  }
}

/** The configured Stripe price id for a paid plan and billing interval, or null if annual is not configured. */
export function priceForPlan(
  config: DataApiBillingConfig,
  plan: DataApiPaidPlanId,
  interval: DataApiBillingInterval = "month",
): string | null {
  if (interval === "year") return config.annualPrices?.[plan] ?? null;
  return config.prices[plan];
}

/** All configured Stripe price ids (monthly + optional annual). */
export function allConfiguredPriceIds(config: DataApiBillingConfig): readonly string[] {
  return [
    ...DATA_API_PAID_PLAN_IDS.map(plan => config.prices[plan]),
    ...(config.annualPrices ? DATA_API_PAID_PLAN_IDS.map(plan => config.annualPrices![plan]) : []),
  ];
}

/** The plan a configured monthly or annual price id sells, or null for any other price. */
export function planForPrice(config: DataApiBillingConfig, priceId: unknown): DataApiPaidPlanId | null {
  if (typeof priceId !== "string") return null;
  const monthly = DATA_API_PAID_PLAN_IDS.find(plan => config.prices[plan] === priceId);
  if (monthly) return monthly;
  if (config.annualPrices) {
    const annual = DATA_API_PAID_PLAN_IDS.find(plan => config.annualPrices![plan] === priceId);
    if (annual) return annual;
  }
  return null;
}
