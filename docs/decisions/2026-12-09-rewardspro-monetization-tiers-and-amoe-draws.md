# RewardsPro monetization architecture: Free core, Paid Memberships (% share), feature plans, and AMOE Prize Draws

**Status:** decided 2026-12-09 by the owner (superseding the RewardsPro pricing row in PR `#297` where it carried forward July's order-volume fixed tiers, and settling the open architectural choices from `#236` / draft PR `#239`).

**Current runtime boundary:** Policy and architectural decision only. No live Shopify billing plans, Partner Dashboard changes, production migrations, or public `rewardspro.io` pricing flips happen until each scoped implementation PR passes review and receives explicit go-live sign-off. Under Shopify App Store Requirement 1.1.4 and the UK CAP Code, live `rewardspro.io`, the Shopify App Store listing, and search ads continue stating only what ships today (Free unlimited cashback as Shopify store credit, VIP tiers, Shopify Markets multi-currency, and the storefront widget) until Sprint 1 Billing + Paid VIP Pass Products ship.

---

## Summary of decisions (2026-12-09)

1. **Feature-gated tiers, never order-volume caps.** Unlimited orders stay on Free so small and growing stores adopt RewardsPro without surprise overage bills or order-tier cliff walls.
2. **Shopify Markets multi-currency stays in Free.** Presentment-currency store credit already ships on Free (`apps/rewards/docs/gates.md`, check N) and must not be regressed behind a paywall.
3. **Paid Memberships add-on ($0 upfront + tiered % revenue share).** Merchants can sell a paid VIP membership as a Shopify product on any plan. RewardsPro charges **$0 upfront** plus a capped Shopify usage fee (**6%** on Free, **3%** on Growth, **1.5%** on Pro). Lowering the take-rate on paid plans creates a natural upgrade threshold once a store sells meaningful membership volume.
   - **v1 (Sprint 1):** Annual or fixed-duration **VIP Pass Products** created via `write_products` (no Shopify Subscriptions API blocker).
   - **v2 (parallel appeal):** Auto-renewing recurring memberships via Shopify Selling Plans once Partner Support unblocks Subscriptions API access on the live app.
4. **Build order:** Start Sprint 1 immediately with **Shopify Billing + Paid VIP Pass Products**, after clearing P0 production readiness fixes (`rp-237` Sentry header scrub, router `4.0.3`, `encryption.server.ts` HKDF v2, `rewards_app` role password reset, and DB timeouts).
5. **Prize Draws use the Free Entry Route (AMOE) shape.** Members-only chance draws tied to paid memberships are unlicensed lotteries under the UK Gambling Act 2005 s.14(2) and US sweepstakes laws. Prize Draws therefore ship with a mandatory, equal-odds, equal-prominence **Alternative Method of Entry (AMOE)** (free online and/or standard postal entry) plus an immutable draw audit record, behind a solicitor review gate before live merchant activation.

---

## Plan & revenue architecture (`apps/rewards`)

Avoid reusing the legacy `RewardsPro Max` Shopify billing name (still tied to a frozen legacy record in `apps/rewardspro/app/constants/pricing-contract.ts`) and avoid "Tier" in plan names (collides with VIP tiers).

| Internal key | Public name | Fixed price (USD, 10x annual) | Paid Membership % fee | What it includes |
| --- | --- | ---: | ---: | --- |
| `free` | **Free** | **$0 / mo** *(unlimited orders)* | **6%** of VIP Pass sales *(0 upfront)* | Automatic cashback as native Shopify store credit, unlimited spend-based VIP tiers, Shopify Markets presentment multi-currency, storefront widget, refund clawbacks, 12-month order import |
| `growth` | **Growth** | **$29 / mo** *($290 / yr, 10× annual)* | **3%** of VIP Pass sales | Everything in Free + **Weekly Missions & Streaks** (paid directly into Shopify Store Credit), **Bonus Cashback Campaigns** (scheduled multipliers / collection boosts), **Shopify Customer Tag & Metafield Sync** (native Shopify Flow, Shopify Email & Klaviyo triggers), **True Retention ROI Analytics** *(break-even vs Free at $967/mo in VIP Pass sales)* |
| `pro` | **Pro** | **$79 / mo** *($790 / yr, 10× annual)* | **1.5%** of VIP Pass sales | Everything in Growth + **Member Drops & Compliant Prize Draws (AMOE)**, **White-label / custom storefront widget styling**, **Per-market custom rules, API & outbound webhooks**, priority support *(break-even vs Growth at $3,333/mo in VIP Pass sales)* |

---

## Reconciliation with prior decision records

| Prior record | How this record reconciles it |
| --- | --- |
| `2026-07-23-rewardspro-free-first-pricing.md` | Preserves the generous Free tier ethos; replaces order-volume capacity tables with feature gating and permits usage-based `%` billing specifically on Paid Membership revenue (never on general store GMV or core cashback orders). |
| `2026-10-20-rewardspro-free-only-relaunch.md` | Superseded as product direction. Its legacy `NEW_PAID_SUBSCRIPTIONS_RETIRED` flag in `apps/rewardspro` stays `true`; paid billing ships strictly in rebuilt `apps/rewards`. |
| Draft PR `#239` (`2026-11-09-rewardspro-feature-plans-and-premium-membership.md`) | Resolves open items 1 (AMOE Free Entry Route chosen), 2 (plan keys `free`/`growth`/`pro`), 3 (Shopify Billing fixed + `appUsageRecordCreate` usage fee), 4 (v1 fixed-duration VIP Pass via `write_products` while appealing Subscriptions API), 6 (`free` includes current live core + Markets multi-currency), 7 (reading (a): buyer pays merchant for VIP membership; RewardsPro takes a tiered % share via Shopify usage billing), and 8 (Paid Memberships open on every plan with tiered take-rate). |
| PR `#297` (`2026-12-08-reopen-all-commerce-and-monetization.md`) | Keeps the 2026-12-08 estate-wide monetization reopening; aligns Track 2 (RewardsPro) away from July's order-volume table to this feature-gated + Paid Membership `%` model. |

---

## What stays gated until each release ships

- Live `rewardspro.io`, App Store listing copy, `claims.toml`, and `public-texts.contract.test.ts` remain truthful to the currently shipped Free core until Sprint 1 Billing + VIP Pass Products deploy to production.
- Prize Draws (`pro`) require an explicit UK/US AMOE solicitor sign-off and jurisdiction compliance toggle before any merchant can publish a live draw.
- Retiring legacy `apps/rewardspro/` code (PR `#283`) waits until `apps/rewardspro/landing/` and `apps/rewardspro/marketing/` move cleanly to `apps/rewardspro-site/` (`#177`).
