import type { Metadata } from "next";
import Link from "next/link";
import { topicShareCard } from "@/lib/share-card";
import { JsonLd } from "@/components/site/JsonLd";
import { DrawOddsCalculator } from "@/components/tools/DrawOddsCalculator";
import { DataPlatformCtaStrip } from "@/components/tools/DataPlatformCtaStrip";

export const metadata: Metadata = {
  title: "TCG Hypergeometric Draw, Mulligan & Prize Calculator — One Piece, Pokémon, MTG, Lorcana | Cambridge TCG",
  description:
    "Exact hypergeometric opening-hand, mulligan, turn-by-turn, prize-card, and 2-group combo probability calculator built for real TCG rules: One Piece full-hand mulligan, Pokémon 6-prize risk, MTG London mulligan, Lorcana selective alter, and Yu-Gi-Oh!.",
  keywords: [
    "one piece tcg mulligan calculator",
    "pokemon prize card probability calculator",
    "lorcana alter mulligan odds calculator",
    "tcg hypergeometric calculator",
    "mtg london mulligan probability calculator",
    "yugioh opening hand combo calculator",
  ],
  openGraph: {
    title: "Game-Aware TCG Hypergeometric Draw & Mulligan Calculator — Cambridge TCG",
    description:
      "Exact opening-hand, mulligan, Pokémon prize-risk, and 2-card combo probabilities tailored to One Piece, Pokémon, Magic, Lorcana, and Yu-Gi-Oh!.",
    type: "website",
    siteName: "Cambridge TCG",
    images: [
      topicShareCard(
        "tool-play-odds",
        "Cambridge TCG Game-Aware Hypergeometric Draw, Mulligan & Pokémon 6-Prize Odds Calculator",
      ),
    ],
  },
  alternates: { canonical: "https://cambridgetcg.com/play/odds" },
};

export default function PlayDrawOddsPage() {
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://cambridgetcg.com" },
      { "@type": "ListItem", position: 2, name: "Play", item: "https://cambridgetcg.com/play" },
      {
        "@type": "ListItem",
        position: 3,
        name: "Draw & Mulligan Odds",
        item: "https://cambridgetcg.com/play/odds",
      },
    ],
  };

  return (
    <main className="min-h-screen bg-page text-ink">
      <JsonLd data={breadcrumbJsonLd} />

      <section className="tech-grid-bg border-b border-border-subtle">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
          <nav aria-label="Breadcrumb" className="mb-5 font-mono text-xs text-ink-faint">
            <Link href="/play" className="hover:text-accent">
              ← play lobby
            </Link>
            <span className="mx-2">/</span>
            <Link href="/tools" className="hover:text-accent">
              all market tools
            </Link>
          </nav>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">
            Deckbuilding Math · Exact Hypergeometric &amp; Bivariate Combo Engine
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            TCG Opening-Hand, Mulligan &amp; Prize Odds Calculator
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-ink-muted">
            Generic hypergeometric calculators ignore how card games actually start. Model One
            Piece&apos;s full-hand redraw, Pokémon&apos;s 6-card prize risk (chance your 1-of ACE
            SPEC is prized), MTG&apos;s London Mulligan, Lorcana&apos;s selective alter, and exact
            two-card opening combos.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-8 space-y-10">
        <DrawOddsCalculator />

        <section className="grid gap-4 border-t border-border-subtle pt-8 sm:grid-cols-3 text-xs text-ink-muted">
          <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-1">
            <h2 className="font-semibold text-sm text-ink">Why Lorcana Alter beats full mulligans</h2>
            <p className="leading-relaxed">
              Because Lorcana lets you keep hits and draw fresh replacements from the remaining 53
              cards without reshuffling the misses back in, altering all 7 cards for a 1-hit target
              gives the exact same odds as seeing 14 distinct cards.
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-1">
            <h2 className="font-semibold text-sm text-ink">Pokémon Prize Math</h2>
            <p className="leading-relaxed">
              A 1-of card in a 60-card deck lands in your 6 Prize Cards exactly 10.0% of games.
              Running 2 copies drops the chance of prizing *all* copies to 0.85%.
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-1">
            <h2 className="font-semibold text-sm text-ink">Check legality &amp; banlists</h2>
            <p className="leading-relaxed">
              Verify copy limits and current banned/restricted cards in{" "}
              <Link href="/play/deck-check" className="text-accent underline underline-offset-4">
                Deck Checker
              </Link>{" "}
              and{" "}
              <Link href="/play/banlist" className="text-accent underline underline-offset-4">
                Banlist Reference →
              </Link>
            </p>
          </div>
        </section>

        <DataPlatformCtaStrip context="draw-odds" />
      </div>
    </main>
  );
}
