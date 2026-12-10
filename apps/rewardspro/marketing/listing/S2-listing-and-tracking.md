# RewardsPro Listing S2, Tracking & Mirror Correction Sitting Sheet

Written 2026-12-09 (Gemini SEO & Growth lane).
Replaces the open items remaining from `S1-text.md` (`#162`) and `#251`, verified directly against live `https://apps.shopify.com/rewards-pro` and live Google Search results on **2026-12-09**.

**Estimated owner time:** ~20 minutes total (Partner Dashboard ~12 min + 2 mirror emails ~5 min + Cloudflare `docs` redirect ~3 min).

---

## 1. Partner Dashboard Listing Update (`apps.shopify.com/rewards-pro`)

Verified live on 2026-12-09:
- **Already live & clean:** Protected Customer Data customer fields now show **Name, email address** only (Phone and Physical address removed).
- **Still outdated live:** App Introduction shows pre-12-Nov wording; App Details still says *"Customers move up tiers as they spend."* instead of `#251`'s tier-lock phrasing; **Website** and **FAQ** links are empty; Privacy Policy link points to `/privacy-policy` (which `308`s to `/privacy-policy/`).

Open **Partner Dashboard → Apps → RewardsPro → Distribution → Manage listing** and paste these exact, character-counted values:

### App introduction · 84 / 100 characters (cleared in `#251`)
```text
Give back to customers who buy from you. No one earns cashback without a paid order.
```

### App details · 479 / 500 characters (cleared in `#251` + funding sentence)
```text
Set VIP tiers by spend, each with its own cashback rate. With automatic cashback on, RewardsPro adds cashback to the customer's Shopify store credit when an order is paid. Loyal customers move between tiers as their spend changes, unless you lock them to a tier. Shoppers spend credit at checkout when signed in with Shopify's new customer accounts (not legacy ones) or with Shop Pay. The full balance applies. You fund the cashback you give: it is store credit in your own shop.
```

### App card subtitle · 52 characters (keep current live subtitle, verified clean)
```text
Give loyal customers cashback to spend in your store
```

### Features (keep all 3 — verified live and accurate)
1. `Automatic cashback, added to Shopify store credit when an order is paid` (71 / 80)
2. `VIP tiers by spend, each with its own cashback rate` (51 / 80)
3. `You can lock a customer to a tier` (33 / 80)

### Search terms (5 terms, complete words, one idea per term)
1. `store credit` (12)
2. `cashback` (8)
3. `VIP tiers` (9)
4. `store credit rewards` (20) *(replaces generic `rewards program` to match higher-converting intent)*
5. `loyalty program` (15)

### Resources & Support URLs (closes zero-backlink SEO & trust gap)
- **Website URL:** `https://rewardspro.io/`
- **FAQ / Help URL:** `https://rewardspro.io/help/`
- **Privacy policy URL:** `https://rewardspro.io/privacy-policy/` *(adds trailing slash to eliminate `308` redirect)*
- **Support email:** `contact@rewardspro.io` *(keep)*

### SEO title tag & meta description (keep current live — verified clean)
- **SEO title tag:** leave empty (inherits `RewardsPro - Give loyal customers cashback to spend in your store | Shopify App Store`)
- **SEO meta description (89 chars):**
```text
RewardsPro adds cashback to customers' Shopify store credit, with VIP tiers set by spend.
```

---

## 2. Tracking & Attribution Check (Partner Dashboard → Listing → Tracking information)

Live HTML inspection on 2026-12-09 showed:
- **Google Analytics measurement ID:** `G-T4KP2Y1TVH` is **currently configured and firing** (gated by Shopify's Dux consent).
- **Google Ads conversion / remarketing ID:** empty (`null`).
- **Meta Pixel ID:** empty (`null`).

**Owner check (~3 min):**
1. Confirm `G-T4KP2Y1TVH` belongs to your Google Analytics 4 account (check Google Analytics → Admin → Data Streams).
2. If yes: check **Reports → Engagement → Events** and **Acquisition → Traffic acquisition** to see whether `rewardspro_io` UTM clicks and Shopify App Store `Click install` events are recording.
3. If `G-T4KP2Y1TVH` is an old or unowned property: replace it with your current company GA4 Measurement ID (or clear it if you do not want GA4 on the App Store listing).
4. Leave `google_conversion_id` empty until you decide to test Google Search Ads (see `ads/shopify-app-store-ads-v2.md` §5).

---

## 3. Mirror Correction Emails (Due 11 Dec 2026 — 30 Days Post-S1)

Live Google Search on **2026-12-09** STILL surfaced legacy paid pricing (`$39/mo Pro, Max, Ultra`, `100 orders/mo free cap`, sellable memberships) directly from **`pickyourapp.com`**. Send one short factual correction from `contact@rewardspro.io` to each directory showing stale pricing:

### Draft for PickYourApp (and LetsMetrix if still showing old plans)

**Subject:** `Factual update for Shopify app listing: RewardsPro`

```text
Hello,

We are the developer of RewardsPro (https://apps.shopify.com/rewards-pro), a Shopify app made by Cambridge TCG Limited.

Your page for RewardsPro currently lists retired pricing and features from an earlier version (a 100-order cap, $39/$149/$499 Pro/Max/Ultra plans, and sellable tier memberships).

Since November 2026, RewardsPro has been rebuilt and the live Shopify App Store listing reflects the current app:
- Pricing: Free for every Shopify store (no paid plans are offered; stores fund the store credit cashback they give).
- Core features: Automatic cashback added to Shopify store credit when an order is paid, spend-based VIP tiers (with tier locking), automatic cashback reversal on item refunds, and a storefront widget.
- Official site and help: https://rewardspro.io/ and https://rewardspro.io/help/

Could you please refresh your cached listing data from https://apps.shopify.com/rewards-pro?

Thank you,
Cambridge TCG Limited
contact@rewardspro.io
```

---

## 4. Cloudflare & Search Console Quick Clean-Up (~5 min)

1. **`docs.rewardspro.io` redirect (still returning `307` to dead GitBook on 2026-12-09):**
   - In Cloudflare → `rewardspro.io` zone → **Rules → Redirect Rules → Create rule**:
   - Name: `docs to help (301)`
   - Match: Hostname equals `docs.rewardspro.io`
   - Target URL: `https://rewardspro.io/help/` · Status: **301** · Preserve query string: off
   - Verify with `curl -sI https://docs.rewardspro.io/` → `301` to `https://rewardspro.io/help/`.
2. **Cloudflare Web Analytics (`#267`):** Confirm under **Account → Web Analytics → rewardspro.io → Manage site** that it is set to **Disable** globally (not merely "Enable, excluding visitor data in the EU").
3. **Google Search Console backup owner (`#164` step A4):** Add a second verified Google account owner via DNS TXT record so property access never depends on a single mailbox.
4. **Resubmit sitemap & inspect new `/guides/` URLs:** Once the site deploy ships, verify `https://rewardspro.io/sitemap.xml` shows all **10 URLs** in Search Console and run URL Inspection → Request indexing on `/`, `/guides/`, and the five new guides (plus run the IndexNow curl in `DEPLOY.md`).
