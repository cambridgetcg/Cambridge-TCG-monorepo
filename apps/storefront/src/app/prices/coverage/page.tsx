/**
 * /prices/coverage — aggregator coverage matrix (kingdom-091 closure).
 *
 * This route was referenced from four places before it existed: every
 * per-game page's "full coverage map →" link, the /prices landing's
 * coverage CTA, the Cards nav menu, and the manifest's published-endpoint
 * declaration. All four claimed a real page; the route returned 404.
 * Substrate-honest closure: build the page the platform already promised.
 *
 * Data source: `fetchAggregatorCoverage()` against wholesale RDS. The
 * response carries `summary` + `by_game` + `by_source` + `by_game_source`
 * rollups (per kingdom-085). Wholesale may be unreachable or carry
 * no `price_archive` rows yet — both states render visibly (substrate-
 * honest empty), never silently as zero.
 */

import type { Metadata } from "next";
import Link from "next/link";
import {
  fetchAggregatorCoverage,
  type AggregatorCoverageResponse,
} from "@/lib/wholesale/client";
import { Provenance, WhyLink, Audience } from "@/lib/ui";
import { legacyAcquisitionClosed } from "@cambridge-tcg/data-ingest/registry";
import { SHARE_CARD } from "@/lib/share-card";

export const metadata: Metadata = {
  title: "Aggregator coverage map — Cambridge TCG",
  description:
    "Coverage of the legacy price_archive (single legacy CardRush source; acquisition disabled): observation counts, distinct cards and snapshot date ranges. No price values.",
  openGraph: {
    title: "Aggregator coverage map — Cambridge TCG",
    description:
      "The legacy observation archive, per game and per source: counts and date ranges, no price values.",
    images: [SHARE_CARD],
  },
};

/* ------------------------------------------------------------------ */
/*  Freshness pill                                                     */
/* ------------------------------------------------------------------ */

function FreshnessPill({ hours }: { hours: number }) {
  const label =
    hours < 1 ? "<1h" : hours < 24 ? `${Math.round(hours)}h` : `${Math.round(hours / 24)}d`;
  const cls =
    hours < 24
      ? "text-ok"
      : hours < 72
        ? "text-warning"
        : "text-ink-faint";
  return <span className={`font-mono ${cls}`}>{label}</span>;
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default async function CoverageMapPage() {
  const coverage = await fetchAggregatorCoverage().catch(() => null);

  // The `latest_snapshot` (when present) is the freshness anchor for the
  // page's Provenance pill. Falls back to "—" when wholesale is unreachable.
  const freshestAt = coverage?.summary?.latest_snapshot ?? null;
  const summary = coverage?.summary;
  // A source whose legacy acquisition is closed adds no rows, so its archive
  // is a snapshot that is not refreshing, not a synced feed. Read from the
  // legacy locks, not the status: CardRush and TCGplayer are partial for
  // their page collectors, which write elsewhere.
  const allSourcesBlocked =
    !!coverage &&
    coverage.by_source.length > 0 &&
    coverage.by_source.every((r) => legacyAcquisitionClosed(r.source));
  const blockedSources =
    coverage?.by_source
      .filter((r) => legacyAcquisitionClosed(r.source))
      .map((r) => r.source) ?? [];

  return (
    <main className="max-w-6xl mx-auto px-4 py-12">
      <Audience kind="public-documentation" contexts={["prices", "coverage"]} />

      <nav aria-label="Breadcrumb" className="text-sm text-ink-muted mb-8">
        <ol className="flex items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-ink transition-colors">
              Home
            </Link>
          </li>
          <li className="text-ink-faint">/</li>
          <li>
            <Link href="/prices" className="hover:text-ink transition-colors">
              Prices
            </Link>
          </li>
          <li className="text-ink-faint">/</li>
          <li className="text-ink">Coverage map</li>
        </ol>
      </nav>

      <h1 className="text-3xl font-bold mb-3 text-ink">Aggregator coverage map</h1>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Provenance
          kind="snapshot"
          source="legacy price_archive"
          at={freshestAt}
          cadence={allSourcesBlocked ? "acquisition disabled" : undefined}
        />
        <WhyLink
          href="/methodology/cross-source-pricing"
          label="how cross-source coverage works"
        />
      </div>

      <p className="text-ink-muted leading-relaxed max-w-3xl mb-8">
        What Cambridge TCG has actually accumulated, per game and per source —
        observation counts, distinct cards, the freshness of each per-(game ×
        source) snapshot, and the date range the archive covers. The data
        plane's collection truth, surfaced. The matrix below feeds the
        per-game coverage strip on each price guide; this page is the whole-
        platform rollup.
      </p>

      {coverage && summary && (
        <p className="text-ink-muted leading-relaxed max-w-3xl mb-8">
          Latest stored snapshot: {summary.latest_snapshot ?? "unknown"}.
          Sources: {coverage.by_source.map((r) => r.source).join(", ") || "none"}.
          {blockedSources.length > 0
            ? ` ${blockedSources.join(", ")} acquisition is disabled by source policy; this archive is not being refreshed.`
            : ""}
        </p>
      )}

      {!coverage ? (
        <CoverageUnreachable />
      ) : !summary || summary.total_observations === 0 ? (
        <CoverageEmpty queriedAt={coverage.queried_at} />
      ) : (
        <>
          <SummaryGrid summary={summary} />
          {summary.unassigned_observations > 0 ? (
            <p className="mb-8 text-sm text-ink-muted">
              {summary.unassigned_observations.toLocaleString()} observation
              {summary.unassigned_observations === 1 ? " is" : "s are"} included
              in the headline and source totals but omitted from game-shaped
              breakdowns because the card has no game assignment.
            </p>
          ) : null}
          <ByGameTable rows={coverage.by_game} />
          <BySourceTable rows={coverage.by_source} />
          <MatrixTable rows={coverage.by_game_source} />
        </>
      )}

      {/* ── Always-on footer: methodology + API echo ─────────────── */}
      <section className="border-t border-border-subtle pt-6 mt-12 text-xs text-ink-faint leading-relaxed">
        <p className="mb-2">
          Source: <code className="text-ink-muted">price_archive</code>{" "}
          (wholesale RDS) — a legacy archive of stored snapshots. No
          acquisition job is scheduled for it: the legacy paths that filled it
          stay locked, whatever a source&rsquo;s registry status, and
          Cambridge&rsquo;s collectors (Cardmarket and TCGplayer, and CardRush
          until 27 December 2026) write member price observations to the
          storefront database instead, so they add no rows here. See{" "}
          <Link
            href="/api/v1/sources"
            className="text-info hover:underline"
          >
            /api/v1/sources
          </Link>{" "}
          for the per-source status (shipped / partial / planned / blocked) and
          whether each collector is scheduled, and{" "}
          <Link
            href="/methodology/cross-source-pricing"
            className="text-info hover:underline"
          >
            /methodology/cross-source-pricing
          </Link>{" "}
          for how observations compose into per-card prices.
        </p>
      </section>
    </main>
  );
}

/* ------------------------------------------------------------------ */
/*  Sub-views                                                          */
/* ------------------------------------------------------------------ */

function CoverageUnreachable() {
  return (
    <section className="rounded-lg border border-accent/30 bg-accent-wash p-5">
      <h2 className="text-sm font-semibold text-accent uppercase tracking-wider mb-2">
        Coverage data unreachable
      </h2>
      <p className="text-sm text-ink-muted leading-relaxed">
        The wholesale observation database could not answer this read. The
        matrix isn't degraded to zero here — the platform prefers honest
        absence to confident-looking emptiness. Try refreshing in a few
        minutes; if the issue persists, see{" "}
        <Link href="/api/v1/sources" className="underline text-accent">
          /api/v1/sources
        </Link>{" "}
        for upstream status.
      </p>
    </section>
  );
}

function CoverageEmpty({ queriedAt }: { queriedAt: string }) {
  return (
    <section className="rounded-lg border border-border-subtle bg-surface p-6">
      <h2 className="text-sm font-semibold text-ink-muted uppercase tracking-wider mb-2">
        No snapshots yet
      </h2>
      <p className="text-sm text-ink-muted leading-relaxed">
        The <code className="text-ink-muted">price_archive</code> table is
        reachable but returned no observations for this read. No acquisition
        job is scheduled, so this will not fill automatically. Public price
        guides show structural catalog rows; legacy price values are
        withheld.
      </p>
      <p className="text-xs text-ink-faint mt-3">
        Last queried:{" "}
        <time dateTime={queriedAt} className="text-ink-muted">
          {new Date(queriedAt).toISOString()}
        </time>
      </p>
    </section>
  );
}

function SummaryGrid({
  summary,
}: {
  summary: AggregatorCoverageResponse["summary"];
}) {
  return (
    <section className="mb-10 grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
      {(
        [
          { label: "Observations", value: summary.total_observations },
          { label: "Distinct cards", value: summary.distinct_cards },
          { label: "Games", value: summary.distinct_games },
          { label: "Sources", value: summary.distinct_sources },
          { label: "Days of data", value: summary.days_of_coverage },
        ] as const
      ).map((kpi) => (
        <div
          key={kpi.label}
          className="rounded-lg border border-border-subtle bg-surface p-3"
        >
          <div className="text-[10px] uppercase tracking-wider text-ink-faint">
            {kpi.label}
          </div>
          <div className="text-xl font-bold text-ink font-mono mt-1">
            {kpi.value.toLocaleString()}
          </div>
        </div>
      ))}
      <div className="rounded-lg border border-border-subtle bg-surface p-3 col-span-2 sm:col-span-3 lg:col-span-1">
        <div className="text-[10px] uppercase tracking-wider text-ink-faint">
          Date range
        </div>
        <div className="text-sm font-mono text-ink-muted mt-1 leading-snug">
          {summary.earliest_snapshot ?? "—"}
          <br />→ {summary.latest_snapshot ?? "—"}
        </div>
      </div>
    </section>
  );
}

function ByGameTable({
  rows,
}: {
  rows: AggregatorCoverageResponse["by_game"];
}) {
  if (rows.length === 0) return null;
  return (
    <section className="mb-10">
      <h2 className="text-base font-semibold text-ink mb-3">By game</h2>
      <div className="overflow-x-auto rounded-lg border border-border-subtle">
        <table className="w-full text-sm text-left">
          <thead className="bg-surface-subtle text-ink-muted text-xs uppercase tracking-wider">
            <tr>
              <th className="px-3 py-3">Game</th>
              <th className="px-3 py-3 text-right">Observations</th>
              <th className="px-3 py-3 text-right">Distinct cards</th>
              <th className="px-3 py-3">Sources</th>
              <th className="px-3 py-3">Date range</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {rows.map((row) => (
              <tr
                key={row.game_code}
                className="bg-surface hover:bg-surface-subtle transition-colors"
              >
                <td className="px-3 py-3">
                  <Link
                    href={`/prices/${row.game_slug}`}
                    className="text-ink hover:text-info transition-colors"
                  >
                    {row.game_name}
                  </Link>
                  <span className="text-ink-faint text-xs ml-2 font-mono">
                    {row.game_code}
                  </span>
                </td>
                <td className="px-3 py-3 text-right text-ink font-mono">
                  {row.observations.toLocaleString()}
                </td>
                <td className="px-3 py-3 text-right text-ink-muted font-mono">
                  {row.distinct_cards.toLocaleString()}
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap gap-1">
                    {row.sources.map((s) => (
                      <span
                        key={s}
                        className="inline-block text-[10px] px-1.5 py-0.5 bg-surface-subtle text-ink-muted rounded font-mono"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-3 py-3 text-xs text-ink-muted font-mono">
                  {row.earliest_snapshot}
                  <br />→ {row.latest_snapshot}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function BySourceTable({
  rows,
}: {
  rows: AggregatorCoverageResponse["by_source"];
}) {
  if (rows.length === 0) return null;
  return (
    <section className="mb-10">
      <h2 className="text-base font-semibold text-ink mb-3">By source</h2>
      <div className="overflow-x-auto rounded-lg border border-border-subtle">
        <table className="w-full text-sm text-left">
          <thead className="bg-surface-subtle text-ink-muted text-xs uppercase tracking-wider">
            <tr>
              <th className="px-3 py-3">Source</th>
              <th className="px-3 py-3 text-right">Observations</th>
              <th className="px-3 py-3 text-right">Distinct cards</th>
              <th className="px-3 py-3">Games covered</th>
              <th className="px-3 py-3">Date range</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {rows.map((row) => (
              <tr
                key={row.source}
                className="bg-surface hover:bg-surface-subtle transition-colors"
              >
                <td className="px-3 py-3 text-ink font-mono">{row.source}</td>
                <td className="px-3 py-3 text-right text-ink font-mono">
                  {row.observations.toLocaleString()}
                </td>
                <td className="px-3 py-3 text-right text-ink-muted font-mono">
                  {row.distinct_cards.toLocaleString()}
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap gap-1">
                    {row.games.map((g) => (
                      <span
                        key={g}
                        className="inline-block text-[10px] px-1.5 py-0.5 bg-surface-subtle text-ink-muted rounded font-mono"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-3 py-3 text-xs text-ink-muted font-mono">
                  {row.earliest_snapshot}
                  <br />→ {row.latest_snapshot}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function MatrixTable({
  rows,
}: {
  rows: AggregatorCoverageResponse["by_game_source"];
}) {
  if (rows.length === 0) return null;
  return (
    <section className="mb-10">
      <h2 className="text-base font-semibold text-ink mb-3">
        Per-(game × source) matrix
      </h2>
      <div className="overflow-x-auto rounded-lg border border-border-subtle">
        <table className="w-full text-sm text-left">
          <thead className="bg-surface-subtle text-ink-muted text-xs uppercase tracking-wider">
            <tr>
              <th className="px-3 py-3">Game</th>
              <th className="px-3 py-3">Source</th>
              <th className="px-3 py-3 text-right">Observations</th>
              <th className="px-3 py-3 text-right">Distinct cards</th>
              <th className="px-3 py-3 text-right">Days</th>
              <th className="px-3 py-3 text-right">Freshest</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {rows.map((row) => (
              <tr
                key={`${row.game_code}:${row.source}`}
                className="bg-surface hover:bg-surface-subtle transition-colors"
              >
                <td className="px-3 py-3">
                  <Link
                    href={`/prices/${row.game_slug}`}
                    className="text-ink hover:text-info transition-colors"
                  >
                    {row.game_name}
                  </Link>
                  <span className="text-ink-faint text-xs ml-2 font-mono">
                    {row.game_code}
                  </span>
                </td>
                <td className="px-3 py-3 text-ink-muted font-mono">
                  {row.source}
                </td>
                <td className="px-3 py-3 text-right text-ink font-mono">
                  {row.observations.toLocaleString()}
                </td>
                <td className="px-3 py-3 text-right text-ink-muted font-mono">
                  {row.distinct_cards.toLocaleString()}
                </td>
                <td className="px-3 py-3 text-right text-ink-muted font-mono">
                  {row.days_of_coverage}
                </td>
                <td className="px-3 py-3 text-right">
                  <FreshnessPill hours={row.freshest_age_hours} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
