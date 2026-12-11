"use client";

import { useMemo, useState } from "react";
import { CURRENCY_META, type Currency, type RateTable } from "@/lib/fx/rates";
import {
  DEFAULT_CONDITION_MULTIPLIERS,
  HOUSE_TRADEIN_BENCHMARKS,
  SELLER_FEES_AS_OF,
  calculateBuylistDesk,
  compareSellerChannels,
  type BuylistLineItem,
  type CardConditionCode,
} from "@/lib/calculators/seller-margin";
import type { UiLang } from "@/lib/lang-mode";
import type { ResultCardSpec } from "@/lib/calculators/result-card-svg";
import { ResultCardExportBar } from "./ResultCardExportBar";

interface SellerMarginWorkspaceProps {
  fxRates: RateTable;
  uiLang?: UiLang;
}

const DISPLAY_CURRENCIES: readonly Currency[] = ["GBP", "EUR", "USD", "JPY"];
const CONDITION_CODES: readonly CardConditionCode[] = ["NM", "LP", "MP", "HP", "DMG"];

function fmtCurrency(amount: number, currency: Currency): string {
  const meta = CURRENCY_META[currency];
  const sign = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);
  return `${sign}${meta.symbol}${abs.toLocaleString(meta.locale, {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  })}`;
}

export function SellerMarginWorkspace({ fxRates, uiLang = "en" }: SellerMarginWorkspaceProps) {
  const [tab, setTab] = useState<"channels" | "buylist">("channels");
  const [currency, setCurrency] = useState<Currency>("GBP");

  // ── Channel Comparator State ──
  const [salePrice, setSalePrice] = useState<number>(120);
  const [costBasis, setCostBasis] = useState<number>(75);
  const [shippingCharged, setShippingCharged] = useState<number>(3.5);
  const [actualShippingAndSupplies, setActualShippingAndSupplies] = useState<number>(4.2);
  const [promotedAdPct, setPromotedAdPct] = useState<number>(0);

  // ── Card-Show Buylist Desk State ──
  const [cashPct, setCashPct] = useState<number>(60);
  const [tradePct, setTradePct] = useState<number>(HOUSE_TRADEIN_BENCHMARKS.creditPct);
  const [condMults, setCondMults] = useState<Record<CardConditionCode, number>>({
    ...DEFAULT_CONDITION_MULTIPLIERS,
  });
  const [items, setItems] = useState<BuylistLineItem[]>([
    { id: "row-1", name: "Card #1 (e.g. Leader Parallel)", marketComp: 85, quantity: 1, condition: "NM" },
    { id: "row-2", name: "Card #2 (e.g. Alt-Art SR)", marketComp: 28, quantity: 2, condition: "LP" },
  ]);
  const [nextRowCounter, setNextRowCounter] = useState<number>(3);

  const channelRows = useMemo(
    () =>
      compareSellerChannels(
        {
          currency,
          salePrice,
          costBasis,
          shippingCharged,
          actualShippingAndSupplies,
          promotedAdPct,
        },
        fxRates,
      ),
    [currency, salePrice, costBasis, shippingCharged, actualShippingAndSupplies, promotedAdPct, fxRates],
  );

  const rankedChannels = useMemo(
    () => [...channelRows].sort((a, b) => b.netProfit - a.netProfit),
    [channelRows],
  );
  const bestChannel = rankedChannels[0];
  const onlineBest = rankedChannels.find(
    (c) => c.channelId !== "card-show-cash" && c.channelId !== "card-show-card",
  );
  const highestFeeChannel = [...channelRows].sort((a, b) => b.totalFees - a.totalFees)[0];

  const desk = useMemo(
    () => calculateBuylistDesk(items, cashPct, tradePct, condMults),
    [items, cashPct, tradePct, condMults],
  );

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `row-${nextRowCounter}`,
        name: `Card #${nextRowCounter}`,
        marketComp: 20,
        quantity: 1,
        condition: "NM",
      },
    ]);
    setNextRowCounter((n) => n + 1);
  };

  const updateItem = (id: string, patch: Partial<BuylistLineItem>) => {
    setItems((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  const removeItem = (id: string) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((row) => row.id !== id) : prev));
  };

  const channelCardSpec: ResultCardSpec = useMemo(
    () => ({
      filenameStem: `cambridgetcg-seller-margin-${currency.toLowerCase()}`,
      kicker: `Multi-Channel Seller Margin · ${currency}`,
      title: `${fmtCurrency(salePrice, currency)} Sale vs ${fmtCurrency(costBasis, currency)} Cost`,
      subtitle: `Net profit & fee reality across 7 TCG selling channels (postage/supplies ${fmtCurrency(actualShippingAndSupplies, currency)})`,
      accentHex: "#f5b942",
      kpis: [
        {
          label: "Best overall net",
          value: fmtCurrency(bestChannel.netProfit, currency),
          sublabel: bestChannel.channelName,
          accent: true,
        },
        {
          label: "Best online net",
          value: fmtCurrency(onlineBest?.netProfit ?? bestChannel.netProfit, currency),
          sublabel: onlineBest?.channelName ?? "—",
        },
        {
          label: "Fee spread saved",
          value: fmtCurrency(highestFeeChannel.totalFees - bestChannel.totalFees, currency),
          sublabel: `vs ${highestFeeChannel.channelName}`,
        },
        {
          label: "Best online ROI",
          value:
            onlineBest && onlineBest.roiPct !== null
              ? `${onlineBest.roiPct >= 0 ? "+" : ""}${onlineBest.roiPct.toFixed(1)}%`
              : "—",
          sublabel: `Margin ${(onlineBest?.netMarginPct ?? 0).toFixed(1)}%`,
        },
      ],
      rows: rankedChannels.slice(0, 6).map((row) => ({
        label: `${row.channelName} (${row.effectiveFeePct.toFixed(1)}% fee)`,
        value: `Net ${fmtCurrency(row.netProfit, currency)}`,
        barPct:
          bestChannel.netPayout > 0
            ? Math.max(0, (row.netPayout / bestChannel.netPayout) * 100)
            : 0,
      })),
      basisLine: `Cardmarket fees verified ${SELLER_FEES_AS_OF}; other channels editable estimates · FX ${fxRates.source} (${fxRates.as_of})`,
      routePath: "/tools/seller-margin",
    }),
    [
      actualShippingAndSupplies,
      bestChannel,
      costBasis,
      currency,
      fxRates.as_of,
      fxRates.source,
      highestFeeChannel,
      onlineBest,
      rankedChannels,
      salePrice,
    ],
  );

  const buylistCardSpec: ResultCardSpec = useMemo(
    () => ({
      filenameStem: `cambridgetcg-buylist-quote-${currency.toLowerCase()}`,
      kicker: `Card-Show Buylist Desk · ${cashPct}% Cash / ${tradePct}% Trade`,
      title: `${desk.totalCards} Card${desk.totalCards === 1 ? "" : "s"} · ${fmtCurrency(desk.totalAdjustedComp, currency)} Adjusted Comp`,
      subtitle: `Cash offer ${fmtCurrency(desk.totalCashOffer, currency)} · Trade credit ${fmtCurrency(desk.totalTradeOffer, currency)}`,
      accentHex: "#f5b942",
      kpis: [
        {
          label: `Cash offer (${cashPct}%)`,
          value: fmtCurrency(desk.totalCashOffer, currency),
          sublabel: `Spread ${fmtCurrency(desk.vendorCashSpread, currency)}`,
          accent: true,
        },
        {
          label: `Trade credit (${tradePct}%)`,
          value: fmtCurrency(desk.totalTradeOffer, currency),
          sublabel: `Spread ${fmtCurrency(desk.vendorTradeSpread, currency)}`,
        },
        {
          label: "Adjusted comp",
          value: fmtCurrency(desk.totalAdjustedComp, currency),
          sublabel: `Raw NM ${fmtCurrency(desk.totalRawComp, currency)}`,
        },
        {
          label: "Cards quoted",
          value: String(desk.totalCards),
          sublabel: `${desk.lines.length} line item${desk.lines.length === 1 ? "" : "s"}`,
        },
      ],
      rows: desk.lines.slice(0, 6).map((l) => ({
        label: `${l.quantity}× ${l.name} [${l.condition} ${Math.round(l.conditionMultiplier * 100)}%]`,
        value: `Cash ${fmtCurrency(l.cashOffer, currency)} · Trade ${fmtCurrency(l.tradeOffer, currency)}`,
        barPct: desk.totalAdjustedComp > 0 ? (l.adjustedCompTotal / desk.totalAdjustedComp) * 100 : 0,
      })),
      basisLine: `Browser-local quote · No server storage · House reference ${HOUSE_TRADEIN_BENCHMARKS.cashPct}% cash / ${HOUSE_TRADEIN_BENCHMARKS.creditPct}% credit`,
      routePath: "/tools/seller-margin",
    }),
    [cashPct, currency, desk, tradePct],
  );

  const activeSpec = tab === "channels" ? channelCardSpec : buylistCardSpec;
  const copySummaryText =
    tab === "channels"
      ? [
          `TCG Seller Margin Comparison (${currency}) — Cambridge TCG`,
          `Sale: ${fmtCurrency(salePrice, currency)} | Cost: ${fmtCurrency(costBasis, currency)} | Supplies/postage: ${fmtCurrency(actualShippingAndSupplies, currency)}`,
          ...rankedChannels.map(
            (r) =>
              `- ${r.channelName}: Fees ${fmtCurrency(r.totalFees, currency)} (${r.effectiveFeePct.toFixed(1)}%) | Net payout ${fmtCurrency(r.netPayout, currency)} | Profit ${fmtCurrency(r.netProfit, currency)}`,
          ),
          `Calculator: https://cambridgetcg.com/tools/seller-margin`,
        ].join("\n")
      : [
          `Card-Show Buylist Quote (${cashPct}% cash / ${tradePct}% trade) — Cambridge TCG`,
          ...desk.lines.map(
            (l) =>
              `- ${l.quantity}x ${l.name} (${l.condition}): Adj ${fmtCurrency(l.adjustedCompTotal, currency)} -> Cash ${fmtCurrency(l.cashOffer, currency)} | Trade ${fmtCurrency(l.tradeOffer, currency)}`,
          ),
          `TOTAL (${desk.totalCards} cards): Adjusted comp ${fmtCurrency(desk.totalAdjustedComp, currency)} | Cash ${fmtCurrency(desk.totalCashOffer, currency)} | Trade ${fmtCurrency(desk.totalTradeOffer, currency)}`,
          `Calculator: https://cambridgetcg.com/tools/seller-margin`,
        ].join("\n");

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border-strong bg-surface p-5 sm:p-6 space-y-6">
        {/* Workspace tab switcher + currency selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
          <div className="inline-flex rounded-lg border border-border-subtle bg-page p-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "channels"}
              onClick={() => setTab("channels")}
              className={`rounded-md px-3.5 py-1.5 font-mono text-xs transition-colors ${
                tab === "channels"
                  ? "bg-accent text-page font-semibold"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              Channel Margin Comparator
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "buylist"}
              onClick={() => setTab("buylist")}
              className={`rounded-md px-3.5 py-1.5 font-mono text-xs transition-colors ${
                tab === "buylist"
                  ? "bg-accent text-page font-semibold"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              Card-Show Buylist Desk
            </button>
          </div>

          <div className="flex items-center gap-1.5" role="group" aria-label="Display currency">
            {DISPLAY_CURRENCIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCurrency(c)}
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

        {tab === "channels" ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label
                  htmlFor="seller-sale-price"
                  className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
                >
                  Sale price ({currency})
                </label>
                <input
                  id="seller-sale-price"
                  type="number"
                  min={0}
                  step="1"
                  value={salePrice}
                  onChange={(e) => setSalePrice(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="seller-cost-basis"
                  className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
                >
                  Cost basis ({currency})
                </label>
                <input
                  id="seller-cost-basis"
                  type="number"
                  min={0}
                  step="1"
                  value={costBasis}
                  onChange={(e) => setCostBasis(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="seller-ship-charged"
                  className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
                >
                  Buyer postage ({currency})
                </label>
                <input
                  id="seller-ship-charged"
                  type="number"
                  min={0}
                  step="0.5"
                  value={shippingCharged}
                  onChange={(e) => setShippingCharged(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="seller-supplies"
                  className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
                >
                  Actual post &amp; supplies
                </label>
                <input
                  id="seller-supplies"
                  type="number"
                  min={0}
                  step="0.2"
                  value={actualShippingAndSupplies}
                  onChange={(e) => setActualShippingAndSupplies(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="seller-ad-pct"
                  className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
                >
                  Promoted ad fee (%)
                </label>
                <input
                  id="seller-ad-pct"
                  type="number"
                  min={0}
                  max={30}
                  step="0.5"
                  value={promotedAdPct}
                  onChange={(e) => setPromotedAdPct(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            {/* Channel Table */}
            <div className="overflow-x-auto rounded-lg border border-border-subtle bg-page">
              <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-border-subtle bg-surface-subtle font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                    <th className="px-4 py-3">Channel</th>
                    <th className="px-3 py-3 text-right">Fees</th>
                    <th className="px-3 py-3 text-right">Eff. Fee %</th>
                    <th className="px-3 py-3 text-right">Net Payout</th>
                    <th className="px-3 py-3 text-right">Net Profit</th>
                    <th className="px-4 py-3 text-right">ROI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {rankedChannels.map((row, idx) => (
                    <tr
                      key={row.channelId}
                      className={idx === 0 ? "bg-accent-wash/25" : "hover:bg-surface-subtle/50"}
                    >
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-ink">{row.channelName}</span>
                          <span className="rounded border border-border-subtle bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-faint">
                            {row.regionTag}
                          </span>
                          {row.capApplied && (
                            <span className="rounded border border-ok/40 bg-ok/10 px-1.5 py-0.5 font-mono text-[10px] text-ok">
                              €100 cap hit
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-ink-faint">{row.feeBasis}</p>
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-ink-muted tabular-nums">
                        {fmtCurrency(row.totalFees, currency)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-ink-muted tabular-nums">
                        {row.effectiveFeePct.toFixed(1)}%
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-ink tabular-nums">
                        {fmtCurrency(row.netPayout, currency)}
                      </td>
                      <td
                        className={`px-3 py-3 text-right font-mono font-semibold tabular-nums ${
                          row.netProfit >= 0 ? "text-ok" : "text-danger"
                        }`}
                      >
                        {row.netProfit >= 0 ? "+" : ""}
                        {fmtCurrency(row.netProfit, currency)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-ink-muted tabular-nums">
                        {row.roiPct !== null ? `${row.roiPct >= 0 ? "+" : ""}${row.roiPct.toFixed(1)}%` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Offer percentage sliders & condition multipliers */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-border-subtle bg-page p-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="buylist-cash-pct"
                      className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1"
                    >
                      Cash offer %
                    </label>
                    <input
                      id="buylist-cash-pct"
                      type="number"
                      min={1}
                      max={100}
                      value={cashPct}
                      onChange={(e) => setCashPct(Math.max(1, Math.min(100, Number(e.target.value) || 0)))}
                      className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                    />
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {[HOUSE_TRADEIN_BENCHMARKS.cashPct, 60, 65, 70].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setCashPct(v)}
                          className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                            cashPct === v
                              ? "border-accent bg-accent-wash text-accent font-semibold"
                              : "border-border-subtle bg-surface-subtle text-ink-muted"
                          }`}
                        >
                          {v}%
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="buylist-trade-pct"
                      className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1"
                    >
                      Trade / credit %
                    </label>
                    <input
                      id="buylist-trade-pct"
                      type="number"
                      min={1}
                      max={120}
                      value={tradePct}
                      onChange={(e) => setTradePct(Math.max(1, Math.min(120, Number(e.target.value) || 0)))}
                      className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                    />
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {[70, 75, HOUSE_TRADEIN_BENCHMARKS.creditPct, 80, 85].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setTradePct(v)}
                          className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                            tradePct === v
                              ? "border-accent bg-accent-wash text-accent font-semibold"
                              : "border-border-subtle bg-surface-subtle text-ink-muted"
                          }`}
                        >
                          {v}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-ink-faint">
                  Cambridge TCG reference benchmarks: {HOUSE_TRADEIN_BENCHMARKS.cashPct}% cash /{" "}
                  {HOUSE_TRADEIN_BENCHMARKS.creditPct}% store credit (from @cambridge-tcg/pricing).
                </p>
              </div>

              <div className="rounded-lg border border-border-subtle bg-page p-4 space-y-2">
                <p className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">
                  Condition multipliers (%)
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {CONDITION_CODES.map((code) => (
                    <div key={code}>
                      <label
                        htmlFor={`cond-${code}`}
                        className="block font-mono text-[10px] text-center text-ink-muted mb-1"
                      >
                        {code}
                      </label>
                      <input
                        id={`cond-${code}`}
                        type="number"
                        min={5}
                        max={120}
                        value={Math.round(condMults[code] * 100)}
                        onChange={(e) =>
                          setCondMults((prev) => ({
                            ...prev,
                            [code]: Math.max(0.05, Math.min(1.2, (Number(e.target.value) || 0) / 100)),
                          }))
                        }
                        className="w-full rounded border border-border-subtle bg-surface px-1.5 py-1.5 text-center font-mono text-xs text-ink tabular-nums focus:border-accent focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-ink-faint">
                  Editable step-downs — stays strictly in browser memory (zero uploads).
                </p>
              </div>
            </div>

            {/* Running totals banner */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-accent/50 bg-accent-wash/40 p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-accent">
                  Total cash offer ({cashPct}%)
                </p>
                <p className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-ink tabular-nums">
                  {fmtCurrency(desk.totalCashOffer, currency)}
                </p>
              </div>
              <div className="rounded-lg border border-border-strong bg-page p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                  Total trade credit ({tradePct}%)
                </p>
                <p className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-ink tabular-nums">
                  {fmtCurrency(desk.totalTradeOffer, currency)}
                </p>
              </div>
              <div className="rounded-lg border border-border-subtle bg-page p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                  Adjusted comp ({desk.totalCards} cards)
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
                  {fmtCurrency(desk.totalAdjustedComp, currency)}
                </p>
              </div>
              <div className="rounded-lg border border-border-subtle bg-page p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                  Vendor cash spread
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-ok tabular-nums">
                  {fmtCurrency(desk.vendorCashSpread, currency)}
                </p>
              </div>
            </div>

            {/* Line items */}
            <div className="space-y-2.5">
              {items.map((item, idx) => {
                const quote = desk.lines[idx];
                return (
                  <div
                    key={item.id}
                    className="grid gap-2.5 rounded-lg border border-border-subtle bg-page p-3 md:grid-cols-[1.4fr_110px_76px_1.3fr_150px_36px] md:items-center"
                  >
                    <input
                      type="text"
                      aria-label={`Card ${idx + 1} label`}
                      value={item.name}
                      onChange={(e) => updateItem(item.id, { name: e.target.value })}
                      className="w-full rounded border border-border-subtle bg-surface px-2.5 py-1.5 text-sm text-ink focus:border-accent focus:outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      step="1"
                      aria-label={`Card ${idx + 1} market comp`}
                      value={item.marketComp}
                      onChange={(e) =>
                        updateItem(item.id, { marketComp: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-full rounded border border-border-subtle bg-surface px-2.5 py-1.5 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                    />
                    <input
                      type="number"
                      min={1}
                      max={999}
                      aria-label={`Card ${idx + 1} quantity`}
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(item.id, { quantity: Math.max(1, Number(e.target.value) || 1) })
                      }
                      className="w-full rounded border border-border-subtle bg-surface px-2 py-1.5 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-1" role="group" aria-label={`Card ${idx + 1} condition`}>
                      {CONDITION_CODES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => updateItem(item.id, { condition: c })}
                          className={`rounded border px-2 py-1 font-mono text-[11px] transition-colors ${
                            item.condition === c
                              ? "border-accent bg-accent-wash text-accent font-semibold"
                              : "border-border-subtle bg-surface-subtle text-ink-muted hover:text-ink"
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                    <div className="font-mono text-xs tabular-nums md:text-right">
                      <span className="text-ink font-semibold">
                        {fmtCurrency(quote?.cashOffer ?? 0, currency)}
                      </span>
                      <span className="text-ink-faint"> / </span>
                      <span className="text-accent">
                        {fmtCurrency(quote?.tradeOffer ?? 0, currency)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      disabled={items.length <= 1}
                      aria-label={`Remove line ${idx + 1}`}
                      className="rounded border border-border-subtle bg-surface-subtle px-2 py-1 font-mono text-xs text-ink-muted hover:text-danger disabled:opacity-40"
                    >
                      ×
                    </button>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={addItem}
                className="rounded-lg border border-dashed border-border-strong bg-surface-subtle px-4 py-2 font-mono text-xs text-accent hover:border-accent transition-colors"
              >
                + Add card to quote desk
              </button>
            </div>
          </div>
        )}
      </div>

      <ResultCardExportBar spec={activeSpec} copySummaryText={copySummaryText} uiLang={uiLang} />
    </div>
  );
}
