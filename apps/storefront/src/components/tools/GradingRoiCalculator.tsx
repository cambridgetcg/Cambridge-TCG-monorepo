"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CURRENCY_META, type Currency, type RateTable } from "@/lib/fx/rates";
import {
  GRADER_PRESETS,
  GRADING_PRESETS_AS_OF,
  calculateGradingRoi,
  convertCurrencyAmount,
  type GraderPreset,
} from "@/lib/calculators/grading-roi";
import type { UiLang } from "@/lib/lang-mode";
import type { ResultCardSpec } from "@/lib/calculators/result-card-svg";
import { ResultCardExportBar } from "./ResultCardExportBar";

interface GradingRoiCalculatorProps {
  fxRates: RateTable;
  uiLang?: UiLang;
}

const CURRENCIES: readonly Currency[] = ["GBP", "USD", "EUR"];

function fmtMoney(amount: number, currency: Currency): string {
  const meta = CURRENCY_META[currency];
  const sign = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);
  return `${sign}${meta.symbol}${abs.toLocaleString(meta.locale, {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  })}`;
}

export function GradingRoiCalculator({ fxRates, uiLang = "en" }: GradingRoiCalculatorProps) {
  const [currency, setCurrency] = useState<Currency>("GBP");
  const [presetId, setPresetId] = useState<string>(GRADER_PRESETS[0].id);

  const activePreset = useMemo<GraderPreset>(
    () => GRADER_PRESETS.find((p) => p.id === presetId) ?? GRADER_PRESETS[0],
    [presetId],
  );

  const [rawValue, setRawValue] = useState<number>(80);
  const [gradingFee, setGradingFee] = useState<number>(
    convertCurrencyAmount(activePreset.feeAmount, activePreset.feeCurrency, "GBP", fxRates),
  );
  const [shippingAndInsurance, setShippingAndInsurance] = useState<number>(
    activePreset.defaultShippingGbp,
  );
  const [sellingFeePct, setSellingFeePct] = useState<number>(5);
  const [valueGrade10, setValueGrade10] = useState<number>(210);
  const [valueGrade9, setValueGrade9] = useState<number>(95);
  const [valueGrade8OrLess, setValueGrade8OrLess] = useState<number>(60);
  const [prob10Pct, setProb10Pct] = useState<number>(43);
  const [prob9Pct, setProb9Pct] = useState<number>(42);
  const [prob8OrLessPct, setProb8OrLessPct] = useState<number>(15);

  const applyPreset = (preset: GraderPreset, nextCurrency: Currency = currency) => {
    setPresetId(preset.id);
    setGradingFee(convertCurrencyAmount(preset.feeAmount, preset.feeCurrency, nextCurrency, fxRates));
    setShippingAndInsurance(
      convertCurrencyAmount(preset.defaultShippingGbp, "GBP", nextCurrency, fxRates),
    );
  };

  const handleCurrencyChange = (nextCurrency: Currency) => {
    setCurrency(nextCurrency);
    applyPreset(activePreset, nextCurrency);
  };

  const result = useMemo(
    () =>
      calculateGradingRoi({
        rawValue,
        gradingFee,
        shippingAndInsurance,
        sellingFeePct,
        valueGrade10,
        valueGrade9,
        valueGrade8OrLess,
        prob10Pct,
        prob9Pct,
        prob8OrLessPct,
      }),
    [
      rawValue,
      gradingFee,
      shippingAndInsurance,
      sellingFeePct,
      valueGrade10,
      valueGrade9,
      valueGrade8OrLess,
      prob10Pct,
      prob9Pct,
      prob8OrLessPct,
    ],
  );

  const breakevenLabel =
    result.breakevenGemRateVsRawPct === null
      ? "Unreachable"
      : result.breakevenGemRateVsRawPct === 0
        ? "0% (9 beats raw)"
        : `${result.breakevenGemRateVsRawPct.toFixed(1)}%`;

  const resultCardSpec: ResultCardSpec = useMemo(
    () => ({
      filenameStem: `cambridgetcg-grading-roi-${activePreset.id}`,
      kicker: `Grading Breakeven & EV · ${activePreset.label}`,
      title: `Raw ${fmtMoney(rawValue, currency)} → Grade-10 Target ${fmtMoney(valueGrade10, currency)}`,
      subtitle: `All-in cost ${fmtMoney(result.allInCost, currency)} (fee ${fmtMoney(gradingFee, currency)} + ship ${fmtMoney(shippingAndInsurance, currency)}) · ${sellingFeePct}% selling fee`,
      accentHex: "#bda6ff",
      kpis: [
        {
          label: "Expected edge vs raw",
          value: `${result.expectedEdgeVsSellingRaw >= 0 ? "+" : ""}${fmtMoney(result.expectedEdgeVsSellingRaw, currency)}`,
          sublabel: `EV profit ${result.expectedNetProfit >= 0 ? "+" : ""}${fmtMoney(result.expectedNetProfit, currency)}`,
          accent: true,
        },
        {
          label: "Breakeven 10 rate",
          value: breakevenLabel,
          sublabel: "Min % 10s to beat selling raw",
        },
        {
          label: "All-in cost",
          value: fmtMoney(result.allInCost, currency),
          sublabel: `Overhead ${fmtMoney(result.gradingOverhead, currency)}`,
        },
        {
          label: "Grade-10 / fee ratio",
          value:
            result.topGradeToFeeMultiple !== null
              ? `${result.topGradeToFeeMultiple.toFixed(1)}×`
              : "—",
          sublabel: "Rule of thumb ≥3.0×",
        },
      ],
      rows: result.outcomes.map((row) => ({
        label: `${row.gradeLabel} (${row.normalizedProbPct.toFixed(0)}% weight · gross ${fmtMoney(row.grossValue, currency)})`,
        value: `Net ${row.netProfit >= 0 ? "+" : ""}${fmtMoney(row.netProfit, currency)}`,
        barPct: row.normalizedProbPct,
      })),
      basisLine: `Presets checked ${GRADING_PRESETS_AS_OF} · FX ${fxRates.source} (${fxRates.as_of}) · Math estimate, not a grade promise`,
      routePath: "/tools/grading-roi",
    }),
    [
      activePreset.id,
      activePreset.label,
      breakevenLabel,
      currency,
      fxRates.as_of,
      fxRates.source,
      gradingFee,
      rawValue,
      result,
      sellingFeePct,
      shippingAndInsurance,
      valueGrade10,
    ],
  );

  const copySummaryText = [
    `Card Grading Breakeven & EV (${activePreset.label}) — Cambridge TCG`,
    `Raw: ${fmtMoney(rawValue, currency)} | Grading + ship: ${fmtMoney(result.gradingOverhead, currency)} | All-in: ${fmtMoney(result.allInCost, currency)}`,
    `Expected net profit: ${result.expectedNetProfit >= 0 ? "+" : ""}${fmtMoney(result.expectedNetProfit, currency)} | Edge vs selling raw today: ${result.expectedEdgeVsSellingRaw >= 0 ? "+" : ""}${fmtMoney(result.expectedEdgeVsSellingRaw, currency)}`,
    `Breakeven Gem-10 rate vs selling raw: ${breakevenLabel}`,
    ...result.outcomes.map(
      (o) => `- ${o.gradeLabel} (${o.normalizedProbPct.toFixed(0)}%): Gross ${fmtMoney(o.grossValue, currency)} -> Net ${o.netProfit >= 0 ? "+" : ""}${fmtMoney(o.netProfit, currency)}`,
    ),
    `Calculator: https://cambridgetcg.com/tools/grading-roi`,
  ].join("\n");

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border-strong bg-surface p-5 sm:p-6 space-y-6">
        {/* Preset bar + currency selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Grading tier preset">
            {GRADER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                aria-pressed={presetId === preset.id}
                className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                  presetId === preset.id
                    ? "border-accent bg-accent-wash text-accent font-semibold"
                    : "border-border-subtle bg-surface-subtle text-ink-muted hover:text-ink"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5" role="group" aria-label="Currency">
            {CURRENCIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => handleCurrencyChange(c)}
                aria-pressed={currency === c}
                className={`rounded-md border px-2.5 py-1 font-mono text-xs transition-colors ${
                  currency === c
                    ? "border-accent bg-accent-wash text-accent font-semibold"
                    : "border-border-subtle bg-surface-subtle text-ink-muted hover:text-ink"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Inputs: Cost & Fees */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="grade-raw-value"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Raw card value ({currency})
            </label>
            <input
              id="grade-raw-value"
              type="number"
              min={0}
              step="1"
              value={rawValue}
              onChange={(e) => setRawValue(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="grade-fee"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Grading fee ({currency})
            </label>
            <input
              id="grade-fee"
              type="number"
              min={0}
              step="1"
              value={gradingFee}
              onChange={(e) => setGradingFee(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="grade-shipping"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Postage &amp; insurance ({currency})
            </label>
            <input
              id="grade-shipping"
              type="number"
              min={0}
              step="1"
              value={shippingAndInsurance}
              onChange={(e) => setShippingAndInsurance(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="grade-sell-fee"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Selling fee when resold (%)
            </label>
            <input
              id="grade-sell-fee"
              type="number"
              min={0}
              max={50}
              step="0.5"
              value={sellingFeePct}
              onChange={(e) => setSellingFeePct(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
            />
            <div className="mt-1.5 flex flex-wrap gap-1">
              {[
                { label: "0% Show", pct: 0 },
                { label: "5% CM", pct: 5 },
                { label: "12.8% eBay", pct: 12.8 },
              ].map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setSellingFeePct(s.pct)}
                  className="rounded border border-border-subtle bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-ink-muted hover:text-ink"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Inputs: Post-grade prices & probabilities */}
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-lg border border-border-subtle bg-page p-4 space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">
              Expected post-grade sale values ({currency})
            </p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="val-g10" className="block text-xs text-ink-muted mb-1">
                  Grade 10
                </label>
                <input
                  id="val-g10"
                  type="number"
                  min={0}
                  step="5"
                  value={valueGrade10}
                  onChange={(e) => setValueGrade10(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded border border-border-subtle bg-surface px-2.5 py-1.5 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="val-g9" className="block text-xs text-ink-muted mb-1">
                  Grade 9
                </label>
                <input
                  id="val-g9"
                  type="number"
                  min={0}
                  step="5"
                  value={valueGrade9}
                  onChange={(e) => setValueGrade9(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded border border-border-subtle bg-surface px-2.5 py-1.5 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="val-g8" className="block text-xs text-ink-muted mb-1">
                  Grade ≤8
                </label>
                <input
                  id="val-g8"
                  type="number"
                  min={0}
                  step="5"
                  value={valueGrade8OrLess}
                  onChange={(e) => setValueGrade8OrLess(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded border border-border-subtle bg-surface px-2.5 py-1.5 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-border-subtle bg-page p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">
                Your honest grade odds (auto-normalized)
              </p>
              <div className="flex flex-wrap gap-1">
                {[
                  { label: "PSA 2025 avg (43/42/15)", p: [43, 42, 15] },
                  { label: "Sharp modern (60/32/8)", p: [60, 32, 8] },
                  { label: "Strict / vintage (20/50/30)", p: [20, 50, 30] },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      setProb10Pct(opt.p[0]);
                      setProb9Pct(opt.p[1]);
                      setProb8OrLessPct(opt.p[2]);
                    }}
                    className="rounded border border-border-subtle bg-surface-subtle px-2 py-0.5 font-mono text-[10px] text-ink-muted hover:text-ink"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="prob-g10" className="block text-xs text-ink-muted mb-1">
                  % Grade 10
                </label>
                <input
                  id="prob-g10"
                  type="number"
                  min={0}
                  max={100}
                  value={prob10Pct}
                  onChange={(e) => setProb10Pct(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded border border-border-subtle bg-surface px-2.5 py-1.5 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prob-g9" className="block text-xs text-ink-muted mb-1">
                  % Grade 9
                </label>
                <input
                  id="prob-g9"
                  type="number"
                  min={0}
                  max={100}
                  value={prob9Pct}
                  onChange={(e) => setProb9Pct(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded border border-border-subtle bg-surface px-2.5 py-1.5 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prob-g8" className="block text-xs text-ink-muted mb-1">
                  % Grade ≤8
                </label>
                <input
                  id="prob-g8"
                  type="number"
                  min={0}
                  max={100}
                  value={prob8OrLessPct}
                  onChange={(e) => setProb8OrLessPct(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded border border-border-subtle bg-surface px-2.5 py-1.5 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Hero KPIs */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-accent/50 bg-accent-wash/40 p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-accent">
              Expected edge vs selling raw
            </p>
            <p
              className={`mt-1 font-mono text-2xl sm:text-3xl font-bold tabular-nums ${
                result.expectedEdgeVsSellingRaw >= 0 ? "text-ok" : "text-danger"
              }`}
            >
              {result.expectedEdgeVsSellingRaw >= 0 ? "+" : ""}
              {fmtMoney(result.expectedEdgeVsSellingRaw, currency)}
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
              Raw net today: {fmtMoney(result.netIfSoldRawToday, currency)}
            </p>
          </div>

          <div className="rounded-lg border border-border-subtle bg-page p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
              Breakeven Gem-10 rate
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
              {breakevenLabel}
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted">
              Minimum 10 rate to beat selling raw
            </p>
          </div>

          <div className="rounded-lg border border-border-subtle bg-page p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
              Expected net profit (EV)
            </p>
            <p
              className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                result.expectedNetProfit >= 0 ? "text-ink" : "text-danger"
              }`}
            >
              {result.expectedNetProfit >= 0 ? "+" : ""}
              {fmtMoney(result.expectedNetProfit, currency)}
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
              All-in {fmtMoney(result.allInCost, currency)}
              {result.expectedRoiPct !== null
                ? ` · ${result.expectedRoiPct >= 0 ? "+" : ""}${result.expectedRoiPct.toFixed(1)}% ROI`
                : ""}
            </p>
          </div>

          <div className="rounded-lg border border-border-subtle bg-page p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
              Grade-10 / overhead multiple
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
              {result.topGradeToFeeMultiple !== null
                ? `${result.topGradeToFeeMultiple.toFixed(1)}×`
                : "—"}
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted">
              Buying guide rule of thumb: ≥3.0×
            </p>
          </div>
        </div>

        {/* Outcome Breakdown Table */}
        <div className="overflow-x-auto rounded-lg border border-border-subtle bg-page">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border-subtle bg-surface-subtle font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                <th className="px-4 py-2.5">Outcome</th>
                <th className="px-3 py-2.5 text-right">Weight</th>
                <th className="px-3 py-2.5 text-right">Gross Value</th>
                <th className="px-3 py-2.5 text-right">Net Proceeds</th>
                <th className="px-4 py-2.5 text-right">Net Profit vs All-In</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {result.outcomes.map((row) => (
                <tr key={row.gradeLabel}>
                  <td className="px-4 py-2.5 font-medium text-ink">{row.gradeLabel}</td>
                  <td className="px-3 py-2.5 text-right font-mono text-ink-muted tabular-nums">
                    {row.normalizedProbPct.toFixed(1)}%
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-ink tabular-nums">
                    {fmtMoney(row.grossValue, currency)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-ink-muted tabular-nums">
                    {fmtMoney(row.netProceeds, currency)}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right font-mono font-semibold tabular-nums ${
                      row.netProfit >= 0 ? "text-ok" : "text-danger"
                    }`}
                  >
                    {row.netProfit >= 0 ? "+" : ""}
                    {fmtMoney(row.netProfit, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-surface-subtle px-4 py-3 text-xs text-ink-muted">
          <p className="max-w-2xl leading-relaxed">
            <strong className="text-ink">Preset basis ({GRADING_PRESETS_AS_OF}):</strong>{" "}
            {activePreset.verifiedBasis} {activePreset.crossBorderNote}
          </p>
          <Link
            href="/guides/condition/checklist"
            className="shrink-0 font-mono text-xs text-accent underline underline-offset-4 hover:text-accent-strong"
          >
            Check border centering first →
          </Link>
        </div>
      </div>

      <ResultCardExportBar spec={resultCardSpec} copySummaryText={copySummaryText} uiLang={uiLang} />
    </div>
  );
}
