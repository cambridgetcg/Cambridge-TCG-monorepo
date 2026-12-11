import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { topicShareCard } from "@/lib/share-card";
import { JsonLd } from "@/components/site/JsonLd";
import { TopicIconBadge, type TopicIconKind } from "@/components/editorial/TopicIcons";
import { PUBLIC_ORIGIN } from "@/lib/public-discovery";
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
    images: [
      topicShareCard(
        "tool-pull-odds",
        "Cambridge TCG Market Tools & Calculators — Pull odds, Japan import VAT, seller fees, and grading EV",
      ),
    ],
  },
  alternates: { canonical: `${PUBLIC_ORIGIN}/tools` },
};

const TIER_ONE_TOOLS: readonly {
  num: string;
  audience: string;
  title: string;
  href: string;
  badge: string;
  stockSlug: string;
  coverAlt: string;
  icon: TopicIconKind;
  tone: "accent" | "ok" | "warning" | "secondary";
  description: string;
  highlights: readonly string[];
}[] = [
  {
    num: "01",
    audience: "Collectors & Pack Rippers",
    title: "Pull-Rate & Chase-Card Odds Calculator",
    href: "/tools/pull-odds",
    badge: "13 Audited Games",
    stockSlug: "tool-pull-odds",
    coverAlt: "Binomial hit probability curve across 1 to 12 booster boxes with 50% and 90% confidence markers.",
    icon: "odds",
    tone: "secondary",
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
    stockSlug: "tool-import-calculator",
    coverAlt: "Door-to-door landed card import cost breakdown with live ECB exchange rates, proxy fees, and UK £135 VAT threshold check.",
    icon: "import",
    tone: "accent",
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
    stockSlug: "tool-seller-margin",
    coverAlt: "Seven-channel trading card seller fee comparator and instant cash or store-trade buylist quote desk.",
    icon: "margin",
    tone: "ok",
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
    stockSlug: "tool-grading-roi",
    coverAlt: "Expected value breakeven chart solving the exact Gem-10 hit rate needed to beat selling a card raw today.",
    icon: "grading",
    tone: "warning",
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
    stockSlug: "tool-play-odds",
    coverAlt: "Opening 5-card hand and bivariate hypergeometric combo probability readout for One Piece, Pokémon, MTG, and Lorcana.",
    icon: "deck",
    tone: "accent",
    description:
      "Exact opening-hand, turn-by-turn, and 2-group combo probabilities tailored to real game rules: One Piece full-hand mulligan, Pokémon 6-prize risk, MTG London mulligan, and Lorcana selective alter.",
    highlights: ["Pokémon prized-out probability", "Lorcana selective alter math", "2-group bivariate combo check"],
  },
  {
    num: "06",
    audience: "Developers & Catalog Operators",
    title: "CTCG-SKU-v1 Identifier Validator",
    href: "/standards/validator",
    badge: "CC0 Open Standard",
    stockSlug: "tool-sku-validator",
    coverAlt: "Canonical GAME-SET-NUM-LANG-VAR card identifier syntax parser validated against the CC0 CTCG-SKU-v1 specification.",
    icon: "code",
    tone: "secondary",
    description:
      "Validate canonical GAME-SET-NUM-LANG-VAR card identifier syntax locally or over the public read-only JSON endpoint so printings and variants stay aligned across marketplaces.",
    highlights: ["Canonical 5-token SKU grammar", "Prevents base vs alt-art collisions", "CC0 public-domain spec"],
  },
] as const;

const COMPANION_TOOLS = [
  {
    title: "Card Condition Checklist & Centering Ratios",
    href: "/guides/condition/checklist",
    icon: "checklist" as TopicIconKind,
    detail: "Printable manual inspection worksheet with front/back border ratio arithmetic.",
  },
  {
    title: "TCG Infographics & Export Studio",
    href: "/infographics",
    icon: "chart" as TopicIconKind,
    detail: "Export publication-ready SVG & PNG charts in 16:9, 4:5, and 9:16.",
  },
  {
    title: "Deck Legality Checker & Banlist",
    href: "/play/deck-check",
    icon: "shield" as TopicIconKind,
    detail: "Verify deck counts and format legality alongside live banlist references.",
  },
  {
    title: "TCG Market Playbooks & Field Notes",
    href: "/blog",
    icon: "book" as TopicIconKind,
    detail: "Worked 2026 guides on £135 import VAT, PSA vs CGC UK, seller fees, and pull rates.",
  },
] as const;

export default function ToolsHubPage() {
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: PUBLIC_ORIGIN },
      { "@type": "ListItem", position: 2, name: "Tools", item: `${PUBLIC_ORIGIN}/tools` },
    ],
  };

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Cambridge TCG Market Tools & Calculators",
    url: `${PUBLIC_ORIGIN}/tools`,
    description:
      "Free browser-local calculators for trading card pull odds, Japan/US import VAT & landed cost, multi-channel seller margins, card-show buylist quotes, grading breakeven EV, hypergeometric draw probabilities, and canonical SKU validation.",
  };

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: TIER_ONE_TOOLS.map((tool, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: tool.title,
      url: `${PUBLIC_ORIGIN}${tool.href}`,
    })),
  };

  return (
    <main className="min-h-screen bg-page text-ink">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={collectionJsonLd} />
      <JsonLd data={itemListJsonLd} />

      <section className="tech-grid-bg border-b border-border-subtle">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-accent">
            Cambridge TCG · Market Utility Terminal
          </p>
          <h1 className="brand-editorial mt-3 text-3xl text-ink sm:text-5xl">
            Tools for every seat at the table.
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-muted">
            Math-first, browser-local calculators for collectors, cross-border buyers, show
            vendors, graders, competitive players, and developers. Every preset carries its source
            date, every assumption is editable, and every calculator exports a 16:9 SVG/PNG result
            card cleanly from your browser.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5 font-mono text-xs text-ink-muted">
            <span className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface px-3.5 py-1.5">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-ok" />
              Zero sign-in required
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface px-3.5 py-1.5">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent" />
              No inputs uploaded or tracked
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface px-3.5 py-1.5">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-warning" />
              Live ECB FX · Dated provenance
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-12 px-4 py-10">
        <section aria-labelledby="tier1-heading">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="tier1-heading" className="brand-editorial text-2xl text-ink">
                Interactive Market Calculators &amp; Validators
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Six standalone utilities covering pack odds, international landed cost, seller fees,
                grading EV, opening-hand probability, and canonical SKU validation.
              </p>
            </div>
            <div className="flex flex-wrap gap-4 font-mono text-xs">
              <Link
                href="/blog"
                className="text-accent underline underline-offset-4 hover:text-accent-strong"
              >
                Read Market Playbooks →
              </Link>
              <Link
                href="/infographics"
                className="text-accent underline underline-offset-4 hover:text-accent-strong"
              >
                Open Infographics Studio →
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19.5rem),1fr))] gap-6">
            {TIER_ONE_TOOLS.map((tool) => (
              <Link
                key={tool.href}
                href={tool.href}
                className="tech-card-frame group flex flex-col overflow-hidden rounded-2xl transition-colors hover:border-accent"
              >
                <div className="relative h-[clamp(9rem,15vw,10.75rem)] w-full overflow-hidden border-b border-border-subtle bg-[#080C12]">
                  <Image
                    src={`/images/stock/stock-${tool.stockSlug}.webp`}
                    alt={tool.coverAlt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-contain p-1 transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <TopicIconBadge kind={tool.icon} tone={tool.tone} />
                      <span className="font-mono text-[11px] uppercase tracking-wider text-accent">
                        {tool.num} · {tool.audience}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <span className="rounded-full border border-border-subtle bg-page px-2.5 py-0.5 font-mono text-[10px] text-ink-muted">
                      {tool.badge}
                    </span>
                  </div>
                  <h3 className="brand-editorial mt-2.5 text-lg leading-snug text-ink transition-colors group-hover:text-accent">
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
                    Launch utility ↗
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="companion-heading" className="border-t border-border-subtle pt-10">
          <h2 id="companion-heading" className="brand-editorial mb-4 text-xl text-ink">
            More Cambridge TCG utilities &amp; reading
          </h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15.5rem),1fr))] gap-4">
            {COMPANION_TOOLS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group rounded-xl border border-border-subtle bg-surface p-4 transition-colors hover:border-accent"
              >
                <div className="flex items-center gap-2.5">
                  <TopicIconBadge kind={item.icon} tone="accent" />
                  <p className="text-sm font-semibold text-ink group-hover:text-accent">
                    {item.title}
                  </p>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">{item.detail}</p>
              </Link>
            ))}
          </div>
        </section>

        <DataPlatformCtaStrip context="tools" />
      </div>
    </main>
  );
}
