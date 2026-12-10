import Image from "next/image";
import Link from "next/link";
import { ONE_PIECE_CARDS, type OnePieceEditorialCard } from "@/content/art/one-piece";

/** Bounded editorial card samples framed inside the dark tech-vault card grid. */
export default function OnePieceCards({ cards = ONE_PIECE_CARDS }: { cards?: readonly OnePieceEditorialCard[] } = {}) {
  const visible = cards.filter((card) => card.visible);
  if (visible.length === 0) return null;
  const credits = [...new Set(visible.map((card) => card.attribution))];

  return (
    <section
      lang="en"
      aria-labelledby="one-piece-cards-heading"
      className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-7"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-5">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
            Official English samples · BANDAI
          </p>
          <h2
            id="one-piece-cards-heading"
            className="brand-editorial mt-2 text-2xl tracking-[-0.025em] text-ink sm:text-3xl"
          >
            The crew, in cards.
          </h2>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-ink-muted">
            Three verified One Piece TCG card specimens linked directly into our structural price search and official publisher records.
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm">
          <Link
            href="/prices/one-piece"
            prefetch={false}
            className="inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-4 hover:text-accent-strong"
          >
            Browse One Piece sets →
          </Link>
          <Link
            href="/media"
            prefetch={false}
            className="inline-flex min-h-11 items-center text-ink-muted underline underline-offset-4 hover:text-ink"
          >
            Full art vault →
          </Link>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((card) => (
          <figure
            key={card.cardNumber}
            className="tech-card-frame flex flex-col overflow-hidden rounded-xl p-4 sm:p-5"
          >
            <div className="mb-3 flex items-center justify-between gap-2 font-mono text-[11px]">
              <span className="rounded border border-border-strong bg-page px-2 py-0.5 font-semibold text-accent">
                {card.cardNumber}
              </span>
              <span className="uppercase tracking-[0.1em] text-ink-faint">{card.setLabel}</span>
            </div>

            <Link
              href={`/prices/search?game=op&q=${encodeURIComponent(card.cardNumber)}`}
              prefetch={false}
              aria-label={`Look up ${card.name} (${card.cardNumber})`}
              className="block rounded-lg border border-border-subtle bg-page p-3 transition hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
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

            <figcaption className="mt-4 flex flex-1 flex-col">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
                {card.setLabel}
              </p>
              <h3 className="mt-1 text-lg font-semibold text-ink">{card.name}</h3>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 border-t border-border-subtle pt-3">
                <p className="font-mono text-xs text-ink-muted">{card.cardNumber}</p>
                <a
                  href={card.sourceUrl}
                  aria-label={`Official card record for ${card.name}`}
                  className="inline-flex min-h-11 items-center text-xs font-medium text-accent underline underline-offset-4 hover:text-accent-strong"
                >
                  Official card record ↗
                </a>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="mt-6 border-t border-border-subtle pt-4 font-mono text-[11px] leading-6 text-ink-faint">
        {credits.map((credit) => (
          <p key={credit}>{credit}</p>
        ))}
        <p>Cambridge TCG is independent and is not affiliated with BANDAI or ONE PIECE.</p>
      </div>
    </section>
  );
}
