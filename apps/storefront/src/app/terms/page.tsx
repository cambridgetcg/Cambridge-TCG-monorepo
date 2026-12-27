import Link from "next/link";
import { Callout } from "@/lib/ui";

/**
 * /terms — plain-language sale and participation terms.
 *
 * A summary skeleton, honestly labelled as such: the contractual specifics
 * for any given purchase ship with that order's confirmation email, and
 * this page says so rather than dressing up as a full lawyer-drafted
 * contract. Trade-ins keep their own dedicated terms at /trade-in/terms.
 * Contact-surface spec W6.
 */

export const metadata = {
  title: "Terms — Cambridge TCG",
  description:
    "Plain-language terms for accounts, collector trading and buying from Cambridge TCG.",
};

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-page">
      <div className="max-w-3xl mx-auto px-4 py-12">
        <h1 className="text-2xl md:text-3xl font-display font-semibold text-ink mb-2">Terms of sale and participation</h1>
        <p className="text-sm text-ink-faint mb-8">
          Plain words, no boilerplate. Last updated 27 December 2026.
        </p>

        <Callout tone="note" title="What this page is">
          This is a plain-words summary of how buying from us works. New card
          orders, listings and checkout were retired on 23 September 2026, so the
          card terms below cover agreements made before then. The
          contractual specifics for your purchase — exactly what you bought, at
          what price, with what delivery — ship with your order confirmation
          email. Nothing on this page reduces your statutory rights as a
          consumer. Using our Data API, Data MCP, or derived market exports? See{" "}
          <Link href="/terms/data-api" className="text-accent underline">
            Data API &amp; Derived Market Data Terms
          </Link>
          .
        </Callout>

        <div className="space-y-8 text-ink-muted text-sm leading-relaxed">
          <section>
            <h2 className="text-lg font-display font-semibold text-ink mb-3">Who you&apos;re buying from</h2>
            <p>
              Cambridge TCG, operating from Cambridge, United Kingdom. Reach us
              any time via the{" "}
              <Link href="/contact" className="text-accent underline">
                contact page
              </Link>
              .
            </p>
          </section>

          <section>
            <h2 className="text-lg font-display font-semibold text-ink mb-3">
              Account and marketplace eligibility
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                You must be at least 18 to create or use an account, message or
                publish as a participant, link a wallet, or make a market,
                auction, lot or swap commitment.
              </li>
              <li>
                Production defaults new account registration and new P2P
                commitments to paused while an enforceable adult-account,
                versioned-terms and operational human-review boundary is
                completed. Existing account holders can still sign in, and
                existing obligations and remedies can continue.
              </li>
              <li>
                That release pause is not age assurance and is not a stored
                receipt that you accepted a particular terms version. We do not
                claim otherwise. A parent or guardian can use the{" "}
                <Link href="/contact" className="text-accent underline">
                  contact page
                </Link>{" "}
                if a child has shared information here.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-display font-semibold text-ink mb-3">Orders</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Placing an order is an offer to buy. The contract is formed when
                we send your order confirmation email.
              </li>
              <li>
                If something goes wrong on our side — an item is out of stock or
                a price was displayed in error — we&apos;ll tell you before
                dispatch and refund in full if you&apos;d rather not proceed.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-display font-semibold text-ink mb-3">Pricing</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Shop prices are set in pounds sterling (GBP) and include UK VAT
                where the law requires it. Membership and data-plan prices have
                their own{" "}
                <Link href="/terms/data-api" className="text-accent underline">
                  terms
                </Link>
                .
              </li>
              <li>
                Prices shown in other currencies are estimates converted at
                recent exchange rates, for your convenience — the charged amount
                is the GBP price.
              </li>
              <li>
                If you want to know how a price was worked out, every price here
                can show its sources — see{" "}
                <Link href="/methodology" className="text-accent underline">
                  how we price
                </Link>
                .
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-display font-semibold text-ink mb-3">Shipping</h2>
            <p>
              We ship from Cambridge, UK. Delivery options and costs are shown
              at checkout before you pay. Trading-card markets move daily, but a
              price you&apos;ve paid is a price you&apos;ve paid — we don&apos;t
              re-quote after checkout.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-display font-semibold text-ink mb-3">Returns and cancellations</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                UK consumer law applies to purchases from our shop, including
                your statutory rights to cancel distance purchases and to a
                remedy for faulty goods. We honour those rights in full.
              </li>
              <li>
                If an order arrives damaged or wrong, contact us and we&apos;ll
                put it right — replacement or refund.
              </li>
              <li>
                Selling cards <em>to</em> us is a different transaction with its
                own terms:{" "}
                <Link href="/trade-in/terms" className="text-accent underline">
                  trade-in terms
                </Link>
                .
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-display font-semibold text-ink mb-3">
              The market and auctions
            </h2>
            <p>
              Listings on the peer-to-peer market and auctions are sales between
              collectors; Cambridge TCG provides the venue. How fees and
              commission work there is documented at{" "}
              <Link href="/methodology/fees" className="text-accent underline">
                fees &amp; commission
              </Link>
              .
            </p>
            <p className="mt-3">
              When new P2P commitments are paused, you may still view public
              listings and finish or remedy an existing transaction, including
              payment, shipping, receipt, cancellation, return, dispute, refund,
              payout and evidence steps.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-display font-semibold text-ink mb-3">Governing law</h2>
            <p>
              These terms are governed by the law of England &amp; Wales, and
              disputes belong to the courts of England &amp; Wales — without
              taking away protections you&apos;re entitled to as a consumer
              where you live.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-display font-semibold text-ink mb-3">Honest gaps</h2>
            <p>
              We have not yet published a lawyer-drafted long-form contract.
              Until we do, this summary plus your order confirmation email is
              the deal in plain words, and statutory law fills any gap. When
              something here changes, the date at the top changes with it. The
              product also does not yet store a site-wide versioned assent
              receipt at account creation; the production admission pause must
              not be described as if it did.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
