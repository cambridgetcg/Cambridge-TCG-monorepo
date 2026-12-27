import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ query: vi.fn(), transaction: vi.fn() }));
import { MEMBER_KEY_LIMIT, MEMBER_REQUESTS_PER_MINUTE } from "../datafeed/member-keys";
import { DATA_API_PLANS, DATA_API_PLANS_VERSION, DATA_API_PLAN_IDS, HELD_NOT_SOLD, entitlementFor, type DataApiPlanId } from "./plans";

const plans = DATA_API_PLAN_IDS.map(id => DATA_API_PLANS[id]);

describe("membership & data-API plan catalogue", () => {
  it("carries the consolidated 4-tier table as integer pence, ex VAT, monthly and annual, versioned", () => {
    expect(DATA_API_PLANS_VERSION).toBe("data-api-plans/2026-12-27.1");
    expect(DATA_API_PLAN_IDS).toEqual(["free", "collector", "pro", "business"]);
    expect(plans.map(plan => [
      plan.id, plan.price.amountPence, plan.annualPrice.amountPence,
      plan.requestsPerMinutePerKey, plan.requestsPerMonthPerAccount,
      plan.historyDays, plan.maxActiveKeys, plan.maxBatchResolveSize, plan.maxActiveAlerts,
    ])).toEqual([
      ["free", 0, 0, 30, 25_000, 30, 2, 15, 5],
      ["collector", 700, 7_000, 60, 150_000, null, 5, 100, null],
      ["pro", 1900, 19_000, 120, 1_000_000, null, 10, 500, null],
      ["business", 7900, 79_000, 600, 10_000_000, null, 25, 2_000, null],
    ]);
    for (const plan of plans) {
      expect(DATA_API_PLANS[plan.id].id).toBe(plan.id);
      expect(Number.isSafeInteger(plan.price.amountPence)).toBe(true);
      expect(Number.isSafeInteger(plan.annualPrice.amountPence)).toBe(true);
      expect(plan.price).toMatchObject({ currency: "GBP", interval: "month", vat: "excluded", proposed: false });
      expect(plan.annualPrice).toMatchObject({ currency: "GBP", interval: "year", vat: "excluded", proposed: false });
      expect(plan.annualPrice.amountPence).toBe(plan.price.amountPence * 10);
      expect(plan.permittedUse.trim()).not.toBe("");
      expect(plan.summary.trim()).not.toBe("");
    }
  });

  it("gives every plan the core derived data; paid tiers expand monotonically", () => {
    for (const plan of plans) {
      for (const coreFeature of DATA_API_PLANS.free.features) {
        expect(plan.features).toContain(coreFeature);
      }
      expect(plan.requestsPerMinutePerKey).toBeGreaterThanOrEqual(DATA_API_PLANS.free.requestsPerMinutePerKey);
      expect(plan.requestsPerMonthPerAccount).toBeGreaterThanOrEqual(DATA_API_PLANS.free.requestsPerMonthPerAccount);
      expect(plan.maxActiveKeys).toBeGreaterThanOrEqual(DATA_API_PLANS.free.maxActiveKeys);
      expect(plan.maxBatchResolveSize).toBeGreaterThanOrEqual(DATA_API_PLANS.free.maxBatchResolveSize);
      if (plan.historyDays !== null) expect(plan.historyDays).toBeGreaterThanOrEqual(DATA_API_PLANS.free.historyDays!);
    }
    expect(DATA_API_PLANS.free.features).not.toContain("daily-export");
    expect(DATA_API_PLANS.free.features).not.toContain("portfolio-risk-digest");
    expect(DATA_API_PLANS.collector.features).toContain("daily-export");
    expect(DATA_API_PLANS.collector.features).toContain("portfolio-risk-digest");
    expect(DATA_API_PLANS.pro.features).toContain("cross-market-radar");
    expect(DATA_API_PLANS.business.features).toContain("commercial-redisplay");
  });

  // docs/decisions/2026-12-27-plans-and-held-cardrush-prices.md
  it("keeps the radar and price alerts for members who hold them, and sells neither", () => {
    expect(HELD_NOT_SOLD).toEqual(["cross-market-radar", "portfolio-alerts"]);
    for (const id of ["pro", "business"] as const) expect(entitlementFor(id).features).toContain("cross-market-radar");
    for (const id of DATA_API_PLAN_IDS) {
      expect(entitlementFor(id).features).toContain("portfolio-alerts");
      expect(DATA_API_PLANS[id].summary).not.toMatch(/radar|spread|alert|mover/i);
    }
  });

  it("keeps the free floor at today's member key limits", () => {
    expect(DATA_API_PLANS.free.requestsPerMinutePerKey).toBe(MEMBER_REQUESTS_PER_MINUTE);
    expect(DATA_API_PLANS.free.maxActiveKeys).toBe(MEMBER_KEY_LIMIT);
  });

  it("fits every plan's per-minute limit in 0142's own saturating buckets, leaving the free route's alone", () => {
    const sql = readFileSync(new URL("../../../drizzle/0142_data_api_plans.sql", import.meta.url), "utf8");
    const bound = /CREATE TABLE data_api_rate_buckets \([^;]*request_count integer NOT NULL CHECK \(request_count BETWEEN 1 AND (\d+)\)/.exec(sql);
    expect(bound).not.toBeNull();
    expect(Number(bound![1])).toBeGreaterThanOrEqual(Math.max(...plans.map(plan => plan.requestsPerMinutePerKey)) + 1);
    expect(sql).not.toMatch(/ALTER TABLE member_data_rate_buckets/);
  });

  it("is frozen and server-agnostic", () => {
    expect(Object.isFrozen(DATA_API_PLANS)).toBe(true);
    for (const plan of plans) { expect(Object.isFrozen(plan)).toBe(true); expect(Object.isFrozen(plan.features)).toBe(true); }
    const source = readFileSync(new URL("./plans.ts", import.meta.url), "utf8");
    expect(source).not.toMatch(/^\s*import\b/m);
    expect(source).not.toMatch(/process\.env|server-only|stripe\(/i);
  });
});

describe("entitlementFor", () => {
  it("defaults an account without an active subscription to free", () => {
    expect(entitlementFor(null)).toEqual(entitlementFor("free"));
    expect(entitlementFor(null)).toEqual({
      planId: "free",
      catalogueVersion: DATA_API_PLANS_VERSION,
      requestsPerMinutePerKey: 30,
      requestsPerMonthPerAccount: 25_000,
      historyDays: 30,
      maxActiveKeys: 2,
      maxBatchResolveSize: 15,
      maxActiveAlerts: 5,
      features: DATA_API_PLANS.free.features,
    });
  });

  it.each(DATA_API_PLAN_IDS)("returns %s limits without prices or terms", id => {
    const entitlement = entitlementFor(id);
    const plan = DATA_API_PLANS[id];
    expect(entitlement).toMatchObject({
      planId: id,
      requestsPerMinutePerKey: plan.requestsPerMinutePerKey,
      requestsPerMonthPerAccount: plan.requestsPerMonthPerAccount,
      historyDays: plan.historyDays,
      maxActiveKeys: plan.maxActiveKeys,
      maxBatchResolveSize: plan.maxBatchResolveSize,
      maxActiveAlerts: plan.maxActiveAlerts,
    });
    expect(entitlement).not.toHaveProperty("price");
    expect(entitlement).not.toHaveProperty("permittedUse");
    expect(Object.isFrozen(entitlement)).toBe(true);
  });

  it.each(["enterprise", "", "FREE", "Pro", undefined])("refuses an unknown plan id %j rather than guessing", id => {
    expect(() => entitlementFor(id as unknown as DataApiPlanId)).toThrow(TypeError);
  });
});
