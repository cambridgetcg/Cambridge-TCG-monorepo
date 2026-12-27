"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { DerivedMarketSource, MarketPremium } from "@cambridge-tcg/data-spec";
import type { CrossMarketRadarItem, RadarSort } from "@/lib/data-api/radar";
import type { IndexEntry } from "@/lib/data-api/reads";

type SortKey = "d7" | "d30" | "d90" | "level" | "set";

const MARKET_LABELS: Record<DerivedMarketSource, string> = {
  cardmarket: "Cardmarket (EU)",
  cardrush: "CardRush (JP)",
  tcgplayer: "TCGplayer (US)",
};

function num(value: string | null | undefined): number | null {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function ChangeChip({ value }: { value: string | null | undefined }) {
  const n = num(value);
  if (n === null) return <span className="font-mono text-xs text-ink-faint">—</span>;
  const cls =
    n > 0
      ? "bg-ok/10 text-ok border-ok/30"
      : n < 0
        ? "bg-danger/10 text-danger border-danger/30"
        : "bg-surface-subtle text-ink-muted border-border-subtle";
  return (
    <span className={`inline-block border px-1.5 py-0.5 font-mono text-xs tabular-nums ${cls}`}>
      {n > 0 ? "+" : ""}
      {value}%
    </span>
  );
}

function DeltaPpChip({ value }: { value: string | null | undefined }) {
  const n = num(value);
  if (n === null) return <span className="font-mono text-xs text-ink-faint">—</span>;
  const cls =
    n > 0
      ? "bg-warning/10 text-warning border-warning/30"
      : n < 0
        ? "bg-ok/10 text-ok border-ok/30"
        : "bg-surface-subtle text-ink-muted border-border-subtle";
  return (
    <span className={`inline-block border px-1.5 py-0.5 font-mono text-xs tabular-nums ${cls}`}>
      {n > 0 ? "+" : ""}
      {value}pp
    </span>
  );
}

export interface DerivedPulseDeskProps {
  game: string;
  planName: string;
  historyDays: number | null;
  canExport: boolean;
  canRadar?: boolean;
  radarItems?: readonly CrossMarketRadarItem[];
  latestExportDate: string | null;
  gameIndices: readonly IndexEntry[];
  setIndices: readonly IndexEntry[];
  premiums: readonly MarketPremium[];
}

export function DerivedPulseDesk({
  game,
  planName,
  historyDays,
  canExport,
  canRadar = false,
  radarItems = [],
  latestExportDate,
  gameIndices,
  setIndices,
  premiums,
}: DerivedPulseDeskProps) {
  const [marketFilter, setMarketFilter] = useState<DerivedMarketSource | "all">("all");
  const [sortKey, setSortKey] = useState<SortKey>("d7");
  const [radarSort, setRadarSort] = useState<RadarSort>("spread");
  const [setFilter, setSetFilter] = useState("");

  const filteredSets = useMemo(() => {
    const q = setFilter.trim().toLowerCase();
    const list = setIndices.filter((entry) => {
      if (marketFilter !== "all" && entry.point.market !== marketFilter) return false;
      if (q && !(entry.point.setCode ?? "").toLowerCase().includes(q)) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortKey === "set") {
        return (a.point.setCode ?? "").localeCompare(b.point.setCode ?? "");
      }
      if (sortKey === "level") {
        return (num(b.point.level) ?? -Infinity) - (num(a.point.level) ?? -Infinity);
      }
      const key = sortKey;
      const aVal = num(a.changes[key]?.changePercent);
      const bVal = num(b.changes[key]?.changePercent);
      if (aVal === null && bVal === null) {
        return (a.point.setCode ?? "").localeCompare(b.point.setCode ?? "");
      }
      if (aVal === null) return 1;
      if (bVal === null) return -1;
      return Math.abs(bVal) - Math.abs(aVal);
    });
  }, [setIndices, marketFilter, sortKey, setFilter]);

  const filteredPremiums = useMemo(() => {
    const q = setFilter.trim().toLowerCase();
    return premiums.filter((row) => !q || row.setCode.toLowerCase().includes(q));
  }, [premiums, setFilter]);

  const filteredRadar = useMemo(() => {
    const q = setFilter.trim().toLowerCase();
    const list = radarItems.filter((row) => !q || row.setCode.toLowerCase().includes(q));
    return [...list].sort((a, b) => {
      if (radarSort === "widening") {
        const aVal = num(a.changes.d7?.spreadDeltaPp);
        const bVal = num(b.changes.d7?.spreadDeltaPp);
        if (aVal !== null || bVal !== null) {
          if (aVal === null) return 1;
          if (bVal === null) return -1;
          if (bVal !== aVal) return bVal - aVal;
        }
      } else if (radarSort === "divergence") {
        const aVal = num(a.regionalDivergence7dPct);
        const bVal = num(b.regionalDivergence7dPct);
        if (aVal !== null || bVal !== null) {
          if (aVal === null) return 1;
          if (bVal === null) return -1;
          if (bVal !== aVal) return bVal - aVal;
        }
      }
      const aSpread = Math.abs(num(a.spreadPercent) ?? 0);
      const bSpread = Math.abs(num(b.spreadPercent) ?? 0);
      if (bSpread !== aSpread) return bSpread - aSpread;
      return b.skuCount - a.skuCount || a.setCode.localeCompare(b.setCode);
    });
  }, [radarItems, radarSort, setFilter]);

  const exportDateParam = latestExportDate ? `&date=${encodeURIComponent(latestExportDate)}` : "";

  return (
    <div className="space-y-8">
      {/* Plan & export bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-border-subtle bg-surface p-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="border border-accent/40 bg-accent-wash px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
              {planName} plan
            </span>
            <span className="font-mono text-xs text-ink-muted">
              {historyDays === null ? "Full history" : `${historyDays}-day history`}
            </span>
          </div>
          <p className="text-xs text-ink-muted">
            Cambridge-derived GBP indices and cross-market ratios (<code>ctcg.market-derived/v1</code>). Not CC0 and not licensed for AI training.{" "}
            <Link href="/terms/data-api" className="text-accent underline underline-offset-4 hover:text-accent-strong">
              Data API Terms
            </Link>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canExport && (
            <>
              <a
                href={`/api/account/market/export?format=csv${exportDateParam}`}
                className="inline-flex min-h-9 items-center border border-highlight bg-highlight px-3 py-1.5 text-xs font-semibold text-ink-on-highlight transition hover:bg-accent-strong"
              >
                Download CSV
              </a>
              <a
                href={`/api/account/market/export?format=ndjson${exportDateParam}`}
                className="inline-flex min-h-9 items-center border border-border-subtle bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink transition hover:border-border-strong"
              >
                Download NDJSON
              </a>
            </>
          )}
          <Link
            href="/account/data"
            prefetch={false}
            className="inline-flex min-h-9 items-center border border-border-subtle bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink transition hover:border-accent"
          >
            API &amp; MCP keys →
          </Link>
        </div>
      </div>

      {/* Game-level overview cards */}
      {gameIndices.length > 0 && (
        <section aria-labelledby="pulse-game-indices" className="space-y-3">
          <h2 id="pulse-game-indices" className="brand-editorial text-xl text-ink">
            Market overview ({game})
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {gameIndices.map((entry) => (
              <div
                key={entry.point.indexKey}
                className="border border-border-subtle bg-surface p-4 space-y-2"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    {MARKET_LABELS[entry.point.market]}
                  </span>
                  <span className="font-mono text-[11px] text-ink-faint">
                    {entry.point.asOf}
                  </span>
                </div>
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-2xl font-semibold tabular-nums text-ink">
                    {entry.point.level}
                  </span>
                  <span className="text-xs text-ink-faint">
                    base 100 · {entry.point.constituents} items
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                  <span className="text-ink-faint">7d</span>
                  <ChangeChip value={entry.changes.d7?.changePercent} />
                  <span className="text-ink-faint">30d</span>
                  <ChangeChip value={entry.changes.d30?.changePercent} />
                  <span className="text-ink-faint">90d</span>
                  <ChangeChip value={entry.changes.d90?.changePercent} />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Cross-Market Spread & Regional Divergence Radar (Pro / Business) */}
      <section aria-labelledby="pulse-radar" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="pulse-radar" className="brand-editorial text-xl text-ink">
              Cross-Market Radar{canRadar ? ` (${filteredRadar.length})` : ""}
            </h2>
            <span className="border border-accent/40 bg-accent-wash px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
              Pro · Business
            </span>
          </div>
          {canRadar && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["spread", "Widest spread"],
                  ["widening", "Fastest 7d widening"],
                  ["divergence", "Regional divergence"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={radarSort === key}
                  onClick={() => setRadarSort(key)}
                  className={`min-h-8 border px-2.5 py-1 text-xs font-medium transition ${
                    radarSort === key
                      ? "border-accent bg-accent-wash text-ink"
                      : "border-border-subtle bg-surface text-ink-muted hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {!canRadar ? (
          <div className="border border-border-subtle bg-surface p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl space-y-1.5">
              <p className="text-sm font-medium text-ink">
                Track JP / US / EU spread widening momentum and regional index divergence on Pro (£19/mo) or Business (£79/mo).
              </p>
              <p className="text-xs leading-5 text-ink-muted">
                Ranks sets by 7- and 30-day spread widening in percentage points alongside regional index divergence, available here, via{" "}
                <code>GET /api/v1/market/radar</code>, and over Data MCP (<code>market.radar</code>).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/membership"
                prefetch={false}
                className="inline-flex min-h-9 items-center border border-ink bg-ink px-3.5 py-1.5 text-xs font-semibold text-page transition hover:opacity-90"
              >
                Compare Pro &amp; Business plans →
              </Link>
              <Link
                href="/agents"
                className="text-xs font-medium text-accent underline underline-offset-4 hover:text-accent-strong"
              >
                Inspect API &amp; MCP contract
              </Link>
            </div>
          </div>
        ) : filteredRadar.length === 0 ? (
          <div className="border border-border-subtle bg-surface p-6 text-sm text-ink-muted">
            No cross-market radar pairs meet the current filter for <code>{game}</code> yet.
          </div>
        ) : (
          <div className="overflow-x-auto border border-border-subtle bg-surface">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle bg-surface-subtle font-mono text-[11px] uppercase tracking-wider text-ink-faint">
                  <th className="px-3 py-2.5">Set</th>
                  <th className="px-3 py-2.5">Market pair</th>
                  <th className="px-3 py-2.5 text-right">Median spread</th>
                  <th className="px-3 py-2.5 text-right">7d delta</th>
                  <th className="px-3 py-2.5 text-right">30d delta</th>
                  <th className="px-3 py-2.5 text-right">7d divergence</th>
                  <th className="px-3 py-2.5 text-right">SKUs</th>
                  <th className="px-3 py-2.5 text-right">Spread as of</th>
                  <th className="px-3 py-2.5">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filteredRadar.map((row) => {
                  const spreadNum = num(row.spreadPercent);
                  return (
                    <tr
                      key={`${row.setCode}:${row.market}:${row.baseMarket}`}
                      className="hover:bg-surface-subtle/60"
                    >
                      <td className="px-3 py-2.5 font-mono text-xs font-semibold uppercase text-ink">
                        {row.setCode}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-ink whitespace-nowrap">
                        {MARKET_LABELS[row.market]} ÷ {MARKET_LABELS[row.baseMarket]}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs font-semibold tabular-nums text-ink whitespace-nowrap">
                        {row.ratioMedian}×{" "}
                        <span className="font-normal text-ink-muted">
                          ({spreadNum !== null && spreadNum > 0 ? "+" : ""}
                          {row.spreadPercent}%)
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <DeltaPpChip value={row.changes.d7?.spreadDeltaPp} />
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <DeltaPpChip value={row.changes.d30?.spreadDeltaPp} />
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-ink-muted whitespace-nowrap">
                        {row.regionalDivergence7dPct !== null ? `${row.regionalDivergence7dPct}pp` : "—"}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-ink-muted">
                        {row.skuCount}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs text-ink-faint whitespace-nowrap">
                        {row.asOf}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-ink-muted max-w-md">
                        {row.signalSummary}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Filter & sort bar */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-y border-border-subtle py-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">
            Market:
          </span>
          {(["all", "cardmarket", "tcgplayer", "cardrush"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={marketFilter === m}
              onClick={() => setMarketFilter(m)}
              className={`min-h-8 border px-2.5 py-1 text-xs font-medium transition ${
                marketFilter === m
                  ? "border-accent bg-accent-wash text-ink"
                  : "border-border-subtle bg-surface text-ink-muted hover:text-ink"
              }`}
            >
              {m === "all" ? "All markets" : MARKET_LABELS[m]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-ink-muted">
            <span>Set</span>
            <input
              type="text"
              value={setFilter}
              onChange={(e) => setSetFilter(e.target.value)}
              placeholder="op01, op05…"
              className="w-28 border border-border-subtle bg-surface px-2.5 py-1 font-mono text-xs text-ink"
            />
          </label>
          <label className="flex items-center gap-2 text-xs text-ink-muted">
            <span>Sort</span>
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
              className="border border-border-subtle bg-surface px-2.5 py-1 text-xs text-ink"
            >
              <option value="d7">Biggest 7d move</option>
              <option value="d30">Biggest 30d move</option>
              <option value="d90">Biggest 90d move</option>
              <option value="level">Highest index level</option>
              <option value="set">Set code (A–Z)</option>
            </select>
          </label>
        </div>
      </div>

      {/* Set indices movers table */}
      <section aria-labelledby="pulse-set-indices" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="pulse-set-indices" className="brand-editorial text-xl text-ink">
            Set index movers ({filteredSets.length})
          </h2>
          <p className="text-xs text-ink-faint">
            Chain-linked GBP index (base 100); requires ≥10 matched items per set.
          </p>
        </div>

        {filteredSets.length === 0 ? (
          <div className="border border-border-subtle bg-surface p-6 text-sm text-ink-muted">
            No derived set indices match the current filter for <code>{game}</code> yet.
          </div>
        ) : (
          <div className="overflow-x-auto border border-border-subtle bg-surface">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle bg-surface-subtle font-mono text-[11px] uppercase tracking-wider text-ink-faint">
                  <th className="px-3 py-2.5">Set</th>
                  <th className="px-3 py-2.5">Market</th>
                  <th className="px-3 py-2.5 text-right">Level</th>
                  <th className="px-3 py-2.5 text-right">7d</th>
                  <th className="px-3 py-2.5 text-right">30d</th>
                  <th className="px-3 py-2.5 text-right">90d</th>
                  <th className="px-3 py-2.5 text-right">Items</th>
                  <th className="px-3 py-2.5 text-right">As of</th>
                  <th className="px-3 py-2.5 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filteredSets.map((entry) => (
                  <tr key={entry.point.indexKey} className="hover:bg-surface-subtle/60">
                    <td className="px-3 py-2.5 font-mono text-xs font-semibold uppercase text-ink">
                      {entry.point.setCode ?? "—"}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-ink-muted">
                      {MARKET_LABELS[entry.point.market]}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-ink">
                      {entry.point.level}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <ChangeChip value={entry.changes.d7?.changePercent} />
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <ChangeChip value={entry.changes.d30?.changePercent} />
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <ChangeChip value={entry.changes.d90?.changePercent} />
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-ink-muted">
                      {entry.point.constituents}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs text-ink-faint">
                      {entry.point.asOf}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <Link
                        href={`/prices?game=${encodeURIComponent(game)}&set=${encodeURIComponent(entry.point.setCode ?? "")}&source=${encodeURIComponent(entry.point.market)}${entry.point.market === "cardrush" || entry.point.market === "tcgplayer" ? "&limit=50" : ""}`}
                        prefetch={false}
                        className="text-xs font-medium text-accent underline underline-offset-4 hover:text-accent-strong"
                      >
                        Prices →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Cross-market premiums table */}
      <section aria-labelledby="pulse-premiums" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="pulse-premiums" className="brand-editorial text-xl text-ink">
            Cross-market spreads &amp; premiums ({filteredPremiums.length})
          </h2>
          <p className="text-xs text-ink-faint">
            GBP ratio of market ÷ base market across ≥10 matched card identities. Below 1.00 means the market trades cheaper than the base.
          </p>
        </div>

        {filteredPremiums.length === 0 ? (
          <div className="border border-border-subtle bg-surface p-6 text-sm text-ink-muted">
            No cross-market premium pairs meet the 10-card threshold for <code>{game}</code> under the current filter yet.
          </div>
        ) : (
          <div className="overflow-x-auto border border-border-subtle bg-surface">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle bg-surface-subtle font-mono text-[11px] uppercase tracking-wider text-ink-faint">
                  <th className="px-3 py-2.5">Set</th>
                  <th className="px-3 py-2.5">Market pair</th>
                  <th className="px-3 py-2.5 text-right">p25</th>
                  <th className="px-3 py-2.5 text-right">Median</th>
                  <th className="px-3 py-2.5 text-right">p75</th>
                  <th className="px-3 py-2.5 text-right">Matched SKUs</th>
                  <th className="px-3 py-2.5 text-right">As of</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filteredPremiums.map((row) => (
                  <tr
                    key={`${row.setCode}:${row.market}:${row.baseMarket}`}
                    className="hover:bg-surface-subtle/60"
                  >
                    <td className="px-3 py-2.5 font-mono text-xs font-semibold uppercase text-ink">
                      {row.setCode}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-ink">
                      {MARKET_LABELS[row.market]}{" "}
                      <span className="font-mono text-[11px] text-ink-faint">
                        ({row.marketLanguages.join(",")})
                      </span>{" "}
                      ÷ {MARKET_LABELS[row.baseMarket]}{" "}
                      <span className="font-mono text-[11px] text-ink-faint">
                        ({row.baseLanguages.join(",")})
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-ink-muted">
                      {row.ratioP25}×
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs font-semibold tabular-nums text-ink">
                      {row.ratioMedian}×{" "}
                      {(() => {
                        const pct = (Number(row.ratioMedian) - 1) * 100;
                        if (!Number.isFinite(pct)) return null;
                        return (
                          <span className="font-normal text-ink-muted">
                            ({pct >= 0 ? "+" : ""}
                            {pct.toFixed(1)}%)
                          </span>
                        );
                      })()}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-ink-muted">
                      {row.ratioP75}×
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-ink-muted">
                      {row.skuCount}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs text-ink-faint">
                      {row.asOf}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
