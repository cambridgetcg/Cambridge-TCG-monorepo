/**
 * Membership & data-API release posture, read from the environment on every call.
 * Closed and unpublished unless explicitly set; see
 * docs/decisions/2026-12-08-membership-plans-and-live-billing.md.
 */
export type DataApiCheckoutIntake = "closed" | "test" | "live";
export type DataApiBillingMode = "test" | "live";

const LIVE_KEY_PREFIX = /^(?:rk|sk)_live_/;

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

export function dataApiOnSale(env: NodeJS.ProcessEnv = process.env): boolean {
  return dataApiCheckoutIntake(env) === "live";
}
