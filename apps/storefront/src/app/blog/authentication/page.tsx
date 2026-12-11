import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageLayout } from "@/lib/ui/PageLayout";
import { PageHeader } from "@/lib/ui/PageHeader";
import { Audience, audienceMetadata } from "@/lib/ui/Audience";
import { Provenance } from "@/lib/ui/Provenance";
import { SHARE_CARD } from "@/lib/share-card";
import {
  AUTHENTICATION_MANUALS,
  AUTHENTICATION_TOOLKIT,
  BLOG_PLATES,
} from "@/lib/blog";
import { ForensicDiagram } from "@/components/blog/ForensicDiagrams";
import { FakeCheckWorkbench } from "@/components/blog/FakeCheckWorkbench";

export const metadata: Metadata = {
  title: "How to Spot Fake Trading Cards — Multi-Game Authentication Hub | Cambridge TCG",
  description:
    "Non-destructive forensic authentication manuals for Pokémon, One Piece, Magic: The Gathering, Yu-Gi-Oh!, Disney Lorcana, and Dragon Ball Super. Learn cardstock cores, MTG Green Dot & 'T' tests, Bandai micro-typography, Eye of Anubis, Lorcana quill nibs, and interactive triage checks.",
  openGraph: {
    title: "Multi-Game TCG Fake Detection & Authentication Hub — Cambridge TCG",
    description:
      "Non-destructive loupe, UV, scale, and foil-texture authentication guides across six major card games — with an interactive triage workbench.",
    images: [SHARE_CARD],
  },
  alternates: { canonical: "https://cambridgetcg.com/blog/authentication" },
  other: audienceMetadata("consumer", ["blog", "authentication", "fakes", "forensics"]),
};

export default function AuthenticationHubPage() {
  const heroPlate = BLOG_PLATES["card-authentication-microscope"];

  return (
    <PageLayout width="wide" className="space-y-12">
      <Audience kind="consumer" contexts={["blog", "authentication", "fakes", "forensics"]} />

      <PageHeader
        title="Multi-Game Fake Detection &amp; Authentication"
        size="large"
        description="Non-destructive optical, weight, cardstock-core, and foil-texture manuals across six major trading card games — built to catch modern superfakes while protecting you from regional print false positives."
        provenance={
          <Provenance
            kind="snapshot"
            by="Cambridge TCG non-destructive forensics manual (2026-12-11)"
          />
        }
        action={
          <div className="flex flex-wrap gap-2">
            <a
              href="#triage-workbench"
              className="inline-flex min-h-11 items-center rounded-lg bg-highlight px-4 py-2 text-sm font-semibold text-ink-on-highlight hover:opacity-90"
            >
              Jump to Interactive Checklist ↓
            </a>
            <Link
              href="/blog/scams"
              className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:border-accent hover:text-accent"
            >
              Fake Slabs &amp; Scam Forensics →
            </Link>
          </div>
        }
      />

      {heroPlate && (
        <figure className="overflow-hidden rounded-xl border border-border-subtle bg-surface">
          <div className="relative aspect-[16/9] max-h-[420px] w-full bg-page">
            <Image
              src={heroPlate.src}
              alt={heroPlate.alt}
              fill
              priority
              sizes="(max-width: 1280px) 100vw, 1200px"
              className="object-cover"
            />
          </div>
          <figcaption className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 font-mono text-[11px] text-ink-faint">
            <span>{heroPlate.caption} — Never rip, bend, or damage a card to authenticate it.</span>
            <span>{heroPlate.credit}</span>
          </figcaption>
        </figure>
      )}

      {/* 1. Per-Game Authentication Manuals */}
      <section aria-labelledby="game-manuals-heading" className="space-y-5">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            SECTION 01 · GAME-BY-GAME FORENSIC FIELD MANUALS
          </p>
          <h2 id="game-manuals-heading" className="brand-editorial mt-1 text-2xl text-ink sm:text-3xl">
            Choose a trading card game
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {AUTHENTICATION_MANUALS.map((manual) => {
            const decisiveCount = manual.checks.filter((c) => c.severity === "decisive").length;
            return (
              <Link
                key={manual.gameSlug}
                href={`/blog/authentication/${manual.gameSlug}`}
                className="tech-card-frame group flex flex-col rounded-xl p-5 transition hover:border-accent"
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
                  <span className="text-accent">{manual.publisher}</span>
                  <span className="rounded border border-border-subtle bg-page px-2 py-0.5 text-ok">
                    {decisiveCount} decisive checks
                  </span>
                </div>
                <h3 className="mt-2.5 font-display text-xl font-semibold text-ink group-hover:text-accent">
                  {manual.gameName}
                </h3>
                <p className="mt-2 text-sm leading-6 text-ink-muted">{manual.summary}</p>
                <dl className="mt-4 space-y-1.5 border-t border-border-subtle pt-3 font-mono text-[11px]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-faint">Cut size:</dt>
                    <dd className="text-right text-ink">{manual.cardDimensions.split(" (")[0]}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-faint">Core:</dt>
                    <dd className="truncate text-right text-ink-muted">{manual.coreLayer}</dd>
                  </div>
                </dl>
                <span className="mt-auto pt-4 font-mono text-xs font-semibold text-accent">
                  Open {manual.gameName} field manual →
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 2. Essential Collector Toolkit */}
      <section aria-labelledby="toolkit-heading" className="space-y-4 border-t border-border-subtle pt-8">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            SECTION 02 · THE £50 COLLECTOR INSPECTION KIT
          </p>
          <h2 id="toolkit-heading" className="brand-editorial mt-1 text-2xl text-ink">
            Four non-destructive tools that catch 99% of fakes
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {AUTHENTICATION_TOOLKIT.map((tool) => (
            <div
              key={tool.name}
              className="rounded-xl border border-border-subtle bg-surface p-5 space-y-2"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-base font-semibold text-ink">{tool.name}</h3>
                <span className="font-mono text-xs text-accent">{tool.approxCost}</span>
              </div>
              <p className="text-sm leading-6 text-ink-muted">{tool.whatItCatches}</p>
              <p className="text-xs leading-5 text-ink-faint">
                <strong className="text-ink">Tip:</strong> {tool.buyingTip}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Visual Forensic Reference Diagrams */}
      <section aria-labelledby="diagrams-heading" className="space-y-4 border-t border-border-subtle pt-8">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            SECTION 03 · OPTICAL REFERENCE PLATES
          </p>
          <h2 id="diagrams-heading" className="brand-editorial mt-1 text-2xl text-ink">
            What you are looking for under a 30× triplet loupe
          </h2>
        </div>
        <ForensicDiagram kind="cardstock-core" />
        <ForensicDiagram kind="mtg-green-dot" />
      </section>

      {/* 4. Interactive Fake-Check & Triage Workbench */}
      <FakeCheckWorkbench initialMode="raw-card" initialGameSlug="pokemon" />

      <nav className="flex flex-wrap gap-4 border-t border-border-subtle pt-6 font-mono text-xs">
        <Link href="/blog" className="text-accent underline underline-offset-4">
          ← Back to Blog Hub
        </Link>
        <Link href="/blog/scams" className="text-accent underline underline-offset-4">
          Fake Slabs, Modified Cards &amp; Sealed Scams →
        </Link>
        <Link href="/blog/sets" className="text-accent underline underline-offset-4">
          Booster Set Hit Dossiers →
        </Link>
        <Link href="/blog/studio?mode=fake-check" className="text-accent underline underline-offset-4">
          Create Fake-Check Alert in Studio →
        </Link>
      </nav>
    </PageLayout>
  );
}
