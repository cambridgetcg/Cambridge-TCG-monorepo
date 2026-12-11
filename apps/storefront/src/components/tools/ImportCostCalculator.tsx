"use client";

import { useMemo, useState } from "react";
import { CURRENCY_META, type RateTable } from "@/lib/fx/rates";
import {
  IMPORT_PRESETS,
  IMPORT_RULES_AS_OF,
  calculateImportCost,
  type ImportRoutePreset,
} from "@/lib/calculators/import-cost";
import type { UiLang } from "@/lib/lang-mode";
import type { ResultCardSpec } from "@/lib/calculators/result-card-svg";
import { ResultCardExportBar } from "./ResultCardExportBar";

interface ImportCostCalculatorProps {
  fxRates: RateTable;
  uiLang?: UiLang;
}

function fmtMoney(amount: number, currency: "GBP" | "EUR" | "JPY" | "USD"): string {
  const meta = CURRENCY_META[currency];
  return `${meta.symbol}${amount.toLocaleString(meta.locale, {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  })}`;
}

export function ImportCostCalculator({ fxRates, uiLang = "en" }: ImportCostCalculatorProps) {
  const [presetId, setPresetId] = useState<string>(IMPORT_PRESETS[0].id);
  const activePreset = useMemo<ImportRoutePreset>(
    () => IMPORT_PRESETS.find((p) => p.id === presetId) ?? IMPORT_PRESETS[0],
    [presetId],
  );

  const [goodsOrigin, setGoodsOrigin] = useState<number>(15000);
  const [cardCount, setCardCount] = useState<number>(5);
  const [proxyFeeOrigin, setProxyFeeOrigin] = useState<number>(activePreset.defaults.proxyFeeOrigin);
  const [domesticShippingOrigin, setDomesticShippingOrigin] = useState<number>(
    activePreset.defaults.domesticShippingOrigin,
  );
  const [intlShippingOrigin, setIntlShippingOrigin] = useState<number>(
    activePreset.defaults.intlShippingOrigin,
  );
  const [paymentSpreadPct, setPaymentSpreadPct] = useState<number>(
    activePreset.defaults.paymentSpreadPct,
  );
  const [vatRatePct, setVatRatePct] = useState<number>(activePreset.defaults.vatRatePct);
  const [dutyThresholdDest, setDutyThresholdDest] = useState<number>(
    activePreset.defaults.dutyThresholdDest,
  );
  const [dutyRateOverThresholdPct, setDutyRateOverThresholdPct] = useState<number>(
    activePreset.defaults.dutyRateOverThresholdPct,
  );
  const [handlingFeeDest, setHandlingFeeDest] = useState<number>(
    activePreset.defaults.handlingFeeDest,
  );
  const [includeImportVat, setIncludeImportVat] = useState<boolean>(true);

  const applyPreset = (next: ImportRoutePreset) => {
    setPresetId(next.id);
    setGoodsOrigin(next.originCurrency === "JPY" ? 15000 : 120);
    setProxyFeeOrigin(next.defaults.proxyFeeOrigin);
    setDomesticShippingOrigin(next.defaults.domesticShippingOrigin);
    setIntlShippingOrigin(next.defaults.intlShippingOrigin);
    setPaymentSpreadPct(next.defaults.paymentSpreadPct);
    setVatRatePct(next.defaults.vatRatePct);
    setDutyThresholdDest(next.defaults.dutyThresholdDest);
    setDutyRateOverThresholdPct(next.defaults.dutyRateOverThresholdPct);
    setHandlingFeeDest(next.defaults.handlingFeeDest);
  };

  const breakdown = useMemo(
    () =>
      calculateImportCost(
        {
          originCurrency: activePreset.originCurrency,
          destCurrency: activePreset.destCurrency,
          goodsOrigin,
          cardCount,
          proxyFeeOrigin,
          domesticShippingOrigin,
          intlShippingOrigin,
          paymentSpreadPct,
          vatRatePct,
          dutyThresholdDest,
          dutyRateOverThresholdPct,
          handlingFeeDest,
          includeImportVat,
        },
        fxRates,
      ),
    [
      activePreset.destCurrency,
      activePreset.originCurrency,
      cardCount,
      domesticShippingOrigin,
      dutyRateOverThresholdPct,
      dutyThresholdDest,
      fxRates,
      goodsOrigin,
      handlingFeeDest,
      includeImportVat,
      intlShippingOrigin,
      paymentSpreadPct,
      proxyFeeOrigin,
      vatRatePct,
    ],
  );

  const dCur = breakdown.destCurrency;
  const oCur = breakdown.originCurrency;
  const totalForBars = Math.max(0.01, breakdown.totalLandedDest);

  const stackRows = useMemo(
    () => [
      { label: `Sticker goods (${fmtMoney(goodsOrigin, oCur)})`, amount: breakdown.goodsDest },
      { label: "Proxy & domestic shipping", amount: breakdown.proxyAndDomesticDest },
      { label: "International courier", amount: breakdown.intlShippingDest },
      { label: `FX / payment spread (${paymentSpreadPct}%)`, amount: breakdown.paymentSpreadDest },
      { label: `Import VAT (${includeImportVat ? `${vatRatePct}%` : "off"})`, amount: breakdown.importVatDest },
      {
        label: breakdown.exceedsDutyThreshold
          ? `Duty (${dutyRateOverThresholdPct}%) + courier handling`
          : "Courier VAT handling fee",
        amount: breakdown.customsDutyDest + breakdown.handlingFeeDest,
      },
    ],
    [
      breakdown.customsDutyDest,
      breakdown.exceedsDutyThreshold,
      breakdown.goodsDest,
      breakdown.handlingFeeDest,
      breakdown.importVatDest,
      breakdown.intlShippingDest,
      breakdown.paymentSpreadDest,
      breakdown.proxyAndDomesticDest,
      dutyRateOverThresholdPct,
      goodsOrigin,
      includeImportVat,
      oCur,
      paymentSpreadPct,
      vatRatePct,
    ],
  );

  const resultCardSpec: ResultCardSpec = useMemo(
    () => ({
      filenameStem: `cambridgetcg-import-${activePreset.id}`,
      kicker: `Cross-Border Import Ledger · ${activePreset.label}`,
      title: `${fmtMoney(goodsOrigin, oCur)} Sticker → ${fmtMoney(breakdown.totalLandedDest, dCur)} Landed`,
      subtitle: `${cardCount} card${cardCount > 1 ? "s" : ""} consolidated · +${breakdown.effectiveMarkupPct.toFixed(1)}% over sticker · 1 ${dCur} = ${breakdown.originPerDestRate.toFixed(oCur === "JPY" ? 1 : 3)} ${oCur}`,
      accentHex: "#34d399",
      kpis: [
        {
          label: "Total landed cost",
          value: fmtMoney(breakdown.totalLandedDest, dCur),
          sublabel: `+${fmtMoney(breakdown.totalOverheadDest, dCur)} overhead`,
          accent: true,
        },
        {
          label: "Effective markup",
          value: `+${breakdown.effectiveMarkupPct.toFixed(1)}%`,
          sublabel: `Over ${fmtMoney(breakdown.goodsDest, dCur)} sticker`,
        },
        {
          label: "Per-card landed",
          value: fmtMoney(breakdown.perCardLandedDest, dCur),
          sublabel: `Sticker avg ${fmtMoney(breakdown.perCardStickerDest, dCur)} (${cardCount}×)`,
        },
        {
          label: "Duty threshold test",
          value: breakdown.exceedsDutyThreshold ? `Over ${fmtMoney(dutyThresholdDest, dCur)}` : `Under ${fmtMoney(dutyThresholdDest, dCur)}`,
          sublabel: breakdown.exceedsDutyThreshold ? `Duty @ ${dutyRateOverThresholdPct}%` : "0% customs duty",
        },
      ],
      rows: stackRows.map((r) => ({
        label: r.label,
        value: fmtMoney(r.amount, dCur),
        barPct: (r.amount / totalForBars) * 100,
      })),
      basisLine: `FX: ${fxRates.source} (${fxRates.as_of}${fxRates.is_fallback ? " fallback" : ""}) · Rules checked ${IMPORT_RULES_AS_OF} · Estimate only`,
      routePath: "/tools/import-calculator",
    }),
    [
      activePreset.id,
      activePreset.label,
      breakdown,
      cardCount,
      dCur,
      dutyRateOverThresholdPct,
      dutyThresholdDest,
      fxRates.as_of,
      fxRates.is_fallback,
      fxRates.source,
      goodsOrigin,
      oCur,
      stackRows,
      totalForBars,
    ],
  );

  const copySummaryText = [
    `${activePreset.label} — Landed Card Import Estimate (Cambridge TCG)`,
    `Sticker: ${fmtMoney(goodsOrigin, oCur)} (${fmtMoney(breakdown.goodsDest, dCur)}) across ${cardCount} card${cardCount > 1 ? "s" : ""}`,
    `Total landed: ${fmtMoney(breakdown.totalLandedDest, dCur)} (+${breakdown.effectiveMarkupPct.toFixed(1)}% markup | ${fmtMoney(breakdown.perCardLandedDest, dCur)}/card)`,
    `FX rate: 1 ${dCur} = ${breakdown.originPerDestRate.toFixed(oCur === "JPY" ? 1 : 3)} ${oCur} (${fxRates.source}, ${fxRates.as_of})`,
    `Import VAT: ${fmtMoney(breakdown.importVatDest, dCur)} | Duty: ${fmtMoney(breakdown.customsDutyDest, dCur)} | Handling: ${fmtMoney(breakdown.handlingFeeDest, dCur)}`,
    `Calculator: https://cambridgetcg.com/tools/import-calculator`,
  ].join("\n");

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border-strong bg-surface p-5 sm:p-6 space-y-6">
        {/* Route selector pills + live ECB badge */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Import corridor preset">
            {IMPORT_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                aria-pressed={presetId === p.id}
                className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                  presetId === p.id
                    ? "border-accent bg-accent-wash text-accent font-semibold"
                    : "border-border-subtle bg-surface-subtle text-ink-muted hover:text-ink"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] tabular-nums ${
              fxRates.is_fallback
                ? "border-warning/40 bg-warning/10 text-warning"
                : "border-ok/40 bg-ok/10 text-ok"
            }`}
          >
            <span aria-hidden="true">●</span>
            1 {dCur} = {breakdown.originPerDestRate.toFixed(oCur === "JPY" ? 1 : 3)} {oCur} ·{" "}
            {fxRates.is_fallback ? `Fallback (${fxRates.as_of})` : `ECB ${fxRates.as_of}`}
          </span>
        </div>

        {/* Inputs grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="import-goods"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Cards sticker price ({oCur})
            </label>
            <input
              id="import-goods"
              type="number"
              min={0}
              step={oCur === "JPY" ? 500 : 5}
              value={goodsOrigin}
              onChange={(e) => setGoodsOrigin(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="import-cards-count"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Cards in parcel
            </label>
            <input
              id="import-cards-count"
              type="number"
              min={1}
              max={1000}
              value={cardCount}
              onChange={(e) => setCardCount(Math.max(1, Number(e.target.value) || 1))}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-ink-faint">
              Consolidating singles cuts per-card overhead
            </p>
          </div>

          <div>
            <label
              htmlFor="import-proxy-fee"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Proxy / service fee ({oCur})
            </label>
            <input
              id="import-proxy-fee"
              type="number"
              min={0}
              step={oCur === "JPY" ? 100 : 1}
              value={proxyFeeOrigin}
              onChange={(e) => setProxyFeeOrigin(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="import-intl-ship"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Intl courier ({oCur})
            </label>
            <input
              id="import-intl-ship"
              type="number"
              min={0}
              step={oCur === "JPY" ? 100 : 1}
              value={intlShippingOrigin}
              onChange={(e) => setIntlShippingOrigin(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="import-domestic-ship"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Domestic shipping ({oCur})
            </label>
            <input
              id="import-domestic-ship"
              type="number"
              min={0}
              step={oCur === "JPY" ? 100 : 1}
              value={domesticShippingOrigin}
              onChange={(e) => setDomesticShippingOrigin(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="import-fx-spread"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Payment / FX spread (%)
            </label>
            <input
              id="import-fx-spread"
              type="number"
              min={0}
              max={25}
              step="0.1"
              value={paymentSpreadPct}
              onChange={(e) => setPaymentSpreadPct(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
            />
            <div className="mt-1.5 flex gap-1.5">
              {[
                { label: "Wise 0.7%", pct: 0.7 },
                { label: "Card 3.8%", pct: 3.8 },
              ].map((rail) => (
                <button
                  key={rail.label}
                  type="button"
                  onClick={() => setPaymentSpreadPct(rail.pct)}
                  className="rounded border border-border-subtle bg-surface-subtle px-2 py-0.5 font-mono text-[10px] text-ink-muted hover:text-ink"
                >
                  {rail.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="import-vat-rate"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Import VAT (%)
            </label>
            <input
              id="import-vat-rate"
              type="number"
              min={0}
              max={40}
              step="0.5"
              value={vatRatePct}
              onChange={(e) => setVatRatePct(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
            />
            <label className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-ink-muted cursor-pointer">
              <input
                type="checkbox"
                checked={includeImportVat}
                onChange={(e) => setIncludeImportVat(e.target.checked)}
                className="accent-accent"
              />
              Include import VAT &amp; handling
            </label>
          </div>

          <div>
            <label
              htmlFor="import-handling"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Courier handling ({dCur}) &amp; duty %
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                id="import-handling"
                type="number"
                min={0}
                step="1"
                value={handlingFeeDest}
                aria-label={`Courier handling fee in ${dCur}`}
                onChange={(e) => setHandlingFeeDest(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-border-subtle bg-page px-2.5 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
              />
              <input
                id="import-duty-pct"
                type="number"
                min={0}
                max={50}
                step="0.5"
                value={dutyRateOverThresholdPct}
                aria-label="Customs duty percentage above threshold"
                onChange={(e) => setDutyRateOverThresholdPct(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-border-subtle bg-page px-2.5 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
              />
            </div>
            <p className="mt-1 text-[11px] text-ink-faint">
              Duty applies above {fmtMoney(dutyThresholdDest, dCur)} goods value
            </p>
          </div>
        </div>

        {/* Hero KPIs */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-accent/50 bg-accent-wash/40 p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-accent">
              Total landed cost
            </p>
            <p className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-ink tabular-nums">
              {fmtMoney(breakdown.totalLandedDest, dCur)}
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
              +{fmtMoney(breakdown.totalOverheadDest, dCur)} above sticker
            </p>
          </div>

          <div className="rounded-lg border border-border-subtle bg-page p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
              Effective markup
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
              +{breakdown.effectiveMarkupPct.toFixed(1)}%
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
              Sticker {fmtMoney(breakdown.goodsDest, dCur)}
            </p>
          </div>

          <div className="rounded-lg border border-border-subtle bg-page p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
              Per-card landed ({cardCount}×)
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
              {fmtMoney(breakdown.perCardLandedDest, dCur)}
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
              vs {fmtMoney(breakdown.perCardStickerDest, dCur)} sticker avg
            </p>
          </div>

          <div className="rounded-lg border border-border-subtle bg-page p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
              Duty threshold ({fmtMoney(dutyThresholdDest, dCur)})
            </p>
            <p
              className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                breakdown.exceedsDutyThreshold ? "text-warning" : "text-ok"
              }`}
            >
              {breakdown.exceedsDutyThreshold ? "Above threshold" : "Under threshold"}
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
              VAT {fmtMoney(breakdown.importVatDest, dCur)} · Duty {fmtMoney(breakdown.customsDutyDest, dCur)}
            </p>
          </div>
        </div>

        {/* Itemized ledger */}
        <div className="rounded-lg border border-border-subtle bg-page p-4 space-y-2.5">
          <h3 className="font-mono text-xs uppercase tracking-wider text-ink-faint">
            Itemized landed breakdown ({dCur})
          </h3>
          {stackRows.map((row) => {
            const pct = (row.amount / totalForBars) * 100;
            return (
              <div
                key={row.label}
                className="grid grid-cols-[minmax(150px,1.2fr)_1fr_92px] items-center gap-3 text-xs"
              >
                <span className="text-ink-muted truncate">{row.label}</span>
                <div className="h-2 overflow-hidden rounded-full bg-surface-subtle">
                  <div
                    className="h-full rounded-full bg-accent/85"
                    style={{ width: `${Math.max(row.amount > 0 ? 1.5 : 0, Math.min(100, pct))}%` }}
                  />
                </div>
                <span className="text-right font-mono font-semibold text-ink tabular-nums">
                  {fmtMoney(row.amount, dCur)}
                </span>
              </div>
            );
          })}
        </div>

        <div className="rounded-lg border border-border-subtle bg-surface-subtle px-4 py-3 text-xs text-ink-muted leading-relaxed">
          <strong className="text-ink">Verified basis ({activePreset.asOf}):</strong>{" "}
          {activePreset.verifiedNote} Note: the UK £135 customs duty-free threshold is scheduled to
          be abolished from 1 October 2028; always confirm live proxy, courier, and HMRC/EU VAT
          charges before paying.
        </div>
      </div>

      <ResultCardExportBar spec={resultCardSpec} copySummaryText={copySummaryText} uiLang={uiLang} />
    </div>
  );
}
