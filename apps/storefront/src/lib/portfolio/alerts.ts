// Price-alert domain logic.
//
// Life cycle:
//   create (POST /api/portfolio/alerts) → enforces plan alert cap, saves row
//   evaluate (runPriceAlertSweep, called from maintenance cron) → compares
//     latest servable derived GBP reference price (ctcg.market-derived/v1)
//     against threshold; if crossed, queues portfolio_price_alert via
//     email_queue with per-day idempotency key and stamps last_notified_at
//   user toggles or deletes (PATCH/DELETE /api/portfolio/alerts/[id])
//
// Re-notification policy: once an alert fires, it won't re-fire within 7
// days for the same alert row — prevents flapping if the price oscillates
// around the threshold.
//
// Source boundary: evaluates ONLY Cambridge-derived market_reference_prices
// (never display-only raw CardRush/TCGplayer or paused Cardmarket rows).

import { query } from "@/lib/db";
import { entitlementFor } from "@/lib/data-api/plans";
import { MAX_REFERENCE_SKUS, readReferencePrices } from "@/lib/data-api/reads";
import { scheduleEmail } from "@/lib/email/queue";

export type AlertDirection = "above" | "below";

export interface PriceAlert {
  id: string;
  user_id: string;
  sku: string;
  direction: AlertDirection;
  threshold_gbp: string;
  enabled: boolean;
  last_notified_at: string | null;
  card_name: string | null;
  card_number: string | null;
  image_url: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateAlertArgs {
  userId: string;
  sku: string;
  direction: AlertDirection;
  thresholdGbp: number;
  cardName?: string | null;
  cardNumber?: string | null;
  imageUrl?: string | null;
  note?: string | null;
}

export async function listAlerts(userId: string): Promise<PriceAlert[]> {
  const r = await query(
    `SELECT * FROM portfolio_price_alerts WHERE user_id = $1 ORDER BY created_at DESC`,
    [userId],
  );
  return r.rows.map((row) => ({ ...row, image_url: null })) as PriceAlert[];
}

export async function countActiveAlerts(userId: string): Promise<number> {
  const r = await query(
    `SELECT count(*)::int AS n FROM portfolio_price_alerts WHERE user_id = $1 AND enabled = true`,
    [userId],
  );
  return Number(r.rows[0]?.n ?? 0);
}

export async function hasAlert(userId: string, sku: string, direction: AlertDirection): Promise<boolean> {
  const r = await query(
    `SELECT 1 FROM portfolio_price_alerts WHERE user_id = $1 AND sku = $2 AND direction = $3`,
    [userId, sku, direction],
  );
  return r.rows.length > 0;
}

export async function createAlert(a: CreateAlertArgs): Promise<PriceAlert> {
  const r = await query(
    `INSERT INTO portfolio_price_alerts
       (user_id, sku, direction, threshold_gbp, card_name, card_number, image_url, note)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (user_id, sku, direction) DO UPDATE SET
       threshold_gbp = EXCLUDED.threshold_gbp,
       card_name = COALESCE(EXCLUDED.card_name, portfolio_price_alerts.card_name),
       card_number = COALESCE(EXCLUDED.card_number, portfolio_price_alerts.card_number),
       image_url = COALESCE(EXCLUDED.image_url, portfolio_price_alerts.image_url),
       note = EXCLUDED.note,
       enabled = true,
       last_notified_at = NULL,
       updated_at = NOW()
     RETURNING *`,
    [
      a.userId, a.sku, a.direction, a.thresholdGbp.toFixed(2),
      a.cardName ?? null, a.cardNumber ?? null, null, a.note ?? null,
    ],
  );
  return r.rows[0];
}

export async function setAlertEnabled(id: string, userId: string, enabled: boolean): Promise<boolean> {
  const r = await query(
    `UPDATE portfolio_price_alerts SET enabled = $3, updated_at = NOW(),
       last_notified_at = CASE WHEN $3 THEN NULL ELSE last_notified_at END
     WHERE id = $1 AND user_id = $2`,
    [id, userId, enabled],
  );
  return (r.rowCount ?? 0) > 0;
}

export async function deleteAlert(id: string, userId: string): Promise<boolean> {
  const r = await query(
    `DELETE FROM portfolio_price_alerts WHERE id = $1 AND user_id = $2`,
    [id, userId],
  );
  return (r.rowCount ?? 0) > 0;
}

/** Pure threshold check: above triggers at >= threshold, below at <= threshold. */
export function alertCrossed(direction: AlertDirection, referenceGbp: number, thresholdGbp: number): boolean {
  if (!Number.isFinite(referenceGbp) || !Number.isFinite(thresholdGbp)) return false;
  return direction === "above" ? referenceGbp >= thresholdGbp : referenceGbp <= thresholdGbp;
}

// ── sweep ────────────────────────────────────────────────────────────────

export interface AlertSweepResult {
  considered: number;
  fired: number;
  skipped: number;
}

export interface AlertSweepDeps {
  readonly queryFn?: typeof query;
  readonly readReferencesFn?: typeof readReferencePrices;
  readonly scheduleEmailFn?: typeof scheduleEmail;
  readonly now?: () => Date;
}

const SWEEP_BATCH_LIMIT = 500;
const SKU_RE = /^[a-z0-9][a-z0-9._-]{0,127}$/;

/**
 * Evaluates enabled portfolio price alerts outside their 7-day cooldown against
 * latest servable Cambridge derived GBP reference prices. Queues idempotent
 * emails via email_queue (re-verified at send time by portfolio-price-alert.ts).
 */
export async function runPriceAlertSweep(deps: AlertSweepDeps = {}): Promise<AlertSweepResult> {
  const runQuery = deps.queryFn ?? query;
  const readRefs = deps.readReferencesFn ?? readReferencePrices;
  const enqueue = deps.scheduleEmailFn ?? scheduleEmail;
  const now = (deps.now ?? (() => new Date()))();

  const dueRes = await runQuery(
    `SELECT id, user_id, sku, direction, threshold_gbp, card_name, card_number
       FROM portfolio_price_alerts
      WHERE enabled = true
        AND (last_notified_at IS NULL OR last_notified_at <= NOW() - INTERVAL '7 days')
      ORDER BY last_notified_at NULLS FIRST, created_at ASC
      LIMIT $1`,
    [SWEEP_BATCH_LIMIT],
  );

  const alerts = dueRes.rows as Array<{
    id: string;
    user_id: string;
    sku: string;
    direction: AlertDirection;
    threshold_gbp: string;
    card_name: string | null;
    card_number: string | null;
  }>;

  if (alerts.length === 0) return { considered: 0, fired: 0, skipped: 0 };

  const normalizedSkus = [...new Set(alerts.map(a => a.sku.trim().toLowerCase()).filter(s => SKU_RE.test(s)))];
  if (normalizedSkus.length === 0) return { considered: alerts.length, fired: 0, skipped: alerts.length };

  const latestBySku = new Map<string, { amount: number; asOf: string; confidence: string }>();
  const systemEntitlement = entitlementFor("collector");

  for (let offset = 0; offset < normalizedSkus.length; offset += MAX_REFERENCE_SKUS) {
    const chunk = normalizedSkus.slice(offset, offset + MAX_REFERENCE_SKUS);
    const page = await readRefs({ userId: "system-price-alert-sweep" }, systemEntitlement, { form: "skus", skus: chunk });
    if (page.status === "not-provisioned" || page.status === "unavailable") {
      return { considered: alerts.length, fired: 0, skipped: alerts.length };
    }
    for (const item of page.items) {
      const amount = Number(item.amount);
      if (Number.isFinite(amount)) {
        latestBySku.set(item.sku.toLowerCase(), { amount, asOf: item.asOf, confidence: item.confidence });
      }
    }
  }

  let fired = 0;
  let skipped = 0;

  for (const alert of alerts) {
    const skuKey = alert.sku.trim().toLowerCase();
    const ref = latestBySku.get(skuKey);
    const threshold = Number(alert.threshold_gbp);
    if (!ref || !alertCrossed(alert.direction, ref.amount, threshold)) {
      skipped += 1;
      continue;
    }

    // Queue identifier-only context; the email handler re-fetches the latest
    // servable derived reference at send time (re-fetch-at-send-time covenant).
    await enqueue({
      userId: alert.user_id,
      event: "portfolio_price_alert",
      data: {
        alertId: alert.id,
        sku: skuKey,
        direction: alert.direction,
        thresholdGbp: threshold,
        asOf: ref.asOf,
      },
      scheduledFor: now,
      idempotencyKey: `portfolio_price_alert:${alert.id}:${ref.asOf}`,
    });

    await runQuery(
      `UPDATE portfolio_price_alerts SET last_notified_at = NOW(), updated_at = NOW() WHERE id = $1`,
      [alert.id],
    );
    fired += 1;
  }

  return { considered: alerts.length, fired, skipped };
}
