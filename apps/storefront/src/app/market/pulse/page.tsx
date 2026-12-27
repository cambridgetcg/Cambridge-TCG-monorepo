import type { Metadata } from "next";
import Link from "next/link";
import type { DerivedMarketSource, MarketPremium } from "@cambridge-tcg/data-spec";
import { getMemberSessionActor } from "@/lib/prices/member-access";
import { readAccountEntitlement } from "@/lib/data-api/entitlements";
import { DATA_API_PLANS, entitlementFor } from "@/lib/data-api/plans";
import { dataApiReadsPublished } from "@/lib/data-api/posture";
import { readMarketIndices, readMarketPremiums, type IndexEntry } from "@/lib/data-api/reads";
import { readCrossMarketRadar } from "@/lib/data-api/radar";
import { Callout, PageHeader, PageLayout } from "@/lib/ui";
import { DerivedPulseDesk } from "./DerivedPulseDesk";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Market Pulse — indices & cross-market spreads — Cambridge TCG",
  description:
    "Cambridge-derived TCG market indices, 7/30/90-day movers, and JP/US/EU cross-market spreads for traders, indie shops, and app builders.",
};

const PULSE_GAMES = [
  { slug: "one-piece", label: "One Piece" },
  { slug: "pokemon", label: "Pokémon" },
] as const;

const MARKET_LABELS: Record<DerivedMarketSource, string> = {
  cardmarket: "Cardmarket (EU)",
  cardrush: "CardRush (JP)",
  tcgplayer: "TCGplayer (US)",
};

const PUBLIC_PREVIEW_ACTOR = { userId: "public-preview" } as const;
const PREVIEW_SPREAD_LIMIT = 5;
const PREVIEW_DELAY_DAYS = 7;

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

function delayedIsoDate(daysAgo: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - daysAgo);
  return date.toISOString().slice(0, 10);
}

function latestIndicesByKey(entries: readonly IndexEntry[]): IndexEntry[] {
  const latestMap = new Map<string, IndexEntry>();
  for (const entry of entries) {
    const prev = latestMap.get(entry.point.indexKey);
    if (!prev || entry.point.asOf > prev.point.asOf) {
      latestMap.set(entry.point.indexKey, entry);
    }
  }
  return [...latestMap.values()];
}

function formatPctChip(value: string | null | undefined) {
  if (!value) return <span className="font-mono text-xs text-ink-faint">—</span>;
  const n = Number(value);
  if (!Number.isFinite(n)) return <span className="font-mono text-xs text-ink-faint">—</span>;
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

function formatSpreadPct(ratioMedian: string): string {
  const ratio = Number(ratioMedian);
  if (!Number.isFinite(ratio)) return "—";
  const pct = (ratio - 1) * 100;
  return `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`;
}

export default async function MarketPulsePage({
  searchParams,
}: {
  searchParams?: Promise<{ game?: string | string[] }>;
}) {
  const sp = searchParams ? await searchParams : {};
  const rawGame = Array.isArray(sp.game) ? sp.game[0] : sp.game;
  const game = PULSE_GAMES.some((g) => g.slug === rawGame) ? rawGame! : "one-piece";

  const published = dataApiReadsPublished();
  let actor: { userId: string } | null = null;
  let authFailed = false;
  if (published) {
    try {
      actor = await getMemberSessionActor();
    } catch {
      authFailed = true;
    }
  }

  let deskContent: React.ReactNode;

  if (!published) {
    deskContent = (
      <Callout tone="note" title="Derived Market Pulse is staged behind DATA_API_READS">
        <p>
          Daily collectors and market derivations run on schedule, and this Market Pulse desk
          publishes live set indices, 7/30/90-day movers, and JP/US/EU spreads as soon as{" "}
          <code>DATA_API_READS=on</code> is enabled.
        </p>
        <p className="mt-2">
          Meanwhile, signed-in members can{" "}
          <Link href="/prices" prefetch={false} className={link}>
            browse attributed source prices
          </Link>{" "}
          or set up{" "}
          <Link href="/account/data" prefetch={false} className={link}>
            member API &amp; Data MCP keys
          </Link>
          .
        </p>
      </Callout>
    );
  } else if (authFailed) {
    deskContent = (
      <Callout tone="warning" title="Member sign-in unavailable">
        <p>
          We could not verify your account right now, so derived market series have not been read.
          Please try again shortly.
        </p>
      </Callout>
    );
  } else if (!actor) {
    const returnUrl = `/market/pulse${game !== "one-piece" ? `?game=${encodeURIComponent(game)}` : ""}`;
    const previewEntitlement = entitlementFor("free");
    const delayedDate = delayedIsoDate(PREVIEW_DELAY_DAYS);

    const [previewIndicesRes, delayedPremiumsRes] = await Promise.all([
      readMarketIndices(PUBLIC_PREVIEW_ACTOR, previewEntitlement, { game, limit: 30 }).catch(() => null),
      readMarketPremiums(PUBLIC_PREVIEW_ACTOR, previewEntitlement, {
        game,
        date: delayedDate,
        limit: PREVIEW_SPREAD_LIMIT,
      }).catch(() => null),
    ]);

    const previewGameIndices =
      previewIndicesRes?.status === "available"
        ? latestIndicesByKey(previewIndicesRes.items)
        : [];

    let samplePremiums: MarketPremium[] =
      delayedPremiumsRes?.status === "available"
        ? delayedPremiumsRes.items.slice(0, PREVIEW_SPREAD_LIMIT)
        : [];
    let sampleIsDelayed = samplePremiums.length > 0;

    if (samplePremiums.length === 0 && delayedPremiumsRes?.status === "empty") {
      const latestPremiumsRes = await readMarketPremiums(PUBLIC_PREVIEW_ACTOR, previewEntitlement, {
        game,
        limit: PREVIEW_SPREAD_LIMIT,
      }).catch(() => null);
      if (latestPremiumsRes?.status === "available") {
        samplePremiums = latestPremiumsRes.items.slice(0, PREVIEW_SPREAD_LIMIT);
        sampleIsDelayed = false;
      }
    }

    const storageUnavailable =
      !previewIndicesRes ||
      previewIndicesRes.status === "not-provisioned" ||
      previewIndicesRes.status === "unavailable";

    deskContent = (
      <div className="space-y-8">
        {/* Live public derived market overview */}
        <section aria-labelledby="public-pulse-indices" className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="public-pulse-indices" className="brand-editorial text-xl text-ink">
                Public market preview ({game})
              </h2>
              <span className="border border-accent/40 bg-accent-wash px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
                ctcg.market-derived/v1
              </span>
            </div>
            <span className="font-mono text-xs text-ink-faint">
              No sign-in required for overview
            </span>
          </div>

          {previewGameIndices.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-3">
              {previewGameIndices.map((entry) => (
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
                    {formatPctChip(entry.changes.d7?.changePercent)}
                    <span className="text-ink-faint">30d</span>
                    {formatPctChip(entry.changes.d30?.changePercent)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="border border-border-subtle bg-surface p-5 text-sm text-ink-muted space-y-2">
              <p className="font-medium text-ink">
                {storageUnavailable
                  ? "Live derived indices are temporarily unavailable."
                  : game === "pokemon"
                    ? "Pokémon derived indices are still expanding."
                    : "No derived market index rows published for this game yet."}
              </p>
              <p>
                One Piece JP (CardRush), US (TCGplayer), and EU (Cardmarket) derived indices and
                spreads are our primary coverage today. For Pokémon we have US (TCGplayer) indices only.
              </p>
            </div>
          )}
        </section>

        {/* Delayed / bounded cross-market spread sample */}
        {samplePremiums.length > 0 && (
          <section aria-labelledby="public-spread-sample" className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="public-spread-sample" className="brand-editorial text-xl text-ink">
                {sampleIsDelayed
                  ? `${PREVIEW_DELAY_DAYS}-day delayed cross-market spread sample`
                  : `Cross-market spread sample (${samplePremiums.length} sets)`}
              </h2>
              <span className="font-mono text-xs text-ink-faint">
                As of {samplePremiums[0]!.asOf} · median ratio only
              </span>
            </div>

            <div className="overflow-x-auto border border-border-subtle bg-surface">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border-subtle bg-surface-subtle text-xs uppercase tracking-wider text-ink-faint">
                  <tr>
                    <th className="px-3 py-2.5 font-medium">Set</th>
                    <th className="px-3 py-2.5 font-medium">Market pair</th>
                    <th className="px-3 py-2.5 font-medium text-right">Median ratio</th>
                    <th className="px-3 py-2.5 font-medium text-right">Spread</th>
                    <th className="px-3 py-2.5 font-medium text-right">Matched cards</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {samplePremiums.map((row) => (
                    <tr key={`${row.setCode}:${row.market}:${row.baseMarket}`}>
                      <td className="px-3 py-2.5 font-mono text-xs uppercase text-ink">
                        {row.setCode}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-ink-muted">
                        {MARKET_LABELS[row.market]} / {MARKET_LABELS[row.baseMarket]}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-ink">
                        {row.ratioMedian}×
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-ink-muted">
                        {formatSpreadPct(row.ratioMedian)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-ink-faint">
                        {row.skuCount} SKUs
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-ink-faint">
              Public preview shows up to {PREVIEW_SPREAD_LIMIT} sets at median ratio only. Sign in
              free for full set movers, p25/p75 spread quartiles, and REST / Data MCP access.
            </p>
          </section>
        )}

        {/* Conversion CTA: Free Sign-in + Pro Cross-Market Radar */}
        <section className="grid gap-4 md:grid-cols-2">
          <div className="border border-border-subtle bg-surface p-6 space-y-4">
            <div className="space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-accent">
                Free member account
              </p>
              <h2 className="brand-editorial text-2xl text-ink">
                Sign in for full set movers &amp; API access
              </h2>
              <p className="text-sm leading-6 text-ink-muted">
                Free accounts unlock the full per-set index table across EU, US, and JP, p25–p75
                cross-market spread quartiles, 30-day history, 25,000 req/mo REST &amp; Data MCP
                keys, and 5 portfolio price alerts.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={`/login?return=${encodeURIComponent(returnUrl)}`}
                prefetch={false}
                className="inline-flex min-h-10 items-center bg-ink px-4 py-2 text-sm font-semibold text-page transition hover:opacity-90"
              >
                Sign in for free access
              </Link>
              <Link href="/agents" className={`${link} text-sm`}>
                Inspect API &amp; MCP contracts →
              </Link>
            </div>
          </div>

          <div className="border border-accent/40 bg-accent-wash/30 p-6 space-y-4">
            <div className="space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-accent">
                Collector · Pro · Business
              </p>
              <h2 className="brand-editorial text-2xl text-ink">
                Unlock live Cross-Market Spread Radar
              </h2>
              <p className="text-sm leading-6 text-ink-muted">
                Upgrade to <strong>Collector (£7/mo or £70/yr)</strong> for full history, daily
                CSV/NDJSON exports, unlimited alerts, and weekly portfolio mover digests — or{" "}
                <strong>Pro (£19/mo or £190/yr)</strong> for live Cross-Market Spread Radar with
                7d/30d spread-widening deltas, regional divergence, and 1,000,000 req/mo.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/membership"
                className="inline-flex min-h-10 items-center border border-ink bg-ink px-4 py-2 text-sm font-semibold text-page transition hover:opacity-90"
              >
                Compare Collector, Pro &amp; Business plans →
              </Link>
            </div>
          </div>
        </section>
      </div>
    );
  } else {
    let entitlement;
    let loadError: string | null = null;
    try {
      ({ entitlement } = await readAccountEntitlement(actor.userId));
    } catch {
      loadError = "Account plan information is unavailable right now.";
    }

    if (loadError || !entitlement) {
      deskContent = (
        <Callout tone="warning" title="Market Pulse unavailable">
          <p>{loadError ?? "Derived market data could not be loaded."}</p>
        </Callout>
      );
    } else {
      const canRadar = entitlement.features.includes("cross-market-radar");
      const [gameSeries, setSeries, premiums, radar] = await Promise.all([
        readMarketIndices(actor, entitlement, { game, limit: 30 }),
        readMarketIndices(actor, entitlement, { game, scope: "sets", limit: 200 }),
        readMarketPremiums(actor, entitlement, { game, limit: 100 }),
        canRadar
          ? readCrossMarketRadar(actor, entitlement, {
              game,
              minSkus: 10,
              minSpreadPct: 0,
              sort: "spread",
              limit: 50,
            })
          : Promise.resolve(null),
      ]);

      const notProvisioned =
        gameSeries.status === "not-provisioned" ||
        setSeries.status === "not-provisioned" ||
        premiums.status === "not-provisioned" ||
        radar?.status === "not-provisioned";
      const unavailable =
        gameSeries.status === "unavailable" ||
        setSeries.status === "unavailable" ||
        premiums.status === "unavailable" ||
        radar?.status === "unavailable";

      if (notProvisioned) {
        deskContent = (
          <Callout tone="warning" title="Derived market storage is not provisioned">
            <p>
              Derived tables do not exist on this database yet. Apply migrations 0139–0146 and run
              the daily derivation job.
            </p>
          </Callout>
        );
      } else if (unavailable) {
        deskContent = (
          <Callout tone="warning" title="Derived market data is temporarily unavailable">
            <p>Could not read derived market series just now. Please retry shortly.</p>
          </Callout>
        );
      } else {
        const latestGameIndices = latestIndicesByKey(gameSeries.items);
        const allDates = [
          ...latestGameIndices.map((e) => e.point.asOf),
          ...setSeries.items.map((e) => e.point.asOf),
          ...premiums.items.map((p) => p.asOf),
        ].sort();
        const latestExportDate = allDates.at(-1) ?? null;

        deskContent = (
          <DerivedPulseDesk
            game={game}
            planName={DATA_API_PLANS[entitlement.planId].name}
            historyDays={entitlement.historyDays}
            canExport={entitlement.features.includes("daily-export")}
            canRadar={canRadar}
            radarItems={radar?.items ?? []}
            latestExportDate={latestExportDate}
            gameIndices={latestGameIndices}
            setIndices={setSeries.items}
            premiums={premiums.items}
          />
        );
      }
    }
  }

  return (
    <PageLayout width="standard">
      <div lang="en" className="space-y-8">
        <PageHeader
          size="large"
          title="Market Pulse"
          description="Set & game indices, 7/30/90-day movers, and JP / US / EU cross-market spreads computed from permitted price sources."
          action={
            <div className="flex flex-wrap gap-2">
              <Link
                href="/prices"
                prefetch={false}
                className="inline-flex min-h-10 items-center border border-border-subtle bg-surface px-3.5 py-2 text-xs font-medium text-ink transition hover:border-border-strong"
              >
                Source prices
              </Link>
              <Link
                href="/account/portfolio"
                prefetch={false}
                className="inline-flex min-h-10 items-center border border-border-subtle bg-surface px-3.5 py-2 text-xs font-medium text-ink transition hover:border-border-strong"
              >
                Portfolio / Stock
              </Link>
            </div>
          }
        />

        {/* docs/decisions/2026-12-17-cardrush-collection-removed.md */}
        <Callout tone="note" title="Japanese prices stopped on 27 December 2026">
          <p>
            We no longer collect prices from CardRush. Every cross-market spread compares with
            Japan, so after about a week no new Japanese index or spread is made. Earlier ones
            keep their dates.
          </p>
        </Callout>

        {/* Game tabs */}
        <nav aria-label="Market Pulse games" className="flex flex-wrap gap-2">
          {PULSE_GAMES.map((item) => (
            <Link
              key={item.slug}
              href={item.slug === "one-piece" ? "/market/pulse" : `/market/pulse?game=${item.slug}`}
              prefetch={false}
              aria-current={game === item.slug ? "page" : undefined}
              className={`min-h-9 border px-3.5 py-1.5 text-sm font-medium transition ${
                game === item.slug
                  ? "border-ink bg-ink text-page"
                  : "border-border-subtle bg-surface text-ink-muted hover:border-border-strong hover:text-ink"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {deskContent}
      </div>
    </PageLayout>
  );
}
