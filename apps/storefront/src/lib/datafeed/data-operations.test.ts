import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ query: vi.fn() }));
import {
  createDataOperationExecutor,
  DataOperationError,
  listDataOperations,
  listPublishedDataOperations,
  type DataOperationDependencies,
} from "./data-operations";
import { DERIVED_MARKET_METHOD_VERSION, type MemberPriceObservation } from "@cambridge-tcg/data-spec";
import { DATA_API_PLANS, entitlementFor } from "@/lib/data-api/plans";
import { ALL_DATA_OPERATION_DEFINITIONS } from "./data-operation-contracts";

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
            name_en: "Monkey D. Luffy",
            game: "one-piece",
            set: { code: "OP01", name: "Romance Dawn" },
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

  it("names the card it found, so a caller need not ask again", async () => {
    const res = await makeExecutor()("identity.resolve", { sku: "op-op01-001-en" }, { authorization: null });
    expect((res.data.data as Record<string, unknown>).card).toEqual({
      name: "Monkey D. Luffy", setCode: "OP01", setName: "Romance Dawn", cardNumber: "001", rarity: "L", license: "NOASSERTION",
    });
  });

  describe("a plain SKU the mirror keeps under a longer code", () => {
    const miss = vi.fn(async () => ({ results: [{ requested_sku: "op-op01-001-ja", canonical_sku: "op-op01-001-ja", status: "not_in_storefront_mirror", reason: "" }] })) as unknown as DataOperationDependencies["resolveSkus"];
    const ask = async (found: unknown) => {
      const findCard = vi.fn(async () => found) as unknown as DataOperationDependencies["findCard"];
      const res = await makeExecutor({ resolveSkus: miss, findCard })("identity.resolve", { sku: "op-op01-001-ja" }, { authorization: null });
      expect(findCard).toHaveBeenCalledWith("op-op01-001-ja");
      return res.data as { availability: string; complete: boolean; data: { mappingStatus: string; mirror: { status: string }; card: { name: string } | null; reasons: string[] } };
    };

    it("is available when /api/v1/universal/card would answer it", async () => {
      const basis = "The one listing of this card number, in this language and set.";
      const answer = await ask({
        row: { set_code: "OP01", card_number: "OP01-001", sku: "OP-OP01-001-JP-V11L1", card_name: "ロロノア・ゾロ", name_en: "Roronoa Zoro", name_translations: null, rarity: "L", variant: "", game: "op", set_name: "ROMANCE DAWN", released_at: null, total_cards: null },
        sources: [], miss: null,
        match: { requested_sku: "op-op01-001-ja", stored_sku: "OP-OP01-001-JP-V11L1", matched_by: "plain_listing", basis, as_of: null },
      });
      expect(answer.availability).toBe("available");
      expect(answer.data.mirror).toEqual({ status: "plain_listing", storedSku: "OP-OP01-001-JP-V11L1" });
      expect(answer.data.card?.name).toBe("Roronoa Zoro");
      expect(answer.data.reasons).toContain(basis);
    });

    it("is unavailable, not absent, when the catalogue cannot be read", async () => {
      const answer = await ask({ row: null, miss: { unavailable: true, absence: null } });
      expect(answer.availability).toBe("unavailable");
      expect(answer.complete).toBe(false);
      expect(answer.data.card).toBeNull();
      expect(answer.data.reasons.join(" ")).toContain("not a claim that the card is absent");
    });

    it("names the other listings when none is the plain card", async () => {
      const answer = await ask({ row: null, miss: { unavailable: false, absence: { reason: "none_plain", listings: ["OP-OP01-001-JP-V2", "OP-OP01-001-JP-V3"] } } });
      expect(answer.availability).toBe("available");
      expect(answer.data).toMatchObject({ mappingStatus: "ambiguous", mirror: { status: "listings_only", storedSku: null }, card: null });
      expect(answer.data.reasons.join(" ")).toContain("OP-OP01-001-JP-V2, OP-OP01-001-JP-V3");
    });

    it("says the catalogue alone has it when the mirror does not", async () => {
      const answer = await ask({ row: { set_code: "OP99", card_number: "OP99-001", sku: "op-op01-001-ja", card_name: "New card", name_en: null, name_translations: null, rarity: null, variant: "", game: "op", set_name: "", released_at: null, total_cards: null }, sources: [], match: null, miss: null });
      expect(answer.data.mirror).toEqual({ status: "found_in_catalogue", storedSku: "op-op01-001-ja" });
    });

    it("is absent when neither lookup has it", async () => {
      const answer = await ask({ row: null, miss: { unavailable: false, absence: { reason: "unknown_sku", listings: [] } } });
      expect(answer.availability).toBe("absent");
      expect(answer.complete).toBe(true);
    });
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

  it("passes an uncounted history total through as null, within the output contract", async () => {
    const execute = makeExecutor({
      readPrices: vi.fn(async () => ({
        status: "available" as const, items: [], nextCursor: "next.cursor", watermark: "100", asOf: "2026-12-08T11:00:00Z",
        total: null, count: 0, complete: false, reason: "Stopped at its reading limit.",
      })),
    });
    const res = await execute("observations.read", { mode: "history", q: "rare" }, { authorization: "Bearer valid-member-key" });
    expect(res.isError).toBeUndefined();
    expect(res.data).toMatchObject({ availability: "available", complete: false, data: { total: null, count: 0, nextCursor: "next.cursor" } });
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

  describe("derived market data operations", () => {
    afterEach(() => vi.unstubAllEnvs());

    it("publishes the 6 derived operations in listPublishedDataOperations only while DATA_API_READS=on", () => {
      vi.stubEnv("DATA_API_READS", "off");
      expect(listPublishedDataOperations()).toHaveLength(4);
      vi.stubEnv("DATA_API_READS", "on");
      expect(listPublishedDataOperations().map((o) => o.name)).toEqual([
        "identity.resolve",
        "observations.read",
        "observations.explain",
        "datasets.list",
        "market.indices",
        "market.premiums",
        "market.radar",
        "market.reference",
        "market.reference.history",
        "account.usage",
      ]);
    });

    it("describes each plan's real history window, who can call the radar, and that no new spreads or references come", () => {
      const description = (name: string) =>
        ALL_DATA_OPERATION_DEFINITIONS.find((operation) => operation.name === name)!.description;
      expect(DATA_API_PLANS.collector.historyDays).toBeNull();
      expect(description("market.reference.history")).toContain(`${DATA_API_PLANS.free.historyDays} days on Free`);
      expect(description("market.radar")).toContain("Pro or Business plan");
      for (const name of ["market.premiums", "market.radar", "market.reference"]) {
        expect(description(name), name).toContain("are made after about 3 January 2027");
      }
    });

    it("answers 404 NOT_PUBLISHED before authenticating while DATA_API_READS is off", async () => {
      const authenticateDataApi = vi.fn();
      const execute = makeExecutor({
        readsPublished: () => false,
        authenticateDataApi,
      });
      await expect(
        execute("market.indices", { game: "one-piece" }, { authorization: "Bearer valid-member-key" }),
      ).rejects.toMatchObject({ status: 404, code: "NOT_PUBLISHED" });
      expect(authenticateDataApi).not.toHaveBeenCalled();
    });

    it("serves market.indices (including scope='sets'), market.premiums, market.reference, and account.usage when DATA_API_READS=on", async () => {
      const freeEntitlement = entitlementFor("free");
      const authOk = {
        ok: true as const,
        actor: { userId: "trader-1" },
        entitlement: freeEntitlement,
        minute: { limit: 30, remaining: 28, resetSeconds: 45 },
        month: { start: "2026-12-01", limit: 50_000, remaining: 49_990, used: 10, resetSeconds: 1_000_000 },
      };
      const execute = makeExecutor({
        readsPublished: () => true,
        authenticateDataApi: vi.fn(async (header) =>
          header === "Bearer valid-member-key" ? authOk : { ok: false as const, status: 401 as const },
        ),
        readMarketIndices: vi.fn(async () => ({
          status: "available" as const,
          items: [
            {
              point: {
                runId: "9",
                methodVersion: DERIVED_MARKET_METHOD_VERSION,
                asOf: "2026-12-08",
                indexKey: "one-piece:op01:cardmarket",
                game: "one-piece",
                setCode: "op01",
                market: "cardmarket" as const,
                level: "106.5",
                constituents: 44,
                previousAsOf: "2026-12-07",
                sources: ["cardmarket"] as ["cardmarket"],
              },
              changes: {
                d7: { baseAsOf: "2026-12-01", changePercent: "6.5" },
                d30: null,
                d90: null,
              },
            },
          ],
          nextCursor: null,
          ceiling: "9",
          asOf: "2026-12-08T08:00:00.000Z",
          count: 1,
          complete: true,
          history: { days: 90, start: "2026-09-09", clipped: false },
        })),
        readMarketPremiums: vi.fn(async () => ({
          status: "available" as const,
          items: [
            {
              runId: "9",
              methodVersion: DERIVED_MARKET_METHOD_VERSION,
              asOf: "2026-12-08",
              game: "one-piece",
              setCode: "op01",
              market: "cardrush" as const,
              baseMarket: "tcgplayer" as const,
              ratioP25: "0.72",
              ratioMedian: "0.84",
              ratioP75: "0.95",
              skuCount: 14,
              sources: ["cardrush" as const, "tcgplayer" as const],
              marketLanguages: ["ja"],
              baseLanguages: ["en"],
            },
          ],
          nextCursor: null,
          ceiling: "9",
          asOf: "2026-12-08T08:00:00.000Z",
          count: 1,
          complete: true,
          history: { days: 90, start: "2026-09-09", clipped: false },
        })),
        readReferencePrices: vi.fn(async () => ({
          status: "available" as const,
          items: [
            {
              runId: "9",
              methodVersion: DERIVED_MARKET_METHOD_VERSION,
              asOf: "2026-12-08",
              sku: "op-op01-001-en",
              game: "one-piece",
              setCode: "op01",
              amount: "14.5",
              currency: "GBP" as const,
              confidence: "medium" as const,
              sources: ["cardrush" as const, "tcgplayer" as const],
              sourceCount: 2,
            },
          ],
          nextCursor: null,
          ceiling: "9",
          asOf: "2026-12-08T08:00:00.000Z",
          count: 1,
          complete: true,
          history: { days: 90, start: "2026-09-09", clipped: false },
        })),
      });

      const indicesRes = await execute(
        "market.indices",
        { game: "one-piece", scope: "sets", limit: 25 },
        { authorization: "Bearer valid-member-key" },
      );
      expect(indicesRes.data.availability).toBe("available");
      expect(indicesRes.data.freshness).toBe("fresh");
      expect((indicesRes.data.data as Record<string, unknown>).plan).toBe("free");

      const premiumsRes = await execute(
        "market.premiums",
        { game: "one-piece" },
        { authorization: "Bearer valid-member-key" },
      );
      expect(premiumsRes.data.availability).toBe("available");

      const refRes = await execute(
        "market.reference",
        { skus: ["op-op01-001-en"] },
        { authorization: "Bearer valid-member-key" },
      );
      expect(refRes.data.availability).toBe("available");

      const usageRes = await execute(
        "account.usage",
        {},
        { authorization: "Bearer valid-member-key" },
      );
      expect(usageRes.data.availability).toBe("available");
      expect((usageRes.data.data as Record<string, unknown>).limits).toMatchObject({
        requestsPerMinutePerKey: 30,
        requestsPerMonthPerAccount: 25_000,
        historyDays: 30,
        maxBatchResolveSize: 15,
        maxActiveAlerts: 5,
      });

      // Free plan is refused market.radar with 403 INSUFFICIENT_TIER.
      await expect(
        execute(
          "market.radar",
          { game: "one-piece", sort: "widening" },
          { authorization: "Bearer valid-member-key" },
        ),
      ).rejects.toMatchObject({ status: 403, code: "INSUFFICIENT_TIER" });
    });

    it("serves market.radar on Pro plans and validates output schema", async () => {
      const proEntitlement = entitlementFor("pro");
      const readCrossMarketRadar = vi.fn(async () => ({
        status: "available" as const,
        items: [
          {
            runId: "41",
            methodVersion: DERIVED_MARKET_METHOD_VERSION,
            asOf: "2026-12-10",
            game: "one-piece",
            setCode: "op01",
            market: "tcgplayer" as const,
            baseMarket: "cardrush" as const,
            ratioP25: "1.18",
            ratioMedian: "1.34",
            ratioP75: "1.52",
            spreadPercent: "34",
            direction: "market-premium" as const,
            skuCount: 46,
            marketLanguages: ["en"],
            baseLanguages: ["ja"],
            changes: {
              d7: {
                baseAsOf: "2026-12-03",
                baseRatioMedian: "1.20",
                ratioChangePct: "11.67",
                spreadDeltaPp: "14",
              },
              d30: null,
            },
            regionalIndices: [
              {
                market: "cardrush" as const,
                asOf: "2026-12-10",
                level: "98.0",
                constituents: 88,
                d7ChangePercent: "-2",
                d30ChangePercent: null,
              },
            ],
            regionalDivergence7dPct: null,
            signalSummary:
              "On 2026-12-10, tcgplayer traded 34% above cardrush (1.34x) across 46 matched cards; spread widened +14pp over 7d.",
            sources: ["cardrush" as const, "tcgplayer" as const],
          },
        ],
        nextCursor: null,
        ceiling: "41",
        asOf: "2026-12-10T08:00:00.000Z",
        count: 1,
        complete: true,
        history: { days: null, start: null, clipped: false },
      }));

      const execute = makeExecutor({
        readsPublished: () => true,
        authenticateDataApi: vi.fn(async () => ({
          ok: true as const,
          actor: { userId: "trader-pro" },
          entitlement: proEntitlement,
          minute: { limit: 120, remaining: 119, resetSeconds: 50 },
          month: { start: "2026-12-01", limit: 1_000_000, remaining: 999_999, used: 1, resetSeconds: 1_000_000 },
        })),
        readCrossMarketRadar,
        now: () => new Date("2026-12-10T12:00:00Z"),
      });

      const res = await execute(
        "market.radar",
        { game: "one-piece", sort: "widening", minSkus: 15, limit: 10 },
        { authorization: "Bearer valid-member-key" },
      );
      expect(res.data.availability).toBe("available");
      expect(res.data.freshness).toBe("fresh");
      expect((res.data.data as Record<string, unknown>).plan).toBe("pro");
      expect(readCrossMarketRadar).toHaveBeenCalledWith(
        { userId: "trader-pro" },
        proEntitlement,
        { game: "one-piece", minSkus: 15, minSpreadPct: 0, sort: "widening", limit: 10 },
        { now: new Date("2026-12-10T12:00:00Z") },
      );
    });
  });
});
