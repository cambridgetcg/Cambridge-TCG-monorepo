import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ query: vi.fn() }));
import {
  createDataOperationExecutor,
  DataOperationError,
  listDataOperations,
  type DataOperationDependencies,
} from "./data-operations";
import type { MemberPriceObservation } from "@cambridge-tcg/data-spec";

const SAMPLE_OBSERVATION: MemberPriceObservation = {
  id: "42",
  source: "cardmarket",
  sourceProductId: "12345",
  sku: "op-op01-001-en",
  mappingStatus: "exact",
  game: "one-piece",
  setCode: "op01",
  productName: "Monkey.D.Luffy (OP01-001)",
  granularity: "source-product",
  finish: null,
  language: null,
  condition: null,
  metric: "trend",
  amount: "12.50",
  currency: "EUR",
  underlyingMarket: "cardmarket",
  sourceUpdatedAt: "2026-12-08T10:00:00Z",
  retrievedAt: "2026-12-08T10:05:00Z",
  sourceUrl:
    "https://downloads.s3.cardmarket.com/productCatalog/priceGuide/price_guide_18.json",
  parserVersion: "cardmarket-public/1",
  crosswalkVersion: "cardmarket-op/1",
  evidenceVersion: "member-prices/2026-09-07.1",
  artifactSha256: "a".repeat(64),
  catalogSourceUrl:
    "https://downloads.s3.cardmarket.com/productCatalog/productList/products_singles_18.json",
  catalogUpdatedAt: "2026-12-08T09:50:00Z",
  catalogArtifactSha256: "b".repeat(64),
  quality: "accepted",
  attribution: "Cardmarket public price guide",
  permittedUses: ["member-display", "member-api", "member-download"],
};

function makeExecutor(
  overrides: Partial<Parameters<typeof createDataOperationExecutor>[0]> = {},
) {
  return createDataOperationExecutor({
    authenticate: vi.fn(async (header) =>
      header === "Bearer valid-member-key"
        ? {
            ok: true as const,
            actor: { userId: "user-1" },
            keyId: "key-1",
            remaining: 29,
            resetSeconds: 60,
          }
        : { ok: false as const, status: 401 as const, resetSeconds: 60 },
    ),
    resolveSkus: vi.fn(async () => ({
      requested_count: 1,
      unique_requested_count: 1,
      found_count: 1,
      not_in_mirror_count: 0,
      invalid_count: 0,
      ambiguous_count: 0,
      truncated: false,
      results: [
        {
          requested: "op-op01-001-en",
          status: "found" as const,
          card: {
            sku: "op-op01-001-en",
            name: "Monkey.D.Luffy",
            game: "one-piece",
            set_code: "OP01",
            card_number: "001",
            rarity: "L",
            language: "en",
            variant: null,
            image_url: null,
          },
        },
      ],
    })) as unknown as DataOperationDependencies["resolveSkus"],
    resolveProvider: vi.fn(async () => ({
      status: "unmapped" as const,
      printing: null,
      candidates: [],
      reasons: ["No provider crosswalk available."],
    })),
    readPrices: vi.fn(async () => ({
      status: "available" as const,
      items: [SAMPLE_OBSERVATION],
      nextCursor: null,
      watermark: "100",
      asOf: "2026-12-08T11:00:00Z",
      total: 1,
      count: 1,
      complete: true,
    })),
    now: () => new Date("2026-12-08T12:00:00Z"),
    ...overrides,
  });
}

describe("data-operations", () => {
  it("lists all four canonical operations with human titles", () => {
    const ops = listDataOperations();
    expect(ops.map((o) => [o.name, o.title])).toEqual([
      ["identity.resolve", "Resolve a card"],
      ["observations.read", "Read prices"],
      ["observations.explain", "Explain a price"],
      ["datasets.list", "Find datasets"],
    ]);
  });

  it("resolves a public SKU without authentication", async () => {
    const execute = makeExecutor();
    const res = await execute(
      "identity.resolve",
      { sku: "op-op01-001-en" },
      { authorization: null },
    );
    expect(res.isError).toBeUndefined();
    expect(res.data.availability).toBe("available");
    expect((res.data.data as Record<string, unknown>).mappingStatus).toBe(
      "syntax-only",
    );
  });

  it("returns datasets.list publicly without auth", async () => {
    const execute = makeExecutor();
    const res = await execute("datasets.list", {}, { authorization: null });
    expect(res.data.availability).toBe("available");
    const datasets = (res.data.data as { datasets: unknown[] }).datasets;
    expect(datasets.length).toBeGreaterThan(0);
  });

  it("emits bounded sanitized issues on INVALID_INPUT without echoing caller keys or values", async () => {
    const execute = makeExecutor();
    await expect(
      execute(
        "datasets.list",
        { unexpectedCallerProp: "fixture-value-123" },
        { authorization: null },
      ),
    ).rejects.toSatisfy((err: unknown) => {
      expect(err).toBeInstanceOf(DataOperationError);
      const opErr = err as DataOperationError;
      expect(opErr.status).toBe(400);
      expect(opErr.code).toBe("INVALID_INPUT");
      expect(opErr.issues?.length).toBeGreaterThan(0);
      const joined = (opErr.issues ?? []).join(" ");
      expect(joined).not.toContain("unexpectedCallerProp");
      expect(joined).not.toContain("fixture-value-123");
      return true;
    });
  });

  it("rejects unauthenticated observations.read before schema validation", async () => {
    const execute = makeExecutor();
    await expect(
      execute("observations.read", { bad: true }, { authorization: null }),
    ).rejects.toMatchObject({ status: 401, code: "UNAUTHORIZED" });
  });

  it("preserves paused source-use 503 unavailability (Cardmarket export pause) instead of returning empty success", async () => {
    const execute = makeExecutor({
      readPrices: vi.fn(async () => ({
        status: "unavailable" as const,
        items: [],
        nextCursor: null,
        watermark: null,
        asOf: null,
        total: 0,
        count: 0,
        complete: false,
        reason:
          "Cardmarket prices are shown on Cambridge pages only while API and download export is paused.",
        paused: {
          source: "cardmarket" as const,
          uses: ["member-api" as const, "member-download" as const],
          since: "2026-11-24",
        },
      })),
    });

    const res = await execute(
      "observations.read",
      { source: "cardmarket", game: "one-piece", limit: 10 },
      { authorization: "Bearer valid-member-key" },
    );
    expect(res.isError).toBe(true);
    expect(res.retryAfter).toBe(86400);
    expect(res.data.availability).toBe("unavailable");
    expect(res.data.complete).toBe(false);
    expect((res.data.data as Record<string, unknown>).paused).toEqual({
      source: "cardmarket",
      uses: ["member-api", "member-download"],
      since: "2026-11-24",
    });
  });

  it("reads permitted observations with freshness evaluation", async () => {
    const execute = makeExecutor();
    const res = await execute(
      "observations.read",
      { game: "one-piece", limit: 10 },
      { authorization: "Bearer valid-member-key" },
    );
    expect(res.isError).toBeUndefined();
    expect(res.data.availability).toBe("available");
    expect(res.data.freshness).toBe("fresh");
  });
});
