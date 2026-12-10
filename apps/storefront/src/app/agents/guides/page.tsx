/**
 * /agents/guides — HTML index of the guides corpus.
 *
 * Sibling to /api/v1/guides. Renders from the same single source of truth
 * (apps/storefront/src/lib/guides.ts).
 */

import type { Metadata } from "next";
import Link from "next/link";
import { GUIDES } from "@/lib/guides";
import { audienceMetadata } from "@/lib/ui/Audience";
import { PageLayout } from "@/lib/ui/PageLayout";
import { PageHeader } from "@/lib/ui/PageHeader";
import {
  GuideDirectoryClient,
  type GuideSummaryItem,
} from "@/components/agents/GuideDirectoryClient";

export const metadata: Metadata = {
  title: "Guides — for agents, scrapers, mirrors, federation partners",
  description:
    "Typed walkthroughs that take a new participant from zero context to productive in 3–5 requests each.",
  other: audienceMetadata("agent", ["guides", "discovery"]),
};

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

export default async function GuidesIndexPage() {
  const summaries: GuideSummaryItem[] = GUIDES.map((g) => ({
    slug: g.slug,
    title: g.title,
    subtitle: g.subtitle,
    audiences: g.audiences,
    estimated_minutes: g.estimated_minutes,
    step_count: g.steps.length,
    next_guide_slug: g.next_guide_slug,
    last_verified: g.last_verified,
    revised: g.revised,
  }));

  return (
    <PageLayout width="standard">
      <div lang="en">
        <nav aria-label="Breadcrumb" className="mb-4 text-xs text-ink-faint">
          <Link href="/agents" className="hover:text-accent">
            ← Agents &amp; API (/agents)
          </Link>
        </nav>

        <PageHeader
          title="Integration guides"
          size="large"
          description="Linear walkthroughs with copyable curl commands, response shapes and honest gotchas. Start with the shared data operations guide for new HTTP or MCP 2026-07-28 clients."
          action={
            <Link
              href="/api/v1/guides"
              prefetch={false}
              className="inline-flex min-h-10 items-center border border-border-subtle bg-surface px-3.5 py-2 font-mono text-xs text-ink transition hover:border-border-strong hover:bg-surface-subtle"
            >
              JSON: /api/v1/guides
            </Link>
          }
        />

        <GuideDirectoryClient guides={summaries} />

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle pt-6 text-xs text-ink-faint">
          <p>
            Found a bug in a guide? POST to{" "}
            <Link href="/api/v1/feedback" prefetch={false} className={link}>
              /api/v1/feedback
            </Link>{" "}
            with <span className="font-mono text-ink-muted">kind: guide-feedback</span>.
          </p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <Link href="/agents" className={link}>
              Data operations workbench
            </Link>
            <Link href="/scrapers" className={link}>
              Crawler &amp; scraper guide
            </Link>
          </p>
        </footer>
      </div>
    </PageLayout>
  );
}
