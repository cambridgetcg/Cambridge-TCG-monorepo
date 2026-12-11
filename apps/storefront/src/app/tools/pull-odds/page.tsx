import type { Metadata } from "next";
import Link from "next/link";
import { topicShareCard } from "@/lib/share-card";
import { JsonLd } from "@/components/site/JsonLd";
import { PullOddsCalculator } from "@/components/tools/PullOddsCalculator";
import { DataPlatformCtaStrip } from "@/components/tools/DataPlatformCtaStrip";
import { PULL_ODDS_AS_OF } from "@/lib/calculators/pull-odds";

export const metadata: Metadata = {
  title: "TCG Pull-Rate & Box-Odds Calculator (13 Games) | Cambridge TCG",
  description:
    "Calculate your real binomial odds of pulling chase cards across packs, booster boxes, and cases in One Piece, Pokémon, Magic, Flesh and Blood, Lorcana, Yu-Gi-Oh!, and 7 more TCGs. Honest confidence ranges, 50%/90% box milestones, and shareable SVG/PNG result cards.",
  keywords: [
    "tcg pull rate calculator",
    "one piece manga rare odds calculator",
    "pokemon sir pull rate calculator",
    "lorcana enchanted odds calculator",
    "booster box hit probability calculator",
  ],
  openGraph: {
    title: "TCG Pull-Rate & Box-Odds Calculator — Cambridge TCG",
    description:
      "Binomial chase-card probability calculator across 13 audited card games — showing honest conservative-to-optimistic bands where publishers hide odds.",
    type: "website",
    siteName: "Cambridge TCG",
    images: [
      topicShareCard(
        "tool-pull-odds",
        "Cambridge TCG Pull-Rate & Box-Odds Calculator — Binomial probability curve across 13 audited card games",
      ),
    ],
  },
  alternates: { canonical: "https://cambridgetcg.com/tools/pull-odds" },
};

export default function PullOddsToolPage() {
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://cambridgetcg.com" },
      { "@type": "ListItem", position: 2, name: "Tools", item: "https://cambridgetcg.com/tools" },
      {
        "@type": "ListItem",
        position: 3,
        name: "Pull-Rate & Box-Odds Calculator",
        item: "https://cambridgetcg.com/tools/pull-odds",
      },
    ],
  };

  const appJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Cambridge TCG Pull-Rate & Box-Odds Calculator",
    url: "https://cambridgetcg.com/tools/pull-odds",
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "GBP" },
  };

  return (
    <main className="min-h-screen bg-page text-ink">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={appJsonLd} />

      <section className="tech-grid-bg border-b border-border-subtle">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
          <nav aria-label="Breadcrumb" className="mb-5 font-mono text-xs text-ink-faint">
            <Link href="/tools" className="hover:text-accent">
              ← all tools
            </Link>
            <span className="mx-2">/</span>
            <Link href="/pulls" className="hover:text-accent">
              the odds room
            </Link>
            <span className="mx-2">/</span>
            <Link href="/blog/sets" className="hover:text-accent">
              booster set hit dossiers
            </Link>
          </nav>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">
            Odds Intelligence · 13 Games · Snapshot {PULL_ODDS_AS_OF}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            Pull-Rate &amp; Chase-Card Odds Calculator
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-ink-muted">
            Know the real odds before you rip a box. Where publishers disclose collation tables
            (Magic, Flesh and Blood), we use official rates; where publishers hide probabilities
            (Bandai, Pokémon, Ravensburger), we preserve the honest community range instead of
            averaging disagreement away.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-8 space-y-10">
        <PullOddsCalculator />

        <section className="grid gap-4 border-t border-border-subtle pt-8 sm:grid-cols-3 text-xs text-ink-muted">
          <div className="rounded-lg border border-border-subtle bg-surface p-4">
            <h2 className="font-semibold text-sm text-ink mb-1">Why 1-in-100 is not 100% in 100 packs</h2>
            <p className="leading-relaxed">
              Under independent draws, opening 100 packs at a 1-in-100 rate gives a 63.4% chance of
              at least one hit — and a 36.6% chance of pulling zero. Reaching 90% odds takes 230
              packs.
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface p-4">
            <h2 className="font-semibold text-sm text-ink mb-1">Specific chase vs any tier hit</h2>
            <p className="leading-relaxed">
              Use &ldquo;Distinct cards in tier&rdquo; when hunting one exact artwork (for example,
              1 specific Admiral Manga Rare out of 3 in OP-16, or 1 specific Illustration Rare out
              of ~13 in a Pokémon set).
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface p-4">
            <h2 className="font-semibold text-sm text-ink mb-1">Full 13-game disclosure audit</h2>
            <p className="leading-relaxed">
              Want full pack anatomy, god packs, and publisher source links? Read{" "}
              <Link href="/pulls" className="text-accent underline underline-offset-4">
                the complete 13-game odds room →
              </Link>
            </p>
          </div>
        </section>

        <DataPlatformCtaStrip context="pull-odds" />
      </div>
    </main>
  );
}
