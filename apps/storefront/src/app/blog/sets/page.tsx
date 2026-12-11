import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageLayout } from "@/lib/ui/PageLayout";
import { PageHeader } from "@/lib/ui/PageHeader";
import { Audience, audienceMetadata } from "@/lib/ui/Audience";
import { Provenance } from "@/lib/ui/Provenance";
import { SHARE_CARD } from "@/lib/share-card";
import { BOOSTER_SET_DOSSIERS } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Booster Set Hits, Card Visuals & Audited Pull-Rate Dossiers | Cambridge TCG",
  description:
    "Explore booster set chase hits with credited card images, pack and carton anatomy, audited pull rates with basis/confidence tags, print-wave QC insights, and counterfeit advisories across Pokémon, One Piece, MTG, Yu-Gi-Oh!, Lorcana, and Dragon Ball.",
  openGraph: {
    title: "Booster Set Hits & Pull-Rate Dossiers — Cambridge TCG",
    description:
      "Credited chase-card galleries, box/case architecture, audited pull odds, and counterfeit advisories across major TCG booster sets.",
    images: [SHARE_CARD],
  },
  alternates: { canonical: "https://cambridgetcg.com/blog/sets" },
  other: audienceMetadata("consumer", ["blog", "sets", "pulls", "hits"]),
};

export default function BoosterSetsIndexPage() {
  return (
    <PageLayout width="wide" className="space-y-10">
      <Audience kind="consumer" contexts={["blog", "sets", "pulls", "hits"]} />

      <PageHeader
        title="Booster Set Hits &amp; Pull-Rate Dossiers"
        size="large"
        description="Deep collector breakdowns of flagship booster sets: credited hit visuals, pack-box-carton math, audited pull rates with basis and confidence tags, print-quality quirks, and counterfeit warnings."
        provenance={
          <Provenance
            kind="snapshot"
            by="Cambridge TCG set dossiers & audited Pulls Snapshot"
          />
        }
        action={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/tools/pull-odds"
              className="inline-flex min-h-11 items-center rounded-lg bg-highlight px-4 py-2 text-sm font-semibold text-ink-on-highlight hover:opacity-90"
            >
              Pull-Odds Calculator →
            </Link>
            <Link
              href="/blog/studio?mode=set-hits"
              className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:border-accent hover:text-accent"
            >
              Draft Set Brief in Studio →
            </Link>
          </div>
        }
      />

      <div className="space-y-6">
        {BOOSTER_SET_DOSSIERS.map((dossier) => {
          const previewImages = dossier.hitCards.filter((c) => Boolean(c.imageUrl)).slice(0, 4);
          return (
            <article
              key={dossier.slug}
              className="tech-card-frame rounded-xl p-5 sm:p-6 space-y-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-3xl space-y-2">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-wider">
                    <span className="rounded border border-border-subtle bg-page px-2.5 py-0.5 text-accent">
                      {dossier.gameName}
                    </span>
                    <span className="text-ink-faint">{dossier.setCode}</span>
                    <span aria-hidden="true" className="text-ink-faint">
                      ·
                    </span>
                    <span className="text-ink-faint">{dossier.releaseEra}</span>
                  </div>
                  <h2 className="brand-editorial text-2xl text-ink">
                    <Link
                      href={`/blog/sets/${dossier.slug}`}
                      className="transition hover:text-accent"
                    >
                      {dossier.title}
                    </Link>
                  </h2>
                  <p className="text-sm leading-6 text-ink-muted">{dossier.summary}</p>
                </div>

                <Link
                  href={`/blog/sets/${dossier.slug}`}
                  className="inline-flex min-h-11 shrink-0 items-center rounded-lg border border-accent bg-accent-wash px-4 py-2 font-mono text-xs font-semibold text-accent hover:text-accent-strong"
                >
                  Open full dossier →
                </Link>
              </div>

              {/* Cleared Card Specimen Strip (when available) */}
              {previewImages.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
                  {previewImages.map((hit) => (
                    <div
                      key={hit.id}
                      className="flex items-center gap-3 rounded-lg border border-border-subtle bg-page p-2.5"
                    >
                      <div className="relative h-20 w-14 shrink-0 overflow-hidden rounded bg-surface">
                        {hit.imageUrl && (
                          <Image
                            src={hit.imageUrl}
                            alt={`${hit.name} (${hit.cardNumber})`}
                            fill
                            sizes="56px"
                            className="object-contain p-0.5"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] text-accent">{hit.cardNumber}</p>
                        <p className="truncate text-xs font-semibold text-ink">{hit.name}</p>
                        <p className="truncate text-[11px] text-ink-muted">{hit.rarityTier}</p>
                        {hit.artist && (
                          <p className="truncate font-mono text-[10px] text-secondary">
                            {hit.artist}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Quick Pull-Rate Highlights */}
              <div className="grid gap-3 border-t border-border-subtle pt-4 md:grid-cols-3">
                {dossier.pullRates.slice(0, 3).map((rate) => (
                  <div
                    key={rate.tier}
                    className="rounded-lg border border-border-subtle bg-page px-3.5 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
                      <span className="truncate text-ink-faint">{rate.tier}</span>
                      <span
                        className={
                          rate.confidence === "high"
                            ? "text-ok"
                            : rate.confidence === "medium"
                              ? "text-warning"
                              : "text-ink-faint"
                        }
                      >
                        {rate.confidence}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium leading-5 text-ink">{rate.rate}</p>
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </div>

      <nav className="flex flex-wrap gap-4 border-t border-border-subtle pt-6 font-mono text-xs">
        <Link href="/blog" className="text-accent underline underline-offset-4">
          ← Back to Blog Hub
        </Link>
        <Link href="/pulls" className="text-accent underline underline-offset-4">
          Full 13-Game Pulls Snapshot →
        </Link>
        <Link href="/blog/authentication" className="text-accent underline underline-offset-4">
          Fake-Card Detection Manuals →
        </Link>
        <Link href="/blog/scams" className="text-accent underline underline-offset-4">
          Sealed &amp; Slab Scam Forensics →
        </Link>
      </nav>
    </PageLayout>
  );
}
