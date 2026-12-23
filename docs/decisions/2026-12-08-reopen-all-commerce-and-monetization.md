# Reopen monetization across all Cambridge TCG commerce tracks

**Status:** decided 2026-12-08 by Yu. Supersedes the 2026-09-23 blanket
commercial retirement (commit `8165fcbe`) and the 2026-10-20 agent-delegated
free-only relaunch call for RewardsPro
([2026-10-20-rewardspro-free-only-relaunch.md](2026-10-20-rewardspro-free-only-relaunch.md)).

**Current runtime boundary:** Policy decision only. This record authorizes
scoped pricing, offer, billing, and reopening engineering across all three
commerce tracks below; it does **not** lift runtime `410` code guards, wire
live payment keys, change existing customer agreements, or deploy to production.

---

## Yu's words (2026-12-08)

On 2026-12-08, Yu explicitly reopened monetization as an active goal across all
projects and confirmed reopening **all three Cambridge TCG commerce tracks**:

1. **Consolidated Membership & Data-API Plans** (`apps/storefront` — Collector
   £7 / Pro £19 / Business £79 GBP ex VAT, plus Free floor; live Stripe billing
   merged in PR #295 and documented in
   [2026-12-08-membership-plans-and-live-billing.md](2026-12-08-membership-plans-and-live-billing.md)).
2. **RewardsPro Paid Tiers** (`apps/rewards` — the live embedded Shopify app).
3. **Storefront Retail, Wholesale, and P2P Commerce** (`apps/storefront` retail
   checkout & P2P marketplace, `apps/wholesale`, and any explicitly re-scoped
   B2B/order workflow).

---

## What this changes in policy

| Commerce track | Prior state | Reopened policy direction (2026-12-08) | Standing floor & compliance boundaries |
| --- | --- | --- | --- |
| **1. Consolidated Memberships & Data API** (`apps/storefront`) | Reopened in test mode (2026-10-28); live Stripe billing merged in PR #295 (2026-12-08, env-gated closed until go-live activation). | Active monetization track; live activation follows [2026-12-08-membership-plans-and-live-billing.md](2026-12-08-membership-plans-and-live-billing.md) (`0153_membership_live_billing.sql`, live Stripe setup, webhook, and env flips). | Raw CardRush, TCGplayer, and paused-export Cardmarket values remain display-only on `/prices`, never exported in paid APIs or downloads. Derived data (`ctcg.market-derived/v1`) is not CC0 and not licensed for AI training. Generous Free tier stays intact. |
| **2. RewardsPro Paid Tiers** (`apps/rewards`) | Free Forever only per the 2026-10-20 agent call (`rp-commercial-shape`); legacy `apps/rewardspro` keeps `NEW_PAID_SUBSCRIPTIONS_RETIRED = true`. | Active monetization track via **Shopify Billing** on the live rebuilt app (`apps/rewards`). Overturns the 2026-10-20 free-only hold. | Preserve Yu's 2026-07-23 free-first pricing ethos ([2026-07-23-rewardspro-free-first-pricing.md](2026-07-23-rewardspro-free-first-pricing.md)): small businesses run comfortably on Free Forever; paid tiers are fixed-price capacity/scale upgrades without surprise overages or GMV taxes. `CHANCE_MECHANICS_PAUSED` (raffles/mystery boxes/instant wins) stays paused pending separate legal review. Legacy `apps/rewardspro` remains retired for new signups and retained only for existing agreements. |
| **3. Storefront Retail, Wholesale & P2P Commerce** (`apps/storefront`, `apps/wholesale`) | Retired on 2026-09-23 (`NEW_PAID_COMMERCE_RETIRED = true`, `410` HTTP gates, wholesale `410` middleware, B2B checkout deleted 2026-11-24). | Reopened as active commercial product tracks eligible for scoped redesign, implementation, and staged reopening. | Preserve `0%` P2P commission unless Yu explicitly sets a fee model. Existing agreements, settlement, refunds, shipping, and payouts must remain unbroken. B2B checkout was removed in code on 2026-11-24 and requires fresh scoped implementation if re-introduced. Card data, images, and pricing feeds remain bound by provider permission terms ([2026-10-28](2026-10-28-tcg-data-permissions-and-paid-data-api.md)). |

---

## What stays enforced in code until per-release sign-off

Policy reopening and runtime payment admission remain strictly separate:

1. **`apps/storefront/src/lib/release/commercial-retirement.ts` stays unchanged here:**
   `NEW_PAID_COMMERCE_RETIRED` remains `true`, and retail, P2P paid order,
   auction, lot, and PRISM routes continue returning `410` until a dedicated
   reopening PR updates the exact routes, tests, Stripe/VAT/refund paths, and
   Yu signs off on go-live.
2. **`apps/wholesale/src/middleware.ts` stays `410`-gated** for new orders and
   quote requests until a scoped wholesale reopening PR verifies live pricing
   pipeline freshness, invoicing/VAT, and fulfillment controls, and Yu signs off.
3. **`apps/rewardspro/app/constants/commercial-retirement.ts` stays closed**
   (`NEW_PAID_SUBSCRIPTIONS_RETIRED = true`) because production serves the
   rebuilt `apps/rewards` app; paid Shopify Billing should be added to
   `apps/rewards`, not revived in the legacy app.
4. **Data-API / Membership live Stripe checkout** remains gated behind
   `DATA_API_CHECKOUT_INTAKE` and PR #295's operator go-live checklist.
5. **Existing obligations stay uninterrupted:** previously created orders,
   trade/auction settlements, cancellations, refunds, shipping, payouts, and
   legacy active subscriptions keep their existing paths without rewriting
   terms.

---

## Required gates before lifting any runtime `410` guard

Each reopened surface ships in its own scoped PR with:

- Explicit pricing, fee, VAT/Stripe Tax (or Shopify Billing), refund, and
  cancellation contract reviewed by Yu.
- End-to-end test-mode billing, webhook idempotency, and failure/rollback tests
  passing in CI.
- Compliance check for any surface-specific constraint (e.g., provider data
  rights for storefront/wholesale; Shopify App Store billing review & legal
  clearance if chance mechanics are ever revisited for RewardsPro).
- Explicit owner go-live approval before switching live keys or merging to
  `main` (which deploys production via Vercel).
