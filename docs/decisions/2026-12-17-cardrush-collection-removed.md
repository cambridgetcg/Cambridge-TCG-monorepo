# CardRush price collection removed

**Status:** decided 2026-12-17 by Yu; in effect from 2026-12-27. Supersedes the
collection part of
[2026-10-28](2026-10-28-tcg-data-permissions-and-paid-data-api.md#cardrush).
**2026-12-27:** Yu answered the radar question and stopped showing the held
prices; see [2026-12-27](2026-12-27-plans-and-held-cardrush-prices.md).

## Yu's words

After a group review pointed out that CardRush's data policy asks for a formal
partnership for automated price collection, and that the permission recorded on
2026-10-28 is an email of which this repository holds no copy, Yu wrote:

> Lets remove the cardrush price collection then. See if price charting is a
> better option for source.

## Why

[CardRush's data policy](https://cardrush.media/data_policy) (last revised
2023-11-20) prohibits automated access for crawling or scraping, retrieving
prices that way, mass manual access to obtain sell or buyback prices, and
access by any route other than CardRush's own interface, "正式に提携させて頂いている場合を除き"
(except where a formal partnership exists). It invites enquiries about one.
Cambridge's page collector read CardRush product pages every two hours under
the emailed permission, which may not be the partnership the policy names.

## What changed

- The `/api/cron/collect/cardrush` schedule left `apps/storefront/vercel.json`,
  the job-health list and the heartbeat.
- `COLLECTION_REMOVED` in `apps/storefront/src/lib/datafeed/collection-flags.ts`
  makes `collectionOn("cardrush")` false whatever `DATA_COLLECT_CARDRUSH` says,
  and the route answers `ran:false, reason:"removed"` before touching the
  network or the database.
- `/api/v1/sources`, the welcome, the membership page, Market Pulse, the
  roadmap and the guide to ordering from Japan say that collection stopped.

This holds for the code from this change on. A rollback to an earlier
deployment, or a revert, brings the old schedule back with it, and the old route
obeys `DATA_COLLECT_CARDRUSH`. So that flag should leave production too.

## What follows without another change

The derivation counts a reading for 7 days (`REFERENCE_FRESHNESS_DAYS`). So
after about 2027-01-03 new runs hold:

- no CardRush index;
- no cross-market spread at all. A spread pairs two markets on the same card
  identity, and Cardmarket's products are matched to sets, never to cards. That
  leaves TCGplayer against CardRush as the only pair;
- no reference price. A reference needs two sources whose raw values Cambridge
  doesn't export (`MIN_REFERENCE_UNEXPORTED_SOURCES`), and only TCGplayer is
  left. The last recorded count was zero in every run anyway (2026-11-16,
  [plan](../plans/tcg-data-platform/paid-data-api.md)); today's count was not
  read.

What was derived before keeps its date and stays readable: in full on the paid
plans, for 30 days on Free.

## Not decided here

- **The prices already collected** (from 2026-10-30). They keep the uses released
  on 2026-10-28. There are two separate switches, and Yu decides both:
  - stop showing them to signed-in members, which hides no derived figure;
  - stop using them as input, which at once hides every CardRush index, every
    cross-market spread and any reference price, past ones included.
- **What the Pro and Business spread radar offers** once no new spread is made.
- **Another source.** Yu asked whether PriceCharting is a better option; that
  evaluation is separate.
- **CardRush images already in Cambridge's storage** (see the
  [card-images page](../../apps/storefront/src/app/legal/card-images/page.tsx)),
  and the listing images that a member's browser can load from CardRush.
- **Deleting stored rows.** The procedure is
  [price-data-deletion.md](../operations/price-data-deletion.md).

The collector code stays, dormant, for the day a formal partnership exists.

## To restore

Only after a formal partnership with CardRush that covers collection: record it
here, remove the `cardrush` entry from `COLLECTION_REMOVED`, and put the cron
back in `vercel.json`, the job-health list and the heartbeat.
