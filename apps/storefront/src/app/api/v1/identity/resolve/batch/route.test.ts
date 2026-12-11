import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  bearer: vi.fn(),
  resolveCrosswalkSkus: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ query: vi.fn(), transaction: vi.fn() }));
vi.mock("@/lib/data-api/bearer", () => ({ resolveDataApiBearer: mocks.bearer }));
vi.mock("@/lib/datafeed/crosswalks", () => ({ resolveCrosswalkSkus: mocks.resolveCrosswalkSkus }));

import { entitlementFor, type DataApiPlanId } from "@/lib/data-api/plans";
import { GET, POST } from "./route";

function accepted(planId: DataApiPlanId = "free") {
  const entitlement = entitlementFor(planId);
  return {
    ok: true as const,
    actor: { userId: "user-1" },
    entitlement,
    minute: { limit: entitlement.requestsPerMinutePerKey, remaining: entitlement.requestsPerMinutePerKey - 1, resetSeconds: 45 },
    month: { start: "2026-12-01", limit: entitlement.requestsPerMonthPerAccount, remaining: entitlement.requestsPerMonthPerAccount - 1, used: 1, resetSeconds: 86_400 },
  };
}

function req(body: unknown, authHeader = "Bearer ctcg_member_x") {
  return new Request("https://cambridgetcg.com/api/v1/identity/resolve/batch", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: authHeader },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("DATA_API_READS", "on");
  mocks.bearer.mockResolvedValue(accepted("pro"));
  mocks.resolveCrosswalkSkus.mockResolvedValue([]);
});
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/v1/identity/resolve/batch", () => {
  it("stays unpublished (404) when DATA_API_READS is off", async () => {
    vi.stubEnv("DATA_API_READS", "");
    const res = await POST(req({ items: [{ sku: "op-op01-001-en" }] }));
    expect(res.status).toBe(404);
    expect(mocks.bearer).not.toHaveBeenCalled();
  });

  it("resolves mixed SKU syntax and provider crosswalk items in input order", async () => {
    mocks.resolveCrosswalkSkus.mockResolvedValueOnce([
      { sku: "op-op03-001-en", setCode: "op03", mappingStatus: "exact", crosswalkId: "42", crosswalkVersion: "tcgplayer-number/2" },
      { sku: null, setCode: null, mappingStatus: "unmapped", crosswalkId: null, crosswalkVersion: null },
    ]);

    const res = await POST(req({
      items: [
        { sku: "OP-OP01-001-EN" },
        { source: "tcgplayer", sourceProductId: "tcgplayer:500001", game: "one-piece", finish: "normal", language: "en" },
        { sku: "not-a-valid-sku!!!" },
        { source: "cardrush", sourceProductId: "cr:99999", game: "one-piece" },
      ],
    }));

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.counts).toEqual({ total: 4, exact: 1, ambiguous: 0, unmapped: 1, syntaxOnly: 1, invalid: 1 });
    expect(body.data.maxBatchResolveSize).toBe(500);
    expect(body.data.items[0]).toMatchObject({ lookup: "sku", mappingStatus: "syntax-only", canonicalSku: "op-op01-001-en" });
    expect(body.data.items[1]).toMatchObject({ lookup: "provider", mappingStatus: "exact", canonicalSku: "op-op03-001-en", crosswalkVersion: "tcgplayer-number/2" });
    expect(body.data.items[2]).toMatchObject({ lookup: "sku", mappingStatus: "invalid", canonicalSku: null });
    expect(body.data.items[3]).toMatchObject({ lookup: "provider", mappingStatus: "unmapped", canonicalSku: null });
    expect(body._meta.plan).toBe("pro");
  });

  it("enforces the plan batch size limit with 403 INSUFFICIENT_TIER", async () => {
    mocks.bearer.mockResolvedValueOnce(accepted("free"));
    const items = Array.from({ length: 16 }, (_, i) => ({ sku: `op-op01-${String(i + 1).padStart(3, "0")}-en` }));
    const res = await POST(req({ items }));
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body).toMatchObject({ code: "INSUFFICIENT_TIER", maxBatchResolveSize: 15, requested: 16, upgradeUrl: "/membership" });
    expect(mocks.resolveCrosswalkSkus).not.toHaveBeenCalled();
  });

  it("rejects empty or malformed payloads and non-POST methods", async () => {
    expect((await POST(req({ items: [] }))).status).toBe(400);
    expect((await POST(req({ items: [{ sku: "op-op01-001-en", source: "tcgplayer", sourceProductId: "1" }] }))).status).toBe(400);
    expect((await POST(req({ items: [{ source: "unknown", sourceProductId: "1", game: "one-piece" }] }))).status).toBe(400);
    expect(GET().status).toBe(405);
  });
});
