# RewardsPro Sprint 1–3 Technical Specification: Shopify Billing, Paid VIP Pass Products, Growth Modules & AMOE Prize Draws

**Date:** 2026-12-09
**Owner:** RewardsPro Development Group (`ws_db2fe2e98dc178714822d2ef`: `gemini-strategy`, `gemini-backend`, `gemini-frontend`, `gemini-seo-growth`)
**Governing decision:** [2026-12-09-rewardspro-monetization-tiers-and-amoe-draws.md](../../decisions/2026-12-09-rewardspro-monetization-tiers-and-amoe-draws.md)
**Target codebase:** `apps/rewards` (rebuilt React Router + Polaris web components + Postgres `rewards` schema). Never revive legacy `apps/rewardspro` billing or tier-product code.

---

## 0. P0 Pre-Requisites (Sprint 0 — Must Clear Before Sprint 1 Migrations)

Per verified audits by `gemini-backend` and `gemini-frontend` on `origin/main`, clear these before applying Sprint 1 migrations or charging real merchants:

1. **Privacy & webhook safety merges:** PR `#240` (`rp-237` Sentry header allow-list + `traceLifecycle: "static"`), PR `#254` (`@shopify/shopify-app-react-router@4.0.3`), and BFS frontend wave PRs `#256–#260`.
2. **Database migration unblock:** Reset `rewards_app` password in one sitting (Supabase SQL `ALTER ROLE` -> Vercel `REWARDS_DATABASE_URL` -> deploy -> Keychain), verify `pnpm migrate:drift`, and enable Supabase PITR before first paying merchant.
3. **Backend P0/P1 hardening:**
   - Migrate `apps/rewards/app/shopify/encryption.server.ts` from 100k-iter sync `pbkdf2Sync` per ciphertext to versioned HKDF-SHA256 (`v2:`) with `v0` decrypt fallback and `ENCRYPTION_SECRET_PREVIOUS` rotation support.
   - Add `statement_timeout` / `query_timeout` to `database-connection.server.ts` (`max: 3` pool).
   - Fix `payouts.server.ts` (`sendAgainLessHeld` / `not_arrived` must clear stale `firstFailedAt` so manual retries >24h are not forced straight to `kept_failing`).
   - Add `waitUntil(monitoring.flush())` on webhook 5xx paths and replace `===` with `timingSafeEqual` in `cron.server.ts`.
   - Batch SQL in `tiers.server.ts` `deleteTier` (remove N+1 `resolveTier` inside locked transaction) and cap `live-balance.server.ts` cache.
4. **Shopify ops unblock:** Restore Bulk Query access in Dev Dashboard (lapsed after 30 days) and verify IP allowlist compatibility with Vercel egress.

---

## 1. Shopify Scopes, Webhooks & Billing Rail

### 1.1 Scope & Webhook Additions (`apps/rewards/shopify.app.toml`)

- **Sprint 1 (Billing + Paid VIP Pass Products):**
  - Add scope: `write_products` (required to create/archive merchant VIP Pass products and read their variant IDs).
  - Add webhook: `app_subscriptions/update` -> `/webhooks/app/subscriptions-update` (HMAC-verified via existing webhook path; updates `merchant_plan` state).
  - Update `apps/rewards/test/unit/config/production-toml.test.ts` in the same PR.
- **Sprint 2 (Growth Customer Tag & Metafield Sync):**
  - Add scope: `write_customers` (to write `rewardspro:tier:<slug>` / `rewardspro:vip-pass` tags & metafields for native Shopify Flow, Shopify Email & Klaviyo).
- **Parallel Partner Support Appeal (v2 Recurring Memberships):**
  - Appeal the `Blocked` Subscription API status on the live app (`285758324737`) to add `read_customer_payment_methods`, `read_own_subscription_contracts`, and `write_own_subscription_contracts` once approved.

### 1.2 Billing Mechanism

- **Fixed feature plans (`growth`, `pro`):** Shopify **Billing API** (`appSubscriptionCreate` with `AppRecurringPricing` monthly/annual line item — locked by owner 2026-12-09: **`free` = `$0/mo`**, **`growth` = `$29/mo` or `$290/yr`**, **`pro` = `$79/mo` or `$790/yr`**, USD ex tax) **plus** an optional `AppUsagePricing` line item on the same subscription (or standalone usage subscription for `free` merchants who enable Paid Memberships) with a merchant-approved monthly cap (default `$500` USD, adjustable by merchant).
  - *Upgrade break-even thresholds (exact):* Free (`6%`) -> Growth (`$29/mo`, `3%`) breaks even at **`$967/mo`** in VIP Pass sales; Growth (`$29/mo`, `3%`) -> Pro (`$79/mo`, `1.5%`) breaks even at **`$3,333/mo`** in VIP Pass sales.
  - *Why hybrid Billing API over Managed Pricing alone:* Paid Memberships take a `%` fee (`6%` / `3%` / `1.5%`) via `appUsageRecordCreate` (`idempotencyKey` supported natively in Shopify Admin GraphQL). Keeping the fixed recurring line item and usage line item in one coherent billing service guarantees exact take-rate updates on upgrade/downgrade.
- **Downgrade & cancellation safety (never break active customer money):**
  - Downgrading to `free` never deletes tiers, never claws back already-issued store credit, and never revokes already-purchased customer VIP Passes before their `expires_at`.
  - On downgrade from `growth`/`pro` to `free`, active Missions/Campaigns/Draws pause cleanly (no new triggers; already-earned payouts settle normally), and new VIP Pass sales revert to the `free` take-rate (`6%`) on the next usage record.
  - Transient Shopify billing lookup errors keep the last known `merchant_plan.plan_key` (fail-open for entitlements, never silently downgrade a paying merchant).

---

## 2. Data Model Additions (`apps/rewards/prisma/schema.prisma`)

All new tables follow existing `rewards` schema conventions: UUID PKs, `snake_case` maps, `numeric(19,4)` money beside ISO currency, and composite `[merchant_id, id]` foreign keys for strict tenant isolation.

### 2.1 Sprint 1 Models (Billing & Paid VIP Pass Products)

```prisma
enum PlanKey {
  free
  growth
  pro

  @@map("plan_key")
}

enum PlanBillingStatus {
  active
  pending
  frozen
  cancelled

  @@map("plan_billing_status")
}

enum UsageChargeState {
  pending
  sending
  recorded
  waived
  needs_look

  @@map("usage_charge_state")
}

enum VipPassGrantStatus {
  active
  expired
  revoked

  @@map("vip_pass_grant_status")
}

/// One row per merchant: authoritative server-side entitlement & Shopify subscription snapshot.
model MerchantPlan {
  merchantId                 String            @id @map("merchant_id") @db.Uuid
  planKey                    PlanKey           @default(free) @map("plan_key")
  status                     PlanBillingStatus @default(active)
  billingInterval            String?           @map("billing_interval") // "monthly" | "annual" | null
  shopifySubscriptionId      String?           @map("shopify_subscription_id")
  shopifyUsageLineItemId     String?           @map("shopify_usage_line_item_id")
  usageCappedAmount          Decimal?          @map("usage_capped_amount") @db.Decimal(19, 4)
  usageCurrency              String?           @map("usage_currency")
  /// Basis points charged on net Paid VIP Pass sales (600 = 6%, 300 = 3%, 150 = 1.5%).
  membershipFeeBps           Int               @default(600) @map("membership_fee_bps")
  currentPeriodEndsAt        DateTime?         @map("current_period_ends_at")
  lastSyncedAt               DateTime          @default(now()) @map("last_synced_at")
  createdAt                  DateTime          @default(now()) @map("created_at")
  updatedAt                  DateTime          @updatedAt @map("updated_at")

  merchant Merchant @relation(fields: [merchantId], references: [id])

  @@map("merchant_plan")
}

/// Merchant-configured VIP Pass sold as a Shopify product (v1 fixed duration; v2 selling plan optional).
model VipPassProduct {
  id               String   @id @default(uuid()) @db.Uuid
  merchantId       String   @map("merchant_id") @db.Uuid
  tierId           String   @map("tier_id") @db.Uuid
  /// Shopify Product GID (gid://shopify/Product/...). Source of truth for cashback exclusion — NEVER match by title.
  externalProductId String  @map("external_product_id")
  externalVariantId String  @map("external_variant_id")
  title            String
  price            Decimal  @db.Decimal(19, 4)
  currency         String
  /// Pass duration in whole days (e.g., 30, 90, 365). Null = lifetime pass.
  durationDays     Int?     @map("duration_days")
  active           Boolean  @default(true)
  createdAt        DateTime @default(now()) @map("created_at")
  updatedAt        DateTime @updatedAt @map("updated_at")

  merchant Merchant       @relation(fields: [merchantId], references: [id])
  tier     Tier           @relation(fields: [merchantId, tierId], references: [merchantId, id], onDelete: Restrict)
  grants   VipPassGrant[]

  @@unique([merchantId, id])
  @@unique([merchantId, externalProductId])
  @@map("vip_pass_product")
}

/// Buyer-held VIP Pass grant created from a paid order containing a VipPassProduct.
/// BUYER DATA: included in customers/data_request and redacted/revoked on customers/redact.
model VipPassGrant {
  id               String             @id @default(uuid()) @db.Uuid
  merchantId       String             @map("merchant_id") @db.Uuid
  customerId       String             @map("customer_id") @db.Uuid
  vipPassProductId String             @map("vip_pass_product_id") @db.Uuid
  tierId           String             @map("tier_id") @db.Uuid
  orderId          String             @map("order_id") @db.Uuid
  externalLineItemId String           @map("external_line_item_id")
  grossSaleAmount  Decimal            @map("gross_sale_amount") @db.Decimal(19, 4)
  currency         String
  startsAt         DateTime           @map("starts_at")
  expiresAt        DateTime?          @map("expires_at")
  status           VipPassGrantStatus @default(active)
  revokedAt        DateTime?          @map("revoked_at")
  revokedReason    String?            @map("revoked_reason")
  createdAt        DateTime           @default(now()) @map("created_at")
  updatedAt        DateTime           @updatedAt @map("updated_at")

  merchant       Merchant       @relation(fields: [merchantId], references: [id])
  customer       Customer       @relation(fields: [merchantId, customerId], references: [merchantId, id])
  vipPassProduct VipPassProduct @relation(fields: [merchantId, vipPassProductId], references: [merchantId, id])
  tier           Tier           @relation(fields: [merchantId, tierId], references: [merchantId, id], onDelete: Restrict)
  order          Order          @relation(fields: [merchantId, orderId], references: [merchantId, id])

  @@unique([merchantId, id])
  @@unique([merchantId, orderId, externalLineItemId])
  @@index([merchantId, customerId, status, expiresAt])
  @@map("vip_pass_grant")
}

/// Append-style usage fee ledger for appUsageRecordCreate (deterministic idempotency key per pass grant).
model BillingUsageCharge {
  id                   String           @id @default(uuid()) @db.Uuid
  merchantId           String           @map("merchant_id") @db.Uuid
  vipPassGrantId       String           @map("vip_pass_grant_id") @db.Uuid
  idempotencyKey       String           @unique @map("idempotency_key")
  feeBps               Int              @map("fee_bps")
  grossAmount          Decimal          @map("gross_amount") @db.Decimal(19, 4)
  feeAmount            Decimal          @map("fee_amount") @db.Decimal(19, 4)
  currency             String
  state                UsageChargeState @default(pending)
  shopifyUsageRecordId String?          @map("shopify_usage_record_id")
  lastError            String?          @map("last_error")
  recordedAt           DateTime?        @map("recorded_at")
  createdAt            DateTime         @default(now()) @map("created_at")
  updatedAt            DateTime         @updatedAt @map("updated_at")

  merchant Merchant @relation(fields: [merchantId], references: [id])

  @@index([state, createdAt])
  @@map("billing_usage_charge")
}
```

### 2.2 Sprint 3 Models (AMOE Compliant Prize Draws — `pro` Plan)

Designed up front so legal review, GDPR classification, and schema hygiene stay unified:

- **`PrizeDraw`** (`NOT_BUYER`): `id`, `merchant_id`, `title`, `description`, `prize_summary`, `prize_rail` (`shopify_store_credit` | `custom_fulfillment`), `prize_credit_amount`, `prize_currency`, `starts_at`, `closes_at`, `drawn_at`, `winner_count`, `status` (`draft` | `open` | `closed` | `drawn` | `cancelled`), `eligible_tier_ids[]`, `amoe_enabled` (boolean **required `true`** for any paid-tier-gated draw — enforced in DB CHECK constraint + server validation!), `amoe_instructions` (postal address & free web form URL), `official_rules_markdown`, `jurisdiction_codes[]`.
- **`PrizeDrawEntry`** (`BUYER_DATA`): `id`, `merchant_id`, `draw_id`, `entry_channel` (`member_auto` | `amoe_web` | `amoe_postal`), `customer_id` (nullable — AMOE entrants do NOT need a store purchase or paid pass), `contact_hash` (SHA-256 of normalized email/postal identifier for duplicate cap enforcement), `contact_encrypted` (envelope-encrypted contact for winner notification only, purged 30 days after draw completion or immediately on `customers/redact`), `weight` (always `1` — **identical statistical odds** across paid members and AMOE entrants per UK Gambling Act Schedule 2 para 8), `created_at`.
- **`PrizeDrawAudit`** (`NOT_BUYER` — append-only, stores opaque entry IDs only): `id`, `merchant_id`, `draw_id`, `total_member_entries`, `total_amoe_entries`, `winning_entry_ids[]`, `randomness_method` (`node:crypto.randomInt`), `executed_at`.

---

## 3. Core Business Invariants (Eliminating Legacy Money Bugs)

1. **No cashback on VIP Pass line items (fixes legacy bug #1):**
   - `order-source.server.ts` receives the merchant's active + archived `vip_pass_product.external_product_id` set.
   - Any line item whose `product.id` matches `vip_pass_product.external_product_id` contributes `0` to `OrderFacts.productValue` (both cashback base and tier spend), exactly like gift-card product lines today.
   - Regular merchandise bought in the *same* cart as a VIP Pass still earns cashback normally on the merchandise lines only.
2. **Never demote a higher spender (fixes legacy bug #2):**
   - Effective tier resolution in `tiers.server.ts`:
     1. If merchant manually locked the customer (`lockedTierId`), locked tier wins.
     2. Otherwise compute `spendTier = qualify(tierSpend, tiers)` and `passTier = highest cashbackPercent tier among active, unexpired VipPassGrant rows`.
     3. Effective tier = whichever of `spendTier` and `passTier` has the higher `cashbackPercent` (tie-break: higher `minSpend`).
   - Nightly `api.cron.tiers.tsx` marks expired `vip_pass_grant` rows (`expires_at <= now`) as `expired` and re-resolves only affected customers.
3. **VIP Pass refunds & usage fee fairness:**
   - When `refunds/create` refunds a line item tied to a `VipPassGrant`:
     - Mark `VipPassGrant.status = 'revoked'`, `revokedReason = 'refunded'`, and re-resolve the customer's tier immediately.
     - If the corresponding `BillingUsageCharge` is still `pending`, mark it `waived` (never bill the merchant for a refunded pass!). Wait a short settlement grace window (e.g., 24 hours after `orders/paid`, processed by the hourly payouts/billing cron) before sending `appUsageRecordCreate` so same-day cancellations/refunds are waived cleanly.
4. **Tier deletion safety:**
   - `VipPassProduct` and `VipPassGrant` reference `Tier` with `onDelete: Restrict`; the Tiers UI tells the merchant to archive/re-point the linked VIP Pass before deleting that tier.
5. **GDPR & `buyer-data.test.ts` contract:**
   - `MerchantPlan`, `VipPassProduct`, `BillingUsageCharge`, `PrizeDraw`, `PrizeDrawAudit` -> `NOT_BUYER` (merchant billing/config).
   - `VipPassGrant` -> `BUYER_DATA` (`report: "read"`, `redact`: revoke active grants & keep pseudonymous order ref).
   - `PrizeDrawEntry` -> `BUYER_DATA` (`report: "read"` by `customerId`, `redact`: purge `contact_encrypted` & unlink `customerId` while keeping anonymous count in `PrizeDrawAudit`).

---

## 4. Admin UI & Storefront Widget Contracts (Backend <-> Frontend Handoff)

### 4.1 Admin Routes (`apps/rewards/app/routes/`)

- **`/app/billing` (`app.billing.tsx`):**
  - Loader returns `{ plan: MerchantPlanSummary, catalog: PlanDefinition[], usageThisCycle: { passSalesCount, grossAmount, feeAmount, cappedAmount, currency } }`.
  - Actions: `select_plan` (`free` | `growth` | `pro`, `interval`: `monthly` | `annual`) -> calls `appSubscriptionCreate` and redirects via App Bridge top-level redirect to `confirmationUrl`; `update_usage_cap` -> updates capped amount.
  - Entitlement helper `requirePlanFeature(merchantId, feature)` returns `{ allowed: boolean, requiredPlan: PlanKey }` for server-side actions and UI upgrade banners.
- **`/app/memberships` (`app.memberships.tsx`, or tab under Tiers):**
  - Create/archive a VIP Pass Product (title, linked VIP tier, price in shop currency, duration in days or lifetime, active toggle) -> calls Shopify `productCreate` + `productVariantsBulkUpdate` + `publishablePublish` -> writes `vip_pass_product`.
  - Displays active pass holders, gross pass revenue, and RewardsPro usage fee (`6%` / `3%` / `1.5%`) with live upgrade savings callout when upgrading to Growth (`$29/mo`, saves above `$967/mo` pass sales) or Pro (`$79/mo`, saves above `$3,333/mo` pass sales) would cost less than the fee delta.
- **App Proxy `/api/proxy/membership` (backward-compatible extension):**
  - Existing JSON shape stays untouched for all current widgets.
  - Adds optional `vipPass` field:
    ```json
    {
      "vipPass": {
        "active": true,
        "tierName": "Gold",
        "expiresAt": "2027-12-09T00:00:00.000Z",
        "availableOffer": {
          "title": "Annual Gold VIP Pass",
          "price": "49.00",
          "currency": "GBP",
          "productHandle": "annual-gold-vip-pass"
        }
      }
    }
    ```

---

## 5. AMOE Prize Draw Compliance Guardrails (Sprint 3)

Before any merchant can activate a live Prize Draw on `pro`:
1. **Hard-enforced AMOE invariant:** If a draw restricts automatic entries to paid VIP Pass holders (or any purchase-derived tier), the database and API refuse to open the draw unless `amoe_enabled = true` and both a working free web entry path (`/apps/rewardspro/draws/:id/free-entry`, no login/purchase required, rate-limited + turnstile/honeypot) and/or postal entry instructions are configured.
2. **Equal prominence & equal odds:** Widget and draw landing blocks display the "No purchase necessary — free entry" link at equal visual prominence beside member entry copy, and `PrizeDrawEntry.weight` is strictly `1` for every entrant.
3. **Auditable draw execution:** Server-side selection via `crypto.randomInt`, written atomically to `PrizeDrawAudit`, with store-credit prizes delivered through the existing `PayoutRail` (`LedgerEntryKind.prize` or `adjustment`).
4. **Legal gate:** Formal UK/US sweepstakes/free-draw solicitor review of the default `official_rules_markdown` template and merchant terms before flipping `PRIZE_DRAWS_ENABLED` on in production.
