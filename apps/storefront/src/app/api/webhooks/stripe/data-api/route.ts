import type Stripe from "stripe";
import {
  DataApiBillingNotProvisionedError,
  dataApiSubscriptionSnapshot,
  getDataApiStripeClient,
  hasDataApiStripeEvent,
  inspectDataApiBillingConfig,
  planDataApiWebhookEvent,
  queueDataApiBillingNotice,
  recordDataApiStripeEvent,
  type DataApiBillingConfig,
  type DataApiEventDecision,
} from "@/lib/data-api/billing";
import { billingError, billingHttpErrorResponse, billingJson, readWebhookBody } from "@/lib/data-api/billing/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const REFUSALS = Object.freeze({
  invalid_event: "The signed event is not a Stripe event this webhook understands.",
  live_event_refused: "Live-mode events are refused while billing runs in Stripe test mode.",
  test_event_refused: "Test-mode events are refused while billing runs in Stripe live mode.",
  connected_event_refused: "Connected-account events are refused.",
});

const UNBOUND = new Set(["customer_not_bound", "owner_mismatch"]);

async function subscriptionDecision(
  stripe: Stripe,
  config: DataApiBillingConfig,
  subscriptionId: string,
): Promise<DataApiEventDecision> {
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const snapshot = dataApiSubscriptionSnapshot(subscription, config, subscriptionId);
  return snapshot.ok ? { kind: "sync", snapshot: snapshot.snapshot } : { kind: "ignore", code: snapshot.code };
}

/**
 * Stripe events (test or live, strictly isolated by the configured Stripe key)
 * for membership & data-API subscriptions. Verifies signatures on the exact raw
 * body, refuses cross-mode events, handles each event id once, and refreshes
 * subscription state directly from Stripe before writing.
 */
export async function POST(request: Request): Promise<Response> {
  try {
    const inspected = inspectDataApiBillingConfig();
    if (!inspected.ok) return billingError("webhook_unavailable", "Membership billing is not configured.", 503);
    const config = inspected.config;

    const signature = request.headers.get("stripe-signature");
    if (signature === null || signature.length < 8 || signature.length > 2048) {
      return billingError("invalid_signature", "A valid Stripe webhook signature is required.", 400);
    }
    const rawBody = await readWebhookBody(request);
    const stripe = getDataApiStripeClient(config);
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, config.webhookSecret);
    } catch {
      return billingError("invalid_signature", "The Stripe webhook signature did not verify.", 400);
    }

    const plan = planDataApiWebhookEvent(event, config.livemode);
    if (!plan.ok) return billingError(plan.code, REFUSALS[plan.code], 400);
    if (await hasDataApiStripeEvent(plan.receipt.eventId)) return billingJson({ received: true as const });

    const decision: DataApiEventDecision = plan.action.kind === "ignore"
      ? plan.action
      : await subscriptionDecision(stripe, config, plan.action.subscriptionId);
    const recorded = await recordDataApiStripeEvent(plan.receipt, decision, { environment: config.environment });
    // An event handled after a newer one changes nothing in the row, but may be the only one that sends
    // its email (a failed payment, say). The snapshot is what Stripe says now, and each email goes once.
    if (recorded.disposition === "recorded" && decision.kind === "sync"
      && (recorded.outcome === "applied" || recorded.code === "older_than_recorded")) {
      await queueDataApiBillingNotice(plan.receipt.eventType, decision.snapshot);
    }
    if (recorded.disposition === "recorded" && recorded.code === "dispute_logged") {
      console.error(`[webhooks/stripe/data-api] dispute event recorded: ${plan.receipt.eventType} ${plan.receipt.eventId}`);
    }
    const unresolved = decision.kind === "sync" ? decision.snapshot.planUnresolved : null;
    const outsideContract = plan.action.kind === "sync_subscription" && (decision.kind === "ignore" || unresolved !== null);
    if (recorded.disposition === "recorded" && (outsideContract || UNBOUND.has(recorded.code))) {
      const detail = unresolved !== null && unresolved !== recorded.code ? ` (plan unresolved: ${unresolved})` : "";
      console.error(`[webhooks/stripe/data-api] ${plan.receipt.eventType} ${plan.receipt.eventId} ${recorded.outcome}: ${recorded.code}${detail}`);
    }
    return billingJson({ received: true as const });
  } catch (error) {
    const requestError = billingHttpErrorResponse(error);
    if (requestError) return requestError;
    if (error instanceof DataApiBillingNotProvisionedError) return billingError(error.code, error.message, 503);
    console.error("[webhooks/stripe/data-api POST] unavailable", error instanceof Error ? error.name : "UnknownError");
    return billingError("webhook_unavailable", "The Stripe event could not be durably processed.", 503);
  }
}
