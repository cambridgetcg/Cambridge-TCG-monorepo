import "server-only";
import { createHash } from "node:crypto";
import type Stripe from "stripe";
import { query as storefrontQuery, transaction as storefrontTransaction } from "@/lib/db";
import { DATA_API_SUBSCRIPTION_TYPE } from "@/lib/payments/checkout-session-kind";
import { getDataApiStripeClient } from "./client.server";
import { inspectDataApiBillingConfig, type DataApiBillingConfig } from "./config.server";
import {
  DATA_API_ENDED_STATUSES,
  dataApiSubscriptionSnapshot,
  type DataApiEventReceipt,
  type DataApiSubscriptionSnapshot,
} from "./events";
import { queueDataApiBillingNotice } from "./notifications.server";
import {
  DataApiBillingNotProvisionedError,
  findDataApiCustomer,
  recordDataApiStripeEvent,
  type DataApiBillingQuery,
  type DataApiBillingTransaction,
} from "./store.server";

/**
 * Reconciliation & instant post-checkout sync for membership / data-API
 * subscriptions.
 *
 * 1. reconcileDataApiSubscriptions (called hourly from /api/cron/reconcile-stripe)
 *    repairs any missed or dropped Stripe webhook by checking:
 *      (a) recent completed Checkout sessions (last 48h) typed data_api_subscription
 *      (b) open local rows in data_api_subscriptions for the active environment
 *    and syncing any drift through recordDataApiStripeEvent with deterministic
 *    reconcile receipt ids (evt_rec...), preserving 0142/0153's audit trail and
 *    foreign-key invariants without requiring any schema change.
 *
 * 2. syncDataApiCheckoutSession (called from POST /api/data-api/sync after
 *    Stripe redirects to /account/data?billing=complete&session_id=cs_...)
 *    verifies the caller owns the Checkout session and immediately syncs its
 *    subscription so upgraded limits appear without waiting for a manual refresh.
 */

const CHECKOUT_SESSION_RE = /^cs_(?:test|live)_[A-Za-z0-9]{8,128}$/;
const SUBSCRIPTION_ID_RE = /^sub_[A-Za-z0-9]{8,128}$/;
const MAX_LOCAL_SUBS_PER_SWEEP = 100;
const RECENT_SESSION_WINDOW_SECONDS = 48 * 3600;

export interface DataApiReconcileDeps {
  readonly stripe?: Pick<Stripe, "checkout" | "subscriptions">;
  readonly config?: DataApiBillingConfig;
  readonly query?: DataApiBillingQuery;
  readonly runTransaction?: DataApiBillingTransaction;
  readonly now?: () => Date;
}

export interface DataApiReconcileResult {
  readonly ran: boolean;
  readonly reason?: "not_configured" | "not_provisioned";
  readonly environment?: "test" | "live";
  readonly checkedSessions: number;
  readonly checkedSubscriptions: number;
  readonly synced: number;
  readonly unchanged: number;
  readonly errors: number;
}

export type DataApiCheckoutSyncResult =
  | { readonly ok: true; readonly synced: boolean; readonly planId: string | null; readonly status: string | null }
  | { readonly ok: false; readonly code: string; readonly message: string; readonly status: number };

interface LocalSubscriptionRow {
  stripe_subscription_id: string;
  plan_id: string;
  status: string;
  cancel_at_period_end: boolean;
  current_period_end: string | Date | null;
  last_stripe_event_id: string;
}

function normalizeIso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

function differs(local: LocalSubscriptionRow | undefined, snapshot: DataApiSubscriptionSnapshot, now: Date): boolean {
  if (!local) return true;
  if (snapshot.planId !== null && local.plan_id !== snapshot.planId) return true;
  if (local.status !== snapshot.status) return true;
  if (Boolean(local.cancel_at_period_end) !== snapshot.cancelAtPeriodEnd) return true;
  // A late row holds when its payment became late, never Stripe's period end (store.server.ts). A date
  // still ahead was written before that rule: syncing it starts the grace period.
  if (snapshot.status === "past_due") return local.current_period_end === null || new Date(local.current_period_end) > now;
  if (normalizeIso(local.current_period_end) !== normalizeIso(snapshot.currentPeriodEnd)) return true;
  return false;
}

function reconcileReceiptFor(
  snapshot: DataApiSubscriptionSnapshot,
  source: "reconcile" | "checkout_sync",
  now: Date,
  /** The event the repaired row last took. Without it, a subscription that returns to an earlier state
   * (paid, late, paid again in one period) would look like a repair already made. */
  repairs: string | null = null,
): DataApiEventReceipt {
  const fingerprint = JSON.stringify([
    source,
    snapshot.environment,
    snapshot.subscriptionId,
    snapshot.planId,
    snapshot.status,
    snapshot.cancelAtPeriodEnd,
    snapshot.currentPeriodEnd,
    repairs,
  ]);
  const digest = createHash("sha256").update(fingerprint).digest("hex").slice(0, 32);
  return Object.freeze({
    eventId: `evt_rec${digest}`,
    eventType: source === "checkout_sync" ? "checkout.session.sync" : "reconcile.subscription.sync",
    environment: snapshot.environment,
    livemode: snapshot.environment === "live",
    providerCreatedAt: now.toISOString(),
  });
}

function subscriptionIdFrom(value: string | { readonly id: string } | null | undefined): string | null {
  const id = typeof value === "string" ? value : value?.id;
  return typeof id === "string" && SUBSCRIPTION_ID_RE.test(id) ? id : null;
}

/** Hourly sweep repairing missed or delayed Stripe webhooks for data_api_subscriptions. */
export async function reconcileDataApiSubscriptions(
  deps: DataApiReconcileDeps = {},
): Promise<DataApiReconcileResult> {
  const now = (deps.now ?? (() => new Date()))();
  let config = deps.config;
  if (!config) {
    const inspected = inspectDataApiBillingConfig();
    if (!inspected.ok) {
      return {
        ran: false,
        reason: "not_configured",
        checkedSessions: 0,
        checkedSubscriptions: 0,
        synced: 0,
        unchanged: 0,
        errors: 0,
      };
    }
    config = inspected.config;
  }

  const runQuery = deps.query ?? storefrontQuery;
  const runTx = deps.runTransaction ?? storefrontTransaction;
  const stripe = deps.stripe ?? getDataApiStripeClient(config);

  const localBySubId = new Map<string, LocalSubscriptionRow>();
  try {
    const open = await runQuery(
      `SELECT stripe_subscription_id, plan_id, status, cancel_at_period_end, current_period_end, last_stripe_event_id
         FROM data_api_subscriptions
        WHERE environment = $1 AND status <> ALL($2::text[])
        ORDER BY updated_at ASC
        LIMIT $3`,
      [config.environment, [...DATA_API_ENDED_STATUSES], MAX_LOCAL_SUBS_PER_SWEEP],
    );
    for (const row of open.rows) {
      localBySubId.set(String(row.stripe_subscription_id), row as unknown as LocalSubscriptionRow);
    }
  } catch (error) {
    if (typeof error === "object" && error !== null && (error as { code?: unknown }).code === "42P01") {
      return {
        ran: false,
        reason: "not_provisioned",
        environment: config.environment,
        checkedSessions: 0,
        checkedSubscriptions: 0,
        synced: 0,
        unchanged: 0,
        errors: 0,
      };
    }
    throw error;
  }

  const subIdsToCheck = new Set<string>(localBySubId.keys());
  let checkedSessions = 0;
  let errors = 0;

  // Also sweep completed Checkout sessions from the last 48h in case checkout.session.completed was dropped.
  try {
    const sinceEpoch = Math.floor(now.getTime() / 1000) - RECENT_SESSION_WINDOW_SECONDS;
    const sessions = await stripe.checkout.sessions.list({
      created: { gte: sinceEpoch },
      status: "complete",
      limit: 100,
    });
    for (const session of sessions.data) {
      if (session.livemode !== config.livemode) continue;
      if (session.mode !== "subscription") continue;
      if (session.metadata?.type !== DATA_API_SUBSCRIPTION_TYPE) continue;
      checkedSessions += 1;
      const subId = subscriptionIdFrom(session.subscription as string | { id: string } | null);
      if (subId) subIdsToCheck.add(subId);
    }
  } catch (error) {
    errors += 1;
    console.error("[data-api/reconcile] failed listing checkout sessions", error instanceof Error ? error.name : "UnknownError");
  }

  let checkedSubscriptions = 0;
  let synced = 0;
  let unchanged = 0;

  for (const subId of subIdsToCheck) {
    checkedSubscriptions += 1;
    try {
      const sub = await stripe.subscriptions.retrieve(subId);
      const parsed = dataApiSubscriptionSnapshot(sub, config, subId);
      if (!parsed.ok) continue;

      let local = localBySubId.get(subId);
      if (!local) {
        const lookup = await runQuery(
          `SELECT stripe_subscription_id, plan_id, status, cancel_at_period_end, current_period_end, last_stripe_event_id
             FROM data_api_subscriptions
            WHERE stripe_subscription_id = $1 AND environment = $2`,
          [subId, config.environment],
        );
        local = lookup.rows[0] as unknown as LocalSubscriptionRow | undefined;
      }

      if (!differs(local, parsed.snapshot, now)) {
        unchanged += 1;
        continue;
      }

      const receipt = reconcileReceiptFor(parsed.snapshot, "reconcile", now, local?.last_stripe_event_id ?? null);
      const recorded = await recordDataApiStripeEvent(
        receipt,
        { kind: "sync", snapshot: parsed.snapshot },
        { query: runQuery, runTransaction: runTx, environment: config.environment },
      );
      if (recorded.disposition === "recorded" && recorded.outcome === "applied") {
        synced += 1;
      } else {
        unchanged += 1;
      }
    } catch (error) {
      errors += 1;
      console.error("[data-api/reconcile] failed syncing subscription", error instanceof Error ? error.name : "UnknownError");
    }
  }

  return {
    ran: true,
    environment: config.environment,
    checkedSessions,
    checkedSubscriptions,
    synced,
    unchanged,
    errors,
  };
}

/** Verifies a caller-owned Checkout Session with Stripe and syncs its
 * subscription immediately on post-checkout redirect (/account/data?billing=complete&session_id=...). */
export async function syncDataApiCheckoutSession(
  userId: string,
  sessionId: string,
  deps: DataApiReconcileDeps = {},
): Promise<DataApiCheckoutSyncResult> {
  if (!CHECKOUT_SESSION_RE.test(sessionId)) {
    return { ok: false, code: "invalid_session_id", message: "Invalid Checkout Session id.", status: 400 };
  }
  const config = deps.config ?? (() => {
    const inspected = inspectDataApiBillingConfig();
    return inspected.ok ? inspected.config : null;
  })();
  if (!config) {
    return { ok: false, code: "billing_unavailable", message: "Membership billing is not configured.", status: 503 };
  }
  const expectedPrefix = config.livemode ? "cs_live_" : "cs_test_";
  if (!sessionId.startsWith(expectedPrefix)) {
    return { ok: false, code: "session_mode_mismatch", message: "Checkout Session does not match the active billing mode.", status: 400 };
  }

  const runQuery = deps.query ?? storefrontQuery;
  const runTx = deps.runTransaction ?? storefrontTransaction;
  const stripe = deps.stripe ?? getDataApiStripeClient(config);
  const now = (deps.now ?? (() => new Date()))();

  try {
    const boundCustomer = await findDataApiCustomer(userId, { query: runQuery, environment: config.environment });
    if (boundCustomer === null) {
      return { ok: false, code: "customer_not_found", message: "No billing customer is bound to this account.", status: 404 };
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const sessionCustomer = typeof session.customer === "string" ? session.customer : session.customer?.id ?? null;
    if (
      session.livemode !== config.livemode
      || session.mode !== "subscription"
      || session.metadata?.type !== DATA_API_SUBSCRIPTION_TYPE
      || session.client_reference_id?.toLowerCase() !== userId.toLowerCase()
      || sessionCustomer !== boundCustomer
    ) {
      return { ok: false, code: "session_not_owned", message: "This Checkout Session does not belong to your account.", status: 403 };
    }

    const subId = subscriptionIdFrom(session.subscription as string | { id: string } | null);
    if (!subId) {
      return { ok: true, synced: false, planId: null, status: session.status ?? null };
    }

    const sub = await stripe.subscriptions.retrieve(subId);
    const parsed = dataApiSubscriptionSnapshot(sub, config, subId);
    if (!parsed.ok) {
      return { ok: false, code: parsed.code, message: "The Stripe subscription did not match the billing contract.", status: 409 };
    }

    const receipt = reconcileReceiptFor(parsed.snapshot, "checkout_sync", now);
    const recorded = await recordDataApiStripeEvent(
      receipt,
      { kind: "sync", snapshot: parsed.snapshot },
      { query: runQuery, runTransaction: runTx, environment: config.environment },
    );
    const applied = recorded.disposition === "recorded" && recorded.outcome === "applied";
    if (applied) {
      await queueDataApiBillingNotice("checkout.session.completed", parsed.snapshot, { now: () => now });
    }
    return {
      ok: true,
      synced: applied,
      planId: parsed.snapshot.planId,
      status: parsed.snapshot.status,
    };
  } catch (error) {
    if (error instanceof DataApiBillingNotProvisionedError) {
      return { ok: false, code: error.code, message: error.message, status: 503 };
    }
    console.error("[data-api/sync] unavailable", error instanceof Error ? error.name : "UnknownError");
    return { ok: false, code: "sync_unavailable", message: "Could not verify the subscription right now.", status: 503 };
  }
}
