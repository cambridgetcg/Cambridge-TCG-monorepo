/**
 * Pure cross-border landed trading card import cost calculator.
 *
 * Bridges Japan (JPY) and US (USD) orders into UK (GBP) or EU (EUR)
 * using Cambridge TCG's live ECB FX table (passed from the Server Component).
 *
 * Verified Japan → UK proxy figures follow /guides/buying (checked 2026-07-06):
 * - Remambo flat service fee: ¥500 per order
 * - EMS Japan → UK (500g): ~¥3,150
 * - Payment FX spread: ~0.7% (Wise) or ~3.8% (card)
 * - UK Import VAT: 20% on goods + international shipping + duty
 * - UK Customs Duty: 0% at or below £135 goods value (note: scheduled to change Oct 2028)
 * - Royal Mail handling: £8 (or £25 where full declaration applies)
 *
 * Every fee, tax rate, and shipping line is user-editable so collectors can
 * enter their live proxy/courier quote without relying on static assumptions.
 */

import type { Currency, RateTable } from "@/lib/fx/rates";

export type ImportOrigin = "JP" | "US";
export type ImportDestination = "UK" | "EU";
export type PaymentRail = "wise" | "card" | "custom";

export interface ImportRoutePreset {
  id: string;
  label: string;
  origin: ImportOrigin;
  destination: ImportDestination;
  originCurrency: "JPY" | "USD";
  destCurrency: "GBP" | "EUR";
  verifiedNote: string;
  asOf: string;
  defaults: {
    proxyFeeOrigin: number;
    domesticShippingOrigin: number;
    intlShippingOrigin: number;
    paymentSpreadPct: number;
    vatRatePct: number;
    dutyThresholdDest: number;
    dutyRateOverThresholdPct: number;
    handlingFeeDest: number;
    handlingFeeOverThresholdDest: number;
  };
}

export const IMPORT_RULES_AS_OF = "2026-07-06";

export const IMPORT_PRESETS: readonly ImportRoutePreset[] = [
  {
    id: "jp-remambo-uk",
    label: "Japan (Remambo) → UK",
    origin: "JP",
    destination: "UK",
    originCurrency: "JPY",
    destCurrency: "GBP",
    verifiedNote: "Remambo ¥500 flat fee, EMS ~¥3,150 (500g), UK 20% VAT, £135 duty test & £8 Royal Mail handling (checked 2026-07-06).",
    asOf: IMPORT_RULES_AS_OF,
    defaults: {
      proxyFeeOrigin: 500,
      domesticShippingOrigin: 300,
      intlShippingOrigin: 3150,
      paymentSpreadPct: 0.7,
      vatRatePct: 20,
      dutyThresholdDest: 135,
      dutyRateOverThresholdPct: 0, // Trading cards often classify at 0% (or ~2.5% fallback) — user editable
      handlingFeeDest: 8,
      handlingFeeOverThresholdDest: 12,
    },
  },
  {
    id: "jp-custom-eu",
    label: "Japan (Proxy) → EU",
    origin: "JP",
    destination: "EU",
    originCurrency: "JPY",
    destCurrency: "EUR",
    verifiedNote: "Editable proxy/EMS estimate + EU destination VAT (default 19% DE; adjust to your country) & €150 customs duty threshold.",
    asOf: IMPORT_RULES_AS_OF,
    defaults: {
      proxyFeeOrigin: 500,
      domesticShippingOrigin: 300,
      intlShippingOrigin: 3150,
      paymentSpreadPct: 0.7,
      vatRatePct: 19,
      dutyThresholdDest: 150,
      dutyRateOverThresholdPct: 0,
      handlingFeeDest: 6,
      handlingFeeOverThresholdDest: 12,
    },
  },
  {
    id: "us-direct-uk",
    label: "US Store / Forwarder → UK",
    origin: "US",
    destination: "UK",
    originCurrency: "USD",
    destCurrency: "GBP",
    verifiedNote: "US order shipped to UK: editable postage, UK 20% VAT, £135 duty test & courier handling.",
    asOf: IMPORT_RULES_AS_OF,
    defaults: {
      proxyFeeOrigin: 0,
      domesticShippingOrigin: 0,
      intlShippingOrigin: 18,
      paymentSpreadPct: 0.7,
      vatRatePct: 20,
      dutyThresholdDest: 135,
      dutyRateOverThresholdPct: 0,
      handlingFeeDest: 8,
      handlingFeeOverThresholdDest: 12,
    },
  },
  {
    id: "us-direct-eu",
    label: "US Store / Forwarder → EU",
    origin: "US",
    destination: "EU",
    originCurrency: "USD",
    destCurrency: "EUR",
    verifiedNote: "US order shipped to EU: editable postage, EU import VAT (default 19%; adjust by member state) & €150 duty threshold.",
    asOf: IMPORT_RULES_AS_OF,
    defaults: {
      proxyFeeOrigin: 0,
      domesticShippingOrigin: 0,
      intlShippingOrigin: 18,
      paymentSpreadPct: 0.7,
      vatRatePct: 19,
      dutyThresholdDest: 150,
      dutyRateOverThresholdPct: 0,
      handlingFeeDest: 6,
      handlingFeeOverThresholdDest: 12,
    },
  },
] as const;

export interface ImportCostInput {
  originCurrency: "JPY" | "USD";
  destCurrency: "GBP" | "EUR";
  /** Sticker price of cards/boxes in origin currency. */
  goodsOrigin: number;
  /** Number of cards or items in this consolidated parcel (for per-card landed math). */
  cardCount: number;
  /** Proxy service / consolidation fee in origin currency. */
  proxyFeeOrigin: number;
  /** Domestic shipping inside origin country (e.g., store → proxy warehouse) in origin currency. */
  domesticShippingOrigin: number;
  /** International shipping (e.g., EMS / FedEx / DHL) in origin currency. */
  intlShippingOrigin: number;
  /** Payment FX / card spread percentage (e.g., 0.7 for Wise, 3.8 for card). */
  paymentSpreadPct: number;
  /** Destination import VAT percentage (e.g., 20 for UK, 19–22 for EU). */
  vatRatePct: number;
  /** Goods-value threshold in destination currency above which customs duty may apply (£135 UK / €150 EU). */
  dutyThresholdDest: number;
  /** Customs duty rate % if goods exceed dutyThresholdDest (0% for many HS 9504/4911 card lines, or ~2.5%). */
  dutyRateOverThresholdPct: number;
  /** Carrier VAT collection / customs handling fee in destination currency. */
  handlingFeeDest: number;
  /** Whether to include destination import VAT + handling (true by default — never plan around skipping VAT). */
  includeImportVat: boolean;
}

export interface ImportCostBreakdown {
  originCurrency: "JPY" | "USD";
  destCurrency: "GBP" | "EUR";
  /** Origin units per 1 destination unit (e.g. 210 JPY per 1 GBP). */
  originPerDestRate: number;
  goodsDest: number;
  proxyAndDomesticDest: number;
  intlShippingDest: number;
  subtotalBeforeFxAndTaxDest: number;
  paymentSpreadDest: number;
  exceedsDutyThreshold: boolean;
  customsDutyDest: number;
  /** Taxable base for import VAT (goods + international shipping + duty). */
  vatBaseDest: number;
  importVatDest: number;
  handlingFeeDest: number;
  totalLandedDest: number;
  perCardLandedDest: number;
  perCardStickerDest: number;
  /** Total extra landed overhead above raw sticker price in destination currency. */
  totalOverheadDest: number;
  /** Percentage markup above raw sticker price. */
  effectiveMarkupPct: number;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function clampNonNeg(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/**
 * Derive how many `originCurrency` units equal 1 `destCurrency` unit from
 * Cambridge TCG's GBP-based ECB RateTable.
 */
export function crossOriginPerDest(
  fx: RateTable,
  originCurrency: Currency,
  destCurrency: Currency,
): number {
  const originPerGbp = fx.rates[originCurrency];
  const destPerGbp = fx.rates[destCurrency];
  if (!Number.isFinite(originPerGbp) || originPerGbp <= 0 || !Number.isFinite(destPerGbp) || destPerGbp <= 0) {
    throw new RangeError("FX table must carry positive rates for origin and destination currencies.");
  }
  return originPerGbp / destPerGbp;
}

export function calculateImportCost(
  input: ImportCostInput,
  fx: RateTable,
): ImportCostBreakdown {
  const originPerDestRate = crossOriginPerDest(fx, input.originCurrency, input.destCurrency);
  const toDest = (originAmt: number) => clampNonNeg(originAmt) / originPerDestRate;

  const goodsDest = toDest(input.goodsOrigin);
  const proxyAndDomesticDest = toDest(input.proxyFeeOrigin) + toDest(input.domesticShippingOrigin);
  const intlShippingDest = toDest(input.intlShippingOrigin);
  const subtotalBeforeFxAndTaxDest = goodsDest + proxyAndDomesticDest + intlShippingDest;

  const spreadPct = Math.min(25, clampNonNeg(input.paymentSpreadPct));
  const paymentSpreadDest = subtotalBeforeFxAndTaxDest * (spreadPct / 100);

  const threshold = clampNonNeg(input.dutyThresholdDest);
  // UK/EU duty test is on the intrinsic goods value (excluding separately-shown shipping).
  const exceedsDutyThreshold = goodsDest > threshold;
  const dutyPct = Math.min(50, clampNonNeg(input.dutyRateOverThresholdPct));
  const customsDutyDest =
    input.includeImportVat && exceedsDutyThreshold ? goodsDest * (dutyPct / 100) : 0;

  // UK & EU import VAT applies to goods + international shipping + customs duty.
  const vatBaseDest = goodsDest + intlShippingDest + customsDutyDest;
  const vatPct = Math.min(40, clampNonNeg(input.vatRatePct));
  const importVatDest = input.includeImportVat ? vatBaseDest * (vatPct / 100) : 0;
  const handlingFeeDest = input.includeImportVat ? clampNonNeg(input.handlingFeeDest) : 0;

  const totalLandedDest =
    subtotalBeforeFxAndTaxDest +
    paymentSpreadDest +
    customsDutyDest +
    importVatDest +
    handlingFeeDest;

  const cardCount = Math.max(1, Math.round(clampNonNeg(input.cardCount) || 1));
  const totalOverheadDest = totalLandedDest - goodsDest;
  const effectiveMarkupPct = goodsDest > 0 ? (totalOverheadDest / goodsDest) * 100 : 0;

  return {
    originCurrency: input.originCurrency,
    destCurrency: input.destCurrency,
    originPerDestRate,
    goodsDest: round2(goodsDest),
    proxyAndDomesticDest: round2(proxyAndDomesticDest),
    intlShippingDest: round2(intlShippingDest),
    subtotalBeforeFxAndTaxDest: round2(subtotalBeforeFxAndTaxDest),
    paymentSpreadDest: round2(paymentSpreadDest),
    exceedsDutyThreshold,
    customsDutyDest: round2(customsDutyDest),
    vatBaseDest: round2(vatBaseDest),
    importVatDest: round2(importVatDest),
    handlingFeeDest: round2(handlingFeeDest),
    totalLandedDest: round2(totalLandedDest),
    perCardLandedDest: round2(totalLandedDest / cardCount),
    perCardStickerDest: round2(goodsDest / cardCount),
    totalOverheadDest: round2(totalOverheadDest),
    effectiveMarkupPct: round2(effectiveMarkupPct),
  };
}
