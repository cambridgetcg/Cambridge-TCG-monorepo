/**
 * Membership & data-API release posture, read from the environment on every call.
 * Closed and unpublished unless explicitly set; see
 * docs/decisions/2026-12-08-membership-plans-and-live-billing.md.
 */
import { isAccountAdmissionOpen } from "@/lib/release/production-gates";
import type { DataApiPlanId } from "./plans";

export type DataApiCheckoutIntake = "closed" | "test" | "live";
export type DataApiBillingMode = "test" | "live";

const LIVE_KEY_PREFIX = /^(?:rk|sk)_live_/;

/** The page to hand to a person: it leads to where a member data key is made. */
export const MEMBER_KEY_PAGE = "https://cambridgetcg.com/key";

/** What a call without a working member data key is told, at every door that
 * asks for one. Written for the agent to act on, and to pass on. */
export function memberKeyRequired(env: NodeJS.ProcessEnv = process.env): string {
  return (
    "This needs a member data key: none came with the call, or it has expired or been ended. " +
    `Ask your person to make one at ${MEMBER_KEY_PAGE} and to put it in your settings, never in the chat. ` +
    "https://cambridgetcg.com/membership says what each plan includes." +
    (isAccountAdmissionOpen(env) ? "" : " New accounts are closed for now, so they need to have one already.")
  );
}

export function dataApiCheckoutIntake(env: NodeJS.ProcessEnv = process.env): DataApiCheckoutIntake {
  const value = env.DATA_API_CHECKOUT_INTAKE?.trim();
  if (value === "live") return "live";
  if (value === "test") return "test";
  return "closed";
}

export function dataApiPlansPublished(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.DATA_API_PLANS_PUBLISHED === "on";
}

/** Whether the derived-data reads (/api/v1/market/*, /api/v1/identity/resolve/batch)
 * and the account usage route serve at all. Off by default; while off those
 * routes answer 404 NOT_PUBLISHED before authenticating, so nothing is read
 * and no minute or month is counted. */
export function dataApiReadsPublished(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.DATA_API_READS === "on";
}

/** Which billing environment grants active entitlements on this deployment.
 * Live when explicitly configured, when a live Stripe key is present, or when
 * live checkout intake is active; test otherwise. Test subscriptions can never
 * grant entitlements while the active environment is live. */
export function dataApiActiveBillingEnvironment(env: NodeJS.ProcessEnv = process.env): DataApiBillingMode {
  const explicit = env.DATA_API_BILLING_ENVIRONMENT?.trim();
  if (explicit === "live") return "live";
  if (explicit === "test") return "test";
  if (LIVE_KEY_PREFIX.test(env.DATA_API_STRIPE_SECRET_KEY?.trim() ?? "")) return "live";
  if (dataApiCheckoutIntake(env) === "live") return "live";
  return "test";
}

/** What the plan catalogue says about buying. Test-mode checkout admits
 * operators only (users.role = 'admin', testing the round trip); live checkout
 * admits every signed-in account. */
export type DataApiSaleStatus = "closed" | "test-mode-operators-only" | "live";

export function dataApiSaleStatus(env: NodeJS.ProcessEnv = process.env): DataApiSaleStatus {
  const intake = dataApiCheckoutIntake(env);
  if (intake === "live") return "live";
  if (intake === "test") return "test-mode-operators-only";
  return "closed";
}

/**
 * When sign-up changes for the UK's new subscription rules.
 *
 * Consumer subscriptions taken out from 1 January 2027 (UK time) come under
 * Part 4, Chapter 2 of the Digital Markets, Competition and Consumers Act 2024,
 * and our sign-up pages have not been checked against it yet. So from here:
 *   - Collector, the plan sold for personal use, takes no new sign-ups unless
 *     DATA_API_COLLECTOR_SIGN_UPS=open (dataApiSignUps);
 *   - Pro and Business ask the buyer to confirm they are buying for a business
 *     (dataApiAsksBusinessUse).
 * It starts an hour early because a Stripe Checkout page stays payable for an
 * hour after it opens.
 *
 * Only new sign-ups read this. Renewals, the billing portal and cancelling
 * carry on for everyone who already subscribes.
 */
const NEW_SUBSCRIPTION_RULES_FROM = Date.parse("2026-12-31T23:00:00Z");

/** Whether an account without a subscription can start this plan now. Test-mode
 * checkout is "closed" here, as it is to everyone but operators; the pause does
 * not stop them testing. */
export type DataApiSignUps = "open" | "paused" | "closed";

export function dataApiSignUps(
  planId: DataApiPlanId,
  env: NodeJS.ProcessEnv = process.env,
  now: number = Date.now(),
): DataApiSignUps {
  if (planId === "free") return "open";
  if (dataApiCheckoutIntake(env) !== "live") return "closed";
  return planId === "collector" && now >= NEW_SUBSCRIPTION_RULES_FROM && env.DATA_API_COLLECTOR_SIGN_UPS?.trim() !== "open"
    ? "paused"
    : "open";
}

/**
 * Whether checkout refuses this plan until the buyer confirms it is for a
 * business (the wording is in business-use.ts). Their answer is a record, not
 * proof: someone who is in fact a consumer keeps their rights whatever they
 * tick. Test-mode checkout always asks, so operators can try it beforehand.
 */
export function dataApiAsksBusinessUse(
  planId: DataApiPlanId,
  env: NodeJS.ProcessEnv = process.env,
  now: number = Date.now(),
): boolean {
  if (planId !== "pro" && planId !== "business") return false;
  return now >= NEW_SUBSCRIPTION_RULES_FROM || dataApiCheckoutIntake(env) === "test";
}

export function dataApiOnSale(env: NodeJS.ProcessEnv = process.env): boolean {
  return dataApiCheckoutIntake(env) === "live";
}
