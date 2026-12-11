import type { Metadata } from "next";
import Link from "next/link";
import { SHARE_CARD } from "@/lib/share-card";
import { JsonLd } from "@/components/site/JsonLd";
import { DataPlatformCtaStrip } from "@/components/tools/DataPlatformCtaStrip";

export const metadata: Metadata = {
  title: "TCG Market Tools & Calculators — Pull Odds, Japan Import, Seller Margin, Grading ROI | Cambridge TCG",
  description:
    "Free browser-local calculators for trading card collectors, cross-border buyers, vendors, and competitive players: pull-rate probability, Japan/US to UK/EU import cost with live ECB FX, seller fee margins, card-show buylist quotes, grading breakeven EV, and hypergeometric draw odds.",
  keywords: [
    "tcg calculators",
    "one piece pull rate calculator",
    "japan card import vat calculator uk",
    "cardmarket ebay seller fee calculator",
    "tcg grading roi calculator",
    "tcg hypergeometric mulligan calculator",
  ],
  openGraph: {
    title: "TCG Market Tools & Calculators — Cambridge TCG",
    description:
      "Honest, math-first tools for every participant in the trading card market — with live ECB FX, dated provenance, and 1-click shareable SVG/PNG result cards.",
    type: "website",
    siteName: "Cambridge TCG",
    images: [SHARE_CARD],
  },
  alternates: { canonical: "https://cambridgetcg.com/tools" },
};

const TIER_ONE_TOOLS = [
  {
    num: "01",
    audience: "Collectors & Pack Rippers",
    title: "Pull-Rate & Chase-Card Odds Calculator",
    href: "/tools/pull-odds",
    badge: "13 Audited Games",
    description:
      "Calculate exact binomial odds across packs, boxes, and cases using Cambridge TCG's audited 13-game pull snapshot — preserving honest source ranges where publishers hide rates.",
    highlights: ["50% & 90% box milestones", "Specific chase card pool divider", "Shareable 16:9 SVG/PNG card"],
  },
  {
    num: "02",
    audience: "UK / EU ↔ Japan / US Buyers",
    title: "Cross-Border Landed Card Import Calculator",
    href: "/tools/import-calculator",
    badge: "Live ECB FX",
    description:
      "Compute true door-to-door landed cost from Japan (CardRush via proxy) or the US into the UK or EU: live ECB exchange rates, proxy fees, EMS shipping, £135/€150 duty tests, 20% VAT, and per-card consolidation math.",
    highlights: ["Remambo & custom proxy presets", "UK £135 & EU €150 duty check", "Per-card consolidation savings"],
  },
  {
    num: "03",
    audience: "LGS, Show Vendors & Sellers",
    title: "Seller Fee Comparator & Card-Show Buylist Desk",
    href: "/tools/seller-margin",
    badge: "7 Channels + Buylist",
    description:
      "Compare net payout, fees, profit, and ROI across Cardmarket (€100 fee cap enforced), eBay, TCGplayer, Whatnot, and in-person card shows — plus a fast multi-card cash/trade buylist desk with condition step-downs.",
    highlights: ["Cardmarket €100 cap enforced", "Multi-card cash/trade desk", "NM/LP/MP/HP/DMG multipliers"],
  },
  {
    num: "04",
    audience: "Slab Submitters & Graders",
    title: "Grading Breakeven & Expected Value Calculator",
    href: "/tools/grading-roi",
    badge: "CGC UK · PSA · Custom",
    description:
      "Solve the exact Gem-10 hit rate required to beat selling a card raw today. Includes verified CGC UK London and PSA Regular presets, live FX conversion, selling fees, and customizable 10 / 9 / ≤8 odds.",
    highlights: ["Exact breakeven 10% rate", "Edge vs selling raw today", "3× overhead sanity check"],
  },
  {
    num: "05",
    audience: "Competitive Players & Deckbuilders",
    title: "Game-Aware Hypergeometric Draw & Mulligan Odds",
    href: "/play/odds",
    badge: "One Piece · Pokémon · MTG · Lorcana",
    description:
      "Exact opening-hand, turn-by-turn, and 2-group combo probabilities tailored to real game rules: One Piece full-hand mulligan, Pokémon 6-prize risk, MTG London mulligan, and Lorcana selective alter.",
    highlights: ["Pokémon prized-out probability", "Lorcana selective alter math", "2-group bivariate combo check"],
  },
] as const;

const COMPANION_TOOLS = [
  {
    title: "Card Condition Checklist & Centering Ratios",
    href: "/guides/condition/checklist",
    detail: "Printable manual inspection worksheet with front/back border ratio arithmetic.",
  },
  {
    title: "CTCG-SKU-v1 Identifier Validator",
    href: "/standards/validator",
    detail: "Validate canonical GAME-SET-NUM-LANG-VAR card identifier syntax.",
  },
  {
    title: "TCG Infographics & Export Studio",
    href: "/infographics",
    detail: "Export publication-ready SVG & PNG charts in 16:9, 4:5, and 9:16.",
  },
  {
    title: "Deck Legality Checker & Banlist",
    href: "/play/deck-check",
    detail: "Verify deck counts and format legality alongside live banlist references.",
  },
] as const;

export default function ToolsHubPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Cambridge TCG Market Tools & Calculators",
    url: "https://cambridgetcg.com/tools",
    description:
      "Free browser-local calculators for trading card pull odds, Japan/US import VAT & landed cost, multi-channel seller margins, card-show buylist quotes, grading breakeven EV, and hypergeometric draw probabilities.",
  };

  return (
    <main className="min-h-screen bg-page text-ink">
      <JsonLd data={jsonLd} />

      <section className="tech-grid-bg border-b border-border-subtle">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-accent">
            Cambridge TCG · Market Utility Terminal
          </p>
          <h1 className="mt-3 font-display text-3xl sm:text-5xl font-semibold tracking-tight text-ink">
            Tools for every seat at the table.
          </h1>
          <p className="mt-4 max-w-2xl text-base sm:text-lg leading-relaxed text-ink-muted">
            Math-first, browser-local calculators for collectors, cross-border buyers, show
            vendors, graders, and competitive players. Every preset carries its source date, every
            assumption is editable, and every tool exports a 16:9 SVG/PNG result card cleanly from
            your browser.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 font-mono text-xs text-ink-faint">
            <span className="rounded-md border border-border-subtle bg-surface px-3 py-1.5">
              Zero sign-in required
            </span>
            <span className="rounded-md border border-border-subtle bg-surface px-3 py-1.5">
              No inputs uploaded or tracked
            </span>
            <span className="rounded-md border border-border-subtle bg-surface px-3 py-1.5">
              Live ECB FX · Dated provenance
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-10 space-y-12">
        <section aria-labelledby="tier1-heading">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="tier1-heading" className="font-display text-2xl font-semibold text-ink">
                Interactive Market Calculators
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Five standalone terminals covering pack odds, international landed cost, seller
                fees, grading EV, and opening-hand probability.
              </p>
            </div>
            <Link
              href="/infographics"
              className="font-mono text-xs text-accent underline underline-offset-4 hover:text-accent-strong"
            >
              Open Infographics Studio →
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {TIER_ONE_TOOLS.map((tool) => (
              <Link
                key={tool.href}
                href={tool.href}
                className="group flex flex-col rounded-xl border border-border-subtle bg-surface p-5 sm:p-6 transition-colors hover:border-accent/60 hover:bg-surface-subtle"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-accent">
                    {tool.num} · {tool.audience}
                  </span>
                  <span className="rounded border border-border-subtle bg-page px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                    {tool.badge}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-xl font-semibold text-ink group-hover:text-accent transition-colors">
                  {tool.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {tool.description}
                </p>
                <ul className="mt-4 space-y-1 border-t border-border-subtle pt-3 font-mono text-[11px] text-ink-faint">
                  {tool.highlights.map((h) => (
                    <li key={h}>· {h}</li>
                  ))}
                </ul>
                <span className="mt-auto pt-4 font-mono text-xs font-semibold text-accent">
                  Launch calculator ↗
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="companion-heading" className="border-t border-border-subtle pt-10">
          <h2 id="companion-heading" className="font-display text-xl font-semibold text-ink mb-4">
            More Cambridge TCG utilities
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {COMPANION_TOOLS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg border border-border-subtle bg-surface p-4 hover:border-border-strong transition-colors"
              >
                <p className="text-sm font-semibold text-ink">{item.title}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{item.detail}</p>
              </Link>
            ))}
          </div>
        </section>

        <DataPlatformCtaStrip context="tools" />
      </div>
    </main>
  );
}
