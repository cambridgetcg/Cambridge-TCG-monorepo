import Link from "next/link";

export type DataPlatformCtaContext =
  | "tools"
  | "import"
  | "margin"
  | "grading"
  | "pull-odds"
  | "draw-odds"
  | "infographics";

const COPY: Record<DataPlatformCtaContext, { heading: string; detail: string }> = {
  tools: {
    heading: "Pair these calculators with live JP / US / EU market indices & Data API",
    detail:
      "Inspect derived One Piece set indices and cross-market spreads on Market Pulse, or start free with 25,000 req/mo REST & Data MCP access (Collector £7/mo, Pro Cross-Market Radar £19/mo; 2 months free annually).",
  },
  import: {
    heading: "Check live Japan vs US & EU set spreads before placing a proxy order",
    detail:
      "See JP (CardRush) vs US (TCGplayer) and EU (Cardmarket) derived set ratios on Market Pulse, or unlock live Cross-Market Spread Radar and REST / Data MCP feeds on Pro (£19/mo or £190/yr).",
  },
  margin: {
    heading: "Benchmark inventory with derived GBP prices & batch SKU crosswalks",
    detail:
      "Monitor live set movers on Market Pulse or connect your pricing scripts and spreadsheets via REST & Data MCP — Free 25,000 req/mo, Collector £7/mo, Pro £19/mo, Business £79/mo.",
  },
  grading: {
    heading: "Track derived card values & weekly portfolio mover alerts",
    detail:
      "Follow live derived market indices on Market Pulse, or unlock full derived history, unlimited alerts, and Monday portfolio risk digests on Collector (£7/mo or £70/yr).",
  },
  "pull-odds": {
    heading: "Compare booster pull odds against live derived set indices",
    detail:
      "Track set-level market momentum across JP, US, and EU on Market Pulse, or build with Cambridge TCG Data API & Data MCP starting on the Free tier.",
  },
  "draw-odds": {
    heading: "Track competitive set indices & market movers alongside deck math",
    detail:
      "Explore live derived set indices on Market Pulse or connect your deck tools to Cambridge TCG's Free, Collector, Pro, and Business Data API & MCP plans.",
  },
  infographics: {
    heading: "Automate derived TCG benchmarks via REST API & Data MCP",
    detail:
      "Inspect live indices and cross-market spreads on Market Pulse, or power dashboards and newsletters with Cambridge TCG's Data API & MCP plans (Free 25k/mo; Collector £7/mo; Pro £19/mo; Business £79/mo with commercial redisplay).",
  },
};

export function DataPlatformCtaStrip({
  context = "tools",
}: {
  readonly context?: DataPlatformCtaContext;
}) {
  const { heading, detail } = COPY[context];

  return (
    <aside
      aria-label="Market Pulse and Data API plans"
      className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl space-y-1.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
            Cambridge TCG · Market Pulse &amp; Data API
          </p>
          <h2 className="font-display text-lg font-semibold text-ink">{heading}</h2>
          <p className="text-xs sm:text-sm leading-relaxed text-ink-muted">{detail}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/market/pulse"
            prefetch={false}
            className="inline-flex min-h-10 items-center rounded-lg border border-border-strong bg-page px-4 py-2 text-xs font-semibold text-ink transition hover:border-accent hover:text-accent"
          >
            Market Pulse →
          </Link>
          <Link
            href="/membership"
            prefetch={false}
            className="inline-flex min-h-10 items-center rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-page transition hover:opacity-90"
          >
            Data API &amp; MCP plans →
          </Link>
        </div>
      </div>
    </aside>
  );
}
