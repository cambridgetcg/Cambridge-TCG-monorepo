/**
 * /datasets — dataset availability and rights.
 *
 * /data lists the ENDPOINTS (routes). This lists the DATASETS (artefacts):
 * what is available, what is paused, the aggregate rights, and where each
 * surface lives. The inline schema.org graph includes available datasets only.
 *
 * CC0 covers the authored catalog descriptions, not the records described.
 */

import Link from "next/link";
import type { Metadata } from "next";
import { audienceMetadata } from "@/lib/ui/Audience";
import { PageLayout } from "@/lib/ui/PageLayout";
import { PageHeader } from "@/lib/ui/PageHeader";
import { Section } from "@/lib/ui/Section";
import {
  DATASETS,
  toDataCatalogJsonLd,
  type CommonsTier,
  type DatasetEntry,
} from "@/lib/datasets";
import { JsonLd } from "@/components/site/JsonLd";

export const metadata: Metadata = {
  title: "Dataset status catalog — Cambridge TCG",
  description:
    "Available Cambridge TCG datasets and paused publication surfaces, with aggregate rights and named source rights.",
  other: audienceMetadata("public-documentation", ["datasets", "data-rights", "schema.org"]),
};

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

function TierBadge({ tier }: { tier: CommonsTier }) {
  const [label, cls] =
    tier === "cc0"
      ? ["CC0-1.0", "border-ok/30 bg-ok/10 text-ok"]
      : ["NOASSERTION", "border-warning/30 bg-warning/10 text-warning"];
  return (
    <span className={`border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${cls}`}>
      {label}
    </span>
  );
}

function AvailabilityBadge({ availability }: { availability: DatasetEntry["availability"] }) {
  const [label, cls] =
    availability === "available"
      ? ["available", "border-ok/30 bg-ok/10 text-ok"]
      : ["paused", "border-border-subtle bg-surface-subtle text-ink-muted"];
  return (
    <span className={`border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${cls}`}>
      {label}
    </span>
  );
}

function DatasetCard({ d }: { d: DatasetEntry }) {
  return (
    <li className="border border-border-subtle bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h3 className="text-lg font-semibold text-ink">{d.name}</h3>
          <TierBadge tier={d.tier} />
          <AvailabilityBadge availability={d.availability} />
        </div>
        {d.temporalCoverage ? (
          <span className="font-mono text-xs text-ink-faint">covers: {d.temporalCoverage}</span>
        ) : null}
      </div>

      <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted">{d.description}</p>

      <div className="mt-4 border-t border-border-subtle pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-faint">
          {d.availability === "paused" ? "Status surface" : "Distributions"}
        </p>
        <ul className="mt-2 space-y-1.5 text-sm">
          {d.distributions.map((x) => (
            <li key={x.path} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <Link href={x.path} prefetch={false} className={`${link} font-mono font-semibold`}>
                {x.path}
              </Link>
              <span className="text-ink-muted">— {x.label}</span>
              <span className="font-mono text-xs text-ink-faint">({x.encodingFormat})</span>
            </li>
          ))}
        </ul>
      </div>

      <dl className="mt-4 grid gap-2 border-t border-border-subtle pt-3 text-xs text-ink-faint sm:grid-cols-2">
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">Fields</dt>
          <dd className="mt-0.5 font-mono text-ink-muted">
            {d.variableMeasured.length > 0 ? d.variableMeasured.join(", ") : "none (status only)"}
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">Sources</dt>
          <dd className="mt-0.5 text-ink-muted">
            {d.sourceRights.map((right) => `${right.source} (${right.license})`).join("; ")}
          </dd>
        </div>
      </dl>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-faint">
        <span>{d.freshness_note}</span>
        {d.methodology ? (
          <span>
            Rights &amp; method:{" "}
            <Link href={d.methodology} className={link}>
              {d.methodology}
            </Link>
          </span>
        ) : null}
      </div>
    </li>
  );
}

export default function DatasetsIndex() {
  const availableDatasets = DATASETS.filter((d) => d.availability === "available");
  const pausedDatasets = DATASETS.filter((d) => d.availability === "paused");
  const jsonLd = toDataCatalogJsonLd();

  return (
    <PageLayout width="standard">
      <div lang="en" className="space-y-8">
        {/* Inline schema.org/DataCatalog — every available dataset, one crawl. */}
        <JsonLd data={jsonLd} />

        <PageHeader
          size="large"
          title="Dataset status catalog"
          description={`The /data directory lists endpoints. This catalog lists dataset-shaped artefacts: ${availableDatasets.length} available and ${pausedDatasets.length} paused status surfaces, with aggregate and per-source rights kept separate.`}
          action={
            <Link
              href="/api/v1/datasets"
              prefetch={false}
              className="inline-flex min-h-10 items-center border border-border-subtle bg-surface px-3.5 py-2 font-mono text-xs text-ink transition hover:border-border-strong hover:bg-surface-subtle"
            >
              JSON: /api/v1/datasets
            </Link>
          }
        />

        {/* Summary jump cards */}
        <nav aria-label="Dataset categories" className="grid gap-3 sm:grid-cols-3">
          <a
            href="#available-datasets"
            className="border border-border-subtle bg-surface p-4 transition hover:border-accent"
          >
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-ok">
              Available
            </div>
            <div className="mt-1 font-mono text-2xl font-semibold text-ink">
              {availableDatasets.length}
            </div>
            <p className="mt-1 text-xs text-ink-muted">Public datasets · no key required</p>
          </a>
          <a
            href="#paused-datasets"
            className="border border-dashed border-border-subtle bg-surface-subtle p-4 transition hover:border-border-strong"
          >
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-faint">
              Paused
            </div>
            <div className="mt-1 font-mono text-2xl font-semibold text-ink">
              {pausedDatasets.length}
            </div>
            <p className="mt-1 text-xs text-ink-muted">Status responses only · zero rows</p>
          </a>
          <Link
            href="/prices"
            prefetch={false}
            className="border border-border-subtle bg-surface p-4 transition hover:border-accent"
          >
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
              Member prices
            </div>
            <div className="mt-1 font-mono text-sm font-semibold text-ink">
              Separate account surface →
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              HTML display on /prices · API export follows active source permissions
            </p>
          </Link>
        </nav>

        {/* Rights boundary + machine discovery */}
        <div className="border border-border-subtle bg-surface-subtle p-5 text-sm leading-6 text-ink-muted">
          <p>
            <code>CC0-1.0</code> on the catalog response covers these Cambridge-authored
            descriptions only. It does not license the records they describe. Mixed or undeclared
            record rights remain <code className="text-ink">NOASSERTION</code>; paused paths are
            status notices and are excluded from the crawler dataset graph. The rights reasoning
            behind every source lives in the{" "}
            <Link href="/methodology/data-intentions" className={link}>
              declaration of data intentions
            </Link>
            .
          </p>
          <p className="mt-3 text-xs text-ink-muted">
            Machine-readable:{" "}
            <Link href="/api/v1/datasets" prefetch={false} className={`font-mono ${link}`}>
              /api/v1/datasets
            </Link>{" "}
            (envelope) ·{" "}
            <Link
              href="/api/v1/datasets?format=jsonld"
              prefetch={false}
              className={`font-mono ${link}`}
            >
              ?format=jsonld
            </Link>{" "}
            (schema.org DataCatalog) ·{" "}
            <Link href="/api/v1/data/operations" prefetch={false} className={`font-mono ${link}`}>
              datasets.list
            </Link>{" "}
            (shared data operations).
          </p>
        </div>

        <Section
          id="available-datasets"
          title="Available datasets"
          description="Published endpoints accessible without an account. Check each entry's aggregate and per-source rights before redistribution."
        >
          <ul className="space-y-4">
            {availableDatasets.map((d) => (
              <DatasetCard key={d.id} d={d} />
            ))}
          </ul>
        </Section>

        <Section
          id="paused-datasets"
          title="Paused publication surfaces"
          description="Listed here for transparency so a status endpoint is never mistaken for a live dataset. Paused surfaces emit zero records and are excluded from the schema.org DataCatalog graph."
        >
          <ul className="space-y-4">
            {pausedDatasets.map((d) => (
              <DatasetCard key={d.id} d={d} />
            ))}
          </ul>
        </Section>

        <aside className="flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle pt-6 text-sm text-ink-muted">
          <p>
            Building an app, notebook or agent client? Start with the four shared data operations.
          </p>
          <nav aria-label="Builder links" className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/agents" className={link}>
              Agents &amp; API →
            </Link>
            <Link href="/standards/card-data" className={link}>
              Card-data contracts →
            </Link>
            <Link href="/account/data" prefetch={false} className={link}>
              Member keys →
            </Link>
          </nav>
        </aside>
      </div>
    </PageLayout>
  );
}
