import type { Metadata } from "next";
import Link from "next/link";
import { topicShareCard } from "@/lib/share-card";
import { JsonLd } from "@/components/site/JsonLd";
import { fetchRates } from "@/lib/fx/rates";
import { ImportCostCalculator } from "@/components/tools/ImportCostCalculator";
import { DataPlatformCtaStrip } from "@/components/tools/DataPlatformCtaStrip";
import { IMPORT_RULES_AS_OF } from "@/lib/calculators/import-cost";

export const metadata: Metadata = {
  title: "Japan & US to UK / EU Trading Card Import Cost & VAT Calculator | Cambridge TCG",
  description:
    "Calculate true landed cost for buying Japanese or US trading cards into the UK or EU using live ECB exchange rates: Remambo proxy fee, EMS shipping, payment FX spread, UK £135 / EU €150 duty tests, 20% import VAT, and courier handling.",
  keywords: [
    "buying pokemon cards from japan uk customs calculator",
    "cardrush uk import tax calculator",
    "remambo uk shipping vat calculator",
    "import trading cards uk 135 vat",
    "japanese tcg proxy cost calculator",
  ],
  openGraph: {
    title: "Cross-Border TCG Import Cost & VAT Calculator — Cambridge TCG",
    description:
      "Live ECB FX landed-cost ledger for ordering trading cards from Japan (CardRush via proxy) or the US into the UK and EU.",
    type: "website",
    siteName: "Cambridge TCG",
    images: [
      topicShareCard(
        "tool-import-calculator",
        "Cambridge TCG Japan & US to UK / EU Landed Card Import Cost & VAT Calculator",
      ),
    ],
  },
  alternates: { canonical: "https://cambridgetcg.com/tools/import-calculator" },
};

export default async function ImportCalculatorPage() {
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
        name: "Landed Card Import Calculator",
        item: "https://cambridgetcg.com/tools/import-calculator",
      },
    ],
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "How is UK import VAT calculated on trading cards bought from Japan?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "UK import VAT is 20% charged on the goods value plus international shipping (and any customs duty). Carriers such as Royal Mail also charge a handling fee (typically £8, or £25 where a full customs declaration is needed) to collect the VAT.",
        },
      },
      {
        "@type": "Question",
        name: "Does the UK £135 customs duty threshold include shipping?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "No — the £135 customs duty test applies to the intrinsic value of the goods themselves, excluding separately shown shipping. Note that the UK £135 duty-free threshold is scheduled to be abolished from 1 October 2028.",
        },
      },
    ],
  };

  return (
    <main className="min-h-screen bg-page text-ink">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={faqJsonLd} />

      <section className="tech-grid-bg border-b border-border-subtle">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
          <nav aria-label="Breadcrumb" className="mb-5 font-mono text-xs text-ink-faint">
            <Link href="/tools" className="hover:text-accent">
              ← all tools
            </Link>
            <span className="mx-2">/</span>
            <Link href="/guides/from-japan" className="hover:text-accent">
              ordering from Japan guide
            </Link>
          </nav>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">
            Cross-Border Ledger · Live ECB FX · Rules Checked {IMPORT_RULES_AS_OF}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            Japan &amp; US → UK / EU Landed Card Import Calculator
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-ink-muted">
            Japanese sticker prices look cheap until EMS postage, payment FX spreads, 20% import
            VAT, and courier handling arrive at your door. Model the full landed chain before you
            order — and test how consolidating multiple singles lowers your per-card cost.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-8 space-y-10">
        <ImportCostCalculator fxRates={fxRates} />

        <section className="grid gap-4 border-t border-border-subtle pt-8 sm:grid-cols-2 text-xs text-ink-muted">
          <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-1.5">
            <h2 className="font-semibold text-sm text-ink">Step-by-step Japan proxy walkthrough</h2>
            <p className="leading-relaxed">
              Need direct links to all 10 CardRush game stores, Japanese condition ranks (状態A/B),
              and the full Remambo consolidation flow? Read{" "}
              <Link href="/guides/from-japan" className="text-accent underline underline-offset-4">
                Ordering from Japan →
              </Link>
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-1.5">
            <h2 className="font-semibold text-sm text-ink">Compare against Europe &amp; UK</h2>
            <p className="leading-relaxed">
              Sometimes a UK seller on Cardmarket beats a Tokyo sticker price once VAT and courier
              fees are counted. See{" "}
              <Link href="/guides/buying" className="text-accent underline underline-offset-4">
                Every way to buy a card →
              </Link>
            </p>
          </div>
        </section>

        <DataPlatformCtaStrip context="import" />
      </div>
    </main>
  );
}
