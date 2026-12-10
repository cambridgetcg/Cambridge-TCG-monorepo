/**
 * Multi-channel TCG seller fee/margin comparator & card-show buylist calculator.
 *
 * References Cambridge TCG's shared @cambridge-tcg/pricing DEFAULTS for house
 * trade-in cash (55%) and store credit (77%) baseline benchmarks while letting
 * vendors and sellers customize every marketplace fee, shipping cost, condition
 * multiplier, and offer rate.
 *
 * Cardmarket seller fee schedule (5% private / 3% pro / 1.5% powerseller, €100
 * cap per article) matches /guides/buying (checked 2026-07-06). Other channel
 * presets are labelled as editable estimates — sellers should verify against
 * their live account fee tier.
 */

import { DEFAULTS as PRICING_DEFAULTS } from "@cambridge-tcg/pricing";
import type { Currency, RateTable } from "@/lib/fx/rates";

export const SELLER_FEES_AS_OF = "2026-07-06";

export interface SellerChannelSpec {
  id: string;
  name: string;
  regionTag: string;
  /** Marketplace final-value fee percentage (e.g. 5 for 5%). */
  marketplaceFeePct: number;
  /** Optional cap on marketplace fee expressed in EUR (Cardmarket €100 cap). */
  marketplaceFeeCapEur: number | null;
  /** Payment processing percentage (e.g. 2.5 for 2.5%). */
  paymentFeePct: number;
  /** Fixed per-order fee expressed in GBP (converted cleanly into display currency). */
  fixedFeeGbp: number;
  /** Whether marketplace fee applies to shipping collected as well as item price. */
  feeAppliesToShipping: boolean;
  /** Basis/verification label shown beside the preset. */
  feeBasis: string;
}

export const SELLER_CHANNELS: readonly SellerChannelSpec[] = [
  {
    id: "cardmarket-private",
    name: "Cardmarket · Private Seller",
    regionTag: "EU / UK",
    marketplaceFeePct: 5.0,
    marketplaceFeeCapEur: 100,
    paymentFeePct: 0,
    fixedFeeGbp: 0,
    feeAppliesToShipping: false,
    feeBasis: "5% capped at €100/article (checked 2026-07-06; bank payout free).",
  },
  {
    id: "cardmarket-pro",
    name: "Cardmarket · Pro Seller",
    regionTag: "EU / UK",
    marketplaceFeePct: 3.0,
    marketplaceFeeCapEur: 100,
    paymentFeePct: 0,
    fixedFeeGbp: 0,
    feeAppliesToShipping: false,
    feeBasis: "3% professional tier capped at €100/article (checked 2026-07-06).",
  },
  {
    id: "ebay-business",
    name: "eBay (Standard / Business)",
    regionTag: "UK / US",
    marketplaceFeePct: 12.8,
    marketplaceFeeCapEur: null,
    paymentFeePct: 0,
    fixedFeeGbp: 0.3,
    feeAppliesToShipping: true,
    feeBasis: "Editable typical estimate (~12.8% + £0.30 incl. shipping; UK private tiers vary).",
  },
  {
    id: "tcgplayer",
    name: "TCGplayer",
    regionTag: "US",
    marketplaceFeePct: 10.25,
    marketplaceFeeCapEur: null,
    paymentFeePct: 2.5,
    fixedFeeGbp: 0.24,
    feeAppliesToShipping: true,
    feeBasis: "Editable standard estimate (~10.25% commission + 2.5% + $0.30 processing).",
  },
  {
    id: "whatnot",
    name: "Whatnot (Live / Buy Now)",
    regionTag: "UK / US",
    marketplaceFeePct: 8.0,
    marketplaceFeeCapEur: null,
    paymentFeePct: 2.9,
    fixedFeeGbp: 0.3,
    feeAppliesToShipping: true,
    feeBasis: "Editable standard estimate (~8% commission + 2.9% + £0.30 processing).",
  },
  {
    id: "card-show-cash",
    name: "Card Show / Direct (Cash)",
    regionTag: "In-person",
    marketplaceFeePct: 0,
    marketplaceFeeCapEur: null,
    paymentFeePct: 0,
    fixedFeeGbp: 0,
    feeAppliesToShipping: false,
    feeBasis: "0% platform fee; add table/travel allocation in packaging cost if desired.",
  },
  {
    id: "card-show-card",
    name: "Card Show (Card Reader)",
    regionTag: "In-person",
    marketplaceFeePct: 0,
    marketplaceFeeCapEur: null,
    paymentFeePct: 1.69,
    fixedFeeGbp: 0,
    feeAppliesToShipping: false,
    feeBasis: "Editable typical UK/EU tap-to-pay reader rate (~1.69%, e.g. SumUp/Square).",
  },
] as const;

export interface SellerMarginInput {
  currency: Currency;
  /** Sale price of the card or sealed box in `currency`. */
  salePrice: number;
  /** Seller's acquisition cost basis in `currency`. */
  costBasis: number;
  /** Shipping charged to buyer in `currency`. */
  shippingCharged: number;
  /** Seller's actual postage + toploader/sleeve/mailer cost in `currency`. */
  actualShippingAndSupplies: number;
  /** Optional promoted listing / ad fee percentage (applied to eBay / Whatnot if > 0). */
  promotedAdPct: number;
  /** Optional custom channel override overrides by channel id. */
  customMarketplaceFeePct?: Record<string, number>;
}

export interface ChannelMarginRow {
  channelId: string;
  channelName: string;
  regionTag: string;
  feeBasis: string;
  grossCollected: number;
  marketplaceFee: number;
  paymentFee: number;
  adFee: number;
  totalFees: number;
  effectiveFeePct: number;
  netPayout: number;
  netProfit: number;
  netMarginPct: number;
  roiPct: number | null;
  capApplied: boolean;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function nonNeg(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function compareSellerChannels(
  input: SellerMarginInput,
  fx: RateTable,
): ChannelMarginRow[] {
  const salePrice = nonNeg(input.salePrice);
  const costBasis = nonNeg(input.costBasis);
  const shippingCharged = nonNeg(input.shippingCharged);
  const supplies = nonNeg(input.actualShippingAndSupplies);
  const adPct = Math.min(30, nonNeg(input.promotedAdPct));
  const grossCollected = salePrice + shippingCharged;

  const rateForCurrency = fx.rates[input.currency] ?? 1;
  const eurRate = fx.rates.EUR ?? 1.17;
  // Convert EUR cap into display currency via GBP base.
  const eurToDisplay = rateForCurrency / eurRate;

  return SELLER_CHANNELS.map((ch) => {
    const feePct = input.customMarketplaceFeePct?.[ch.id] ?? ch.marketplaceFeePct;
    const feeBase = ch.feeAppliesToShipping ? grossCollected : salePrice;

    let marketplaceFee = feeBase * (nonNeg(feePct) / 100);
    let capApplied = false;
    if (ch.marketplaceFeeCapEur !== null) {
      const capInDisplay = ch.marketplaceFeeCapEur * eurToDisplay;
      if (marketplaceFee > capInDisplay) {
        marketplaceFee = capInDisplay;
        capApplied = true;
      }
    }

    const fixedInDisplay = ch.fixedFeeGbp * rateForCurrency;
    const paymentFee =
      (ch.paymentFeePct > 0 ? grossCollected * (ch.paymentFeePct / 100) : 0) +
      (salePrice > 0 ? fixedInDisplay : 0);

    const adApplies = ch.id === "ebay-business" || ch.id === "whatnot";
    const adFee = adApplies && adPct > 0 ? feeBase * (adPct / 100) : 0;

    const totalFees = marketplaceFee + paymentFee + adFee;
    const netPayout = grossCollected - totalFees - supplies;
    const netProfit = netPayout - costBasis;
    const netMarginPct = grossCollected > 0 ? (netProfit / grossCollected) * 100 : 0;
    const roiPct = costBasis > 0 ? (netProfit / costBasis) * 100 : null;
    const effectiveFeePct = grossCollected > 0 ? (totalFees / grossCollected) * 100 : 0;

    return {
      channelId: ch.id,
      channelName: ch.name,
      regionTag: ch.regionTag,
      feeBasis: ch.feeBasis,
      grossCollected: round2(grossCollected),
      marketplaceFee: round2(marketplaceFee),
      paymentFee: round2(paymentFee),
      adFee: round2(adFee),
      totalFees: round2(totalFees),
      effectiveFeePct: round2(effectiveFeePct),
      netPayout: round2(netPayout),
      netProfit: round2(netProfit),
      netMarginPct: round2(netMarginPct),
      roiPct: roiPct !== null ? round2(roiPct) : null,
      capApplied,
    };
  });
}

// ── Card-Show Buylist & Trade-In Desk Calculator ─────────────────────────

export type CardConditionCode = "NM" | "LP" | "MP" | "HP" | "DMG";

export const DEFAULT_CONDITION_MULTIPLIERS: Record<CardConditionCode, number> = {
  NM: 1.0,
  LP: 0.85,
  MP: 0.68,
  HP: 0.5,
  DMG: 0.3,
};

export const HOUSE_TRADEIN_BENCHMARKS = {
  cashPct: Math.round(PRICING_DEFAULTS["tradein-cash"].marginMultiplier * 100), // 55
  creditPct: Math.round(PRICING_DEFAULTS["tradein-credit"].marginMultiplier * 100), // 77
} as const;

export interface BuylistLineItem {
  id: string;
  name: string;
  marketComp: number;
  quantity: number;
  condition: CardConditionCode;
}

export interface BuylistQuoteLine {
  id: string;
  name: string;
  quantity: number;
  condition: CardConditionCode;
  conditionMultiplier: number;
  rawCompTotal: number;
  adjustedCompTotal: number;
  cashOffer: number;
  tradeOffer: number;
}

export interface BuylistDeskSummary {
  lines: BuylistQuoteLine[];
  totalCards: number;
  totalRawComp: number;
  totalAdjustedComp: number;
  totalCashOffer: number;
  totalTradeOffer: number;
  vendorCashSpread: number;
  vendorTradeSpread: number;
}

export function calculateBuylistDesk(
  items: readonly BuylistLineItem[],
  cashPct: number,
  tradePct: number,
  conditionMultipliers: Record<CardConditionCode, number> = DEFAULT_CONDITION_MULTIPLIERS,
): BuylistDeskSummary {
  const cashMult = Math.min(1, nonNeg(cashPct) / 100);
  const tradeMult = Math.min(1.2, nonNeg(tradePct) / 100);

  const lines: BuylistQuoteLine[] = items.map((item) => {
    const qty = Math.max(1, Math.round(nonNeg(item.quantity) || 1));
    const comp = nonNeg(item.marketComp);
    const condMult = Math.min(1.5, nonNeg(conditionMultipliers[item.condition] ?? 1));
    const rawCompTotal = comp * qty;
    const adjustedCompTotal = rawCompTotal * condMult;
    const cashOffer = adjustedCompTotal * cashMult;
    const tradeOffer = adjustedCompTotal * tradeMult;
    return {
      id: item.id,
      name: item.name,
      quantity: qty,
      condition: item.condition,
      conditionMultiplier: condMult,
      rawCompTotal: round2(rawCompTotal),
      adjustedCompTotal: round2(adjustedCompTotal),
      cashOffer: round2(cashOffer),
      tradeOffer: round2(tradeOffer),
    };
  });

  const totalCards = lines.reduce((sum, l) => sum + l.quantity, 0);
  const totalRawComp = round2(lines.reduce((sum, l) => sum + l.rawCompTotal, 0));
  const totalAdjustedComp = round2(lines.reduce((sum, l) => sum + l.adjustedCompTotal, 0));
  const totalCashOffer = round2(lines.reduce((sum, l) => sum + l.cashOffer, 0));
  const totalTradeOffer = round2(lines.reduce((sum, l) => sum + l.tradeOffer, 0));

  return {
    lines,
    totalCards,
    totalRawComp,
    totalAdjustedComp,
    totalCashOffer,
    totalTradeOffer,
    vendorCashSpread: round2(totalAdjustedComp - totalCashOffer),
    vendorTradeSpread: round2(totalAdjustedComp - totalTradeOffer),
  };
}
