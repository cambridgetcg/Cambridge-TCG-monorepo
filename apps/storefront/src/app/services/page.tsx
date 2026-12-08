import type { Metadata } from "next";
import Link from "next/link";
import { ServiceCards } from "@/components/site/ServiceCards";
import { PageHeader } from "@/lib/ui/PageHeader";
import { PageLayout } from "@/lib/ui/PageLayout";

export const metadata: Metadata = {
  title: "Tools for your collection — Cambridge TCG",
  description: "Find prices, organise your cards, inspect condition and download permitted source data.",
  alternates: { canonical: "/services" },
};

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

const PRICE_STEPS = [
  {
    step: "01",
    title: "Identify the printing",
    body: "Match the card, set, number, language, and variant rather than relying on card name alone.",
  },
  {
    step: "02",
    title: "Read source & timing",
    body: "Keep the native currency, price metric, source name, and source observation date together.",
  },
  {
    step: "03",
    title: "Keep or export records",
    body: "Track your own collection or download permitted observations with their checksums and limits.",
  },
] as const;

export default function ServicesPage() {
  return (
    <PageLayout>
      <div lang="en" className="space-y-10">
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            The collector’s toolkit
          </p>
          <PageHeader
            title="Tools for your collection"
            description="Find prices, organise your cards and keep useful records."
            size="large"
          />
          <ServiceCards />
        </div>

        <section
          aria-labelledby="how-prices-work"
          className="space-y-5 border-t border-border-strong pt-8"
        >
          <div className="max-w-2xl">
            <h2 id="how-prices-work" className="brand-editorial text-2xl text-ink">
              How prices work
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              Prices depend on available imports; current means latest stored.{" "}
              <Link href="/methodology/member-pricing" className={link}>
                Price meanings and source permissions
              </Link>
            </p>
          </div>

          <ol className="grid gap-px overflow-hidden border border-border-subtle bg-border-subtle sm:grid-cols-3">
            {PRICE_STEPS.map((item) => (
              <li key={item.step} className="bg-surface p-5">
                <span aria-hidden="true" className="font-mono text-xs tabular-nums text-accent">
                  {item.step}
                </span>
                <h3 className="mt-2 text-sm font-semibold text-ink">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-ink-muted">{item.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <nav
          aria-label="Related data and builder surfaces"
          className="flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle pt-6 text-sm text-ink-muted"
        >
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/datasets" className={link}>Dataset catalog →</Link>
            <Link href="/standards" className={link}>Card data standards →</Link>
            <Link href="/standards/validator" className={link}>Identifier validator →</Link>
          </div>
          <p>
            Building an integration?{" "}
            <Link href="/agents" className={link}>Agent and API entry →</Link>
          </p>
        </nav>
      </div>
    </PageLayout>
  );
}
