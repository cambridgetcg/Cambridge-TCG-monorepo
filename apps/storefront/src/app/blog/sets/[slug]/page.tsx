import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageLayout } from "@/lib/ui/PageLayout";
import { Audience, audienceMetadata } from "@/lib/ui/Audience";
import { Provenance } from "@/lib/ui/Provenance";
import { JsonLd } from "@/components/site/JsonLd";
import { SHARE_CARD } from "@/lib/share-card";
import {
  BOOSTER_SET_DOSSIERS,
  getBlogArticleBySlug,
  getBoosterSetBySlug,
} from "@/lib/blog";
import { getGalleryPieces, type GalleryPiece } from "@/lib/cards/gallery";

interface Props {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return BOOSTER_SET_DOSSIERS.map((dossier) => ({ slug: dossier.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const dossier = getBoosterSetBySlug(slug);
  if (!dossier) return { title: "Set Dossier Not Found — Cambridge TCG" };

  return {
    title: `${dossier.title} | Cambridge TCG`,
    description: dossier.summary,
    openGraph: {
      title: dossier.title,
      description: dossier.summary,
      type: "article",
      siteName: "Cambridge TCG",
      images: [SHARE_CARD],
    },
    alternates: { canonical: `https://cambridgetcg.com/blog/sets/${dossier.slug}` },
    other: audienceMetadata("consumer", ["blog", "sets", dossier.gameSlug, "pulls"]),
  };
}

const CONFIDENCE_CLASS = {
  high: "text-ok border-ok/40",
  medium: "text-warning border-warning/40",
  low: "text-ink-faint border-border-subtle",
} as const;

const RISK_BADGE = {
  extreme: "border-danger/60 text-danger",
  high: "border-warning/60 text-warning",
  moderate: "border-accent/40 text-accent",
} as const;

export default async function BoosterSetDossierPage({ params }: Props) {
  const { slug } = await params;
  const dossier = getBoosterSetBySlug(slug);
  if (!dossier) notFound();

  let dbParallels: GalleryPiece[] = [];
  if (dossier.enrichWithDbGallery) {
    try {
      dbParallels = await getGalleryPieces(8).catch(() => [] as GalleryPiece[]);
    } catch {
      // Offline / static builds gracefully render curated specimens alone.
    }
  }

  const relatedArticles = dossier.relatedArticleSlugs
    .map((s) => getBlogArticleBySlug(s))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const faqJsonLd =
    dossier.faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: dossier.faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: { "@type": "Answer", text: faq.answer },
          })),
        }
      : null;

  return (
    <PageLayout width="wide" className="space-y-10">
      {faqJsonLd && <JsonLd data={faqJsonLd} />}
      <Audience kind="consumer" contexts={["blog", "sets", dossier.gameSlug, "pulls"]} />

      {/* Header */}
      <header className="space-y-4 border-b border-border-subtle pb-8">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-wider">
          <Link href="/blog/sets" className="text-ink-faint hover:text-accent">
            ← All Set Dossiers
          </Link>
          <span aria-hidden="true" className="text-ink-faint">
            /
          </span>
          <span className="rounded border border-border-subtle bg-surface px-2.5 py-0.5 text-accent">
            {dossier.gameName}
          </span>
          <span className="text-ink-faint">{dossier.setCode}</span>
          <span aria-hidden="true" className="text-ink-faint">
            ·
          </span>
          <span className="text-ink-faint">{dossier.releaseEra}</span>
        </div>

        <h1 className="brand-editorial text-3xl text-ink sm:text-4xl">{dossier.title}</h1>
        <p className="max-w-3xl text-base leading-relaxed text-ink-muted">{dossier.summary}</p>
        <p className="font-mono text-xs text-ink-faint">Region scope: {dossier.regionScope}</p>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Provenance
            kind={dbParallels.length > 0 ? "synced" : "snapshot"}
            by={`Audited ${dossier.reviewedOn} · Cambridge TCG pulls & set dossier`}
          />
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/tools/pull-odds?game=${dossier.pullsSlug}`}
              className="inline-flex min-h-11 items-center rounded-lg bg-highlight px-4 py-2 font-mono text-xs font-semibold text-ink-on-highlight hover:opacity-90"
            >
              Run Pull-Odds Math →
            </Link>
            <Link
              href={`/blog/studio?mode=set-hits&target=${dossier.slug}`}
              className="inline-flex min-h-11 items-center rounded-lg border border-accent bg-accent-wash px-4 py-2 font-mono text-xs font-semibold text-accent hover:text-accent-strong"
            >
              Generate Content Brief →
            </Link>
          </div>
        </div>
      </header>

      {/* 1. Headline Chase Hits & Credited Images */}
      <section aria-labelledby="chase-hits-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              SECTION 01 · CHASE HITS &amp; CREDITED VISUALS
            </p>
            <h2 id="chase-hits-heading" className="brand-editorial mt-1 text-2xl text-ink">
              Headline hits, pull notes &amp; counterfeit risk
            </h2>
          </div>
          <Link
            href={`/blog/authentication/${dossier.gameSlug}`}
            className="font-mono text-xs font-semibold text-accent underline underline-offset-4"
          >
            Open {dossier.gameName} Fake-Check Manual →
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {dossier.hitCards.map((hit) => (
            <figure
              key={hit.id}
              className="tech-card-frame flex flex-col overflow-hidden rounded-xl p-4"
            >
              {hit.imageUrl ? (
                <div className="relative mx-auto aspect-[600/838] w-full max-w-[230px] overflow-hidden rounded-lg border border-border-subtle bg-page">
                  <Image
                    src={hit.imageUrl}
                    alt={`${hit.name} (${hit.setLabel} ${hit.cardNumber})`}
                    fill
                    sizes="(max-width: 768px) 80vw, 230px"
                    className="object-contain p-1.5"
                  />
                </div>
              ) : (
                <div className="flex aspect-[16/9] items-center justify-center rounded-lg border border-dashed border-border-subtle bg-page p-4 text-center">
                  <div className="space-y-1">
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
                      {hit.rarityTier}
                    </p>
                    <p className="font-mono text-[11px] text-ink-faint">
                      {hit.setLabel} · {hit.cardNumber}
                    </p>
                  </div>
                </div>
              )}

              <figcaption className="mt-4 flex flex-1 flex-col space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
                  <span className="text-accent">{hit.cardNumber}</span>
                  <span className={`rounded border px-2 py-0.5 ${RISK_BADGE[hit.fakeRisk]}`}>
                    {hit.fakeRisk} fake risk
                  </span>
                </div>
                <h3 className="text-base font-semibold text-ink">{hit.name}</h3>
                <p className="font-mono text-xs text-ink-muted">{hit.rarityTier}</p>
                {hit.artist && (
                  <p className="font-mono text-xs text-secondary">Illust: {hit.artist}</p>
                )}
                <p className="rounded-md border border-border-subtle bg-page px-3 py-2 text-xs leading-5 text-ink">
                  <strong className="text-accent">Pull note:</strong> {hit.pullNote}
                </p>
                <p className="text-xs leading-5 text-ink-muted">{hit.expertNote}</p>
                <p className="mt-auto border-t border-border-subtle pt-2.5 font-mono text-[10px] leading-4 text-ink-faint">
                  {hit.attribution}
                  {hit.sourceUrl && (
                    <>
                      {" "}
                      ·{" "}
                      <a
                        href={hit.sourceUrl}
                        rel="noopener noreferrer"
                        className="text-accent hover:underline"
                      >
                        source ↗
                      </a>
                    </>
                  )}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Optional Live Cleared DB Parallel Specimens (e.g. One Piece) */}
      {dbParallels.length > 0 && (
        <section aria-labelledby="live-parallels-heading" className="space-y-4 border-t border-border-subtle pt-8">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
              LIVE CLEARED PARALLEL VAULT
            </p>
            <h2 id="live-parallels-heading" className="brand-editorial mt-1 text-2xl text-ink">
              Official One Piece parallel-art hits
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {dbParallels.map((piece) => (
              <figure
                key={piece.sku}
                className="flex flex-col rounded-xl border border-border-subtle bg-surface p-3.5"
              >
                <div className="rounded-lg border border-border-subtle bg-page p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element -- cleared gallery piece rendered at its source URL */}
                  <img
                    src={piece.image_url}
                    alt={piece.name ? `${piece.name} (${piece.set_code}-${piece.card_number})` : piece.sku}
                    loading="lazy"
                    className="mx-auto aspect-[600/838] w-full max-w-[180px] object-contain"
                  />
                </div>
                <figcaption className="mt-3 flex flex-1 flex-col">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase text-accent">
                    <span>
                      {piece.set_code}-{piece.card_number}
                    </span>
                    <span>{piece.variant_label}</span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-ink">
                    {piece.name ?? `${piece.set_code}-${piece.card_number}`}
                  </p>
                  {piece.artist && (
                    <p className="font-mono text-xs text-secondary">Illust: {piece.artist}</p>
                  )}
                  <p className="mt-auto pt-2 font-mono text-[10px] text-ink-faint">
                    {piece.attribution}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* 2. Pack, Box & Case Anatomy */}
      <section aria-labelledby="anatomy-heading" className="space-y-4 border-t border-border-subtle pt-8">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          SECTION 02 · PACK, BOX &amp; CASE ARCHITECTURE
        </p>
        <h2 id="anatomy-heading" className="brand-editorial text-2xl text-ink">
          What is physically inside the sealed product
        </h2>
        <dl className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-border-subtle bg-surface p-4">
            <dt className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">
              Cards per pack
            </dt>
            <dd className="mt-1.5 text-sm leading-6 text-ink">{dossier.packAnatomy.cardsPerPack}</dd>
          </div>
          <div className="rounded-xl border border-border-subtle bg-surface p-4">
            <dt className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">
              Packs per box
            </dt>
            <dd className="mt-1.5 text-sm leading-6 text-ink">{dossier.packAnatomy.packsPerBox}</dd>
          </div>
          <div className="rounded-xl border border-border-subtle bg-surface p-4">
            <dt className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">
              Boxes per case
            </dt>
            <dd className="mt-1.5 text-sm leading-6 text-ink">{dossier.packAnatomy.boxesPerCase}</dd>
          </div>
        </dl>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-border-subtle bg-surface p-4 space-y-1.5">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
              Guaranteed slots &amp; box floors
            </h3>
            <p className="text-sm leading-6 text-ink-muted">
              {dossier.packAnatomy.guaranteedSlots}
            </p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-surface p-4 space-y-1.5">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-warning">
              Publisher disclosure honesty
            </h3>
            <p className="text-sm leading-6 text-ink-muted">
              {dossier.packAnatomy.publisherDisclosure}
            </p>
          </div>
        </div>
      </section>

      {/* 3. Audited Pull-Rate Table */}
      <section aria-labelledby="pull-rates-heading" className="space-y-4 border-t border-border-subtle pt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              SECTION 03 · AUDITED PULL RATES
            </p>
            <h2 id="pull-rates-heading" className="brand-editorial mt-1 text-2xl text-ink">
              Rarity ratios, sample basis &amp; confidence
            </h2>
          </div>
          <Link
            href={`/pulls/${dossier.pullsSlug}`}
            className="font-mono text-xs font-semibold text-accent underline underline-offset-4"
          >
            Full {dossier.gameName} Odds Room →
          </Link>
        </div>

        <div className="space-y-3">
          {dossier.pullRates.map((row) => (
            <div
              key={row.tier}
              className="rounded-xl border border-border-subtle bg-surface p-4 space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-ink">{row.tier}</h3>
                <span
                  className={`rounded border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${CONFIDENCE_CLASS[row.confidence]}`}
                >
                  {row.confidence} confidence
                </span>
              </div>
              <p className="font-mono text-sm text-accent">{row.rate}</p>
              <p className="text-xs leading-5 text-ink-muted">
                <strong className="text-ink-faint">Basis:</strong> {row.basis}
              </p>
              {row.regionNote && (
                <p className="text-xs leading-5 text-ink-faint">{row.regionNote}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 4. Expert Knowledge, Print QC & Scam Advisory */}
      <section aria-labelledby="expert-heading" className="space-y-5 border-t border-border-subtle pt-8">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          SECTION 04 · EXPERT COLLECTOR KNOWLEDGE &amp; QC
        </p>
        <h2 id="expert-heading" className="brand-editorial text-2xl text-ink">
          What experienced collectors check before buying
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {dossier.expertKnowledge.map((item) => (
            <div
              key={item.heading}
              className="rounded-xl border border-border-subtle bg-surface p-5 space-y-2"
            >
              <h3 className="text-base font-semibold text-ink">{item.heading}</h3>
              <p className="text-sm leading-6 text-ink-muted">{item.body}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-border-subtle bg-surface p-5 space-y-2.5">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
              Print-Wave &amp; Grading QC Notes
            </h3>
            <ul className="space-y-2 text-sm leading-6 text-ink-muted">
              {dossier.printAndQcNotes.map((note) => (
                <li key={note.slice(0, 40)} className="flex gap-2">
                  <span className="text-accent" aria-hidden="true">
                    ·
                  </span>
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>
          <aside className="rounded-xl border border-warning/60 bg-surface-subtle p-5 space-y-2.5">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-warning">
              Counterfeit &amp; Sealed Scam Advisory
            </h3>
            <p className="text-sm leading-6 text-ink">{dossier.scamAndFakeAdvisory}</p>
            <div className="flex flex-wrap gap-3 pt-2 font-mono text-xs">
              <Link
                href={`/blog/authentication/${dossier.gameSlug}`}
                className="text-accent underline underline-offset-4"
              >
                Run Fake-Check Manual →
              </Link>
              <Link href="/blog/scams" className="text-warning underline underline-offset-4">
                Read Scam Encyclopedia →
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* FAQs & Related Reading */}
      {dossier.faqs.length > 0 && (
        <section className="space-y-4 border-t border-border-subtle pt-8">
          <h2 className="font-display text-xl font-semibold text-ink">Set Questions &amp; Answers</h2>
          <dl className="space-y-3">
            {dossier.faqs.map((faq) => (
              <div
                key={faq.question}
                className="rounded-lg border border-border-subtle bg-surface p-4 space-y-1.5"
              >
                <dt className="text-sm font-semibold text-ink">{faq.question}</dt>
                <dd className="text-sm leading-6 text-ink-muted">{faq.answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {relatedArticles.length > 0 && (
        <section className="space-y-4 border-t border-border-subtle pt-8">
          <h2 className="font-display text-xl font-semibold text-ink">Related Research Articles</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {relatedArticles.map((art) => (
              <Link
                key={art.slug}
                href={`/blog/${art.slug}`}
                className="rounded-lg border border-border-subtle bg-surface p-4 transition hover:border-accent"
              >
                <p className="font-mono text-[10px] uppercase tracking-wider text-accent">
                  {art.categoryLabel}
                </p>
                <p className="mt-1 text-sm font-semibold text-ink">{art.title}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </PageLayout>
  );
}
