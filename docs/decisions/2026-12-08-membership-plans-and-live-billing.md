# Consolidated Cambridge TCG membership plans and live Stripe billing

**Status:** decided 2026-12-08 on Yu's go-ahead ("Go for what you recommended, push for live!").
**Changed 2026-12-27:** what the plans sell; see
[2026-12-27](2026-12-27-plans-and-held-cardrush-prices.md). The limits in force
are in `apps/storefront/src/lib/data-api/plans.ts`.

## What this changes

1. **One consolidated Cambridge TCG membership ladder** replaces separate plans for Data API, portfolio alerts, batch crosswalk resolution, and cross-market signals:

   | Plan | Monthly (GBP ex VAT) | API / MCP rate | Monthly quota | History | Active keys | Batch resolve | Price alerts | Permitted use |
   | --- | ---: | ---: | ---: | --- | ---: | ---: | ---: | --- |
   | **Free** | £0 | 30 / min | 100,000 | 365 days | 5 | 25 / req | 5 | Own use, including pricing your own stock |
   | **Collector** | £7 | 60 / min | 250,000 | Full | 5 | 100 / req | Unlimited | Personal collecting, portfolio monitoring, and non-commercial scripts |
   | **Pro** | £19 | 120 / min | 1,000,000 | Full | 10 | 500 / req | Unlimited | Internal business use, apps, and active cross-market trading |
   | **Business** | £79 | 600 / min | 10,000,000 | Full | 25 | 2,000 / req | Unlimited | Commercial redisplay, with attribution |

   *RewardsPro (`apps/rewards`) stays on Shopify Billing separately as an embedded Shopify app.*

2. **Live Stripe billing enabled in code, still environment-gated:**
   - Migration `0153_membership_live_billing.sql` widens `data_api_stripe_events`, `data_api_customers`, and `data_api_subscriptions` from `environment = 'test'` only to `environment IN ('test', 'live')` with composite `(user_id, environment)` customer isolation, `livemode = (environment = 'live')`, and `plan_id IN ('collector', 'pro', 'business')`.
   - `DATA_API_STRIPE_SECRET_KEY` accepts either a test key (`rk_test_` / `sk_test_`) or a live key (`rk_live_` / `sk_live_`). Mode is inferred solely from the key and pinned consistently across checkout, portal, webhook verification, and database writes.
   - `DATA_API_CHECKOUT_INTAKE` accepts `closed` (default), `test` (operators with `users.role = 'admin'` only, requires a test key), or `live` (all authenticated members, requires a live key). Setting `DATA_API_CHECKOUT_INTAKE=live` with a test key fails closed (`503`).
   - Optional UK/EU VAT collection is controlled by `DATA_API_STRIPE_AUTOMATIC_TAX=on` (enables Stripe Tax `automatic_tax` and `tax_id_collection` on Checkout sessions).
   - Active entitlement reads (`entitlements.ts` and `bearer.ts`) read only the active billing environment (`live` when `DATA_API_BILLING_ENVIRONMENT=live` or a live key is configured; `test` only in test mode), so test-mode subscriptions never grant live entitlements.

3. **Data-rights boundaries remain unchanged:**
   - Raw CardRush, TCGplayer, and paused-export Cardmarket prices remain display-only on `/prices`, never exported in paid APIs or downloads.
   - Paid plans sell derived market data (`ctcg.market-derived/v1`), Cambridge-authored SKU/crosswalk identity resolution, and portfolio/cross-market monitoring tools. Derived market data is not CC0 and not licensed for AI training.
   - Retail commerce, P2P commission (0%), auctions, lots, B2B checkout, and legacy Platinum/PRISM checkout stay retired (`NEW_PAID_COMMERCE_RETIRED = true`).

4. **Real differentiated capabilities shipped with this rollout:**
   - `POST /api/v1/identity/resolve/batch` — authenticated batch SKU & provider crosswalk resolution metered under the plan's batch limit.
   - `runPriceAlertSweep` (`apps/storefront/src/lib/portfolio/alerts.ts`) — wired to derived `market_reference_prices` and `@cambridge-tcg/email` delivery, enforcing the 7-day anti-flapping cooldown and plan alert caps on `POST /api/portfolio/alerts`.
   - TCGplayer One Piece crosswalk expansion (`tcgplayer-number/2`) — stops out-of-set SP reprints and DON!! cards from zeroing out exact crosswalks for sets like OP03–OP10+.
   - Public `/membership` plan page, `/terms/data-api` plain-language terms, and `/account/data` live subscription & portal controls.

## Go-live activation checklist (Yu's hand)

1. Review final GBP prices in `apps/storefront/src/lib/data-api/plans.ts` (currently £7 / £19 / £79 ex VAT).
2. Apply migration `0153_membership_live_billing.sql` to the production storefront database.
3. Run `DATA_API_STRIPE_SECRET_KEY=<live key> pnpm --filter cambridgetcg-storefront exec tsx scripts/data-api-stripe-setup.ts --live --allow-live` to create live Stripe products, monthly GBP prices, and the pinned billing portal configuration (`bpc_...`).
4. Create a live Stripe webhook endpoint pointing to `https://cambridgetcg.com/api/webhooks/stripe/data-api` subscribed to `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, and `invoice.payment_failed`.
5. Set Vercel production environment variables:
   - `DATA_API_STRIPE_SECRET_KEY` (live key)
   - `DATA_API_STRIPE_WEBHOOK_SECRET` (live webhook secret)
   - `DATA_API_STRIPE_PRICE_COLLECTOR`, `DATA_API_STRIPE_PRICE_PRO`, `DATA_API_STRIPE_PRICE_BUSINESS`
   - `DATA_API_STRIPE_PORTAL_CONFIGURATION` (`bpc_...` from setup script)
   - `DATA_API_STRIPE_AUTOMATIC_TAX=on` (if Stripe Tax is enabled on the account)
   - `DATA_API_READS=on`, `DATA_API_PLANS_PUBLISHED=on`, `DATA_API_CHECKOUT_INTAKE=live`
6. Push/merge to `main` to deploy and verify `GET /api/v1/plans`, `/membership`, and a live checkout + portal cancellation round trip.
