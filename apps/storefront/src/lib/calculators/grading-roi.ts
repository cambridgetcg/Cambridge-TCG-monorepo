/**
 * Card Grading Breakeven & Expected Value Calculator.
 *
 * Verified UK/global grading reference presets follow /guides/buying §06
 * (checked 2026-07-06):
 * - CGC (UK London office): Modern £36 inc VAT (£30 ex VAT), zero transatlantic customs
 * - CGC (UK Modern Bulk): £32.40 inc VAT (£27 ex VAT)
 * - PSA Regular: $79.99 USD (Value tiers paused 2026-06-02; live ECB FX applied)
 * - Custom / BGS / ARS / ACE UK: user-entered live fee quote
 *
 * Also references PSA's overall 2025 gem rate (~43%) as a starting default
 * assumption that the collector can freely adjust based on their own visual
 * inspection (see /guides/condition/checklist for border centering ratios).
 */

import type { Currency, RateTable } from "@/lib/fx/rates";

export const GRADING_PRESETS_AS_OF = "2026-07-06";

export interface GraderPreset {
  id: string;
  label: string;
  turnaroundNote: string;
  verifiedBasis: string;
  /** Fee in `feeCurrency` (converted cleanly into user's display currency). */
  feeAmount: number;
  feeCurrency: Currency;
  /** Typical round-trip postage & insurance estimate in GBP (user-editable). */
  defaultShippingGbp: number;
  /** Whether a UK collector typically faces transatlantic customs/intermediary risk. */
  crossBorderNote: string;
}

export const GRADER_PRESETS: readonly GraderPreset[] = [
  {
    id: "cgc-uk-modern",
    label: "CGC UK · Modern (London)",
    turnaroundNote: "Domestic UK submission",
    verifiedBasis: "£30 (£36 inc VAT) at CGC's Bloomsbury London office (checked 2026-07-06).",
    feeAmount: 36,
    feeCurrency: "GBP",
    defaultShippingGbp: 10,
    crossBorderNote: "Graded in London — avoids US round-trip shipping and return customs.",
  },
  {
    id: "cgc-uk-bulk",
    label: "CGC UK · Modern Bulk",
    turnaroundNote: "Domestic UK bulk tier",
    verifiedBasis: "£27 ex VAT (~£32.40 inc VAT) at CGC UK (checked 2026-07-06).",
    feeAmount: 32.4,
    feeCurrency: "GBP",
    defaultShippingGbp: 6,
    crossBorderNote: "Lower per-card shipping when submitting a multi-card batch.",
  },
  {
    id: "psa-regular",
    label: "PSA · Regular ($79.99)",
    turnaroundNote: "40–50 business days (US)",
    verifiedBasis: "$79.99 Regular tier (Value tiers paused 2026-06-02; checked 2026-07-06).",
    feeAmount: 79.99,
    feeCurrency: "USD",
    defaultShippingGbp: 22,
    crossBorderNote: "Highest resale liquidity; budget intermediary/round-trip postage until UK/EU hubs open.",
  },
  {
    id: "custom-grader",
    label: "Custom (BGS / ACE / ARS / Other)",
    turnaroundNote: "Enter your live tier quote",
    verifiedBasis: "Enter your grader's current published fee, postage, and insurance.",
    feeAmount: 25,
    feeCurrency: "GBP",
    defaultShippingGbp: 10,
    crossBorderNote: "Verify current tier fee, turnaround, and return-customs handling on the grader's site.",
  },
] as const;

export interface GradingRoiInput {
  /** What you paid for (or could sell today for) the ungraded raw card. */
  rawValue: number;
  /** Grading submission fee per card (in display currency). */
  gradingFee: number;
  /** Outbound + return shipping, sleeves/semi-rigids, insurance, or intermediary fee per card. */
  shippingAndInsurance: number;
  /** Marketplace selling fee percentage when selling the slab (e.g. 12.8% eBay, 5% Cardmarket, 0% private). */
  sellingFeePct: number;
  /** Expected gross sale price if the card scores Top Grade (10 / Gem Mint). */
  valueGrade10: number;
  /** Expected gross sale price if the card scores 9 (Mint). */
  valueGrade9: number;
  /** Expected gross sale price if the card scores 8 or below. */
  valueGrade8OrLess: number;
  /** Estimated probability weight (%) of scoring a 10 (normalized cleanly). */
  prob10Pct: number;
  /** Estimated probability weight (%) of scoring a 9. */
  prob9Pct: number;
  /** Estimated probability weight (%) of scoring 8 or lower. */
  prob8OrLessPct: number;
}

export interface GradeOutcomeRow {
  gradeLabel: string;
  normalizedProbPct: number;
  grossValue: number;
  sellingFee: number;
  netProceeds: number;
  netProfit: number;
  roiPct: number | null;
}

export interface GradingRoiResult {
  allInCost: number;
  gradingOverhead: number;
  /** If you sold the raw card right now after the same selling fee %. */
  netIfSoldRawToday: number;
  outcomes: readonly [GradeOutcomeRow, GradeOutcomeRow, GradeOutcomeRow];
  expectedGrossValue: number;
  expectedNetProceeds: number;
  expectedNetProfit: number;
  /** Expected gain/loss of grading vs selling raw today (opportunity cost). */
  expectedEdgeVsSellingRaw: number;
  expectedRoiPct: number | null;
  /**
   * Minimum probability (%) of hitting a 10 (assuming all non-10 outcomes land
   * at Grade 9) required for grading to break even against all-in cost.
   * Null if even 100% Grade 10 loses money, or 0 if Grade 9 already profits.
   */
  breakevenGemRateVsCostPct: number | null;
  /**
   * Minimum probability (%) of hitting a 10 (assuming non-10 lands at Grade 9)
   * required to beat simply selling the card raw today.
   */
  breakevenGemRateVsRawPct: number | null;
  /** Ratio of Grade-10 gross value to grading overhead (guides/buying 3× rule of thumb). */
  topGradeToFeeMultiple: number | null;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function nonNeg(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function convertCurrencyAmount(
  amount: number,
  from: Currency,
  to: Currency,
  fx: RateTable,
): number {
  if (from === to) return round2(amount);
  const fromRate = fx.rates[from];
  const toRate = fx.rates[to];
  if (!Number.isFinite(fromRate) || fromRate <= 0 || !Number.isFinite(toRate) || toRate <= 0) {
    return round2(amount);
  }
  return round2((amount / fromRate) * toRate);
}

function solveBreakevenGemRate(
  net10: number,
  net9: number,
  target: number,
): number | null {
  if (net9 >= target) return 0;
  if (net10 < target) return null;
  const spread = net10 - net9;
  if (spread <= 0) return null;
  return round2(Math.min(100, Math.max(0, ((target - net9) / spread) * 100)));
}

export function calculateGradingRoi(input: GradingRoiInput): GradingRoiResult {
  const rawValue = nonNeg(input.rawValue);
  const gradingFee = nonNeg(input.gradingFee);
  const shipping = nonNeg(input.shippingAndInsurance);
  const feeRate = Math.min(50, nonNeg(input.sellingFeePct)) / 100;

  const gradingOverhead = gradingFee + shipping;
  const allInCost = rawValue + gradingOverhead;
  const netIfSoldRawToday = rawValue * (1 - feeRate);

  const w10 = nonNeg(input.prob10Pct);
  const w9 = nonNeg(input.prob9Pct);
  const w8 = nonNeg(input.prob8OrLessPct);
  const totalW = w10 + w9 + w8;
  const p10 = totalW > 0 ? w10 / totalW : 0.43;
  const p9 = totalW > 0 ? w9 / totalW : 0.42;
  const p8 = totalW > 0 ? w8 / totalW : 0.15;

  const makeRow = (gradeLabel: string, prob: number, gross: number): GradeOutcomeRow => {
    const g = nonNeg(gross);
    const fee = g * feeRate;
    const netProceeds = g - fee;
    const netProfit = netProceeds - allInCost;
    const roiPct = allInCost > 0 ? (netProfit / allInCost) * 100 : null;
    return {
      gradeLabel,
      normalizedProbPct: round2(prob * 100),
      grossValue: round2(g),
      sellingFee: round2(fee),
      netProceeds: round2(netProceeds),
      netProfit: round2(netProfit),
      roiPct: roiPct !== null ? round2(roiPct) : null,
    };
  };

  const row10 = makeRow("Grade 10 (Gem Mint)", p10, input.valueGrade10);
  const row9 = makeRow("Grade 9 (Mint)", p9, input.valueGrade9);
  const row8 = makeRow("Grade ≤8", p8, input.valueGrade8OrLess);

  const expectedGrossValue = p10 * row10.grossValue + p9 * row9.grossValue + p8 * row8.grossValue;
  const expectedNetProceeds =
    p10 * row10.netProceeds + p9 * row9.netProceeds + p8 * row8.netProceeds;
  const expectedNetProfit = expectedNetProceeds - allInCost;
  const expectedEdgeVsSellingRaw = expectedNetProceeds - gradingOverhead - netIfSoldRawToday;
  const expectedRoiPct = allInCost > 0 ? (expectedNetProfit / allInCost) * 100 : null;

  const breakevenGemRateVsCostPct = solveBreakevenGemRate(
    row10.netProceeds,
    row9.netProceeds,
    allInCost,
  );
  const breakevenGemRateVsRawPct = solveBreakevenGemRate(
    row10.netProceeds,
    row9.netProceeds,
    netIfSoldRawToday + gradingOverhead,
  );

  const topGradeToFeeMultiple =
    gradingOverhead > 0 ? round2(nonNeg(input.valueGrade10) / gradingOverhead) : null;

  return {
    allInCost: round2(allInCost),
    gradingOverhead: round2(gradingOverhead),
    netIfSoldRawToday: round2(netIfSoldRawToday),
    outcomes: [row10, row9, row8],
    expectedGrossValue: round2(expectedGrossValue),
    expectedNetProceeds: round2(expectedNetProceeds),
    expectedNetProfit: round2(expectedNetProfit),
    expectedEdgeVsSellingRaw: round2(expectedEdgeVsSellingRaw),
    expectedRoiPct: expectedRoiPct !== null ? round2(expectedRoiPct) : null,
    breakevenGemRateVsCostPct,
    breakevenGemRateVsRawPct,
    topGradeToFeeMultiple,
  };
}
