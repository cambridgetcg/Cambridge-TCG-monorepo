# Commerce admission boundary (runtime 410 guards & 2026-12-08 monetization reopening)

## Estate-wide monetization reopened (2026-12-08)

On **2026-12-08**, Yu reopened monetization as an active goal across all projects, superseding the September 2026 blanket retirement policy.

This policy reopening does **not** silently lift runtime code guards on `main`:

- `NEW_PAID_COMMERCE_RETIRED` stays `true` in `src/lib/release/commercial-retirement.ts`, and every retired retail, marketplace, auction, lot, B2B, and legacy PRISM admission listed below continues to return `410` until a scoped release explicitly changes it and Yu approves go-live.
- Consolidated membership and Data-API paid billing remains separately environment-gated (checkout stays closed until configured with live Stripe keys and explicit go-live activation).
- Existing account records, settlement of already-created obligations, cancellations, refunds, shipping, and payouts remain intact.

## Historical September 2026 policy & currently enforced runtime guards

The September 2026 understanding audit (now superseded as an estate-wide policy by Yu's 2026-12-08 reopening) installed the runtime guards documented below.

`src/lib/release/commercial-retirement.ts` is the explicit source policy. New paid marketplace orders, listings, offers/counteroffers, auction bids/listings, lot purchases and automatic-pricing commitments return 410 at their existing HTTP admission boundaries and reject at the data-layer backstops. An environment flag cannot reopen them. Nonmonetary swaps retain their previous release controls. B2B checkout remains disabled.

PRISM new sandbox subscription checkout also returns 410, retaining its authentication, same-origin and body-validation boundaries. Its portal, signed webhook processing and existing receipt stores remain intact. Existing account records, paying an already-created trade/auction obligation, cancellation, refund, shipping and payout are unchanged. Existing provider sessions and agreements are not revoked or rewritten. No database migration or free-entitlement conversion is part of this change.

Public subscription sales, marketplace order forms and auction bid/listing forms are retired. Financial information used to understand an existing record remains factual information, not a growth target.

Verification: targeted paid-admission and existing-obligation tests; baseline typecheck comparison; RewardsPro safe bundle build. Full storefront local build is not claimed: reused installed dependencies cannot satisfy the isolated Turbopack workspace root and lack viem. The same nine storefront typecheck errors occur on clean main. Full repository verification includes database-capable audits and was not run against ambient credentials.

## Source admission inventory

- Ordinary retail `POST /api/checkout` and membership `POST /api/membership/subscribe` already return the pantry DEPRECATED/410 response; the retail signpost now describes the broader retirement.
- B2B has no checkout: the builder, its server action, the pay button and the success page were removed on 2026-11-24, and `src/lib/b2b/purchase-availability.test.ts` holds that. `/account/b2b/checkout` says checkout is retired. New cart additions remain disabled; existing rows can be removed. A late Stripe event for an earlier session is still recorded by the webhook.
- Fresh marketplace orders, offers/counters/acceptances, lots/buy, pricing-rule creation/resumption and auction listings/bids/acceptances use the paid commitment gate. Their source route list is exercised by `commitment-boundaries.test.ts`.
- PRISM `POST /api/prism-signals/stripe/checkout` returns 410 before provider or reservation calls.
- No Shopify cart/checkout creation, external myshopify cart or Stripe payment-link entrypoint was found in storefront `src`.
- `POST /api/market/trades/[id]/pay` and `POST /api/auctions/[id]/pay` may still create Stripe sessions to settle already-created, owner-checked trade/auction obligations. They do not admit new orders. Their reconciliation, signed webhooks, shipping, refunds, cancellations and payouts are preserved.
- Bounty vault redemption endpoints create fulfilment records against existing reserved holdings; these are preserved obligations, not new sales. Membership cancel/resume/portal work on an existing provider subscription; fresh subscribe remains retired.

This inventory covers storefront source, not external provider dashboards or separate applications. No production order was created to verify retirement. Vercel subsequently built and promoted both affected applications successfully; live retirement copy was verified on their public routes.

## Data-API plans (2026-10-28)

[Yu's decision of 2026-10-28](../../../docs/decisions/2026-10-28-tcg-data-permissions-and-paid-data-api.md) starts paid plans for the data API, which sell derived market data only. They get their own admission, separate from this retirement, and nothing above changes: `NEW_PAID_COMMERCE_RETIRED` stays `true`, the new paid admissions in the inventory above stay closed, and the preserved obligations listed there stay open.

That admission follows [the paid data API plan, §6](../../../docs/plans/tcg-data-platform/paid-data-api.md#6-billing-test-mode-only). The test-mode billing code exists and is inert:

- `src/lib/release/commercial-retirement.ts` holds a separate `DATA_API_PAID_PLANS` record (Yu, 2026-10-28; data-API subscriptions only; test-only). `src/lib/release/data-api-admission.test.ts` shows that with it present, and every data-API and PRISM switch on, marketplace, lot, auction, membership, retail and PRISM checkout still answer 410, and that B2B has no checkout to reopen.
- `src/lib/data-api/billing/config.server.ts` refuses any Stripe key that does not start `rk_test_` or `sk_test_`; billing is then unavailable, never live. The data-API webhook (`POST /api/webhooks/stripe/data-api`) refuses `livemode` events, and 0142's tables accept only `environment = 'test'`.
- `DATA_API_CHECKOUT_INTAKE` defaults to `closed` (`src/lib/data-api/posture.ts`); `POST /api/data-api/checkout` returns 410 while it is, after validating the request and the session and before any billing configuration, billing table or Stripe call. `POST /api/data-api/portal` stays available to an account that has a data-API customer, so cancelling never depends on intake.
- Set to `test`, checkout admits operators only: accounts whose `users.role` is `admin`, testing the round trip. Every other account gets the same 410, at the same point, before any Stripe call. The reason: test mode charges nothing, so on production a member who paid with a Stripe test card would hold a paid plan's entitlement for free. Opening checkout to members waits for live keys and Yu's word. So the plan catalogue (`GET /api/v1/plans`, served only while `DATA_API_PLANS_PUBLISHED` is `on`) says `on_sale: false` in both states, with `sale_status` `closed` or `test-mode-operators-only` (`dataApiSaleStatus` in `src/lib/data-api/posture.ts`).
- `src/lib/payments/checkout-session-kind.ts` names `data_api_subscription`: the retail reconcile cron and retail fulfilment skip those sessions, and the main webhook's Platinum subscription and renewal handlers ignore subscriptions and invoices that carry the type. Charges, refunds, disputes and payment intents carry no copy of the type, so the main webhook cannot tell them apart; it records them unattributed with no side effects, and only if the data-API account also delivers to it.
- `scripts/data-api-stripe-setup.ts` creates the test products and prices from `plans.ts`; it has not been run.
- Account deletion waits while a data-API subscription has not ended, as PRISM's does; the adapter's `deleteUser` reports that hold (`src/lib/auth/erasure.ts`) instead of a bare foreign-key error.

Live keys, final prices, VAT treatment, the data-API terms and the public copy wait for Yu. No data-API plan is on sale: checkout stays closed unless `DATA_API_CHECKOUT_INTAKE` is set to `test`, which this work does not do, and even then it opens to operators only; no Stripe key comes with it, and the plan catalogue in `src/lib/data-api/plans.ts` is data only.

## Consolidated membership & live Stripe billing (2026-12-08)

[The 2026-12-08 decision](../../../docs/decisions/2026-12-08-membership-plans-and-live-billing.md) expands the separate membership & data-API admission to support Stripe live mode alongside test mode for the consolidated **Free / Collector (£7) / Pro (£19) / Business (£79)** ladder, while keeping `NEW_PAID_COMMERCE_RETIRED = true` for retail, marketplace orders, offers, auctions, lots, B2B checkout, legacy Platinum membership, and legacy PRISM checkout:

- Migration `0153_membership_live_billing.sql` widens `data_api_stripe_events`, `data_api_customers`, and `data_api_subscriptions` to isolate `'test'` and `'live'` environments and allow `plan_id IN ('collector', 'pro', 'business')`.
- `DATA_API_CHECKOUT_INTAKE` accepts `closed` (default), `test` (operators only, requires a test key), or `live` (all signed-in members, requires a live key). Cross-mode mismatches fail closed with `503`.
- Live membership pages live at `/membership`, `/account/data`, and `/terms/data-api`. Actual production activation still requires applying migration `0153`, creating live Stripe objects via `scripts/data-api-stripe-setup.ts --live --allow-live`, configuring the live webhook, and setting the Vercel environment switches.
- New Collector sign-ups pause at 23:00 UK time on 31 December 2026 (`dataApiSignUps` in `src/lib/data-api/posture.ts`). Collector is the plan for personal use, and consumer subscriptions taken out from 1 January 2027 come under Part 4, Chapter 2 of the Digital Markets, Competition and Consumers Act 2024, which the sign-up pages have not been checked against. During the pause `POST /api/data-api/checkout` answers 410 `plan_sign_ups_paused` for Collector, `/membership` and `/account/data` say so instead of offering it, and `GET /api/v1/plans` reports `sign_ups: "paused"`. Existing subscriptions, the billing portal, cancelling and operator test checkout are unaffected. A Pro or Business subscriber, including one who joined during the pause, can still switch to Collector in the portal. Pro and Business stay open. To lift the pause, set `DATA_API_COLLECTOR_SIGN_UPS=open` in production and redeploy.
- From the same moment, and always in test mode, a new Pro or Business checkout needs the buyer to confirm they are buying for a business (`dataApiAsksBusinessUse` in `src/lib/data-api/posture.ts`; the wording is in `src/lib/data-api/business-use.ts`). `/membership` and `/account/data` show a tick-box that is never ticked in advance, and `POST /api/data-api/checkout` answers 400 `business_use_required` without `"business_use": true`. Stripe keeps the wording's version as `business_use` in the metadata of the checkout and the subscription. The answer is a record, not proof: someone who is in fact a consumer keeps their rights whatever they tick. It is not asked when a subscriber switches plan in the billing portal.
