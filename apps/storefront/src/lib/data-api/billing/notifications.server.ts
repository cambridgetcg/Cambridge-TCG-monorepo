import "server-only";
import { scheduleEmail } from "@/lib/email/queue";
import type { DataApiSubscriptionSnapshot } from "./events";

export type DataApiBillingNoticeKind = "activated" | "payment_failed" | "cancel_scheduled";

/** Decides which transactional billing notice (if any) should be queued for a
 * newly applied Stripe event + subscription snapshot. */
export function billingNoticeKindForEvent(
  eventType: string,
  snapshot: DataApiSubscriptionSnapshot,
): DataApiBillingNoticeKind | null {
  if (
    eventType === "checkout.session.completed"
    && (snapshot.status === "active" || snapshot.status === "trialing")
    && snapshot.planId !== null
  ) {
    return "activated";
  }
  if (eventType === "invoice.payment_failed" && snapshot.status === "past_due") {
    return "payment_failed";
  }
  if (
    eventType === "customer.subscription.updated"
    && snapshot.cancelAtPeriodEnd
    && (snapshot.status === "active" || snapshot.status === "trialing")
  ) {
    return "cancel_scheduled";
  }
  return null;
}

/** Queues an idempotent transactional billing notice via email_queue.
 * Never throws: email queue issues must not fail Stripe webhook acknowledgement. */
export async function queueDataApiBillingNotice(
  eventType: string,
  snapshot: DataApiSubscriptionSnapshot,
  deps: { readonly scheduleEmailFn?: typeof scheduleEmail; readonly now?: () => Date } = {},
): Promise<{ queued: boolean; kind: DataApiBillingNoticeKind | null }> {
  const kind = billingNoticeKindForEvent(eventType, snapshot);
  if (kind === null) return { queued: false, kind: null };
  const periodBucket = snapshot.currentPeriodEnd ? snapshot.currentPeriodEnd.slice(0, 10) : "open";
  const idempotencyKey = `data_api_billing:${kind}:${snapshot.subscriptionId}:${periodBucket}`;
  try {
    const enqueue = deps.scheduleEmailFn ?? scheduleEmail;
    await enqueue({
      userId: snapshot.userId,
      event: "data_api_billing_notice",
      data: {
        kind,
        subscriptionId: snapshot.subscriptionId,
        environment: snapshot.environment,
      },
      scheduledFor: (deps.now ?? (() => new Date()))(),
      idempotencyKey,
    });
    return { queued: true, kind };
  } catch (error) {
    console.error(
      "[data-api/billing] failed to queue billing notice",
      kind,
      error instanceof Error ? error.name : "UnknownError",
    );
    return { queued: false, kind };
  }
}
