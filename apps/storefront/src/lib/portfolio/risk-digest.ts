/**
 * Weekly portfolio risk digest (`portfolio-risk-digest` plan feature —
 * Collector, Pro, Business).
 *
 * Computes strictly from Cambridge-derived market benchmarks
 * (`ctcg.market-derived/v1`, never raw display-only third-party prices):
 *   1. 7-day movers across a user's tracked `portfolio_cards` SKUs
 *   2. Set concentration risk (when a single set accounts for >= 50% of held SKUs)
 *   3. Set index 7d/30d drawdown or volatility swings (>= 10% move)
 *
 * The reads answer with each series' newest level however old it is, so a
 * series that stopped would repeat its last move every week. Only figures made
 * within DIGEST_FIGURE_MAX_AGE_DAYS count, and each says its date.
 *
 * Two surfaces share the same pure computation:
 *   - Weekly Monday 09:00 UTC email sweep (`runPortfolioRiskDigestSweep`,
 *     claim-gated in `digest_runs`, enqueues idempotent `portfolio_risk_digest`
 *     jobs into `email_queue`)
 *   - On-demand member API (`GET /api/account/portfolio/risk-digest`, gated on
 *     the `portfolio-risk-digest` entitlement feature)
 */

import { query } from "@/lib/db";
import { entitlingSubscriptionFor, readAccountEntitlement } from "@/lib/data-api/entitlements";
import { DATA_API_PLANS, entitlementFor, type DataApiEntitlement } from "@/lib/data-api/plans";
import { dataApiActiveBillingEnvironment } from "@/lib/data-api/posture";
import {
  MAX_REFERENCE_SKUS,
  readMarketIndices,
  readReferenceHistory,
  readReferencePrices,
} from "@/lib/data-api/reads";
import { scheduleEmail } from "@/lib/email/queue";
import { gameFromSku } from "@/lib/games/sku-game";
import { normalizeAndParse } from "@cambridge-tcg/sku";

const RUN_INTERVAL_HOURS = 23;
/** Only the price lookups stop here; the set checks read every holding. */
const MAX_HOLDINGS_PRICED = 50;
const MAX_HISTORY_LOOKUPS = 20;
const MAX_USERS_PER_SWEEP = 250;
/** A weekly digest reports the week since the one before: a figure this many
 * days old, or older, belonged to that one. The age is counted when the email
 * is composed, so this holds while it goes out on its own Monday. */
export const DIGEST_FIGURE_MAX_AGE_DAYS = 7;
/** Every set series of a game at once: Pokémon alone has 268 mapped sets, and a
 * shorter list would leave its last sets out of the warnings without a word. */
const MAX_SET_SERIES = 1000;
const SKU_RE = /^[a-z0-9][a-z0-9._-]{0,127}$/;

export interface PortfolioHoldingRow {
  sku: string;
  cardName: string | null;
  setCode: string | null;
  quantity: number;
}

export interface PortfolioMover {
  sku: string;
  cardName: string | null;
  setCode: string;
  quantity: number;
  latestGbp: number;
  priorGbp: number | null;
  changePct7d: number | null;
  asOf: string;
  confidence: string;
}

export interface PortfolioRiskFlag {
  kind: "set_concentration" | "set_drawdown" | "price_volatility";
  severity: "info" | "watch";
  title: string;
  detail: string;
}

export interface PortfolioRiskSummary {
  generatedAt: string;
  trackedSkus: number;
  pricedSkus: number;
  movers: PortfolioMover[];
  riskFlags: PortfolioRiskFlag[];
  /** False when a game's set indices could not be read, so its falls were not checked. */
  setIndicesRead: boolean;
}

/** A holding's set. ST15-20 and the like are one shop shelf for several starter
 * decks, so there the SKU names the set. */
function setOf(h: PortfolioHoldingRow): string {
  const shelf = h.setCode !== null && /^st\d+-\d+$/i.test(h.setCode);
  return ((shelf ? null : h.setCode) ?? normalizeAndParse(h.sku)?.set ?? "").toLowerCase();
}

/** Whether a derived figure dated asOf (YYYY-MM-DD) belongs to the digest made at now. */
function isCurrentFigure(asOf: string, now: Date): boolean {
  const today = Date.parse(`${now.toISOString().slice(0, 10)}T00:00:00Z`);
  const ageDays = (today - Date.parse(`${asOf}T00:00:00Z`)) / 86_400_000;
  return ageDays < DIGEST_FIGURE_MAX_AGE_DAYS;
}

/** Pure analyzer turning holding rows + derived reference/index reads into factual movers & risk flags. */
export function buildPortfolioRiskSummary(args: {
  holdings: readonly PortfolioHoldingRow[];
  movers: readonly PortfolioMover[];
  setSwings?: readonly { game: string; setCode: string; market: string; asOf: string; change7d: number | null; change30d: number | null }[];
  setIndicesRead?: boolean;
  now?: Date;
}): PortfolioRiskSummary {
  const now = args.now ?? new Date();
  const riskFlags: PortfolioRiskFlag[] = [];

  // 1. Set concentration check across held quantities (>= 50% in one set with >= 4 cards).
  const totalQty = args.holdings.reduce((sum, h) => sum + Math.max(1, h.quantity), 0);
  if (totalQty >= 4) {
    // Games share set codes (st01 is One Piece and Dragon Ball), so count per game.
    // SEALED is the shelf for every sealed product, not a set.
    const bySet = new Map<string, [set: string, copies: number]>();
    for (const h of args.holdings) {
      const set = setOf(h).toUpperCase();
      if (!set || set === "SEALED") continue;
      const key = `${gameFromSku(h.sku) ?? ""}:${set}`;
      bySet.set(key, [set, (bySet.get(key)?.[1] ?? 0) + Math.max(1, h.quantity)]);
    }
    const topSet = [...bySet.values()].sort((a, b) => b[1] - a[1])[0];
    if (topSet) {
      const sharePct = Math.round((topSet[1] / totalQty) * 100);
      if (sharePct >= 50) {
        riskFlags.push({
          kind: "set_concentration",
          severity: sharePct >= 75 ? "watch" : "info",
          title: `High concentration in ${topSet[0]} (${sharePct}% of tracked copies)`,
          detail: `${topSet[1]} of ${totalQty} tracked cards sit in ${topSet[0]}. Set-wide reprints or banlist changes would affect a large share of your portfolio.`,
        });
      }
    }
  }

  // 2. Large individual card swings (>= 15% over 7d).
  const sharpDrops = args.movers.filter((m) => m.changePct7d !== null && m.changePct7d <= -15);
  if (sharpDrops.length > 0) {
    const worst = [...sharpDrops].sort((a, b) => (a.changePct7d ?? 0) - (b.changePct7d ?? 0))[0]!;
    riskFlags.push({
      kind: "price_volatility",
      severity: "watch",
      title: `${sharpDrops.length} held card${sharpDrops.length === 1 ? "" : "s"} fell ≥15% over 7 days`,
      detail: `Steepest 7-day drop: ${worst.cardName ?? worst.sku.toUpperCase()} (${worst.changePct7d!.toFixed(1)}% to £${worst.latestGbp.toFixed(2)} derived reference on ${worst.asOf}).`,
    });
  }

  // 3. Set index swings (>= 10% 30-day drawdown on a set the user holds).
  for (const swing of args.setSwings ?? []) {
    if (swing.change30d !== null && swing.change30d <= -10) {
      riskFlags.push({
        kind: "set_drawdown",
        severity: "watch",
        title: `${swing.setCode.toUpperCase()} (${swing.market}) index down ${Math.abs(swing.change30d).toFixed(1)}% over 30 days`,
        detail: `Chain-linked derived index for ${swing.setCode.toUpperCase()} moved ${swing.change30d.toFixed(1)}% over the 30 days to ${swing.asOf}${swing.change7d !== null ? ` (${swing.change7d.toFixed(1)}% 7d)` : ""}.`,
      });
    }
  }

  const rankedMovers = [...args.movers].sort((a, b) => {
    const absA = a.changePct7d === null ? -1 : Math.abs(a.changePct7d);
    const absB = b.changePct7d === null ? -1 : Math.abs(b.changePct7d);
    if (absB !== absA) return absB - absA;
    return b.latestGbp - a.latestGbp;
  });

  return {
    generatedAt: now.toISOString(),
    trackedSkus: args.holdings.length,
    pricedSkus: args.movers.length,
    movers: rankedMovers.slice(0, 10),
    riskFlags: riskFlags.slice(0, 6),
    setIndicesRead: args.setIndicesRead ?? true,
  };
}

/** Computes a user's live portfolio mover & risk summary from derived tables. */
export async function computeUserPortfolioRiskSummary(
  userId: string,
  entitlement: DataApiEntitlement,
  deps: {
    readonly queryFn?: typeof query;
    readonly readReferencesFn?: typeof readReferencePrices;
    readonly readHistoryFn?: typeof readReferenceHistory;
    readonly readIndicesFn?: typeof readMarketIndices;
    readonly now?: () => Date;
  } = {},
): Promise<PortfolioRiskSummary> {
  const runQuery = deps.queryFn ?? query;
  const readRefs = deps.readReferencesFn ?? readReferencePrices;
  const readHist = deps.readHistoryFn ?? readReferenceHistory;
  const readIdx = deps.readIndicesFn ?? readMarketIndices;
  const now = (deps.now ?? (() => new Date()))();

  const res = await runQuery(
    `SELECT sku, MAX(card_name) AS card_name, MAX(set_code) AS set_code, SUM(quantity)::int AS quantity
       FROM portfolio_cards
      WHERE user_id = $1 AND quantity > 0
      GROUP BY sku
      ORDER BY SUM(quantity) DESC, sku ASC`,
    [userId],
  );
  const holdings: PortfolioHoldingRow[] = res.rows
    .map((r) => ({
      sku: String(r.sku ?? "").trim().toLowerCase(),
      cardName: r.card_name ? String(r.card_name) : null,
      setCode: r.set_code ? String(r.set_code).trim().toLowerCase() : null,
      quantity: Math.max(1, Number(r.quantity ?? 1)),
    }))
    .filter((h) => SKU_RE.test(h.sku));

  if (holdings.length === 0) {
    return buildPortfolioRiskSummary({ holdings: [], movers: [], now });
  }

  const skus = holdings.slice(0, MAX_HOLDINGS_PRICED).map((h) => h.sku);
  const refBySku = new Map<string, { amount: number; asOf: string; setCode: string; confidence: string }>();
  for (let offset = 0; offset < skus.length; offset += MAX_REFERENCE_SKUS) {
    const chunk = skus.slice(offset, offset + MAX_REFERENCE_SKUS);
    const page = await readRefs({ userId }, entitlement, { form: "skus", skus: chunk });
    if (page.status !== "available") break;
    for (const item of page.items) {
      const amount = Number(item.amount);
      if (Number.isFinite(amount) && isCurrentFigure(item.asOf, now)) {
        refBySku.set(item.sku.toLowerCase(), {
          amount,
          asOf: item.asOf,
          setCode: item.setCode,
          confidence: item.confidence,
        });
      }
    }
  }

  const fromDate = new Date(now.getTime() - 14 * 86_400_000).toISOString().slice(0, 10);
  const pricedHoldings = holdings.filter((h) => refBySku.has(h.sku)).slice(0, MAX_HISTORY_LOOKUPS);
  const movers: PortfolioMover[] = [];

  for (const holding of pricedHoldings) {
    const latest = refBySku.get(holding.sku)!;
    let priorGbp: number | null = null;
    let changePct7d: number | null = null;
    try {
      const hist = await readHist({ userId }, entitlement, { sku: holding.sku, from: fromDate, limit: 20 });
      if (hist.status === "available" && hist.items.length >= 2) {
        const targetMs = Date.parse(`${latest.asOf}T00:00:00Z`) - 7 * 86_400_000;
        const candidate = [...hist.items]
          .reverse()
          .find((pt) => Date.parse(`${pt.asOf}T00:00:00Z`) <= targetMs);
        const prior = Number(candidate?.amount);
        if (Number.isFinite(prior) && prior > 0 && candidate?.asOf !== latest.asOf) {
          priorGbp = prior;
          changePct7d = ((latest.amount - prior) / prior) * 100;
        }
      }
    } catch {
      // History lookup failure keeps latest price without 7d delta.
    }
    movers.push({
      sku: holding.sku,
      cardName: holding.cardName,
      setCode: latest.setCode,
      quantity: holding.quantity,
      latestGbp: latest.amount,
      priorGbp,
      changePct7d,
      asOf: latest.asOf,
      confidence: latest.confidence,
    });
  }

  // Check 30d set index swings for sets the user holds.
  // A holding counts only for its own game when its SKU names one.
  const heldSetsOf = (game: string) =>
    new Set(holdings.filter((h) => (gameFromSku(h.sku) ?? game) === game).map(setOf).filter(Boolean));
  let setIndicesRead = true;
  const setSwings: { game: string; setCode: string; market: string; asOf: string; change7d: number | null; change30d: number | null }[] = [];
  for (const game of ["one-piece", "pokemon"]) {
    const heldSets = heldSetsOf(game);
    if (heldSets.size === 0) continue;
    try {
      const idx = await readIdx({ userId }, entitlement, { game, scope: "sets", limit: MAX_SET_SERIES });
      if (idx.status === "unavailable") setIndicesRead = false;
      if (idx.status !== "available") continue;
      for (const item of idx.items) {
        const code = item.point.setCode?.toLowerCase();
        if (!code || !heldSets.has(code) || !isCurrentFigure(item.point.asOf, now)) continue;
        const d7 = item.changes.d7 === null ? null : Number(item.changes.d7.changePercent);
        const d30 = item.changes.d30 === null ? null : Number(item.changes.d30.changePercent);
        setSwings.push({
          game,
          setCode: code,
          market: item.point.market,
          asOf: item.point.asOf,
          change7d: d7 !== null && Number.isFinite(d7) ? d7 : null,
          change30d: d30 !== null && Number.isFinite(d30) ? d30 : null,
        });
      }
    } catch {
      setIndicesRead = false;
    }
  }

  return buildPortfolioRiskSummary({ holdings, movers, setSwings, setIndicesRead, now });
}

// ── Weekly sweep (Monday 09:00 UTC) ─────────────────────────────────────

function isWeeklyWindow(now: Date): boolean {
  return now.getUTCDay() === 1 && now.getUTCHours() === 9;
}

export interface PortfolioRiskDigestSweepResult {
  skipped: boolean;
  queued: number;
}

export async function runPortfolioRiskDigestSweep(
  deps: {
    readonly force?: boolean;
    readonly queryFn?: typeof query;
    readonly scheduleEmailFn?: typeof scheduleEmail;
    readonly now?: () => Date;
  } = {},
): Promise<PortfolioRiskDigestSweepResult> {
  const now = (deps.now ?? (() => new Date()))();
  if (!deps.force && !isWeeklyWindow(now)) return { skipped: true, queued: 0 };

  const runQuery = deps.queryFn ?? query;
  const enqueue = deps.scheduleEmailFn ?? scheduleEmail;

  const claimed = await runQuery(
    `INSERT INTO digest_runs (kind, last_run_at)
     VALUES ('portfolio_risk_digest', NOW())
     ON CONFLICT (kind) DO UPDATE
        SET last_run_at = NOW(), updated_at = NOW()
      WHERE digest_runs.last_run_at IS NULL
         OR digest_runs.last_run_at < NOW() - make_interval(hours => $1)
     RETURNING kind`,
    [RUN_INTERVAL_HOURS],
  );
  if (claimed.rows.length === 0) return { skipped: true, queued: 0 };

  const billingEnv = dataApiActiveBillingEnvironment();
  const paidDigestPlans = Object.values(DATA_API_PLANS)
    .filter((p) => p.features.includes("portfolio-risk-digest"))
    .map((p) => p.id);

  let eligibleUsers: Array<{ user_id: string }> = [];
  try {
    const res = await runQuery(
      `SELECT DISTINCT s.user_id
         FROM data_api_subscriptions s
         JOIN portfolio_cards pc ON pc.user_id = s.user_id
        WHERE ${entitlingSubscriptionFor("$1")}
          AND s.plan_id = ANY($2::text[])
        LIMIT $3`,
      [billingEnv, paidDigestPlans, MAX_USERS_PER_SWEEP],
    );
    eligibleUsers = res.rows as Array<{ user_id: string }>;
  } catch (error) {
    if (typeof error === "object" && error !== null && (error as { code?: unknown }).code === "42P01") {
      return { skipped: true, queued: 0 };
    }
    throw error;
  }

  const weekDate = now.toISOString().slice(0, 10);
  let queued = 0;
  for (const row of eligibleUsers) {
    const userId = String(row.user_id);
    const { entitlement } = await readAccountEntitlement(userId, runQuery, billingEnv).catch(() => ({
      entitlement: entitlementFor("free"),
    }));
    if (!entitlement.features.includes("portfolio-risk-digest")) continue;
    await enqueue({
      userId,
      event: "portfolio_risk_digest",
      data: { weekDate },
      scheduledFor: now,
      idempotencyKey: `portfolio_risk_digest:${userId}:${weekDate}`,
    });
    queued += 1;
  }

  await runQuery(
    `UPDATE digest_runs SET last_sent = $1, updated_at = NOW() WHERE kind = 'portfolio_risk_digest'`,
    [queued],
  ).catch(() => undefined);

  return { skipped: false, queued };
}
