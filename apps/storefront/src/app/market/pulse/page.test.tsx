import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { entitlementFor } from "@/lib/data-api/plans";
import type { IndexEntry } from "@/lib/data-api/reads";
import type { MarketPremium } from "@cambridge-tcg/data-spec";

vi.mock("server-only", () => ({}));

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

import MarketPulsePage from "./page";

const history = { days: 365, start: "2025-12-08", clipped: false };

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

  it("renders a public derived market preview with live indices, delayed spread sample, and sign-in/Pro CTAs for guests", async () => {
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
    expect(html).toContain("Unlock live Cross-Market Spread Radar");
    expect(html).toContain('href="/membership"');
    expect(html).not.toContain("Retired P2P open-order spreads");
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

  it("renders game overview, set movers, JP/US/EU spreads, Free 30-day badge (no daily export), and Pro upgrade CTA when live", async () => {
    vi.stubEnv("DATA_API_READS", "on");
    const html = renderToStaticMarkup(
      await MarketPulsePage({ searchParams: Promise.resolve({ game: "one-piece" }) }),
    );
    expect(mocks.latest).toHaveBeenCalledTimes(1);
    expect(mocks.indices).toHaveBeenCalledTimes(1);
    expect(mocks.premiums).toHaveBeenCalledTimes(1);
    expect(html).toContain("108.4");
    expect(html).toContain(">op01<");
    expect(html).toContain("114.6");
    expect(html).toContain("+6.1%");
    expect(html).toContain("1.34×");
    expect(html).toContain("+34.0%");
    // docs/decisions/2026-12-17-cardrush-collection-removed.md: seen with figures on the page, not only without.
    expect(html).toContain("Japanese prices stopped on 27 December 2026");
    expect(html).toContain("source=cardrush&amp;limit=50");
    expect(html).toContain("Free");
    expect(html).toContain("30-day history");
    expect(html).not.toContain("/api/account/market/export?format=csv");
    // Free plan sees upgrade prompt for Cross-Market Radar without querying radar storage.
    expect(mocks.radar).not.toHaveBeenCalled();
    expect(html).toContain("Compare Pro &amp; Business plans");
    expect(html).toContain('href="/membership"');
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

  it("loads and renders live Cross-Market Radar for Pro and Business members", async () => {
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
          signalSummary: "tcgplayer trades 34% above cardrush (1.34x) across 46 matched cards; spread widened +14pp over 7d; 7d regional index divergence 10pp.",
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
