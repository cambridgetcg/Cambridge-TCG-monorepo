import type { Metadata } from "next";
import Link from "next/link";
import { PageLayout } from "@/lib/ui/PageLayout";
import { PageHeader } from "@/lib/ui/PageHeader";
import { Audience, audienceMetadata } from "@/lib/ui/Audience";
import { Provenance } from "@/lib/ui/Provenance";
import { SHARE_CARD } from "@/lib/share-card";
import {
  INFOGRAPHIC_CATALOG,
  isInfographicSlug,
} from "@/lib/infographics/catalog";
import {
  readPublicMarketTelemetry,
  telemetryToInfographicContext,
} from "@/lib/prices/public-telemetry";
import { getDisplayCurrency } from "@/lib/fx/currency-server";
import { InfographicsStudio } from "@/components/infographics/InfographicsStudio";
import { DataPlatformCtaStrip } from "@/components/tools/DataPlatformCtaStrip";
import type { InfographicSlug } from "@/lib/infographics/types";

export const metadata: Metadata = {
  title: "TCG Infographics & Export Studio — Cambridge TCG",
  description:
    "Data-driven trading card infographics — pull-rate disclosure matrices, JP/EU/US FX corridors, booster box odds, universal SKU blueprints, and card-art print lineage. Export crisp PNG and SVG in 16:9, 4:5, and 9:16.",
  openGraph: {
    title: "TCG Infographics & Export Studio — Cambridge TCG",
    description:
      "Generate and export live data-backed TCG infographics in 16:9, 4:5, and 9:16 PNG/SVG formats.",
    images: [SHARE_CARD],
  },
  other: audienceMetadata("consumer", ["infographics", "prices", "odds", "media"]),
};

export default async function InfographicsPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string | string[] }>;
}) {
  const sp = await searchParams;
  const rawSlug = Array.isArray(sp.slug) ? sp.slug[0] : sp.slug;
  const initialSlug: InfographicSlug =
    rawSlug && isInfographicSlug(rawSlug) ? rawSlug : INFOGRAPHIC_CATALOG[0].slug;

  const [telemetry, displayCurrency] = await Promise.all([
    readPublicMarketTelemetry(),
    getDisplayCurrency().catch(() => "GBP" as const),
  ]);
  const liveCtx = telemetryToInfographicContext(telemetry, displayCurrency);

  return (
    <PageLayout width="wide" className="space-y-10">
      <Audience kind="consumer" contexts={["infographics", "prices", "odds", "media"]} />
      <PageHeader
        title="TCG Infographics Studio"
        size="large"
        description="Publication-ready trading card infographics backed by live ECB FX rates, observed catalog records, and Cambridge TCG's 13-game pull-rate dossier. Export crisp SVG or PNG in 16:9, 4:5, and 9:16."
        provenance={
          <Provenance
            kind={telemetry.derivedStatus === "live" ? "synced" : "computed"}
            by="Cambridge TCG live telemetry & pulls dossier"
          />
        }
        action={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/media"
              prefetch={false}
              className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:border-accent hover:text-accent"
            >
              Media &amp; Art Archive →
            </Link>
            <Link
              href="/prices"
              prefetch={false}
              className="inline-flex min-h-11 items-center rounded-lg border border-accent bg-accent-wash px-4 py-2 text-sm font-semibold text-accent transition hover:text-accent-strong"
            >
              Live Price Desk →
            </Link>
          </div>
        }
      />

      <InfographicsStudio initialSlug={initialSlug} context={liveCtx} />

      <section
        lang="en"
        aria-labelledby="infographic-rights-heading"
        className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-6"
      >
        <h2
          id="infographic-rights-heading"
          className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent"
        >
          OPEN VISUAL RIGHTS &amp; SUBSTRATE HONESTY
        </h2>
        <div className="mt-3 grid gap-4 text-sm leading-6 text-ink-muted md:grid-cols-3">
          <p>
            <strong className="text-ink">Zero synthetic prices:</strong> Every FX rate carries its
            ECB date, every pull rate names its basis and confidence, and staged derived indices say
            so explicitly instead of substituting mock numbers.
          </p>
          <p>
            <strong className="text-ink">Safe to share on social:</strong> Exported SVG and PNG
            cards use Cambridge-authored vector graphics only — never third-party publisher card
            artwork without credit.
          </p>
          <p>
            <strong className="text-ink">Direct HTTP API:</strong> Fetch any graphic
            programmatically at{" "}
            <code className="font-mono text-xs text-accent">
              /api/infographics/[slug]?format=png&amp;aspect=16x9
            </code>{" "}
            for newsletters, threads, and dashboards.
          </p>
        </div>
      </section>

      <DataPlatformCtaStrip context="infographics" />
    </PageLayout>
  );
}
