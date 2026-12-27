import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DATA_API_PLANS, entitlementFor } from "@/lib/data-api/plans";
import type { IndexEntry } from "@/lib/data-api/reads";
import type { MarketPremium } from "@cambridge-tcg/data-spec";
import { MEMBER_PRICE_POLICIES } from "@cambridge-tcg/data-ingest/member-prices";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ query: vi.fn(), transaction: vi.fn() }));

const mocks = vi.hoisted(() => ({
  actor: vi.fn(),
  entitlement: vi.fn(),
  indices: vi.fn(),
  latest: vi.fn(),
  premiums: vi.fn(),
  radar: vi.fn(),
}));

vi.mock("@/lib/prices/member-access", () => ({ getMemberSessionActor: mocks.actor }));
vi.mock("@/lib/data-api/entitlements", () => ({ readAccountEntitlement: mocks.entitlement }));
vi.mock("@/lib/data-api/reads", () => ({
  readLatestMarketIndices: mocks.latest,
  readMarketIndices: mocks.indices,
  readMarketPremiums: mocks.premiums,
}));
vi.mock("@/lib/data-api/radar", () => ({
  readCrossMarketRadar: mocks.radar,
}));

import MarketPulsePage, { metadata } from "./page";

const history = { days: 30, start: "2026-11-08", clipped: false };
/** Neither is sold any more (docs/decisions/2026-12-27-plans-and-held-cardrush-prices.md). */
const RADAR_OR_ALERTS = /radar|alerts|mover digest/i;

const sampleGameIndex: IndexEntry = {
  point: {
    runId: "12",
    methodVersion: "ctcg.market-derived/v1",
    asOf: "2026-12-08",
    indexKey: "one-piece:*:cardmarket",
    game: "one-piece",
    setCode: null,
    market: "cardmarket",
    level: "108.4",
    constituents: 420,
    previousAsOf: "2026-12-07",
    sources: ["cardmarket"],
  },
  changes: {
    d7: { baseAsOf: "2026-12-01", changePercent: "3.2" },
    d30: { baseAsOf: "2026-11-08", changePercent: "8.4" },
    d90: null,
  },
};

const sampleSetIndex: IndexEntry = {
  point: {
    runId: "12",
    methodVersion: "ctcg.market-derived/v1",
    asOf: "2026-12-08",
    indexKey: "one-piece:op01:cardrush",
    game: "one-piece",
    setCode: "op01",
    market: "cardrush",
    level: "114.6",
    constituents: 88,
    previousAsOf: "2026-12-07",
    sources: ["cardrush"],
  },
  changes: {
    d7: { baseAsOf: "2026-12-01", changePercent: "6.1" },
    d30: { baseAsOf: "2026-11-08", changePercent: "14.6" },
    d90: { baseAsOf: "2026-09-09", changePercent: "18.2" },
  },
};

const samplePremium: MarketPremium = {
  runId: "12",
  methodVersion: "ctcg.market-derived/v1",
  asOf: "2026-12-05",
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
};

/** One day of a game's index in one market. previousAsOf null is its first day. */
const level = (asOf: string, value: string, previousAsOf: string | null, market: "cardrush" | "tcgplayer" = "tcgplayer"): IndexEntry => ({
  point: { ...sampleGameIndex.point, asOf, level: value, previousAsOf, market, indexKey: `one-piece:*:${market}`, sources: [market] },
  changes: { d7: null, d30: null, d90: null },
});
const page = (items: IndexEntry[]) => ({
  status: "available", items, nextCursor: null, ceiling: "12", asOf: "2026-12-08T00:00:00.000Z", count: items.length, complete: true, history,
});
/** The set table reads through the same reader; only the chart's read changes. */
function chartReads(read: () => Promise<unknown>) {
  mocks.indices.mockImplementation((_actor, _entitlement, query) => (query.scope === "sets" ? Promise.resolve(page([sampleSetIndex])) : read()));
}
async function render() {
  vi.stubEnv("DATA_API_READS", "on");
  return renderToStaticMarkup(await MarketPulsePage({ searchParams: Promise.resolve({}) }));
}
const line = (html: string) => /data-index-line="\w+" d="([^"]+)"/.exec(html)?.[1];

beforeEach(() => {
  vi.resetAllMocks();
  mocks.actor.mockResolvedValue({ userId: "trader-1" });
  mocks.entitlement.mockResolvedValue({
    status: "ok",
    entitlement: entitlementFor("free"),
    entitlingSubscriptions: 0,
  });
  mocks.indices.mockResolvedValue({
    status: "available",
    items: [sampleSetIndex],
    nextCursor: null,
    ceiling: "12",
    asOf: "2026-12-08T00:00:00.000Z",
    count: 1,
    complete: true,
    history,
  });
  mocks.latest.mockResolvedValue({
    status: "available",
    items: [sampleGameIndex],
    nextCursor: null,
    ceiling: "12",
    asOf: "2026-12-08T00:00:00.000Z",
    count: 1,
    complete: true,
    history,
  });
  mocks.premiums.mockResolvedValue({
    status: "available",
    items: [samplePremium],
    nextCursor: null,
    ceiling: "12",
    asOf: "2026-12-08T00:00:00.000Z",
    count: 1,
    complete: true,
    history,
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("/market/pulse market desk", () => {
  it("shows a staged notice without reading derived tables or retired P2P book while DATA_API_READS is off", async () => {
    vi.stubEnv("DATA_API_READS", "");
    const html = renderToStaticMarkup(await MarketPulsePage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("Derived Market Pulse is staged behind DATA_API_READS");
    expect(html).not.toContain("Retired P2P open-order spreads");
    expect(mocks.actor).not.toHaveBeenCalled();
    expect(mocks.entitlement).not.toHaveBeenCalled();
    expect(mocks.indices).not.toHaveBeenCalled();
    expect(mocks.premiums).not.toHaveBeenCalled();
  });

  it("renders a public derived market preview with live indices, delayed spread sample, and sign-in/plan CTAs for guests", async () => {
    vi.stubEnv("DATA_API_READS", "on");
    mocks.actor.mockResolvedValue(null);
    const html = renderToStaticMarkup(
      await MarketPulsePage({ searchParams: Promise.resolve({ game: "pokemon" }) }),
    );
    expect(mocks.entitlement).not.toHaveBeenCalled();
    expect(mocks.latest).toHaveBeenCalledTimes(1);
    expect(mocks.premiums).toHaveBeenCalledTimes(1);
    expect(html).toContain("Public market preview (pokemon)");
    expect(html).toContain("108.4");
    expect(html).toContain("7-day delayed cross-market spread sample");
    // Each row says its own date: the newest spread of one set can be older than another's.
    expect(html).toContain("As of</th>");
    expect(html).toContain(samplePremium.asOf);
    expect(html).toContain("1.34×");
    expect(html).toContain("+34.0%");
    expect(html).toContain(encodeURIComponent("/market/pulse?game=pokemon"));
    // docs/decisions/2026-12-17-cardrush-collection-removed.md: seen with figures on the page, not only without.
    expect(html).toContain("Japanese prices stopped on 27 December 2026");
    expect(html).toContain('href="/membership"');
    expect(html).not.toContain("Retired P2P open-order spreads");
  });

  it("tells guests what each plan gives, and sells neither the radar nor price alerts", async () => {
    vi.stubEnv("DATA_API_READS", "on");
    mocks.actor.mockResolvedValue(null);
    const html = renderToStaticMarkup(await MarketPulsePage({ searchParams: Promise.resolve({}) }))
      .replace(/\s+/g, " ");
    const { free, pro } = DATA_API_PLANS;
    expect(html).toContain(
      `${free.historyDays}-day history for each set, and ${free.requestsPerMonthPerAccount.toLocaleString("en-GB")} req/mo`,
    );
    // It names no Collector price: that plan takes no new sign-ups from 2027 (dataApiSignUps).
    expect(html).toContain("Every paid plan adds full derived history, daily CSV/NDJSON exports, and a weekly portfolio risk digest.");
    expect(html).not.toContain("Collector");
    expect(html).toContain(`Pro (£${pro.price.amountPence / 100}/mo)`);
    expect(html).toContain(`${pro.requestsPerMonthPerAccount.toLocaleString("en-GB")} req/mo`);
    expect(html).toContain(`batches of up to ${pro.maxBatchResolveSize} SKUs`);
    expect(html).not.toMatch(RADAR_OR_ALERTS);
    // No new spread is made, so neither the title nor the search text offers them.
    expect(`${metadata.title} ${metadata.description}`).not.toMatch(/spread/i);
  });

  it("calls spreads that are no longer a week behind the last ones, not a delayed sample", async () => {
    vi.stubEnv("DATA_API_READS", "on");
    mocks.actor.mockResolvedValue(null);
    mocks.premiums.mockResolvedValueOnce({
      status: "empty", items: [], nextCursor: null, ceiling: "12", asOf: null, count: 0, complete: true, history,
    });
    const html = renderToStaticMarkup(await MarketPulsePage({ searchParams: Promise.resolve({}) }));
    expect(mocks.premiums).toHaveBeenCalledTimes(2);
    expect(html).toContain("Last cross-market spreads (sample of 1)");
    expect(html).toContain(samplePremium.asOf);
  });

  it("degrades gracefully for guests when derived storage is unavailable or empty", async () => {
    vi.stubEnv("DATA_API_READS", "on");
    mocks.actor.mockResolvedValue(null);
    mocks.latest.mockResolvedValue({
      status: "unavailable",
      items: [],
      nextCursor: null,
      ceiling: null,
      asOf: null,
      count: 0,
      complete: true,
      history,
    });
    mocks.premiums.mockResolvedValue({
      status: "unavailable",
      items: [],
      nextCursor: null,
      ceiling: null,
      asOf: null,
      count: 0,
      complete: true,
      history,
    });
    const html = renderToStaticMarkup(await MarketPulsePage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("Live derived indices are temporarily unavailable.");
    expect(html).toContain("Sign in for free access");
    expect(html).toContain('href="/membership"');
  });

  it("renders game overview, set movers, spreads and the Free 30-day badge, with no daily export and no radar", async () => {
    vi.stubEnv("DATA_API_READS", "on");
    const html = renderToStaticMarkup(
      await MarketPulsePage({ searchParams: Promise.resolve({ game: "one-piece" }) }),
    );
    expect(mocks.latest).toHaveBeenCalledTimes(1);
    expect(mocks.indices).toHaveBeenCalledTimes(2);
    expect(mocks.premiums).toHaveBeenCalledTimes(1);
    expect(html).toContain("108.4");
    expect(html).toContain(">op01<");
    expect(html).toContain("114.6");
    expect(html).toContain("+6.1%");
    expect(html).toContain("1.34×");
    expect(html).toContain("+34.0%");
    // docs/decisions/2026-12-17-cardrush-collection-removed.md: seen with figures on the page, not only without.
    expect(html).toContain("Japanese prices stopped on 27 December 2026");
    // Held CardRush prices are not shown on /prices, so its rows link nowhere.
    expect(html).not.toContain("source=cardrush");
    expect(html).toContain("Free");
    expect(html).toContain("30-day history");
    expect(html).not.toContain("/api/account/market/export?format=csv");
    // The radar is not sold: a plan without it neither reads it nor hears of it.
    expect(mocks.radar).not.toHaveBeenCalled();
    expect(html).not.toMatch(RADAR_OR_ALERTS);
  });

  it("links the rows of a market whose prices /prices still shows", async () => {
    vi.stubEnv("DATA_API_READS", "on");
    mocks.indices.mockResolvedValue({
      status: "available",
      items: [{ ...sampleSetIndex, point: { ...sampleSetIndex.point, indexKey: "one-piece:op01:tcgplayer", market: "tcgplayer", sources: ["tcgplayer"] } }],
      nextCursor: null, ceiling: "12", asOf: "2026-12-08T00:00:00.000Z", count: 1, complete: true, history,
    });
    const html = renderToStaticMarkup(await MarketPulsePage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("source=tcgplayer&amp;limit=50");
  });

  it("says a plan's window holds no spread, once the last ones are older than it", async () => {
    vi.stubEnv("DATA_API_READS", "on");
    mocks.premiums.mockResolvedValue({
      status: "empty", items: [], nextCursor: null, ceiling: "12", asOf: null, count: 0, complete: true, history,
    });
    const html = renderToStaticMarkup(await MarketPulsePage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("There is no spread for <code>one-piece</code> in the last 30 days.");
  });

  it("renders Full history and derived CSV/NDJSON exports for Collector members", async () => {
    vi.stubEnv("DATA_API_READS", "on");
    mocks.entitlement.mockResolvedValue({
      status: "ok",
      entitlement: entitlementFor("collector"),
      entitlingSubscriptions: 1,
    });
    const html = renderToStaticMarkup(
      await MarketPulsePage({ searchParams: Promise.resolve({ game: "one-piece" }) }),
    );
    expect(html).toContain("Collector");
    expect(html).toContain("Full history");
    expect(html).toContain("/api/account/market/export?format=csv&amp;date=2026-12-08");
    expect(html).toContain("/api/account/market/export?format=ndjson&amp;date=2026-12-08");
  });

  it("keeps the last spreads for Pro and Business members, dated, and says no new ones come", async () => {
    vi.stubEnv("DATA_API_READS", "on");
    mocks.entitlement.mockResolvedValue({
      status: "ok",
      entitlement: entitlementFor("pro"),
      entitlingSubscriptions: 1,
    });
    mocks.radar.mockResolvedValue({
      status: "available",
      items: [
        {
          runId: "12",
          methodVersion: "ctcg.market-derived/v1",
          asOf: "2026-12-08",
          game: "one-piece",
          setCode: "op01",
          market: "tcgplayer",
          baseMarket: "cardrush",
          ratioP25: "1.18",
          ratioMedian: "1.34",
          ratioP75: "1.52",
          spreadPercent: "34",
          direction: "market-premium",
          skuCount: 46,
          marketLanguages: ["en"],
          baseLanguages: ["ja"],
          changes: {
            d7: { baseAsOf: "2026-12-01", baseRatioMedian: "1.20", ratioChangePct: "11.67", spreadDeltaPp: "14" },
            d30: null,
          },
          regionalIndices: [],
          regionalDivergence7dPct: "10",
          signalSummary: "On 2026-12-08, tcgplayer traded 34% above cardrush (1.34x) across 46 matched cards; spread widened +14pp over 7d; 7d regional index divergence 10pp.",
          sources: ["cardrush", "tcgplayer"],
        },
      ],
      nextCursor: null,
      ceiling: "12",
      asOf: "2026-12-08T00:00:00.000Z",
      count: 1,
      complete: true,
      history: { days: null, start: null, clipped: false },
    });
    const html = renderToStaticMarkup(
      await MarketPulsePage({ searchParams: Promise.resolve({ game: "one-piece" }) }),
    );
    expect(mocks.radar).toHaveBeenCalledTimes(1);
    expect(html).toContain("Cross-Market Radar (1)");
    expect(html).toContain("+14pp");
    expect(html).toContain("10pp");
    expect(html).toContain("spread widened +14pp over 7d");
    expect(html).toContain("New spreads end by about 3 January 2027.");
  });

  it("reports missing derived tables honestly when storage is not provisioned", async () => {
    vi.stubEnv("DATA_API_READS", "on");
    mocks.latest.mockResolvedValue({
      status: "not-provisioned",
      items: [],
      nextCursor: null,
      ceiling: null,
      asOf: null,
      count: 0,
      complete: true,
      history,
    });
    const html = renderToStaticMarkup(await MarketPulsePage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("Derived market storage is not provisioned");
  });
});

describe("index history chart", () => {
  it("places levels by date and breaks the line on a missing day", async () => {
    chartReads(async () => page([
      level("2026-12-04", "100", null),
      level("2026-12-05", "102", "2026-12-04"),
      level("2026-12-07", "106", "2026-12-05"),
      level("2026-12-08", "104", "2026-12-07"),
    ]));
    const html = await render();
    expect(line(html)).toMatch(/^M0\.00 [\d.]+L25\.00 [\d.]+M75\.00 [\d.]+L100\.00 [\d.]+$/);
    expect(html).toContain("From 100.0 on 4 December 2026 to 104.0 on 8 December 2026.");
    expect(html).toContain("Lowest 100.0, highest 106.0. It started at 100 on 4 December 2026.");
    expect(html).toContain("It is not a price anyone will pay.");
  });

  it("shows a single level as a number, with no line", async () => {
    chartReads(async () => page([level("2026-12-08", "100", null)]));
    const first = await render();
    expect(first).toContain("100.0 on 8 December 2026, its first day. History is still building, so there is no line yet.");
    expect(line(first)).toBeUndefined();

    // The last day of an index that ended, at the edge of a plan's window: nothing is building.
    chartReads(async () => page([level("2026-12-08", "110.2", "2026-12-07")]));
    const only = await render();
    expect(only).toContain("110.2 on 8 December 2026, the only day to show here, so there is no line.");
    expect(only).not.toContain("still building");
  });

  it("names only the markets the reader returned, and says when a line ended", async () => {
    const tcgplayer = [level("2026-12-06", "100", null), level("2026-12-07", "101", "2026-12-06"), level("2026-12-08", "102", "2026-12-07")];
    const cardrush = [level("2026-12-06", "100", null, "cardrush"), level("2026-12-07", "99", "2026-12-06", "cardrush")];
    const chart = (html: string) => html.slice(html.indexOf('aria-labelledby="pulse-index-history"')).split("</section>")[0]!;

    chartReads(async () => page([...cardrush, ...tcgplayer]));
    expect(chart(await render())).toContain("to 99.0 on 7 December 2026, with no level since.");

    // The reader leaves out a revoked source (reads.ts, `visible`).
    chartReads(async () => page(tcgplayer));
    const html = chart(await render());
    expect(html).toContain("TCGplayer (US)");
    expect(html).not.toContain("CardRush");
    expect(html).not.toContain("no level since");
  });

  it.each(["guest", "Free member"])("gives a %s no date from before the 30-day window", async (viewer) => {
    if (viewer === "guest") mocks.actor.mockResolvedValue(null);
    const { readMarketIndices } = await vi.importActual<typeof import("@/lib/data-api/reads")>("@/lib/data-api/reads");
    // 40 daily levels up to 27 December. The database is played by its window clause, $4.
    const days = Array.from({ length: 41 }, (_, i) => new Date(Date.UTC(2026, 10, 17 + i)).toISOString().slice(0, 10));
    const rows = days.slice(1).map((asOf, i) => ({
      ...level(asOf, "104.2", days[i]!).point, _bases: {},
      _evidence: { tcgplayer: MEMBER_PRICE_POLICIES.tcgplayer.derivation.evidenceVersion },
    }));
    const runQuery = vi.fn(async (_sql: string, params: unknown[] = []) => ({
      rows: [{ ceiling: "12", items: rows.filter((row) => params[3] === null || row.asOf >= String(params[3])) }], rowCount: 1,
    }));
    mocks.indices.mockImplementation((actor, entitlement, query) => (query.scope === "sets"
      ? Promise.resolve(page([]))
      : readMarketIndices(actor, entitlement, query, { now: new Date("2026-12-27T12:00:00.000Z"), runQuery: runQuery as never })));
    const html = await render();
    expect(runQuery).toHaveBeenCalledTimes(1);
    expect(html).toContain("From 104.2 on 27 November 2026 to 104.2 on 27 December 2026.");
    expect(html).toContain("It started at 100 before 27 November 2026.");
    for (const day of days.filter((date) => date < "2026-11-27")) {
      expect(html).not.toContain(day);
      expect(html).not.toContain(`${Number(day.slice(8))} November 2026`);
    }
  });

  it("says the chart is unavailable when its read fails, and keeps the rest of the page", async () => {
    chartReads(async () => { throw new Error("read failed"); });
    const thrown = await render();
    expect(thrown).toContain("The chart is unavailable right now.");
    expect(thrown).toContain("108.4");
    expect(thrown).toContain(">op01<");

    chartReads(async () => ({ ...page([]), status: "unavailable" }));
    const reported = await render();
    expect(reported).toContain("The chart is unavailable right now.");
    expect(reported).toContain(">op01<");
  });
});
