import type { Metadata } from "next";
import Link from "next/link";
import { topicShareCard } from "@/lib/share-card";
import { JsonLd } from "@/components/site/JsonLd";
import { fetchRates } from "@/lib/fx/rates";
import { SellerMarginWorkspace } from "@/components/tools/SellerMarginWorkspace";
import { DataPlatformCtaStrip } from "@/components/tools/DataPlatformCtaStrip";
import { SELLER_FEES_AS_OF } from "@/lib/calculators/seller-margin";

export const metadata: Metadata = {
  title: "TCG Seller Fee, Margin & Card-Show Buylist Calculator | Cambridge TCG",
  description:
    "Compare real net payouts, fees, and profit margins across Cardmarket (with €100 fee cap), eBay, TCGplayer, Whatnot, and in-person card shows — plus a fast multi-card cash/trade buylist quote calculator with NM/LP/MP/HP/DMG condition multipliers.",
  keywords: [
    "cardmarket vs ebay fee calculator",
    "tcg seller profit margin calculator",
    "card show trade in calculator",
    "pokemon buylist percentage calculator",
    "whatnot tcg fee calculator",
  ],
  openGraph: {
    title: "TCG Seller Fee, Margin & Card-Show Buylist Calculator — Cambridge TCG",
    description:
      "Side-by-side marketplace fee reality across 7 TCG selling channels plus a fast browser-local card-show cash/trade buylist desk.",
    type: "website",
    siteName: "Cambridge TCG",
    images: [
      topicShareCard(
        "tool-seller-margin",
        "Cambridge TCG Seller Margin Comparator & Card-Show Buylist Desk across 7 marketplaces",
      ),
    ],
  },
  alternates: { canonical: "https://cambridgetcg.com/tools/seller-margin" },
};

export default async function SellerMarginPage() {
  const fxRates = await fetchRates();

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://cambridgetcg.com" },
      { "@type": "ListItem", position: 2, name: "Tools", item: "https://cambridgetcg.com/tools" },
      {
        "@type": "ListItem",
        position: 3,
        name: "Seller Margin & Buylist Desk",
        item: "https://cambridgetcg.com/tools/seller-margin",
      },
    ],
  };

  return (
    <main className="min-h-screen bg-page text-ink">
      <JsonLd data={breadcrumbJsonLd} />

      <section className="tech-grid-bg border-b border-border-subtle">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
          <nav aria-label="Breadcrumb" className="mb-5 font-mono text-xs text-ink-faint">
            <Link href="/tools" className="hover:text-accent">
              ← all tools
            </Link>
            <span className="mx-2">/</span>
            <Link href="/prices" className="hover:text-accent">
              market prices desk
            </Link>
          </nav>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">
            Vendor &amp; Seller Terminal · 7 Channels + Buylist Desk
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            Seller Fee Margin &amp; Card-Show Buylist Calculator
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-ink-muted">
            Compare actual take-home profit across Cardmarket, eBay, TCGplayer, Whatnot, and
            in-person shows — or switch to the Card-Show Buylist Desk to price multi-card cash and
            trade-in offers on the floor with condition multipliers.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-8 space-y-10">
        <SellerMarginWorkspace fxRates={fxRates} />

        <section className="grid gap-4 border-t border-border-subtle pt-8 sm:grid-cols-2 text-xs text-ink-muted">
          <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-1.5">
            <h2 className="font-semibold text-sm text-ink">Fee transparency &amp; caps</h2>
            <p className="leading-relaxed">
              Cardmarket&apos;s 5% private / 3% pro tiers (verified {SELLER_FEES_AS_OF}) cap at
              €100 per article — which changes the economics dramatically on high-end slabs and
              sealed cases. Other marketplace rates are editable typical baselines; confirm your
              live seller account tier before listing.
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-1.5">
            <h2 className="font-semibold text-sm text-ink">Condition grading standards</h2>
            <p className="leading-relaxed">
              Need an objective reference when stepping down LP, MP, or HP cards at a trade table?
              Check{" "}
              <Link href="/guides/condition" className="text-accent underline underline-offset-4">
                the card condition guide →
              </Link>
            </p>
          </div>
        </section>

        <DataPlatformCtaStrip context="margin" />
      </div>
    </main>
  );
}
