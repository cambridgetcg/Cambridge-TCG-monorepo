/**
 * Handler for portfolio_price_alert emails — fires when a user's threshold
 * alert is crossed by Cambridge's derived GBP reference price
 * (ctcg.market-derived/v1).
 *
 * Re-fetches the alert row, user email, and latest servable derived reference
 * at send time. Cancels cleanly if the alert was deleted/disabled, if the
 * derived reference is unavailable/revoked, or if the price no longer crosses
 * the threshold. Never cites raw display-only third-party prices.
 */

import { query } from "@/lib/db";
import { entitlementFor } from "@/lib/data-api/plans";
import { readReferencePrices } from "@/lib/data-api/reads";
import { alertCrossed, type AlertDirection } from "@/lib/portfolio/alerts";
import { registerQueueHandler, type QueueHandlerResult, type QueueRow } from "../queue";
import { escapeHtml, renderLayout } from "../layout";
import { sendEmail } from "../send";

interface AlertQueueData {
  alertId: string;
  sku: string;
  direction: AlertDirection;
  thresholdGbp: number;
  asOf?: string;
}

export async function handlePortfolioPriceAlert(row: QueueRow): Promise<QueueHandlerResult> {
  const data = row.data as unknown as AlertQueueData;
  if (!data?.alertId || !data?.sku) {
    return { kind: "failed", error: "missing alertId or sku" };
  }

  const res = await query(
    `SELECT a.id, a.sku, a.direction, a.threshold_gbp, a.enabled, a.card_name, a.card_number,
            u.id AS user_id, u.email, u.name
       FROM portfolio_price_alerts a
       JOIN users u ON u.id = a.user_id
      WHERE a.id = $1`,
    [data.alertId],
  );
  const record = res.rows[0];
  if (!record) return { kind: "cancelled", reason: "alert deleted" };
  if (!record.enabled) return { kind: "cancelled", reason: "alert disabled" };
  if (!record.email) return { kind: "failed", error: "user has no email" };

  const sku = String(record.sku).trim().toLowerCase();
  const direction = record.direction as AlertDirection;
  const threshold = Number(record.threshold_gbp);

  const page = await readReferencePrices(
    { userId: String(record.user_id) },
    entitlementFor("collector"),
    { form: "skus", skus: [sku] },
  );
  if (page.status !== "available" || page.items.length === 0) {
    return { kind: "cancelled", reason: "derived reference unavailable" };
  }
  const latest = page.items[0]!;
  const amount = Number(latest.amount);
  if (!alertCrossed(direction, amount, threshold)) {
    return { kind: "cancelled", reason: "threshold no longer crossed" };
  }

  const label = record.card_name ? String(record.card_name) : sku.toUpperCase();
  const greeting = record.name ? escapeHtml(String(record.name)) : "there";
  const verb = direction === "above" ? "rose to or above" : "dropped to or below";
  const subject = `Price alert: ${label} is now £${amount.toFixed(2)} (derived reference)`;

  const html = renderLayout({
    preheader: `${label} ${verb} your £${threshold.toFixed(2)} target (Cambridge derived reference £${amount.toFixed(2)} as of ${latest.asOf}).`,
    heading: "Portfolio price alert",
    bodyHtml: `
      <p style="margin:0 0 12px;">Hi ${greeting},</p>
      <p style="margin:0 0 16px;">
        <strong style="color:#201d18;">${escapeHtml(label)}</strong>
        ${record.card_number ? `<span style="color:#5e574c;"> (${escapeHtml(String(record.card_number))})</span>` : ""}
        ${verb} your £${threshold.toFixed(2)} target.
      </p>
      <div style="background:#f3f0e9;border-radius:8px;padding:14px 16px;margin:16px 0;">
        <p style="margin:0 0 4px;font-size:13px;color:#5e574c;">Cambridge derived GBP reference</p>
        <p style="margin:0;font-size:22px;color:#36634d;font-weight:700;">£${amount.toFixed(2)}</p>
        <p style="margin:6px 0 0;font-size:12px;color:#5e574c;">
          Your target: ${direction} £${threshold.toFixed(2)}
          · confidence: ${escapeHtml(latest.confidence)}
          · as of ${escapeHtml(latest.asOf)}
        </p>
      </div>
      <p style="margin:0 0 12px;font-size:13px;color:#5e574c;">
        Derived references combine multiple markets under <code>ctcg.market-derived/v1</code> and are reference benchmarks, not offers to buy or sell.
        Inspect attributed per-source listings on <a href="https://cambridgetcg.com/prices?q=${encodeURIComponent(sku)}" style="color:#36634d;">/prices</a>
        or manage your alerts in <a href="https://cambridgetcg.com/account/portfolio" style="color:#36634d;">your portfolio</a>.
      </p>
      <p style="margin:0;font-size:12px;color:#5e574c;">
        This alert won&apos;t re-fire for 7 days unless you edit or re-enable it.
      </p>
    `,
  });

  const sent = await sendEmail({
    to: String(record.email),
    subject,
    html,
    unsubscribe: { userId: String(record.user_id), category: "follow_activity" },
  });

  if (!sent.ok) {
    if (sent.error === "suppressed_by_preference" || sent.error === "suppressed_by_memorial") {
      return { kind: "cancelled", reason: sent.error };
    }
    return { kind: "failed", error: sent.error };
  }
  return { kind: "sent", messageId: sent.messageId };
}

registerQueueHandler("portfolio_price_alert", handlePortfolioPriceAlert);
