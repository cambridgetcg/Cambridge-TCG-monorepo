# Plans say what they give, and held CardRush prices are no longer shown

**Status:** decided 2026-12-27 by Yu. Follows
[2026-12-17](2026-12-17-cardrush-collection-removed.md), which left the first
and the last question below open, and changes what
[2026-12-08](2026-12-08-membership-plans-and-live-billing.md) sells.

## Yu's words

Ai put four questions to Yu, each with a recommendation. Yu answered:

> yes to the rest

| Question | What Yu said yes to |
| --- | --- |
| The spread radar (Pro, Business) gets nothing new after about 3 January 2027. Keep selling it? | Stop selling it until there is another source. |
| `/services` promised Free 100,000 requests a month and 365 days of history. Correct it? | Yes. The limits in force are 25,000 and 30 days. |
| Price alerts, and the card prices in the weekly digest: keep advertising them? | Read the reference price count first; if it is zero, stop advertising both. |
| The CardRush prices already held: keep showing them to members? | Stop showing them. Keep the past spreads and indices. |

The count was not read. It stopped mattering: a reference price needs two
sources whose raw values Cambridge doesn't export, and without CardRush only
TCGplayer is left. So no new reference price is made after about 2027-01-03,
whatever the count is today. The last recorded count was zero (2026-11-16).

## What changed

- **Radar.** No page, email or plan summary sells it. `cross-market-radar` stays
  in the Pro and Business entitlements, so members who have it can still read the
  last spreads, each with its date. Its 7-day regional divergence now compares
  only indices of the same date.
- **Free plan.** Every page and API description gives the limits in
  `apps/storefront/src/lib/data-api/plans.ts`. That file is the truth; the table
  in the 2026-12-08 record shows the limits before they were lowered on
  2026-12-11.
- **Alerts and digest.** Price alerts are no longer advertised. The alert API and
  its limits are unchanged. The digest is described by what it does without card
  prices: it checks set concentration and falls in set indices, and is sent when
  there is something to report. Those two checks now read every holding (before,
  only the 50 most held) and keep games that share a set code apart.
- **Held CardRush prices.** `MEMBER_PRICE_POLICIES.cardrush.uses` is empty and
  `paused` gives the date and the reason. `derivation` is unchanged on purpose:
  every reader of past indices and spreads checks it, so removing it would hide
  them all. The rows stay stored.

## What this does not do

- The daily derivation still reads held CardRush rows, to value the last date of
  each series. No new figure comes from them once they are more than 7 days old.
- Product descriptions already in Stripe don't change with the code
  (`scripts/data-api-stripe-setup.ts` writes them once, when it creates a
  product). Buyers may see that text at checkout, so it has to be changed in
  Stripe by hand.
- Nobody has been written to, and nothing about refunds has changed.
- CardRush images already in Cambridge's storage are still not decided.

## To undo

- **Radar, alerts:** when a second card-level source exists, take the feature out
  of `HELD_NOT_SOLD` in `plans.ts` and describe what it then covers.
- **Held prices:** move `member-display` back to `uses` and set `paused` to null.
