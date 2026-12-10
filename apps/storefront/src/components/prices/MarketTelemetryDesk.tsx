import Link from "next/link";
import type { PublicTelemetrySnapshot } from "@/lib/prices/public-telemetry";
import type { Currency } from "@/lib/fx/rates";

const FX_TICKERS: { code: Currency; region: string; symbol: string }[] = [
  { code: "JPY", region: "JP · CardRush", symbol: "¥" },
  { code: "USD", region: "US · TCGplayer", symbol: "$" },
  { code: "EUR", region: "EU · Cardmarket", symbol: "€" },
  { code: "HKD", region: "APAC", symbol: "HK$" },
  { code: "CHF", region: "CH", symbol: "CHF " },
];

function fmtFx(rate: number, code: Currency, symbol: string): string {
  if (!Number.isFinite(rate)) return "—";
  if (code === "JPY") return `${symbol}${Math.round(rate).toLocaleString("en-GB")}`;
  return `${symbol}${rate.toFixed(2)}`;
}

function DeltaPill({ value }: { value: string | null }) {
  if (!value) {
    return (
      <span className="border border-border-subtle bg-surface-subtle px-2 py-0.5 font-mono text-[11px] text-ink-faint">
        7d —
      </span>
    );
  }
  const n = Number(value);
  const cls =
    Number.isFinite(n) && n > 0
      ? "border-bid/40 bg-secondary-wash text-bid"
      : Number.isFinite(n) && n < 0
        ? "border-ask/40 bg-accent-wash text-ask"
        : "border-border-subtle bg-surface-subtle text-ink-muted";
  return (
    <span className={`border px-2 py-0.5 font-mono text-[11px] tabular-nums ${cls}`}>
      {Number.isFinite(n) && n > 0 ? "+" : ""}
      {value}%
    </span>
  );
}

/**
 * Public market telemetry desk — surfaces real ECB FX rates, catalog depth,
 * pull-rate transparency, and Cambridge-derived indices/spreads (when live)
 * without ever exposing raw member-only upstream prices or synthetic numbers.
 */
export function MarketTelemetryDesk({
  telemetry,
  compact = false,
}: {
  telemetry: PublicTelemetrySnapshot;
  compact?: boolean;
}) {
  const topCatalog = [...telemetry.catalogGames]
    .filter((g) => (g.cardCount ?? 0) > 0)
    .sort((a, b) => (b.cardCount ?? 0) - (a.cardCount ?? 0))
    .slice(0, compact ? 4 : 6);
  const maxCatalog = Math.max(1, ...topCatalog.map((g) => g.cardCount ?? 0));

  const isLive = telemetry.derivedStatus === "live";

  return (
    <section
      lang="en"
      aria-label="Market telemetry and cross-region pricing"
      className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-6"
    >
      {/* Top header + status pill */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface-subtle px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${isLive ? "bg-ok" : "bg-warning"}`}
              />
              {isLive ? "Derived telemetry live" : "ECB FX live · Derived indices staged"}
            </span>
            <span className="font-mono text-xs text-ink-faint">
              ECB FX {(telemetry.fxRates?.as_of ?? "—").slice(0, 10)} ({telemetry.fxRates?.source ?? "fallback"})
            </span>
          </div>
          <h2 className="brand-editorial mt-3 text-xl text-ink sm:text-2xl">
            Trading card price telemetry &amp; global FX corridor
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-muted">
            {telemetry.derivedReason}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/infographics?slug=cross-market-fx-corridor"
            prefetch={false}
            className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface-elevated px-3.5 py-2 font-mono text-xs font-semibold text-ink transition hover:border-accent hover:text-accent"
          >
            Export FX infographic →
          </Link>
          <Link
            href="/market/pulse"
            prefetch={false}
            className="inline-flex min-h-11 items-center rounded-lg border border-accent bg-accent-wash px-3.5 py-2 font-mono text-xs font-semibold text-accent transition hover:text-accent-strong"
          >
            Market Pulse →
          </Link>
        </div>
      </div>

      {/* Live ECB FX Strip */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {FX_TICKERS.map((fx) => (
          <div
            key={fx.code}
            className="rounded-lg border border-border-subtle bg-page px-3.5 py-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-accent">
                £1 → {fx.code}
              </span>
              <span className="font-mono text-[10px] text-ink-faint">{fx.region}</span>
            </div>
            <p className="tech-tabular mt-1.5 text-lg font-semibold text-ink">
              {fmtFx(telemetry.fxRates?.rates?.[fx.code] ?? Number.NaN, fx.code, fx.symbol)}
            </p>
          </div>
        ))}
      </div>

      {/* Main Telemetry Grid */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* Left: Live Derived Indices & Spreads OR Regional Source Matrix */}
        <div className="rounded-lg border border-border-subtle bg-page p-4 sm:p-5">
          {isLive && telemetry.indices.length > 0 ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                  Cambridge-Derived GBP Indices (ctcg.market-derived/v1)
                </h3>
                <span className="font-mono text-[11px] text-ink-faint">Base 100</span>
              </div>
              <div className="mt-3 divide-y divide-border-subtle">
                {telemetry.indices.slice(0, compact ? 4 : 8).map((idx) => (
                  <div
                    key={`${idx.game}-${idx.market}`}
                    className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                  >
                    <div>
                      <p className="font-mono text-xs font-semibold uppercase text-ink">
                        {idx.game} · {idx.market}
                      </p>
                      <p className="font-mono text-[11px] text-ink-faint">
                        {idx.constituents} constituent SKUs · as of {idx.asOf}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="tech-tabular text-base font-semibold text-ink">
                        {idx.level}
                      </span>
                      <DeltaPill value={idx.change7d} />
                    </div>
                  </div>
                ))}
              </div>
              {telemetry.premiums.length > 0 && (
                <div className="mt-4 border-t border-border-subtle pt-4">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-secondary">
                    Cross-Market Spread Ratios (Median)
                  </p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {telemetry.premiums.slice(0, 4).map((prem) => (
                      <div
                        key={`${prem.game}-${prem.setCode}-${prem.market}-${prem.baseMarket}`}
                        className="rounded border border-border-subtle bg-surface px-3 py-2"
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-xs">
                          <span className="font-semibold uppercase text-ink">
                            {prem.setCode} · {prem.market}/{prem.baseMarket}
                          </span>
                          <span className="font-semibold text-bid">{prem.ratioMedian}×</span>
                        </div>
                        <p className="mt-0.5 font-mono text-[10px] text-ink-faint">
                          IQR {prem.ratioP25}×–{prem.ratioP75}× · {prem.skuCount} SKUs
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                  Regional Pricing Sources &amp; Rights Posture
                </h3>
                <span className="font-mono text-[11px] text-ink-faint">No synthetic prices</span>
              </div>
              <ul className="mt-3 divide-y divide-border-subtle">
                {telemetry.sources.map((src) => (
                  <li key={src.id} className="py-3 first:pt-1 last:pb-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink">
                        {src.name}{" "}
                        <span className="ml-1 font-mono text-[11px] font-normal text-accent">
                          [{src.region} · {src.currency}]
                        </span>
                      </span>
                      <span className="font-mono text-[11px] text-ink-faint">
                        {src.id === "scryfall" ? "Staged" : "Attributed"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-5 text-ink-muted">{src.role}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-ink-faint">{src.access}</p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {/* Right: Observed Catalog Depth + Pull-Rate Odds Signal */}
        <div className="flex flex-col gap-4">
          <div className="rounded-lg border border-border-subtle bg-page p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
                Observed Catalog Depth
              </h3>
              <span className="font-mono text-[11px] text-ink-faint">
                {telemetry.catalogAvailable
                  ? `${telemetry.totalObservedCards.toLocaleString("en-GB")} live rows`
                  : "Catalog offline"}
              </span>
            </div>

            {topCatalog.length > 0 ? (
              <ul className="mt-3 space-y-2.5">
                {topCatalog.map((game) => {
                  const pct = Math.max(
                    6,
                    Math.round(((game.cardCount ?? 0) / maxCatalog) * 100),
                  );
                  return (
                    <li key={game.slug}>
                      <Link
                        href={`/prices/${game.slug}`}
                        prefetch={false}
                        className="group block rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="font-medium text-ink group-hover:text-accent">
                            {game.name}{" "}
                            <span className="font-mono text-[10px] text-ink-faint">
                              [{game.code}]
                            </span>
                          </span>
                          <span className="tech-tabular text-ink-muted">
                            {(game.cardCount ?? 0).toLocaleString("en-GB")}
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-subtle">
                          <div
                            className="h-full rounded-full bg-accent transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-xs leading-6 text-ink-muted">
                Live catalog counts are currently unavailable. Browse curated game routes or check{" "}
                <Link href="/prices/coverage" className="text-accent underline underline-offset-4">
                  source coverage
                </Link>
                .
              </p>
            )}
          </div>

          <div className="rounded-lg border border-border-subtle bg-page p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-warning">
                Booster Odds Transparency
              </h3>
              <span className="font-mono text-[11px] text-ink-faint">
                {telemetry.pullSummary.trackedGames} games
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded border border-border-subtle bg-surface p-2.5">
                <p className="tech-tabular text-xl font-bold text-ok">
                  {telemetry.pullSummary.publishersFull}
                </p>
                <p className="font-mono text-[10px] uppercase text-ink-faint">Official</p>
              </div>
              <div className="rounded border border-border-subtle bg-surface p-2.5">
                <p className="tech-tabular text-xl font-bold text-warning">
                  {telemetry.pullSummary.publishersPartial}
                </p>
                <p className="font-mono text-[10px] uppercase text-ink-faint">Partial</p>
              </div>
              <div className="rounded border border-border-subtle bg-surface p-2.5">
                <p className="tech-tabular text-xl font-bold text-ask">
                  {telemetry.pullSummary.publishersNone}
                </p>
                <p className="font-mono text-[10px] uppercase text-ink-faint">Zero odds</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <Link
                href="/pulls"
                prefetch={false}
                className="text-accent underline underline-offset-4 hover:text-accent-strong"
              >
                Explore 13-game pull odds →
              </Link>
              <Link
                href="/infographics?slug=pull-rate-transparency"
                prefetch={false}
                className="font-mono text-[11px] text-ink-muted hover:text-ink"
              >
                Download chart ↗
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
