import "server-only";
import { query as dbQuery } from "@/lib/db";
import {
  MIN_PREMIUM_SKUS,
  type DerivedMarketSource,
  type MarketDerivationRun,
  type MarketPremium,
} from "@cambridge-tcg/data-spec";
import type { DataApiEntitlement } from "./plans";
import {
  DERIVED_DATE_RE,
  DERIVED_GAME_RE,
  DERIVED_LEVEL_RE,
  DERIVED_SQL_PRELUDE,
  DERIVED_THREE_FIGURES_RE,
  DataApiQueryError,
  derivedBasePage,
  derivedHistoryWindow,
  derivedIndexItemSql,
  derivedPreludeParams,
  derivedPremiumItemSql,
  derivedReadFailure,
  derivedVisibleSql,
  parseDerivedIndexPointRow,
  parseDerivedPremiumRow,
  type DerivedPage,
  type ReadOptions,
} from "./reads";
import { TREND_BASE_GRACE_DAYS, percentChange } from "./trends";

/**
 * Cross-Market Spread & Regional Divergence Radar (Pro / Business feature
 * `cross-market-radar`).
 *
 * Ranks sets by the last cross-market spread made for each pair, its change
 * over the 7 and 30 days before, and regional index divergence, using
 * Cambridge-derived tables (ctcg.market-derived/v1) with the same read-time
 * revocation and provenance checks as reads.ts. Never exposes raw provider
 * prices or financial advice.
 *
 * Every spread has a CardRush side and CardRush collection stopped on
 * 2026-12-27, so a row can be old while the set's other indices go on
 * (docs/decisions/2026-12-17-cardrush-collection-removed.md). Each figure
 * therefore says its date, and a divergence compares one date only.
 */

export const RADAR_SORTS = ["spread", "widening", "divergence"] as const;
export type RadarSort = (typeof RADAR_SORTS)[number];

export interface RadarQuery {
  game: string;
  minSkus: number;
  /** Non-negative percentage threshold (e.g. 15 means |spreadPercent| >= 15%). */
  minSpreadPct: number;
  sort: RadarSort;
  limit: number;
}

export interface RadarSpreadChange {
  baseAsOf: string;
  baseRatioMedian: string;
  /** Percentage change of ratioMedian relative to baseRatioMedian. */
  ratioChangePct: string;
  /** Change in absolute spread magnitude (|spreadPercent|) in percentage points; positive = widened away from 1.00. */
  spreadDeltaPp: string;
}

export interface RadarRegionalIndex {
  market: DerivedMarketSource;
  asOf: string;
  level: string;
  constituents: number;
  d7ChangePercent: string | null;
  d30ChangePercent: string | null;
}

export interface CrossMarketRadarItem {
  runId: string;
  methodVersion: MarketDerivationRun["methodVersion"];
  asOf: string;
  game: string;
  setCode: string;
  market: DerivedMarketSource;
  baseMarket: DerivedMarketSource;
  ratioP25: string;
  ratioMedian: string;
  ratioP75: string;
  /** Exact decimal 100 * (ratioMedian - 1), e.g. "34" for 1.34 or "-25" for 0.75. */
  spreadPercent: string;
  direction: "market-premium" | "base-premium" | "parity";
  skuCount: number;
  marketLanguages: string[];
  baseLanguages: string[];
  changes: {
    d7: RadarSpreadChange | null;
    d30: RadarSpreadChange | null;
  };
  regionalIndices: RadarRegionalIndex[];
  /** Max minus min 7d regional index move in percentage points, over the
   * indices that share the newest date in regionalIndices; null when fewer
   * than two of those report a 7d change. */
  regionalDivergence7dPct: string | null;
  /** Neutral, factual, dated summary grounded solely in the derived numbers above. */
  signalSummary: string;
  /** Sorted deduplicated contributing sources across both the premium pair and regional indices. */
  sources: DerivedMarketSource[];
}

const MAX_RADAR_LIMIT = 100;
const DEFAULT_RADAR_LIMIT = 25;
const MAX_MIN_SKUS = 10_000;
const MAX_MIN_SPREAD_PCT = 1_000;
const SPREAD_PCT_RE = /^\d{1,4}(?:\.\d{1,2})?$/;

export function parseRadarQuery(params: URLSearchParams): RadarQuery {
  const allowed = ["game", "minSkus", "minSpreadPct", "sort", "limit"];
  const values = new Map<string, string>();
  for (const key of new Set(params.keys())) {
    if (!allowed.includes(key)) throw new DataApiQueryError(`Unknown parameter ${key.slice(0, 40)}`);
    if (params.getAll(key).length > 1) throw new DataApiQueryError(`Duplicate ${key}`);
    const value = params.get(key)!;
    if (value !== "") values.set(key, value);
  }

  const rawGame = values.get("game");
  if (!rawGame) throw new DataApiQueryError("game is required");
  if (rawGame.length > 64 || !DERIVED_GAME_RE.test(rawGame)) throw new DataApiQueryError("Invalid game");

  const rawMinSkus = values.get("minSkus");
  let minSkus: number = MIN_PREMIUM_SKUS;
  if (rawMinSkus !== undefined) {
    if (!/^\d+$/.test(rawMinSkus) || Number(rawMinSkus) < MIN_PREMIUM_SKUS || Number(rawMinSkus) > MAX_MIN_SKUS) {
      throw new DataApiQueryError(`minSkus must be ${MIN_PREMIUM_SKUS}–${MAX_MIN_SKUS}`);
    }
    minSkus = Number(rawMinSkus);
  }

  const rawMinSpread = values.get("minSpreadPct");
  let minSpreadPct = 0;
  if (rawMinSpread !== undefined) {
    if (!SPREAD_PCT_RE.test(rawMinSpread) || Number(rawMinSpread) > MAX_MIN_SPREAD_PCT) {
      throw new DataApiQueryError(`minSpreadPct must be 0–${MAX_MIN_SPREAD_PCT}`);
    }
    minSpreadPct = Number(rawMinSpread);
  }

  const rawSort = values.get("sort") ?? "spread";
  if (!(RADAR_SORTS as readonly string[]).includes(rawSort)) {
    throw new DataApiQueryError(`sort must be one of: ${RADAR_SORTS.join(", ")}`);
  }

  const rawLimit = values.get("limit");
  let limit = DEFAULT_RADAR_LIMIT;
  if (rawLimit !== undefined) {
    if (!/^\d+$/.test(rawLimit) || Number(rawLimit) < 1 || Number(rawLimit) > MAX_RADAR_LIMIT) {
      throw new DataApiQueryError(`Limit must be 1–${MAX_RADAR_LIMIT}`);
    }
    limit = Number(rawLimit);
  }

  return { game: rawGame, minSkus, minSpreadPct, sort: rawSort as RadarSort, limit };
}

// ── Exact decimal arithmetic (scaled hundredths of a percent) ───────────

function pctToHundredths(value: string): bigint {
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) throw new TypeError(`Derived radar value has invalid percent: ${value}`);
  const sign = match[1] === "-" ? -1n : 1n;
  const whole = BigInt(match[2]!);
  const frac = BigInt((match[3] ?? "").padEnd(2, "0"));
  return sign * (whole * 100n + frac);
}

function hundredthsToDecimal(units: bigint): string {
  if (units === 0n) return "0";
  const neg = units < 0n;
  const mag = neg ? -units : units;
  const digits = mag.toString().padStart(3, "0");
  const whole = digits.slice(0, -2);
  const frac = digits.slice(-2).replace(/0+$/, "");
  return `${neg ? "-" : ""}${whole}${frac ? `.${frac}` : ""}`;
}

function absBigInt(value: bigint): bigint {
  return value < 0n ? -value : value;
}

// ── SQL ─────────────────────────────────────────────────────────────────

const RADAR_SQL = `WITH ${DERIVED_SQL_PRELUDE}, latest_premiums AS (
      SELECT DISTINCT ON (p.set_code, p.market, p.base_market)
        p.run_id, p.method_version, p.as_of, p.game, p.set_code, p.market, p.base_market,
        p.ratio_p25, p.ratio_median, p.ratio_p75, p.sku_count, p.sources,
        p.market_languages, p.base_languages, r.input_evidence
      FROM market_premiums p JOIN market_derivation_runs r ON r.id = p.run_id
      WHERE p.game = $5 AND p.sku_count >= $6::int AND ${derivedVisibleSql("p", "r")}
      ORDER BY p.set_code, p.market, p.base_market, p.as_of DESC
    ), latest_set_indices AS (
      SELECT DISTINCT ON (i.set_code, i.market) i.*, r.input_evidence
      FROM market_indices i JOIN market_derivation_runs r ON r.id = i.run_id
      WHERE i.game = $5 AND i.set_code IS NOT NULL AND ${derivedVisibleSql("i", "r")}
      ORDER BY i.set_code, i.market, i.as_of DESC
    ), indices_with_trends AS (
      SELECT l.set_code,
        ${derivedIndexItemSql("l", "l.input_evidence")}
          || jsonb_build_object('_bases', jsonb_build_object('d7', idx7.base, 'd30', idx30.base)) AS idx_item
      FROM latest_set_indices l
      LEFT JOIN LATERAL (
        SELECT jsonb_build_object('asOf', to_char(b.as_of, 'YYYY-MM-DD'), 'level', b.level::text) AS base
        FROM market_indices b JOIN market_derivation_runs br ON br.id = b.run_id
        WHERE b.index_key = l.index_key AND ${derivedVisibleSql("b", "br")}
          AND b.as_of <= l.as_of - 7 AND b.as_of >= l.as_of - ${7 + TREND_BASE_GRACE_DAYS}
        ORDER BY b.as_of DESC LIMIT 1
      ) idx7 ON true
      LEFT JOIN LATERAL (
        SELECT jsonb_build_object('asOf', to_char(b.as_of, 'YYYY-MM-DD'), 'level', b.level::text) AS base
        FROM market_indices b JOIN market_derivation_runs br ON br.id = b.run_id
        WHERE b.index_key = l.index_key AND ${derivedVisibleSql("b", "br")}
          AND b.as_of <= l.as_of - 30 AND b.as_of >= l.as_of - ${30 + TREND_BASE_GRACE_DAYS}
        ORDER BY b.as_of DESC LIMIT 1
      ) idx30 ON true
    ), set_indices_by_set AS (
      SELECT set_code, jsonb_agg(idx_item ORDER BY idx_item->>'market') AS indices
      FROM indices_with_trends
      GROUP BY set_code
    )
    SELECT (SELECT id::text FROM ceiling) AS ceiling,
      COALESCE((SELECT jsonb_agg(
        ${derivedPremiumItemSql("lp", "lp.input_evidence")} || jsonb_build_object(
          '_prior7', p7.prior,
          '_prior30', p30.prior,
          '_regionalIndices', COALESCE(si.indices, '[]'::jsonb)
        )
        ORDER BY lp.set_code, lp.market, lp.base_market
      )
      FROM latest_premiums lp
      LEFT JOIN LATERAL (
        SELECT jsonb_build_object('asOf', to_char(b.as_of, 'YYYY-MM-DD'), 'ratioMedian', b.ratio_median::text) AS prior
        FROM market_premiums b JOIN market_derivation_runs br ON br.id = b.run_id
        WHERE b.game = lp.game AND b.set_code = lp.set_code AND b.market = lp.market AND b.base_market = lp.base_market
          AND ${derivedVisibleSql("b", "br")}
          AND b.as_of <= lp.as_of - 7 AND b.as_of >= lp.as_of - ${7 + TREND_BASE_GRACE_DAYS}
        ORDER BY b.as_of DESC LIMIT 1
      ) p7 ON true
      LEFT JOIN LATERAL (
        SELECT jsonb_build_object('asOf', to_char(b.as_of, 'YYYY-MM-DD'), 'ratioMedian', b.ratio_median::text) AS prior
        FROM market_premiums b JOIN market_derivation_runs br ON br.id = b.run_id
        WHERE b.game = lp.game AND b.set_code = lp.set_code AND b.market = lp.market AND b.base_market = lp.base_market
          AND ${derivedVisibleSql("b", "br")}
          AND b.as_of <= lp.as_of - 30 AND b.as_of >= lp.as_of - ${30 + TREND_BASE_GRACE_DAYS}
        ORDER BY b.as_of DESC LIMIT 1
      ) p30 ON true
      LEFT JOIN set_indices_by_set si ON si.set_code = lp.set_code
      ), '[]'::jsonb) AS items`;

// ── Row parsing & ranking ───────────────────────────────────────────────

type Raw = Record<string, unknown>;

function parsePriorSpread(
  currentRatioMedian: string,
  currentAbsSpreadUnits: bigint,
  rawPrior: unknown,
): RadarSpreadChange | null {
  if (rawPrior === null || rawPrior === undefined) return null;
  if (typeof rawPrior !== "object" || Array.isArray(rawPrior)) {
    throw new TypeError("Derived radar prior spread is malformed.");
  }
  const prior = rawPrior as Raw;
  const baseAsOf = typeof prior.asOf === "string" && DERIVED_DATE_RE.test(prior.asOf) ? prior.asOf : null;
  const baseRatioMedian =
    typeof prior.ratioMedian === "string" && DERIVED_THREE_FIGURES_RE.test(prior.ratioMedian)
      ? prior.ratioMedian
      : null;
  if (!baseAsOf || !baseRatioMedian) {
    throw new TypeError("Derived radar prior spread has invalid fields.");
  }
  const baseSpreadUnits = absBigInt(pctToHundredths(percentChange(baseRatioMedian, "1")));
  const spreadDeltaPp = hundredthsToDecimal(currentAbsSpreadUnits - baseSpreadUnits);
  const ratioChangePct = percentChange(currentRatioMedian, baseRatioMedian);
  return { baseAsOf, baseRatioMedian, ratioChangePct, spreadDeltaPp };
}

function parseRegionalIndices(rawList: unknown): RadarRegionalIndex[] {
  if (rawList === null || rawList === undefined) return [];
  if (!Array.isArray(rawList)) throw new TypeError("Derived radar regional indices must be an array.");
  return rawList.map((entry) => {
    const raw = entry as Raw;
    const point = parseDerivedIndexPointRow(raw);
    const bases = (raw._bases ?? {}) as Record<string, { asOf?: unknown; level?: unknown } | null>;
    const changeFor = (key: "d7" | "d30"): string | null => {
      const found = bases[key];
      if (!found) return null;
      if (
        typeof found.asOf !== "string" ||
        !DERIVED_DATE_RE.test(found.asOf) ||
        typeof found.level !== "string" ||
        !DERIVED_LEVEL_RE.test(found.level)
      ) {
        throw new TypeError("Derived radar index trend base is invalid.");
      }
      return percentChange(point.level, found.level);
    };
    return {
      market: point.market,
      asOf: point.asOf,
      level: point.level,
      constituents: point.constituents,
      d7ChangePercent: changeFor("d7"),
      d30ChangePercent: changeFor("d30"),
    };
  });
}

function computeRegionalDivergence7d(indices: readonly RadarRegionalIndex[]): {
  value: string | null;
  units: bigint | null;
  asOf: string | null;
} {
  // A market whose index stopped keeps its last one, so only one date is compared.
  const newest = indices.reduce((latest, idx) => (idx.asOf > latest ? idx.asOf : latest), "");
  const moves = indices
    .filter((idx) => idx.asOf === newest)
    .map((idx) => (idx.d7ChangePercent !== null ? pctToHundredths(idx.d7ChangePercent) : null))
    .filter((v): v is bigint => v !== null);
  if (moves.length < 2) return { value: null, units: null, asOf: null };
  let min = moves[0]!;
  let max = moves[0]!;
  for (const m of moves.slice(1)) {
    if (m < min) min = m;
    if (m > max) max = m;
  }
  const span = max - min;
  return { value: hundredthsToDecimal(span), units: span, asOf: newest };
}

function buildSignalSummary(
  premium: MarketPremium,
  spreadPercent: string,
  direction: CrossMarketRadarItem["direction"],
  d7: RadarSpreadChange | null,
  divergence: { value: string | null; asOf: string | null },
): string {
  const lead =
    direction === "parity"
      ? `${premium.market} traded near parity with ${premium.baseMarket} (${premium.ratioMedian}x)`
      : direction === "market-premium"
        ? `${premium.market} traded ${spreadPercent}% above ${premium.baseMarket} (${premium.ratioMedian}x)`
        : `${premium.market} traded ${spreadPercent.slice(1)}% below ${premium.baseMarket} (${premium.ratioMedian}x)`;
  const parts = [`On ${premium.asOf}, ${lead} across ${premium.skuCount} matched cards`];
  if (d7) {
    const delta = pctToHundredths(d7.spreadDeltaPp);
    if (delta > 0n) parts.push(`spread widened +${d7.spreadDeltaPp}pp over 7d`);
    else if (delta < 0n) parts.push(`spread narrowed ${d7.spreadDeltaPp}pp over 7d`);
    else parts.push("spread unchanged over 7d");
  }
  if (divergence.value !== null) {
    const when = divergence.asOf === premium.asOf ? "" : ` on ${divergence.asOf}`;
    parts.push(`7d regional index divergence ${divergence.value}pp${when}`);
  }
  return `${parts.join("; ")}.`;
}

interface RankedRadarEntry {
  item: CrossMarketRadarItem;
  absSpreadUnits: bigint;
  widening7dUnits: bigint | null;
  widening30dUnits: bigint | null;
  divergence7dUnits: bigint | null;
}

function toRankedRadarEntry(raw: Raw): RankedRadarEntry {
  const premium = parseDerivedPremiumRow(raw);
  const spreadPercent = percentChange(premium.ratioMedian, "1");
  const spreadUnits = pctToHundredths(spreadPercent);
  const absSpreadUnits = absBigInt(spreadUnits);
  const direction: CrossMarketRadarItem["direction"] =
    spreadUnits > 0n ? "market-premium" : spreadUnits < 0n ? "base-premium" : "parity";

  const d7 = parsePriorSpread(premium.ratioMedian, absSpreadUnits, raw._prior7);
  const d30 = parsePriorSpread(premium.ratioMedian, absSpreadUnits, raw._prior30);
  const regionalIndices = parseRegionalIndices(raw._regionalIndices);
  const divergence = computeRegionalDivergence7d(regionalIndices);

  const sources = [...new Set<DerivedMarketSource>([
    ...premium.sources,
    ...regionalIndices.map((idx) => idx.market),
  ])].sort();

  const item: CrossMarketRadarItem = {
    runId: premium.runId,
    methodVersion: premium.methodVersion,
    asOf: premium.asOf,
    game: premium.game,
    setCode: premium.setCode,
    market: premium.market,
    baseMarket: premium.baseMarket,
    ratioP25: premium.ratioP25,
    ratioMedian: premium.ratioMedian,
    ratioP75: premium.ratioP75,
    spreadPercent,
    direction,
    skuCount: premium.skuCount,
    marketLanguages: premium.marketLanguages,
    baseLanguages: premium.baseLanguages,
    changes: { d7, d30 },
    regionalIndices,
    regionalDivergence7dPct: divergence.value,
    signalSummary: buildSignalSummary(premium, spreadPercent, direction, d7, divergence),
    sources,
  };

  return {
    item,
    absSpreadUnits,
    widening7dUnits: d7 ? pctToHundredths(d7.spreadDeltaPp) : null,
    widening30dUnits: d30 ? pctToHundredths(d30.spreadDeltaPp) : null,
    divergence7dUnits: divergence.units,
  };
}

function compareBigIntDescNullsLast(a: bigint | null, b: bigint | null): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a > b ? -1 : a < b ? 1 : 0;
}

function compareTieBreak(a: RankedRadarEntry, b: RankedRadarEntry): number {
  if (a.absSpreadUnits !== b.absSpreadUnits) return a.absSpreadUnits > b.absSpreadUnits ? -1 : 1;
  if (a.item.skuCount !== b.item.skuCount) return b.item.skuCount - a.item.skuCount;
  const setCmp = a.item.setCode.localeCompare(b.item.setCode);
  if (setCmp !== 0) return setCmp;
  const mktCmp = a.item.market.localeCompare(b.item.market);
  if (mktCmp !== 0) return mktCmp;
  return a.item.baseMarket.localeCompare(b.item.baseMarket);
}

function sortRadarEntries(entries: RankedRadarEntry[], sort: RadarSort): RankedRadarEntry[] {
  return [...entries].sort((a, b) => {
    if (sort === "widening") {
      const d7Cmp = compareBigIntDescNullsLast(a.widening7dUnits, b.widening7dUnits);
      if (d7Cmp !== 0) return d7Cmp;
      const d30Cmp = compareBigIntDescNullsLast(a.widening30dUnits, b.widening30dUnits);
      if (d30Cmp !== 0) return d30Cmp;
      return compareTieBreak(a, b);
    }
    if (sort === "divergence") {
      const divCmp = compareBigIntDescNullsLast(a.divergence7dUnits, b.divergence7dUnits);
      if (divCmp !== 0) return divCmp;
      return compareTieBreak(a, b);
    }
    return compareTieBreak(a, b);
  });
}

/**
 * The last cross-market spreads of one game, ranked, with regional index divergence.
 * Requires the `cross-market-radar` plan feature (Pro / Business).
 */
export async function readCrossMarketRadar(
  actor: { userId: string },
  entitlement: DataApiEntitlement,
  query: RadarQuery,
  options: ReadOptions = {},
): Promise<DerivedPage<CrossMarketRadarItem>> {
  if (!actor?.userId?.trim()) throw new Error("data-api-actor-required");
  if (!entitlement.features.includes("cross-market-radar")) {
    throw new DataApiQueryError("Your plan does not include cross-market radar.", 403, "INSUFFICIENT_TIER");
  }
  const now = options.now ?? new Date();
  const history = derivedHistoryWindow(entitlement, now, null);
  const run = options.runQuery ?? dbQuery;
  if (!Number.isFinite(query.minSpreadPct) || query.minSpreadPct < 0 || query.minSpreadPct > MAX_MIN_SPREAD_PCT) {
    throw new DataApiQueryError(`minSpreadPct must be 0–${MAX_MIN_SPREAD_PCT}`);
  }
  const minSpreadUnits = pctToHundredths(query.minSpreadPct.toFixed(2));

  try {
    const response = await run(RADAR_SQL, [
      ...derivedPreludeParams({ ceiling: null, after: null, asOf: now.toISOString() }, history),
      query.game,
      query.minSkus,
    ]);
    const raw = response.rows[0];
    if (!raw) return derivedBasePage(history, "unavailable", "Derived market storage did not return a snapshot.");
    const parsed = (raw.items as Raw[]).map(toRankedRadarEntry);
    const filtered = parsed.filter((entry) => entry.absSpreadUnits >= minSpreadUnits);
    const ranked = sortRadarEntries(filtered, query.sort);
    const kept = ranked.slice(0, query.limit).map((entry) => entry.item);
    return {
      status: kept.length ? "available" : "empty",
      items: kept,
      nextCursor: null,
      ceiling: String(raw.ceiling),
      asOf: now.toISOString(),
      count: kept.length,
      complete: ranked.length <= query.limit,
      history,
    };
  } catch (error) {
    return derivedReadFailure(error, history);
  }
}
