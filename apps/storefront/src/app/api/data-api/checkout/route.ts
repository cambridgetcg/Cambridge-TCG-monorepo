import { createHash } from "node:crypto";
import type Stripe from "stripe";
import { auth } from "@/lib/auth";
import { BUSINESS_USE_VERSION } from "@/lib/data-api/business-use";
import { dataApiAsksBusinessUse, dataApiCheckoutIntake, dataApiSignUps } from "@/lib/data-api/posture";
import { DATA_API_SUBSCRIPTION_TYPE } from "@/lib/payments/checkout-session-kind";
import {
  DATA_API_ENDED_STATUSES,
  DataApiBillingNotProvisionedError,
  bindDataApiCustomer,
  dataApiPriceProblems,
  findDataApiCustomer,
  getDataApiStripeClient,
  inspectDataApiBillingConfig,
  listOpenDataApiSubscriptions,
  priceForPlan,
} from "@/lib/data-api/billing";
import {
  billingError,
  billingHttpErrorResponse,
  billingJson,
  readCheckoutSelectionBody,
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

const SUBSCRIPTION_EXISTS_MESSAGE =
  "This account already holds a membership subscription. Change or cancel it in the billing portal.";

/**
 * Leaves this customer with nothing they could pay for twice, asking Stripe
 * because our own table fills only when its webhook arrives. A Checkout page
 * stays payable for an hour, so a second plan opened in another tab could be
 * paid as well, and Stripe would bill both.
 *
 * `after` is the customer's newest session. It belongs in the idempotency key:
 * someone who goes back to a plan they left would otherwise be handed the
 * earlier session again, which this has just expired.
 */
async function closeOtherCheckouts(
  stripe: ReturnType<typeof getDataApiStripeClient>,
  customer: string,
): Promise<{ readonly blocked: "subscribed" | "finishing" } | { readonly blocked: null; readonly after: string }> {
  // The page is closed before the subscriptions are read, so a payment made in
  // between is either refused by the expiry or seen as a subscription.
  const sessions = await stripe.checkout.sessions.list({ customer, limit: 100 });
  for (const open of sessions.data.filter((one) => one.status === "open")) {
    try {
      await stripe.checkout.sessions.expire(open.id);
    } catch (error) {
      // Stripe refuses to expire a session that is no longer open: it was just paid, or just ran out.
      if ((error as { type?: unknown } | null)?.type !== "StripeInvalidRequestError") throw error;
      return { blocked: "finishing" };
    }
  }
  const subscriptions = await stripe.subscriptions.list({ customer, status: "all", limit: 100 });
  if (subscriptions.data.some((one) => !(DATA_API_ENDED_STATUSES as readonly string[]).includes(one.status))) {
    return { blocked: "subscribed" };
  }
  return { blocked: null, after: sessions.data[0]?.id ?? "none" };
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
 *   - "live": admits any signed-in account; requires a Stripe live key. New
 *     Collector sign-ups pause from 1 January 2027 (dataApiSignUps in posture.ts).
 *
 * From the same moment, and always in test mode, Pro and Business need the buyer
 * to confirm they are buying for a business (dataApiAsksBusinessUse).
 *
 * Cross-mode mismatches fail closed (503). Before creating a customer or session,
 * the configured Stripe price is retrieved and verified against plans.ts, and a
 * pinned billing portal configuration must be set.
 */
export async function POST(request: Request): Promise<Response> {
  try {
    requireBillingSameOrigin(request);
    const { plan, interval, businessUse } = await readCheckoutSelectionBody(request);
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
    if (dataApiSignUps(plan) === "paused") {
      return billingError(
        "plan_sign_ups_paused",
        "New Collector sign-ups are paused while we update our sign-up pages for new UK subscription rules. Existing Collector plans carry on as usual.",
        410,
      );
    }
    const asksBusinessUse = dataApiAsksBusinessUse(plan);
    if (asksBusinessUse && !businessUse) {
      return billingError(
        "business_use_required",
        "Pro and Business are for business buyers. If that is you, tick the box to confirm it and try again. If there is no box, reload the page.",
        400,
      );
    }

    const inspected = inspectDataApiBillingConfig();
    if (!inspected.ok || inspected.config.portalConfigurationId === null || inspected.config.environment !== intake) {
      return billingError("checkout_unavailable", "Membership checkout is not configured for this mode.", 503);
    }
    const config = inspected.config;
    const priceId = priceForPlan(config, plan, interval);
    if (priceId === null) {
      return billingError(
        "annual_billing_unavailable",
        "Annual billing is not configured yet. Choose monthly billing or try again shortly.",
        400,
      );
    }
    const storeDeps = { environment: config.environment };

    // One subscription at a time per environment: changing plan or cancelling goes through the portal.
    if ((await listOpenDataApiSubscriptions(userId, storeDeps)).length > 0) {
      return billingError("subscription_exists", SUBSCRIPTION_EXISTS_MESSAGE, 409);
    }

    const stripe = getDataApiStripeClient(config);
    const price = await stripe.prices.retrieve(priceId, { expand: ["product"] });
    const priceProblems = dataApiPriceProblems(price, plan, config, interval);
    if (priceProblems.length > 0) {
      console.error("[data-api/checkout POST] the configured price did not verify", priceProblems.join(","));
      return billingError("checkout_price_mismatch", "The configured Stripe price did not verify.", 503);
    }

    let customerId = await findDataApiCustomer(userId, storeDeps);
    let after = "none";
    if (customerId !== null) {
      const others = await closeOtherCheckouts(stripe, customerId);
      if (others.blocked !== null) {
        return others.blocked === "subscribed"
          ? billingError("subscription_exists", SUBSCRIPTION_EXISTS_MESSAGE, 409)
          : billingError(
              "checkout_finishing",
              "Another checkout for this account has just finished. Wait a moment, then look at your plan on /account/data before trying again.",
              409,
            );
      }
      after = others.after;
    } else {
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
    const metadata = {
      type: DATA_API_SUBSCRIPTION_TYPE,
      plan,
      interval,
      user_id: userId,
      ...(asksBusinessUse ? { business_use: BUSINESS_USE_VERSION } : {}),
    };
    const params: Stripe.Checkout.SessionCreateParams = {
      mode: "subscription",
      customer: customerId,
      client_reference_id: userId,
      line_items: [{ price: priceId, quantity: 1 }],
      allow_promotion_codes: true,
      success_url: `${origin}/account/data?billing=complete&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/membership?billing=cancelled`,
      expires_at: windowStart + SESSION_LIFETIME_SECONDS,
      metadata,
      subscription_data: { metadata },
      ...(config.automaticTax
        ? {
            automatic_tax: { enabled: true },
            billing_address_collection: "required",
            tax_id_collection: { enabled: true },
            customer_update: { address: "auto", name: "auto" },
          }
        : {}),
    };
    const idempotencyKey = `data-api:${config.environment}:checkout:${createHash("sha256").update(JSON.stringify([params, after])).digest("hex")}`;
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
