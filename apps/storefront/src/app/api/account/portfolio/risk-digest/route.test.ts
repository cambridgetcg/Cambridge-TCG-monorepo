import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  readEntitlement: vi.fn(),
  computeSummary: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/data-api/entitlements", () => ({
  readAccountEntitlement: mocks.readEntitlement,
}));
vi.mock("@/lib/portfolio/risk-digest", () => ({
  computeUserPortfolioRiskSummary: mocks.computeSummary,
}));

import { entitlementFor } from "@/lib/data-api/plans";
import { GET } from "./route";

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("DATA_API_READS", "on");
  mocks.auth.mockResolvedValue({ user: { id: "user-1" } });
  mocks.readEntitlement.mockResolvedValue({
    status: "ok",
    entitlement: entitlementFor("collector"),
    entitlingSubscriptions: 1,
  });
  mocks.computeSummary.mockResolvedValue({
    generatedAt: "2026-12-11T04:00:00.000Z",
    trackedSkus: 2,
    pricedSkus: 2,
    movers: [],
    riskFlags: [],
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("GET /api/account/portfolio/risk-digest", () => {
  it("returns 404 when DATA_API_READS is not enabled", async () => {
    vi.stubEnv("DATA_API_READS", "");
    const res = await GET();
    expect(res.status).toBe(404);
    await expect(res.json()).resolves.toMatchObject({ code: "NOT_PUBLISHED" });
  });

  it("returns 401 when unauthenticated", async () => {
    mocks.auth.mockResolvedValueOnce(null);
    const res = await GET();
    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("returns 403 INSUFFICIENT_TIER for Free accounts", async () => {
    mocks.readEntitlement.mockResolvedValueOnce({
      status: "ok",
      entitlement: entitlementFor("free"),
      entitlingSubscriptions: 0,
    });
    const res = await GET();
    expect(res.status).toBe(403);
    await expect(res.json()).resolves.toMatchObject({
      code: "INSUFFICIENT_TIER",
      error: "Weekly and on-demand portfolio risk digests require Collector, Pro, or Business.",
      feature: "portfolio-risk-digest",
      upgradeUrl: "/membership",
    });
    expect(mocks.computeSummary).not.toHaveBeenCalled();
  });

  it("returns 200 with computed summary for Collector, Pro, and Business accounts", async () => {
    for (const planId of ["collector", "pro", "business"] as const) {
      mocks.readEntitlement.mockResolvedValueOnce({
        status: "ok",
        entitlement: entitlementFor(planId),
        entitlingSubscriptions: 1,
      });
      const res = await GET();
      expect(res.status, planId).toBe(200);
      expect(res.headers.get("cache-control")).toContain("no-store");
      await expect(res.json()).resolves.toMatchObject({
        data: { trackedSkus: 2, pricedSkus: 2 },
      });
    }
  });
});
