import type { Metadata } from "next";
import Link from "next/link";
import { topicShareCard } from "@/lib/share-card";
import { JsonLd } from "@/components/site/JsonLd";
import { fetchRates } from "@/lib/fx/rates";
import { GradingRoiCalculator } from "@/components/tools/GradingRoiCalculator";
import { DataPlatformCtaStrip } from "@/components/tools/DataPlatformCtaStrip";
import { GRADING_PRESETS_AS_OF } from "@/lib/calculators/grading-roi";

export const metadata: Metadata = {
  title: "Card Grading Breakeven & Expected Value (ROI) Calculator — CGC UK, PSA, BGS | Cambridge TCG",
  description:
    "Should you grade a trading card or sell it raw? Calculate expected net profit, opportunity cost vs selling raw today, and the exact Gem-10 hit rate needed to break even across CGC UK (London), PSA, BGS, ACE, and custom grading tiers.",
  keywords: [
    "is it worth grading pokemon cards calculator",
    "psa grading roi calculator",
    "cgc uk grading cost calculator",
    "grading breakeven gem rate calculator",
    "should i grade my one piece card",
  ],
  openGraph: {
    title: "Card Grading Breakeven & Expected Value Calculator — Cambridge TCG",
    description:
      "Solve the exact Gem-10 probability needed for slab grading to beat selling your card raw today — with CGC UK, PSA, and custom presets.",
    type: "website",
    siteName: "Cambridge TCG",
    images: [
      topicShareCard(
        "tool-grading-roi",
        "Cambridge TCG Grading Breakeven & Expected Value Calculator with CGC UK London and PSA presets",
      ),
    ],
  },
  alternates: { canonical: "https://cambridgetcg.com/tools/grading-roi" },
};

export default async function GradingRoiPage() {
  const fxRates = await fetchRates();

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://cambridgetcg.com" },
      { "@type": "ListItem", position: 2, name: "Tools", item: "https://cambridgetcg.com/tools" },
      {
        "@type": "ListItem",
        position: 3,
        name: "Grading Breakeven & EV Calculator",
        item: "https://cambridgetcg.com/tools/grading-roi",
      },
    ],
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "When is it mathematically worth grading a trading card?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Grading only beats selling raw when your realistic probability of scoring a top grade (10), weighted against the lower payouts of a 9 or 8, covers the grading fee, round-trip postage/insurance, and marketplace selling fees. As a quick sanity check, a Grade 10 usually needs to sell for at least 3× the total grading overhead.",
        },
      },
      {
        "@type": "Question",
        name: "How do I estimate my card's chance of getting a 10?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Inspect front and back centering, corners, surface whitening, and print lines before submitting. PSA's published 10 standard requires roughly 55/45 or better front centering; you can measure opposing borders manually using Cambridge TCG's free condition checklist.",
        },
      },
    ],
  };

  return (
    <main className="min-h-screen bg-page text-ink">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={faqJsonLd} />

      <section className="tech-grid-bg border-b border-border-subtle">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
          <nav aria-label="Breadcrumb" className="mb-5 font-mono text-xs text-ink-faint">
            <Link href="/tools" className="hover:text-accent">
              ← all tools
            </Link>
            <span className="mx-2">/</span>
            <Link href="/guides/condition/checklist" className="hover:text-accent">
              condition &amp; centering checklist
            </Link>
          </nav>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">
            Grading Decision Math · Presets Checked {GRADING_PRESETS_AS_OF}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            Card Grading Breakeven &amp; Expected Value Calculator
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-ink-muted">
            Never grade on hope alone. Enter your raw value, grading &amp; postage overhead,
            expected 10 / 9 / ≤8 prices, and honest condition odds to see both your expected edge
            over selling raw today and the exact Gem-10 hit rate required to break even.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-8 space-y-10">
        <GradingRoiCalculator fxRates={fxRates} />

        <section className="grid gap-4 border-t border-border-subtle pt-8 sm:grid-cols-2 text-xs text-ink-muted">
          <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-1.5">
            <h2 className="font-semibold text-sm text-ink">Measure centering before you submit</h2>
            <p className="leading-relaxed">
              Centering and face whitening are the two quietest 10-killers. Measure opposing
              borders with{" "}
              <Link
                href="/guides/condition/checklist"
                className="text-accent underline underline-offset-4"
              >
                the manual condition &amp; centering worksheet →
              </Link>
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-1.5">
            <h2 className="font-semibold text-sm text-ink">Compare CGC UK, PSA, BGS &amp; ARS</h2>
            <p className="leading-relaxed">
              Review turnaround trade-offs, UK London domestic grading, and customs handling in{" "}
              <Link
                href="/guides/buying#grading"
                className="text-accent underline underline-offset-4"
              >
                the buying guide&apos;s grading section →
              </Link>
            </p>
          </div>
        </section>

        <DataPlatformCtaStrip context="grading" />
      </div>
    </main>
  );
}
