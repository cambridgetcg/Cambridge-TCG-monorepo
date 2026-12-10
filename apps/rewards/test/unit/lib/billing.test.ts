import { describe, expect, it, vi } from "vitest";

vi.mock("~/db.server", () => ({ default: {}, db: {}, databaseSchema: "rewards" }));

import {
  PLAN_CATALOG,
  calculateUsageFee,
  parseSubscriptionName,
  planDefinition,
  planIncludesFeature,
  recommendedPlanUpgrade,
  requiredPlanForFeature,
  shopifySubscriptionName,
  usageChargeIdempotencyKey,
} from "~/lib/billing";
import { Money } from "~/lib/money";
import { higherEffectiveTier, type TierRow } from "~/lib/tiers.server";

describe("Sprint 1 billing catalog & fee math", () => {
  it("locks Free ($0, 6%), Growth ($29/$290, 3%), and Pro ($79/$790, 1.5%)", () => {
    expect(PLAN_CATALOG.map((p) => [p.key, p.monthlyPriceUsd, p.annualPriceUsd, p.membershipFeeBps])).toEqual([
      ["free", 0, 0, 600],
      ["growth", 29, 290, 300],
      ["pro", 79, 790, 150],
    ]);
    // Shopify Markets multi-currency stays in Free (no paywall regression)
    expect(planIncludesFeature("free", "multi_currency")).toBe(true);
    expect(planIncludesFeature("free", "paid_vip_pass")).toBe(true);
    expect(planIncludesFeature("free", "weekly_missions")).toBe(false);
    expect(requiredPlanForFeature("weekly_missions")).toBe("growth");
    expect(requiredPlanForFeature("prize_draws_amoe")).toBe("pro");
  });

  it("calculates exact rounded usage fees in currency minor units", () => {
    expect(calculateUsageFee("100.00", 600, "USD").toFixed(2)).toBe("6.00");
    expect(calculateUsageFee("49.99", 600, "GBP").toFixed(2)).toBe("3.00"); // 2.9994 -> 3.00
    expect(calculateUsageFee("49.99", 300, "GBP").toFixed(2)).toBe("1.50"); // 1.4997 -> 1.50
    expect(calculateUsageFee("49.99", 150, "GBP").toFixed(2)).toBe("0.75"); // 0.74985 -> 0.75
    expect(calculateUsageFee("5000", 600, "JPY").toFixed(0)).toBe("300");
    expect(calculateUsageFee("0", 600, "USD").toFixed(2)).toBe("0.00");
    expect(usageChargeIdempotencyKey("grant-123")).toBe("vip-pass-fee:grant-123");
  });

  it("round-trips Shopify subscription names without using legacy RewardsPro Max or Tier", () => {
    for (const key of ["free", "growth", "pro"] as const) {
      const intervals = key === "free" ? ([null] as const) : (["monthly", "annual"] as const);
      for (const interval of intervals) {
        const name = shopifySubscriptionName(key, interval);
        expect(name).not.toMatch(/Max|Tier/i);
        expect(parseSubscriptionName(name)).toEqual({ planKey: key, interval });
      }
    }
    expect(parseSubscriptionName("Some Other App")).toBeNull();
  });

  it("computes exact break-even upgrade recommendations ($967/mo Free->Growth, $3,333/mo Growth->Pro)", () => {
    expect(recommendedPlanUpgrade("free", "500.00")).toBeNull();
    expect(recommendedPlanUpgrade("free", "966.00")).toBeNull();

    const freeToGrowth = recommendedPlanUpgrade("free", "1200.00");
    expect(freeToGrowth).toMatchObject({
      recommendedPlan: "growth",
      monthlyPlanPriceUsd: 29,
      breakEvenMonthlySalesUsd: 967,
      estimatedMonthlyFeeSavings: "36.00",
      estimatedNetMonthlySavings: "7.00",
    });

    // At $4,000/mo, Free -> Pro saves $180 - $79 = $101/mo vs Free -> Growth $120 - $29 = $91/mo
    expect(recommendedPlanUpgrade("free", "4000.00")).toMatchObject({
      recommendedPlan: "pro",
      estimatedNetMonthlySavings: "101.00",
    });

    expect(recommendedPlanUpgrade("growth", "3000.00")).toBeNull();
    expect(recommendedPlanUpgrade("growth", "4000.00")).toMatchObject({
      recommendedPlan: "pro",
      breakEvenMonthlySalesUsd: 3334,
      estimatedMonthlyFeeSavings: "60.00",
      estimatedNetMonthlySavings: "10.00",
    });

    expect(recommendedPlanUpgrade("pro", "50000.00")).toBeNull();
    expect(planDefinition("growth").membershipFeePercentLabel).toBe("3%");
  });
});

describe("higherEffectiveTier (never demote a higher spender)", () => {
  const mk = (id: string, minSpend: string, cashbackPercent: string, position: number): TierRow => ({
    id,
    name: id,
    minSpend: new Money(minSpend),
    cashbackPercent: new Money(cashbackPercent),
    position,
  });
  const base = mk("base", "0", "2", 0);
  const silver = mk("silver", "200", "5", 1);
  const gold = mk("gold", "500", "10", 2);

  it("upgrades a lower spender holding a higher VIP Pass", () => {
    expect(higherEffectiveTier(base, gold)).toBe(gold);
    expect(higherEffectiveTier(silver, gold)).toBe(gold);
  });

  it("never demotes a higher spender holding a lower-rate VIP Pass", () => {
    expect(higherEffectiveTier(gold, silver)).toBe(gold);
    expect(higherEffectiveTier(gold, null)).toBe(gold);
  });
});
