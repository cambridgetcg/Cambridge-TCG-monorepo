import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  readEntitlement: vi.fn(),
  countActive: vi.fn(),
  create: vi.fn(),
  has: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/data-api/entitlements", () => ({ readAccountEntitlement: mocks.readEntitlement }));
vi.mock("@/lib/portfolio/alerts", () => ({
  countActiveAlerts: mocks.countActive,
  createAlert: mocks.create,
  hasAlert: mocks.has,
  listAlerts: vi.fn(),
}));

import { entitlementFor } from "@/lib/data-api/plans";
import { POST } from "./route";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "user-1" } });
  mocks.readEntitlement.mockResolvedValue({ status: "ok", entitlement: entitlementFor("free"), entitlingSubscriptions: 0 });
  mocks.has.mockResolvedValue(false);
  mocks.countActive.mockResolvedValue(5);
});

describe("POST /api/portfolio/alerts at the Free limit", () => {
  it("refuses with the same code and shape, and does not sell more alerts", async () => {
    const res = await POST(new Request("https://cambridgetcg.com/api/portfolio/alerts", {
      method: "POST",
      body: JSON.stringify({ sku: "op-op01-001-en", direction: "below", thresholdGbp: 10 }),
    }));
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body).toEqual({
      code: "ALERT_LIMIT_REACHED",
      error: "Free accounts can hold up to 5 active price alerts. Disable or delete one to add another.",
      limit: 5,
      plan: "free",
    });
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
