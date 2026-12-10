import type { Prisma, PrismaClient } from "@prisma/client";
import type { Decimal } from "decimal.js";
import prisma from "~/db.server";
import {
  type BillingInterval,
  type BillingPageData,
  type MerchantPlanSummary,
  PLAN_CATALOG,
  type PlanBillingStatus,
  type PlanFeature,
  type PlanKey,
  USAGE_CHARGE_GRACE_MS,
  calculateUsageFee,
  formatFeeBps,
  planDefinition,
  planIncludesFeature,
  recommendedPlanUpgrade,
  requiredPlanForFeature,
  usageChargeIdempotencyKey,
} from "./billing";
import { Money, fromDb, roundMoney } from "./money";

type Db = PrismaClient | Prisma.TransactionClient;

/**
 * Port for sending merchant usage charges to Shopify Billing
 * (`appUsageRecordCreate` with native `idempotencyKey`).
 * Implemented in `app/shopify/billing.server.ts`; `app/lib` never imports it.
 */
export type UsageChargeRailAnswer =
  | { outcome: "recorded"; usageRecordId: string }
  | { outcome: "refused"; permanent: boolean; message: string }
  | { outcome: "unclear"; message: string };

export interface BillingRail {
  recordUsageCharge(i: {
    usageLineItemId: string;
    amount: Decimal;
    currency: string;
    description: string;
    idempotencyKey: string;
  }): Promise<UsageChargeRailAnswer>;
}

export type BillingRailFor = (merchantId: string) => Promise<{ rail: BillingRail } | "busy" | null>;

export interface SubscriptionSnapshot {
  planKey: PlanKey;
  status: PlanBillingStatus;
  billingInterval: BillingInterval | null;
  shopifySubscriptionId: string | null;
  shopifyUsageLineItemId: string | null;
  usageCappedAmount: Decimal | string | null;
  usageCurrency: string | null;
  currentPeriodEndsAt: Date | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_USAGE_CHARGES_PER_RUN = 50;

function toSummary(
  row: {
    planKey: PlanKey;
    status: PlanBillingStatus;
    billingInterval: string | null;
    shopifySubscriptionId: string | null;
    shopifyUsageLineItemId: string | null;
    usageCappedAmount: Prisma.Decimal | null;
    usageCurrency: string | null;
    membershipFeeBps: number;
    currentPeriodEndsAt: Date | null;
    lastSyncedAt: Date;
  } | null,
  now: Date,
): MerchantPlanSummary {
  if (!row) {
    const free = planDefinition("free");
    return {
      planKey: "free",
      planName: free.name,
      status: "active",
      billingInterval: null,
      membershipFeeBps: free.membershipFeeBps,
      membershipFeePercentLabel: free.membershipFeePercentLabel,
      shopifySubscriptionId: null,
      shopifyUsageLineItemId: null,
      usageCappedAmount: null,
      usageCurrency: null,
      currentPeriodEndsAt: null,
      lastSyncedAt: now.toISOString(),
    };
  }
  const effectiveKey: PlanKey = row.status === "cancelled" ? "free" : row.planKey;
  const def = planDefinition(effectiveKey);
  const interval: BillingInterval | null = row.billingInterval === "annual" ? "annual" : row.billingInterval === "monthly" ? "monthly" : null;
  return {
    planKey: effectiveKey,
    planName: def.name,
    status: row.status,
    billingInterval: effectiveKey === "free" ? null : interval,
    membershipFeeBps: row.status === "cancelled" ? planDefinition("free").membershipFeeBps : row.membershipFeeBps,
    membershipFeePercentLabel: formatFeeBps(row.status === "cancelled" ? planDefinition("free").membershipFeeBps : row.membershipFeeBps),
    shopifySubscriptionId: row.shopifySubscriptionId,
    shopifyUsageLineItemId: row.shopifyUsageLineItemId,
    usageCappedAmount: row.usageCappedAmount ? fromDb(row.usageCappedAmount).toFixed(2) : null,
    usageCurrency: row.usageCurrency,
    currentPeriodEndsAt: row.currentPeriodEndsAt ? row.currentPeriodEndsAt.toISOString() : null,
    lastSyncedAt: row.lastSyncedAt.toISOString(),
  };
}

/**
 * Authoritative server-side plan snapshot for a merchant.
 * Defaults cleanly to active Free ($0, 6% Paid VIP Pass fee) when no row exists yet.
 */
export async function getMerchantPlanSummary(merchantId: string, db: Db = prisma, now: Date = new Date()): Promise<MerchantPlanSummary> {
  const row = await db.merchantPlan.findUnique({ where: { merchantId } });
  return toSummary(row, now);
}

/**
 * Server-side entitlement check for admin actions, loaders, and background features.
 * Fail-open on frozen/pending states during active grace windows; only active/frozen paid plans unlock gated features.
 */
export async function requirePlanFeature(
  merchantId: string,
  feature: PlanFeature,
  db: Db = prisma,
): Promise<{ allowed: boolean; currentPlan: PlanKey; requiredPlan: PlanKey }> {
  const summary = await getMerchantPlanSummary(merchantId, db);
  const requiredPlan = requiredPlanForFeature(feature);
  return {
    allowed: planIncludesFeature(summary.planKey, feature),
    currentPlan: summary.planKey,
    requiredPlan,
  };
}

/**
 * Idempotently sync a merchant's Shopify Billing subscription state into `merchant_plan`.
 * Never deletes tiers, never claws back store credit, and never revokes buyer VIP passes on downgrade.
 */
export async function syncMerchantSubscription(
  merchantId: string,
  snapshot: SubscriptionSnapshot,
  db: Db = prisma,
  now: Date = new Date(),
): Promise<MerchantPlanSummary> {
  const effectiveKey: PlanKey = snapshot.status === "cancelled" ? "free" : snapshot.planKey;
  const feeBps = planDefinition(effectiveKey).membershipFeeBps;
  const capped =
    snapshot.usageCappedAmount === null
      ? null
      : new Money(snapshot.usageCappedAmount).toFixed(4);

  const row = await db.merchantPlan.upsert({
    where: { merchantId },
    create: {
      merchantId,
      planKey: effectiveKey,
      status: snapshot.status,
      billingInterval: effectiveKey === "free" ? null : snapshot.billingInterval,
      shopifySubscriptionId: snapshot.shopifySubscriptionId,
      shopifyUsageLineItemId: snapshot.shopifyUsageLineItemId,
      usageCappedAmount: capped,
      usageCurrency: snapshot.usageCurrency,
      membershipFeeBps: feeBps,
      currentPeriodEndsAt: snapshot.currentPeriodEndsAt,
      lastSyncedAt: now,
    },
    update: {
      planKey: effectiveKey,
      status: snapshot.status,
      billingInterval: effectiveKey === "free" ? null : snapshot.billingInterval,
      shopifySubscriptionId: snapshot.shopifySubscriptionId,
      shopifyUsageLineItemId: snapshot.shopifyUsageLineItemId,
      usageCappedAmount: capped,
      usageCurrency: snapshot.usageCurrency,
      membershipFeeBps: feeBps,
      currentPeriodEndsAt: snapshot.currentPeriodEndsAt,
      lastSyncedAt: now,
    },
  });
  return toSummary(row, now);
}

/**
 * Loader contract for `/app/billing` (`app.billing.tsx`).
 */
export async function getBillingPageData(merchantId: string, now: Date = new Date(), db: Db = prisma): Promise<BillingPageData> {
  const since30d = new Date(now.getTime() - 30 * DAY_MS);
  const [merchant, plan, charges] = await Promise.all([
    db.merchant.findUniqueOrThrow({ where: { id: merchantId }, select: { currency: true } }),
    getMerchantPlanSummary(merchantId, db, now),
    db.billingUsageCharge.findMany({
      where: {
        merchantId,
        state: { in: ["pending", "sending", "recorded"] },
        createdAt: { gte: since30d },
      },
      select: { grossAmount: true, feeAmount: true, currency: true },
    }),
  ]);

  const currency = plan.usageCurrency ?? merchant.currency;
  const grossTotal = charges.reduce((acc, c) => acc.plus(fromDb(c.grossAmount)), new Money(0));
  const feeTotal = charges.reduce((acc, c) => acc.plus(fromDb(c.feeAmount)), new Money(0));

  return {
    plan,
    catalog: PLAN_CATALOG,
    usageThisCycle: {
      passSalesCount: charges.length,
      grossAmount: roundMoney(grossTotal, currency).toFixed(2),
      feeAmount: roundMoney(feeTotal, currency).toFixed(2),
      cappedAmount: plan.usageCappedAmount,
      currency,
    },
    upgradeSavings: recommendedPlanUpgrade(plan.planKey, grossTotal, currency),
  };
}

/**
 * Queue an idempotent usage fee charge for a newly granted Paid VIP Pass.
 * Waits USAGE_CHARGE_GRACE_MS (24 h) so same-day refunds waive cleanly before billing Shopify.
 */
export async function enqueueUsageChargeForGrant(
  tx: Prisma.TransactionClient,
  i: {
    merchantId: string;
    vipPassGrantId: string;
    grossAmount: Decimal;
    currency: string;
    now: Date;
  },
): Promise<{ queued: boolean; idempotencyKey: string; feeAmount: Decimal }> {
  const plan = await getMerchantPlanSummary(i.merchantId, tx, i.now);
  const feeAmount = calculateUsageFee(i.grossAmount, plan.membershipFeeBps, i.currency);
  const idempotencyKey = usageChargeIdempotencyKey(i.vipPassGrantId);
  if (!feeAmount.gt(0)) {
    return { queued: false, idempotencyKey, feeAmount };
  }
  const eligibleAt = new Date(i.now.getTime() + USAGE_CHARGE_GRACE_MS);
  const { count } = await tx.billingUsageCharge.createMany({
    data: [
      {
        merchantId: i.merchantId,
        vipPassGrantId: i.vipPassGrantId,
        idempotencyKey,
        feeBps: plan.membershipFeeBps,
        grossAmount: i.grossAmount.toFixed(),
        feeAmount: feeAmount.toFixed(),
        currency: i.currency,
        state: "pending",
        eligibleAt,
      },
    ],
    skipDuplicates: true,
  });
  return { queued: count === 1, idempotencyKey, feeAmount };
}

/**
 * Waive any unsent usage charge for a refunded/revoked VIP Pass grant.
 */
export async function waivePendingUsageChargesForGrant(
  tx: Prisma.TransactionClient,
  merchantId: string,
  vipPassGrantId: string,
): Promise<number> {
  const { count } = await tx.billingUsageCharge.updateMany({
    where: { merchantId, vipPassGrantId, state: "pending" },
    data: { state: "waived" },
  });
  return count;
}

export interface UsageChargeRunResult {
  recorded: number;
  waived: number;
  needsLook: number;
  busy: number;
  problems: number;
  firstProblem?: unknown;
}

/**
 * Hourly cron step: send eligible (`eligibleAt <= now`) pending VIP Pass usage charges
 * to Shopify Billing via `appUsageRecordCreate` with deterministic `idempotencyKey`.
 */
export async function processDueUsageCharges(
  railForMerchant: BillingRailFor,
  o: { now?: Date; deadline?: number; db?: PrismaClient } = {},
): Promise<UsageChargeRunResult> {
  const now = o.now ?? new Date();
  const deadline = o.deadline ?? Date.now() + 30_000;
  const db = o.db ?? prisma;
  const result: UsageChargeRunResult = { recorded: 0, waived: 0, needsLook: 0, busy: 0, problems: 0 };
  const problem = (error: unknown) => {
    if (result.problems === 0) result.firstProblem = error;
    result.problems++;
  };

  const due = await db.billingUsageCharge.findMany({
    where: { state: "pending", eligibleAt: { lte: now } },
    orderBy: [{ eligibleAt: "asc" }, { id: "asc" }],
    take: MAX_USAGE_CHARGES_PER_RUN,
    select: {
      id: true,
      merchantId: true,
      vipPassGrantId: true,
      idempotencyKey: true,
      feeBps: true,
      feeAmount: true,
      currency: true,
    },
  });

  for (const charge of due) {
    if (Date.now() >= deadline) break;

    // Re-check grant status before billing: never bill a grant revoked/refunded during the grace window.
    const grant = await db.vipPassGrant.findUnique({
      where: { merchantId_id: { merchantId: charge.merchantId, id: charge.vipPassGrantId } },
      select: { status: true },
    });
    if (!grant || grant.status === "revoked") {
      await db.billingUsageCharge.updateMany({ where: { id: charge.id, state: "pending" }, data: { state: "waived" } });
      result.waived++;
      continue;
    }

    const plan = await db.merchantPlan.findUnique({
      where: { merchantId: charge.merchantId },
      select: { shopifyUsageLineItemId: true },
    });
    if (!plan?.shopifyUsageLineItemId) {
      await db.billingUsageCharge.updateMany({
        where: { id: charge.id, state: "pending" },
        data: { state: "needs_look", lastError: "Merchant has no approved Shopify usage billing line item" },
      });
      result.needsLook++;
      problem(new Error(`Usage charge ${charge.id} needs_look: missing shopifyUsageLineItemId`));
      continue;
    }

    const target = await railForMerchant(charge.merchantId);
    if (target === "busy") {
      result.busy++;
      continue;
    }
    if (!target) {
      problem(new Error(`Could not reach Shopify billing rail for merchant ${charge.merchantId}`));
      continue;
    }

    // Conditional claim pending -> sending so two overlapping workers never double-send.
    const claimed = await db.billingUsageCharge.updateMany({
      where: { id: charge.id, state: "pending" },
      data: { state: "sending" },
    });
    if (claimed.count !== 1) continue;

    try {
      const answer = await target.rail.recordUsageCharge({
        usageLineItemId: plan.shopifyUsageLineItemId,
        amount: fromDb(charge.feeAmount),
        currency: charge.currency,
        description: `RewardsPro Paid VIP Pass fee (${formatFeeBps(charge.feeBps)})`,
        idempotencyKey: charge.idempotencyKey,
      });
      if (answer.outcome === "recorded") {
        await db.billingUsageCharge.update({
          where: { id: charge.id },
          data: { state: "recorded", shopifyUsageRecordId: answer.usageRecordId, recordedAt: now, lastError: null },
        });
        result.recorded++;
      } else if (answer.outcome === "refused" && !answer.permanent) {
        await db.billingUsageCharge.update({
          where: { id: charge.id },
          data: { state: "pending", lastError: answer.message.slice(0, 500) },
        });
        problem(new Error(answer.message));
      } else {
        await db.billingUsageCharge.update({
          where: { id: charge.id },
          data: { state: "needs_look", lastError: answer.message.slice(0, 500) },
        });
        result.needsLook++;
        problem(new Error(answer.message));
      }
    } catch (error) {
      await db.billingUsageCharge.update({
        where: { id: charge.id },
        data: { state: "needs_look", lastError: (error instanceof Error ? error.message : String(error)).slice(0, 500) },
      });
      result.needsLook++;
      problem(error);
    }
  }

  return result;
}
