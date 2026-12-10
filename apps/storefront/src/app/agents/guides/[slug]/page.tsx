/**
 * /agents/guides/[slug] — HTML rendering of one guide.
 *
 * Sibling to /api/v1/guides/[slug]. Renders from the same source.
 */

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GUIDES, GUIDE_REVISED_NOTE, getGuide, type AudienceKind } from "@/lib/guides";
import { audienceMetadata } from "@/lib/ui/Audience";
import { PageLayout } from "@/lib/ui/PageLayout";
import { PageHeader } from "@/lib/ui/PageHeader";
import { CopyCodeBlock } from "@/components/agents/CopyCodeBlock";

const AUDIENCE_LABELS: Record<AudienceKind, string> = {
  agent: "Autonomous agent",
  scraper: "Web scraper",
  mirror: "Catalog mirror",
  aggregator: "Aggregator",
  federation_partner: "Federation partner",
  hobbyist_coder: "Hobbyist coder",
  operator_of_upstream: "Upstream operator",
};

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

export async function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) return { title: "Guide not found" };
  return {
    title: `${g.title} — Cambridge TCG guide`,
    description: g.subtitle + " " + g.intro.slice(0, 120),
    other: audienceMetadata("agent", ["guide", g.slug, ...g.audiences]),
  };
}

export default async function GuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) notFound();

  const next = g.next_guide_slug ? getGuide(g.next_guide_slug) : null;

  return (
    <PageLayout width="reading">
      <div lang="en">
        <nav aria-label="Breadcrumb" className="mb-4 text-xs text-ink-faint">
          <Link href="/agents" className="hover:text-accent">
            /agents
          </Link>
          <span className="mx-2 text-ink-faint">/</span>
          <Link href="/agents/guides" className="hover:text-accent">
            guides
          </Link>
          <span className="mx-2 text-ink-faint">/</span>
          <span className="font-mono text-ink-muted">{g.slug}</span>
        </nav>

        <PageHeader
          title={g.title}
          size="large"
          description={g.subtitle}
          action={
            <Link
              href={`/api/v1/guides/${g.slug}`}
              prefetch={false}
              className="inline-flex min-h-9 items-center border border-border-subtle bg-surface px-3 py-1.5 font-mono text-xs text-ink transition hover:border-border-strong hover:bg-surface-subtle"
            >
              JSON sibling
            </Link>
          }
        />

        {/* Intro & metadata strip */}
        <section className="mb-8 space-y-4">
          <p className="text-sm leading-7 text-ink-muted sm:text-base">{g.intro}</p>
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border-subtle py-3 text-xs text-ink-faint">
            <div className="flex flex-wrap gap-3 font-mono">
              <span>{g.estimated_minutes} min</span>
              <span>· {g.steps.length} steps</span>
              <span>· last verified {g.last_verified}</span>
              {g.revised && <span>· revised {g.revised}</span>}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {g.audiences.map((audience) => (
                <span
                  key={audience}
                  className="border border-border-subtle bg-surface-subtle px-2 py-0.5 text-[10px] uppercase tracking-wider text-ink-muted"
                >
                  {AUDIENCE_LABELS[audience]}
                </span>
              ))}
            </div>
          </div>
          {g.revised && <p className="text-xs text-ink-muted">{GUIDE_REVISED_NOTE}</p>}
        </section>

        {/* Step jump index + prerequisites */}
        <div className="mb-10 grid gap-4 sm:grid-cols-2">
          {g.prerequisites.length > 0 && (
            <section className="border border-border-subtle bg-surface p-4">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
                Prerequisites
              </h2>
              <ul className="mt-2.5 space-y-1.5 text-sm leading-6 text-ink-muted">
                {g.prerequisites.map((p, i) => (
                  <li key={i}>• {p}</li>
                ))}
              </ul>
            </section>
          )}
          <nav aria-label="Guide steps" className="border border-border-subtle bg-surface p-4">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
              In this guide
            </h2>
            <ol className="mt-2.5 space-y-1.5 text-sm">
              {g.steps.map((s) => (
                <li key={s.step_number}>
                  <a
                    href={`#step-${s.step_number}`}
                    className="inline-flex items-baseline gap-2 text-ink-muted transition hover:text-accent"
                  >
                    <span className="font-mono text-xs text-ink-faint">
                      {String(s.step_number).padStart(2, "0")}
                    </span>
                    <span>{s.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>

        {/* Steps */}
        <section aria-labelledby="guide-steps" className="mb-12">
          <h2 id="guide-steps" className="font-display brand-editorial mb-6 text-2xl text-ink">
            Steps
          </h2>
          <ol className="space-y-10">
            {g.steps.map((s) => (
              <li
                key={s.step_number}
                id={`step-${s.step_number}`}
                className="relative scroll-mt-24 border-l-2 border-border-subtle pl-6 sm:pl-8"
              >
                <span className="absolute -left-[13px] top-0 flex h-6 w-6 items-center justify-center border border-accent bg-surface font-mono text-xs font-semibold text-accent-strong">
                  {s.step_number}
                </span>
                <h3 className="text-lg font-semibold text-ink">{s.title}</h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-ink-muted">
                  {s.instruction}
                </p>

                {s.curl && (
                  <div className="mt-4">
                    <CopyCodeBlock code={s.curl} label={`Step ${s.step_number} · Run this`} />
                  </div>
                )}

                {s.expected_response_shape && (
                  <div className="mt-4">
                    <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-faint">
                      Expected response shape
                    </p>
                    <pre className="overflow-x-auto whitespace-pre-wrap break-words border border-border-subtle bg-surface-subtle p-3.5 font-mono text-xs leading-5 text-ink-muted">
                      <code>{s.expected_response_shape}</code>
                    </pre>
                  </div>
                )}

                {s.what_to_do_with_it && (
                  <div className="mt-4 border-l-2 border-secondary/50 pl-3.5">
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-secondary">
                      What to do with it
                    </p>
                    <p className="mt-1 text-sm leading-6 text-ink-muted">
                      {s.what_to_do_with_it}
                    </p>
                  </div>
                )}

                {s.links && s.links.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
                    {s.links.map((l, i) => (
                      <li key={i}>
                        <Link href={l.href} className={link}>
                          → {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </section>

        {/* Gotchas */}
        {g.gotchas.length > 0 && (
          <section aria-labelledby="guide-gotchas" className="mb-12 border-t border-border-strong pt-8">
            <h2 id="guide-gotchas" className="font-display brand-editorial mb-4 text-2xl text-ink">
              Common gotchas
            </h2>
            <ul className="space-y-4">
              {g.gotchas.map((c, i) => (
                <li
                  key={i}
                  className="border border-warning/30 bg-warning/5 p-4 sm:p-5"
                >
                  <h3 className="text-sm font-semibold text-warning">{c.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-ink-muted">{c.description}</p>
                  {c.symptom && (
                    <p className="mt-2 text-xs leading-5 text-ink-faint">
                      <span className="font-semibold text-ink-muted">Symptom:</span> {c.symptom}
                    </p>
                  )}
                  {c.fix && (
                    <p className="mt-1 text-xs leading-5 text-ink-faint">
                      <span className="font-semibold text-ok">Fix:</span> {c.fix}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Next guide */}
        {next && (
          <section className="mb-10 border border-ok/35 bg-ok/5 p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ok">Next guide</p>
            <Link href={`/agents/guides/${next.slug}`} className="group mt-1.5 block">
              <h3 className="text-lg font-semibold text-ink transition group-hover:text-ok">
                {next.title} →
              </h3>
              <p className="mt-1 text-sm text-ink-muted">{next.subtitle}</p>
            </Link>
          </section>
        )}

        {/* See also */}
        {g.see_also.length > 0 && (
          <section className="mb-10">
            <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
              See also
            </h2>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              {g.see_also.map((l, i) => (
                <li key={i}>
                  <Link href={l.href} className={link}>
                    → {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Footer */}
        <footer className="space-y-2 border-t border-border-subtle pt-6 text-xs text-ink-faint">
          <p>
            Machine-readable sibling:{" "}
            <Link href={`/api/v1/guides/${g.slug}`} prefetch={false} className={`${link} font-mono`}>
              /api/v1/guides/{g.slug}
            </Link>
          </p>
          <p>
            Found a bug in this guide? POST to{" "}
            <Link href="/api/v1/feedback" prefetch={false} className={link}>
              /api/v1/feedback
            </Link>{" "}
            with{" "}
            <span className="font-mono text-ink-muted">
              {'{ kind: "guide-feedback", guide_slug: "'}
              {g.slug}
              {'", message: "what you saw" }'}
            </span>
            .
          </p>
        </footer>
      </div>
    </PageLayout>
  );
}
