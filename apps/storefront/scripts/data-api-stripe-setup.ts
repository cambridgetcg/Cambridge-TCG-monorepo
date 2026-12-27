#!/usr/bin/env node

/**
 * Creates the Cambridge TCG membership & data-API products, monthly GBP prices,
 * and pinned Stripe Billing Portal configuration from src/lib/data-api/plans.ts
 * (docs/decisions/2026-12-08-membership-plans-and-live-billing.md).
 *
 * Idempotent: each paid plan (collector, pro, business) gets a fixed product id
 * and a lookup key naming its amount, so reruns reuse matching objects and a
 * price change creates a new price beside the old one. Archived objects are
 * never reused.
 *
 * Mode safety:
 *   - Default (test mode): requires rk_test_ or sk_test_ and refuses live keys.
 *   - Live mode (--live --allow-live): requires rk_live_ or sk_live_ and both
 *     flags so live Stripe objects are never created accidentally.
 *
 * Prints Stripe object IDs and ready-to-paste env var lines only, never keys.
 *
 *   Test mode:
 *     DATA_API_STRIPE_SECRET_KEY=<test key> pnpm --filter cambridgetcg-storefront exec tsx scripts/data-api-stripe-setup.ts
 *
 *   Live mode:
 *     DATA_API_STRIPE_SECRET_KEY=<live key> pnpm --filter cambridgetcg-storefront exec tsx scripts/data-api-stripe-setup.ts --live --allow-live
 */

import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import Stripe from "stripe";
import { DATA_API_PLANS, DATA_API_PLANS_VERSION, type DataApiBillingInterval, type DataApiPlan } from "../src/lib/data-api/plans";

export const DATA_API_SETUP_API_VERSION = "2026-02-25.clover" as const;
/** Stripe Tax code for SaaS / electronically supplied data service (UK/EU VAT). */
export const DATA_API_STRIPE_TAX_CODE = "txcd_10103001" as const;
const TEST_KEY = /^(?:rk|sk)_test_[A-Za-z0-9_]{16,240}$/;
const LIVE_KEY = /^(?:rk|sk)_live_[A-Za-z0-9_]{16,240}$/;

export type DataApiSetupMode = "test" | "live";
type PaidPlan = DataApiPlan & { id: "collector" | "pro" | "business" };

export interface DataApiStripeSetupClient {
  products: {
    retrieve(id: string): Promise<Stripe.Product>;
    create(params: Stripe.ProductCreateParams, options?: Stripe.RequestOptions): Promise<Stripe.Product>;
    update?(id: string, params: Stripe.ProductUpdateParams, options?: Stripe.RequestOptions): Promise<Stripe.Product>;
  };
  prices: {
    list(params: Stripe.PriceListParams): Promise<{ data: Stripe.Price[]; has_more: boolean }>;
    create(params: Stripe.PriceCreateParams, options?: Stripe.RequestOptions): Promise<Stripe.Price>;
  };
  billingPortal?: {
    configurations: {
      create(
        params: Stripe.BillingPortal.ConfigurationCreateParams,
        options?: Stripe.RequestOptions,
      ): Promise<Stripe.BillingPortal.Configuration>;
    };
  };
}

export interface DataApiPlanSetup {
  readonly planId: PaidPlan["id"];
  readonly productId: string;
  readonly priceId: string;
  readonly lookupKey: string;
  readonly annualPriceId: string;
  readonly annualLookupKey: string;
  readonly created: { readonly product: boolean; readonly price: boolean; readonly annualPrice: boolean };
  /** Archived objects found and not reused, for the output to name. */
  readonly replaced: { readonly products: readonly string[]; readonly price: string | null; readonly annualPrice: string | null };
}

export interface DataApiFullSetupResult {
  readonly mode: DataApiSetupMode;
  readonly plans: readonly DataApiPlanSetup[];
  readonly portalConfigurationId: string | null;
}

export class DataApiSetupRefusal extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DataApiSetupRefusal";
  }
}

/** A plan's product ids, in order: an archived product is followed by the next. */
export const productIdFor = (planId: PaidPlan["id"], generation = 1) =>
  generation === 1 ? `ctcg_data_api_${planId}` : `ctcg_data_api_${planId}_${generation}`;
const PRODUCT_GENERATIONS = 20;
export const lookupKeyFor = (plan: PaidPlan, interval: DataApiBillingInterval = "month") => {
  const amount = interval === "year" ? plan.annualPrice.amountPence : plan.price.amountPence;
  return `ctcg_data_api_${plan.id}_gbp_${interval}_${amount}`;
};

export function assertTestKey(key: string | undefined): string {
  const trimmed = key?.trim() ?? "";
  if (!TEST_KEY.test(trimmed)) {
    throw new DataApiSetupRefusal("DATA_API_STRIPE_SECRET_KEY must be a test-mode key (rk_test_ or sk_test_); nothing was sent to Stripe.");
  }
  return trimmed;
}

export function assertStripeSetupKey(key: string | undefined, mode: DataApiSetupMode): string {
  const trimmed = key?.trim() ?? "";
  if (mode === "test") return assertTestKey(trimmed);
  if (!LIVE_KEY.test(trimmed)) {
    throw new DataApiSetupRefusal("DATA_API_STRIPE_SECRET_KEY must be a live-mode key (rk_live_ or sk_live_) when running with --live; nothing was sent to Stripe.");
  }
  return trimmed;
}

function missing(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "resource_missing";
}

const paidPlans = (plans: typeof DATA_API_PLANS): PaidPlan[] =>
  Object.values(plans).filter((plan): plan is PaidPlan => plan.id !== "free" && plan.price.amountPence > 0);

async function ensureProduct(
  stripe: DataApiStripeSetupClient,
  plan: PaidPlan,
  expectedLivemode: boolean,
): Promise<{ product: Stripe.Product; created: boolean; archived: string[] }> {
  const archived: string[] = [];
  for (let generation = 1; generation <= PRODUCT_GENERATIONS; generation += 1) {
    const id = productIdFor(plan.id, generation);
    try {
      const product = await stripe.products.retrieve(id);
      if (product.livemode !== expectedLivemode) {
        throw new DataApiSetupRefusal(`${id} does not match expected ${expectedLivemode ? "live" : "test"} mode.`);
      }
      if (product.active !== true) {
        archived.push(id);
        continue;
      }
      if (!product.tax_code && stripe.products.update) {
        await stripe.products.update(id, { tax_code: DATA_API_STRIPE_TAX_CODE });
      }
      return { product, created: false, archived };
    } catch (error) {
      if (!missing(error)) throw error;
    }
    const product = await stripe.products.create({
      id,
      name: `Cambridge TCG Membership: ${plan.name}`,
      description: `${plan.summary} (${plan.permittedUse})`,
      tax_code: DATA_API_STRIPE_TAX_CODE,
      metadata: { type: "data_api_subscription", plan: plan.id, catalogue: DATA_API_PLANS_VERSION },
    }, { idempotencyKey: `data-api-setup:${expectedLivemode ? "live" : "test"}:product:${id}` });
    return { product, created: true, archived };
  }
  throw new DataApiSetupRefusal(`Every ${plan.id} product id up to ${productIdFor(plan.id, PRODUCT_GENERATIONS)} is archived; nothing was created.`);
}

async function ensurePrice(
  stripe: DataApiStripeSetupClient,
  plan: PaidPlan,
  interval: DataApiBillingInterval,
  productId: string,
  archivedProducts: readonly string[],
  expectedLivemode: boolean,
): Promise<{ price: Stripe.Price; created: boolean; replaced: string | null }> {
  const planPrice = interval === "year" ? plan.annualPrice : plan.price;
  const lookupKey = lookupKeyFor(plan, interval);
  const found = await stripe.prices.list({ lookup_keys: [lookupKey], limit: 2 });
  if (found.has_more || found.data.length > 1) throw new DataApiSetupRefusal(`More than one price answers ${lookupKey}.`);
  const existing = found.data[0];
  let replaced: string | null = null;
  if (existing) {
    const product = typeof existing.product === "string" ? existing.product : existing.product.id;
    if (existing.livemode !== expectedLivemode) {
      throw new DataApiSetupRefusal(`${existing.id} answers ${lookupKey} but does not match expected ${expectedLivemode ? "live" : "test"} mode; it was left alone.`);
    }
    if (existing.active !== true || archivedProducts.includes(product)) {
      replaced = existing.id;
    } else if (
      product !== productId || existing.currency !== "gbp"
      || existing.unit_amount !== planPrice.amountPence || existing.recurring?.interval !== interval
      || existing.recurring?.interval_count !== 1 || existing.recurring?.usage_type !== "licensed" || existing.type !== "recurring"
    ) {
      throw new DataApiSetupRefusal(`${existing.id} answers ${lookupKey} but does not match the catalogue; it was left alone.`);
    } else {
      return { price: existing, created: false, replaced: null };
    }
  }
  const modeTag = expectedLivemode ? "live" : "test";
  const idempotencyKey = replaced === null
    ? `data-api-setup:${modeTag}:price:${lookupKey}`
    : `data-api-setup:${modeTag}:price:${lookupKey}:replaces:${replaced}`;
  const price = await stripe.prices.create({
    product: productId,
    currency: "gbp",
    unit_amount: planPrice.amountPence,
    recurring: { interval, interval_count: 1, usage_type: "licensed" },
    tax_behavior: "exclusive",
    lookup_key: lookupKey,
    metadata: {
      type: "data_api_subscription",
      plan: plan.id,
      interval,
      catalogue: DATA_API_PLANS_VERSION,
      proposed: String(planPrice.proposed),
    },
    ...(replaced === null ? {} : { transfer_lookup_key: true }),
  }, { idempotencyKey });
  return { price, created: true, replaced };
}

export async function setUpDataApiStripePlans(
  stripe: DataApiStripeSetupClient,
  plans: typeof DATA_API_PLANS = DATA_API_PLANS,
  mode: DataApiSetupMode = "test",
): Promise<DataApiPlanSetup[]> {
  const expectedLivemode = mode === "live";
  const results: DataApiPlanSetup[] = [];
  for (const plan of paidPlans(plans)) {
    if (plan.price.currency !== "GBP" || plan.price.interval !== "month") {
      throw new DataApiSetupRefusal(`The ${plan.id} plan is not a monthly GBP price.`);
    }
    if (plan.annualPrice.currency !== "GBP" || plan.annualPrice.interval !== "year" || plan.annualPrice.amountPence <= 0) {
      throw new DataApiSetupRefusal(`The ${plan.id} plan is missing a valid annual GBP price.`);
    }
    const { product, created: productCreated, archived } = await ensureProduct(stripe, plan, expectedLivemode);
    const monthly = await ensurePrice(stripe, plan, "month", product.id, archived, expectedLivemode);
    const annual = await ensurePrice(stripe, plan, "year", product.id, archived, expectedLivemode);
    if (monthly.price.livemode !== expectedLivemode) {
      throw new DataApiSetupRefusal(`${monthly.price.id} is not a ${mode}-mode price.`);
    }
    if (annual.price.livemode !== expectedLivemode) {
      throw new DataApiSetupRefusal(`${annual.price.id} is not a ${mode}-mode price.`);
    }
    results.push(Object.freeze({
      planId: plan.id,
      productId: product.id,
      priceId: monthly.price.id,
      lookupKey: lookupKeyFor(plan, "month"),
      annualPriceId: annual.price.id,
      annualLookupKey: lookupKeyFor(plan, "year"),
      created: Object.freeze({ product: productCreated, price: monthly.created, annualPrice: annual.created }),
      replaced: Object.freeze({
        products: Object.freeze([...archived]),
        price: monthly.replaced,
        annualPrice: annual.replaced,
      }),
    }));
  }
  return results;
}

/** Creates a pinned Stripe Billing Portal configuration offering only the exact
 * configured membership prices (monthly + annual), no quantity changes, and cancellation at period end. */
export async function createPinnedPortalConfiguration(
  stripe: DataApiStripeSetupClient,
  results: readonly DataApiPlanSetup[],
  mode: DataApiSetupMode = "test",
): Promise<string | null> {
  if (!stripe.billingPortal?.configurations) return null;
  const expectedLivemode = mode === "live";
  // Hashed: the ids alone pass the 255 characters Stripe allows an idempotency key.
  const keySeed = createHash("sha256")
    .update(results.map(r => `${r.productId}:${r.priceId}:${r.annualPriceId}`).join(","))
    .digest("hex");
  const portal = await stripe.billingPortal.configurations.create(
    {
      business_profile: {
        headline: "Manage your Cambridge TCG membership",
        privacy_policy_url: "https://cambridgetcg.com/privacy",
        terms_of_service_url: "https://cambridgetcg.com/terms/data-api",
      },
      features: {
        invoice_history: { enabled: true },
        payment_method_update: { enabled: true },
        subscription_cancel: { enabled: true, mode: "at_period_end" },
        subscription_update: {
          enabled: true,
          default_allowed_updates: ["price"],
          proration_behavior: "create_prorations",
          products: results.map(r => ({
            product: r.productId,
            prices: [r.priceId, r.annualPriceId],
            adjustable_quantity: { enabled: false },
          })),
        },
      },
      default_return_url: "https://cambridgetcg.com/account/data",
    },
    { idempotencyKey: `data-api-setup:${mode}:portal:${DATA_API_PLANS_VERSION}:${keySeed}` },
  );
  if (portal.livemode !== expectedLivemode) {
    throw new DataApiSetupRefusal(`${portal.id} is not a ${mode}-mode billing portal configuration.`);
  }
  return portal.id;
}

/** Ids and lookup keys only, ready to paste as environment values. */
export function describeSetup(results: readonly DataApiPlanSetup[], portalConfigurationId?: string | null): string {
  const state = (created: boolean, archived: readonly string[]) =>
    `${created ? "created" : "existing"}${archived.length > 0 ? `; archived ${archived.join(", ")} not reused` : ""}`;
  const lines = results.map(r =>
    `${r.planId}: ${r.productId} (${state(r.created.product, r.replaced.products)}), monthly ${r.priceId} (${state(r.created.price, r.replaced.price === null ? [] : [r.replaced.price])}, ${r.lookupKey}), annual ${r.annualPriceId} (${state(r.created.annualPrice, r.replaced.annualPrice === null ? [] : [r.replaced.annualPrice])}, ${r.annualLookupKey})`,
  );
  for (const r of results) {
    lines.push(`DATA_API_STRIPE_PRICE_${r.planId.toUpperCase()}=${r.priceId}`);
    lines.push(`DATA_API_STRIPE_PRICE_${r.planId.toUpperCase()}_ANNUAL=${r.annualPriceId}`);
  }
  if (portalConfigurationId) lines.push(`DATA_API_STRIPE_PORTAL_CONFIGURATION=${portalConfigurationId}`);
  return lines.join("\n");
}

async function main(): Promise<void> {
  const args = new Set(process.argv.slice(2));
  const wantLive = args.has("--live");
  if (wantLive && !args.has("--allow-live")) {
    throw new DataApiSetupRefusal("Pass both --live and --allow-live to create live Stripe products, prices, and portal configuration.");
  }
  const mode: DataApiSetupMode = wantLive ? "live" : "test";
  const key = assertStripeSetupKey(process.env.DATA_API_STRIPE_SECRET_KEY, mode);
  const stripe = new Stripe(key, { apiVersion: DATA_API_SETUP_API_VERSION, maxNetworkRetries: 2 });
  const results = await setUpDataApiStripePlans(stripe, DATA_API_PLANS, mode);
  const portalId = await createPinnedPortalConfiguration(stripe, results, mode);
  console.log(describeSetup(results, portalId));
}

if (typeof process.argv[1] === "string" && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch((error: unknown) => {
    console.error(error instanceof DataApiSetupRefusal ? error.message : `Setup failed: ${error instanceof Error ? error.name : "UnknownError"}`);
    process.exitCode = 1;
  });
}
