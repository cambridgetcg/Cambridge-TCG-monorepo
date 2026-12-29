import { NextResponse } from "next/server";
import { runMarketMaintenance } from "@/lib/market/db";
import { runAuctionMaintenance } from "@/lib/auction/db";
import { runPayoutSweep } from "@/lib/payouts/sweep";
import { runAlertSweep } from "@/lib/market/watches";
import { drainEmailQueue } from "@/lib/email/queue";
import { runStreakAtRiskSweep } from "@/lib/email/streak-sweep";
import { runSellerRestockDigest, runBuyerWatchlistDigest } from "@/lib/market/digests";
import { runRetailObservationTick } from "@/lib/portfolio/price-history";
import { runPriceAlertSweep } from "@/lib/portfolio/alerts";
import { runPortfolioRiskDigestSweep } from "@/lib/portfolio/risk-digest";
import { runWishlistMatchSweep } from "@/lib/wishlist/matching";
import { runAnnualSpendRecompute } from "@/lib/membership/spend-sweep";
import { runSubscriptionExpirySweep } from "@/lib/membership/subscription-sweep";
import { runPointsExpirySweep } from "@/lib/membership/points-expiry";
import { runRaffleAutoDraw, retryWinnerNotifications } from "@/lib/rewards/raffle-sweep";
import { runFairnessDigest } from "@/lib/provable-draw/digest";
import { runFairnessSelfAudit } from "@/lib/provable-draw/self-audit";
import { runFairnessDriftCheck } from "@/lib/provable-draw/drift";
import { runTrustScoreRecompute } from "@/lib/escrow/trust-recompute";
import { runDisputeSlaSweep } from "@/lib/trust/dispute-sla-sweep";
import { runVerificationStorageSweep } from "@/lib/trust/verification-storage-sweep";
import { runTradeCompletionSweep } from "@/lib/market/completion";
import { runSwapExpirySweep } from "@/lib/swaps/db";
import { runFraudSweep } from "@/lib/fraud/sweep";
import { runReviewPatternSweep } from "@/lib/reviews/sweep";
import { runExternalRepDecaySweep } from "@/lib/external-rep/sweep";
import { runChargebackReconciler } from "@/lib/payments/chargeback-reconciler";
import { runSavedSearchSweep } from "@/lib/market/saved-searches";
import { expireOffers } from "@/lib/market/offers";
import { expireReturnRequests } from "@/lib/market/returns";
import { expireCancelRequests } from "@/lib/market/trade-cancels";
import { runVacationSweep } from "@/lib/market/vacation";
import { runValuationSnapshotSweep } from "@/lib/portfolio/valuation";
import { runDoorRetentionSweep } from "@/lib/feedback/retention";
import { recordMaintenance } from "@/lib/observability/job-outcomes";
import { runObservabilityRetentionSweep } from "@/lib/observability/retention";
import { runSignedActSweep } from "@/lib/agents/signed-act-sweep";
import { runMemberKeyReminderSweep } from "@/lib/datafeed/member-key-reminders";
import { requireCronAuth } from "@/lib/cron-auth";

// Documented development-only cron secret. Locally CRON_SECRET is usually
// unset, so requireCronAuth fails closed with 503 and the ENTIRE sweep —
// price alerts, offer/return/cancel expiry, saved-search scans, trade
// completion — becomes untestable end-to-end (the walkers couldn't fire a
// single alert). Default value; override with CRON_DEV_SECRET. Trigger with
// `?dev=<value>` or the `x-cron-dev` header. NEVER honoured in production,
// and never when a real CRON_SECRET is configured.
const CRON_DEV_SECRET_DEFAULT = "local-dev";

// The payout sweep meets the same failing payout every minute, so each is
// logged once an hour by each instance. The response still lists them all.
let loggedPayoutFailures = { hour: "", seen: new Set<string>() };
function notYetLogged(now: Date, failures: { id: string; error: string }[]) {
  const hour = now.toISOString().slice(0, 13);
  if (loggedPayoutFailures.hour !== hour) loggedPayoutFailures = { hour, seen: new Set() };
  const { seen } = loggedPayoutFailures;
  const fresh = failures.filter(f => !seen.has(`${f.id} ${f.error}`));
  for (const f of fresh) seen.add(`${f.id} ${f.error}`);
  return fresh;
}

export async function GET(request: Request) {
  const denied = requireCronAuth(request);
  if (denied) {
    const isDevUnsecured =
      process.env.NODE_ENV !== "production" && !process.env.CRON_SECRET?.trim();
    const devSecret = (process.env.CRON_DEV_SECRET || CRON_DEV_SECRET_DEFAULT).trim();
    const provided =
      new URL(request.url).searchParams.get("dev") ?? request.headers.get("x-cron-dev");
    if (!(isDevUnsecured && provided === devSecret)) {
      return denied;
    }
    console.warn(
      "[cron] maintenance authorised via DEV secret (development only, CRON_SECRET unset).",
    );
  }

  const start = Date.now();
  // Run pipelines independently — a failure in one shouldn't block the
  // others. Per-pipeline status is returned so the cron log is debuggable.
  // Streak sweep runs once per UTC day (20:00) — cheap guard so every
  // minute doesn't re-run it. scheduleEmail() is idempotent by key, so
  // even a double-trigger would be harmless, but we skip the SELECT.
  const now = new Date();
  const runStreakSweep =
    now.getUTCHours() === 20 && now.getUTCMinutes() < 2;
  // Price history tick — once per UTC day (03:00), avoids hitting the
  // wholesale API more than needed. runRetailObservationTick is internally
  // idempotent-per-day so over-triggering is harmless.
  const runPriceTick =
    now.getUTCHours() === 3 && now.getUTCMinutes() < 2;

  const results = await Promise.allSettled([
    runMarketMaintenance(),
    runAuctionMaintenance(),
    runPayoutSweep(),
    runAlertSweep(),
    drainEmailQueue({ limit: 100 }),
    runStreakSweep ? runStreakAtRiskSweep() : Promise.resolve(null),
    // Weekly digests — self-gate to Monday 09:00 UTC + atomic digest_runs claim.
    runSellerRestockDigest(),
    runBuyerWatchlistDigest(),
    // Liquidity mining ran here until 2026-07-06 — paused with the
    // collectors-first decision (rewards paid store credit, which no
    // longer has a spending door), and removed 2026-11-24.
    // The trade-in + custom-quote sweeps lived here until the desk was
    // fully retired (it bought cards for store credit / cash, which the
    // collectors-first platform no longer does).
    // Portfolio price-history sampler
    runPriceTick ? runRetailObservationTick() : Promise.resolve(null),
    // Portfolio price-alert evaluator — runs right after the price tick so
    // we evaluate against the freshest sample. Idempotent per alert+day
    // via the queue's idempotency_key, so minute cadence is fine.
    runPriceAlertSweep(),
    // Wishlist matching — same shape, different direction: finds wanted
    // cards now available at ≤ max_price. Per-wishlist-item idempotency
    // key + 7-day cooldown like price alerts.
    runWishlistMatchSweep(),
    // Annual spend recompute — self-gates to 02:00 UTC daily
    runAnnualSpendRecompute(),
    // Subscription expiry catch-up sweep
    runSubscriptionExpirySweep(),
    // Points expiry — self-gates to 02:30 UTC daily
    runPointsExpirySweep(),
    // Raffle auto-draw + winner email
    runRaffleAutoDraw(),
    // Catch-up: notify winners whose first email failed
    retryWinnerNotifications(),
    // Draw digest — hashes revealed draws into a Merkle root. Later rewrites
    // become independently detectable only against a root retained elsewhere.
    runFairnessDigest(),
    // Draw self-audit — samples revealed draws and re-runs their receipt math
    // to detect inconsistency or corruption, not biased entropy selection.
    runFairnessSelfAudit(),
    // Distribution drift — daily χ² check per tier/kind; alerts admins when
    // recorded outcomes diverge from recorded/configured weights.
    runFairnessDriftCheck(),
    // Trust score daily recompute + history snapshot. Self-gates to
    // 05:00 UTC; covers users active in the last 90 days.
    runTrustScoreRecompute(),
    // Fraud detection sweep — daily at 04:30 UTC, runs all per-user
    // passes for users active in the last 24h and emits advisory
    // signals for human review. No automatic person-level action.
    runFraudSweep(),
    // Review pattern detection — daily at 04:45 UTC, runs after fraud
    // so reviewer flags get priority over reviewer-pattern flags.
    runReviewPatternSweep(),
    // Saved searches — scan new asks against active saved searches.
    // Idempotent via UNIQUE(search_id, order_id); MAX_PER_RUN=200
    // per tick caps Stripe-API-equivalent fan-out.
    runSavedSearchSweep(),
    // Offers TTL — 48h response window. Idempotent via partial idx
    // on (status IN pending|countered).
    expireOffers(),
    // Returns request TTL — 7d seller response window. Idempotent
    // via partial idx on status='requested'.
    expireReturnRequests(),
    // Trade-cancellation TTL — 12h other-party response window.
    // Notifies the requester on expiry; trade continues to its
    // own 24h payment window. Idempotent via partial idx.
    expireCancelRequests(),
    // Seller vacation: scheduled→active on starts_at (pause asks +
    // extend offer/return/cancel response windows by duration);
    // active→ended on ends_at (restore asks). Idempotent via the
    // applied_at / unapplied_at markers on each row.
    runVacationSweep(),
    // Portfolio valuation snapshot — daily total-value row in
    // portfolio_snapshots per active user. Idempotent on
    // UNIQUE(user_id, snapshot_date) — re-runs update today's row.
    runValuationSnapshotSweep(),
    // External-rep decay — daily at 05:15 UTC, re-verifies entries
    // past their 90-day decay clock; downgrades after 3 consecutive
    // failed re-checks.
    runExternalRepDecaySweep(),
    // Chargeback reconciler — daily at 06:00 UTC, polls Stripe for
    // disputes the webhook may have missed. Idempotent via the
    // chargebacks PK so re-discovery is a no-op.
    runChargebackReconciler(),
    // Dispute SLA: auto-escalate 'open' disputes past their response window
    // (trade dispute_window_hours, default 72h) to the admin priority queue.
    // Pure status move — never touches escrow or money. Appended at the end to
    // keep the positional destructuring below aligned.
    runDisputeSlaSweep(),
    // Trade completion: auto-complete shipped trades whose dispute window
    // (the trade's own dispute_window_hours) elapsed with no open dispute/
    // return/cancel, so the payout sweep above can finally fire for them.
    // Appended at the end to keep the positional destructuring aligned.
    runTradeCompletionSweep(),
    // Swap proposals past their own expires_at flip to 'expired'.
    // Appended at the end to keep the positional destructuring aligned.
    runSwapExpirySweep(),
    // Identity storage repair starts from DB references only; it never lists
    // the private bucket. Unlinked pending uploads remain lifecycle-owned.
    runVerificationStorageSweep(),
    // The door tables (0149): feedback past 180 days, the hourly cap's
    // counts past 48 hours, hello counts past 13 months. Self-gates to
    // minute 23; runs whether or not the doors are open. Appended at the
    // end to keep the positional destructuring aligned.
    runDoorRetentionSweep(),
    // The observability tables (0148): hourly counts past 35 days, daily
    // counts and job outcomes past 13 months. Self-gates to minute 23; runs
    // whether or not any counter is on. Appended at the end to keep the
    // positional destructuring aligned.
    runObservabilityRetentionSweep(),
    // Held keys (0152): expired act nonces, and signing keys never
    // confirmed 7 days after binding. Self-gates to minute 23, and runs only
    // while signed acts are open (closed, nothing touches those tables).
    // Appended at the end to keep the positional destructuring aligned.
    runSignedActSweep(),
    // Weekly portfolio risk digest (Collector / Pro / Business) —
    // self-gates to Monday 09:00 UTC + atomic digest_runs claim.
    runPortfolioRiskDigestSweep(),
    // Member data keys in their last days: queues one mail for each, once.
    // Self-gates to minute 23. Appended at the end to keep the positional
    // destructuring aligned.
    runMemberKeyReminderSweep(),
  ]);

  const [market, auctions, payouts, alerts, emails, streakSweep, restockDigest, watchlistDigest, priceTick, priceAlertSweep, wishlistMatchSweep, spendRecompute, subSweep, pointsExpiry, raffleSweep, raffleRetry, fairnessDigest, fairnessAudit, fairnessDrift, trustRecompute, fraudSweep, reviewSweep, savedSearchSweep, offersExpiry, returnsExpiry, cancelExpiry, vacationSweep, valuationSnapshot, externalRepSweep, chargebackReconciler, disputeSlaSweep, tradeCompletionSweep, swapExpirySweep, verificationStorageSweep, doorRetentionSweep, observabilityRetentionSweep, signedActSweep, portfolioRiskDigestSweep, memberKeyReminderSweep] = results;
  const status = {
    market: market.status,
    auctions: auctions.status,
    // Rejected when the failure is ours (Stripe refused our key, or could not
    // be reached), so it is recorded below. One seller's own failure is not.
    payouts:
      payouts.status === "fulfilled"
        ? { status: payouts.value.stripeFailure ? "rejected" : "fulfilled", ...payouts.value }
        : { status: "rejected" },
    alerts:
      alerts.status === "fulfilled"
        ? { status: "fulfilled", ...alerts.value }
        : { status: "rejected" },
    emails:
      emails.status === "fulfilled"
        ? { status: "fulfilled", ...emails.value }
        : { status: "rejected" },
    streakSweep:
      streakSweep.status === "fulfilled" && streakSweep.value != null
        ? { status: "fulfilled", ...streakSweep.value }
        : streakSweep.status === "rejected"
          ? { status: "rejected" }
          : { status: "skipped" },
    restockDigest:
      restockDigest.status === "fulfilled"
        ? (restockDigest.value.skipped ? { status: "skipped" } : { status: "fulfilled", sent: restockDigest.value.sent })
        : { status: "rejected" },
    watchlistDigest:
      watchlistDigest.status === "fulfilled"
        ? (watchlistDigest.value.skipped ? { status: "skipped" } : { status: "fulfilled", sent: watchlistDigest.value.sent })
        : { status: "rejected" },
    priceTick:
      priceTick.status === "fulfilled" && priceTick.value != null
        ? { status: "fulfilled", ...priceTick.value }
        : priceTick.status === "rejected"
          ? { status: "rejected" }
          : { status: "skipped" },
    wishlistMatchSweep:
      wishlistMatchSweep.status === "fulfilled"
        ? { status: "fulfilled", ...wishlistMatchSweep.value }
        : { status: "rejected" },
    priceAlertSweep:
      priceAlertSweep.status === "fulfilled"
        ? { status: "fulfilled", ...priceAlertSweep.value }
        : { status: "rejected" },
    spendRecompute:
      spendRecompute.status === "fulfilled"
        ? (spendRecompute.value.ranInWindow
            ? { status: "fulfilled", ...spendRecompute.value }
            : { status: "skipped" })
        : { status: "rejected" },
    subSweep:
      subSweep.status === "fulfilled"
        ? { status: "fulfilled", ...subSweep.value }
        : { status: "rejected" },
    pointsExpiry:
      pointsExpiry.status === "fulfilled"
        ? (pointsExpiry.value.ranInWindow
            ? { status: "fulfilled", ...pointsExpiry.value }
            : { status: "skipped" })
        : { status: "rejected" },
    raffleSweep:
      raffleSweep.status === "fulfilled"
        ? { status: "fulfilled", ...raffleSweep.value }
        : { status: "rejected" },
    raffleRetry:
      raffleRetry.status === "fulfilled"
        ? { status: "fulfilled", ...raffleRetry.value }
        : { status: "rejected" },
    fairnessDigest:
      fairnessDigest.status === "fulfilled"
        ? (fairnessDigest.value.skipped
            ? { status: "skipped" }
            : { status: "fulfilled", digested: fairnessDigest.value.digested, root: fairnessDigest.value.root })
        : { status: "rejected" },
    fairnessAudit:
      fairnessAudit.status === "fulfilled"
        ? { status: "fulfilled", ...fairnessAudit.value }
        : { status: "rejected" },
    fairnessDrift:
      fairnessDrift.status === "fulfilled"
        ? (fairnessDrift.value.ranInWindow
            ? { status: "fulfilled", ...fairnessDrift.value }
            : { status: "skipped" })
        : { status: "rejected" },
    trustRecompute:
      trustRecompute.status === "fulfilled"
        ? (trustRecompute.value.ranInWindow
            ? { status: "fulfilled", ...trustRecompute.value }
            : { status: "skipped" })
        : { status: "rejected" },
    fraudSweep:
      fraudSweep.status === "fulfilled"
        ? (fraudSweep.value.ranInWindow
            ? { status: "fulfilled", ...fraudSweep.value }
            : { status: "skipped" })
        : { status: "rejected" },
    reviewSweep:
      reviewSweep.status === "fulfilled"
        ? (reviewSweep.value.ranInWindow
            ? { status: "fulfilled", ...reviewSweep.value }
            : { status: "skipped" })
        : { status: "rejected" },
    externalRepSweep:
      externalRepSweep.status === "fulfilled"
        ? (externalRepSweep.value.ranInWindow
            ? { status: "fulfilled", ...externalRepSweep.value }
            : { status: "skipped" })
        : { status: "rejected" },
    // Rejected when a Stripe list could not be read: it did not check everything.
    chargebackReconciler:
      chargebackReconciler.status === "fulfilled"
        ? (chargebackReconciler.value.ranInWindow
            ? { status: chargebackReconciler.value.failedLists.length ? "rejected" : "fulfilled", ...chargebackReconciler.value }
            : { status: "skipped" })
        : { status: "rejected" },
    savedSearchSweep:
      savedSearchSweep.status === "fulfilled"
        ? { status: "fulfilled", ...savedSearchSweep.value }
        : { status: "rejected" },
    offersExpiry:
      offersExpiry.status === "fulfilled"
        ? { status: "fulfilled", ...offersExpiry.value }
        : { status: "rejected" },
    returnsExpiry:
      returnsExpiry.status === "fulfilled"
        ? { status: "fulfilled", ...returnsExpiry.value }
        : { status: "rejected" },
    cancelExpiry:
      cancelExpiry.status === "fulfilled"
        ? { status: "fulfilled", ...cancelExpiry.value }
        : { status: "rejected" },
    valuationSnapshot:
      valuationSnapshot.status === "fulfilled"
        ? { status: "fulfilled", ...valuationSnapshot.value }
        : { status: "rejected" },
    vacationSweep:
      vacationSweep.status === "fulfilled"
        ? { status: "fulfilled", ...vacationSweep.value }
        : { status: "rejected" },
    disputeSlaSweep:
      disputeSlaSweep.status === "fulfilled"
        ? { status: "fulfilled", ...disputeSlaSweep.value }
        : { status: "rejected" },
    tradeCompletionSweep:
      tradeCompletionSweep.status === "fulfilled"
        ? { status: "fulfilled", ...tradeCompletionSweep.value }
        : { status: "rejected" },
    swapExpirySweep:
      swapExpirySweep.status === "fulfilled"
        ? { status: "fulfilled", ...swapExpirySweep.value }
        : { status: "rejected" },
    verificationStorageSweep:
      verificationStorageSweep.status === "fulfilled"
        ? (verificationStorageSweep.value.ranInWindow
            ? { status: "fulfilled", ...verificationStorageSweep.value }
            : { status: "skipped" })
        : { status: "rejected" },
    doorRetentionSweep:
      doorRetentionSweep.status === "fulfilled"
        ? (doorRetentionSweep.value.ranInWindow
            ? { status: "fulfilled", ...doorRetentionSweep.value }
            : { status: "skipped" })
        : { status: "rejected" },
    observabilityRetentionSweep:
      observabilityRetentionSweep.status === "fulfilled"
        ? (observabilityRetentionSweep.value.ranInWindow
            ? { status: "fulfilled", ...observabilityRetentionSweep.value }
            : { status: "skipped" })
        : { status: "rejected" },
    signedActSweep:
      signedActSweep.status === "fulfilled"
        ? (signedActSweep.value.ranInWindow && signedActSweep.value.open
            ? { status: "fulfilled", ...signedActSweep.value }
            : { status: "skipped" })
        : { status: "rejected" },
    portfolioRiskDigest:
      portfolioRiskDigestSweep.status === "fulfilled"
        ? (portfolioRiskDigestSweep.value.skipped
            ? { status: "skipped" }
            : { status: "fulfilled", queued: portfolioRiskDigestSweep.value.queued })
        : { status: "rejected" },
    memberKeyReminders:
      memberKeyReminderSweep.status === "fulfilled"
        ? (memberKeyReminderSweep.value.ranInWindow
            ? { status: "fulfilled", ...memberKeyReminderSweep.value }
            : { status: "skipped" })
        : { status: "rejected" },
    durationMs: Date.now() - start,
  };

  // Counts only; the error's name, never its message.
  if (doorRetentionSweep.status === "rejected") {
    console.error("[cron] door retention sweep failed:", doorRetentionSweep.reason instanceof Error ? doorRetentionSweep.reason.name : "UnknownError");
  }
  if (observabilityRetentionSweep.status === "rejected") {
    console.error("[cron] observability retention sweep failed:", observabilityRetentionSweep.reason instanceof Error ? observabilityRetentionSweep.reason.name : "UnknownError");
  }
  if (signedActSweep.status === "rejected") {
    console.error("[cron] signed-act sweep failed:", signedActSweep.reason instanceof Error ? signedActSweep.reason.name : "UnknownError");
  }
  if (memberKeyReminderSweep.status === "rejected") {
    console.error("[cron] member key reminders failed:", memberKeyReminderSweep.reason instanceof Error ? memberKeyReminderSweep.reason.name : "UnknownError");
  }

  if (market.status === "rejected") console.error("[cron] market maintenance failed:", market.reason);
  if (auctions.status === "rejected") console.error("[cron] auction maintenance failed:", auctions.reason);
  if (payouts.status === "rejected") console.error("[cron] payout sweep failed:", payouts.reason);
  else {
    const failures = [...payouts.value.tradeFailures, ...payouts.value.auctionFailures];
    const fresh = notYetLogged(now, failures);
    if (payouts.value.tradesPaid + payouts.value.auctionsPaid > 0 || fresh.length > 0) {
      console.log(
        `[cron] payouts: ${payouts.value.tradesPaid} trades + ${payouts.value.auctionsPaid} auctions paid; ` +
        `${failures.length} failed` +
        (payouts.value.stripeFailure ? ` (on our side: Stripe ${payouts.value.stripeFailure})` : "") +
        (payouts.value.throttled ? " (throttled)" : "")
      );
    }
    for (const f of fresh) console.error(`[cron] payout failure ${f.id}: ${f.error}`);
  }
  if (alerts.status === "rejected") console.error("[cron] alert sweep failed:", alerts.reason);
  else if (alerts.value.fired > 0 || alerts.value.failures > 0) {
    console.log(
      `[cron] alerts: ${alerts.value.fired} fired, ${alerts.value.failures} failed` +
      (alerts.value.throttled ? " (throttled)" : "")
    );
  }
  if (restockDigest.status === "rejected") console.error("[cron] restock digest failed:", restockDigest.reason);
  else if (!restockDigest.value.skipped) {
    console.log(`[cron] restock digest: sent ${restockDigest.value.sent}`);
  }
  if (watchlistDigest.status === "rejected") console.error("[cron] watchlist digest failed:", watchlistDigest.reason);
  else if (!watchlistDigest.value.skipped) {
    console.log(`[cron] watchlist digest: sent ${watchlistDigest.value.sent}`);
  }
  if (emails.status === "rejected") console.error("[cron] email drain failed:", emails.reason);
  else if (emails.value.picked > 0) {
    console.log(
      `[cron] emails: picked ${emails.value.picked}, ` +
      `sent ${emails.value.sent}, cancelled ${emails.value.cancelled}, ` +
      `failed ${emails.value.failed}, dead ${emails.value.dead}`,
    );
    for (const e of emails.value.errors) {
      console.error(`[cron] email queue error ${e.id} (${e.event}): ${e.error}`);
    }
  }
  if (streakSweep.status === "rejected") console.error("[cron] streak sweep failed:", streakSweep.reason);
  else if (streakSweep.value != null && streakSweep.value.atRiskCount > 0) {
    console.log(
      `[cron] streak sweep: ${streakSweep.value.atRiskCount} at-risk, ` +
      `${streakSweep.value.queuedCount} queued, ${streakSweep.value.errors} errors`,
    );
  }
  if (spendRecompute.status === "rejected") console.error("[cron] spend recompute failed:", spendRecompute.reason);
  else if (spendRecompute.value.ranInWindow) {
    console.log(
      `[cron] spend recompute: ${spendRecompute.value.recomputed} users, ` +
      `${spendRecompute.value.tierChanges} tier changes, ${spendRecompute.value.failures} failures`
    );
  }
  if (pointsExpiry.status === "rejected") console.error("[cron] points expiry failed:", pointsExpiry.reason);
  else if (pointsExpiry.value.ranInWindow && pointsExpiry.value.expired > 0) {
    console.log(
      `[cron] points expiry: ${pointsExpiry.value.expired} users, ` +
      `${pointsExpiry.value.totalPointsExpired} berries expired, ${pointsExpiry.value.failures} failures`
    );
  }
  if (raffleSweep.status === "rejected") console.error("[cron] raffle sweep failed:", raffleSweep.reason);
  else if (raffleSweep.value.drawn > 0) {
    console.log(
      `[cron] raffles: ${raffleSweep.value.drawn} drawn, ${raffleSweep.value.notified} notified, ` +
      `${raffleSweep.value.failures} failures`
    );
  }
  if (raffleRetry.status === "fulfilled" && raffleRetry.value.retried > 0) {
    console.log(`[cron] raffle retry: ${raffleRetry.value.retried} winners notified`);
  }
  if (subSweep.status === "rejected") console.error("[cron] subscription sweep failed:", subSweep.reason);
  else if (subSweep.value.expired > 0) {
    console.log(
      `[cron] subscriptions: ${subSweep.value.expired} expired, ` +
      `${subSweep.value.recalculated} tiers recalculated, ${subSweep.value.failures} failures`
    );
  }
  if (fairnessDigest.status === "rejected") console.error("[cron] fairness digest failed:", fairnessDigest.reason);
  else if (!fairnessDigest.value.skipped) {
    console.log(
      `[cron] fairness digest: ${fairnessDigest.value.digested} leaves → root ${fairnessDigest.value.root?.slice(0, 12)}…`
    );
  }
  if (fairnessAudit.status === "rejected") console.error("[cron] fairness self-audit failed:", fairnessAudit.reason);
  else if (fairnessAudit.value.sampled > 0) {
    console.log(
      `[cron] fairness self-audit: ${fairnessAudit.value.passed}/${fairnessAudit.value.sampled} passed` +
      (fairnessAudit.value.failed > 0 ? ` — ${fairnessAudit.value.failed} FAILED` : "")
    );
    for (const f of fairnessAudit.value.failures) {
      console.error(`[cron] fairness-audit FAIL ${f.source}:${f.id} — ${f.reason}`);
    }
  }
  if (fairnessDrift.status === "rejected") console.error("[cron] fairness drift failed:", fairnessDrift.reason);
  else if (fairnessDrift.value.ranInWindow && fairnessDrift.value.alertsRaised > 0) {
    console.log(
      `[cron] fairness drift: ${fairnessDrift.value.alertsRaised} alert${fairnessDrift.value.alertsRaised === 1 ? "" : "s"} raised ` +
      `across ${fairnessDrift.value.checked} groups checked`
    );
  }
  if (trustRecompute.status === "rejected") console.error("[cron] trust recompute failed:", trustRecompute.reason);
  else if (trustRecompute.value.ranInWindow) {
    console.log(
      `[cron] trust recompute: ${trustRecompute.value.recomputed} recomputed, ` +
      `${trustRecompute.value.snapshots} snapshots, ${trustRecompute.value.failures} failures`
    );
  }
  if (fraudSweep.status === "rejected") console.error("[cron] fraud sweep failed:", fraudSweep.reason);
  else if (fraudSweep.value.ranInWindow) {
    console.log(
      `[cron] fraud sweep: scanned ${fraudSweep.value.scanned}, ` +
      `emitted ${fraudSweep.value.signalsEmitted} signals, ` +
      `${fraudSweep.value.failures} failures`
    );
  }
  if (reviewSweep.status === "rejected") console.error("[cron] review sweep failed:", reviewSweep.reason);
  else if (reviewSweep.value.ranInWindow) {
    console.log(
      `[cron] review pattern sweep: scanned ${reviewSweep.value.scanned}, ` +
      `flags ${reviewSweep.value.flagsRaised}, auto-hidden ${reviewSweep.value.autoHidden}, ` +
      `${reviewSweep.value.failures} failures`
    );
  }
  if (externalRepSweep.status === "rejected") console.error("[cron] external-rep sweep failed:", externalRepSweep.reason);
  else if (externalRepSweep.value.ranInWindow) {
    console.log(
      `[cron] external-rep decay: checked ${externalRepSweep.value.checked}, ` +
      `succeeded ${externalRepSweep.value.succeeded}, failed ${externalRepSweep.value.failed}, ` +
      `downgraded ${externalRepSweep.value.downgraded}`
    );
  }
  if (chargebackReconciler.status === "rejected") console.error("[cron] chargeback reconciler failed:", chargebackReconciler.reason);
  else if (chargebackReconciler.value.ranInWindow) {
    console.log(
      `[cron] chargeback reconciler: fetched ${chargebackReconciler.value.fetched}, ` +
      `new ${chargebackReconciler.value.newlyIngested}, status-changed ${chargebackReconciler.value.statusChanged}, ` +
      `${chargebackReconciler.value.failures} failures` +
      (chargebackReconciler.value.failedLists.length ? `, not read: ${chargebackReconciler.value.failedLists.join(", ")}` : "")
    );
  }
  if (disputeSlaSweep.status === "rejected") console.error("[cron] dispute-sla sweep failed:", disputeSlaSweep.reason);
  else if (disputeSlaSweep.value.escalated > 0) {
    console.log(
      `[cron] dispute-sla: escalated ${disputeSlaSweep.value.escalated} stale dispute(s), ` +
      `oldest ${disputeSlaSweep.value.oldestHoursOpen}h open`
    );
  }
  if (tradeCompletionSweep.status === "rejected") console.error("[cron] trade completion sweep failed:", tradeCompletionSweep.reason);
  else if (tradeCompletionSweep.value.completed > 0 || tradeCompletionSweep.value.failures.length > 0) {
    console.log(
      `[cron] trade completion: ${tradeCompletionSweep.value.completed} auto-completed, ` +
      `${tradeCompletionSweep.value.failures.length} failed`
    );
    for (const f of tradeCompletionSweep.value.failures) {
      console.error(`[cron] trade completion failure ${f.id}: ${f.error}`);
    }
  }
  if (swapExpirySweep.status === "rejected") console.error("[cron] swap expiry sweep failed:", swapExpirySweep.reason);
  else if (swapExpirySweep.value.expired > 0) {
    console.log(`[cron] swap expiry: ${swapExpirySweep.value.expired} proposals expired`);
  }
  if (verificationStorageSweep.status === "rejected") {
    console.error("[cron] verification storage repair failed");
  } else if (verificationStorageSweep.value.ranInWindow) {
    console.log(
      `[cron] verification storage: scanned ${verificationStorageSweep.value.scanned}, ` +
      `linked ${verificationStorageSweep.value.linked}, already-linked ${verificationStorageSweep.value.alreadyLinked}, ` +
      `support-required ${verificationStorageSweep.value.supportRequired}, failures ${verificationStorageSweep.value.failures}`,
    );
  }

  // A rejected sweep is a failed run: say so, and leave a record of it.
  const rejected = Object.entries(status)
    .filter(([, value]) => value === "rejected" || (typeof value === "object" && value.status === "rejected"))
    .map(([name]) => name);
  await recordMaintenance(now, rejected);
  return NextResponse.json(status, { status: rejected.length ? 500 : 200 });
}
