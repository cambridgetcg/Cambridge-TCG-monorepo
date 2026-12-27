/**
 * Email queue handler for `portfolio_risk_digest` (Collector / Pro / Business).
 *
 * Re-checks entitlement and recomputes the user's derived movers & risk flags
 * at send time (re-fetch-at-send-time covenant). Cancels cleanly if the user
 * no longer holds `portfolio-risk-digest` or has no tracked holdings/movers.
 */

import { query } from "@/lib/db";
import { readAccountEntitlement } from "@/lib/data-api/entitlements";
import { computeUserPortfolioRiskSummary } from "@/lib/portfolio/risk-digest";
import { registerQueueHandler, type QueueHandlerResult, type QueueRow } from "../queue";
import { escapeHtml, renderLayout } from "../layout";
import { sendEmail } from "../send";

export async function handlePortfolioRiskDigest(row: QueueRow): Promise<QueueHandlerResult> {
  const userId = row.user_id;
  const userRes = await query(`SELECT email, name FROM users WHERE id = $1`, [userId]);
  const user = userRes.rows[0];
  if (!user?.email) return { kind: "cancelled", reason: "user missing email" };

  const { entitlement } = await readAccountEntitlement(userId);
  if (!entitlement.features.includes("portfolio-risk-digest")) {
    return { kind: "cancelled", reason: "plan no longer includes portfolio-risk-digest" };
  }

  const summary = await computeUserPortfolioRiskSummary(userId, entitlement);
  if (!summary.setIndicesRead && summary.movers.length === 0 && summary.riskFlags.length === 0) {
    // Not an all-clear: nothing was checked. The queue tries again.
    return { kind: "failed", error: "set indices unavailable" };
  }
  if (summary.trackedSkus === 0 || (summary.movers.length === 0 && summary.riskFlags.length === 0)) {
    return { kind: "cancelled", reason: "no portfolio movers or risk signals" };
  }

  const greeting = user.name ? escapeHtml(String(user.name)) : "there";
  const moverRows = summary.movers.slice(0, 6).map((m) => {
    const label = escapeHtml(m.cardName ?? m.sku.toUpperCase());
    const delta = m.changePct7d === null
      ? "—"
      : `${m.changePct7d >= 0 ? "+" : ""}${m.changePct7d.toFixed(1)}%`;
    return `<tr>
      <td style="padding:6px 8px;border-bottom:1px solid #e5e0d8;">${label} <span style="color:#787066;font-size:11px;">(${escapeHtml(m.setCode.toUpperCase())} ×${m.quantity} · ${escapeHtml(m.asOf)})</span></td>
      <td style="padding:6px 8px;border-bottom:1px solid #e5e0d8;text-align:right;font-family:monospace;">£${m.latestGbp.toFixed(2)}</td>
      <td style="padding:6px 8px;border-bottom:1px solid #e5e0d8;text-align:right;font-family:monospace;">${escapeHtml(delta)}</td>
    </tr>`;
  }).join("");

  const riskItems = summary.riskFlags.map((flag) =>
    `<li style="margin:0 0 8px;"><strong>${escapeHtml(flag.title)}:</strong> ${escapeHtml(flag.detail)}</li>`,
  ).join("");

  const html = renderLayout({
    preheader: `${summary.pricedSkus > 0 ? `${summary.pricedSkus} priced holding${summary.pricedSkus === 1 ? "" : "s"}, ` : ""}${summary.riskFlags.length} concentration/volatility watch note${summary.riskFlags.length === 1 ? "" : "s"}.`,
    heading: "Weekly portfolio risk digest",
    bodyHtml: `
      <p style="margin:0 0 12px;">Hi ${greeting},</p>
      <p style="margin:0 0 16px;">
        Here is your weekly summary across <strong>${summary.trackedSkus}</strong> tracked SKU${summary.trackedSkus === 1 ? "" : "s"}
        using Cambridge-derived GBP benchmarks (<code>ctcg.market-derived/v1</code>).
      </p>
      ${summary.riskFlags.length > 0 ? `
        <div style="background:#f3f0e9;border-radius:8px;padding:14px 16px;margin:16px 0;font-size:13px;color:#201d18;">
          <p style="margin:0 0 8px;"><strong>Concentration &amp; volatility watch</strong></p>
          <ul style="margin:0;padding-left:18px;line-height:1.5;">${riskItems}</ul>
        </div>
      ` : ""}
      ${summary.setIndicesRead ? "" : `<p style="margin:0 0 16px;">Not every set index could be read when this was written, so a fall in one of your sets may be missing here.</p>`}
      ${moverRows ? `
        <table style="width:100%;border-collapse:collapse;font-size:13px;margin:16px 0;">
          <thead>
            <tr style="text-align:left;color:#5e574c;border-bottom:2px solid #d7d0c4;">
              <th style="padding:6px 8px;">Card</th>
              <th style="padding:6px 8px;text-align:right;">Derived GBP</th>
              <th style="padding:6px 8px;text-align:right;">7d</th>
            </tr>
          </thead>
          <tbody>${moverRows}</tbody>
        </table>
      ` : ""}
      <p style="margin:0 0 12px;font-size:12px;color:#5e574c;">
        Derived figures are factual benchmarks, not financial advice or offers to buy or sell.
        Inspect your holdings at <a href="https://cambridgetcg.com/account/portfolio" style="color:#36634d;">/account/portfolio</a>
        or set and game indices at <a href="https://cambridgetcg.com/market/pulse" style="color:#36634d;">/market/pulse</a>.
      </p>
    `,
  });

  const sent = await sendEmail({
    to: String(user.email),
    subject: `Weekly portfolio risk digest: ${summary.trackedSkus} tracked card${summary.trackedSkus === 1 ? "" : "s"} & ${summary.riskFlags.length} watch note${summary.riskFlags.length === 1 ? "" : "s"}`,
    html,
    unsubscribe: { userId, category: "follow_activity" },
  });

  if (!sent.ok) {
    if (sent.error === "suppressed_by_preference" || sent.error === "suppressed_by_memorial") {
      return { kind: "cancelled", reason: sent.error };
    }
    return { kind: "failed", error: sent.error };
  }
  return { kind: "sent", messageId: sent.messageId };
}

registerQueueHandler("portfolio_risk_digest", handlePortfolioRiskDigest);
