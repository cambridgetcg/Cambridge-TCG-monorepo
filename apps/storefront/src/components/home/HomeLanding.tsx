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
                href="/infographics"
                prefetch={false}
                className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface-elevated px-4 py-2 text-ink transition hover:border-accent hover:text-accent"
              >
                Infographics Studio →
              </Link>
              <Link
                href="/media"
                prefetch={false}
                className="inline-flex min-h-11 items-center rounded-lg border border-border-subtle bg-page px-4 py-2 text-ink-muted transition hover:border-accent hover:text-ink"
              >
                Media &amp; Art →
              </Link>
              <Link
                href="/play"
                prefetch={false}
                className="inline-flex min-h-11 items-center rounded-lg border border-border-subtle bg-page px-4 py-2 text-ink-muted transition hover:border-accent hover:text-ink"
              >
                Learn &amp; play →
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

      {/* Public Market Telemetry & Pricing Desk */}
      {telemetry && <MarketTelemetryDesk telemetry={telemetry} compact />}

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

      {/* Open-Source Infrastructure Foundations */}
      <section lang="en" aria-labelledby="home-foundations">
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
