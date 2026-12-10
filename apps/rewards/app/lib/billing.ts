import type { Decimal } from "decimal.js";
import { Money, roundMoney } from "./money";

/**
 * RewardsPro plan catalog, feature gates, and usage-fee math (Sprint 1).
 *
 * Pure module — safe to import from both server loaders/actions and Polaris
 * client routes (`app/routes/app.billing.tsx`, `app/routes/app.memberships.tsx`).
 *
 * Locked pricing (2026-12-09):
 * - Free:   $0/mo, unlimited orders, 6% (600 bps) Paid VIP Pass usage fee
 * - Growth: $29/mo ($290/yr, 10x annual), 3% (300 bps) Paid VIP Pass usage fee
 * - Pro:    $79/mo ($790/yr, 10x annual), 1.5% (150 bps) Paid VIP Pass usage fee
 */

export type PlanKey = "free" | "growth" | "pro";
export type BillingInterval = "monthly" | "annual";
export type PlanBillingStatus = "active" | "pending" | "frozen" | "cancelled";

export type PlanFeature =
  | "core_cashback"
  | "unlimited_tiers"
  | "multi_currency"
  | "paid_vip_pass"
  | "weekly_missions"
  | "bonus_campaigns"
  | "customer_tag_sync"
  | "retention_roi"
  | "prize_draws_amoe"
  | "white_label_widget"
  | "custom_api_webhooks";

export interface PlanDefinition {
  key: PlanKey;
  name: string;
  monthlyPriceUsd: number;
  annualPriceUsd: number;
  membershipFeeBps: number;
  membershipFeePercentLabel: string;
  tagline: string;
  features: readonly PlanFeature[];
}

export interface MerchantPlanSummary {
  planKey: PlanKey;
  planName: string;
  status: PlanBillingStatus;
  billingInterval: BillingInterval | null;
  membershipFeeBps: number;
  membershipFeePercentLabel: string;
  shopifySubscriptionId: string | null;
  shopifyUsageLineItemId: string | null;
  usageCappedAmount: string | null;
  usageCurrency: string | null;
  currentPeriodEndsAt: string | null;
  lastSyncedAt: string;
}

export interface UsageCycleSummary {
  passSalesCount: number;
  grossAmount: string;
  feeAmount: string;
  cappedAmount: string | null;
  currency: string;
}

export interface UpgradeSavingsRecommendation {
  recommendedPlan: "growth" | "pro";
  recommendedPlanName: string;
  monthlyPlanPriceUsd: number;
  currentFeeBps: number;
  recommendedFeeBps: number;
  estimatedMonthlyFeeSavings: string;
  estimatedNetMonthlySavings: string;
  breakEvenMonthlySalesUsd: number;
}

export interface BillingPageData {
  plan: MerchantPlanSummary;
  catalog: readonly PlanDefinition[];
  usageThisCycle: UsageCycleSummary;
  upgradeSavings: UpgradeSavingsRecommendation | null;
}

export const DEFAULT_USAGE_CAP_USD = 500;
/** 24-hour grace window before billing Shopify for a VIP Pass sale so same-day refunds waive cleanly. */
export const USAGE_CHARGE_GRACE_MS = 24 * 60 * 60 * 1000;

export const PLAN_CATALOG: readonly PlanDefinition[] = [
  {
    key: "free",
    name: "Free",
    monthlyPriceUsd: 0,
    annualPriceUsd: 0,
    membershipFeeBps: 600,
    membershipFeePercentLabel: "6%",
    tagline: "Unlimited orders, automatic Shopify Store Credit cashback, unlimited VIP tiers, and Markets multi-currency.",
    features: ["core_cashback", "unlimited_tiers", "multi_currency", "paid_vip_pass"],
  },
  {
    key: "growth",
    name: "Growth",
    monthlyPriceUsd: 29,
    annualPriceUsd: 290,
    membershipFeeBps: 300,
    membershipFeePercentLabel: "3%",
    tagline: "Cut Paid VIP Pass fees in half and unlock Weekly Missions, Bonus Campaigns, Tag/Metafield Sync, and Retention ROI.",
    features: [
      "core_cashback",
      "unlimited_tiers",
      "multi_currency",
      "paid_vip_pass",
      "weekly_missions",
      "bonus_campaigns",
      "customer_tag_sync",
      "retention_roi",
    ],
  },
  {
    key: "pro",
    name: "Pro",
    monthlyPriceUsd: 79,
    annualPriceUsd: 790,
    membershipFeeBps: 150,
    membershipFeePercentLabel: "1.5%",
    tagline: "Lowest 1.5% Paid VIP Pass fee plus Member Drops, AMOE Prize Draws, White-label widget, and Custom API/Webhooks.",
    features: [
      "core_cashback",
      "unlimited_tiers",
      "multi_currency",
      "paid_vip_pass",
      "weekly_missions",
      "bonus_campaigns",
      "customer_tag_sync",
      "retention_roi",
      "prize_draws_amoe",
      "white_label_widget",
      "custom_api_webhooks",
    ],
  },
] as const;

const BY_KEY: Record<PlanKey, PlanDefinition> = {
  free: PLAN_CATALOG[0],
  growth: PLAN_CATALOG[1],
  pro: PLAN_CATALOG[2],
};

export function planDefinition(key: PlanKey): PlanDefinition {
  return BY_KEY[key];
}

export function planIncludesFeature(planKey: PlanKey, feature: PlanFeature): boolean {
  return BY_KEY[planKey].features.includes(feature);
}

export function requiredPlanForFeature(feature: PlanFeature): PlanKey {
  for (const plan of PLAN_CATALOG) {
    if (plan.features.includes(feature)) return plan.key;
  }
  return "pro";
}

export function formatFeeBps(bps: number): string {
  const pct = bps / 100;
  return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
}

/**
 * Exact usage fee for a Paid VIP Pass sale in minor units (ROUND_HALF_UP),
 * never negative. `feeBps` is in basis points (600 = 6%, 300 = 3%, 150 = 1.5%).
 */
export function calculateUsageFee(grossAmount: Decimal | string | number, feeBps: number, currency: string): Decimal {
  const gross = new Money(grossAmount);
  if (!gross.gt(0) || feeBps <= 0) return new Money(0);
  return roundMoney(gross.times(feeBps).div(10_000), currency);
}

/** Deterministic idempotency key passed to Shopify appUsageRecordCreate. */
export function usageChargeIdempotencyKey(vipPassGrantId: string): string {
  return `vip-pass-fee:${vipPassGrantId}`;
}

/**
 * Shopify Billing subscription name. Avoids legacy "RewardsPro Max" and avoids
 * "Tier" (which collides with VIP tiers).
 */
export function shopifySubscriptionName(planKey: PlanKey, interval: BillingInterval | null): string {
  if (planKey === "free") return "RewardsPro VIP Pass Usage";
  const label = BY_KEY[planKey].name;
  return `RewardsPro ${label} (${interval === "annual" ? "Annual" : "Monthly"})`;
}

/**
 * Map a Shopify Billing subscription name back to a PlanKey + BillingInterval.
 * Returns null if the subscription name does not belong to RewardsPro's Sprint 1 catalog.
 */
export function parseSubscriptionName(name: string): { planKey: PlanKey; interval: BillingInterval | null } | null {
  const normalized = name.trim().toLowerCase();
  if (normalized.startsWith("rewardspro pro")) {
    return { planKey: "pro", interval: normalized.includes("annual") ? "annual" : "monthly" };
  }
  if (normalized.startsWith("rewardspro growth")) {
    return { planKey: "growth", interval: normalized.includes("annual") ? "annual" : "monthly" };
  }
  if (normalized.startsWith("rewardspro vip pass usage")) {
    return { planKey: "free", interval: null };
  }
  return null;
}

/**
 * Computes whether upgrading to Growth ($29/mo, 3%) or Pro ($79/mo, 1.5%)
 * saves money based on trailing 30-day gross VIP Pass sales.
 * Break-even thresholds: Free -> Growth at $967/mo; Growth -> Pro at $3,333/mo.
 */
export function recommendedPlanUpgrade(
  currentPlanKey: PlanKey,
  monthlyGrossPassSales: Decimal | string | number,
  currency: string = "USD",
): UpgradeSavingsRecommendation | null {
  const gross = new Money(monthlyGrossPassSales);
  if (!gross.gt(0) || currentPlanKey === "pro") return null;

  const current = BY_KEY[currentPlanKey];
  const candidates: Array<"growth" | "pro"> = currentPlanKey === "free" ? ["pro", "growth"] : ["pro"];

  let best: { candidate: PlanDefinition; feeSavings: Decimal; netSavings: Decimal; breakEvenUsd: number } | null = null;
  for (const key of candidates) {
    const candidate = BY_KEY[key];
    const bpsDelta = current.membershipFeeBps - candidate.membershipFeeBps;
    if (bpsDelta <= 0) continue;
    const priceDelta = new Money(candidate.monthlyPriceUsd - current.monthlyPriceUsd);
    const feeSavings = roundMoney(gross.times(bpsDelta).div(10_000), currency);
    const netSavings = feeSavings.minus(priceDelta);
    if (netSavings.gt(0) && (!best || netSavings.gt(best.netSavings))) {
      const breakEvenUsd = Math.ceil(priceDelta.times(10_000).div(bpsDelta).toNumber());
      best = { candidate, feeSavings, netSavings, breakEvenUsd };
    }
  }

  if (!best) return null;
  return {
    recommendedPlan: best.candidate.key as "growth" | "pro",
    recommendedPlanName: best.candidate.name,
    monthlyPlanPriceUsd: best.candidate.monthlyPriceUsd,
    currentFeeBps: current.membershipFeeBps,
    recommendedFeeBps: best.candidate.membershipFeeBps,
    estimatedMonthlyFeeSavings: roundMoney(best.feeSavings, currency).toFixed(2),
    estimatedNetMonthlySavings: roundMoney(best.netSavings, currency).toFixed(2),
    breakEvenMonthlySalesUsd: best.breakEvenUsd,
  };
}
