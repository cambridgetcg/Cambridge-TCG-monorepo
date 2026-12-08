import type { Metadata } from "next";
import Link from "next/link";
import { DATA_API_PLANS, DATA_API_PLAN_IDS, DATA_API_PLANS_VERSION } from "@/lib/data-api/plans";
import { Callout, PageHeader, PageLayout } from "@/lib/ui";

/**
 * /terms/data-api — plain-language terms for Cambridge-derived market data,
 * the Data API (/api/v1/market/*), Data Operations, and Data MCP (/api/mcp/data).
 */

export const metadata: Metadata = {
  title: "Data API & Derived Market Data Terms — Cambridge TCG",
  description:
    "Plain-language terms for Cambridge TCG derived market data (ctcg.market-derived/v1), Data API plans (Free, Pro, Builder), Data MCP, and daily CSV/NDJSON exports.",
  alternates: { canonical: "/terms/data-api" },
};

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

function formatGbpPence(pence: number): string {
  if (pence === 0) return "£0";
  return pence % 100 === 0 ? `£${pence / 100}` : `£${(pence / 100).toFixed(2)}`;
}

export default function DataApiTermsPage() {
  return (
    <PageLayout width="reading">
      <div lang="en" className="space-y-8">
        <PageHeader
          size="large"
          title="Data API & Derived Market Data Terms"
          description="Plain words, no boilerplate. Last updated 8 December 2026."
        />

        <Callout tone="note" title="What this page covers">
          <p>
            These terms govern access to Cambridge-derived market data (
            <code>ctcg.market-derived/v1</code>) through <code>/api/v1/market/*</code>,{" "}
            <code>/api/account/market/export</code>, derived operations on{" "}
            <code>/api/v1/data/operations</code> and <code>/api/mcp/data</code>, and the{" "}
            <Link href="/market/pulse" prefetch={false} className={link}>
              Market Pulse
            </Link>{" "}
            desk. General site participation and historical commerce rules remain at{" "}
            <Link href="/terms" className={link}>
              /terms
            </Link>
            .
          </p>
        </Callout>

        <div className="space-y-8 text-sm leading-relaxed text-ink-muted">
          <section className="space-y-3">
            <h2 className="brand-editorial text-xl text-ink">
              1. Derived market data only — never raw provider prices
            </h2>
            <p>
              The Data API, Data MCP, and daily CSV/NDJSON derived snapshots serve market benchmarks
              computed by Cambridge TCG: GBP reference prices, chain-linked set and game indices,
              and cross-market premium ratios (<code>ctcg.market-derived/v1</code>).
            </p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                No Data API route or derived export returns a provider’s own price, a
                per-source breakdown of a card, a numeric spread between sources on one card, or
                any card image.
              </li>
              <li>
                Third-party display-only prices on{" "}
                <Link href="/prices" prefetch={false} className={link}>
                  /prices
                </Link>{" "}
                (including CardRush, TCGplayer, Scryfall, and paused Cardmarket observations) are
                for human viewing on Cambridge pages only and are never granted by a Data API plan.
                See{" "}
                <Link href="/methodology/member-pricing" className={link}>
                  source permissions and price meanings
                </Link>
                .
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="brand-editorial text-xl text-ink">
              2. Data rights &amp; AI training boundary
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="text-ink">Not CC0.</strong> While Cambridge’s own catalogue
                data, specifications, and public pages remain CC0, Cambridge-derived market data (
                <code>ctcg.market-derived/v1</code>) is computed from licensed upstream price
                inputs and is <strong className="text-ink">not CC0</strong>.
              </li>
              <li>
                <strong className="text-ink">Not licensed for AI model training.</strong> You may
                connect interactive AI assistants and MCP clients (such as Claude, Cursor, or
                Codex) to read live market benchmarks within your plan’s permitted use, but you
                may not use derived market outputs to train, fine-tune, or distil machine-learning
                or AI models.
              </li>
            </ul>
          </section>

          <section className="space-y-4">
            <h2 className="brand-editorial text-xl text-ink">
              3. Plans, limits &amp; permitted use
            </h2>
            <p>
              Current plan catalogue version: <code>{DATA_API_PLANS_VERSION}</code>. All paid
              prices are stated in pounds sterling (GBP), excluding VAT. During Free Beta (while
              paid checkout is closed), daily derived CSV/NDJSON exports remain open on Free
              accounts.
            </p>

            <div className="overflow-x-auto border border-border-subtle">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border-subtle bg-surface-subtle font-mono text-[11px] uppercase tracking-wider text-ink-faint">
                    <th className="px-3 py-2.5">Plan</th>
                    <th className="px-3 py-2.5">Price (ex VAT)</th>
                    <th className="px-3 py-2.5">Limits</th>
                    <th className="px-3 py-2.5">History &amp; batch</th>
                    <th className="px-3 py-2.5">Permitted use</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle bg-surface">
                  {DATA_API_PLAN_IDS.map((planId) => {
                    const plan = DATA_API_PLANS[planId];
                    return (
                      <tr key={plan.id} className="align-top">
                        <td className="px-3 py-3 font-semibold text-ink">
                          {plan.name}
                          <span className="mt-0.5 block font-normal text-ink-muted">
                            {plan.audience}
                          </span>
                        </td>
                        <td className="px-3 py-3 font-mono whitespace-nowrap text-ink">
                          {plan.price.amountPence === 0 ? (
                            "£0"
                          ) : (
                            <>
                              {formatGbpPence(plan.price.amountPence)}/mo
                              {plan.annualPrice && (
                                <span className="block text-[11px] text-ink-faint">
                                  {formatGbpPence(plan.annualPrice.amountPence)}/yr
                                </span>
                              )}
                            </>
                          )}
                        </td>
                        <td className="px-3 py-3 font-mono text-ink-muted">
                          {plan.requestsPerMonthPerAccount.toLocaleString("en-GB")}/mo
                          <span className="block text-[11px] text-ink-faint">
                            {plan.requestsPerMinutePerKey}/min/key · {plan.maxActiveKeys} keys
                          </span>
                        </td>
                        <td className="px-3 py-3 font-mono text-ink-muted">
                          {plan.historyDays === null ? "Full history" : `${plan.historyDays} days`}
                          <span className="block text-[11px] text-ink-faint">
                            {plan.maxBatchSkus} SKUs/req
                          </span>
                        </td>
                        <td className="px-3 py-3 text-ink-muted">{plan.permittedUse}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="brand-editorial text-xl text-ink">
              4. Attribution &amp; hard restrictions
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="text-ink">Attribution for redisplay:</strong> Where your plan
                permits displaying derived values in a community or commercial app (Pro
                non-commercial community apps; Builder commercial products), credit{" "}
                <code>Market data: Cambridge TCG</code> with a link to{" "}
                <code>https://cambridgetcg.com</code> and preserve the benchmark date (
                <code>asOf</code>).
              </li>
              <li>
                <strong className="text-ink">No provider reconstruction:</strong> Do not attempt to
                reverse-engineer underlying provider prices from derived figures or combine them
                with automated scraping of Cambridge’s display-only <code>/prices</code> pages.
              </li>
              <li>
                <strong className="text-ink">No competing API resale:</strong> Builder allows
                caching daily snapshots inside your own app or bot for your users, not republishing
                Cambridge’s feed as a standalone pricing API or bulk data brokerage.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="brand-editorial text-xl text-ink">
              5. Source revocation, coverage &amp; no financial advice
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                Every read checks active per-source derivation permissions in real time. If an
                upstream provider withdraws permission, derived rows relying on that source stop
                serving on the next request without notice.
              </li>
              <li>
                Reference prices, indices, and cross-market ratios are historical market
                benchmarks, not live quotes, appraisals, investment advice, or offers to buy or
                sell any card.
              </li>
              <li>
                We aim for steady daily updates but offer no guaranteed uptime SLA on self-serve
                tiers.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="brand-editorial text-xl text-ink">
              6. Keys, rate limits &amp; metering privacy
            </h2>
            <p>
              Member data keys (<code>price-read</code> scope) are managed at{" "}
              <Link href="/account/data" prefetch={false} className={link}>
                /account/data
              </Link>
              . Pass keys only in an <code>Authorization: Bearer</code> header from a scoped secret
              environment — never in URLs, client-side browser bundles, or public repositories.
            </p>
            <p>
              To enforce plan limits, Cambridge stores aggregate per-minute counts per key and
              aggregate monthly request counts per account — not a history of which cards, sets, or
              queries you read. Ordinary hosting and proxy access logs may still exist.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="brand-editorial text-xl text-ink">
              7. Billing, cancellation &amp; governing law
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                Paid Data API checkout is currently closed during Free Beta. When paid
                subscriptions open, billing will be handled through Stripe in GBP (excluding VAT),
                with self-serve plan changes and cancellation at period end through the Stripe
                billing portal.
              </li>
              <li>
                If a paid subscription ends or becomes past due, the account falls back to the Free
                tier rather than losing existing keys.
              </li>
              <li>
                We may suspend or revoke a key that abuses rate limits, attempts to harvest
                display-only pages, or violates these boundaries.
              </li>
              <li>
                These terms are governed by the law of England &amp; Wales, and disputes belong to
                the courts of England &amp; Wales, without removing statutory consumer rights where
                applicable.
              </li>
            </ul>
          </section>

          <section className="space-y-3 border-t border-border-subtle pt-6">
            <h2 className="brand-editorial text-xl text-ink">Honest gaps</h2>
            <p>
              This is a plain-language summary, not a lawyer-drafted enterprise master services
              agreement. When any rule or price changes, the date at the top and{" "}
              <code>{DATA_API_PLANS_VERSION}</code> update with it. Questions or takedown notices:{" "}
              <Link href="/contact" className={link}>
                contact Cambridge TCG
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </PageLayout>
  );
}
