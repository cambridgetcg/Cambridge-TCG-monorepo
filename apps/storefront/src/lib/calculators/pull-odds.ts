/**
 * Pure pull-rate & chase-card binomial probability calculator.
 *
 * Grounded in Cambridge TCG's audited 13-game PULLS_SNAPSHOT (asOf 2026-07-23).
 * Preserves rate ranges where community sources disagree instead of averaging
 * uncertainty away — every band displays both the conservative (harder) and
 * optimistic (easier) probability alongside its basis and confidence level.
 *
 * Pure client-safe module (no DB, no Node-only APIs).
 */

import { PULLS_SNAPSHOT } from "@/lib/pulls/pull-rates";

export type PullUnit = "pack" | "box" | "case";

export interface PullOddsPreset {
  id: string;
  gameSlug: string;
  gameName: string;
  regionLabel: string;
  tierLabel: string;
  /** Number of packs in one standard sealed booster box. */
  packsPerBox: number;
  /** Number of booster boxes in one sealed case/carton (null when unverified). */
  boxesPerCase: number | null;
  /** Optimistic (easier / higher probability) 1-in-N packs rate. */
  oneInPacksLow: number;
  /** Conservative (harder / lower probability) 1-in-N packs rate. */
  oneInPacksHigh: number;
  /** Default number of distinct chase cards sharing this tier (1 = any hit in tier). */
  defaultPoolSize: number;
  confidence: "high" | "medium" | "low";
  publishesOdds: "yes" | "partial" | "no";
  rateSummary: string;
  basis: string;
}

export interface PullOddsInput {
  /** Optimistic (smaller denominator) 1-in-N packs rate for any hit in tier. */
  oneInPacksLow: number;
  /** Conservative (larger denominator) 1-in-N packs rate for any hit in tier. */
  oneInPacksHigh: number;
  /** Number of packs opened. */
  packsOpened: number;
  /** Packs per box (used to translate packs ↔ boxes). */
  packsPerBox: number;
  /** Target minimum hits (k >= 1). */
  targetHits: number;
  /** Distinct cards sharing this tier (1 = any hit in tier; e.g. 3 = specific Manga Rare out of 3). */
  specificPoolSize: number;
  /** Optional user-entered price per pack (never fabricated). */
  pricePerPack?: number | null;
}

export interface PullOddsPoint {
  probabilityPerPack: number;
  effectiveOneInPacks: number;
  /** Probability of pulling >= targetHits in packsOpened. */
  chanceAtLeastTarget: number;
  /** Probability of pulling zero hits in packsOpened. */
  chanceZero: number;
  /** Expected number of hits in packsOpened. */
  expectedHits: number;
  /** Packs needed to reach 25%, 50%, 75%, 90% chance of >= 1 hit. */
  packsFor25: number;
  packsFor50: number;
  packsFor75: number;
  packsFor90: number;
  boxesFor50: number;
  boxesFor90: number;
  /** Optional user-entered cost implied by packsOpened / 50% / 90%. */
  spendOpened: number | null;
  spendFor50: number | null;
  spendFor90: number | null;
}

export interface PullOddsResult {
  isRange: boolean;
  /** Conservative (lower hit probability / larger 1-in-N). */
  conservative: PullOddsPoint;
  /** Optimistic (higher hit probability / smaller 1-in-N). */
  optimistic: PullOddsPoint;
  /** Milestone curve for compact SVG / bar visualization. */
  milestones: Array<{
    packs: number;
    label: string;
    conservativePct: number;
    optimisticPct: number;
  }>;
}

export const PULL_ODDS_AS_OF = PULLS_SNAPSHOT.asOf;

/**
 * Curated presets across all 13 games in PULLS_SNAPSHOT, keeping every range
 * and confidence label faithful to apps/storefront/src/lib/pulls/pull-rates.ts.
 */
export const PULL_ODDS_PRESETS: readonly PullOddsPreset[] = [
  // One Piece TCG (24 packs/box, 12 boxes/case = 288 packs/case)
  {
    id: "one-piece-manga-en",
    gameSlug: "one-piece",
    gameName: "One Piece TCG",
    regionLabel: "EN · 24-pack box · 12-box case",
    tierLabel: "Manga Rare / Comic Parallel (any)",
    packsPerBox: 24,
    boxesPerCase: 12,
    oneInPacksLow: 576, // ~1 per 2 cases
    oneInPacksHigh: 1728, // ~1 per 6 cases
    defaultPoolSize: 1,
    confidence: "low",
    publishesOdds: "no",
    rateSummary: "~1 per 2–6 EN cases (576–1,728 packs)",
    basis: "Community/aggregator range only; Bandai publishes no odds (OP-16 has 3 Admirals + 1 event MR).",
  },
  {
    id: "one-piece-sp-en",
    gameSlug: "one-piece",
    gameName: "One Piece TCG",
    regionLabel: "EN · 24-pack box · 12-box case",
    tierLabel: "SP (Special card)",
    packsPerBox: 24,
    boxesPerCase: 12,
    oneInPacksLow: 144, // ~2 per 12-box case
    oneInPacksHigh: 288, // ~1 per 12-box case
    defaultPoolSize: 1,
    confidence: "low",
    publishesOdds: "no",
    rateSummary: "~1–2 per 12-box case (144–288 packs)",
    basis: "Community case-break range; set-to-set variation is real.",
  },
  {
    id: "one-piece-leader-para",
    gameSlug: "one-piece",
    gameName: "One Piece TCG",
    regionLabel: "JP/EN · 24-pack box",
    tierLabel: "Leader Parallel",
    packsPerBox: 24,
    boxesPerCase: 12,
    oneInPacksLow: 96, // ~3 per 12-box case (1 per 4 boxes)
    oneInPacksHigh: 144, // ~1 per 6 boxes
    defaultPoolSize: 1,
    confidence: "low",
    publishesOdds: "no",
    rateSummary: "~1 per 4–6 boxes (96–144 packs)",
    basis: "JP OP-16 gamepedia aggregate (~1/6 boxes) & EN case report (~3/case).",
  },
  {
    id: "one-piece-alt-art-en",
    gameSlug: "one-piece",
    gameName: "One Piece TCG",
    regionLabel: "EN · 24-pack box",
    tierLabel: "Alt-Art Parallel (R/SR)",
    packsPerBox: 24,
    boxesPerCase: 12,
    oneInPacksLow: 12,
    oneInPacksHigh: 12,
    defaultPoolSize: 1,
    confidence: "medium",
    publishesOdds: "no",
    rateSummary: "~2 per EN box (~1 in 12 packs)",
    basis: "Community aggregator consensus across main EN boosters.",
  },
  // Pokémon TCG (EN 36-pack box, JP 30-pack box)
  {
    id: "pokemon-sir-en",
    gameSlug: "pokemon",
    gameName: "Pokémon TCG",
    regionLabel: "International (EN) · 36-pack box",
    tierLabel: "Special Illustration Rare (SIR)",
    packsPerBox: 36,
    boxesPerCase: 6,
    oneInPacksLow: 80,
    oneInPacksHigh: 101,
    defaultPoolSize: 1,
    confidence: "medium",
    publishesOdds: "no",
    rateSummary: "~1 in 80–101 packs (set-dependent)",
    basis: "Large community box-break tracking (Phantasmal Flames ~1/80 to Mega Evolution ~1/101).",
  },
  {
    id: "pokemon-ir-en",
    gameSlug: "pokemon",
    gameName: "Pokémon TCG",
    regionLabel: "International (EN) · 36-pack box",
    tierLabel: "Illustration Rare (IR)",
    packsPerBox: 36,
    boxesPerCase: 6,
    oneInPacksLow: 9,
    oneInPacksHigh: 9,
    defaultPoolSize: 1,
    confidence: "high",
    publishesOdds: "no",
    rateSummary: "~1 in 9 packs (~4 per 36-pack box)",
    basis: "Multi-thousand pack community openings; specific IR ~1 in 118 packs (set pool size ~13).",
  },
  {
    id: "pokemon-gold-en",
    gameSlug: "pokemon",
    gameName: "Pokémon TCG",
    regionLabel: "International (EN) · 36-pack box",
    tierLabel: "Mega Hyper Rare (Gold chase)",
    packsPerBox: 36,
    boxesPerCase: 6,
    oneInPacksLow: 1260,
    oneInPacksHigh: 1260,
    defaultPoolSize: 1,
    confidence: "medium",
    publishesOdds: "no",
    rateSummary: "~1 in 1,260 packs (~1 per 35 boxes)",
    basis: "Mega-era EN tracking; SV-era Hyper Rares were closer to ~1 in 180 packs.",
  },
  {
    id: "pokemon-sar-jp",
    gameSlug: "pokemon",
    gameName: "Pokémon TCG",
    regionLabel: "Japan · 30-pack regular box",
    tierLabel: "SAR (regular JP box)",
    packsPerBox: 30,
    boxesPerCase: null,
    oneInPacksLow: 30, // ~1 per box
    oneInPacksHigh: 90, // ~1 per 3 boxes
    defaultPoolSize: 1,
    confidence: "low",
    publishesOdds: "no",
    rateSummary: "~1 per 1–3 JP boxes (30–90 packs)",
    basis: "JP box-break reports disagree across sets; regular JP boxes guarantee ≥1 SR-or-better.",
  },
  // Magic: The Gathering (30-pack Play Booster display)
  {
    id: "magic-mythic-play",
    gameSlug: "magic",
    gameName: "Magic: The Gathering",
    regionLabel: "Play Booster · 30-pack display",
    tierLabel: "Mythic Rare (rare slot)",
    packsPerBox: 30,
    boxesPerCase: 6,
    oneInPacksLow: 7,
    oneInPacksHigh: 7,
    defaultPoolSize: 1,
    confidence: "high",
    publishesOdds: "yes",
    rateSummary: "1 in 7 packs (~14.3% official baseline)",
    basis: "Official Wizards of the Coast 'Collecting [Set]' collation tables.",
  },
  {
    id: "magic-spg-play",
    gameSlug: "magic",
    gameName: "Magic: The Gathering",
    regionLabel: "Play Booster · 30-pack display",
    tierLabel: "Special Guests (non-foil)",
    packsPerBox: 30,
    boxesPerCase: 6,
    oneInPacksLow: 64,
    oneInPacksHigh: 67, // 1.5% = 1 in 66.67
    defaultPoolSize: 1,
    confidence: "high",
    publishesOdds: "yes",
    rateSummary: "1.5% of Play Boosters (~1 in 64–67 packs)",
    basis: "Official Wizards of the Coast published collation percentage.",
  },
  // Flesh and Blood (24 packs/display, 4 displays/case)
  {
    id: "fab-legendary",
    gameSlug: "flesh-and-blood",
    gameName: "Flesh and Blood",
    regionLabel: "Standard display · 24 packs · 4-box case",
    tierLabel: "Legendary (Rainbow / Premium Foil)",
    packsPerBox: 24,
    boxesPerCase: 4,
    oneInPacksLow: 94,
    oneInPacksHigh: 96,
    defaultPoolSize: 1,
    confidence: "high",
    publishesOdds: "yes",
    rateSummary: "1 in 94–96 packs (~1 per 4-box case)",
    basis: "Official Legend Story Studios Collector's Centre per-set sheets (Super Slam 1:94, High Seas 1:96).",
  },
  {
    id: "fab-marvel",
    gameSlug: "flesh-and-blood",
    gameName: "Flesh and Blood",
    regionLabel: "High Seas display · 24 packs",
    tierLabel: "Marvel (any)",
    packsPerBox: 24,
    boxesPerCase: 4,
    oneInPacksLow: 60,
    oneInPacksHigh: 60,
    defaultPoolSize: 1,
    confidence: "high",
    publishesOdds: "yes",
    rateSummary: "1 in 60 packs collectively (official)",
    basis: "Official LSS High Seas sheet (21 Marvels collectively; individual Marvels vary).",
  },
  {
    id: "fab-fabled",
    gameSlug: "flesh-and-blood",
    gameName: "Flesh and Blood",
    regionLabel: "Standard display · 24 packs · 4-box case",
    tierLabel: "Fabled (any foil)",
    packsPerBox: 24,
    boxesPerCase: 4,
    oneInPacksLow: 960,
    oneInPacksHigh: 960,
    defaultPoolSize: 1,
    confidence: "low",
    publishesOdds: "yes",
    rateSummary: "~1 in 960 packs (~1 per 10 cases)",
    basis: "LSS leaves Fabled as '1 per ???'; 1:960 is print-run consensus, treat as low confidence.",
  },
  // Disney Lorcana (24 packs/box, 4 boxes/case = 96 packs)
  {
    id: "lorcana-enchanted",
    gameSlug: "lorcana",
    gameName: "Disney Lorcana",
    regionLabel: "24-pack box · 4-box case (96 packs)",
    tierLabel: "Enchanted",
    packsPerBox: 24,
    boxesPerCase: 4,
    oneInPacksLow: 96,
    oneInPacksHigh: 100,
    defaultPoolSize: 1,
    confidence: "medium",
    publishesOdds: "no",
    rateSummary: "~1 in 96–100 packs (~22% per box)",
    basis: "Community tracking (Reign of Jafar & Fabled box/case averages); Ravensburger publishes no odds.",
  },
  {
    id: "lorcana-iconic",
    gameSlug: "lorcana",
    gameName: "Disney Lorcana",
    regionLabel: "24-pack box · 4-box case",
    tierLabel: "Iconic (2025+ ultra-chase)",
    packsPerBox: 24,
    boxesPerCase: 4,
    oneInPacksLow: 1400,
    oneInPacksHigh: 1500,
    defaultPoolSize: 1,
    confidence: "low",
    publishesOdds: "no",
    rateSummary: "~1 in 1,400–1,500 packs (~1 per 15+ cases)",
    basis: "Early community estimates only; small sample size.",
  },
  // Yu-Gi-Oh! (TCG 24 packs/box, OCG 30 packs/box)
  {
    id: "yugioh-secret-tcg",
    gameSlug: "yu-gi-oh",
    gameName: "Yu-Gi-Oh!",
    regionLabel: "TCG core booster · 24-pack box",
    tierLabel: "Secret Rare (TCG)",
    packsPerBox: 24,
    boxesPerCase: 12,
    oneInPacksLow: 12,
    oneInPacksHigh: 12,
    defaultPoolSize: 1,
    confidence: "medium",
    publishesOdds: "partial",
    rateSummary: "~1 in 12 packs (~2 per 24-pack box)",
    basis: "Established TCG core-set box ratio (~2 Secrets per box).",
  },
  {
    id: "yugioh-starlight-tcg",
    gameSlug: "yu-gi-oh",
    gameName: "Yu-Gi-Oh!",
    regionLabel: "TCG core booster · 24-pack box · 12-box case",
    tierLabel: "Starlight Rare (classic 2019–22 vs recent)",
    packsPerBox: 24,
    boxesPerCase: 12,
    oneInPacksLow: 288, // ~1 per case shorthand
    oneInPacksHigh: 576, // ~1 per 2 cases classic era
    defaultPoolSize: 1,
    confidence: "low",
    publishesOdds: "partial",
    rateSummary: "~1 per 1–2 cases (288–576 packs)",
    basis: "Classic-era ~1/2 cases vs community '1 per case' shorthand; recent sets vary widely.",
  },
  // Star Wars Unlimited (24 packs/box, 6 boxes/case)
  {
    id: "swu-legendary",
    gameSlug: "star-wars-unlimited",
    gameName: "Star Wars Unlimited",
    regionLabel: "24-pack display · 6-box case",
    tierLabel: "Legendary",
    packsPerBox: 24,
    boxesPerCase: 6,
    oneInPacksLow: 8,
    oneInPacksHigh: 8,
    defaultPoolSize: 1,
    confidence: "high",
    publishesOdds: "partial",
    rateSummary: "~1 in 8 packs (~3 per 24-pack box)",
    basis: "Official FFG launch collation article.",
  },
  {
    id: "swu-showcase",
    gameSlug: "star-wars-unlimited",
    gameName: "Star Wars Unlimited",
    regionLabel: "24-pack display · 6-box case",
    tierLabel: "Showcase Leader (launch baseline)",
    packsPerBox: 24,
    boxesPerCase: 6,
    oneInPacksLow: 288,
    oneInPacksHigh: 288,
    defaultPoolSize: 1,
    confidence: "medium",
    publishesOdds: "partial",
    rateSummary: "1 in 288 packs (~1 per 12 boxes / 2 cases)",
    basis: "Official FFG launch figure; later sets reported more common without an official revised rate.",
  },
  // Digimon (24 packs/box, 12 boxes/case)
  {
    id: "digimon-sp-jp",
    gameSlug: "digimon",
    gameName: "Digimon Card Game",
    regionLabel: "JP · 24-pack box · 12-box case",
    tierLabel: "SP (Special Rare, JP)",
    packsPerBox: 24,
    boxesPerCase: 12,
    oneInPacksLow: 576, // ~1 per 24 boxes (50% per 12-box case)
    oneInPacksHigh: 576,
    defaultPoolSize: 1,
    confidence: "medium",
    publishesOdds: "no",
    rateSummary: "~1 per 2 cases (~576 packs)",
    basis: "Community JP carton tracking (~50% per 12-box case); Bandai publishes no odds.",
  },
  // Dragon Ball Super Fusion World (24 packs/box, 12 boxes/case)
  {
    id: "dbs-scr",
    gameSlug: "dragon-ball",
    gameName: "Dragon Ball Super Fusion World",
    regionLabel: "24-pack box · 12-box case",
    tierLabel: "SCR (base)",
    packsPerBox: 24,
    boxesPerCase: 12,
    oneInPacksLow: 24,
    oneInPacksHigh: 72,
    defaultPoolSize: 1,
    confidence: "low",
    publishesOdds: "no",
    rateSummary: "~1 per 1–3 boxes (24–72 packs)",
    basis: "Scattered community anecdotes only; Bandai publishes no Fusion World odds.",
  },
  // Union Arena (16 packs/box)
  {
    id: "union-arena-1star",
    gameSlug: "union-arena",
    gameName: "Union Arena",
    regionLabel: "16-pack display",
    tierLabel: "1-Star (★) Parallel",
    packsPerBox: 16,
    boxesPerCase: null,
    oneInPacksLow: 16,
    oneInPacksHigh: 16,
    defaultPoolSize: 1,
    confidence: "low",
    publishesOdds: "no",
    rateSummary: "~1 per 16-pack box",
    basis: "Community rule-of-thumb; Bandai publishes no odds.",
  },
  // Gundam Card Game (24 packs/box, 12 boxes/case)
  {
    id: "gundam-sp",
    gameSlug: "gundam",
    gameName: "Gundam Card Game",
    regionLabel: "24-pack box · 12-box case",
    tierLabel: "SP (GD03+)",
    packsPerBox: 24,
    boxesPerCase: 12,
    oneInPacksLow: 48,
    oneInPacksHigh: 48,
    defaultPoolSize: 1,
    confidence: "low",
    publishesOdds: "no",
    rateSummary: "~1 per 2 boxes (~48 packs)",
    basis: "Early community tracking; Bandai publishes no odds.",
  },
  // Cardfight!! Vanguard (16 packs/box)
  {
    id: "vanguard-sec",
    gameSlug: "vanguard",
    gameName: "Cardfight!! Vanguard",
    regionLabel: "16-pack display",
    tierLabel: "SEC (Secret)",
    packsPerBox: 16,
    boxesPerCase: null,
    oneInPacksLow: 128, // ~1 per 8 boxes
    oneInPacksHigh: 192, // ~1 per 12 boxes
    defaultPoolSize: 1,
    confidence: "low",
    publishesOdds: "partial",
    rateSummary: "~1 per 8–12 boxes (128–192 packs)",
    basis: "Community DZ-era carton tracking; Bushiroad publishes pack floor but no SEC odds.",
  },
  // Battle Spirits (24 packs/box)
  {
    id: "battle-spirits-xrare",
    gameSlug: "battle-spirits",
    gameName: "Battle Spirits",
    regionLabel: "Classic JP · 24-pack box",
    tierLabel: "X-Rare (Classic JP)",
    packsPerBox: 24,
    boxesPerCase: null,
    oneInPacksLow: 8, // ~3 per box
    oneInPacksHigh: 12, // ~2 per box
    defaultPoolSize: 1,
    confidence: "low",
    publishesOdds: "no",
    rateSummary: "~2–3 per 24-pack box (1 in 8–12 packs)",
    basis: "JP box-opening reports; Bandai publishes no probabilities.",
  },
] as const;

export function presetsForGame(gameSlug: string): PullOddsPreset[] {
  return PULL_ODDS_PRESETS.filter((p) => p.gameSlug === gameSlug);
}

/** Log-factorial using Lanczos-free exact sum for small n and Stirling for very large n. */
const LOG_FACT_CACHE: number[] = [0, 0];
function logFactorial(n: number): number {
  if (n <= 1) return 0;
  if (n < 4096) {
    for (let i = LOG_FACT_CACHE.length; i <= n; i++) {
      LOG_FACT_CACHE[i] = LOG_FACT_CACHE[i - 1] + Math.log(i);
    }
    return LOG_FACT_CACHE[n];
  }
  // Stirling's series with 1/(12n) correction — accurate to >1e-11 for n >= 4096.
  return n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n) + 1 / (12 * n);
}

function logChoose(n: number, k: number): number {
  if (k < 0 || k > n) return -Infinity;
  return logFactorial(n) - logFactorial(k) - logFactorial(n - k);
}

/** Exact binomial PMF P(X = k) using log-space arithmetic to prevent overflow. */
export function binomialPmf(n: number, k: number, p: number): number {
  if (k < 0 || k > n) return 0;
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  const logP = logChoose(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p);
  return Math.exp(logP);
}

/** Exact probability P(X >= k) for X ~ Binomial(n, p). */
export function binomialAtLeast(n: number, k: number, p: number): number {
  if (k <= 0) return 1;
  if (k > n || p <= 0) return 0;
  if (p >= 1) return 1;
  if (k === 1) {
    // -expm1(n * log1p(-p)) keeps precision even for p = 1e-5.
    return Math.min(1, Math.max(0, -Math.expm1(n * Math.log1p(-p))));
  }
  let cdfBelow = 0;
  for (let i = 0; i < k; i++) {
    cdfBelow += binomialPmf(n, i, p);
  }
  return Math.min(1, Math.max(0, 1 - cdfBelow));
}

/** Minimum independent trials needed to reach `targetProb` of >= 1 hit. */
export function packsForTargetProbability(p: number, targetProb: number): number {
  if (p <= 0 || !Number.isFinite(p)) return Infinity;
  if (p >= 1) return 1;
  if (targetProb <= 0) return 0;
  if (targetProb >= 1) return Infinity;
  return Math.max(1, Math.ceil(Math.log1p(-targetProb) / Math.log1p(-p)));
}

function computePoint(
  oneInPacks: number,
  packsOpened: number,
  packsPerBox: number,
  targetHits: number,
  specificPoolSize: number,
  pricePerPack: number | null,
): PullOddsPoint {
  const effectiveOneIn = Math.max(1, oneInPacks * Math.max(1, specificPoolSize));
  const p = Math.min(1, 1 / effectiveOneIn);
  const chanceAtLeastTarget = binomialAtLeast(packsOpened, targetHits, p);
  const chanceZero = Math.min(1, Math.max(0, Math.exp(packsOpened * Math.log1p(-p))));
  const expectedHits = packsOpened * p;
  const packsFor25 = packsForTargetProbability(p, 0.25);
  const packsFor50 = packsForTargetProbability(p, 0.5);
  const packsFor75 = packsForTargetProbability(p, 0.75);
  const packsFor90 = packsForTargetProbability(p, 0.9);
  const safeBox = Math.max(1, packsPerBox);
  const validPrice = pricePerPack !== null && Number.isFinite(pricePerPack) && pricePerPack > 0 ? pricePerPack : null;

  return {
    probabilityPerPack: p,
    effectiveOneInPacks: effectiveOneIn,
    chanceAtLeastTarget,
    chanceZero,
    expectedHits,
    packsFor25,
    packsFor50,
    packsFor75,
    packsFor90,
    boxesFor50: packsFor50 / safeBox,
    boxesFor90: packsFor90 / safeBox,
    spendOpened: validPrice !== null ? packsOpened * validPrice : null,
    spendFor50: validPrice !== null ? packsFor50 * validPrice : null,
    spendFor90: validPrice !== null ? packsFor90 * validPrice : null,
  };
}

export function calculatePullOdds(input: PullOddsInput): PullOddsResult {
  const low = Math.max(1, Number.isFinite(input.oneInPacksLow) ? input.oneInPacksLow : 1);
  const high = Math.max(low, Number.isFinite(input.oneInPacksHigh) ? input.oneInPacksHigh : low);
  const packsOpened = Math.max(1, Math.min(50000, Math.round(input.packsOpened)));
  const packsPerBox = Math.max(1, Math.min(200, Math.round(input.packsPerBox)));
  const targetHits = Math.max(1, Math.min(packsOpened, Math.round(input.targetHits)));
  const poolSize = Math.max(1, Math.min(1000, Math.round(input.specificPoolSize)));
  const pricePerPack = input.pricePerPack ?? null;

  const optimistic = computePoint(low, packsOpened, packsPerBox, targetHits, poolSize, pricePerPack);
  const conservative = computePoint(high, packsOpened, packsPerBox, targetHits, poolSize, pricePerPack);

  const milestonePacks = Array.from(
    new Set([
      Math.min(6, packsPerBox),
      packsPerBox,
      packsPerBox * 2,
      packsPerBox * 4,
      packsPerBox * 12,
      packsOpened,
    ]),
  )
    .filter((n) => n >= 1)
    .sort((a, b) => a - b)
    .slice(0, 6);

  const milestones = milestonePacks.map((n) => {
    const boxes = n / packsPerBox;
    const label =
      n < packsPerBox
        ? `${n} pk`
        : Number.isInteger(boxes)
          ? `${boxes} ${boxes === 1 ? "box" : "boxes"}`
          : `${n} pk`;
    return {
      packs: n,
      label,
      conservativePct: binomialAtLeast(n, targetHits, conservative.probabilityPerPack) * 100,
      optimisticPct: binomialAtLeast(n, targetHits, optimistic.probabilityPerPack) * 100,
    };
  });

  return {
    isRange: Math.abs(high - low) > 1e-6,
    conservative,
    optimistic,
    milestones,
  };
}
