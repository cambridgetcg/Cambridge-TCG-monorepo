import Image from "next/image";
import Link from "next/link";
import { ONE_PIECE_CARDS, type OnePieceEditorialCard } from "@/content/art/one-piece";

/** Complete official samples, with a small, manually maintained source record. */
export default function OnePieceCards({ cards = ONE_PIECE_CARDS }: { cards?: readonly OnePieceEditorialCard[] } = {}) {
  const visibleCards = cards.filter((card) => card.visible);
  if (!visibleCards.length) return null;

  const credits = [...new Set(visibleCards.map((card) => card.attribution))];

  return (
    <section lang="en" aria-labelledby="one-piece-cards-title" className="border-t border-border-subtle py-10 sm:py-14">
      <div className="mb-8 max-w-xl">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-accent">One Piece · Official English samples</p>
        <h2 id="one-piece-cards-title" className="font-display text-3xl leading-tight text-ink sm:text-4xl">The crew, in cards.</h2>
        <p className="mt-3 text-sm leading-7 text-ink-muted sm:text-base">{visibleCards.length === 3 ? "Three starting points. " : ""}Follow the artwork, then explore the record.</p>
      </div>

      <div className="grid gap-8 sm:grid-cols-3 sm:gap-5 lg:gap-10">
        {visibleCards.map((card) => (
          <figure key={card.cardNumber} className="min-w-0">
            <Link
              href={`/prices/search?game=op&q=${encodeURIComponent(card.cardNumber)}`}
              prefetch={false}
              aria-label={`Explore ${card.name} (${card.cardNumber})`}
              className="block border border-border-subtle bg-surface px-4 py-6 transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent sm:px-3 sm:py-5 lg:p-7"
            >
              <Image
                src={card.src}
                width={card.width}
                height={card.height}
                alt={card.alt}
                unoptimized
                loading="lazy"
                sizes="(max-width: 639px) 220px, (max-width: 1023px) 26vw, 260px"
                className="mx-auto h-auto w-full max-w-[220px] object-contain sm:max-w-[260px]"
              />
            </Link>
            <figcaption className="mt-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">{card.setLabel}</p>
              <h3 className="mt-1 text-lg font-semibold text-ink">{card.name}</h3>
              <div className="flex flex-wrap items-center justify-between gap-x-3">
                <p className="font-mono text-xs text-ink-muted">{card.cardNumber}</p>
                <a href={card.sourceUrl} aria-label={`Official card record for ${card.name}`} className="inline-flex min-h-11 items-center text-xs text-accent underline underline-offset-4">Official card record ↗</a>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="mt-6 border-t border-border-subtle pt-4 text-xs leading-6 text-ink-muted">
        {credits.map((credit) => <p key={credit}>{credit}</p>)}
        <p>Cambridge TCG is independent and is not affiliated with BANDAI or ONE PIECE.</p>
      </div>
    </section>
  );
}
