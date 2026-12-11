import type { Metadata } from "next";
import Link from "next/link";
import { PageLayout } from "@/lib/ui/PageLayout";
import { PageHeader } from "@/lib/ui/PageHeader";
import { Audience, audienceMetadata } from "@/lib/ui/Audience";
import { Provenance } from "@/lib/ui/Provenance";
import { SHARE_CARD } from "@/lib/share-card";
import { ContentCreationStudio } from "@/components/blog/ContentCreationStudio";
import type { StudioMode } from "@/lib/blog/content-studio";

export const metadata: Metadata = {
  title: "TCG Content Creation Studio — Blog Drafts, Threads, Video Scripts & Vector Cards | Cambridge TCG",
  description:
    "Browser-local content creation workbench backed by Cambridge TCG's audited booster set dossiers, 13-game pull-rate snapshot, multi-game fake detection manuals, and scam forensics encyclopedia. Draft blog markdown, social threads, 60-second video scripts, and export 16:9 / 4:5 / 9:16 PNG/SVG cards.",
  openGraph: {
    title: "Cambridge TCG Content Creation Studio",
    description:
      "Generate publication-ready TCG blog drafts, social threads, video scripts, and 2× Retina vector cards directly in your browser.",
    images: [SHARE_CARD],
  },
  alternates: { canonical: "https://cambridgetcg.com/blog/studio" },
  other: audienceMetadata("consumer", ["blog", "studio", "content", "infographics"]),
};

const VALID_MODES = new Set<StudioMode>([
  "set-hits",
  "fake-check",
  "scam-alert",
  "pull-reality",
]);

export default async function ContentStudioPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string | string[]; target?: string | string[] }>;
}) {
  const sp = await searchParams;
  const rawMode = Array.isArray(sp.mode) ? sp.mode[0] : sp.mode;
  const rawTarget = Array.isArray(sp.target) ? sp.target[0] : sp.target;

  const initialMode: StudioMode =
    rawMode && VALID_MODES.has(rawMode as StudioMode)
      ? (rawMode as StudioMode)
      : "set-hits";

  return (
    <PageLayout width="wide" className="space-y-10">
      <Audience kind="consumer" contexts={["blog", "studio", "content", "infographics"]} />

      <PageHeader
        title="TCG Content Creation Studio"
        size="large"
        description="Turn Cambridge TCG's audited booster set hits, pull-rate snapshots, multi-game fake-card checks, and slab/sealed scam briefs into editable blog markdown, X/Threads posts, 60-second short-form scripts, and crisp 16:9 · 4:5 · 9:16 vector cards."
        provenance={
          <Provenance
            kind="computed"
            by="Browser-local editorial generator · zero uploads · audited data modules"
          />
        }
        action={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/blog"
              className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:border-accent hover:text-accent"
            >
              ← Research Blog Hub
            </Link>
            <Link
              href="/infographics"
              className="inline-flex min-h-11 items-center rounded-lg border border-accent bg-accent-wash px-4 py-2 text-sm font-semibold text-accent hover:text-accent-strong"
            >
              Live Telemetry Infographics →
            </Link>
          </div>
        }
      />

      <ContentCreationStudio initialMode={initialMode} initialTargetId={rawTarget} />

      <section className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-6">
        <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          CONTENT RIGHTS &amp; SUBSTRATE HONESTY
        </h2>
        <div className="mt-3 grid gap-4 text-sm leading-6 text-ink-muted md:grid-cols-3">
          <p>
            <strong className="text-ink">Clean vector exports:</strong> Every SVG and 2× PNG card
            rendered in this studio uses Cambridge-authored vector layouts only — never embedding
            third-party publisher card artwork without separate rights.
          </p>
          <p>
            <strong className="text-ink">Audited provenance baked in:</strong> Generated markdown
            and scripts preserve confidence tags, publisher disclosure gaps, and regional print
            caveats automatically.
          </p>
          <p>
            <strong className="text-ink">100% browser-local:</strong> Your edits stay inside your
            local browser session — nothing is uploaded, logged to an account, or paywalled.
          </p>
        </div>
      </section>
    </PageLayout>
  );
}
