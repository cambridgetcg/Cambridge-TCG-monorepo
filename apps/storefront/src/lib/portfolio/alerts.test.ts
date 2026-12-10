import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  query: vi.fn(),
  readReferencePrices: vi.fn(),
  scheduleEmail: vi.fn(),
  readAccountEntitlement: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db", () => ({ query: mocks.query, transaction: vi.fn() }));
vi.mock("@/lib/data-api/reads", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/data-api/reads")>()),
  readReferencePrices: mocks.readReferencePrices,
}));
vi.mock("@/lib/email/queue", () => ({
  scheduleEmail: mocks.scheduleEmail,
  registerQueueHandler: vi.fn(),
}));
vi.mock("@/lib/data-api/entitlements", () => ({
  readAccountEntitlement: mocks.readAccountEntitlement,
}));

import { entitlementFor } from "@/lib/data-api/plans";
import { alertCrossed, runPriceAlertSweep } from "./alerts";
import { POST as createAlertRoute } from "@/app/api/portfolio/alerts/route";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "user-1" } });
  mocks.readAccountEntitlement.mockResolvedValue({ status: "ok", entitlement: entitlementFor("free"), entitlingSubscriptions: 0 });
  mocks.scheduleEmail.mockResolvedValue({ id: "eq-1", alreadyScheduled: false });
});

describe("portfolio price alerts", () => {
  it("evaluates above and below thresholds cleanly", () => {
    expect(alertCrossed("above", 12.5, 12.5)).toBe(true);
    expect(alertCrossed("above", 12.49, 12.5)).toBe(false);
    expect(alertCrossed("below", 8.0, 8.0)).toBe(true);
    expect(alertCrossed("below", 8.01, 8.0)).toBe(false);
  });

  it("queues idempotent derived-reference alert emails and stamps last_notified_at", async () => {
    const runQuery = vi.fn()
      .mockResolvedValueOnce({
        rows: [
          { id: "a1", user_id: "u1", sku: "op-op01-001-en", direction: "above", threshold_gbp: "10.00", card_name: "Zoro", card_number: "OP01-001" },
          { id: "a2", user_id: "u2", sku: "op-op01-001-en", direction: "below", threshold_gbp: "5.00", card_name: "Zoro", card_number: "OP01-001" },
        ],
      })
      .mockResolvedValue({ rows: [], rowCount: 1 });

    const readRefs = vi.fn().mockResolvedValue({
      status: "available",
      items: [{ sku: "op-op01-001-en", amount: "12.5", asOf: "2026-12-08", confidence: "medium" }],
    });

    const result = await runPriceAlertSweep({
      queryFn: runQuery as never,
      readReferencesFn: readRefs as never,
      scheduleEmailFn: mocks.scheduleEmail as never,
      now: () => new Date("2026-12-08T12:00:00Z"),
    });

    expect(result).toEqual({ considered: 2, fired: 1, skipped: 1 });
    expect(mocks.scheduleEmail).toHaveBeenCalledTimes(1);
    expect(mocks.scheduleEmail).toHaveBeenCalledWith({
      userId: "u1",
      event: "portfolio_price_alert",
      data: { alertId: "a1", sku: "op-op01-001-en", direction: "above", thresholdGbp: 10, asOf: "2026-12-08" },
      scheduledFor: new Date("2026-12-08T12:00:00Z"),
      idempotencyKey: "portfolio_price_alert:a1:2026-12-08",
    });
  });

  it("degrades safely when derived market storage is not provisioned", async () => {
    const runQuery = vi.fn().mockResolvedValueOnce({
      rows: [{ id: "a1", user_id: "u1", sku: "op-op01-001-en", direction: "above", threshold_gbp: "10.00", card_name: null, card_number: null }],
    });
    const readRefs = vi.fn().mockResolvedValue({ status: "not-provisioned", items: [] });
    const result = await runPriceAlertSweep({ queryFn: runQuery as never, readReferencesFn: readRefs as never });
    expect(result).toEqual({ considered: 1, fired: 0, skipped: 1 });
    expect(mocks.scheduleEmail).not.toHaveBeenCalled();
  });

  it("enforces the Free 5-alert limit while allowing unlimited alerts on Collector+", async () => {
    // Free user creating a 6th distinct alert is refused with 403 ALERT_LIMIT_REACHED
    mocks.query
      .mockResolvedValueOnce({ rows: [] }) // hasAlert -> false
      .mockResolvedValueOnce({ rows: [{ n: 5 }] }); // countActiveAlerts -> 5
    const freeRes = await createAlertRoute(new Request("https://cambridgetcg.com/api/portfolio/alerts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sku: "op-op01-099-en", direction: "above", thresholdGbp: 20 }),
    }));
    expect(freeRes.status).toBe(403);
    await expect(freeRes.json()).resolves.toMatchObject({ code: "ALERT_LIMIT_REACHED", limit: 5, upgradeUrl: "/membership" });

    // Collector user bypasses the cap and creates the alert cleanly
    mocks.readAccountEntitlement.mockResolvedValueOnce({ status: "ok", entitlement: entitlementFor("collector"), entitlingSubscriptions: 1 });
    mocks.query.mockResolvedValueOnce({ rows: [{ id: "new-alert", sku: "op-op01-099-en", direction: "above", threshold_gbp: "20.00" }] });
    const colRes = await createAlertRoute(new Request("https://cambridgetcg.com/api/portfolio/alerts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sku: "op-op01-099-en", direction: "above", thresholdGbp: 20 }),
    }));
    expect(colRes.status).toBe(200);
  });
});
