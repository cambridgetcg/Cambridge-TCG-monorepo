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

const TRADER_SHOP_SURFACES = [
  {
    href: "/market/pulse",
    label: "Market Pulse",
    badge: "Traders & shops",
    body: "Live Cambridge-derived set & game indices, 7/30/90-day movers, and JP / US / EU cross-market spreads.",
  },
  {
    href: "/account/portfolio",
    label: "Bulk CSV stock pricer",
    badge: "Shops & binders",
    body: "Import stock or trade binders from CSV, review P&L and trends, and export your own valuations or canonical SKUs.",
  },
  {
    href: "/account/data",
    label: "Data plans, CSV snapshots & MCP keys",
    badge: "Free · Collector £7 · Pro £19 · Business £79",
    body: "Inspect monthly quota, download daily derived CSV/NDJSON snapshots, mint read-only keys, and copy Claude / Cursor / Codex MCP config.",
  },
  {
    href: "/agents",
    label: "API & Data MCP workbench",
    badge: "TCG app builders",
    body: "Test shared data operations live, inspect JSON schemas, and copy HTTP, Python, JS, or Streamable HTTP MCP calls.",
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
          aria-labelledby="traders-shops-builders"
          className="space-y-5 border-t border-border-strong pt-8"
        >
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-accent-strong">
              Market data &amp; automation
            </p>
            <h2 id="traders-shops-builders" className="mt-1 brand-editorial text-2xl text-ink">
              For traders, indie shops &amp; TCG app builders
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              Same canonical SKUs across the web desk, daily CSV/NDJSON snapshots, REST API, and
              Data MCP. Start on Free (100,000 req/mo, 365-day history); scale cleanly to Collector
              (£7/mo), Pro (£19/mo), or Business (£79/mo) at{" "}
              <Link href="/membership" prefetch={false} className={link}>
                /membership
              </Link>
              .
            </p>
          </div>

          <ul className="grid gap-px overflow-hidden border border-border-subtle bg-border-subtle sm:grid-cols-2">
            {TRADER_SHOP_SURFACES.map((surface) => (
              <li key={surface.href} className="bg-surface p-5 space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Link
                    href={surface.href}
                    prefetch={false}
                    className={`${link} text-sm font-semibold`}
                  >
                    {surface.label} →
                  </Link>
                  <span className="font-mono text-[11px] text-ink-faint">{surface.badge}</span>
                </div>
                <p className="text-sm leading-6 text-ink-muted">{surface.body}</p>
              </li>
            ))}
          </ul>
        </section>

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
