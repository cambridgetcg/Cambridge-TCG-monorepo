import "server-only";
import type Stripe from "stripe";
import { DATA_API_SUBSCRIPTION_TYPE } from "@/lib/payments/checkout-session-kind";
import { DATA_API_PLANS, type DataApiBillingInterval } from "../plans";
import { allConfiguredPriceIds, priceForPlan, type DataApiBillingConfig, type DataApiPaidPlanId } from "./config.server";

/**
 * What the membership & data-API routes check on Stripe before they send an
 * account there. The configuration's own checks say an id is well formed;
 * these say the object it names is the one the catalogue sells, in the exact
 * Stripe mode (test or live) the configuration runs in. Problems are codes
 * only: no id, amount or account detail.
 */

export type DataApiPriceProblem =
  | "price_not_active"
  | "price_is_live"
  | "price_is_test"
  | "wrong_price"
  | "wrong_currency"
  | "wrong_amount"
  | "not_recurring"
  | "wrong_interval"
  | "metered_usage"
  | "wrong_product";

/** The price Checkout would sell for `plan` + `interval`, retrieved with its
 * product expanded: active, matching mode (test or live), the configured id,
 * the plan's own currency and amount (plans.ts), monthly or yearly, licensed
 * (one seat, never metered), and a product whose metadata names the
 * subscription type and this plan, as scripts/data-api-stripe-setup.ts creates it. */
export function dataApiPriceProblems(
  price: Stripe.Price,
  plan: DataApiPaidPlanId,
  config: DataApiBillingConfig,
  interval: DataApiBillingInterval = "month",
): readonly DataApiPriceProblem[] {
  const catalogue = interval === "year" ? DATA_API_PLANS[plan].annualPrice : DATA_API_PLANS[plan].price;
  const expectedPriceId = priceForPlan(config, plan, interval);
  const problems: DataApiPriceProblem[] = [];
  if (price.active !== true) problems.push("price_not_active");
  if (price.livemode !== config.livemode) {
    problems.push(config.livemode ? "price_is_test" : "price_is_live");
  }
  if (expectedPriceId === null || price.id !== expectedPriceId) problems.push("wrong_price");
  if (price.currency !== catalogue.currency.toLowerCase()) problems.push("wrong_currency");
  if (price.unit_amount !== catalogue.amountPence) problems.push("wrong_amount");
  if (price.type !== "recurring" || price.recurring === null) {
    problems.push("not_recurring");
  } else {
    if (price.recurring.interval !== catalogue.interval || price.recurring.interval_count !== 1) problems.push("wrong_interval");
    if (price.recurring.usage_type !== "licensed") problems.push("metered_usage");
  }
  const product = price.product;
  const metadata = typeof product === "object" && product !== null && !("deleted" in product && product.deleted) ? product.metadata : null;
  if (metadata?.type !== DATA_API_SUBSCRIPTION_TYPE || metadata?.plan !== plan) problems.push("wrong_product");
  return Object.freeze(problems);
}

export type DataApiPortalProblem =
  | "portal_not_active"
  | "portal_is_live"
  | "portal_is_test"
  | "wrong_portal_configuration"
  | "cancellation_disabled"
  | "cancellation_not_at_period_end"
  | "plan_switching_unverified"
  | "unconfigured_price_offered"
  | "quantity_changes_enabled";

/** The pinned portal configuration (DATA_API_STRIPE_PORTAL_CONFIGURATION),
 * retrieved with features.subscription_update.products expanded: active,
 * matching mode (test or live), the configured id, cancellation on and only at
 * period end, and, where plan switching is on, no price outside the configured
 * catalogue (monthly + optional annual) and no quantity change. */
export function dataApiPortalConfigurationProblems(
  portal: Stripe.BillingPortal.Configuration,
  config: DataApiBillingConfig,
): readonly DataApiPortalProblem[] {
  const problems = new Set<DataApiPortalProblem>();
  if (portal.active !== true) problems.add("portal_not_active");
  if (portal.livemode !== config.livemode) {
    problems.add(config.livemode ? "portal_is_test" : "portal_is_live");
  }
  if (config.portalConfigurationId === null || portal.id !== config.portalConfigurationId) problems.add("wrong_portal_configuration");
  const cancel = portal.features.subscription_cancel;
  if (!cancel.enabled) problems.add("cancellation_disabled");
  else if (cancel.mode !== "at_period_end") problems.add("cancellation_not_at_period_end");
  const update = portal.features.subscription_update;
  if (update.enabled) {
    // Only this list lets a subscriber change the quantity. Stripe answers adjustable_quantity.enabled: true
    // on every product created without that field, so it says nothing by itself and is not checked.
    if (update.default_allowed_updates.includes("quantity")) problems.add("quantity_changes_enabled");
    // An includable field: absent unless expanded, and then nothing can be checked.
    if (!Array.isArray(update.products)) {
      problems.add("plan_switching_unverified");
    } else {
      const configured = new Set(allConfiguredPriceIds(config));
      if (update.products.some(product => product.prices.some(id => !configured.has(id)))) problems.add("unconfigured_price_offered");
    }
  }
  return Object.freeze([...problems]);
}
