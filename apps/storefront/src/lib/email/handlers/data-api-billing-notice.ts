/**
 * Essential transactional billing notices for Cambridge TCG membership & data
 * plans (activated, payment_failed with 3-day grace window, cancel_scheduled).
 *
 * Re-fetches the user email and live data_api_subscriptions row at send time
 * (re-fetch-at-send-time covenant): cancels cleanly if state moved on (for
 * example if a past_due payment succeeded before drain, or cancellation was
 * reversed). Sends as essential transactional mail (omits unsubscribe).
 */

import { query } from "@/lib/db";
import { DATA_API_PAST_DUE_GRACE_DAYS, ENTITLING_SUBSCRIPTION } from "@/lib/data-api/entitlements";
import { DATA_API_PLANS, type DataApiPlanId } from "@/lib/data-api/plans";
import type { DataApiBillingNoticeKind } from "@/lib/data-api/billing/notifications.server";
import { registerQueueHandler, type QueueHandlerResult, type QueueRow } from "../queue";
import { escapeHtml, renderLayout } from "../layout";
import { sendEmail } from "../send";

interface BillingNoticeQueueData {
  kind: DataApiBillingNoticeKind;
  subscriptionId: string;
  environment?: string;
}

const VALID_KINDS = new Set<DataApiBillingNoticeKind>(["activated", "payment_failed", "cancel_scheduled"]);

export async function handleDataApiBillingNotice(row: QueueRow): Promise<QueueHandlerResult> {
  const data = row.data as unknown as BillingNoticeQueueData;
  if (!data?.subscriptionId || !VALID_KINDS.has(data.kind)) {
    return { kind: "failed", error: "invalid billing notice payload" };
  }

  const res = await query(
    `SELECT s.plan_id, s.status, s.cancel_at_period_end, s.current_period_end, s.environment,
            ${ENTITLING_SUBSCRIPTION} AS entitling, u.email, u.name
       FROM data_api_subscriptions s
       JOIN users u ON u.id = s.user_id
      WHERE s.stripe_subscription_id = $1 AND s.user_id = $2`,
    [data.subscriptionId, row.user_id],
  );
  const record = res.rows[0];
  if (!record) return { kind: "cancelled", reason: "subscription not found" };
  if (!record.email) return { kind: "failed", error: "user has no email" };

  const status = String(record.status);
  const cancelAtPeriodEnd = record.cancel_at_period_end === true;
  const planId = String(record.plan_id) as DataApiPlanId;
  const plan = DATA_API_PLANS[planId];
  if (!plan) return { kind: "failed", error: `unknown plan_id: ${planId}` };

  // Re-verify state at send time so obsolete notices never go out.
  if (data.kind === "activated" && status !== "active" && status !== "trialing") {
    return { kind: "cancelled", reason: `subscription status is ${status}` };
  }
  if (data.kind === "payment_failed" && status !== "past_due") {
    return { kind: "cancelled", reason: `subscription recovered (${status})` };
  }
  if (data.kind === "cancel_scheduled" && (!cancelAtPeriodEnd || (status !== "active" && status !== "trialing"))) {
    return { kind: "cancelled", reason: "cancellation no longer pending" };
  }

  const greeting = record.name ? escapeHtml(String(record.name)) : "there";
  // On a late payment this is when it became late, so the 3 days run from it (billing/store.server.ts).
  const until = record.current_period_end ? new Date(record.current_period_end as string | Date) : null;
  const minute = (at: Date) => `${at.toISOString().slice(0, 16).replace("T", " ")} UTC`;
  const periodEnd = until ? minute(until) : null;
  const graceEnd = until ? minute(new Date(until.getTime() + DATA_API_PAST_DUE_GRACE_DAYS * 86_400_000)) : null;

  let subject: string;
  let heading: string;
  let preheader: string;
  let bodyHtml: string;

  if (data.kind === "activated") {
    subject = `Your Cambridge TCG ${plan.name} plan is active`;
    heading = `Welcome to Cambridge TCG ${plan.name}`;
    preheader = `Your ${plan.name} limits (${plan.requestsPerMonthPerAccount.toLocaleString("en-GB")} req/mo, ${plan.requestsPerMinutePerKey} req/min) are now live.`;
    bodyHtml = `
      <p style="margin:0 0 12px;">Hi ${greeting},</p>
      <p style="margin:0 0 16px;">
        Your <strong>Cambridge TCG ${escapeHtml(plan.name)}</strong> membership is now active.
      </p>
      <div style="background:#f3f0e9;border-radius:8px;padding:14px 16px;margin:16px 0;font-size:13px;color:#201d18;">
        <p style="margin:0 0 6px;"><strong>Plan limits now active:</strong></p>
        <ul style="margin:0;padding-left:18px;line-height:1.6;">
          <li>${plan.requestsPerMinutePerKey.toLocaleString("en-GB")} requests / min per key · ${plan.requestsPerMonthPerAccount.toLocaleString("en-GB")} requests / month</li>
          <li>Up to ${plan.maxActiveKeys} active API keys · ${plan.maxBatchResolveSize.toLocaleString("en-GB")} SKUs / batch resolve</li>
          <li>${plan.historyDays === null ? "Full derived market history" : `${plan.historyDays}-day derived history`}</li>
        </ul>
      </div>
      <p style="margin:0 0 12px;font-size:13px;color:#5e574c;">
        Create or manage your REST &amp; Data MCP keys at
        <a href="https://cambridgetcg.com/account/data" style="color:#36634d;">cambridgetcg.com/account/data</a>,
        or see set and game indices at
        <a href="https://cambridgetcg.com/market/pulse" style="color:#36634d;">cambridgetcg.com/market/pulse</a>.
      </p>
      <p style="margin:0;font-size:12px;color:#5e574c;">
        VAT invoices, receipts, tier switching, and cancellation are always available in the Stripe billing portal from your account page.
        Operated by Cambridge TCG Limited (VAT GB 509919752).
      </p>
    `;
  } else if (data.kind === "payment_failed") {
    subject = `Action needed: your Cambridge TCG ${plan.name} renewal payment failed`;
    // Stripe keeps retrying after the grace period ends, and each new unpaid period sends one of these.
    const inGrace = record.entitling === true && graceEnd !== null;
    heading = inGrace ? `Renewal payment failed — ${DATA_API_PAST_DUE_GRACE_DAYS}-day grace active` : "Renewal payment failed";
    preheader = inGrace
      ? `Your ${plan.name} API & MCP limits stay on until ${graceEnd} while Stripe retries. Update your card to keep them.`
      : `Update your card to get your ${plan.name} API & MCP limits back.`;
    bodyHtml = `
      <p style="margin:0 0 12px;">Hi ${greeting},</p>
      <p style="margin:0 0 16px;">
        Stripe could not collect the renewal payment for your <strong>Cambridge TCG ${escapeHtml(plan.name)}</strong> membership.
      </p>
      <div style="background:#fdf2f2;border-radius:8px;padding:14px 16px;margin:16px 0;font-size:13px;color:#201d18;">
        ${inGrace
          ? `<p style="margin:0 0 6px;"><strong>Your ${escapeHtml(plan.name)} access stays on until ${graceEnd}</strong>, the end of our ${DATA_API_PAST_DUE_GRACE_DAYS}-day grace period, while Stripe retries payment.</p>
        <p style="margin:0;color:#5e574c;">
          If no payment has gone through by then, your keys step back to Free tier limits (your keys and portfolio data stay intact). Stripe may still try your card after that, and your ${escapeHtml(plan.name)} limits come back once a payment goes through.
        </p>`
          : `<p style="margin:0 0 6px;"><strong>Your ${escapeHtml(plan.name)} limits are off until the payment goes through.</strong></p>
        <p style="margin:0;color:#5e574c;">Stripe may still try your card for the full price, and the limits come back once a payment goes through. Your keys and portfolio data stay intact.</p>`}
      </div>
      <p style="margin:0 0 12px;font-size:13px;color:#201d18;">
        Pay now or update your payment method in the Stripe billing portal:
        <a href="https://cambridgetcg.com/account/data#membership-plan" style="color:#36634d;font-weight:600;">Manage subscription →</a>
      </p>
    `;
  } else {
    subject = `Your Cambridge TCG ${plan.name} cancellation is scheduled`;
    heading = "Cancellation confirmed";
    preheader = periodEnd
      ? `Your ${plan.name} plan stays active until ${periodEnd}, then moves cleanly to Free.`
      : `Your ${plan.name} plan will move cleanly to Free at the end of the current period.`;
    bodyHtml = `
      <p style="margin:0 0 12px;">Hi ${greeting},</p>
      <p style="margin:0 0 16px;">
        Your <strong>Cambridge TCG ${escapeHtml(plan.name)}</strong> subscription is scheduled to cancel at the end of the current billing period${periodEnd ? ` (<strong>${periodEnd}</strong>)` : ""}.
      </p>
      <p style="margin:0 0 12px;font-size:13px;color:#5e574c;">
        You will not be billed for another period. If you switched plan during this one, Stripe still settles the difference when it ends. Your full ${escapeHtml(plan.name)} limits stay active until then, after which your account moves cleanly to the Free tier — your collection records and exports remain yours.
      </p>
      <p style="margin:0;font-size:13px;color:#5e574c;">
        Changed your mind? Until your plan ends, you can resume it in the billing portal at
        <a href="https://cambridgetcg.com/account/data#membership-plan" style="color:#36634d;">cambridgetcg.com/account/data</a>.
      </p>
    `;
  }

  const html = renderLayout({ preheader, heading, bodyHtml });
  const sent = await sendEmail({
    to: String(record.email),
    subject,
    html,
  });

  if (!sent.ok) {
    if (sent.error === "suppressed_by_memorial") {
      return { kind: "cancelled", reason: sent.error };
    }
    return { kind: "failed", error: sent.error };
  }
  return { kind: "sent", messageId: sent.messageId };
}

registerQueueHandler("data_api_billing_notice", handleDataApiBillingNotice);
