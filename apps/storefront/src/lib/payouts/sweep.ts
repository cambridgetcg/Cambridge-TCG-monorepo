// Automated payout cron.
//
// Runs from /api/cron/maintenance. Finds trades and auctions that are
// (a) owed to the seller (lib/payouts/owed.ts), (b) past their hold period,
// and (c) owned by a seller with stripe_connect_payouts_enabled = true —
// then calls the existing recordTradePayout / recordAuctionPayout with
// method='stripe_connect'. Those paths already handle the Stripe Transfer
// (with idempotency keys), the DB stamp, and the seller email.
//
// Earned money is not automatically withheld from a seller by fraud
// signal — escrow already protects the buyer (funds held until receipt
// is confirmed; disputes refund the wronged party). The graduated
// payout hold (tier payout_hold_days) is the protective delay.
//
// Failures are per-row — one seller's disabled account doesn't block the
// rest of the sweep. A failure on our side (our key, its permissions, our
// connection) is also named in `stripeFailure`, so the cron can record the
// sweep as failed. When Stripe refuses our key the sweep stops there: every
// other row would be refused too. The rows stay owed and the next run tries
// them again. Every run is rate-capped to keep the Stripe API exposure
// bounded even in pathological backlogs.

import { query } from "@/lib/db";
import { owedAuctionSql, owedTradeSql } from "./owed";
import { stripeFailureKind, type StripeFailureKind } from "./stripe-failure";

const MAX_PAYOUTS_PER_RUN = 50;
// Auctions don't carry a per-auction hold; use a platform default.
const AUCTION_HOLD_DAYS = 3;

export interface PayoutSweepResult {
  tradesPaid: number;
  auctionsPaid: number;
  tradeFailures: Array<{ id: string; error: string }>;
  auctionFailures: Array<{ id: string; error: string }>;
  throttled: boolean;    // true if we hit MAX_PAYOUTS_PER_RUN
  /** The last failure on our side; null when every failure was a seller's own. */
  stripeFailure: StripeFailureKind | null;
}

export async function runPayoutSweep(): Promise<PayoutSweepResult> {
  const result: PayoutSweepResult = {
    tradesPaid: 0,
    auctionsPaid: 0,
    tradeFailures: [],
    auctionFailures: [],
    throttled: false,
    stripeFailure: null,
  };

  let budget = MAX_PAYOUTS_PER_RUN;

  // ── Trades ──
  // Owed AND completed_at + payout_hold_days < NOW() AND seller's Connect is live.
  // The graduated payout hold (payout_hold_days) is the protective delay;
  // the legacy is_suspended skip is kept as a harmless no-op (nothing
  // sets is_suspended any more). Earned money is not withheld by fraud
  // signal — escrow already protects the buyer.
  const tradeRows = await query(
    `SELECT t.id
       FROM market_trades t
       JOIN users u ON u.id = t.seller_id
       LEFT JOIN trust_profiles tp ON tp.user_id = t.seller_id
      WHERE ${owedTradeSql("t")}
        AND t.completed_at + make_interval(days => COALESCE(t.payout_hold_days, 0)) < NOW()
        AND u.stripe_connect_payouts_enabled = true
        AND COALESCE(tp.is_suspended, false) = false
      ORDER BY t.completed_at ASC
      LIMIT $1`,
    [budget]
  );

  const { recordTradePayout } = await import("@/lib/market/db");
  for (const row of tradeRows.rows) {
    if (budget <= 0) { result.throttled = true; break; }
    budget--;
    try {
      const r = await recordTradePayout({ tradeId: row.id, method: "stripe_connect" });
      if (r.ok) result.tradesPaid++;
      else {
        result.tradeFailures.push({ id: row.id, error: r.error });
        result.stripeFailure = r.stripeFailure ?? result.stripeFailure;
      }
    } catch (err) {
      result.tradeFailures.push({
        id: row.id,
        error: err instanceof Error ? err.message : "Unknown error",
      });
      result.stripeFailure = stripeFailureKind(err) ?? result.stripeFailure;
    }
    if (result.stripeFailure === "authentication") return result;
  }

  if (budget <= 0) return result;

  // ── Auctions ──
  // Owed AND paid_at + AUCTION_HOLD_DAYS < NOW() AND seller Connect live.
  // Same protective hold + legacy is_suspended skip as the trades sweep above.
  const auctionRows = await query(
    `SELECT a.id
       FROM auctions a
       JOIN users u ON u.id = a.seller_user_id
       LEFT JOIN trust_profiles tp ON tp.user_id = a.seller_user_id
      WHERE ${owedAuctionSql("a")}
        AND a.paid_at + make_interval(days => $1) < NOW()
        AND u.stripe_connect_payouts_enabled = true
        AND COALESCE(tp.is_suspended, false) = false
      ORDER BY a.paid_at ASC
      LIMIT $2`,
    [AUCTION_HOLD_DAYS, budget]
  );

  const { recordAuctionPayout } = await import("@/lib/auction/db");
  for (const row of auctionRows.rows) {
    if (budget <= 0) { result.throttled = true; break; }
    budget--;
    try {
      const r = await recordAuctionPayout({ auctionId: row.id, method: "stripe_connect" });
      if (r.ok) result.auctionsPaid++;
      else {
        result.auctionFailures.push({ id: row.id, error: r.error });
        result.stripeFailure = r.stripeFailure ?? result.stripeFailure;
      }
    } catch (err) {
      result.auctionFailures.push({
        id: row.id,
        error: err instanceof Error ? err.message : "Unknown error",
      });
      result.stripeFailure = stripeFailureKind(err) ?? result.stripeFailure;
    }
    if (result.stripeFailure === "authentication") return result;
  }

  return result;
}
