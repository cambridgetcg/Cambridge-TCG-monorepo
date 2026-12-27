/**
 * /product/[sku] — the card's reference page.
 *
 * Collectors-first (docs/decisions/2026-07-06-collectors-first.md): the
 * platform no longer sells. This page keeps the card's identity — art,
 * set, rarity — says why the old reference price is withheld,
 * and points the one strong CTA at the collectors' market, where the
 * card actually trades. Add-to-cart, stock counts, and the we-buy desk
 * died with the shop; portfolio tracking and browsing survive.
 */

import type { Metadata } from "next";
import { listSourceMeta } from "@cambridge-tcg/data-ingest";
import { fetchCardDetailed, fetchPrices, cardAltText } from "@/lib/wholesale/client";
import { retailPrice } from "@/lib/pricing";
import { getUnifiedMarketView } from "@/lib/market/unified";
import { buildCardEvidence } from "@/lib/evidence/card";
import { MoneyDisplay } from "@/lib/ui";
import { notFound, redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import AddToPortfolio from "@/components/product/AddToPortfolio";
import ExternalBuyLinks from "@/components/product/ExternalBuyLinks";
import AnsweringRhyme from "@/components/product/AnsweringRhyme";
import CardEvidence from "@/components/product/CardEvidence";
import CollectorWitnessPanel from "@/components/product/CollectorWitnessPanel";
import CardGrid from "@/components/catalog/CardGrid";
import { Provenance, WhyLink, Audience, Palettes } from "@/lib/ui";
import { TONE_COLOR } from "@/lib/ui/Badge";
import { gameFromSku, gameBrand, isSkuGameSlug } from "@/lib/games/sku-game";
import { getPriceGuideConfig } from "@/lib/prices/games-config";
import { weatherClass } from "@/lib/wardrobe/weather";
import { parseSkuShape } from "@/lib/search/resolver";
import { SHARE_CARD, shareableImageUrl } from "@/lib/share-card";
import { JsonLd } from "@/components/site/JsonLd";
import { CardImagePlaceholder } from "@/lib/ui/CardImagePlaceholder";

export async function generateMetadata({ params }: { params: Promise<{ sku: string }> }): Promise<Metadata> {
  const { sku } = await params;
  const { card, source } = await fetchCardDetailed(sku);
  if (source === "unavailable") return { title: "Card Reference — Cambridge TCG" };
  if (!card) return { title: "Card Not Found — Cambridge TCG" };

  const name = card.name_en || card.name || card.card_number;
  const set = card.set_name || card.set_code || "";
  const image = shareableImageUrl(card.image_url);

  return {
    title: `${name} ${card.card_number} — Card Reference — Cambridge TCG`,
    description: `${name} (${card.card_number}) from ${set}. Card identity and source coverage. Public card data with response-specific reuse rights.`,
    openGraph: {
      title: `${name} ${card.card_number}`,
      description: `${card.card_number} · ${set} · ${card.rarity || ""}`,
      images: image ? [{ url: image }] : [SHARE_CARD],
    },
  };
}

function rarityBadgeClasses(rarity: string | null): string | null {
  if (!rarity) return null;
  const r = rarity.toUpperCase();
  if (r === "SR" || r === "SEC" || r === "SP" || r === "SCR" || r === "L")
    return "bg-warning/20 text-warning";
  if (r === "R" || r === "RR" || r === "SSR")
    return "bg-[#6a5a8f]/15 text-[#6a5a8f]";
  if (r === "UC")
    return "bg-info/20 text-info";
  if (r === "C")
    return "bg-surface-subtle text-ink-muted";
  return null;
}

export default async function ProductPage({ params }: { params: Promise<{ sku: string }> }) {
  const { sku } = await params;
  const { card, source } = await fetchCardDetailed(sku);
  // An outage must not read as a card that does not exist.
  if (source === "unavailable") throw new Error("Card catalogue temporarily unavailable");
  if (!card) notFound();
  // A plain SKU or another spelling: one address per card, as on /market.
  if (card.sku !== sku) redirect(`/product/${encodeURIComponent(card.sku)}`);

  // Independent reads stay independent: a missing market or evidence
  // source must not take the card's reference page down with it.
  const [related, market] = await Promise.all([
    card.set_code
      ? fetchPrices({ set: card.set_code, limit: 7 }).catch(() => ({ items: [] }))
      : Promise.resolve({ items: [] }),
    getUnifiedMarketView(sku).catch(() => null),
  ]);
  const relatedCards = related.items.filter((c) => c.sku !== card.sku).slice(0, 6);

  const rarityClasses = rarityBadgeClasses(card.rarity);

  // Derive the game from the SKU via the shared @/lib/games/sku-game map
  // (one truth: it handles both production's legacy prefix-typed SKUs
  // like PK-SV2A-011-JP and canonical <game>-<set>-<number>-<lang>
  // SKUs). The old canonical-only parse yielded "pk" which matched no
  // game_code, so every pokemon/dragon-ball page silently wore the One
  // Piece breadcrumb and brand. Underivable SKUs (SEALED-, unknown
  // prefixes) fall back to One Piece, the catalog's founding game.
  const gameSlug = gameFromSku(card.sku) ?? "one-piece";
  const gameConfig = getPriceGuideConfig(gameSlug) ?? null;
  const gameLabel = gameConfig?.short_name ?? "One Piece";
  const brandName = gameBrand(gameSlug);
  const cardName = card.name_en || card.name || card.card_number;
  const evidence = buildCardEvidence({
    sku: card.sku,
    game: parseSkuShape(card.sku)?.game ?? null,
    referenceAmountGbp: retailPrice(card.price_gbp, card.channel_price),
    referenceObservedAt: card.updated_at,
    market,
    sources: listSourceMeta(),
  });

  // JSON-LD structured data — Product identity WITHOUT an Offer block.
  // The platform sells nothing, so schema.org must not claim a
  // first-party sale; collector listings live at /market/[sku].
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${cardName} ${card.card_number}`,
    description: `${cardName} from ${card.set_name || ""} (${card.card_number}). ${card.rarity || ""} rarity. Japanese. Reference data and collector listings at Cambridge TCG.`,
    image: shareableImageUrl(card.image_url) ?? undefined,
    sku: card.sku,
    brand: { "@type": "Brand", name: brandName },
    category: "Trading Cards",
    url: `https://cambridgetcg.com/product/${sku}`,
  };

  const bestAsk = market && market.asks.length > 0 ? parseFloat(market.asks[0].price) : null;
  const bestBid = market?.best_bid ?? null;
  const hasPulse = bestAsk !== null || bestBid !== null;

  return (
    <>
    <JsonLd data={jsonLd} />
    <Audience kind="consumer" contexts={["product-detail"]} />
    <div className="max-w-6xl mx-auto px-4 py-12">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-ink-faint mb-8">
        <Link href="/" className="hover:text-ink transition">Home</Link>
        <span>/</span>
        <Link href={`/catalog?game=${gameSlug}`} className="hover:text-ink transition">{gameLabel}</Link>
        {card.set_name && (
          <>
            <span>/</span>
            <Link
              href={`/catalog?game=${gameSlug}&set=${card.set_code}`}
              className="hover:text-ink transition"
            >
              {card.set_name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-ink-muted">{card.card_number}</span>
      </nav>

      {/* The game weather follows the derivable game only — a SEALED- box
          keeps the breadcrumb's one-piece fallback but wears no sky it
          can't honestly claim (spec 2026-07-07 §4). */}
      <div className={`grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-12 ${weatherClass(gameFromSku(card.sku))}`}>
        {/* Card image */}
        <div
          className="wardrobe-aura"
          style={{ "--aura": TONE_COLOR[Palettes.RarityPalette[card.rarity ?? ""] ?? "neutral"] } as React.CSSProperties}
        >
          <div className="relative aspect-[3/4] wardrobe-panel overflow-hidden">
            {card.image_url ? (
              <Image
                src={card.image_url}
                alt={cardAltText(card)}
                fill
                className="object-contain"
                priority
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center p-6">
                <CardImagePlaceholder className="h-full w-auto" />
              </div>
            )}
          </div>
        </div>

        {/* Card details */}
        <div className="flex flex-col gap-6">
          <div>
            <div className="flex items-center gap-2 text-sm text-ink-muted uppercase tracking-wider">
              <span>{card.set_name}</span>
              {card.rarity && rarityClasses && (
                <span className={`px-2 py-0.5 text-xs font-bold rounded-full normal-case ${rarityClasses}`}>
                  {card.rarity}
                </span>
              )}
            </div>
            <h1 className="text-3xl font-display font-semibold mt-1">{card.name_en || card.name}</h1>
            <p className="text-ink-muted mt-1">{card.card_number}</p>
            {/* The date of the card's record, so kept away from the price. */}
            <div className="mt-2">
              <Provenance kind="synced" source="wholesale" at={card.updated_at} />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs text-ink-muted uppercase tracking-wider">Reference price</span>
            <div className="text-2xl font-display font-semibold text-ink">Withheld</div>
            <p className="text-sm text-ink-muted">
              Our old catalogue prices are withheld because their source permissions are unverified.
              A missing price is not zero.
            </p>
            <div className="flex items-center gap-3">
              <WhyLink href="/methodology/pricing" tooltip="Why is this withheld?" />
              <Link href="#evidence" className="text-xs text-accent hover:text-accent-strong transition">
                See evidence &darr;
              </Link>
            </div>
            <p className="text-xs text-ink-faint">
              Cambridge TCG doesn&apos;t buy or sell cards, and new paid marketplace orders were
              retired on 23 September 2026.
            </p>
          </div>

          {/* Market record — order-book history; new paid orders retired 2026-09-23 */}
          <Link
            href={`/market/${sku}`}
            className="inline-flex items-center justify-center px-8 py-4 bg-ink text-page font-bold rounded-lg hover:opacity-90 transition text-lg"
          >
            Market record &rarr;
          </Link>

          {/* Track in Portfolio */}
          <AddToPortfolio
            sku={card.sku}
            name={card.name_en || card.name || card.card_number}
            cardNumber={card.card_number}
            setCode={card.set_code}
            setName={card.set_name}
            imageUrl={card.image_url}
            rarity={card.rarity}
          />

          {/* Collector market pulse */}
          {hasPulse ? (
            <div className="bg-surface border border-border-subtle rounded-lg p-4 flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-ink-muted uppercase tracking-wider">Open orders (placed before 23 September 2026)</h3>
              {bestAsk !== null && (
                <div className="text-sm text-ink-muted">
                  Lowest open ask:{" "}
                  <MoneyDisplay value={bestAsk} className="text-ask font-medium" />
                  {" "}&nbsp;
                  <Link
                    href={`/market/${sku}`}
                    className="text-accent hover:text-accent-strong font-medium transition"
                  >
                    See listings
                  </Link>
                </div>
              )}
              {bestBid !== null && (
                <div className="text-sm text-ink-muted">
                  Highest buy offer:{" "}
                  <MoneyDisplay value={bestBid} className="text-bid font-medium" />
                </div>
              )}
              <Link
                href={`/market/${sku}`}
                className="text-sm text-ink-faint hover:text-ink transition"
              >
                View full order book &rarr;
              </Link>
            </div>
          ) : (
            <p className="text-sm text-ink-faint">
              No open asks or bids for this card. New paid listings and bids were
              retired on 23 September 2026.
            </p>
          )}

          {/* Find this card elsewhere — routes outward to the other channels
              (CardRush/Cardmarket/eBay). Sits below the market CTA so the
              collectors' market stays the primary door; the guide at
              /guides/buying explains each channel's cost, wait and fees. */}
          {/* Buy-links exist for the confirmed trio only; other games'
              SKUs (Atlas-wide resolution) simply skip the strip rather
              than borrow One Piece's channels. */}
          {isSkuGameSlug(gameSlug) && (
            <ExternalBuyLinks card={card} gameSlug={gameSlug} />
          )}
        </div>
      </div>

      <CardEvidence model={evidence} />
      <CollectorWitnessPanel sku={card.sku} />

      {/* A relation appears only when the bounded, human-reviewable corpus
          has one for this exact SKU. It keeps interpretation, evidence, and
          each object's rights visible instead of inferring influence. */}
      <AnsweringRhyme sku={card.sku} />

      {/* Related cards */}
      {relatedCards.length > 0 && (
        <div className="mt-16">
          <h2 className="text-xl font-bold text-ink mb-2">More from this set</h2>
          <p className="text-sm text-ink-faint mb-4">Other cards from {card.set_name}</p>
          <CardGrid cards={relatedCards} />
        </div>
      )}
    </div>
    </>
  );
}
