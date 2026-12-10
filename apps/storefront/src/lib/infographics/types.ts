/**
 * Shared types for Cambridge TCG's data-driven Infographics Engine & Studio.
 *
 * Every infographic is generated from verified Cambridge TCG datasets:
 * - PULLS_SNAPSHOT (13-game researched pull rates & disclosure map)
 * - PRICE_GUIDE_GAMES + @cambridge-tcg/sku registry (21 registered games)
 * - ECB FX rates (fetchRates)
 * - Cambridge-derived market telemetry (ctcg.market-derived/v1) when live
 */

import type { Currency, RateTable } from "@/lib/fx/rates";

export type InfographicSlug =
  | "pull-rate-transparency"
  | "one-piece-box-anatomy"
  | "pokemon-jp-vs-en-odds"
  | "cross-market-fx-corridor"
  | "tcg-catalog-atlas"
  | "woodblock-to-holofoil";

export type InfographicCategory = "prices" | "odds" | "catalog" | "art";

export type InfographicAspect = "16x9" | "4x5" | "9x16";

export type InfographicTheme = "dark" | "light";

export interface AspectSpec {
  id: InfographicAspect;
  label: string;
  platformHint: string;
  width: number;
  height: number;
}

export const INFOGRAPHIC_ASPECTS: Record<InfographicAspect, AspectSpec> = {
  "16x9": {
    id: "16x9",
    label: "16:9 Landscape",
    platformHint: "X / YouTube / Web",
    width: 1600,
    height: 900,
  },
  "4x5": {
    id: "4x5",
    label: "4:5 Portrait",
    platformHint: "Instagram / LinkedIn / Threads",
    width: 1080,
    height: 1350,
  },
  "9x16": {
    id: "9x16",
    label: "9:16 Vertical",
    platformHint: "Reels / TikTok / Stories",
    width: 1080,
    height: 1920,
  },
};

export interface TelemetryIndexSummary {
  game: string;
  market: string;
  level: string;
  asOf: string;
  constituents: number;
  change7d: string | null;
  change30d: string | null;
}

export interface TelemetryPremiumSummary {
  game: string;
  setCode: string;
  market: string;
  baseMarket: string;
  ratioMedian: string;
  ratioP25: string;
  ratioP75: string;
  skuCount: number;
  asOf: string;
}

export interface CatalogGameMetric {
  slug: string;
  code: string;
  name: string;
  cardCount: number | null;
  observed: boolean;
}

export interface InfographicLiveContext {
  generatedOn: string;
  displayCurrency: Currency;
  fxRates: RateTable;
  catalogGames: readonly CatalogGameMetric[];
  derivedStatus: "live" | "staged" | "unavailable";
  derivedIndices: readonly TelemetryIndexSummary[];
  derivedPremiums: readonly TelemetryPremiumSummary[];
}

export interface InfographicDefinition {
  slug: InfographicSlug;
  kicker: string;
  title: string;
  subtitle: string;
  category: InfographicCategory;
  categoryLabel: string;
  accentHex: string;
  dataBasis: string;
  sourcePath: string;
  sourceLabel: string;
  tags: readonly string[];
  featured?: boolean;
}
