"use client";

import * as React from "react";
import Link from "next/link";
import type { AudienceKind } from "@/lib/guides";

export interface GuideSummaryItem {
  slug: string;
  title: string;
  subtitle: string;
  audiences: AudienceKind[];
  estimated_minutes: number;
  step_count: number;
  next_guide_slug: string | null;
  last_verified: string;
  revised?: string;
}

const AUDIENCE_LABELS: Record<AudienceKind, string> = {
  agent: "Autonomous agent",
  scraper: "Web scraper",
  mirror: "Catalog mirror",
  aggregator: "Aggregator",
  federation_partner: "Federation partner",
  hobbyist_coder: "Hobbyist coder",
  operator_of_upstream: "Upstream operator",
};

const AUDIENCE_ORDER: readonly AudienceKind[] = [
  "agent",
  "hobbyist_coder",
  "scraper",
  "mirror",
  "aggregator",
  "federation_partner",
  "operator_of_upstream",
];

interface GuideDirectoryClientProps {
  guides: readonly GuideSummaryItem[];
}

export function GuideDirectoryClient({ guides }: GuideDirectoryClientProps) {
  const [selectedAudience, setSelectedAudience] = React.useState<AudienceKind | "all">("all");

  const filtered = React.useMemo(() => {
    if (selectedAudience === "all") return guides;
    return guides.filter((guide) => guide.audiences.includes(selectedAudience));
  }, [guides, selectedAudience]);

  const titleBySlug = React.useMemo(
    () => new Map(guides.map((guide) => [guide.slug, guide.title])),
    [guides],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter guides by audience">
          <button
            type="button"
            aria-pressed={selectedAudience === "all"}
            onClick={() => setSelectedAudience("all")}
            className={`min-h-8 border px-3 py-1 text-xs font-medium transition ${
              selectedAudience === "all"
                ? "border-accent bg-accent-wash text-ink"
                : "border-border-subtle bg-surface text-ink-muted hover:border-border-strong hover:text-ink"
            }`}
          >
            All ({guides.length})
          </button>
          {AUDIENCE_ORDER.map((audience) => {
            const count = guides.filter((g) => g.audiences.includes(audience)).length;
            if (count === 0) return null;
            const active = selectedAudience === audience;
            return (
              <button
                key={audience}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedAudience(audience)}
                className={`min-h-8 border px-3 py-1 text-xs font-medium transition ${
                  active
                    ? "border-accent bg-accent-wash text-ink"
                    : "border-border-subtle bg-surface text-ink-muted hover:border-border-strong hover:text-ink"
                }`}
              >
                {AUDIENCE_LABELS[audience]} ({count})
              </button>
            );
          })}
        </div>
        <p className="font-mono text-xs text-ink-faint" role="status" aria-live="polite">
          Showing {filtered.length} of {guides.length} walkthroughs
        </p>
      </div>

      <ul className="grid gap-px border border-border-subtle bg-border-subtle">
        {filtered.map((guide, index) => {
          const isRecommended = guide.slug === "data-operations";
          const nextTitle = guide.next_guide_slug
            ? titleBySlug.get(guide.next_guide_slug)
            : undefined;
          return (
            <li key={guide.slug} className="bg-surface">
              <Link
                href={`/agents/guides/${guide.slug}`}
                className="group block p-5 transition hover:bg-accent-wash/40 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-accent sm:p-6"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span
                      aria-hidden="true"
                      className="brand-decoration font-mono text-[11px] tabular-nums text-ink-faint"
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <h2 className="text-lg font-semibold text-ink transition group-hover:text-accent">
                      {guide.title}
                    </h2>
                    {isRecommended && (
                      <span className="border border-ok/40 bg-ok/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ok">
                        Start here
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-xs whitespace-nowrap text-ink-faint">
                    {guide.estimated_minutes}m · {guide.step_count} steps · verified{" "}
                    {guide.last_verified}
                    {guide.revised ? ` · revised ${guide.revised}` : ""}
                  </span>
                </div>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted">{guide.subtitle}</p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {guide.audiences.map((audience) => (
                      <span
                        key={audience}
                        className="border border-border-subtle bg-surface-subtle px-2 py-0.5 text-[10px] uppercase tracking-wider text-ink-muted"
                      >
                        {AUDIENCE_LABELS[audience]}
                      </span>
                    ))}
                  </div>
                  {nextTitle && (
                    <span className="text-xs text-ink-faint">
                      Next: <span className="text-ink-muted">{nextTitle}</span> →
                    </span>
                  )}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
