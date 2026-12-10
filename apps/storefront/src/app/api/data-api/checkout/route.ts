import { createHash } from "node:crypto";
import type Stripe from "stripe";
import { auth } from "@/lib/auth";
import { dataApiCheckoutIntake } from "@/lib/data-api/posture";
import { DATA_API_SUBSCRIPTION_TYPE } from "@/lib/payments/checkout-session-kind";
import {
  DataApiBillingNotProvisionedError,
  bindDataApiCustomer,
  dataApiPriceProblems,
  findDataApiCustomer,
  getDataApiStripeClient,
  inspectDataApiBillingConfig,
  listOpenDataApiSubscriptions,
} from "@/lib/data-api/billing";
import {
  billingError,
  billingHttpErrorResponse,
  billingJson,
  readCheckoutPlanBody,
  requireBillingSameOrigin,
} from "@/lib/data-api/billing/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DATA_API_CHECKOUT_CLOSED_CODE = "DATA_API_CHECKOUT_CLOSED";
const REDIRECT_SCHEMA = "cambridgetcg.data-api-billing-redirect/1" as const;
const CUSTOMER_TYPE = "data_api_customer";
const IDEMPOTENCY_WINDOW_SECONDS = 600;
const SESSION_LIFETIME_SECONDS = 3600;
const IDS = Object.freeze({
  customer: /^cus_[A-Za-z0-9]{8,64}$/,
  testSession: /^cs_test_[A-Za-z0-9]{8,128}$/,
  liveSession: /^cs_live_[A-Za-z0-9]{8,128}$/,
});

function validCheckoutSession(
  session: Stripe.Checkout.Session,
  expected: { readonly customerId: string; readonly userId: string; readonly livemode: boolean },
): session is Stripe.Checkout.Session & { url: string } {
  if (typeof session.url !== "string") return false;
  let url: URL;
  try {
    url = new URL(session.url);
  } catch {
    return false;
  }
  const customer = typeof session.customer === "string" ? session.customer : session.customer?.id;
  const sessionPattern = expected.livemode ? IDS.liveSession : IDS.testSession;
  return (
    session.object === "checkout.session"
    && session.livemode === expected.livemode
    && sessionPattern.test(session.id)
    && session.mode === "subscription"
    && customer === expected.customerId
    && session.client_reference_id === expected.userId
    && session.metadata?.type === DATA_API_SUBSCRIPTION_TYPE
    && url.protocol === "https:" && url.username === "" && url.password === "" && url.port === ""
    && url.hostname === "checkout.stripe.com"
  );
}

/** Test-mode checkout admits operators only: accounts whose users.role is this. */
const DATA_API_TEST_CHECKOUT_ROLE = "admin";

/**
 * Opens a Stripe subscription Checkout for a Cambridge TCG membership / data-API
 * plan (Collector, Pro, or Business).
 *
 * Intake posture (DATA_API_CHECKOUT_INTAKE):
 *   - "closed" (default): returns 410.
 *   - "test": admits operators (users.role = 'admin') only; requires a Stripe test key.
 *   - "live": admits any signed-in account; requires a Stripe live key.
 *
 * Cross-mode mismatches fail closed (503). Before creating a customer or session,
 * the configured Stripe price is retrieved and verified against plans.ts, and a
 * pinned billing portal configuration must be set.
 */
export async function POST(request: Request): Promise<Response> {
  try {
    requireBillingSameOrigin(request);
    const plan = await readCheckoutPlanBody(request);
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return billingError("authentication_required", "Sign in to choose a membership plan.", 401);

    const intake = dataApiCheckoutIntake();
    if (intake === "closed" || (intake === "test" && session?.user?.role !== DATA_API_TEST_CHECKOUT_ROLE)) {
      return billingError(
        DATA_API_CHECKOUT_CLOSED_CODE,
        "Membership checkout is closed. No paid plan is currently on sale; the free plan is open to every account.",
        410,
      );
    }

    const inspected = inspectDataApiBillingConfig();
    if (!inspected.ok || inspected.config.portalConfigurationId === null || inspected.config.environment !== intake) {
      return billingError("checkout_unavailable", "Membership checkout is not configured for this mode.", 503);
    }
    const config = inspected.config;
    const storeDeps = { environment: config.environment };

    // One subscription at a time per environment: changing plan or cancelling goes through the portal.
    if ((await listOpenDataApiSubscriptions(userId, storeDeps)).length > 0) {
      return billingError(
        "subscription_exists",
        "This account already holds a membership subscription. Change or cancel it in the billing portal.",
        409,
      );
    }

    const stripe = getDataApiStripeClient(config);
    const price = await stripe.prices.retrieve(config.prices[plan], { expand: ["product"] });
    const priceProblems = dataApiPriceProblems(price, plan, config);
    if (priceProblems.length > 0) {
      console.error("[data-api/checkout POST] the configured price did not verify", priceProblems.join(","));
      return billingError("checkout_price_mismatch", "The configured Stripe price did not verify.", 503);
    }

    let customerId = await findDataApiCustomer(userId, storeDeps);
    if (customerId === null) {
      const created = await stripe.customers.create(
        {
          ...(session.user.email ? { email: session.user.email } : {}),
          metadata: { type: CUSTOMER_TYPE, user_id: userId, environment: config.environment },
        },
        { idempotencyKey: `data-api:${config.environment}:customer:${userId}` },
      );
      if (created.livemode !== config.livemode || !IDS.customer.test(created.id)) {
        return billingError("checkout_unavailable", "The Stripe customer did not verify for this billing mode.", 503);
      }
      customerId = await bindDataApiCustomer(userId, created.id, storeDeps);
    }

    const origin = new URL(request.url).origin;
    const windowStart = Math.floor(Date.now() / 1000 / IDEMPOTENCY_WINDOW_SECONDS) * IDEMPOTENCY_WINDOW_SECONDS;
    const metadata = { type: DATA_API_SUBSCRIPTION_TYPE, plan, user_id: userId };
    const params: Stripe.Checkout.SessionCreateParams = {
      mode: "subscription",
      customer: customerId,
      client_reference_id: userId,
      line_items: [{ price: config.prices[plan], quantity: 1 }],
      success_url: `${origin}/account/data?billing=complete`,
      cancel_url: `${origin}/membership?billing=cancelled`,
      expires_at: windowStart + SESSION_LIFETIME_SECONDS,
      metadata,
      subscription_data: { metadata },
      ...(config.automaticTax
        ? {
            automatic_tax: { enabled: true },
            tax_id_collection: { enabled: true },
            customer_update: { address: "auto", name: "auto" },
          }
        : {}),
    };
    const idempotencyKey = `data-api:${config.environment}:checkout:${createHash("sha256").update(JSON.stringify(params)).digest("hex")}`;
    const checkout = await stripe.checkout.sessions.create(params, { idempotencyKey });
    if (!validCheckoutSession(checkout, { customerId, userId, livemode: config.livemode })) {
      return billingError("checkout_session_mismatch", "The Stripe Checkout Session did not verify.", 503);
    }
    return billingJson({ schema: REDIRECT_SCHEMA, kind: "checkout" as const, url: checkout.url });
  } catch (error) {
    const requestError = billingHttpErrorResponse(error);
    if (requestError) return requestError;
    if (error instanceof DataApiBillingNotProvisionedError) return billingError(error.code, error.message, 503);
    console.error("[data-api/checkout POST] unavailable", error instanceof Error ? error.name : "UnknownError");
    return billingError("checkout_unavailable", "Membership checkout is unavailable right now.", 503);
  }
}
