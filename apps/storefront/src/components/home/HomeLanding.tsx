import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { CONFIRMED_GAME_CODES, GAMES } from "@cambridge-tcg/sku";
import type { UiLang } from "@/lib/lang-mode";
import { Audience } from "@/lib/ui/Audience";
import { PageLayout } from "@/lib/ui/PageLayout";
import { DataFoundations } from "@/components/site/DataFoundations";
import { PLATFORM } from "@/content/platform";
import { EDITORIAL_ARTWORKS } from "@/content/art/media";
import { BLOG_POSTS } from "@/content/blog/posts";
import { TopicIconBadge, type TopicIconKind } from "@/components/editorial/TopicIcons";
import {
  INFOGRAPHIC_CATALOG,
  fallbackInfographicContext,
} from "@/lib/infographics/catalog";
import { renderInfographicSvg } from "@/lib/infographics/svg-renderer";
import type { InfographicLiveContext } from "@/lib/infographics/types";
import type { PublicTelemetrySnapshot } from "@/lib/prices/public-telemetry";
import { MarketTelemetryDesk } from "@/components/prices/MarketTelemetryDesk";
import CardFinderHero from "./CardFinderHero";
import OnePieceCards from "./OnePieceCards";
import HomeArtwork from "./HomeArtwork";

const SEARCH_GAMES = CONFIRMED_GAME_CODES.filter((code) => code !== "tst").map(
  (code) => ({ code, name: GAMES[code].name }),
);
const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

const HOME_WORKBENCH_TOOLS: readonly {
  href: string;
  title: string;
  tag: string;
  detail: string;
  icon: TopicIconKind;
  tone: "accent" | "ok" | "warning" | "secondary";
}[] = [
  {
    href: "/tools/pull-odds",
    title: "Pull-Rate & Box Odds",
    tag: "13 Games",
    detail: "Binomial 50%/90% milestones & honest odds ranges.",
    icon: "odds",
    tone: "secondary",
  },
  {
    href: "/tools/import-calculator",
    title: "Japan & US Import VAT",
    tag: "Live ECB FX",
    detail: "Remambo proxy, EMS, £135 / €150 duty & 20% VAT.",
    icon: "import",
    tone: "accent",
  },
  {
    href: "/tools/seller-margin",
    title: "Seller Fees & Buylist",
    tag: "7 Channels",
    detail: "Cardmarket €100 cap, eBay, Whatnot & show desk.",
    icon: "margin",
    tone: "ok",
  },
  {
    href: "/tools/grading-roi",
    title: "Grading Breakeven EV",
    tag: "CGC UK · PSA",
    detail: "Exact Gem-10 hit rate needed to beat raw today.",
    icon: "grading",
    tone: "warning",
  },
  {
    href: "/play/odds",
    title: "Deck & Mulligan Odds",
    tag: "Hypergeometric",
    detail: "One Piece redraw, Pokémon 6-prize & 2-card combos.",
    icon: "deck",
    tone: "accent",
  },
];

function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Dark-first Tech Terminal + Visual Media Vault homepage.
 * Native GET card search stays first in document order; telemetry,
 * exportable infographics, credited card art, and open-source foundations follow.
 */
export default function HomeLanding({
  uiLang,
  provenance,
  textMode = false,
  telemetry,
  infographicContext,
}: {
  uiLang: UiLang;
  provenance?: ReactNode;
  textMode?: boolean;
  telemetry?: PublicTelemetrySnapshot;
  infographicContext?: InfographicLiveContext;
}) {
  const ctx = infographicContext ?? fallbackInfographicContext();
  const heroArt = EDITORIAL_ARTWORKS[0];
  const spotlightArts = EDITORIAL_ARTWORKS.slice(1, 3);
  const featuredInfographics = INFOGRAPHIC_CATALOG.filter((item) => item.featured);

  const fx = telemetry?.fxRates?.rates ? telemetry.fxRates : ctx.fxRates;
  const totalCards = telemetry?.totalObservedCards ?? 0;

  return (
    <PageLayout width="wide" className="space-y-12 sm:space-y-16">
      <Audience kind="consumer" contexts={["home", "collector", "player"]} />

      {/* Top Live Telemetry Strip */}
      <div
        lang="en"
        aria-label="Live platform telemetry"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface px-4 py-2.5 font-mono text-xs"
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-ink-muted">
          <span className="inline-flex items-center gap-2 font-semibold text-accent">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-ok" />
            CAMBRIDGE TCG · LIVE TERMINAL
          </span>
          <span className="tech-tabular">
            £1 → ¥{Math.round(fx.rates.JPY)} · ${fx.rates.USD.toFixed(2)} · €{fx.rates.EUR.toFixed(2)}
          </span>
          {totalCards > 0 && (
            <span className="tech-tabular text-ink">
              {totalCards.toLocaleString("en-GB")} observed catalog rows
            </span>
          )}
          <span>13-game odds dossier</span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/tools" prefetch={false} className={link}>
            Market Tools →
          </Link>
          <Link href="/blog" prefetch={false} className={link}>
            Playbooks →
          </Link>
          <Link href="/infographics" prefetch={false} className={link}>
            Infographics Studio →
          </Link>
          <Link href="/media" prefetch={false} className={link}>
            Media Vault →
          </Link>
        </div>
      </div>

      {/* Hero: Search First + Bespoke Obsidian TCG Desk Artwork */}
      <section
        aria-label="Trading card intelligence terminal"
        className="tech-hero-glow tech-grid-bg relative overflow-hidden rounded-2xl border border-border-subtle"
      >
        <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.95fr)] lg:items-center lg:p-10">
          <div className="min-w-0 space-y-6">
            <header lang="en">
              <p className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent-wash px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
                Prices · Infographics · Card Art · Open Specs
              </p>
              <h1 className="brand-editorial mt-5 text-[clamp(2.15rem,4.4vw,3.85rem)] leading-[1.03] tracking-[-0.04em] text-ink">
                Trading card intelligence.
                <br />
                <span className="text-accent">Built in the open.</span>
              </h1>
              <p className="mt-4 max-w-xl text-base leading-7 text-ink-muted">
                Cross-market trading card price telemetry, exportable data infographics, verified booster pull odds, and credited card artwork — built on open SKU standards in Cambridge, UK.
              </p>
            </header>

            <div id="find-a-card" className="scroll-mt-24">
              <CardFinderHero games={SEARCH_GAMES} uiLang={uiLang} />
              <div
                lang="en"
                className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs leading-6 text-ink-muted"
              >
                <Link href="/guides/read-a-card" prefetch={false} className={link}>
                  Where is the card number?
                </Link>
                <Link href="/methodology/pricing" prefetch={false} className={link}>
                  About the prices
                </Link>
                {provenance && (
                  <details>
                    <summary className="cursor-pointer">Search coverage</summary>
                    <p className="mt-2 max-w-sm leading-6">
                      Games come from the catalog registry; results show available records.{" "}
                      {provenance}
                    </p>
                  </details>
                )}
              </div>
            </div>

            <nav
              lang="en"
              aria-label="Primary destinations"
              className="flex flex-wrap gap-2.5 border-t border-border-subtle pt-5 text-xs font-semibold"
            >
              <Link
                href="/prices"
                prefetch={false}
                className="inline-flex min-h-11 items-center rounded-lg bg-highlight px-4 py-2 text-ink-on-highlight transition hover:opacity-90"
              >
                Open price desk →
              </Link>
              <Link
                href="/tools"
                prefetch={false}
                className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface-elevated px-4 py-2 text-ink transition hover:border-accent hover:text-accent"
              >
                Market tools (5) →
              </Link>
              <Link
                href="/infographics"
                prefetch={false}
                className="inline-flex min-h-11 items-center rounded-lg border border-border-subtle bg-page px-4 py-2 text-ink-muted transition hover:border-accent hover:text-ink"
              >
                Infographics Studio →
              </Link>
              <Link
                href="/blog"
                prefetch={false}
                className="inline-flex min-h-11 items-center rounded-lg border border-border-subtle bg-page px-4 py-2 text-ink-muted transition hover:border-accent hover:text-ink"
              >
                Playbooks →
              </Link>
              <Link
                href="/play"
                prefetch={false}
                className="inline-flex min-h-11 items-center rounded-lg border border-border-subtle bg-page px-4 py-2 text-ink-muted transition hover:border-accent hover:text-ink"
              >
                Play &amp; odds →
              </Link>
            </nav>
          </div>

          {!textMode && (
            <div lang="en" className="brand-decoration flex flex-col gap-3">
              <div className="relative overflow-hidden rounded-xl border border-border-strong bg-page">
                <Image
                  src={heroArt.src}
                  width={heroArt.width}
                  height={heroArt.height}
                  alt={heroArt.alt}
                  priority
                  sizes="(max-width: 1023px) 100vw, 45vw"
                  className="h-auto w-full object-cover"
                />
                <div className="grid grid-cols-3 gap-px border-t border-border-subtle bg-border-subtle font-mono text-xs">
                  <div className="bg-surface px-3 py-2.5">
                    <p className="text-[10px] uppercase text-ink-faint">FX · JP</p>
                    <p className="tech-tabular mt-0.5 font-semibold text-warning">
                      ¥{Math.round(fx.rates.JPY)}/£
                    </p>
                  </div>
                  <div className="bg-surface px-3 py-2.5">
                    <p className="text-[10px] uppercase text-ink-faint">FX · US</p>
                    <p className="tech-tabular mt-0.5 font-semibold text-ok">
                      ${fx.rates.USD.toFixed(2)}/£
                    </p>
                  </div>
                  <div className="bg-surface px-3 py-2.5">
                    <p className="text-[10px] uppercase text-ink-faint">EXPORTS</p>
                    <p className="tech-tabular mt-0.5 font-semibold text-accent">
                      {INFOGRAPHIC_CATALOG.length} PNG/SVG
                    </p>
                  </div>
                </div>
              </div>
              <p className="font-mono text-[11px] leading-5 text-ink-faint">
                {heroArt.credit}.{" "}
                <Link href="/legal/card-images" prefetch={false} className={link}>
                  Media &amp; image rights
                </Link>
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Panoramic ArtCraft Pipeline + Public Market Telemetry */}
      {!textMode && (
        <figure className="brand-decoration overflow-hidden rounded-2xl border border-border-subtle bg-[#080C12]">
          <Image
            src="/images/stock/home-market-corridor.webp"
            width={1600}
            height={380}
            alt="Cambridge TCG 4-stage cross-market pipeline: regional JP, EU, and US sources mapped through CTCG-SKU-v1 and live ECB FX into open derived GBP telemetry."
            sizes="(max-width: 1280px) 100vw, 1280px"
            className="h-auto w-full object-contain"
          />
        </figure>
      )}
      {telemetry && <MarketTelemetryDesk telemetry={telemetry} compact />}

      {/* Interactive Market Workbench Strip (/tools bridge) */}
      <section lang="en" aria-labelledby="home-tools-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-border-strong pt-7">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              BROWSER-LOCAL TCG WORKBENCH · ZERO LOGIN · 16:9 EXPORTS
            </p>
            <h2
              id="home-tools-heading"
              className="brand-editorial mt-2 text-2xl tracking-[-0.03em] text-ink sm:text-3xl"
            >
              Five math-first calculators for collectors, sellers &amp; players
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              Check real binomial pull odds, UK/EU £135 import VAT, 7-channel seller margins, PSA vs
              CGC UK grading breakeven, and game-exact mulligan math directly in your browser.
            </p>
          </div>
          <Link
            href="/tools"
            prefetch={false}
            className="inline-flex min-h-11 items-center rounded-lg bg-highlight px-4 py-2 text-sm font-semibold text-ink-on-highlight transition hover:opacity-90"
          >
            Open all tools →
          </Link>
        </div>

        {!textMode && (
          <figure className="brand-decoration overflow-hidden rounded-2xl border border-border-subtle bg-[#080C12]">
            <Image
              src="/images/stock/home-workbench-tools.webp"
              width={1400}
              height={400}
              alt="Overview of Cambridge TCG's 5 browser-local trading card calculators: Pull Odds, Japan Import VAT, Seller Margin, Grading ROI, and Deck Mulligan Math."
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="h-auto w-full object-contain"
            />
          </figure>
        )}

        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,14.25rem),1fr))] gap-4">
          {HOME_WORKBENCH_TOOLS.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              prefetch={false}
              className="tech-card-frame group flex flex-col rounded-xl p-4 transition-colors hover:border-accent"
            >
              <div className="flex items-center justify-between gap-2">
                <TopicIconBadge kind={tool.icon} tone={tool.tone} />
                <span className="rounded-full border border-border-subtle bg-page px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                  {tool.tag}
                </span>
              </div>
              <h3 className="mt-3 text-sm font-semibold text-ink transition-colors group-hover:text-accent">
                {tool.title}
              </h3>
              <p className="mt-1.5 text-xs leading-5 text-ink-muted">{tool.detail}</p>
              <span className="mt-auto pt-3 font-mono text-[11px] font-semibold text-accent">
                Launch ↗
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Interactive Infographics Spotlight */}
      <section lang="en" aria-labelledby="home-infographics-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-border-strong pt-7">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              INFOGRAPHICS CONTENT STUDIO · 16:9 · 4:5 · 9:16
            </p>
            <h2
              id="home-infographics-heading"
              className="brand-editorial mt-2 text-2xl tracking-[-0.03em] text-ink sm:text-3xl"
            >
              Data-backed TCG infographics, ready to share
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              Generated directly from Cambridge TCG&apos;s verified 13-game pull-rate dossier, live ECB FX rates, and universal SKU catalog. Customize aspect ratios and download crisp PNG or SVG.
            </p>
          </div>
          <Link
            href="/infographics"
            prefetch={false}
            className="inline-flex min-h-11 items-center rounded-lg bg-highlight px-4 py-2 text-sm font-semibold text-ink-on-highlight transition hover:opacity-90"
          >
            Launch full studio ({INFOGRAPHIC_CATALOG.length}) →
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {featuredInfographics.map((item) => {
            const previewUrl = svgDataUrl(
              renderInfographicSvg(item.slug, "16x9", "dark", ctx),
            );
            return (
              <article
                key={item.slug}
                className="tech-card-frame flex flex-col overflow-hidden rounded-xl"
              >
                {!textMode && (
                  <Link
                    href={`/infographics?slug=${item.slug}`}
                    prefetch={false}
                    className="block border-b border-border-subtle bg-page p-2.5"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- inline data:image/svg+xml infographic preview rendered from renderInfographicSvg */}
                    <img
                      src={previewUrl}
                      alt={`${item.title} — data infographic preview`}
                      width={1600}
                      height={900}
                      loading="lazy"
                      className="h-auto w-full rounded border border-border-subtle"
                    />
                  </Link>
                )}
                <div className="flex flex-1 flex-col p-5">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                    {item.categoryLabel}
                  </span>
                  <h3 className="mt-1.5 text-lg font-semibold text-ink">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-ink-muted">{item.subtitle}</p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4 text-xs font-semibold">
                    <Link
                      href={`/infographics?slug=${item.slug}`}
                      prefetch={false}
                      className={link}
                    >
                      Customize in Studio →
                    </Link>
                    <div className="flex items-center gap-3 font-mono">
                      <a
                        href={`/api/infographics/${item.slug}?format=png&aspect=16x9&theme=dark&download=1`}
                        className="text-ink hover:text-accent"
                      >
                        PNG ↓
                      </a>
                      <a
                        href={`/api/infographics/${item.slug}?format=svg&aspect=16x9&theme=dark&download=1`}
                        className="text-ink-muted hover:text-ink"
                      >
                        SVG ↓
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Credited Card Specimens */}
      <OnePieceCards />

      {/* Media, Card Anatomy & Printmaking Art Vault */}
      <section lang="en" aria-labelledby="home-art-vault-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-border-strong pt-7">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
              MEDIA &amp; ART VAULT · CARD CRAFT TO WOODBLOCK LINEAGE
            </p>
            <h2
              id="home-art-vault-heading"
              className="brand-editorial mt-2 text-2xl tracking-[-0.03em] text-ink sm:text-3xl"
            >
              Artwork, foil layers &amp; printmaking history
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              Original technical illustrations, credited card samples, named illustrators, and public-domain Japanese woodblocks side by side.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <Link href="/media" prefetch={false} className={link}>
              Open Media Vault →
            </Link>
            <Link href="/artists" prefetch={false} className={link}>
              Named Illustrators →
            </Link>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)] lg:items-start">
          <div className="grid gap-6 sm:grid-cols-2">
            {spotlightArts.map((art) => (
              <figure
                key={art.id}
                className="tech-card-frame flex flex-col overflow-hidden rounded-xl"
              >
                {!textMode && (
                  <div className="relative aspect-[4/3] overflow-hidden border-b border-border-subtle bg-page">
                    <Image
                      src={art.src}
                      alt={art.alt}
                      fill
                      sizes="(max-width: 640px) 100vw, 30vw"
                      className="object-cover"
                    />
                  </div>
                )}
                <figcaption className="flex flex-1 flex-col p-5">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                    {art.category}
                  </span>
                  <h3 className="mt-1.5 text-base font-semibold text-ink">{art.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-ink-muted">{art.subtitle}</p>
                  <div className="mt-auto pt-4 text-xs">
                    <Link href={art.relatedHref} prefetch={false} className={link}>
                      {art.relatedLabel} →
                    </Link>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>

          <HomeArtwork />
        </div>
      </section>

      {/* Featured Market Playbooks (/blog spotlight — 3 unique ArtCraft covers) */}
      <section lang="en" aria-labelledby="home-blog-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-border-strong pt-7">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              RESEARCH &amp; MARKET PLAYBOOKS · /BLOG
            </p>
            <h2
              id="home-blog-heading"
              className="brand-editorial mt-2 text-2xl tracking-[-0.03em] text-ink sm:text-3xl"
            >
              Worked guides on UK imports, grading EV &amp; seller margins
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              Number-checked 2026 field notes backed by dated source rules and paired directly with
              our interactive calculators.
            </p>
          </div>
          <Link
            href="/blog"
            prefetch={false}
            className={`${link} inline-flex min-h-11 items-center text-sm`}
          >
            Read all {BLOG_POSTS.length} playbooks →
          </Link>
        </div>

        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19.5rem),1fr))] gap-6">
          {BLOG_POSTS.slice(0, 3).map((post) => (
            <article
              key={post.slug}
              className="tech-card-frame group flex flex-col overflow-hidden rounded-2xl transition-colors hover:border-accent"
            >
              <Link href={`/blog/${post.slug}`} prefetch={false} className="flex h-full flex-col">
                {!textMode && (
                  <div className="relative h-[clamp(9rem,15vw,10.5rem)] w-full overflow-hidden border-b border-border-subtle bg-[#080C12]">
                    <Image
                      src={`/images/stock/stock-${post.stockSlug}.webp`}
                      alt={post.coverAlt}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-contain p-1 transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-2">
                    <TopicIconBadge kind={post.icon} tone={post.tone} />
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                      {post.category}
                    </span>
                  </div>
                  <h3 className="brand-editorial mt-2.5 text-lg leading-snug text-ink group-hover:text-accent">
                    {post.shortTitle}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-ink-muted">{post.summary}</p>
                  <span className="mt-auto pt-4 font-mono text-xs font-semibold text-accent">
                    Read playbook →
                  </span>
                </div>
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* Open-Source Infrastructure Foundations */}
      <section lang="en" aria-labelledby="home-foundations">
        {!textMode && (
          <figure className="brand-decoration mb-8 overflow-hidden rounded-2xl border border-border-subtle bg-[#080C12]">
            <Image
              src="/images/stock/home-open-specs-finale.webp"
              width={1440}
              height={400}
              alt="Cambridge TCG closing showcase banner: Open trading card intelligence with CC0 card identity standards, Data MCP, and zero ad tracking."
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="h-auto w-full object-contain"
            />
          </figure>
        )}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-t border-border-strong pt-7">
          <div className="max-w-xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              Open-source TCG infrastructure
            </p>
            <h2
              id="home-foundations"
              className="brand-editorial mt-2 text-2xl tracking-[-0.03em] text-ink sm:text-3xl"
            >
              Good records. Better discoveries.
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">{PLATFORM.description}</p>
          </div>
          <Link
            href="/roadmap"
            prefetch={false}
            className={`${link} inline-flex min-h-11 items-center text-sm`}
          >
            Integration roadmap →
          </Link>
        </div>

        <DataFoundations />

        <nav
          aria-label="Build with card data"
          className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm"
        >
          <Link href="/standards" prefetch={false} className={link}>
            Explore the standards →
          </Link>
          <Link href="/agents" prefetch={false} className={link}>
            Build with the API →
          </Link>
          <Link href="/services" prefetch={false} className={link}>
            Collector &amp; data tools →
          </Link>
          <Link href="/account/portfolio" prefetch={false} className={link}>
            Existing account portfolio →
          </Link>
        </nav>

        <aside
          aria-label="Open-source development"
          className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-subtle bg-surface px-5 py-4 text-sm text-ink-muted"
        >
          <p className="max-w-2xl">
            Cambridge TCG is built in the open from Cambridge, UK — published standards are CC0,
            source prices carry explicit rights boundaries, and third-party art stays credited.
          </p>
          <div className="flex flex-wrap gap-5 text-sm font-medium">
            <Link href="/about" prefetch={false} className={link}>
              About Cambridge TCG
            </Link>
            <Link href="/contact" prefetch={false} className={link}>
              Contact
            </Link>
          </div>
        </aside>
      </section>
    </PageLayout>
  );
}
