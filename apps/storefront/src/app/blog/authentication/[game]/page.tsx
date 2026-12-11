import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageLayout } from "@/lib/ui/PageLayout";
import { Audience, audienceMetadata } from "@/lib/ui/Audience";
import { Provenance } from "@/lib/ui/Provenance";
import { JsonLd } from "@/components/site/JsonLd";
import { SHARE_CARD } from "@/lib/share-card";
import {
  AUTHENTICATION_MANUALS,
  getAuthenticationManual,
  getBlogArticleBySlug,
  getBoosterSetBySlug,
} from "@/lib/blog";
import { ForensicDiagram } from "@/components/blog/ForensicDiagrams";
import { FakeCheckWorkbench } from "@/components/blog/FakeCheckWorkbench";

interface Props {
  params: Promise<{ game: string }>;
}

export function generateStaticParams() {
  return AUTHENTICATION_MANUALS.map((m) => ({ game: m.gameSlug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { game } = await params;
  const manual = getAuthenticationManual(game);
  if (!manual) return { title: "Authentication Manual Not Found — Cambridge TCG" };

  return {
    title: `${manual.headline} | Cambridge TCG`,
    description: manual.summary,
    openGraph: {
      title: manual.headline,
      description: manual.summary,
      type: "article",
      siteName: "Cambridge TCG",
      images: [SHARE_CARD],
    },
    alternates: { canonical: `https://cambridgetcg.com/blog/authentication/${manual.gameSlug}` },
    other: audienceMetadata("consumer", ["blog", "authentication", manual.gameSlug]),
  };
}

export default async function GameAuthenticationManualPage({ params }: Props) {
  const { game } = await params;
  const manual = getAuthenticationManual(game);
  if (!manual) notFound();

  const relatedSets = manual.relatedSetSlugs
    .map((s) => getBoosterSetBySlug(s))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  const relatedArticles = manual.relatedArticleSlugs
    .map((s) => getBlogArticleBySlug(s))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const faqJsonLd =
    manual.faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: manual.faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: { "@type": "Answer", text: faq.answer },
          })),
        }
      : null;

  return (
    <PageLayout width="wide" className="space-y-10">
      {faqJsonLd && <JsonLd data={faqJsonLd} />}
      <Audience kind="consumer" contexts={["blog", "authentication", manual.gameSlug]} />

      <header className="space-y-4 border-b border-border-subtle pb-8">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-wider">
          <Link href="/blog/authentication" className="text-ink-faint hover:text-accent">
            ← All Authentication Manuals
          </Link>
          <span aria-hidden="true" className="text-ink-faint">
            /
          </span>
          <span className="rounded border border-border-subtle bg-surface px-2.5 py-0.5 text-accent">
            {manual.gameName}
          </span>
          <span className="text-ink-faint">{manual.publisher}</span>
        </div>

        <h1 className="brand-editorial text-3xl text-ink sm:text-4xl">{manual.headline}</h1>
        <p className="max-w-3xl text-base leading-relaxed text-ink-muted">{manual.summary}</p>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <Provenance
            kind="snapshot"
            by={`Non-destructive forensic manual · reviewed ${manual.reviewedOn}`}
          />
          <div className="flex flex-wrap gap-2">
            <a
              href="#triage-workbench"
              className="inline-flex min-h-11 items-center rounded-lg bg-highlight px-4 py-2 font-mono text-xs font-semibold text-ink-on-highlight hover:opacity-90"
            >
              Run Interactive {manual.gameName} Checklist ↓
            </a>
            <Link
              href={`/blog/studio?mode=fake-check&target=${manual.gameSlug}`}
              className="inline-flex min-h-11 items-center rounded-lg border border-accent bg-accent-wash px-4 py-2 font-mono text-xs font-semibold text-accent"
            >
              Export Fake-Check Card →
            </Link>
          </div>
        </div>
      </header>

      {/* Physical Baseline Specs */}
      <section aria-labelledby="baseline-heading" className="space-y-4">
        <h2
          id="baseline-heading"
          className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent"
        >
          PHYSICAL BASELINE SPECIFICATIONS
        </h2>
        <dl className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-border-subtle bg-surface p-4">
            <dt className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">
              Card Dimensions
            </dt>
            <dd className="mt-1.5 text-sm font-medium leading-6 text-ink">
              {manual.cardDimensions}
            </dd>
          </div>
          <div className="rounded-xl border border-border-subtle bg-surface p-4">
            <dt className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">
              Typical Weight (0.01g scale)
            </dt>
            <dd className="mt-1.5 text-sm font-medium leading-6 text-ink">
              {manual.typicalWeight}
            </dd>
          </div>
          <div className="rounded-xl border border-border-subtle bg-surface p-4">
            <dt className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">
              Cardstock Core Architecture
            </dt>
            <dd className="mt-1.5 text-sm font-medium leading-6 text-ink">{manual.coreLayer}</dd>
          </div>
        </dl>

        <div className="rounded-xl border border-warning/50 bg-surface-subtle p-4 space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-warning">
            Highest-Risk Counterfeit Targets in {manual.gameName}
          </p>
          <ul className="flex flex-wrap gap-2 text-xs text-ink">
            {manual.topCounterfeitTargets.map((target) => (
              <li
                key={target}
                className="rounded-md border border-border-subtle bg-page px-2.5 py-1"
              >
                {target}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Primary Forensic Diagram */}
      <ForensicDiagram kind={manual.primaryDiagram} />

      {/* Detailed Forensic Checks */}
      <section aria-labelledby="checks-heading" className="space-y-5">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            STEP-BY-STEP NON-DESTRUCTIVE CHECKS ({manual.checks.length})
          </p>
          <h2 id="checks-heading" className="brand-editorial mt-1 text-2xl text-ink">
            Genuine signatures vs counterfeit tells
          </h2>
        </div>

        <div className="space-y-4">
          {manual.checks.map((check, idx) => (
            <article
              key={check.id}
              className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider">
                  <span className="text-ink-faint">{String(idx + 1).padStart(2, "0")}</span>
                  <span className="rounded border border-border-subtle bg-page px-2 py-0.5 text-accent">
                    {check.tool}
                  </span>
                  <span className="rounded border border-border-subtle bg-page px-2 py-0.5 text-ink-muted">
                    {check.category}
                  </span>
                </div>
                <span
                  className={`rounded border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
                    check.severity === "decisive"
                      ? "border-warning/60 text-warning"
                      : "border-border-subtle text-ink-muted"
                  }`}
                >
                  {check.severity} signal
                </span>
              </div>

              <h3 className="font-display text-xl font-semibold text-ink">{check.title}</h3>
              <p className="text-sm leading-6 text-ink-muted">
                <strong className="text-ink">How to inspect:</strong> {check.howToInspect}
              </p>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-lg border border-ok/40 bg-page p-4 space-y-1">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ok">
                    ✓ Genuine Signature
                  </p>
                  <p className="text-sm leading-6 text-ink">{check.genuineSignature}</p>
                </div>
                <div className="rounded-lg border border-warning/50 bg-page p-4 space-y-1">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-warning">
                    ! Counterfeit Tell
                  </p>
                  <p className="text-sm leading-6 text-ink">{check.counterfeitTell}</p>
                </div>
              </div>

              <p className="rounded-lg border border-border-subtle bg-surface-subtle px-4 py-2.5 text-xs leading-5 text-ink-muted">
                <strong className="text-accent">False-Positive Guard:</strong>{" "}
                {check.falsePositiveCaveat}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Era & Regional Print Caveats */}
      <section className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-6 space-y-3">
        <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          ERA &amp; REGIONAL PRINT CAVEATS (AVOID FALSE POSITIVES)
        </h2>
        <ul className="space-y-2 text-sm leading-6 text-ink-muted">
          {manual.eraAndRegionalNotes.map((note) => (
            <li key={note.slice(0, 48)} className="flex gap-2.5">
              <span className="text-accent" aria-hidden="true">
                ▸
              </span>
              <span>{note}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Game-Preloaded Interactive Checklist */}
      <FakeCheckWorkbench initialMode="raw-card" initialGameSlug={manual.gameSlug} />

      {/* FAQs & Cross-Links */}
      {manual.faqs.length > 0 && (
        <section className="space-y-3 border-t border-border-subtle pt-8">
          <h2 className="font-display text-xl font-semibold text-ink">
            {manual.gameName} Authentication FAQs
          </h2>
          <dl className="space-y-3">
            {manual.faqs.map((faq) => (
              <div key={faq.question} className="rounded-lg border border-border-subtle bg-surface p-4">
                <dt className="text-sm font-semibold text-ink">{faq.question}</dt>
                <dd className="mt-1.5 text-sm leading-6 text-ink-muted">{faq.answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {(relatedSets.length > 0 || relatedArticles.length > 0) && (
        <section className="space-y-3 border-t border-border-subtle pt-8">
          <h2 className="font-display text-xl font-semibold text-ink">Related Dossiers &amp; Guides</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {relatedSets.map((set) => (
              <Link
                key={set.slug}
                href={`/blog/sets/${set.slug}`}
                className="rounded-lg border border-border-subtle bg-surface p-4 hover:border-accent"
              >
                <p className="font-mono text-[10px] uppercase text-accent">SET DOSSIER</p>
                <p className="mt-1 text-sm font-semibold text-ink">{set.title}</p>
              </Link>
            ))}
            {relatedArticles.map((art) => (
              <Link
                key={art.slug}
                href={`/blog/${art.slug}`}
                className="rounded-lg border border-border-subtle bg-surface p-4 hover:border-accent"
              >
                <p className="font-mono text-[10px] uppercase text-secondary">{art.categoryLabel}</p>
                <p className="mt-1 text-sm font-semibold text-ink">{art.title}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </PageLayout>
  );
}
