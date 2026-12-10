import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageLayout } from "@/lib/ui/PageLayout";
import { PageHeader } from "@/lib/ui/PageHeader";
import { Audience, audienceMetadata } from "@/lib/ui/Audience";
import { Provenance } from "@/lib/ui/Provenance";
import { SHARE_CARD } from "@/lib/share-card";
import {
  EDITORIAL_ARTWORKS,
  EDITORIAL_MEDIA_DISCLOSURE,
  MUSEUM_ARCHIVE_PLATES,
} from "@/content/art/media";
import OnePieceCards from "@/components/home/OnePieceCards";
import { getGalleryPieces, type GalleryPiece } from "@/lib/cards/gallery";
import { getNamedHands } from "@/lib/cards/artists";
import { INFOGRAPHIC_CATALOG } from "@/lib/infographics/catalog";

export const metadata: Metadata = {
  title: "TCG Media, Card Art & Visual Archive — Cambridge TCG",
  description:
    "Original tech-editorial trading card artwork, credited official card samples, parallel-art vault pieces, named illustrators, open-access museum printmaking plates, and downloadable infographics.",
  openGraph: {
    title: "TCG Media, Card Art & Visual Archive — Cambridge TCG",
    description:
      "Explore Cambridge TCG's visual archive: bespoke editorial art, credited official card samples, parallel art, and museum woodblock lineage.",
    images: [SHARE_CARD],
  },
  other: audienceMetadata("consumer", ["media", "art", "culture", "cards"]),
};

export default async function MediaArchivePage() {
  let parallelPieces: GalleryPiece[] = [];
  let namedHandsCount: number | null = null;

  try {
    const [pieces, hands] = await Promise.all([
      getGalleryPieces(8).catch(() => [] as GalleryPiece[]),
      getNamedHands().catch(() => null),
    ]);
    parallelPieces = pieces;
    if (hands) namedHandsCount = hands.length;
  } catch {
    // Database may not be reachable in offline builds; curated local media still renders.
  }

  return (
    <PageLayout width="wide" className="space-y-12">
      <Audience kind="consumer" contexts={["media", "art", "culture", "cards"]} />
      <PageHeader
        title="TCG Media &amp; Art Vault"
        size="large"
        description="Where trading card craftsmanship meets market telemetry: bespoke editorial illustrations, credited official card samples, parallel-art pulls, named illustrators, and open-access printmaking plates."
        provenance={
          <Provenance
            kind={parallelPieces.length > 0 ? "synced" : "snapshot"}
            by="Cambridge TCG editorial media &amp; museum records"
          />
        }
        action={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/infographics"
              prefetch={false}
              className="inline-flex min-h-11 items-center rounded-lg bg-highlight px-4 py-2 text-sm font-semibold text-ink-on-highlight transition hover:opacity-90"
            >
              Open Infographics Studio →
            </Link>
            <Link
              href="/artists"
              prefetch={false}
              className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:border-accent hover:text-accent"
            >
              {namedHandsCount !== null
                ? `Named Illustrators (${namedHandsCount}) →`
                : "Named Illustrators →"}
            </Link>
          </div>
        }
      />

      {/* 1. Bespoke Tech-Editorial Art Series */}
      <section lang="en" aria-labelledby="editorial-art-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              SERIES 01 · CAMBRIDGE TCG ORIGINAL ARTWORK
            </p>
            <h2 id="editorial-art-heading" className="brand-editorial mt-1 text-2xl text-ink sm:text-3xl">
              Tech-editorial visual plates
            </h2>
          </div>
          <p className="max-w-md text-xs leading-5 text-ink-faint">{EDITORIAL_MEDIA_DISCLOSURE}</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {EDITORIAL_ARTWORKS.map((art) => (
            <figure
              key={art.id}
              className="tech-card-frame flex flex-col overflow-hidden rounded-xl"
            >
              <div className="relative aspect-[16/9] overflow-hidden border-b border-border-subtle bg-page">
                <Image
                  src={art.src}
                  alt={art.alt}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
                <span className="absolute right-3 top-3 rounded border border-border-strong bg-page/90 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink">
                  {art.aspectLabel} · {art.width}×{art.height}
                </span>
              </div>
              <figcaption className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
                    {art.category}
                  </span>
                  <div className="flex items-center gap-1" aria-hidden="true">
                    {art.palette.map((hex) => (
                      <span
                        key={hex}
                        className="h-3 w-3 rounded-full border border-border-strong"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
                <h3 className="mt-2 text-lg font-semibold text-ink">{art.title}</h3>
                <p className="mt-1 text-sm leading-6 text-ink-muted">{art.subtitle}</p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-4 text-xs">
                  <span className="font-mono text-ink-faint">{art.credit}</span>
                  <Link
                    href={art.relatedHref}
                    prefetch={false}
                    className="font-semibold text-accent underline underline-offset-4 hover:text-accent-strong"
                  >
                    {art.relatedLabel} →
                  </Link>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* 2. Credited Official Card Samples */}
      <OnePieceCards />

      {/* 3. Live Parallel-Art Wall (DB-backed when available) */}
      {parallelPieces.length > 0 && (
        <section lang="en" aria-labelledby="parallel-wall-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4 border-t border-border-subtle pt-8">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
                SERIES 03 · PARALLEL &amp; SPECIAL ART PRINTS
              </p>
              <h2 id="parallel-wall-heading" className="brand-editorial mt-1 text-2xl text-ink sm:text-3xl">
                Official parallel-art specimens
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-muted">
                Live official sample printings from the cleared card-image vault. Every piece
                renders its rightsholder copyright line and illustrator credit where recorded.
              </p>
            </div>
            <Link
              href="/artists"
              prefetch={false}
              className="text-sm font-semibold text-accent underline underline-offset-4 hover:text-accent-strong"
            >
              Browse all named illustrators →
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {parallelPieces.map((piece) => (
              <figure
                key={piece.sku}
                className="tech-card-frame flex flex-col overflow-hidden rounded-xl p-4"
              >
                <Link
                  href={`/prices/search?game=op&q=${encodeURIComponent(`${piece.set_code}-${piece.card_number}`)}`}
                  prefetch={false}
                  className="block rounded-lg border border-border-subtle bg-page p-2"
                >
                  <img
                    src={piece.image_url}
                    alt={piece.name ? `${piece.name} (${piece.set_code}-${piece.card_number})` : `${piece.set_code}-${piece.card_number}`}
                    loading="lazy"
                    className="mx-auto aspect-[600/838] w-full max-w-[220px] object-contain"
                  />
                </Link>
                <figcaption className="mt-3 flex flex-1 flex-col">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-accent">
                    <span>{piece.set_code}-{piece.card_number}</span>
                    <span>{piece.variant_label}</span>
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-ink">
                    {piece.name ?? `${piece.set_code}-${piece.card_number}`}
                  </h3>
                  {piece.artist && (
                    <p className="mt-0.5 text-xs text-secondary">Illust: {piece.artist}</p>
                  )}
                  <p className="mt-auto pt-2 font-mono text-[10px] leading-4 text-ink-faint">
                    {piece.attribution}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* 4. Open-Access Museum Printmaking Lineage */}
      <section lang="en" aria-labelledby="museum-plates-heading" className="space-y-5 border-t border-border-subtle pt-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-warning">
              SERIES 04 · PUBLIC-DOMAIN PRINTMAKING LINEAGE
            </p>
            <h2 id="museum-plates-heading" className="brand-editorial mt-1 text-2xl text-ink sm:text-3xl">
              Museum plates behind the cards
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-muted">
              Open-access Japanese woodblock prints from The Met, Art Institute of Chicago, and
              Cleveland Museum of Art — the craft lineage connecting 18th-century mica grounds to
              modern holofoils.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <Link href="/culture" prefetch={false} className="text-accent underline underline-offset-4">
              Culture floor plan →
            </Link>
            <Link href="/gallery-next-door" prefetch={false} className="text-accent underline underline-offset-4">
              Artbitrage gallery →
            </Link>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {MUSEUM_ARCHIVE_PLATES.map((plate) => (
            <figure
              key={plate.id}
              className="tech-card-frame flex flex-col overflow-hidden rounded-xl"
            >
              <Link
                href={plate.href}
                prefetch={false}
                className="relative block aspect-[4/5] overflow-hidden border-b border-border-subtle bg-page"
              >
                <Image
                  src={plate.src}
                  alt={plate.alt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover"
                />
              </Link>
              <figcaption className="flex flex-1 flex-col p-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-warning">
                  {plate.date} · {plate.institution}
                </p>
                <h3 className="mt-1.5 text-sm font-semibold text-ink">{plate.title}</h3>
                <p className="mt-0.5 text-xs text-ink-muted">{plate.artist}</p>
                <p className="mt-auto pt-3 font-mono text-[10px] text-ink-faint">{plate.rights}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* 5. Infographics Cross-Link Strip */}
      <section
        lang="en"
        aria-labelledby="media-infographics-strip"
        className="rounded-xl border border-border-subtle bg-surface p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              EXPORTABLE DATA GRAPHICS
            </p>
            <h2 id="media-infographics-strip" className="brand-editorial mt-1 text-2xl text-ink">
              Turn live Cambridge TCG data into shareable graphics
            </h2>
          </div>
          <Link
            href="/infographics"
            prefetch={false}
            className="inline-flex min-h-11 items-center rounded-lg bg-highlight px-4 py-2 text-sm font-semibold text-ink-on-highlight transition hover:opacity-90"
          >
            Launch Infographics Studio →
          </Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {INFOGRAPHIC_CATALOG.map((item) => (
            <Link
              key={item.slug}
              href={`/infographics?slug=${item.slug}`}
              prefetch={false}
              className="rounded-lg border border-border-subtle bg-page p-4 transition hover:border-accent"
            >
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                {item.categoryLabel}
              </p>
              <p className="mt-1 text-sm font-semibold text-ink">{item.title}</p>
              <p className="mt-1 font-mono text-[11px] text-ink-faint">16:9 · 4:5 · 9:16 PNG/SVG</p>
            </Link>
          ))}
        </div>
      </section>
    </PageLayout>
  );
}
