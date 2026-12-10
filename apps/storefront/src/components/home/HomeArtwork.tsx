import Image from "next/image";
import Link from "next/link";
import { HOME_ARTWORK, HOME_ARTWORK_REVIEW } from "@/content/art/featured";

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

/** A local, credited public-domain woodblock artwork framed for the dark vault. */
export default function HomeArtwork() {
  return (
    <figure
      lang="en"
      className="tech-card-frame mx-auto flex w-full max-w-[460px] flex-col overflow-hidden rounded-xl p-5"
    >
      <div className="mb-4 flex items-center justify-between gap-3 font-mono text-[11px] font-semibold uppercase tracking-[0.12em]">
        <span className="rounded border border-warning/40 bg-surface-subtle px-2.5 py-1 text-warning">
          Japanese woodblock
        </span>
        <span className="text-ink-faint">{HOME_ARTWORK.date} · PUBLIC DOMAIN</span>
      </div>

      <div className="rounded-lg border border-border-subtle bg-page p-4">
        <Link
          href={HOME_ARTWORK.contentHref}
          prefetch={false}
          aria-label="Explore the art behind the cards"
          className="relative mx-auto block max-w-[250px] border border-border-strong bg-surface p-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent sm:max-w-[270px]"
        >
          <span aria-hidden="true" className="brand-decoration absolute -left-1.5 -top-1.5 h-3 w-3 border-l-2 border-t-2 border-accent" />
          <span aria-hidden="true" className="brand-decoration absolute -bottom-1.5 -right-1.5 h-3 w-3 border-b-2 border-r-2 border-accent" />
          <Image
            src={HOME_ARTWORK.src}
            width={HOME_ARTWORK.width}
            height={HOME_ARTWORK.height}
            alt={HOME_ARTWORK.alt}
            sizes="(max-width: 640px) 226px, 256px"
            loading="lazy"
            className="h-auto w-full object-contain"
          />
        </Link>
      </div>

      <figcaption className="mt-4 text-xs leading-6 text-ink-muted">
        <p className="flex flex-wrap justify-between gap-x-4">
          <span className="font-semibold text-ink">{HOME_ARTWORK.makerShort}</span>
          <span className="font-mono text-ink-faint">{HOME_ARTWORK.date}</span>
        </p>
        <p>
          {HOME_ARTWORK.displayTitle} ·{" "}
          <a href={HOME_ARTWORK.sourceUrl} className={link}>
            Museum record
          </a>
        </p>
        <details className="mt-1">
          <summary className="min-h-11 cursor-pointer py-2 text-ink underline decoration-border-strong underline-offset-4">
            Artwork details &amp; credit
          </summary>
          <dl className="space-y-2 border-l border-border-subtle pb-3 pl-3">
            <div><dt className="font-medium text-ink">Title</dt><dd>{HOME_ARTWORK.title}</dd></div>
            <div><dt className="font-medium text-ink">Maker</dt><dd>{HOME_ARTWORK.artist}</dd></div>
            <div><dt className="font-medium text-ink">Date</dt><dd>{HOME_ARTWORK.date}</dd></div>
            <div><dt className="font-medium text-ink">Medium</dt><dd>{HOME_ARTWORK.medium}</dd></div>
            <div><dt className="font-medium text-ink">Credit</dt><dd>{HOME_ARTWORK.credit}</dd></div>
            <div>
              <dt className="font-medium text-ink">Source and rights</dt>
              <dd>
                <a href={HOME_ARTWORK.sourceUrl} className={link}>{HOME_ARTWORK.sourceName}</a> · {HOME_ARTWORK.rights}, as declared by the museum.
              </dd>
            </div>
          </dl>
          <p className="pb-3">
            Source record checked {HOME_ARTWORK_REVIEW.checkedOn}. This record concerns this artwork only.
          </p>
        </details>
        <nav aria-label="Art and stories" className="mt-2 flex flex-wrap gap-x-5 border-t border-border-subtle pt-2">
          <Link href="/lineage" prefetch={false} className={`${link} inline-flex min-h-11 items-center`}>
            Art behind the cards
          </Link>
          <Link href="/gallery-next-door" prefetch={false} className={`${link} inline-flex min-h-11 items-center`}>
            Explore Artbitrage
          </Link>
        </nav>
      </figcaption>
    </figure>
  );
}
