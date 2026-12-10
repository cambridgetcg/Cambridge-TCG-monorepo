/**
 * Pure client-safe infographic catalog & data-shaping selectors.
 *
 * Intentionally imports ZERO server/Node modules (no @cambridge-tcg/data-ingest,
 * no fast-xml-parser, no db) so InfographicsStudio stays tiny and 100% browser-safe.
 */

import { GAMES, type GameCode } from "@cambridge-tcg/sku";
import { PULLS_SNAPSHOT } from "@/lib/pulls/pull-rates";
import type {
  CatalogGameMetric,
  InfographicAspect,
  InfographicDefinition,
  InfographicLiveContext,
  InfographicSlug,
  InfographicTheme,
} from "./types";

export const INFOGRAPHIC_CATALOG: readonly InfographicDefinition[] = [
  {
    slug: "pull-rate-transparency",
    kicker: "ODDS INTELLIGENCE · 13 GAMES",
    title: "Who Tells You The Odds?",
    subtitle:
      "Publisher pull-rate disclosure matrix across 8 major TCG publishers and 13 tracked card games.",
    category: "odds",
    categoryLabel: "Pull Odds",
    accentHex: "#5cd1ff",
    dataBasis: `Verified ${PULLS_SNAPSHOT.asOf} · Cambridge TCG Pulls Snapshot`,
    sourcePath: "/pulls",
    sourceLabel: "Read full pull-rate dossier",
    tags: ["13 games", "Disclosure", "Box odds"],
    featured: true,
  },
  {
    slug: "cross-market-fx-corridor",
    kicker: "PRICE TELEMETRY · JP · EU · US",
    title: "Global TCG Pricing Corridor",
    subtitle:
      "Live ECB FX rates, regional market desks (CardRush JP · Cardmarket EU · TCGplayer US), and Cambridge-derived GBP index structure.",
    category: "prices",
    categoryLabel: "Prices & FX",
    accentHex: "#5eead4",
    dataBasis: "ECB FX + ctcg.market-derived/v1 methodology",
    sourcePath: "/prices",
    sourceLabel: "Open live price desk",
    tags: ["FX rates", "JP / EU / US", "Indices"],
    featured: true,
  },
  {
    slug: "one-piece-box-anatomy",
    kicker: "BOOSTER ECONOMICS · ONE PIECE TCG",
    title: "Inside a One Piece Booster Box",
    subtitle:
      "JP 6-card vs EN 12-card pack math, 12-box carton structure, and observed SR → SEC → Parallel → SP → Manga Rare staircase.",
    category: "odds",
    categoryLabel: "Pull Odds",
    accentHex: "#ff99ac",
    dataBasis: `OP-16 era research (${PULLS_SNAPSHOT.asOf}) · Community + distributor data`,
    sourcePath: "/pulls/one-piece",
    sourceLabel: "Explore One Piece pull rates",
    tags: ["One Piece", "JP vs EN", "Manga Rare"],
    featured: true,
  },
  {
    slug: "pokemon-jp-vs-en-odds",
    kicker: "BOOSTER ECONOMICS · POKÉMON TCG",
    title: "Pokémon EN vs JP Pack Architecture",
    subtitle:
      "How 36-pack English booster displays compare with Japanese 30-pack & High-Class boxes across foil slots, SIR/SAR hits, and God Packs.",
    category: "odds",
    categoryLabel: "Pull Odds",
    accentHex: "#ffd166",
    dataBasis: `SV & Mega era research (${PULLS_SNAPSHOT.asOf}) · TPCi + large-sample breaks`,
    sourcePath: "/pulls/pokemon",
    sourceLabel: "Explore Pokémon pull rates",
    tags: ["Pokémon", "SIR / SAR", "God Packs"],
  },
  {
    slug: "tcg-catalog-atlas",
    kicker: "OPEN INFRASTRUCTURE · CTCG-SKU-v1",
    title: "21 Games, One Universal Card SKU",
    subtitle:
      "Observed catalog record depth across active games paired with Cambridge TCG's canonical GAME-SET-NUM-LANG-VAR identity grammar.",
    category: "catalog",
    categoryLabel: "Catalog & Specs",
    accentHex: "#bda6ff",
    dataBasis: "Live catalog registry + @cambridge-tcg/sku",
    sourcePath: "/standards/card-data",
    sourceLabel: "Inspect SKU & data standards",
    tags: ["SKU spec", "Catalog depth", "CC0"],
  },
  {
    slug: "woodblock-to-holofoil",
    kicker: "ART & PRINTMAKING · 1794 → 2026",
    title: "From Edo Woodblocks to Holofoil",
    subtitle:
      "Tracing mica-ground pigments, Prussian blue keyblocks, and artist signatures from 18th-century ukiyo-e presses to modern parallel-art TCG prints.",
    category: "art",
    categoryLabel: "Art & Media",
    accentHex: "#93c5fd",
    dataBasis: "Met Open Access · ArtIC Public Domain · Named Hands archive",
    sourcePath: "/media",
    sourceLabel: "Explore media & art archive",
    tags: ["Woodblock", "Card art", "Illustrators"],
  },
];

const CURATED_GAME_SLUGS: readonly { slug: string; code: GameCode; name: string }[] = [
  { slug: "one-piece", code: "op", name: "One Piece" },
  { slug: "pokemon", code: "pkm", name: "Pokémon" },
  { slug: "dragon-ball", code: "dbf", name: "Dragon Ball" },
  { slug: "digimon", code: "dmw", name: "Digimon" },
  { slug: "vanguard", code: "vng", name: "Vanguard" },
  { slug: "battle-spirits", code: "bsr", name: "Battle Spirits" },
  { slug: "magic", code: "mtg", name: "Magic" },
  { slug: "yu-gi-oh", code: "ygo", name: "Yu-Gi-Oh!" },
  { slug: "lorcana", code: "lgr", name: "Lorcana" },
  { slug: "flesh-and-blood", code: "fab", name: "FaB" },
  { slug: "star-wars-unlimited", code: "swu", name: "Star Wars Unlimited" },
  { slug: "gundam", code: "gcg", name: "Gundam" },
  { slug: "union-arena", code: "una", name: "Union Arena" },
];

export function getInfographicBySlug(slug: string): InfographicDefinition | undefined {
  return INFOGRAPHIC_CATALOG.find((item) => item.slug === slug);
}

export function isInfographicSlug(value: string): value is InfographicSlug {
  return INFOGRAPHIC_CATALOG.some((item) => item.slug === value);
}

export function parseAspect(raw: string | null | undefined): InfographicAspect {
  if (raw === "4x5" || raw === "9x16" || raw === "16x9") return raw;
  return "16x9";
}

export function parseInfographicTheme(raw: string | null | undefined): InfographicTheme {
  return raw === "light" ? "light" : "dark";
}

export function defaultCatalogGames(): CatalogGameMetric[] {
  return CURATED_GAME_SLUGS.map((entry) => ({
    slug: entry.slug,
    code: entry.code.toUpperCase(),
    name: entry.name,
    cardCount: null,
    observed: GAMES[entry.code]?.confirmed === true,
  }));
}

export function fallbackInfographicContext(): InfographicLiveContext {
  return {
    generatedOn: new Date().toISOString().slice(0, 10),
    displayCurrency: "GBP",
    fxRates: {
      base: "GBP",
      rates: {
        GBP: 1.0,
        USD: 1.27,
        EUR: 1.17,
        JPY: 188.5,
        HKD: 9.92,
        CHF: 1.12,
      },
      source: "fallback",
      as_of: "2026-05-14",
      fetched_at: "2026-05-14T00:00:00.000Z",
      is_fallback: true,
    },
    catalogGames: defaultCatalogGames(),
    derivedStatus: "staged",
    derivedIndices: [],
    derivedPremiums: [],
  };
}

export function registeredGameTotal(): number {
  return Object.keys(GAMES).filter((code) => code !== "tst").length;
}

export function disclosureBreakdown() {
  const map = PULLS_SNAPSHOT.disclosureMap;
  const full = map.filter((d) => d.publishes === "yes");
  const partial = map.filter((d) => d.publishes === "partial");
  const none = map.filter((d) => d.publishes === "no");
  return {
    totalPublishers: map.length,
    totalGames: PULLS_SNAPSHOT.games.length,
    asOf: PULLS_SNAPSHOT.asOf,
    full,
    partial,
    none,
    rows: map,
  };
}
