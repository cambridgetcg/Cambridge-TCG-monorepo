import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageLayout } from "@/lib/ui/PageLayout";
import { PageHeader } from "@/lib/ui/PageHeader";
import { Audience, audienceMetadata } from "@/lib/ui/Audience";
import { Provenance } from "@/lib/ui/Provenance";
import { JsonLd } from "@/components/site/JsonLd";
import { topicShareCard } from "@/lib/share-card";
import { PUBLIC_ORIGIN } from "@/lib/public-discovery";
import { BLOG_POSTS } from "@/content/blog/posts";
import {
  AUTHENTICATION_MANUALS,
  BLOG_ARTICLES,
  BLOG_EDITORIAL_DISCLOSURE,
  BOOSTER_SET_DOSSIERS,
  SCAM_VECTORS,
} from "@/lib/blog";
import { BlogHubClient } from "@/components/blog/BlogHubClient";

export const metadata: Metadata = {
  title:
    "TCG Research Blog, Market Playbooks, Set Hits, Fake Detection & Content Studio | Cambridge TCG",
  description:
    "Data-backed trading card playbooks and collector forensics: Japan to UK £135 import VAT math, PSA vs CGC UK grading breakeven, Cardmarket vs eBay UK vs Whatnot fees, booster set chase hits with credited card visuals and audited pull rates, multi-game fake detection (Pokémon, One Piece, MTG, Yu-Gi-Oh!, Lorcana, Dragon Ball), fake slabs, and a browser-local content creation studio.",
  keywords: [
    "tcg market blog",
    "uk pokemon card import vat guide",
    "psa vs cgc uk 2026",
    "cardmarket vs ebay uk seller fees",
    "booster set hits and pull rates",
    "how to spot fake pokemon cards",
    "fake one piece manga rare guide",
    "mtg green dot test",
    "how to spot fake psa slabs",
    "resealed booster box scam",
    "tcg hypergeometric deck math",
  ],
  openGraph: {
    title:
      "TCG Research Blog, Market Playbooks, Set Hits & Scam Forensics — Cambridge TCG",
    description:
      "16 math-first playbooks and forensic guides, 8 booster set hit dossiers, 6 game authentication manuals, 12 scam teardowns, and a multi-channel content studio.",
    type: "website",
    siteName: "Cambridge TCG",
    images: [
      topicShareCard(
        "blog-cross-market-fx-lag",
        "Cambridge TCG Research Blog & Market Playbooks — JP, EU, UK cross-market intelligence, set hits, and fake-card forensics",
      ),
    ],
  },
  alternates: { canonical: `${PUBLIC_ORIGIN}/blog` },
  other: audienceMetadata("consumer", [
    "blog",
    "playbooks",
    "research",
    "pulls",
    "authentication",
    "scams",
  ]),
};

const MODULE_PILLARS = [
  {
    num: "01",
    kicker: "SET HITS & PULL MATH",
    title: "Booster Set Hit Dossiers",
    href: "/blog/sets",
    badge: `${BOOSTER_SET_DOSSIERS.length} Set Dossiers`,
    description:
      "Chase card galleries with credited visuals, pack & carton anatomy, audited pull rates with basis/confidence tags, and print-wave QC notes.",
  },
  {
    num: "02",
    kicker: "NON-DESTRUCTIVE OPTICS",
    title: "Multi-Game Fake Detection",
    href: "/blog/authentication",
    badge: `${AUTHENTICATION_MANUALS.length} Card Games`,
    description:
      "Cardstock cores, MTG Green Dot & 'T' tests, Bandai micro-typography, Eye of Anubis, Lorcana quill nibs, and an interactive triage workbench.",
  },
  {
    num: "03",
    kicker: "COLLECTOR DEFENSE",
    title: "TCG Scam & Fake Slab Forensics",
    href: "/blog/scams",
    badge: `${SCAM_VECTORS.length} Scam Vectors`,
    description:
      "Full counterfeit slabs, cracked-and-swapped real cases, cloned certs, trimmed/inked/pressed modified cards, resealed boxes, and dead-pack traps.",
  },
  {
    num: "04",
    kicker: "CREATOR WORKBENCH",
    title: "Content Creation Studio",
    href: "/blog/studio",
    badge: "MD · Threads · Script · PNG",
    description:
      "Turn audited set hits, pull odds, fake checks, and scam alerts into blog markdown, social threads, 60s video scripts, and 16:9 / 4:5 / 9:16 vector graphics.",
  },
] as const;

export default function BlogHubPage() {
  const totalArticles = BLOG_POSTS.length + BLOG_ARTICLES.length;

  const visualHits = BOOSTER_SET_DOSSIERS.flatMap((dossier) =>
    dossier.hitCards
      .filter((card) => Boolean(card.imageUrl))
      .slice(0, 2)
      .map((card) => ({ ...card, setSlug: dossier.slug, gameName: dossier.gameName })),
  ).slice(0, 6);

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: PUBLIC_ORIGIN },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${PUBLIC_ORIGIN}/blog` },
    ],
  };

  const blogJsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "Cambridge TCG Research Blog & Market Playbooks",
    url: `${PUBLIC_ORIGIN}/blog`,
    description:
      "Data-backed trading card playbooks, booster set hit dossiers, audited pull-rate analysis, multi-game card authentication manuals, and TCG scam forensics.",
    publisher: {
      "@type": "Organization",
      name: "Cambridge TCG",
      url: PUBLIC_ORIGIN,
      logo: { "@type": "ImageObject", url: `${PUBLIC_ORIGIN}/icon-512.png` },
    },
    blogPost: [
      ...BLOG_POSTS.map((post) => ({
        "@type": "BlogPosting",
        headline: post.title,
        url: `${PUBLIC_ORIGIN}/blog/${post.slug}`,
        datePublished: post.publishedAt,
        dateModified: post.publishedAt,
        description: post.summary,
      })),
      ...BLOG_ARTICLES.map((article) => ({
        "@type": "BlogPosting",
        headline: article.title,
        url: `${PUBLIC_ORIGIN}/blog/${article.slug}`,
        datePublished: article.publishedOn,
        dateModified: article.reviewedOn,
        description: article.excerpt,
      })),
    ],
  };

  const allArticleRefs = [
    ...BLOG_POSTS.map((post) => ({ title: post.title, slug: post.slug })),
    ...BLOG_ARTICLES.map((article) => ({ title: article.title, slug: article.slug })),
  ];

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: allArticleRefs.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.title,
      url: `${PUBLIC_ORIGIN}/blog/${item.slug}`,
    })),
  };

  return (
    <PageLayout width="wide" className="space-y-12">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={blogJsonLd} />
      <JsonLd data={itemListJsonLd} />
      <Audience
        kind="consumer"
        contexts={["blog", "playbooks", "research", "pulls", "authentication", "scams"]}
      />

      <div className="space-y-4">
        <PageHeader
          title="TCG Research Blog, Playbooks &amp; Content Studio"
          size="large"
          description="Practical, number-checked trading card playbooks alongside booster set hit dossiers, multi-game fake-card authentication manuals, slab and sealed scam teardowns, and a browser-local studio for creators."
        />
        <div className="flex flex-wrap items-center gap-3">
          <Provenance
            kind="snapshot"
            by="Cambridge TCG Editorial & Forensics Desk · Reviewed 2026-12-11"
          />
          <span className="rounded-full border border-border-subtle bg-surface px-3 py-1 font-mono text-xs text-ink-muted">
            {totalArticles} Guides &amp; Playbooks · {BOOSTER_SET_DOSSIERS.length} Set Dossiers ·{" "}
            {AUTHENTICATION_MANUALS.length} Auth Manuals · {SCAM_VECTORS.length} Scam Vectors
          </span>
        </div>
      </div>

      {/* Four Specialist Interactive Hubs */}
      <section aria-labelledby="blog-pillars-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              FOUR SPECIALIST LABS
            </p>
            <h2 id="blog-pillars-heading" className="brand-editorial mt-1 text-2xl text-ink">
              Interactive dossiers, authentication workbenches &amp; creator studio
            </h2>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {MODULE_PILLARS.map((pillar) => (
            <Link
              key={pillar.href}
              href={pillar.href}
              className="tech-card-frame group flex flex-col rounded-xl p-5 transition hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                <span className="text-accent">{pillar.num}</span>
                <span className="rounded border border-border-subtle bg-page px-2 py-0.5 text-ink-muted">
                  {pillar.badge}
                </span>
              </div>
              <p className="mt-3 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-faint">
                {pillar.kicker}
              </p>
              <h3 className="brand-editorial mt-1 text-xl text-ink transition-colors group-hover:text-accent">
                {pillar.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-ink-muted">{pillar.description}</p>
              <span className="mt-auto pt-4 font-mono text-xs font-semibold text-accent">
                Explore module ↗
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Visual Booster Set Hits Gallery Strip */}
      <section
        aria-labelledby="featured-hits-strip"
        className="space-y-5 rounded-xl border border-border-subtle bg-surface p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
              CREDITED CHASE SPECIMENS · SELF-HOSTED VISUAL VAULT
            </p>
            <h2 id="featured-hits-strip" className="brand-editorial mt-1 text-2xl text-ink">
              Iconic booster set hits under the loupe
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-ink-muted">
              Every specimen below links to its full booster set dossier with pull-rate math,
              illustrator credits, QC notes, and counterfeit red flags.
            </p>
          </div>
          <Link
            href="/blog/sets"
            className="font-mono text-xs font-semibold text-accent underline underline-offset-4 hover:text-accent-strong"
          >
            View all {BOOSTER_SET_DOSSIERS.length} set dossiers →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          {visualHits.map((card) => (
            <Link
              key={`${card.setSlug}-${card.id}`}
              href={`/blog/sets/${card.setSlug}`}
              className="group flex flex-col rounded-lg border border-border-subtle bg-page p-3 transition hover:border-accent"
            >
              <div className="relative mx-auto aspect-[600/838] w-full max-w-[170px] overflow-hidden rounded bg-surface">
                {card.imageUrl && (
                  <Image
                    src={card.imageUrl}
                    alt={`${card.name} (${card.setLabel} ${card.cardNumber})`}
                    fill
                    sizes="(max-width: 640px) 50vw, 170px"
                    className="object-contain p-1 transition duration-200 group-hover:scale-[1.03]"
                  />
                )}
              </div>
              <p className="mt-2.5 font-mono text-[10px] uppercase tracking-wider text-accent">
                {card.cardNumber}
              </p>
              <p className="mt-0.5 text-sm font-semibold leading-snug text-ink group-hover:text-accent">
                {card.name}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-muted">{card.setLabel}</p>
              {card.artist && (
                <p className="mt-1 font-mono text-[10px] text-secondary">Illust: {card.artist}</p>
              )}
              <p className="mt-auto pt-2 font-mono text-[9px] leading-3.5 text-ink-faint">
                {card.attribution}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Unified 16-Article Filterable Archive (8 Market Playbooks + 8 Forensic & Set-Hit Essays) */}
      <BlogHubClient posts={BLOG_POSTS} articles={BLOG_ARTICLES} />

      {/* Companion Browser-Local Tools Strip */}
      <aside
        aria-label="Companion Cambridge TCG surfaces"
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border-subtle bg-surface p-6"
      >
        <div className="max-w-xl">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
            Run Your Own Numbers
          </p>
          <h2 className="brand-editorial mt-1.5 text-xl text-ink">
            Pair these playbooks with our browser-local TCG tools
          </h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            Zero login, zero uploads, live ECB FX rates, and instant 16:9 PNG/SVG result cards.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 text-xs font-semibold">
          <Link
            href="/tools"
            className="inline-flex min-h-10 items-center rounded-lg bg-highlight px-4 py-2 text-ink-on-highlight transition hover:opacity-90"
          >
            Open TCG Tools →
          </Link>
          <Link
            href="/guides"
            className="inline-flex min-h-10 items-center rounded-lg border border-border-subtle bg-page px-4 py-2 text-ink transition hover:border-accent hover:text-accent"
          >
            Collector Guides
          </Link>
          <Link
            href="/prices"
            className="inline-flex min-h-10 items-center rounded-lg border border-border-subtle bg-page px-4 py-2 text-ink transition hover:border-accent hover:text-accent"
          >
            Market Pulse
          </Link>
        </div>
      </aside>

      {/* Disclosure & Cross-Link Footer */}
      <section className="space-y-2 rounded-xl border border-border-subtle bg-surface-subtle p-5 text-xs leading-6 text-ink-muted">
        <p>
          <strong className="text-ink">Editorial &amp; Media Provenance:</strong>{" "}
          {BLOG_EDITORIAL_DISCLOSURE}
        </p>
        <p>
          <strong className="text-ink">Collector Safety Boundary:</strong>{" "}
          Cambridge TCG sells no cards, boxes, or slabs. Pull rates rest on dated publisher
          disclosures or community samples labelled by confidence; authentication guides teach
          non-destructive optical checks only.
        </p>
        <nav className="flex flex-wrap gap-x-5 gap-y-2 pt-2 font-mono text-xs">
          <Link href="/pulls" className="text-accent underline underline-offset-4">
            13-Game Pulls Room →
          </Link>
          <Link href="/tools/pull-odds" className="text-accent underline underline-offset-4">
            Pull-Odds Calculator →
          </Link>
          <Link href="/guides/condition" className="text-accent underline underline-offset-4">
            Condition &amp; Grading Guide →
          </Link>
          <Link href="/infographics" className="text-accent underline underline-offset-4">
            Infographics Studio →
          </Link>
          <Link href="/media" className="text-accent underline underline-offset-4">
            Media &amp; Art Vault →
          </Link>
        </nav>
      </section>
    </PageLayout>
  );
}
