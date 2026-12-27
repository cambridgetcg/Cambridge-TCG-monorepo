/**
 * Public derived market telemetry reader — substrate-honest & privacy-safe.
 *
 * Aggregates ONLY public-safe facts for the homepage, /prices telemetry strip,
 * and the /infographics engine:
 *   1. Wholesale catalog depth by game (structural counts via fetchGames())
 *   2. Live ECB FX rates (fetchRates() — CC-compatible with ecb.europa.eu credit)
 *   3. Cambridge-derived market indices & cross-market premiums
 *      (ctcg.market-derived/v1) ONLY when DATA_API_READS=on AND each contributing
 *      source has an unrevoked derivation release row in member_price_source_releases.
 *      NEVER reads or exposes raw CardRush/TCGplayer listing prices. The latest
 *      row of a series has no age limit, so ended CardRush indices and spreads
 *      stay: show each row's own date.
 *   4. Researched 13-game pull-rate disclosure metrics (PULLS_SNAPSHOT).
 */

import "server-only";
import { fetchGames, type GameItem } from "@/lib/wholesale/client";
import { fetchRates, type Currency, type RateTable } from "@/lib/fx/rates";
import { PRICE_GUIDE_GAMES } from "@/lib/prices/games-config";
import { dataApiReadsPublished } from "@/lib/data-api/posture";
import { MEMBER_PRICE_POLICIES } from "@cambridge-tcg/data-ingest/member-prices";
import { DERIVED_MARKET_METHOD_VERSION } from "@cambridge-tcg/data-spec";
import { PULLS_SNAPSHOT } from "@/lib/pulls/pull-rates";
import { percentChange } from "@/lib/data-api/trends";
import type {
  CatalogGameMetric,
  InfographicLiveContext,
  TelemetryIndexSummary,
  TelemetryPremiumSummary,
} from "@/lib/infographics/types";

export interface SourcePostureEntry {
  id: "cardrush" | "tcgplayer" | "cardmarket" | "scryfall";
  name: string;
  region: "JP" | "US" | "EU" | "Global";
  currency: "JPY" | "USD" | "EUR";
  role: string;
  access: string;
}

export const REGIONAL_SOURCE_POSTURE: readonly SourcePostureEntry[] = [
  {
    id: "cardrush",
    name: "CardRush",
    region: "JP",
    currency: "JPY",
    role: "Japanese retail prices, collected until 27 December 2026",
    access: "No longer shown · never in API/downloads",
  },
  {
    id: "tcgplayer",
    name: "TCGplayer",
    region: "US",
    currency: "USD",
    role: "North American price-guide benchmarks",
    access: "Display-only on Cambridge pages · derived inputs under permission",
  },
  {
    id: "cardmarket",
    name: "Cardmarket",
    region: "EU",
    currency: "EUR",
    role: "European daily market-file benchmarks",
    access: "Member display · bulk export paused per 2026-11-24 review",
  },
  {
    id: "scryfall",
    name: "Scryfall",
    region: "Global",
    currency: "USD",
    role: "Magic: The Gathering catalog & value-added lookup",
    access: "Policy-governed free value-added use · activation staged",
  },
];

export interface PublicTelemetrySnapshot {
  generatedAt: string;
  catalogAvailable: boolean;
  totalObservedCards: number;
  observedGameCount: number;
  registeredGameCount: number;
  catalogGames: CatalogGameMetric[];
  fxRates: RateTable;
  derivedStatus: "live" | "staged" | "unavailable";
  derivedReason: string;
  indices: TelemetryIndexSummary[];
  premiums: TelemetryPremiumSummary[];
  pullSummary: {
    asOf: string;
    trackedGames: number;
    publishersTotal: number;
    publishersFull: number;
    publishersPartial: number;
    publishersNone: number;
  };
  sources: readonly SourcePostureEntry[];
}

function derivationPoliciesJson(): string {
  return JSON.stringify(
    Object.entries(MEMBER_PRICE_POLICIES).flatMap(([source, policy]) => {
      const derivation = policy.derivation as { evidenceVersion: string; evidenceUrl: string } | null;
      return derivation
        ? [{ source, version: derivation.evidenceVersion, evidenceUrl: derivation.evidenceUrl }]
        : [];
    }),
  );
}

const PUBLIC_DERIVED_INDICES_SQL = `
WITH allowed AS MATERIALIZED (
  SELECT r.source, r.derivation_evidence_version AS version
  FROM member_price_source_releases r
  JOIN jsonb_to_recordset($1::jsonb) AS p(source text, version text, "evidenceUrl" text)
    ON p.source = r.source
   AND p.version = r.derivation_evidence_version
   AND p."evidenceUrl" = r.derivation_evidence_url
  WHERE r.revoked_at IS NULL AND r.derivation
),
latest AS (
  SELECT DISTINCT ON (i.game, i.market)
    i.index_key, i.game, i.market, i.level::text AS level,
    to_char(i.as_of, 'YYYY-MM-DD') AS as_of,
    i.as_of AS as_of_date,
    i.constituents
  FROM market_indices i
  JOIN market_derivation_runs r ON r.id = i.run_id
  WHERE i.method_version = $2
    AND i.set_code IS NULL
    AND NOT EXISTS (
      SELECT 1 FROM unnest(i.sources) AS s(source)
      WHERE NOT EXISTS (
        SELECT 1 FROM allowed a WHERE a.source = s.source AND a.version = r.input_evidence ->> s.source
      )
    )
  ORDER BY i.game, i.market, i.as_of DESC
)
SELECT l.game, l.market, l.level, l.as_of, l.constituents,
  (SELECT b.level::text FROM market_indices b
   JOIN market_derivation_runs br ON br.id = b.run_id
   WHERE b.index_key = l.index_key AND b.method_version = $2
     AND b.as_of <= l.as_of_date - 7 AND b.as_of >= l.as_of_date - 14
   ORDER BY b.as_of DESC LIMIT 1) AS base_7d,
  (SELECT b.level::text FROM market_indices b
   JOIN market_derivation_runs br ON br.id = b.run_id
   WHERE b.index_key = l.index_key AND b.method_version = $2
     AND b.as_of <= l.as_of_date - 30 AND b.as_of >= l.as_of_date - 37
   ORDER BY b.as_of DESC LIMIT 1) AS base_30d
FROM latest l
ORDER BY l.game, l.market
LIMIT 12`;

const PUBLIC_DERIVED_PREMIUMS_SQL = `
WITH allowed AS MATERIALIZED (
  SELECT r.source, r.derivation_evidence_version AS version
  FROM member_price_source_releases r
  JOIN jsonb_to_recordset($1::jsonb) AS p(source text, version text, "evidenceUrl" text)
    ON p.source = r.source
   AND p.version = r.derivation_evidence_version
   AND p."evidenceUrl" = r.derivation_evidence_url
  WHERE r.revoked_at IS NULL AND r.derivation
)
SELECT DISTINCT ON (p.game, p.set_code, p.market, p.base_market)
  p.game, p.set_code, p.market, p.base_market,
  p.ratio_p25::text AS ratio_p25,
  p.ratio_median::text AS ratio_median,
  p.ratio_p75::text AS ratio_p75,
  p.sku_count,
  to_char(p.as_of, 'YYYY-MM-DD') AS as_of
FROM market_premiums p
JOIN market_derivation_runs r ON r.id = p.run_id
WHERE p.method_version = $2
  AND NOT EXISTS (
    SELECT 1 FROM unnest(p.sources) AS s(source)
    WHERE NOT EXISTS (
      SELECT 1 FROM allowed a WHERE a.source = s.source AND a.version = r.input_evidence ->> s.source
    )
  )
ORDER BY p.game, p.set_code, p.market, p.base_market, p.as_of DESC
LIMIT 10`;

interface IndexRow {
  game: string;
  market: string;
  level: string;
  as_of: string;
  constituents: number;
  base_7d: string | null;
  base_30d: string | null;
}

interface PremiumRow {
  game: string;
  set_code: string;
  market: string;
  base_market: string;
  ratio_p25: string;
  ratio_median: string;
  ratio_p75: string;
  sku_count: number;
  as_of: string;
}

type DbQueryFn = (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }>;

export interface ReadTelemetryOptions {
  loadGames?: () => Promise<GameItem[]>;
  loadRates?: () => Promise<RateTable>;
  runQuery?: DbQueryFn;
  readsPublished?: boolean;
}

export function buildCatalogMetrics(games: readonly GameItem[]): CatalogGameMetric[] {
  const bySlug = new Map(games.map((g) => [g.slug, g]));
  return [...PRICE_GUIDE_GAMES]
    .sort((a, b) => a.display_priority - b.display_priority)
    .map((cfg) => {
      const live = bySlug.get(cfg.slug);
      return {
        slug: cfg.slug,
        code: cfg.game_code.toUpperCase(),
        name: cfg.short_name,
        cardCount: live ? live.card_count : null,
        observed: (live?.card_count ?? 0) > 0,
      };
    });
}

export async function readPublicMarketTelemetry(
  options: ReadTelemetryOptions = {},
): Promise<PublicTelemetrySnapshot> {
  const loadGames = options.loadGames ?? fetchGames;
  const loadRates = options.loadRates ?? fetchRates;
  const published = options.readsPublished ?? dataApiReadsPublished();

  let liveGames: GameItem[] = [];
  let catalogAvailable = true;
  const [gamesResult, fxRates] = await Promise.all([
    loadGames().catch(() => {
      catalogAvailable = false;
      return [] as GameItem[];
    }),
    loadRates(),
  ]);
  liveGames = gamesResult;

  const catalogGames = buildCatalogMetrics(liveGames);
  const observedGames = catalogGames.filter((g) => (g.cardCount ?? 0) > 0);
  const totalObservedCards = observedGames.reduce((sum, g) => sum + (g.cardCount ?? 0), 0);

  let derivedStatus: PublicTelemetrySnapshot["derivedStatus"] = "staged";
  let derivedReason =
    "Derived market indices (ctcg.market-derived/v1) are staged behind DATA_API_READS. Live ECB FX rates and catalog counts remain active.";
  let indices: TelemetryIndexSummary[] = [];
  let premiums: TelemetryPremiumSummary[] = [];

  if (published) {
    try {
      const run: DbQueryFn = options.runQuery ?? (await import("@/lib/db")).query;
      const policies = derivationPoliciesJson();
      const [idxRes, premRes] = await Promise.all([
        run(PUBLIC_DERIVED_INDICES_SQL, [policies, DERIVED_MARKET_METHOD_VERSION]),
        run(PUBLIC_DERIVED_PREMIUMS_SQL, [policies, DERIVED_MARKET_METHOD_VERSION]),
      ]);
      indices = (idxRes.rows as IndexRow[]).map((row) => ({
        game: row.game,
        market: row.market,
        level: row.level,
        asOf: row.as_of,
        constituents: Number(row.constituents),
        change7d: row.base_7d ? percentChange(row.level, row.base_7d) : null,
        change30d: row.base_30d ? percentChange(row.level, row.base_30d) : null,
      }));
      premiums = (premRes.rows as PremiumRow[]).map((row) => ({
        game: row.game,
        setCode: row.set_code,
        market: row.market,
        baseMarket: row.base_market,
        ratioP25: row.ratio_p25,
        ratioMedian: row.ratio_median,
        ratioP75: row.ratio_p75,
        skuCount: Number(row.sku_count),
        asOf: row.as_of,
      }));
      if (indices.length > 0 || premiums.length > 0) {
        derivedStatus = "live";
        derivedReason =
          "Cambridge-derived GBP index levels and cross-market spreads (ctcg.market-derived/v1), each with its own date. We stopped collecting CardRush prices on 27 December 2026 and every spread compares with CardRush, so new CardRush indices and spreads end by about 3 January 2027. Not CC0; raw source prices are not included.";
      } else {
        derivedStatus = "staged";
        derivedReason =
          "DATA_API_READS is enabled, but no unrevoked derivation run has published public index rows yet.";
      }
    } catch {
      derivedStatus = "unavailable";
      derivedReason =
        "Derived market storage is temporarily unreachable; live catalog depth and ECB FX rates remain visible.";
    }
  }

  const dm = PULLS_SNAPSHOT.disclosureMap;
  return {
    generatedAt: new Date().toISOString(),
    catalogAvailable,
    totalObservedCards,
    observedGameCount: observedGames.length,
    registeredGameCount: PRICE_GUIDE_GAMES.length,
    catalogGames,
    fxRates,
    derivedStatus,
    derivedReason,
    indices,
    premiums,
    pullSummary: {
      asOf: PULLS_SNAPSHOT.asOf,
      trackedGames: PULLS_SNAPSHOT.games.length,
      publishersTotal: dm.length,
      publishersFull: dm.filter((d) => d.publishes === "yes").length,
      publishersPartial: dm.filter((d) => d.publishes === "partial").length,
      publishersNone: dm.filter((d) => d.publishes === "no").length,
    },
    sources: REGIONAL_SOURCE_POSTURE,
  };
}

export function telemetryToInfographicContext(
  telemetry: PublicTelemetrySnapshot,
  displayCurrency: Currency = "GBP",
): InfographicLiveContext {
  return {
    generatedOn: telemetry.generatedAt.slice(0, 10),
    displayCurrency,
    fxRates: telemetry.fxRates,
    catalogGames: telemetry.catalogGames,
    derivedStatus: telemetry.derivedStatus,
    derivedIndices: telemetry.indices,
    derivedPremiums: telemetry.premiums,
  };
}
