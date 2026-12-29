import type { Metadata } from "next";
import Link from "next/link";
import { Callout, PageHeader, PageLayout } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Membership & Data-API Terms — Cambridge TCG",
  description:
    "Plain-language terms for Cambridge TCG Collector, Pro, and Business memberships and the derived market data API.",
};

export default function DataApiTermsPage() {
  return (
    <PageLayout width="standard">
      <div className="max-w-3xl space-y-8">
        <PageHeader
          size="large"
          title="Membership & Data-API Terms"
          description="Plain words, no boilerplate. Last updated 29 December 2026."
        />

        <Callout tone="note" title="What these terms cover">
          These terms govern Cambridge TCG paid memberships (Collector, Pro, and Business) and use of the
          Cambridge TCG Data API (<code>/api/v1/market/*</code>, <code>/api/v1/identity/resolve/batch</code>,
          and <code>/api/v1/account/usage</code>). Nothing here reduces your statutory consumer rights under
          UK law.
        </Callout>

        <div className="space-y-6 text-sm leading-6 text-ink-muted">
          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-ink">1. What you are buying</h2>
            <p>
              Paid plans provide fixed-price monthly access to Cambridge-derived market benchmarks
              (<code>ctcg.market-derived/v1</code>: chain-linked indices, with full history and daily
              exports), higher-throughput SKU &amp; crosswalk identity resolution, and a weekly portfolio risk
              digest: a check of set concentration and falls in set indices, emailed when there is something
              to report.
            </p>
            <p>
              We stopped collecting CardRush prices on 27 December 2026, so no new cross-market premiums
              (spreads), multi-source reference prices or CardRush indices are made after about 3 January
              2027. Those made earlier keep their dates and stay readable within your plan&apos;s history: in full
              on paid plans, for 30 days on Free.
            </p>
            <p>
              <strong>No raw third-party price resale:</strong> raw prices from TCGplayer and paused
              Cardmarket exports are display-only on Cambridge pages, and raw CardRush prices are no longer
              shown. None of them is ever sold or exported through paid API plans. Derived rows are
              reference benchmarks for information and decision support, not financial advice or offers to
              buy or sell.
            </p>
            <p>
              <strong>Who can buy, from 23:00 UTC on 31 December 2026:</strong> Pro and Business are for
              business buyers, and checkout asks you to confirm that you are buying wholly or mainly for your
              business, trade or profession, or on behalf of your employer or another business. If you are in fact
              buying as a consumer, you keep your consumer rights whatever you ticked. New Collector
              sign-ups pause at the same time, while we update our sign-up pages for new UK subscription
              rules. Plans already running carry on as usual.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-ink">2. Permitted use &amp; AI training boundary</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Free &amp; Collector:</strong> personal collecting, portfolio tracking, non-commercial
                scripts, and pricing your own stock.
              </li>
              <li>
                <strong>Pro:</strong> internal business operations, shop workflows, trading analysis, and
                private applications without commercial redisplay to third parties.
              </li>
              <li>
                <strong>Business:</strong> commercial redisplay of Cambridge-derived figures to your own users
                or customers, with clear attribution to Cambridge TCG and preservation of source-method
                labels (<code>ctcg.market-derived/v1</code>).
              </li>
              <li>
                <strong>No AI training on derived market data:</strong>{" "}
                Cambridge&apos;s own catalogue descriptions, schemas, and specifications are
                dedicated CC0 (usable for AI training).
                Derived market price series depend on licensed upstream inputs and are <strong>not CC0</strong>{" "}
                and <strong>not licensed for AI model training</strong>.
              </li>
              <li>
                <strong>No reverse-engineering of raw sources:</strong> you must not attempt to reconstruct
                or extract raw display-only provider prices from derived endpoints.
              </li>
              <li>
                <strong>Your keys:</strong> whoever makes a key answers for what is done with it, until it
                ends. You can end one at any time at{" "}
                <Link href="/account/data" className="text-accent underline underline-offset-2">
                  /account/data
                </Link>
                . We can end one too, for example if it got out.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-ink">3. Pricing, VAT, billing &amp; cancellation</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                Prices are published in pounds sterling (GBP) per month, and per year where yearly billing
                is offered, excluding VAT at{" "}
                <Link href="/membership" className="text-accent underline underline-offset-2">
                  /membership
                </Link>{" "}
                and <code>GET /api/v1/plans</code>. Applicable UK VAT/tax is calculated and shown
                transparently at Stripe Checkout before you pay.
              </li>
              <li>
                Subscriptions are fixed monthly or annual recurring charges billed by Stripe. There are
                no automatic overage fees; reaching a minute or monthly cap returns HTTP 429 until the
                window resets.
              </li>
              <li>
                If a renewal payment fails, paid limits stay active for a 3-day grace period while Stripe
                retries, then step back to the Free tier. The subscription does not end there: Stripe may
                still try your card for the full price, and the paid limits come back once a payment goes
                through. Cancelling stops later renewals, not a payment that is already late.
              </li>
              <li>
                You can switch plans or cancel at any time in the Stripe billing portal from{" "}
                <Link href="/account/data" className="text-accent underline underline-offset-2">
                  /account/data
                </Link>
                . While a payment is late you can cancel, but not switch. Cancellations take effect at the end
                of the billing period you are in, even if its payment is late. You retain access to your own
                collection records and exports on the Free tier.
              </li>
              <li>
                If a price changes in future, existing subscribers are never silently downgraded while Stripe
                continues billing their existing price; advance notice is given before any renewal price change.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-ink">4. Metering, privacy &amp; source revocation</h2>
            <p>
              API metering stores two counts (requests per key per minute and per account per UTC calendar
              month) and one date, the UTC day each key was last used — never your request paths, queries, or
              read history.
            </p>
            <p>
              If an upstream market source withdraws its permission, derived rows that depend on it are withheld
              from the next read. If a source only becomes unavailable, or we stop collecting from it, as we did
              with CardRush, new rows from it end about a week later and the earlier ones keep their dates. We
              never fill a gap with made-up figures. If an
              outage or revocation materially affects your paid plan, contact us via{" "}
              <Link href="/contact" className="text-accent underline underline-offset-2">
                /contact
              </Link>{" "}
              for a pro-rata refund or credit.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-ink">5. Governing law &amp; honest gaps</h2>
            <p>
              Operated by Cambridge TCG, Cambridge, United Kingdom. Governed by the law of England &amp;
              Wales, subject to mandatory consumer protections where you live. These are plain-language terms
              rather than bespoke enterprise legal counsel; enterprise customers needing a signed custom
              agreement can reach us at{" "}
              <Link href="/contact" className="text-accent underline underline-offset-2">
                /contact
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </PageLayout>
  );
}
