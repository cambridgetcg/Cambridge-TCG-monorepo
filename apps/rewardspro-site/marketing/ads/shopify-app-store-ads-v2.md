# RewardsPro: Shopify App Store Ads v2 & Google Ads Conversion Playbook

Written 2026-12-09 (Gemini SEO & Growth lane, aligned with the RewardsPro Development Group in collab `ws_db2fe2e98dc178714822d2ef`).
Supersedes the initial single-campaign draft on `#224` once the **Fri 11 Dec 2026** 30-day checkpoint is reviewed.

> **Owner's hands required:** Only the owner adds payment methods, presses **Pause / Start / Save** on Shopify Partner Dashboard or Google Ads, and checks private ad spend/report CSVs (figures stay outside every git repo).

---

## 1. Immediate Checkpoint: `RP UK search 1` (Due Fri 11 Dec 2026)

`RP UK search 1` went active **11 Nov 2026** at **US$15/day** (UK, 19 exact + 4 broad keywords, 33 broad negatives). Shopify App Store ads have **no automatic end date**—if left active past 11 Dec it continues billing up to ~US$450/month.

### Readout & decision matrix (export CSVs to private folder first)

| Observed 30-day result | Action on 11 Dec | Why |
|---|---|---|
| **≥ 40 paid clicks & 0 installs** (or **≥ US$150 spent & 0 installs**) | **Pause `RP UK search 1`** | Stop rule hit. Listing conversion (0 reviews, missing Website/FAQ links, unshipped `#251` intro) is the bottleneck—not bid height. Complete `S2-listing-and-tracking.md` first, then launch v2 on narrow high-intent exact terms only. |
| **< 15 clicks total** (low UK volume at current bids) | **Pause & relaunch as v2** with UK + AU/CA/IE/NZ English-market expansion (Section 3) | Pure UK exact search volume for `store credit cashback` can be thin; expanding to Commonwealth English markets lowers CPC vs US while fitting the English-only widget. |
| **≥ 1 unconnected install & active cashback on** | **Keep paused or cap to v2 High-Intent Exact** | Prune any search term with ≥ 10 clicks and 0 installs into negatives; concentrate budget exclusively on converting store-credit/cashback queries. |
| **Any money bug or 1–2★ review citing a defect** | **Pause immediately** | Fix product defect first. |

---

## 2. Why v1 Burns Budget at 0 Reviews (and What v2 Fixes)

Live inspection of `apps.shopify.com/rewards-pro` on **2026-12-09** showed RewardsPro at **0 reviews (`0.0 / 5`)** next to adjacent "Similar apps" with **3,972**, **4,703**, and **9,471** reviews.

On generic head terms (`loyalty program`, `rewards program`, `customer rewards`, broad `cashback`, broad `repeat customers`), incumbents bid aggressively and win clicks from merchants comparing 5,000-review points suites. At 0–4 reviews, RewardsPro's unfair advantage is **specificity**:

1. **Free app, unlimited orders** (no monthly SaaS tier wall).
2. **Native Shopify store credit** (not points/coupons—zero coupon friction).
3. **VIP tiers by spend + automatic refund take-back**.

Shopify App Store ads **cannot customise headline or ad copy**—they inherit directly from the listing (`App name`, `App card subtitle`, `App icon`, `Pricing badge`, `Rating`). Therefore **listing update `S2` comes BEFORE v2 goes live**.

---

## 3. Shopify App Store Search Ads v2: Targeting, Keywords & Negatives

### Campaign structure

- **Campaign name:** `RP Store Credit Core v2`
- **Placement & devices:** Search results · Desktop & Mobile
- **Daily budget:** Start at **US$5–$10/day** (strict 30-day calendar reminder; hard review cap **US$150**). Only raise once Cost Per Install (CPI) is below the owner's chosen ceiling.
- **Geotargeting:**
  - **Stage 1 (Exact-only cashback core):** **United Kingdom, Canada, Australia, New Zealand, Ireland** (and optionally **United States** + English-speaking EU on strict low-CPC Exact-only bids — UK-only exact volume for niche cashback terms is thin, while Exact-only prevents generic loyalty CPC bleed).
  - **Stage 2 (only after ≥ 5 genuine reviews):** Re-test higher-CPC `[store credit]` / `[loyalty program]` exact terms in UK/US once social proof lifts listing CTR and install rate.

### Keywords (16 high-intent Exact-only — ZERO broad match)

**Drop from v1:** All broad-match keywords (Shopify App Store broad match expands `"store"` aggressively onto unrelated store-builder, theme-section, migration, and account-page searches), plus generic head terms (`[loyalty program]`, `[rewards program]`, `[reward program]`, `[customer rewards]`) until RewardsPro has reviews.

**Keep / add in v2 (Exact match only):**
```text
[cashback]
[cash back]
[cashback rewards]
[cashback program]
[cash back program]
[store credit cashback]
[store credit rewards]
[cashback store credit]
[store credit loyalty]
[store credit]
[vip tiers]
[vip tier]
[vip cashback]
[tiered cashback]
[tiered rewards]
[repeat purchase rewards]
```

**Bidding rule:**
- Prioritise the high-relevance, lower-floor exact cashback terms (`[cashback]`, `[cash back]`, `[store credit cashback]`, `[cashback program]`, `[cash back program]`) at the **low end of Shopify's suggested range**.
- Keep `[store credit]` and `[vip ...]` capped conservatively so high-floor loyalty auctions cannot drain the daily budget.
- Remember Shopify's form validation discovered on 11 Nov: **every bid must be strictly less than the daily budget** (`bid < daily_budget`, not `<=`).

### Negative keywords (broad negatives — `shopify` FIRST)

Mandatory per Shopify Partner Program Agreement Part A §5.3 (`shopify`, `shop pay`, `sidekick`), plus competitor brand shields, non-fit mechanics, and generic `"store"` / account-tool noise blockers:

```text
shopify, shop pay, sidekick, section, sections, migration, builder, accounts, account, pickup, customizer, fields, note, sync, launch, support, block, smile, smile.io, yotpo, loyaltylion, bon, rivo, joy, growave, stamped, marsello, rise, rise.ai, point, points, referral, affiliate, influencer, review, reviews, membership, subscription, subscriptions, gift card, giftcard, return, returns, exchange, refund, wholesale, b2b, pos, punch, stamp, spin, wheel, raffle, mystery, quiz, upsell, bundle, payment, financing, installment, loan, nft, crypto, coupon, discount code, free shipping
```

*(Check Shopify's negative keyword count limit in the form; if capped, keep `shopify, shop pay, sidekick` + generic store-tool blockers (`section, sections, migration, builder, accounts, account`) + non-fit mechanics first, then top competitor names.)*

---

## 4. Listing-to-Ad Conversion Pre-Flight (Before Turning v2 On)

Because App Store ads render your listing card directly, complete these four items in [S2-listing-and-tracking.md](../listing/S2-listing-and-tracking.md) first:

1. **Save `#251` App Introduction & App Details** so the listing matches `rewardspro.io`'s core concept (*"Give back to customers who buy from you. No one earns cashback without a paid order."*).
2. **Add Website (`https://rewardspro.io/`) and FAQ (`https://rewardspro.io/help/`)** links + fix Privacy Policy URL to `https://rewardspro.io/privacy-policy/` (eliminates the `308` redirect).
3. **Refresh Tiers screenshot** once `#257` (Tiers modal + save bar) merges to production, and add a short 30-second product walkthrough video + demo store link when ready.
4. **Ship onboarding/activation PRs (`#256`–`#259`, `#192`)** so paid installs land in the guided 3-step onboarding and see the widget in Theme Editor immediately instead of churning before switching cashback on.

---

## 5. Google Search Ads & Conversion Pipeline (`G-T4KP2Y1TVH` Bridge)

### Live tracking audit (verified 2026-12-09 on `apps.shopify.com/rewards-pro`)

Inspecting the live Shopify App Store listing HTML revealed:
- **GA4 IS ALREADY ACTIVE on the listing:** `hasGoogleAnalytics = true` firing `gtag('config', "G-T4KP2Y1TVH")` (gated by Shopify's `Dux` consent banner).
- **Google Ads Conversion ID is unset:** `google_conversion_id = null`, `hasGoogleRemarketing = false`.
- **Meta Pixel is unset:** `facebookPixelId = null`.
- **Website (`rewardspro.io`) stays 100% cookieless & script-free for tracking:** Every App Store CTA on `rewardspro.io` now appends cookieless UTMs (`?utm_source=rewardspro_io&utm_medium=website&utm_campaign=<slot>`, zero `shopify` word in any UTM value) which flow directly into Shopify Partner Analytics and GA4 `G-T4KP2Y1TVH`.

### Preconditions before spending £1 on Google Search Ads

Do **not** launch Google Search Ads until all four gates hold:

1. **Confirm ownership of `G-T4KP2Y1TVH`** in Shopify Partner Dashboard → Listing → Tracking information, and verify GA4 receives `page_view` and Shopify's install-button click events.
2. **Link GA4 (`G-T4KP2Y1TVH`) ↔ Google Ads** (and/or populate `google_conversion_id` in Shopify Partner Dashboard) so Google Ads optimises for verified **App Store Install clicks**, never blind page views.
3. **Respect Shopify Trademark Policy strictly:**
   - Never bid on `shopify` or `shop pay` keywords on Google Ads; add `shopify` as a negative keyword if Partner Agreement restricts bidding on Shopify marks (confirm in Google Ads policy + PPA Part A §5.3).
   - Send Google Search Ads to **`https://rewardspro.io/guides/shopify-store-credit-cashback-setup/`** or **`https://rewardspro.io/`** only if you accept cookieless UTM tracking downstream on `apps.shopify.com/rewards-pro`, OR directly to `https://apps.shopify.com/rewards-pro` only after verifying Shopify permits `apps.shopify.com` as a Google Ads display URL.
4. **Reach ≥ 3–5 genuine reviews first** (from organic / App Store ads / initial UK repeat-purchase merchants). Cold Google Search traffic landing on a 0-review listing converts far worse than in-store Shopify App Store search traffic.

### Proposed Google Ads Starter Structure (Post-Gate)

- **Geo:** United Kingdom (`Presence: People in or regularly in your targeted locations` — NOT `Presence or interest`).
- **Network:** Search Network ONLY (turn **OFF** Display Network and Search Partners).
- **Exact-match starter ad group ("Store Credit Cashback"):**
  - `[store credit cashback app]`, `[automatic store credit cashback]`, `[vip tier cashback store credit]`, `[cashback instead of points]`, `[store credit loyalty program]`
- **Headline ideas (≤ 30 chars, factual, zero Shopify marks):**
  - `Cashback as Store Credit` (24)
  - `VIP Tiers by Customer Spend` (27)
  - `Free App · You Fund Cashback` (28)
  - `No Points or Coupon Codes` (25)
  - `Automatic Refund Reversal` (25)
- **Description ideas (≤ 90 chars):**
  - `Give back to customers who buy from you. Cashback added to store credit when orders pay.` (88)
  - `Set spend-based VIP tiers with automatic refund take-back. Free app; you fund cashback.` (87)

---

## 6. Weekly Conversion Funnel Scorecard (Private Folder Only)

Keep actual figures in the owner's private folder (never commit ad spend or shop domains to git). Track six funnel steps every Monday (~10 min):

1. **Organic Search & AI Discovery:** Google Search Console impressions & clicks for `/`, `/guides/*`, `/help/` + top merchant queries.
2. **Website → Listing Handoff:** Shopify Partner Analytics & GA4 (`G-T4KP2Y1TVH`) sessions grouped by `utm_campaign` (`nav_install`, `home_hero`, `home_calculator`, `home_playground`, `home_readiness`, `home_bottom`, `help_cta`, `guides_hub`, `guide_*`).
3. **App Store Listing CTR & Install Rate:** App Store Ad impressions → clicks → installs (30-day window) + organic listing visits → installs.
4. **Activation Rate (inside `apps/rewards`):** Installed → Base rate saved → Cashback switched ON → Theme widget enabled → First paid order credited.
5. **Retention & Review Velocity:** Active shops at Day 30 → genuine reviews submitted via Shopify's post-save review prompt.
6. **Attribution Source (once Sprint 1 adds `install_source`):** Breakdown of new installs by organic search, guide, App Store search, social, or referral.
