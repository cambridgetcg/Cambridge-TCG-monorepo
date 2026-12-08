import type Stripe from "stripe";
import { auth } from "@/lib/auth";
import {
  DataApiBillingNotProvisionedError,
  dataApiPortalConfigurationProblems,
  findDataApiCustomer,
  getDataApiStripeClient,
  inspectDataApiBillingConfig,
} from "@/lib/data-api/billing";
import {
  billingError,
  billingHttpErrorResponse,
  billingJson,
  readEmptyBillingBody,
  requireBillingSameOrigin,
} from "@/lib/data-api/billing/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const REDIRECT_SCHEMA = "cambridgetcg.data-api-billing-redirect/1" as const;

function providerId(value: string | { readonly id: string }): string {
  return typeof value === "string" ? value : value.id;
}

function validPortalSession(
  session: Stripe.BillingPortal.Session,
  expected: { readonly customerId: string; readonly configurationId: string; readonly returnUrl: string; readonly livemode: boolean },
): boolean {
  let url: URL;
  try {
    url = new URL(session.url);
  } catch {
    return false;
  }
  return (
    session.livemode === expected.livemode
    && session.customer === expected.customerId
    && providerId(session.configuration) === expected.configurationId
    && session.return_url === expected.returnUrl
    && url.protocol === "https:" && url.username === "" && url.password === "" && url.port === ""
    && url.hostname === "billing.stripe.com"
  );
}

/**
 * Opens Stripe's billing portal for the account's membership/data-API customer
 * in the active billing environment, so a subscriber can switch plans or cancel.
 * Independent of checkout intake: cancelling stays open even if new sales pause.
 */
export async function POST(request: Request): Promise<Response> {
  try {
    requireBillingSameOrigin(request);
    await readEmptyBillingBody(request);
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return billingError("authentication_required", "Sign in to manage your membership plan.", 401);

    const inspected = inspectDataApiBillingConfig();
    if (!inspected.ok) return billingError("portal_unavailable", "Membership billing is not configured.", 503);
    const config = inspected.config;
    const configurationId = config.portalConfigurationId;
    if (configurationId === null) return billingError("portal_unavailable", "The membership billing portal is not configured.", 503);

    const customerId = await findDataApiCustomer(userId, { environment: config.environment });
    if (customerId === null) {
      return billingError("portal_not_available", "This account has no membership billing record to manage.", 409);
    }

    const returnUrl = `${new URL(request.url).origin}/account/data`;
    const stripe = getDataApiStripeClient(config);
    const configuration = await stripe.billingPortal.configurations.retrieve(configurationId, { expand: ["features.subscription_update.products"] });
    const problems = dataApiPortalConfigurationProblems(configuration, config);
    if (problems.length > 0) {
      console.error("[data-api/portal POST] the portal configuration did not verify", problems.join(","));
      return billingError("portal_configuration_mismatch", "The membership billing portal configuration did not verify.", 503);
    }
    const portal = await stripe.billingPortal.sessions.create({ customer: customerId, configuration: configurationId, return_url: returnUrl });
    if (!validPortalSession(portal, { customerId, configurationId, returnUrl, livemode: config.livemode })) {
      return billingError("portal_session_mismatch", "The Stripe billing portal session did not verify.", 503);
    }
    return billingJson({ schema: REDIRECT_SCHEMA, kind: "portal" as const, url: portal.url });
  } catch (error) {
    const requestError = billingHttpErrorResponse(error);
    if (requestError) return requestError;
    if (error instanceof DataApiBillingNotProvisionedError) return billingError(error.code, error.message, 503);
    console.error("[data-api/portal POST] unavailable", error instanceof Error ? error.name : "UnknownError");
    return billingError("portal_unavailable", "The membership billing portal is unavailable right now.", 503);
  }
}
