import { describe, expect, it } from "vitest";
import { PULLS_SNAPSHOT } from "@/lib/pulls/pull-rates";
import { FALLBACK_RATES, type RateTable } from "@/lib/fx/rates";
import {
  PULL_ODDS_PRESETS,
  binomialAtLeast,
  binomialPmf,
  calculatePullOdds,
  packsForTargetProbability,
  presetsForGame,
} from "./pull-odds";
import {
  IMPORT_PRESETS,
  calculateImportCost,
  crossOriginPerDest,
} from "./import-cost";
import {
  HOUSE_TRADEIN_BENCHMARKS,
  calculateBuylistDesk,
  compareSellerChannels,
} from "./seller-margin";
import {
  GRADER_PRESETS,
  calculateGradingRoi,
  convertCurrencyAmount,
} from "./grading-roi";
import {
  DRAW_GAME_PRESETS,
  bivariateHypergeomAtLeast,
  calculateDrawOdds,
  hypergeomAtLeast,
  hypergeomPmf,
} from "./draw-odds";

const SAMPLE_FX: RateTable = {
  base: "GBP",
  rates: {
    ...FALLBACK_RATES,
    GBP: 1,
    USD: 1.3,
    EUR: 1.2,
    JPY: 200,
    HKD: 10.1,
    CHF: 1.12,
  },
  source: "ecb.europa.eu",
  as_of: "2026-12-10",
  fetched_at: "2026-12-10T12:00:00.000Z",
  is_fallback: false,
};

describe("pull-odds calculator engine", () => {
  it("covers every single game in PULLS_SNAPSHOT", () => {
    for (const game of PULLS_SNAPSHOT.games) {
      expect(presetsForGame(game.slug).length).toBeGreaterThan(0);
    }
    expect(PULL_ODDS_PRESETS.length).toBeGreaterThanOrEqual(20);
  });

  it("matches exact binomial probabilities without overflow at large n", () => {
    // 1 in 2 coin flip over 4 trials: P(X=2) = 6/16 = 0.375
    expect(binomialPmf(4, 2, 0.5)).toBeCloseTo(0.375, 10);
    // P(X >= 1) in 96 packs at 1/96 = 1 - (95/96)^96 ≈ 0.63404
    expect(binomialAtLeast(96, 1, 1 / 96)).toBeCloseTo(1 - Math.pow(95 / 96, 96), 10);
    // Large n = 5000 does not return NaN or Infinity
    const large = binomialAtLeast(5000, 3, 1 / 1260);
    expect(Number.isFinite(large)).toBe(true);
    expect(large).toBeGreaterThan(0.5);
    expect(large).toBeLessThan(1);
  });

  it("solves exact 50% and 90% pack milestones and scales by specific pool size", () => {
    // At p = 1/100, packs for 50% is ceil(ln(0.5)/ln(0.99)) = 69
    expect(packsForTargetProbability(1 / 100, 0.5)).toBe(69);
    // At p = 1/100, packs for 90% is ceil(ln(0.1)/ln(0.99)) = 230
    expect(packsForTargetProbability(1 / 100, 0.9)).toBe(230);

    const anyHit = calculatePullOdds({
      oneInPacksLow: 80,
      oneInPacksHigh: 100,
      packsOpened: 36,
      packsPerBox: 36,
      targetHits: 1,
      specificPoolSize: 1,
      pricePerPack: 4.5,
    });
    expect(anyHit.isRange).toBe(true);
    expect(anyHit.optimistic.chanceAtLeastTarget).toBeGreaterThan(anyHit.conservative.chanceAtLeastTarget);
    expect(anyHit.conservative.spendOpened).toBeCloseTo(36 * 4.5, 6);

    const specific = calculatePullOdds({
      oneInPacksLow: 80,
      oneInPacksHigh: 100,
      packsOpened: 36,
      packsPerBox: 36,
      targetHits: 1,
      specificPoolSize: 5,
      pricePerPack: null,
    });
    expect(specific.conservative.effectiveOneInPacks).toBe(500);
    expect(specific.conservative.spendOpened).toBeNull();
    expect(specific.conservative.chanceAtLeastTarget).toBeLessThan(anyHit.conservative.chanceAtLeastTarget);
  });
});

describe("import-cost calculator engine", () => {
  it("computes cross FX rates and exact UK VAT + duty threshold behavior", () => {
    expect(crossOriginPerDest(SAMPLE_FX, "JPY", "GBP")).toBeCloseTo(200, 8);
    expect(crossOriginPerDest(SAMPLE_FX, "JPY", "EUR")).toBeCloseTo(200 / 1.2, 8);

    // £50 sticker (¥10,000 at ¥200/£1) -> below £135 duty threshold
    const under = calculateImportCost(
      {
        originCurrency: "JPY",
        destCurrency: "GBP",
        goodsOrigin: 10000,
        cardCount: 5,
        proxyFeeOrigin: 500,
        domesticShippingOrigin: 300,
        intlShippingOrigin: 3200,
        paymentSpreadPct: 1.0,
        vatRatePct: 20,
        dutyThresholdDest: 135,
        dutyRateOverThresholdPct: 2.5,
        handlingFeeDest: 8,
        includeImportVat: true,
      },
      SAMPLE_FX,
    );
    expect(under.goodsDest).toBe(50);
    expect(under.proxyAndDomesticDest).toBe(4);
    expect(under.intlShippingDest).toBe(16);
    expect(under.exceedsDutyThreshold).toBe(false);
    expect(under.customsDutyDest).toBe(0);
    // VAT base = goods (£50) + intlShipping (£16) = £66 -> 20% = £13.20
    expect(under.importVatDest).toBe(13.2);
    // Subtotal = 70, spread 1% = 0.70, handling = 8 -> total = 70 + 0.70 + 13.20 + 8 = £91.90
    expect(under.totalLandedDest).toBe(91.9);
    expect(under.perCardLandedDest).toBe(18.38);

    // £200 sticker (¥40,000) -> exceeds £135 duty threshold
    const over = calculateImportCost(
      {
        originCurrency: "JPY",
        destCurrency: "GBP",
        goodsOrigin: 40000,
        cardCount: 1,
        proxyFeeOrigin: 500,
        domesticShippingOrigin: 0,
        intlShippingOrigin: 3200,
        paymentSpreadPct: 0,
        vatRatePct: 20,
        dutyThresholdDest: 135,
        dutyRateOverThresholdPct: 2.5,
        handlingFeeDest: 12,
        includeImportVat: true,
      },
      SAMPLE_FX,
    );
    expect(over.exceedsDutyThreshold).toBe(true);
    expect(over.customsDutyDest).toBe(5); // 2.5% of £200
    // VAT base = 200 + 16 + 5 = 221 -> 20% = 44.20
    expect(over.importVatDest).toBe(44.2);
    expect(IMPORT_PRESETS.length).toBe(4);
  });
});

describe("seller-margin & buylist desk engine", () => {
  it("enforces Cardmarket €100 per-article fee cap and ranks channels accurately", () => {
    const highValue = compareSellerChannels(
      {
        currency: "GBP",
        salePrice: 3000,
        costBasis: 2000,
        shippingCharged: 10,
        actualShippingAndSupplies: 12,
        promotedAdPct: 0,
      },
      SAMPLE_FX,
    );
    const cmPrivate = highValue.find((r) => r.channelId === "cardmarket-private")!;
    const cash = highValue.find((r) => r.channelId === "card-show-cash")!;
    const ebay = highValue.find((r) => r.channelId === "ebay-business")!;

    // 5% of £3000 would be £150, but €100 / 1.2 = £83.33 cap applies!
    expect(cmPrivate.capApplied).toBe(true);
    expect(cmPrivate.marketplaceFee).toBeCloseTo(100 / 1.2, 2);
    expect(cash.totalFees).toBe(0);
    expect(cash.netProfit).toBeGreaterThan(cmPrivate.netProfit);
    expect(cmPrivate.netProfit).toBeGreaterThan(ebay.netProfit);
  });

  it("computes card-show buylist quotes with condition multipliers and house benchmarks", () => {
    expect(HOUSE_TRADEIN_BENCHMARKS.cashPct).toBe(55);
    expect(HOUSE_TRADEIN_BENCHMARKS.creditPct).toBe(77);

    const desk = calculateBuylistDesk(
      [
        { id: "1", name: "OP05-119 Luffy", marketComp: 100, quantity: 2, condition: "NM" },
        { id: "2", name: "OP01-016 Nami", marketComp: 40, quantity: 1, condition: "LP" },
      ],
      60,
      75,
    );
    // Raw comp = 200 + 40 = 240; Adjusted = 200*1.0 + 40*0.85 = 234
    expect(desk.totalCards).toBe(3);
    expect(desk.totalRawComp).toBe(240);
    expect(desk.totalAdjustedComp).toBe(234);
    expect(desk.totalCashOffer).toBeCloseTo(234 * 0.6, 2);
    expect(desk.totalTradeOffer).toBeCloseTo(234 * 0.75, 2);
    expect(desk.vendorCashSpread).toBeCloseTo(234 * 0.4, 2);
  });
});

describe("grading-roi calculator engine", () => {
  it("computes exact expected value and breakeven gem-10 threshold", () => {
    expect(GRADER_PRESETS.length).toBe(4);
    expect(convertCurrencyAmount(79.99, "USD", "GBP", SAMPLE_FX)).toBeCloseTo(79.99 / 1.3, 2);

    // Raw = £100, Fee = £36, Shipping = £14 => all-in = £150, overhead = £50
    // 0% selling fee: Grade 10 = £250, Grade 9 = £100, Grade 8 = £70
    // To break even vs £150 (assuming 10 vs 9): p*250 + (1-p)*100 = 150 => p = 50/150 = 33.33%
    const res = calculateGradingRoi({
      rawValue: 100,
      gradingFee: 36,
      shippingAndInsurance: 14,
      sellingFeePct: 0,
      valueGrade10: 250,
      valueGrade9: 100,
      valueGrade8OrLess: 70,
      prob10Pct: 50,
      prob9Pct: 40,
      prob8OrLessPct: 10,
    });
    expect(res.allInCost).toBe(150);
    expect(res.gradingOverhead).toBe(50);
    expect(res.breakevenGemRateVsCostPct).toBeCloseTo(33.33, 1);
    expect(res.breakevenGemRateVsRawPct).toBeCloseTo(33.33, 1);
    expect(res.topGradeToFeeMultiple).toBe(5);
    // EV proceeds = 0.5*250 + 0.4*100 + 0.1*70 = 125 + 40 + 7 = 172 -> net profit = +22
    expect(res.expectedNetProceeds).toBe(172);
    expect(res.expectedNetProfit).toBe(22);
    expect(res.expectedEdgeVsSellingRaw).toBe(22);
  });

  it("returns null breakeven when even Grade 10 cannot cover costs", () => {
    const res = calculateGradingRoi({
      rawValue: 20,
      gradingFee: 50,
      shippingAndInsurance: 10,
      sellingFeePct: 10,
      valueGrade10: 60,
      valueGrade9: 30,
      valueGrade8OrLess: 15,
      prob10Pct: 50,
      prob9Pct: 40,
      prob8OrLessPct: 10,
    });
    expect(res.breakevenGemRateVsCostPct).toBeNull();
    expect(res.expectedNetProfit).toBeLessThan(0);
  });
});

describe("draw-odds hypergeometric engine", () => {
  it("matches exact textbook hypergeometric, mulligan, Lorcana alter, Pokémon prizes, and 2-group combo odds", () => {
    expect(DRAW_GAME_PRESETS.length).toBe(7);

    // One Piece: 4 copies in 50-card deck, 5-card hand
    // P(X = 0) = C(46, 5) / C(50, 5) = (46*45*44*43*42) / (50*49*48*47*46) = 0.647189...
    const opMiss = (45 * 44 * 43 * 42) / (50 * 49 * 48 * 47);
    expect(hypergeomPmf(50, 4, 5, 0)).toBeCloseTo(opMiss, 10);
    expect(hypergeomAtLeast(50, 4, 5, 1)).toBeCloseTo(1 - opMiss, 10);

    const opRes = calculateDrawOdds({
      deckSize: 50,
      copies: 4,
      openingHand: 5,
      minDesired: 1,
      mulliganRule: "full-redraw-once",
      prizeCards: 0,
    });
    expect(opRes.openingHandProb).toBeCloseTo(1 - opMiss, 10);
    expect(opRes.withMulliganProb).toBeCloseTo(1 - opMiss * opMiss, 10);

    // Pokémon: 1-of ACE SPEC in 60-card deck -> P(prized in 6 prizes) = 6/60 = 10% exactly!
    const pkRes = calculateDrawOdds({
      deckSize: 60,
      copies: 1,
      openingHand: 7,
      minDesired: 1,
      mulliganRule: "none",
      prizeCards: 6,
    });
    expect(pkRes.prizes?.probAtLeastOnePrized).toBeCloseTo(0.1, 10);
    expect(pkRes.prizes?.probAllCopiesPrized).toBeCloseTo(0.1, 10);

    // Lorcana Selective Alter: 4 copies in 60 cards, 7-card hand, alter all 7 on miss
    // Equivalent to seeing 14 distinct cards without replacement when minDesired = 1!
    const lorcanaRes = calculateDrawOdds({
      deckSize: 60,
      copies: 4,
      openingHand: 7,
      minDesired: 1,
      mulliganRule: "lorcana-alter",
      prizeCards: 0,
    });
    expect(lorcanaRes.withMulliganProb).toBeCloseTo(hypergeomAtLeast(60, 4, 14, 1), 10);

    // Bivariate combo check: 4 copies of A and 4 copies of B in 40 cards, draw 5
    // Verify via inclusion-exclusion: P(A>=1 & B>=1) = 1 - P(A=0) - P(B=0) + P(A=0 & B=0)
    const pA0 = hypergeomPmf(40, 4, 5, 0);
    const pB0 = hypergeomPmf(40, 4, 5, 0);
    const pAB0 = hypergeomPmf(40, 8, 5, 0);
    expect(bivariateHypergeomAtLeast(40, 4, 1, 4, 1, 5)).toBeCloseTo(1 - pA0 - pB0 + pAB0, 10);
  });
});
