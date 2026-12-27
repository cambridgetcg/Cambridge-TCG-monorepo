import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ query: vi.fn(), transaction: vi.fn() }));
import { MEMBER_PRICE_POLICIES } from "@cambridge-tcg/data-ingest/member-prices";
import { DERIVED_MARKET_METHOD_VERSION as METHOD } from "@cambridge-tcg/data-spec";
import { entitlementFor } from "./plans";
import { parseRadarQuery, readCrossMarketRadar } from "./radar";
import { DataApiQueryError } from "./reads";

const EVIDENCE = Object.fromEntries(
  Object.entries(MEMBER_PRICE_POLICIES)
    .filter(([, p]) => p.derivation)
    .map(([source, p]) => [source, p.derivation!.evidenceVersion]),
);

const actor = { userId: "trader-1" };
const now = new Date("2026-12-10T12:00:00.000Z");

function rawRow(overrides: Record<string, unknown> = {}) {
  return {
    runId: "41",
    methodVersion: METHOD,
    asOf: "2026-12-10",
    game: "one-piece",
    setCode: "op01",
    market: "tcgplayer",
    baseMarket: "cardrush",
    ratioP25: "1.18",
    ratioMedian: "1.34",
    ratioP75: "1.52",
    skuCount: 46,
    sources: ["cardrush", "tcgplayer"],
    marketLanguages: ["en"],
    baseLanguages: ["ja"],
    _evidence: EVIDENCE,
    _prior7: { asOf: "2026-12-03", ratioMedian: "1.2" },
    _prior30: { asOf: "2026-11-10", ratioMedian: "1.1" },
    _regionalIndices: [
      {
        runId: "41",
        methodVersion: METHOD,
        asOf: "2026-12-10",
        game: "one-piece",
        setCode: "op01",
        indexKey: "one-piece:op01:cardrush",
        market: "cardrush",
        level: "98",
        constituents: 88,
        previousAsOf: "2026-12-09",
        sources: ["cardrush"],
        _evidence: EVIDENCE,
        _bases: {
          d7: { asOf: "2026-12-03", level: "100" },
          d30: { asOf: "2026-11-10", level: "102" },
        },
      },
      {
        runId: "41",
        methodVersion: METHOD,
        asOf: "2026-12-10",
        game: "one-piece",
        setCode: "op01",
        indexKey: "one-piece:op01:tcgplayer",
        market: "tcgplayer",
        level: "108",
        constituents: 92,
        previousAsOf: "2026-12-09",
        sources: ["tcgplayer"],
        _evidence: EVIDENCE,
        _bases: {
          d7: { asOf: "2026-12-03", level: "100" },
          d30: { asOf: "2026-11-10", level: "100" },
        },
      },
    ],
    ...overrides,
  };
}

describe("parseRadarQuery", () => {
  it("parses defaults and valid filter parameters", () => {
    expect(parseRadarQuery(new URLSearchParams("game=one-piece"))).toEqual({
      game: "one-piece",
      minSkus: 10,
      minSpreadPct: 0,
      sort: "spread",
      limit: 25,
    });
    expect(
      parseRadarQuery(
        new URLSearchParams("game=pokemon&minSkus=25&minSpreadPct=12.5&sort=widening&limit=50"),
      ),
    ).toEqual({
      game: "pokemon",
      minSkus: 25,
      minSpreadPct: 12.5,
      sort: "widening",
      limit: 50,
    });
  });

  it("rejects missing game, unknown/duplicate params, and out-of-range bounds", () => {
    for (const qs of [
      "",
      "game=ONE_PIECE",
      "game=one-piece&foo=1",
      "game=one-piece&game=pokemon",
      "game=one-piece&minSkus=9",
      "game=one-piece&minSkus=10001",
      "game=one-piece&minSpreadPct=-5",
      "game=one-piece&minSpreadPct=1000.01",
      "game=one-piece&sort=alpha",
      "game=one-piece&limit=0",
      "game=one-piece&limit=101",
    ]) {
      expect(() => parseRadarQuery(new URLSearchParams(qs)), qs).toThrow(DataApiQueryError);
    }
  });
});

describe("readCrossMarketRadar", () => {
  it("refuses Free and Collector plans with 403 INSUFFICIENT_TIER without touching storage", async () => {
    const runQuery = vi.fn();
    for (const planId of ["free", "collector"] as const) {
      await expect(
        readCrossMarketRadar(
          actor,
          entitlementFor(planId),
          { game: "one-piece", minSkus: 10, minSpreadPct: 0, sort: "spread", limit: 25 },
          { now, runQuery: runQuery as never },
        ),
      ).rejects.toMatchObject({ status: 403, code: "INSUFFICIENT_TIER" });
    }
    expect(runQuery).not.toHaveBeenCalled();
  });

  it("computes exact decimal spreads, 7d/30d widening deltas, regional divergence, sources union, and neutral summaries", async () => {
    const rowOp01 = rawRow();
    // Base-premium pair whose spread widened from -20% (0.80) to -35% (0.65): +15pp widening
    const rowOp02 = rawRow({
      setCode: "op02",
      ratioP25: "0.55",
      ratioMedian: "0.65",
      ratioP75: "0.78",
      skuCount: 30,
      _prior7: { asOf: "2026-12-03", ratioMedian: "0.8" },
      _prior30: null,
      _regionalIndices: [
        {
          runId: "41",
          methodVersion: METHOD,
          asOf: "2026-12-10",
          game: "one-piece",
          setCode: "op02",
          indexKey: "one-piece:op02:cardmarket",
          market: "cardmarket",
          level: "105",
          constituents: 60,
          previousAsOf: "2026-12-09",
          sources: ["cardmarket"],
          _evidence: EVIDENCE,
          _bases: { d7: { asOf: "2026-12-03", level: "100" }, d30: null },
        },
        {
          runId: "41",
          methodVersion: METHOD,
          asOf: "2026-12-10",
          game: "one-piece",
          setCode: "op02",
          indexKey: "one-piece:op02:cardrush",
          market: "cardrush",
          level: "102",
          constituents: 55,
          previousAsOf: "2026-12-09",
          sources: ["cardrush"],
          _evidence: EVIDENCE,
          _bases: { d7: { asOf: "2026-12-03", level: "100" }, d30: null },
        },
      ],
    });
    // Near-parity pair filtered out by minSpreadPct when requested
    const rowOp03 = rawRow({
      setCode: "op03",
      ratioP25: "0.95",
      ratioMedian: "1",
      ratioP75: "1.05",
      skuCount: 40,
      _prior7: null,
      _prior30: null,
      _regionalIndices: [],
    });

    const runQuery = vi.fn(async () => ({
      rows: [{ ceiling: "41", items: [rowOp01, rowOp02, rowOp03] }],
    }));

    // Sort by widening: op02 (+15pp) > op01 (+14pp) > op03 (null)
    const byWidening = await readCrossMarketRadar(
      actor,
      entitlementFor("pro"),
      { game: "one-piece", minSkus: 10, minSpreadPct: 0, sort: "widening", limit: 2 },
      { now, runQuery: runQuery as never },
    );
    expect(byWidening.status).toBe("available");
    expect(byWidening.complete).toBe(false);
    expect(byWidening.count).toBe(2);
    expect(byWidening.items.map((item) => item.setCode)).toEqual(["op02", "op01"]);

    const op02 = byWidening.items[0]!;
    expect(op02.direction).toBe("base-premium");
    expect(op02.spreadPercent).toBe("-35");
    expect(op02.changes.d7).toEqual({
      baseAsOf: "2026-12-03",
      baseRatioMedian: "0.8",
      ratioChangePct: "-18.75",
      spreadDeltaPp: "15",
    });
    expect(op02.regionalDivergence7dPct).toBe("3");
    // Includes cardmarket from regionalIndices in addition to premium's cardrush & tcgplayer
    expect(op02.sources).toEqual(["cardmarket", "cardrush", "tcgplayer"]);
    expect(op02.signalSummary).toBe(
      "On 2026-12-10, tcgplayer traded 35% below cardrush (0.65x) across 30 matched cards; spread widened +15pp over 7d; 7d regional index divergence 3pp.",
    );

    const op01 = byWidening.items[1]!;
    expect(op01.direction).toBe("market-premium");
    expect(op01.spreadPercent).toBe("34");
    expect(op01.changes.d7).toEqual({
      baseAsOf: "2026-12-03",
      baseRatioMedian: "1.2",
      ratioChangePct: "11.67",
      spreadDeltaPp: "14",
    });
    expect(op01.changes.d30?.spreadDeltaPp).toBe("24");
    // cardrush -2%, tcgplayer +8% => 10pp divergence
    expect(op01.regionalDivergence7dPct).toBe("10");

    // Sort by divergence + minSpreadPct=34.5 filters to op02 only
    const filtered = await readCrossMarketRadar(
      actor,
      entitlementFor("business"),
      { game: "one-piece", minSkus: 10, minSpreadPct: 34.5, sort: "divergence", limit: 25 },
      { now, runQuery: runQuery as never },
    );
    expect(filtered.complete).toBe(true);
    expect(filtered.items.map((item) => item.setCode)).toEqual(["op02"]);

    // Sort by divergence with minSpreadPct=0 puts op01 (10pp) above op02 (3pp) above op03 (null)
    const byDiv = await readCrossMarketRadar(
      actor,
      entitlementFor("pro"),
      { game: "one-piece", minSkus: 10, minSpreadPct: 0, sort: "divergence", limit: 25 },
      { now, runQuery: runQuery as never },
    );
    expect(byDiv.complete).toBe(true);
    expect(byDiv.items.map((item) => item.setCode)).toEqual(["op01", "op02", "op03"]);
    expect(byDiv.items[2]!.direction).toBe("parity");
    expect(byDiv.items[2]!.signalSummary).toContain("near parity");
  });

  it("compares regional indices of one date only, and dates each figure, once CardRush's stopped", async () => {
    const index = (market: string, asOf: string, level: string) => ({
      runId: "60",
      methodVersion: METHOD,
      asOf,
      game: "one-piece",
      setCode: "op01",
      indexKey: `one-piece:op01:${market}`,
      market,
      level,
      constituents: 80,
      previousAsOf: "2027-01-01",
      sources: [market],
      _evidence: EVIDENCE,
      _bases: { d7: { asOf: "2026-12-27", level: "100" }, d30: null },
    });
    const read = async (regionalIndices: unknown[]) => {
      const page = await readCrossMarketRadar(
        actor,
        entitlementFor("pro"),
        { game: "one-piece", minSkus: 10, minSpreadPct: 0, sort: "divergence", limit: 25 },
        {
          now: new Date("2027-01-20T12:00:00.000Z"),
          runQuery: vi.fn(async () => ({
            rows: [{ ceiling: "60", items: [rawRow({ asOf: "2027-01-02", _prior7: null, _prior30: null, _regionalIndices: regionalIndices })] }],
          })) as never,
        },
      );
      return page.items[0]!;
    };

    // CardRush's last index is weeks older than TCGplayer's: nothing to compare it with.
    const alone = await read([index("cardrush", "2027-01-02", "80"), index("tcgplayer", "2027-01-20", "105")]);
    expect(alone.regionalDivergence7dPct).toBeNull();
    expect(alone.regionalIndices.map((idx) => [idx.market, idx.asOf])).toEqual([["cardrush", "2027-01-02"], ["tcgplayer", "2027-01-20"]]);
    expect(alone.signalSummary).toBe("On 2027-01-02, tcgplayer traded 34% above cardrush (1.34x) across 46 matched cards.");

    // The two that go on still compare, without CardRush's -20%, and the summary says when.
    const both = await read([index("cardmarket", "2027-01-20", "102"), index("cardrush", "2027-01-02", "80"), index("tcgplayer", "2027-01-20", "105")]);
    expect(both.regionalDivergence7dPct).toBe("3");
    expect(both.signalSummary).toContain("7d regional index divergence 3pp on 2027-01-20.");
  });

  it("fails closed on missing tables and corrupt derived rows", async () => {
    const missing = await readCrossMarketRadar(
      actor,
      entitlementFor("pro"),
      { game: "one-piece", minSkus: 10, minSpreadPct: 0, sort: "spread", limit: 10 },
      { now, runQuery: vi.fn(async () => { throw Object.assign(new Error("missing"), { code: "42P01" }); }) as never },
    );
    expect(missing.status).toBe("not-provisioned");

    const corrupt = await readCrossMarketRadar(
      actor,
      entitlementFor("pro"),
      { game: "one-piece", minSkus: 10, minSpreadPct: 0, sort: "spread", limit: 10 },
      {
        now,
        runQuery: vi.fn(async () => ({
          rows: [{ ceiling: "41", items: [rawRow({ _evidence: {} })] }],
        })) as never,
      },
    );
    expect(corrupt.status).toBe("unavailable");
  });
});
