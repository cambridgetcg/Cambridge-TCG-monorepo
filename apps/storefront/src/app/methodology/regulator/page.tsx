import type { Metadata } from "next";
import Link from "next/link";
import { Audience, audienceMetadata, WhyLink } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Market regulator (historical)",
  description:
    "Historical record (10 June 2026) of why the platform stopped trading in its own market. Superseded: new card sales were retired on 23 September 2026, and paid membership and data plans opened in December 2026.",
  other: audienceMetadata("public-documentation", ["regulator", "methodology", "conflict-of-interest"]),
};

export default function RegulatorMethodology() {
  return (
    <>
      <Audience kind="public-documentation" contexts={["regulator", "methodology"]} />
      <h1>Why the platform does not trade in its own market</h1>
      <blockquote>
        <strong>Superseded — historical record.</strong> This page records the 10 June 2026
        regulator pivot. Since then, commission went to 0% (21 July 2026), memberships were
        removed (July 2026), and on 23 September 2026 new card sales were retired: new
        orders, listings, offers, auctions, lots and checkout return 410, while existing
        agreements still settle. In December 2026 paid{" "}
        <Link href="/membership">membership and data plans</Link> opened. The current direction is open-source TCG data
        infrastructure; see <Link href="/roadmap">the roadmap</Link> and{" "}
        <Link href="/methodology/fees">fees</Link>. The commerce boundary is recorded in{" "}
        <code>apps/storefront/docs/commercial-retirement.md</code> (public repository). The
        text below is kept as last published (its commission line was already updated on 21
        July 2026), with dated notes where it no longer holds.
      </blockquote>
      <p>
        Cambridge TCG runs a marketplace.{" "}
        <em>(2026-10-10: new paid commerce was retired on 23 September 2026; existing
        agreements still settle.)</em>{" "}
        It also used to sell cards in that marketplace —
        a house ask on the sell side (retail spot) and a house bid on the buy side
        (trade-in credit), injected into every card&rsquo;s order book. That made the
        platform both the referee and a player.
      </p>
      <p>
        <strong>On 10 June 2026 we stopped playing.</strong> The platform is now a market{" "}
        <em>regulator</em>: it makes the market legible, publishes its rules and evidence, and holds
        no positions in it.
      </p>

      <blockquote>
        <strong>Where this lives in code.</strong> The order-book view at{" "}
        <code>apps/storefront/src/lib/market/unified.ts</code> no longer injects house
        rows. The retail checkout and trade-in desk are removed. A static check,{" "}
        <code>pnpm audit:no-house-listing</code>, reports if the merchant shape
        returns; it is not part of the build. Full design:{" "}
        <code>docs/superpowers/specs/2026-06-10-regulator-pivot-design.md</code>.
      </blockquote>

      <h2>What changed</h2>
      <table>
        <thead>
          <tr><th>Before</th><th>After</th></tr>
        </thead>
        <tbody>
          <tr><td>House ask + house bid in every order book</td><td>The order book is purely peer-to-peer. The platform owns no asks and no bids.</td></tr>
          <tr><td>Retail checkout (buy a card from CTCG)</td><td>Removed. The platform sells nothing. <em>(2026-12-27: it sells no cards. Paid membership and data plans opened in December 2026.)</em></td></tr>
          <tr><td>Trade-in desk (sell a card to CTCG for credit)</td><td>Closed. You liquidate by selling to other participants on the market. <em>(Superseded: new paid listings retired 23 September 2026.)</em></td></tr>
          <tr><td>B2B wholesale ordering</td><td>Retired.</td></tr>
          <tr><td>Profit = the spread (buy low, sell high)</td><td>Profit = commission on other people&rsquo;s trades, published and capped. <em>(Superseded: commission 0% from 21 July 2026; new paid commerce retired 23 September 2026.)</em></td></tr>
        </tbody>
      </table>

      <h2>Why this is the honest shape</h2>
      <p>
        A market maker profits from the spread between what it pays and what it charges. A
        regulator profits from the market working at all. These are different incentives,
        and only one of them is safe to combine with running the trust engine, the escrow,
        the fraud flags, and the price-reference feed. When the entity that decides your
        trust score is also bidding against you for the same card, every one of those
        decisions is suspect. Removing the house from the book removes the suspicion at its
        root.
      </p>
      <p>
        The old catalogue&rsquo;s <strong>reference price</strong> is now withheld on card pages,
        because its source permissions are unverified. Where a market page shows a reference,
        it is the last trade between collectors here, not an offer. The platform will not sell
        you the card at that price, because the platform will not sell you the card at any price.
      </p>

      <h2>What happens to the cards we already owned</h2>
      <p>
        About &pound;59,000 of inventory remains from the merchant era. It is{" "}
        <strong>never sold</strong> — selling it would re-enter the market we just left. It
        becomes the <strong>prize economy</strong>: raffles, mystery boxes,
        reward packs — each leaves a reproducible draw record and can later enter a Merkle
        digest. These records check consistency; server-only entropy does not prove non-selection.
        The regulator gives its cards away rather than competing with the
        participants it regulates.{" "}
        <em>(2026-10-10: the £59,000 figure is as recorded on 10 June 2026; the current balance
        and prize use are not re-verified on this page.)</em>
      </p>

      <h2>How our revenue works now</h2>
      <ul>
        <li>
          <strong>No commission.</strong> As of 21 July 2026 the platform takes 0% on
          completed peer-to-peer trades and auctions — sellers keep 100%.{" "}
          <em>(2026-10-10: this applies to trades and auctions agreed on or after 21 July
          2026, including those still settling; earlier trades keep the commission recorded
          when they were matched. New paid commerce was retired on 23 September 2026.)</em>
          <WhyLink
            href="/methodology/fees"
            label="how the free platform works"
            tooltip="Why Cambridge TCG charges no commission"
          />
        </li>
        <li><strong>No memberships.</strong> There are no paid tiers or subscriptions.{" "}
          <em>(2026-12-27: no longer true. Paid <Link href="/membership">membership and data
          plans</Link> opened in December 2026. They sell data and tools; trades still carry no
          commission.)</em></li>
        <li>Nothing else. No spread, no markup, no house position — the platform charges collectors nothing. If that ever has to change to keep the lights on, it will be published here first, in plain terms, before it is switched on.{" "}
          <em>(2026-12-27: this has changed. The paid plans are described at{" "}
          <Link href="/membership">/membership</Link>.)</em></li>
      </ul>
      <p>
        Every number above is inspectable. If you find the platform holding an ask or a bid
        in any order book, that is a bug and a broken promise &mdash; report it.
      </p>

      <h2>Scope</h2>
      <p>
        This commitment binds the <strong>Cambridge TCG operator entity</strong>. It does
        not constrain individual participants, who trade freely.{" "}
        <em>(2026-10-10: new paid trades have not been admitted since 23 September 2026.)</em>{" "}
        It does not apply to the
        platform&rsquo;s role as builder of the software (a separate actor). The regulator is
        the operator of the venue, and it is the operator that has stepped out of the
        trading.
      </p>
    </>
  );
}
