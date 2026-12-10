import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ query: vi.fn(), transaction: vi.fn() }));

const mocks = vi.hoisted(() => ({
  actor: vi.fn(),
  entitlement: vi.fn(),
  readDerivedExport: vi.fn(),
}));

vi.mock("@/lib/prices/member-access", () => ({ getMemberSessionActor: mocks.actor }));
vi.mock("@/lib/data-api/entitlements", async () => ({
  ...(await vi.importActual<typeof import("@/lib/data-api/entitlements")>("@/lib/data-api/entitlements")),
  readAccountEntitlement: mocks.entitlement,
}));
vi.mock("@/lib/data-api/reads", async () => ({
  ...(await vi.importActual<typeof import("@/lib/data-api/reads")>("@/lib/data-api/reads")),
  readDerivedExport: mocks.readDerivedExport,
}));

import { DERIVED_MARKET_METHOD_VERSION as METHOD } from "@cambridge-tcg/data-spec";
import { entitlementFor } from "@/lib/data-api/plans";
import * as route from "./route";

const req = (query = "") => new Request(`https://cambridgetcg.com/api/account/market/export${query}`);

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("DATA_API_READS", "on");
  mocks.actor.mockResolvedValue({ userId: "member-1" });
  mocks.entitlement.mockResolvedValue({
    status: "ok",
    entitlement: entitlementFor("free"),
    entitlingSubscriptions: 0,
  });
  mocks.readDerivedExport.mockResolvedValue({
    status: "available",
    items: [
      {
        type: "index",
        runId: "7",
        methodVersion: METHOD,
        asOf: "2026-12-08",
        game: "one-piece",
        setCode: "op01",
        indexKey: "one-piece:op01:cardmarket",
        market: "cardmarket",
        level: "105.2",
        constituents: 44,
        previousAsOf: "2026-12-07",
        sources: ["cardmarket"],
      },
    ],
    nextCursor: null,
    ceiling: "7",
    asOf: "2026-12-08T08:00:00.000Z",
    count: 1,
    complete: true,
    history: { days: 365, start: "2025-12-08", clipped: false },
    run: null,
    total: 1,
  });
});

afterEach(() => vi.unstubAllEnvs());

describe("/api/account/market/export", () => {
  it("answers 404 NOT_PUBLISHED when DATA_API_READS is off", async () => {
    vi.stubEnv("DATA_API_READS", "off");
    const res = await route.GET(req("?date=2026-12-08&format=csv"));
    expect(res.status).toBe(404);
    expect(mocks.actor).not.toHaveBeenCalled();
  });

  it("requires a real member session", async () => {
    mocks.actor.mockResolvedValue(null);
    const res = await route.GET(req("?date=2026-12-08&format=csv"));
    expect(res.status).toBe(401);
  });

  it("enforces daily-export plan feature when the entitlement omits it", async () => {
    const free = entitlementFor("free");
    mocks.entitlement.mockResolvedValue({
      status: "ok",
      entitlement: { ...free, features: free.features.filter((f) => f !== "daily-export") },
      entitlingSubscriptions: 0,
    });
    const res = await route.GET(req("?date=2026-12-08&format=csv"));
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ code: "INSUFFICIENT_TIER", feature: "daily-export" });
    expect(mocks.readDerivedExport).not.toHaveBeenCalled();
  });

  it("downloads derived market data as CSV and NDJSON on the Free plan", async () => {
    const csvRes = await route.GET(req("?date=2026-12-08&format=csv"));
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(csvRes.headers.get("content-disposition")).toBe('attachment; filename="market-derived-2026-12-08.csv"');
    expect(csvRes.headers.get("x-data-plan")).toBe("free");
    expect(await csvRes.text()).toContain("one-piece:op01:cardmarket");

    const ndjsonRes = await route.GET(req("?date=2026-12-08&format=ndjson"));
    expect(ndjsonRes.status).toBe(200);
    expect(ndjsonRes.headers.get("content-type")).toBe("application/x-ndjson; charset=utf-8");
    const lines = (await ndjsonRes.text()).trim().split("\n").map(line => JSON.parse(line));
    expect(lines.map(l => l.type)).toEqual(["manifest", "index", "footer"]);
  });
});
