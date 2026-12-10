/**
 * Exact Game-Aware Hypergeometric Opening-Hand, Mulligan & Prize Calculator.
 *
 * Models real TCG opening-hand rules that generic hypergeometric tools miss:
 * - One Piece TCG (50-card deck, 5-card opening hand, optional full-hand 5-card mulligan)
 * - Pokémon TCG (60-card deck, 7-card opening hand + 6 Prize Cards: prized-out probability)
 * - Magic: The Gathering (60-card Constructed / 99-card Commander, 7-card hand + London mulligan)
 * - Disney Lorcana (60-card deck, 7-card hand + selective alter redraw without replacement)
 * - Yu-Gi-Oh! (40-card deck, 5-card going-first / 6-card going-second opening hand)
 *
 * Also computes exact 2-group bivariate hypergeometric combo odds
 * P(X >= minA AND Y >= minB) when checking two-card synergies in one hand.
 */

export type DrawGameId =
  | "one-piece"
  | "pokemon"
  | "magic-60"
  | "magic-commander"
  | "lorcana"
  | "yugioh"
  | "custom";

export type MulliganRule =
  | "none"
  | "full-redraw-once"
  | "london-once"
  | "london-twice"
  | "lorcana-alter";

export interface DrawGamePreset {
  id: DrawGameId;
  name: string;
  deckSize: number;
  openingHand: number;
  defaultCopies: number;
  defaultMulligan: MulliganRule;
  prizeCards: number;
  ruleSummary: string;
}

export const DRAW_GAME_PRESETS: readonly DrawGamePreset[] = [
  {
    id: "one-piece",
    name: "One Piece TCG",
    deckSize: 50,
    openingHand: 5,
    defaultCopies: 4,
    defaultMulligan: "full-redraw-once",
    prizeCards: 0,
    ruleSummary: "50-card main deck · 5-card opening hand · 1 optional full-hand mulligan (shuffle & draw 5).",
  },
  {
    id: "pokemon",
    name: "Pokémon TCG",
    deckSize: 60,
    openingHand: 7,
    defaultCopies: 4,
    defaultMulligan: "none",
    prizeCards: 6,
    ruleSummary: "60-card deck · 7-card opening hand · 6 Prize Cards set aside (shows prized-out probability).",
  },
  {
    id: "magic-60",
    name: "Magic: The Gathering (60)",
    deckSize: 60,
    openingHand: 7,
    defaultCopies: 4,
    defaultMulligan: "london-once",
    prizeCards: 0,
    ruleSummary: "60-card Constructed · 7-card hand · London Mulligan (draw 7, bottom 1 on 1st mulligan).",
  },
  {
    id: "magic-commander",
    name: "MTG Commander (99)",
    deckSize: 99,
    openingHand: 7,
    defaultCopies: 10,
    defaultMulligan: "london-once",
    prizeCards: 0,
    ruleSummary: "99-card library (Commander in command zone) · 7-card hand · 1 free mulligan.",
  },
  {
    id: "lorcana",
    name: "Disney Lorcana",
    deckSize: 60,
    openingHand: 7,
    defaultCopies: 4,
    defaultMulligan: "lorcana-alter",
    prizeCards: 0,
    ruleSummary: "60-card deck · 7-card hand · Selective Alter (bottom non-hits & draw fresh cards from remaining 53).",
  },
  {
    id: "yugioh",
    name: "Yu-Gi-Oh!",
    deckSize: 40,
    openingHand: 5,
    defaultCopies: 3,
    defaultMulligan: "none",
    prizeCards: 0,
    ruleSummary: "40-card deck · 5-card hand going first (switch to 6 for going second) · no mulligan.",
  },
  {
    id: "custom",
    name: "Custom Deck",
    deckSize: 50,
    openingHand: 5,
    defaultCopies: 4,
    defaultMulligan: "none",
    prizeCards: 0,
    ruleSummary: "Set any deck size, hand size, copy count, and mulligan rule.",
  },
] as const;

const LOG_FACT: number[] = [0, 0];
function logFact(n: number): number {
  if (n <= 1) return 0;
  for (let i = LOG_FACT.length; i <= n; i++) {
    LOG_FACT[i] = LOG_FACT[i - 1] + Math.log(i);
  }
  return LOG_FACT[n];
}

function logChoose(n: number, k: number): number {
  if (k < 0 || k > n) return -Infinity;
  return logFact(n) - logFact(k) - logFact(n - k);
}

/** Exact hypergeometric PMF P(X = k) drawing `hand` without replacement from `deck` with `copies` hits. */
export function hypergeomPmf(deck: number, copies: number, hand: number, k: number): number {
  if (deck <= 0 || hand < 0 || copies < 0) return 0;
  if (k < 0 || k > copies || k > hand) return 0;
  if (hand - k > deck - copies) return 0;
  return Math.exp(logChoose(copies, k) + logChoose(deck - copies, hand - k) - logChoose(deck, hand));
}

/** Exact hypergeometric P(X >= minHits). */
export function hypergeomAtLeast(deck: number, copies: number, hand: number, minHits: number): number {
  if (minHits <= 0) return 1;
  if (minHits > copies || minHits > hand || deck <= 0) return 0;
  let sum = 0;
  const maxK = Math.min(copies, hand);
  for (let k = minHits; k <= maxK; k++) {
    sum += hypergeomPmf(deck, copies, hand, k);
  }
  return Math.min(1, Math.max(0, sum));
}

/**
 * Exact 2-group bivariate hypergeometric probability:
 * P(X >= minA AND Y >= minB) for disjoint card groups of size copiesA and copiesB.
 */
export function bivariateHypergeomAtLeast(
  deck: number,
  copiesA: number,
  minA: number,
  copiesB: number,
  minB: number,
  hand: number,
): number {
  if (copiesA + copiesB > deck) return 0;
  if (minA + minB > hand) return 0;
  const other = deck - copiesA - copiesB;
  const denom = logChoose(deck, hand);
  let total = 0;
  const maxA = Math.min(copiesA, hand);
  for (let a = Math.max(0, minA); a <= maxA; a++) {
    const maxB = Math.min(copiesB, hand - a);
    for (let b = Math.max(0, minB); b <= maxB; b++) {
      const rest = hand - a - b;
      if (rest < 0 || rest > other) continue;
      total += Math.exp(logChoose(copiesA, a) + logChoose(copiesB, b) + logChoose(other, rest) - denom);
    }
  }
  return Math.min(1, Math.max(0, total));
}

export interface DrawOddsInput {
  deckSize: number;
  copies: number;
  openingHand: number;
  minDesired: number;
  mulliganRule: MulliganRule;
  /** Number of prize cards (e.g. 6 for Pokémon TCG; 0 otherwise). */
  prizeCards: number;
  /** Optional second disjoint card group for 2-card combo odds. */
  comboEnabled?: boolean;
  comboCopiesB?: number;
  comboMinB?: number;
}

export interface TurnDrawRow {
  turn: number;
  cardsSeen: number;
  probAtLeastDesired: number;
}

export interface DrawOddsResult {
  /** Base opening-hand probability without mulligan. */
  openingHandProb: number;
  /** Probability after applying the selected mulligan rule. */
  withMulliganProb: number;
  /** Gain from mulligan in percentage points. */
  mulliganGainPts: number;
  /** Exact distribution P(X = 0), P(X = 1), ..., P(X = min(copies, hand)). */
  distribution: Array<{ hits: number; prob: number }>;
  /** Expected number of copies in the opening hand. */
  expectedInOpeningHand: number;
  /** Turn-by-turn cumulative probability of seeing >= minDesired (1 draw per turn). */
  byTurn: TurnDrawRow[];
  /** Prize-card risk metrics (populated when prizeCards > 0, e.g., Pokémon 6 prizes). */
  prizes: {
    prizeCards: number;
    probAtLeastOnePrized: number;
    probAllCopiesPrized: number;
    expectedPrized: number;
  } | null;
  /** Optional 2-group combo probability in the opening hand (and after mulligan). */
  combo: {
    openingHandProb: number;
    withMulliganProb: number;
  } | null;
}

function applyMulliganSingle(
  baseProb: number,
  deck: number,
  copies: number,
  hand: number,
  minDesired: number,
  rule: MulliganRule,
): number {
  if (rule === "none") return baseProb;
  if (rule === "full-redraw-once" || rule === "london-once") {
    // Shuffle full hand back and draw fresh `hand` cards whenever opening hand misses.
    return Math.min(1, Math.max(0, 1 - (1 - baseProb) * (1 - baseProb)));
  }
  if (rule === "london-twice") {
    // Up to two full-7 London mulligans (putting 1 or 2 non-hits on bottom afterward).
    const miss = 1 - baseProb;
    return Math.min(1, Math.max(0, 1 - miss * miss * miss));
  }
  // Lorcana Selective Alter: keep any copies hit (x < minDesired), put all (hand - x)
  // non-hits on the bottom, and draw (hand - x) fresh cards from the remaining (deck - hand) cards.
  let totalSuccess = baseProb;
  const remainingDeck = deck - hand;
  for (let x = 0; x < Math.min(minDesired, copies + 1, hand + 1); x++) {
    const pStart = hypergeomPmf(deck, copies, hand, x);
    if (pStart <= 0) continue;
    const redrawCount = hand - x;
    const remainingCopies = copies - x;
    const neededMore = minDesired - x;
    const pFinish = hypergeomAtLeast(remainingDeck, remainingCopies, redrawCount, neededMore);
    totalSuccess += pStart * pFinish;
  }
  return Math.min(1, Math.max(0, totalSuccess));
}

export function calculateDrawOdds(input: DrawOddsInput): DrawOddsResult {
  const deckSize = Math.max(5, Math.min(250, Math.round(input.deckSize)));
  const openingHand = Math.max(1, Math.min(deckSize, Math.round(input.openingHand)));
  const copies = Math.max(0, Math.min(deckSize, Math.round(input.copies)));
  const minDesired = Math.max(1, Math.min(openingHand, Math.round(input.minDesired)));
  const prizeCards = Math.max(0, Math.min(Math.max(0, deckSize - openingHand), Math.round(input.prizeCards)));

  const openingHandProb = hypergeomAtLeast(deckSize, copies, openingHand, minDesired);
  const withMulliganProb = applyMulliganSingle(
    openingHandProb,
    deckSize,
    copies,
    openingHand,
    minDesired,
    input.mulliganRule,
  );

  const maxK = Math.min(copies, openingHand, 6);
  const distribution: Array<{ hits: number; prob: number }> = [];
  for (let k = 0; k <= maxK; k++) {
    distribution.push({ hits: k, prob: hypergeomPmf(deckSize, copies, openingHand, k) });
  }

  const expectedInOpeningHand = (openingHand * copies) / deckSize;

  const byTurn: TurnDrawRow[] = [1, 2, 3, 4, 5].map((turn) => {
    const cardsSeen = Math.min(deckSize, openingHand + turn);
    return {
      turn,
      cardsSeen,
      probAtLeastDesired: hypergeomAtLeast(deckSize, copies, cardsSeen, minDesired),
    };
  });

  const prizes =
    prizeCards > 0
      ? {
          prizeCards,
          probAtLeastOnePrized: hypergeomAtLeast(deckSize, copies, prizeCards, 1),
          probAllCopiesPrized:
            copies > 0 && copies <= prizeCards ? hypergeomPmf(deckSize, copies, prizeCards, copies) : 0,
          expectedPrized: (prizeCards * copies) / deckSize,
        }
      : null;

  let combo: DrawOddsResult["combo"] = null;
  if (input.comboEnabled) {
    const copiesB = Math.max(0, Math.min(deckSize - copies, Math.round(input.comboCopiesB ?? 0)));
    const minB = Math.max(1, Math.min(openingHand, Math.round(input.comboMinB ?? 1)));
    const comboBase = bivariateHypergeomAtLeast(deckSize, copies, minDesired, copiesB, minB, openingHand);
    const comboMulligan =
      input.mulliganRule === "full-redraw-once" || input.mulliganRule === "london-once"
        ? 1 - (1 - comboBase) * (1 - comboBase)
        : input.mulliganRule === "london-twice"
          ? 1 - Math.pow(1 - comboBase, 3)
          : comboBase;
    combo = {
      openingHandProb: Math.min(1, Math.max(0, comboBase)),
      withMulliganProb: Math.min(1, Math.max(0, comboMulligan)),
    };
  }

  return {
    openingHandProb,
    withMulliganProb,
    mulliganGainPts: (withMulliganProb - openingHandProb) * 100,
    distribution,
    expectedInOpeningHand,
    byTurn,
    prizes,
    combo,
  };
}
