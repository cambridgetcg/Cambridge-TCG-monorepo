import { describe, expect, it, vi } from "vitest";
import { FALLBACK_RATES, type RateTable } from "@/lib/fx/rates";

vi.mock("server-only", () => ({}));

import { readPublicMarketTelemetry } from "./public-telemetry";

const MOCK_RATES: RateTable = {
  base: "GBP",
  rates: FALLBACK_RATES,
  source: "fallback",
  as_of: "2026-05-14",
  fetched_at: "2026-05-14T00:00:00.000Z",
  is_fallback: true,
};

describe("readPublicMarketTelemetry", () => {
  it("returns honest staged posture when DATA_API_READS is off and preserves live catalog counts", async () => {
    const runQuery = vi.fn();
    const snapshot = await readPublicMarketTelemetry({
      readsPublished: false,
      runQuery,
      loadRates: async () => MOCK_RATES,
      loadGames: async () => [
        { code: "op", slug: "one-piece", name: "One Piece TCG", card_count: 3956, image_url: null },
        { code: "pkm", slug: "pokemon", name: "Pokémon TCG", card_count: 6370, image_url: null },
      ],
    });

    expect(runQuery).not.toHaveBeenCalled();
    expect(snapshot.catalogAvailable).toBe(true);
    expect(snapshot.totalObservedCards).toBe(10326);
    expect(snapshot.observedGameCount).toBe(2);
    expect(snapshot.derivedStatus).toBe("staged");
    expect(snapshot.indices).toEqual([]);
    expect(snapshot.premiums).toEqual([]);
    expect(snapshot.pullSummary.trackedGames).toBe(13);
  });

  it("reads live derived indices and premiums when DATA_API_READS is on", async () => {
    const runQuery = vi
      .fn()
      .mockResolvedValueOnce({
        rows: [
          {
            game: "one-piece",
            market: "cardrush",
            level: "108.50",
            as_of: "2026-12-10",
            constituents: 42,
            base_7d: "100.00",
            base_30d: "95.00",
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            game: "one-piece",
            set_code: "op01",
            market: "tcgplayer",
            base_market: "cardrush",
            ratio_p25: "1.12",
            ratio_median: "1.28",
            ratio_p75: "1.46",
            sku_count: 19,
            as_of: "2026-12-10",
          },
        ],
      });

    const snapshot = await readPublicMarketTelemetry({
      readsPublished: true,
      runQuery,
      loadRates: async () => MOCK_RATES,
      loadGames: async () => [],
    });

    expect(snapshot.derivedStatus).toBe("live");
    expect(snapshot.indices).toHaveLength(1);
    expect(snapshot.indices[0]).toMatchObject({
      game: "one-piece",
      market: "cardrush",
      level: "108.50",
      constituents: 42,
    });
    expect(snapshot.indices[0].change7d).toBeTruthy();
    expect(snapshot.premiums).toHaveLength(1);
    expect(snapshot.premiums[0].ratioMedian).toBe("1.28");
    // Neither query bounds a row's age, so the text and each row carry the dates.
    expect(snapshot.indices[0].asOf).toBe("2026-12-10");
    expect(snapshot.premiums[0].asOf).toBe("2026-12-10");
    expect(snapshot.derivedReason).toContain("each with its own date");
    expect(snapshot.derivedReason).toContain("stopped collecting CardRush prices on 27 December 2026");
    expect(snapshot.derivedReason).not.toMatch(/\blive\b/i);
    expect(snapshot.sources.find(({ id }) => id === "cardrush")?.access).toMatch(/^No longer shown/);
  });

  it("degrades gracefully when catalog and derived DB are unavailable", async () => {
    const snapshot = await readPublicMarketTelemetry({
      readsPublished: true,
      runQuery: vi.fn().mockRejectedValue(new Error("db down")),
      loadRates: async () => MOCK_RATES,
      loadGames: async () => {
        throw new Error("catalog down");
      },
    });

    expect(snapshot.catalogAvailable).toBe(false);
    expect(snapshot.totalObservedCards).toBe(0);
    expect(snapshot.derivedStatus).toBe("unavailable");
  });
});
