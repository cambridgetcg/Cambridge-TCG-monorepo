import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { PageHeader } from "@/lib/ui/PageHeader";
import { PageLayout } from "@/lib/ui/PageLayout";
import { JsonLd } from "@/components/site/JsonLd";
import { TopicIconBadge, type TopicIconKind } from "@/components/editorial/TopicIcons";
import { topicShareCard } from "@/lib/share-card";
import { PUBLIC_ORIGIN } from "@/lib/public-discovery";

export const metadata: Metadata = {
  title: "Guides — Cambridge TCG",
  description:
    "Plain, honest guides for TCG collectors and players: how to play One Piece TCG, and every way to buy a card (with real costs, waits, and import fees).",
  openGraph: {
    title: "Collector & Player Handbook — Guides | Cambridge TCG",
    description:
      "Plain, honest guides for trading card identification, condition inspection, buying from Europe and Japan, and learning to play.",
    type: "website",
    siteName: "Cambridge TCG",
    images: [
      topicShareCard(
        "guide-read-a-card",
        "Cambridge TCG Collector & Player Handbook — Identification, buying, condition, and gameplay guides",
      ),
    ],
  },
  alternates: {
    canonical: `${PUBLIC_ORIGIN}/guides`,
  },
};

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

// A real index, restored now that a second guide exists (the buying guide).
// While only one guide existed this route redirected straight to it; the
// earlier redirect body lives in git history at this path.
const guides: readonly {
  href: string;
  category: string;
  icon: TopicIconKind;
  tone: "accent" | "ok" | "warning" | "secondary";
  stockSlug: string;
  coverAlt: string;
  title: string;
  blurb: string;
}[] = [
  {
    href: "/guides/read-a-card",
    category: "Identification",
    icon: "card",
    tone: "accent",
    stockSlug: "guide-read-a-card",
    coverAlt: "Annotated trading card diagram separating identity, set code, foil variant, and language stamp.",
    title: "Read a card, one detail at a time",
    blurb: "Separate the card's identity, its printing and your physical copy before comparing records or prices.",
  },
  {
    href: "/guides/buying",
    category: "Buying",
    icon: "compass",
    tone: "ok",
    stockSlug: "guide-buying-cards",
    coverAlt: "Three-route card buying comparison covering Cardmarket EU, Japan proxy consolidation, and graded slabs.",
    title: "Every way to buy a card",
    blurb:
      "Compare buying options, ordering from Japan and grading a card. Understand costs, delivery times and import fees. New paid commerce on Cambridge TCG is retired.",
  },
  {
    href: "/guides/condition",
    category: "Condition",
    icon: "grading",
    tone: "accent",
    stockSlug: "guide-condition-grading",
    coverAlt: "Four-pillar grading and condition inspection chart covering centering, corners, edges, and surface.",
    title: "Condition & grading",
    blurb:
      "Understand surface wear, centering, condition descriptions and published grading standards, with dated supporting evidence.",
  },
  {
    href: "/guides/condition/checklist",
    category: "Worksheet",
    icon: "checklist",
    tone: "warning",
    stockSlug: "guide-condition-checklist",
    coverAlt: "Manual card inspection worksheet paired with front and back millimeter border centering ratio calculations.",
    title: "Condition checklist & border ratios",
    blurb:
      "A printable manual inspection worksheet for surfaces, edges, corners and disclosure notes, with separate centering ratios. No automatic tier or grade; entries stay in page memory.",
  },
  {
    href: "/guides/from-japan",
    category: "Japan",
    icon: "import",
    tone: "warning",
    stockSlug: "guide-from-japan",
    coverAlt: "Four-step Japanese card proxy pipeline from CardRush condition ranks through Remambo consolidation to UK delivery.",
    title: "Ordering from Japan",
    blurb:
      "Every CardRush store linked directly, and the Remambo proxy flow step by step — fees, condition ranks, consolidation, shipping and the traps.",
  },
  {
    href: "/guides/how-to-play",
    category: "Gameplay",
    icon: "deck",
    tone: "secondary",
    stockSlug: "guide-how-to-play-op",
    coverAlt: "One Piece TCG playmat architecture schematic showing Leader, Character, Stage, Life, and DON!! areas.",
    title: "How to play One Piece TCG",
    blurb:
      "The complete beginner's guide — card types, setup, turn structure, combat, DON!! mechanics, colours, keywords, and deck building.",
  },
] as const;

export default function GuidesIndex() {
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: PUBLIC_ORIGIN },
      { "@type": "ListItem", position: 2, name: "Guides", item: `${PUBLIC_ORIGIN}/guides` },
    ],
  };

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Cambridge TCG Collector & Player Guides",
    url: `${PUBLIC_ORIGIN}/guides`,
    description:
      "Plain, honest guides for trading card collectors and players covering identification, buying, condition inspection, ordering from Japan, and gameplay.",
  };

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: guides.map((guide, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: guide.title,
      url: `${PUBLIC_ORIGIN}${guide.href}`,
    })),
  };

  return (
    <PageLayout width="wide">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={collectionJsonLd} />
      <JsonLd data={itemListJsonLd} />

      <div lang="en" className="space-y-10">
        <div>
          <p className="mb-3 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-accent">
            Collector &amp; player handbook
          </p>
          <PageHeader
            size="large"
            title="Guides"
            description="Learn to play, assess card condition and understand your collecting options."
          />
        </div>

        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] gap-6">
          {guides.map((guide, index) => (
            <li key={guide.href} className="flex">
              <Link
                href={guide.href}
                className="tech-card-frame group flex h-full w-full flex-col overflow-hidden rounded-2xl transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-accent"
              >
                <div className="relative h-[clamp(9rem,15vw,10.75rem)] w-full overflow-hidden border-b border-border-subtle bg-[#080C12]">
                  <Image
                    src={`/images/stock/stock-${guide.stockSlug}.webp`}
                    alt={guide.coverAlt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-contain p-1 transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <div className="mb-3 flex items-center justify-between gap-2 text-xs text-ink-muted">
                    <div className="flex items-center gap-2">
                      <TopicIconBadge kind={guide.icon} tone={guide.tone} />
                      <span className="rounded-full border border-border-subtle bg-page px-2.5 py-0.5 font-mono text-[11px] font-medium">
                        {guide.category}
                      </span>
                    </div>
                    <span aria-hidden="true" className="font-mono text-[11px] tabular-nums text-ink-faint">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h2 className="brand-editorial text-xl text-ink group-hover:text-accent">
                    {guide.title}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-ink-muted">{guide.blurb}</p>
                  <span className="mt-auto pt-4 font-mono text-xs font-semibold text-accent">
                    Read guide →
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        <nav
          aria-label="Related guides and tools"
          className="flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle pt-6 text-sm text-ink-muted"
        >
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/blog" className={link}>Research blog &amp; playbooks →</Link>
            <Link href="/blog/sets" className={link}>Booster set hit dossiers →</Link>
            <Link href="/blog/authentication" className={link}>Fake detection manuals →</Link>
            <Link href="/blog/scams" className={link}>Fake slabs &amp; scam forensics →</Link>
            <Link href="/tools" className={link}>Interactive calculators →</Link>
            <Link href="/prices" className={link}>Browse prices →</Link>
            <Link href="/standards/validator" className={link}>Check a card identifier →</Link>
            <Link href="/services" className={link}>Collector tools →</Link>
          </div>
          <p>
            Building with the API?{" "}
            <Link href="/agents/guides" className={link}>Agent &amp; API guides →</Link>
          </p>
        </nav>
      </div>
    </PageLayout>
  );
}
