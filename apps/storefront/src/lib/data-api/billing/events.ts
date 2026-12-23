import type Stripe from "stripe";
import { DATA_API_SUBSCRIPTION_TYPE, isDataApiSubscriptionObject } from "@/lib/payments/checkout-session-kind";
import type { DataApiBillingMode } from "../posture";
import type { DataApiPlanId } from "../plans";
import { planForPrice, type DataApiBillingConfig, type DataApiPaidPlanId } from "./config.server";

/**
 * What the membership & data-API webhook does with a verified Stripe event.
 * Pure: no database, environment or network. Enforces exact mode matching
 * (test keys refuse live events; live keys refuse test events).
 */

/** Stripe's subscription statuses, as 0142/0153's CHECK lists them. */
export const DATA_API_SUBSCRIPTION_STATUSES = [
  "incomplete", "incomplete_expired", "trialing", "active", "past_due", "canceled", "unpaid", "paused",
] as const;
export type DataApiSubscriptionStatus = (typeof DATA_API_SUBSCRIPTION_STATUSES)[number];

/** The statuses that can entitle; past_due also holds a bounded 3-day grace
 * window in entitlements.ts while Stripe Smart Retries run. unpaid, incomplete,
 * canceled, and paused fall back to free immediately. */
export const DATA_API_ENTITLING_STATUSES: readonly DataApiSubscriptionStatus[] = Object.freeze(["active", "trialing"]);

/** Which open subscription to describe to its holder: the one their current plan comes from. An account
 * can hold two, from two checkout pages paid at once. */
export function subscriptionToDescribe<T extends { readonly planId: DataApiPaidPlanId; readonly status: DataApiSubscriptionStatus }>(
  open: readonly T[],
  currentPlanId: DataApiPlanId,
): T | undefined {
  const inGoodStanding = (one: T) => DATA_API_ENTITLING_STATUSES.includes(one.status);
  return open.find((one) => one.planId === currentPlanId && inGoodStanding(one))
    ?? open.find((one) => one.planId === currentPlanId)
    ?? open.find(inGoodStanding)
    ?? open[0];
}

/** After these Stripe bills no more; 0142's erasure guard waits for one. */
export const DATA_API_ENDED_STATUSES: readonly DataApiSubscriptionStatus[] = Object.freeze(["canceled", "incomplete_expired"]);

export const DATA_API_HANDLED_EVENT_TYPES = Object.freeze([
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
  "invoice.paid",
  "invoice.payment_failed",
  "charge.dispute.created",
] as const);

const IDS = Object.freeze({
  event: /^evt_[A-Za-z0-9]{8,128}$/,
  eventType: /^[a-z][a-z0-9_.]{0,127}$/,
  subscription: /^sub_[A-Za-z0-9]{8,128}$/,
  customer: /^cus_[A-Za-z0-9]{8,64}$/,
  user: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
});

export interface DataApiEventReceipt {
  readonly eventId: string;
  readonly eventType: string;
  readonly environment: DataApiBillingMode;
  readonly livemode: boolean;
  /** Stripe's time for the event; a subscription row never moves back past it. */
  readonly providerCreatedAt: string;
}

export type DataApiWebhookAction =
  | { readonly kind: "ignore"; readonly code: string }
  | { readonly kind: "sync_subscription"; readonly subscriptionId: string };

export type DataApiWebhookPlan =
  | { readonly ok: false; readonly code: "invalid_event" | "live_event_refused" | "test_event_refused" | "connected_event_refused" }
  | { readonly ok: true; readonly receipt: DataApiEventReceipt; readonly action: DataApiWebhookAction };

function epochSeconds(value: unknown): string | null {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0 || value > 253_402_300_799) return null;
  return new Date(value * 1000).toISOString();
}

function providerId(value: unknown, pattern: RegExp): string | null {
  const id = typeof value === "object" && value !== null ? (value as { id?: unknown }).id : value;
  return typeof id === "string" && pattern.test(id) ? id : null;
}

const ignore = (code: string): DataApiWebhookAction => Object.freeze({ kind: "ignore", code });

function actionFor(type: string, object: unknown): DataApiWebhookAction {
  if (!(DATA_API_HANDLED_EVENT_TYPES as readonly string[]).includes(type)) return ignore("unhandled_event_type");
  if (typeof object !== "object" || object === null) return ignore("event_object_missing");
  const value = object as Record<string, unknown> & { metadata?: Stripe.Metadata | null };

  if (type === "checkout.session.completed") {
    // Typed sessions only: every other Checkout belongs to another flow.
    if (value.metadata?.type !== DATA_API_SUBSCRIPTION_TYPE) return ignore("not_data_api_object");
    if (value.mode !== "subscription") return ignore("checkout_not_subscription");
    const subscriptionId = providerId(value.subscription, IDS.subscription);
    return subscriptionId ? { kind: "sync_subscription", subscriptionId } : ignore("checkout_without_subscription");
  }
  if (type === "invoice.payment_failed" || type === "invoice.paid") {
    if (!isDataApiSubscriptionObject(value)) return ignore("not_data_api_object");
    const parent = value.parent as { subscription_details?: { subscription?: unknown } | null } | null | undefined;
    const subscriptionId = providerId(parent?.subscription_details?.subscription ?? value.subscription, IDS.subscription);
    return subscriptionId ? { kind: "sync_subscription", subscriptionId } : ignore("invoice_without_subscription");
  }
  if (type === "charge.dispute.created") {
    return ignore("dispute_logged");
  }
  // customer.subscription.created / updated / deleted / paused / resumed
  if (value.metadata?.type !== DATA_API_SUBSCRIPTION_TYPE) return ignore("not_data_api_object");
  const subscriptionId = providerId(value.id, IDS.subscription);
  return subscriptionId ? { kind: "sync_subscription", subscriptionId } : ignore("invalid_subscription_id");
}

/** Refuses cross-mode and connected-account events outright; everything else is
 * recorded with an action. Defaults to test mode (expectedLivemode = false). */
export function planDataApiWebhookEvent(event: Stripe.Event, expectedLivemode = false): DataApiWebhookPlan {
  const envelope = event as unknown as Record<string, unknown>;
  if (!expectedLivemode && envelope.livemode === true) return { ok: false, code: "live_event_refused" };
  if (expectedLivemode && envelope.livemode === false) return { ok: false, code: "test_event_refused" };
  if (envelope.account !== undefined && envelope.account !== null) return { ok: false, code: "connected_event_refused" };
  const providerCreatedAt = epochSeconds(envelope.created);
  if (
    envelope.object !== "event" || envelope.livemode !== expectedLivemode
    || typeof envelope.id !== "string" || !IDS.event.test(envelope.id)
    || typeof envelope.type !== "string" || !IDS.eventType.test(envelope.type) || providerCreatedAt === null
  ) {
    return { ok: false, code: "invalid_event" };
  }
  const data = envelope.data as { object?: unknown } | undefined;
  return {
    ok: true,
    receipt: Object.freeze({
      eventId: envelope.id,
      eventType: envelope.type,
      environment: expectedLivemode ? "live" : "test",
      livemode: expectedLivemode,
      providerCreatedAt,
    }),
    action: actionFor(envelope.type, data?.object),
  };
}

/** Why a subscription's plan cannot be read from its item. */
export type DataApiPlanUnresolvedCode =
  | "subscription_items_ambiguous" | "subscription_quantity_unsupported" | "subscription_price_unknown";

export interface DataApiSubscriptionSnapshot {
  readonly subscriptionId: string;
  readonly customerId: string;
  readonly environment: DataApiBillingMode;
  /** The account the Checkout was opened for (metadata.user_id). The store
   * checks it against the account that holds the customer. */
  readonly userId: string;
  /** From the subscription's price, never from metadata: a plan change in the portal moves the price.
   * null when no configured plan answers it (a retired price, say), and planUnresolved says why: the
   * store then moves the row it already has (status, period end, cancel flag) and keeps its plan,
   * never creating a row or changing a plan from it. */
  readonly planId: DataApiPaidPlanId | null;
  readonly planUnresolved: DataApiPlanUnresolvedCode | null;
  readonly status: DataApiSubscriptionStatus;
  /** Stripe's date, or cancel_at when that ends the subscription sooner. Stripe moves the period on at
   * renewal, before the money arrives, so on a past_due subscription this is not yet paid for. */
  readonly currentPeriodEnd: string | null;
  /** Set to end at currentPeriodEnd rather than renew, by Stripe's flag or by its cancel_at date. */
  readonly cancelAtPeriodEnd: boolean;
}

export type DataApiSubscriptionSnapshotResult =
  | { readonly ok: true; readonly snapshot: DataApiSubscriptionSnapshot }
  | { readonly ok: false; readonly code: string };

/** The subscription facts retrieved from Stripe, or why it is outside the contract. */
export function dataApiSubscriptionSnapshot(
  subscription: Stripe.Subscription,
  config: DataApiBillingConfig,
  expectedId: string,
): DataApiSubscriptionSnapshotResult {
  const value = subscription as unknown as Record<string, unknown> & {
    metadata?: Stripe.Metadata | null;
    items?: { has_more?: unknown; data?: unknown };
  };
  const fail = (code: string) => ({ ok: false as const, code });
  if (value.object !== "subscription" || value.id !== expectedId) return fail("subscription_mismatch");
  if (value.livemode !== config.livemode) {
    return fail(config.livemode ? "subscription_not_live_mode" : "subscription_not_test_mode");
  }
  if (value.metadata?.type !== DATA_API_SUBSCRIPTION_TYPE) return fail("not_data_api_object");
  const userId = typeof value.metadata.user_id === "string" ? value.metadata.user_id.toLowerCase() : "";
  if (!IDS.user.test(userId)) return fail("subscription_owner_missing");
  const customerId = providerId(value.customer, IDS.customer);
  if (customerId === null) return fail("subscription_customer_invalid");
  const status = value.status;
  if (typeof status !== "string" || !(DATA_API_SUBSCRIPTION_STATUSES as readonly string[]).includes(status)) {
    return fail("subscription_status_unknown");
  }
  if (typeof value.cancel_at_period_end !== "boolean") return fail("subscription_cancel_flag_missing");
  const items = Array.isArray(value.items?.data) ? (value.items.data as Record<string, unknown>[]) : [];
  const item = value.items?.has_more === false && items.length === 1 ? items[0]! : null;
  const periodEnd = item?.current_period_end ?? value.current_period_end;
  // Cancelling in the portal can set cancel_at to the period's end and leave cancel_at_period_end
  // false. A date beyond this period still renews first, so it is not an ending yet.
  const endsByDate = typeof value.cancel_at === "number" && typeof periodEnd === "number" && value.cancel_at <= periodEnd;
  const until = endsByDate ? value.cancel_at : periodEnd;
  const currentPeriodEnd = until === null || until === undefined ? null : epochSeconds(until);
  if (until !== null && until !== undefined && currentPeriodEnd === null) return fail("subscription_period_invalid");
  const planId = item === null || item.quantity !== 1 ? null : planForPrice(config, providerId(item.price, /^price_[A-Za-z0-9]{8,64}$/));
  const planUnresolved: DataApiPlanUnresolvedCode | null = planId !== null ? null
    : item === null ? "subscription_items_ambiguous"
      : item.quantity !== 1 ? "subscription_quantity_unsupported"
        : "subscription_price_unknown";
  return {
    ok: true,
    snapshot: Object.freeze({
      subscriptionId: expectedId,
      customerId,
      environment: config.environment,
      userId,
      planId,
      planUnresolved,
      status: status as DataApiSubscriptionStatus,
      currentPeriodEnd,
      cancelAtPeriodEnd: value.cancel_at_period_end || endsByDate,
    }),
  };
}
