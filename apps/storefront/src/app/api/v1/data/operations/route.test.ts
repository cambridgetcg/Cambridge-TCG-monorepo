import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ query: vi.fn() }));
import { GET, POST } from "./route";

vi.mock("@/lib/catalog/card-batch", () => ({
  resolveCardBatch: vi.fn(async () => ({
    results: [
      {
        requested: "op-op01-001-en",
        status: "found",
        card: { sku: "op-op01-001-en", name: "Monkey.D.Luffy" },
      },
    ],
  })),
}));

vi.mock("@/lib/datafeed/member-keys", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/datafeed/member-keys")>()),
  resolveMemberBearer: vi.fn(async () => ({
    ok: false,
    status: 401,
    why: { reason: "expired", on: "2027-01-03T10:00:00.000Z" },
  })),
}));

afterEach(() => vi.unstubAllEnvs());

describe("/api/v1/data/operations", () => {
  it("GET advertises schemaVersion, 5 operations (or 11 with DATA_API_READS=on), and HTTP + Data MCP transports", async () => {
    const res = GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.schemaVersion).toBe("ctcg.data-operations/v1");
    expect(body.operations).toHaveLength(5);
    expect(body.transports).toEqual({
      http: "/api/v1/data/operations",
      mcp: "/api/mcp/data",
      mcpProtocolVersion: "2026-07-28",
      mcpSupportedVersions: ["2026-07-28", "2025-11-25", "2025-06-18", "2024-11-05"],
    });

    vi.stubEnv("DATA_API_READS", "on");
    const onBody = await GET().json();
    expect(onBody.operations).toHaveLength(11);
  });

  it("POST runs datasets.list publicly", async () => {
    const req = new Request("https://cambridgetcg.com/api/v1/data/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ operation: "datasets.list", arguments: {} }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.operation).toBe("datasets.list");
    expect(body.availability).toBe("available");
  });

  it("POST forwards sanitized issues on 400 INVALID_INPUT", async () => {
    const req = new Request("https://cambridgetcg.com/api/v1/data/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        operation: "identity.resolve",
        arguments: { unexpectedField: "nope" },
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("INVALID_INPUT");
    expect(Array.isArray(body.error.issues)).toBe(true);
    expect(JSON.stringify(body.error)).not.toContain("unexpectedField");
  });

  it("POST rejects protected operations with 401 and WWW-Authenticate", async () => {
    const req = new Request("https://cambridgetcg.com/api/v1/data/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        operation: "observations.read",
        arguments: { game: "one-piece", limit: 5 },
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
    expect(res.headers.get("WWW-Authenticate")).toBe(
      'Bearer realm="member-prices"',
    );
    const { error } = await res.json();
    expect(error).toMatchObject({ code: "UNAUTHORIZED", reason_code: "key_expired" });
    expect(error.message).toContain("reached its end date, 3 January 2027");
  });
});
