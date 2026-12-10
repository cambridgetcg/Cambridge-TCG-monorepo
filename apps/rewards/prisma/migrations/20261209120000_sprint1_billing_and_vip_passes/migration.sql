-- Sprint 1: Shopify Billing (Free $0 / Growth $29 / Pro $79 + tiered % VIP Pass usage fee),
-- Paid VIP Pass Products & Grants, merchant install_source, and hot-path indexes.
--
-- Additive only (Ruling 23): new enums, new tables, nullable column on merchant,
-- and plain indexes. Existing builds ignore all new objects, keeping Instant Rollback safe.
-- Apply to production before deploying code that queries the new tables or merchant.install_source.

-- CreateEnum
CREATE TYPE "plan_key" AS ENUM ('free', 'growth', 'pro');

-- CreateEnum
CREATE TYPE "plan_billing_status" AS ENUM ('active', 'pending', 'frozen', 'cancelled');

-- CreateEnum
CREATE TYPE "usage_charge_state" AS ENUM ('pending', 'sending', 'recorded', 'waived', 'needs_look');

-- CreateEnum
CREATE TYPE "vip_pass_grant_status" AS ENUM ('active', 'expired', 'revoked');

-- AlterTable
ALTER TABLE "merchant" ADD COLUMN "install_source" TEXT;

-- CreateTable
CREATE TABLE "merchant_plan" (
    "merchant_id" UUID NOT NULL,
    "plan_key" "plan_key" NOT NULL DEFAULT 'free',
    "status" "plan_billing_status" NOT NULL DEFAULT 'active',
    "billing_interval" TEXT,
    "shopify_subscription_id" TEXT,
    "shopify_usage_line_item_id" TEXT,
    "usage_capped_amount" DECIMAL(19,4),
    "usage_currency" TEXT,
    "membership_fee_bps" INTEGER NOT NULL DEFAULT 600,
    "current_period_ends_at" TIMESTAMP(3),
    "last_synced_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "merchant_plan_pkey" PRIMARY KEY ("merchant_id")
);

-- CreateTable
CREATE TABLE "vip_pass_product" (
    "id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "tier_id" UUID NOT NULL,
    "external_product_id" TEXT NOT NULL,
    "external_variant_id" TEXT NOT NULL,
    "product_handle" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "price" DECIMAL(19,4) NOT NULL,
    "currency" TEXT NOT NULL,
    "duration_days" INTEGER,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vip_pass_product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vip_pass_grant" (
    "id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "vip_pass_product_id" UUID NOT NULL,
    "tier_id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "external_line_item_id" TEXT NOT NULL,
    "gross_sale_amount" DECIMAL(19,4) NOT NULL,
    "currency" TEXT NOT NULL,
    "starts_at" TIMESTAMP(3) NOT NULL,
    "expires_at" TIMESTAMP(3),
    "status" "vip_pass_grant_status" NOT NULL DEFAULT 'active',
    "revoked_at" TIMESTAMP(3),
    "revoked_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vip_pass_grant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_usage_charge" (
    "id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "vip_pass_grant_id" UUID NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "fee_bps" INTEGER NOT NULL,
    "gross_amount" DECIMAL(19,4) NOT NULL,
    "fee_amount" DECIMAL(19,4) NOT NULL,
    "currency" TEXT NOT NULL,
    "state" "usage_charge_state" NOT NULL DEFAULT 'pending',
    "eligible_at" TIMESTAMP(3) NOT NULL,
    "shopify_usage_record_id" TEXT,
    "last_error" TEXT,
    "recorded_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "billing_usage_charge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "orders_connection_id_name_idx" ON "orders"("connection_id", "name");

-- CreateIndex
CREATE INDEX "Session_shop_idx" ON "Session"("shop");

-- CreateIndex
CREATE UNIQUE INDEX "vip_pass_product_merchant_id_id_key" ON "vip_pass_product"("merchant_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "vip_pass_product_merchant_id_external_product_id_key" ON "vip_pass_product"("merchant_id", "external_product_id");

-- CreateIndex
CREATE INDEX "vip_pass_product_merchant_id_active_idx" ON "vip_pass_product"("merchant_id", "active");

-- CreateIndex
CREATE UNIQUE INDEX "vip_pass_grant_merchant_id_id_key" ON "vip_pass_grant"("merchant_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "vip_pass_grant_merchant_id_order_id_external_line_item_id_key" ON "vip_pass_grant"("merchant_id", "order_id", "external_line_item_id");

-- CreateIndex
CREATE INDEX "vip_pass_grant_merchant_id_customer_id_status_expires_at_idx" ON "vip_pass_grant"("merchant_id", "customer_id", "status", "expires_at");

-- CreateIndex
CREATE INDEX "vip_pass_grant_status_expires_at_idx" ON "vip_pass_grant"("status", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "billing_usage_charge_idempotency_key_key" ON "billing_usage_charge"("idempotency_key");

-- CreateIndex
CREATE INDEX "billing_usage_charge_state_eligible_at_idx" ON "billing_usage_charge"("state", "eligible_at");

-- CreateIndex
CREATE INDEX "billing_usage_charge_merchant_id_vip_pass_grant_id_idx" ON "billing_usage_charge"("merchant_id", "vip_pass_grant_id");

-- AddForeignKey
ALTER TABLE "merchant_plan" ADD CONSTRAINT "merchant_plan_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "merchant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vip_pass_product" ADD CONSTRAINT "vip_pass_product_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "merchant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vip_pass_product" ADD CONSTRAINT "vip_pass_product_merchant_id_tier_id_fkey" FOREIGN KEY ("merchant_id", "tier_id") REFERENCES "tier"("merchant_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vip_pass_grant" ADD CONSTRAINT "vip_pass_grant_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "merchant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vip_pass_grant" ADD CONSTRAINT "vip_pass_grant_merchant_id_customer_id_fkey" FOREIGN KEY ("merchant_id", "customer_id") REFERENCES "customer"("merchant_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vip_pass_grant" ADD CONSTRAINT "vip_pass_grant_merchant_id_vip_pass_product_id_fkey" FOREIGN KEY ("merchant_id", "vip_pass_product_id") REFERENCES "vip_pass_product"("merchant_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vip_pass_grant" ADD CONSTRAINT "vip_pass_grant_merchant_id_tier_id_fkey" FOREIGN KEY ("merchant_id", "tier_id") REFERENCES "tier"("merchant_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vip_pass_grant" ADD CONSTRAINT "vip_pass_grant_merchant_id_order_id_fkey" FOREIGN KEY ("merchant_id", "order_id") REFERENCES "orders"("merchant_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_usage_charge" ADD CONSTRAINT "billing_usage_charge_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "merchant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Hand-written integrity CHECK constraints (Prisma does not model CHECKs).
ALTER TABLE "merchant_plan" ADD CONSTRAINT "merchant_plan_fee_bps_range"
    CHECK ("membership_fee_bps" >= 0 AND "membership_fee_bps" <= 10000);

ALTER TABLE "vip_pass_product" ADD CONSTRAINT "vip_pass_product_price_and_duration_positive"
    CHECK ("price" > 0 AND ("duration_days" IS NULL OR "duration_days" > 0));

ALTER TABLE "vip_pass_grant" ADD CONSTRAINT "vip_pass_grant_gross_non_negative"
    CHECK ("gross_sale_amount" >= 0);

ALTER TABLE "billing_usage_charge" ADD CONSTRAINT "billing_usage_charge_amounts_non_negative"
    CHECK ("gross_amount" >= 0 AND "fee_amount" >= 0 AND "fee_bps" >= 0 AND "fee_bps" <= 10000);
