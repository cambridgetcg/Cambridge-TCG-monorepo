import { beforeEach, describe, expect, it, vi } from "vitest";

const wholesale = vi.hoisted(() => ({
  fetchGamesDetailed: vi.fn(),
  fetchSetsDetailed: vi.fn(),
  fetchPrices: vi.fn(),
}));
vi.mock("@/lib/wholesale/client", () => wholesale);
vi.mock("@/lib/fx/rates", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/fx/rates")>()),
  fetchRates: async () => ({}),
}));
vi.mock("@/lib/fx/currency-server", () => ({ getDisplayCurrency: async () => "GBP" }));

import * as route from "./page";

const props = (game = "one-piece", set = "op01") => ({
  params: Promise.resolve({ game, set }),
  searchParams: Promise.resolve({}),
});
const open = (game?: string) => route.default(props(game)).then(
  () => "rendered",
  (error: Error & { digest?: string }) => error.digest ?? error.message,
);
const OUTAGE = "Structural catalog temporarily unavailable";
const set = { code: "OP01", name: "Romance Dawn", game_code: "OP", card_count: 1, release_date: null };

beforeEach(() => {
  wholesale.fetchGamesDetailed.mockReset().mockResolvedValue({ games: [], source: "wholesale-db" });
  wholesale.fetchSetsDetailed.mockReset().mockResolvedValue({ sets: [], source: "wholesale-db" });
  wholesale.fetchPrices.mockReset().mockResolvedValue({ count: 0, total: 0, items: [], source: "wholesale-db" });
});

describe("/prices/[game]/[set]", () => {
  it("lists no sets at build time, where an outage would break every set page", () => {
    expect(route).not.toHaveProperty("generateStaticParams");
  });

  it("is a 404 for a set the catalogue does not have", async () => {
    expect(await route.generateMetadata(props())).toMatchObject({ robots: { index: false } });
    expect(await open()).toContain("404");
  });

  it("is an error, not a missing set, when the set list cannot be read", async () => {
    wholesale.fetchSetsDetailed.mockResolvedValue({ sets: [], source: "unavailable" });
    expect(await route.generateMetadata(props())).toEqual({ title: "Card prices — Cambridge TCG" });
    expect(await open()).toBe(OUTAGE);
  });

  it("does not call a known set empty when its cards cannot be read", async () => {
    wholesale.fetchSetsDetailed.mockResolvedValue({ sets: [set], source: "wholesale-db" });
    expect(await open()).toBe("rendered");
    wholesale.fetchPrices.mockResolvedValue({ count: 0, total: 0, items: [], source: "unavailable" });
    expect(await open()).toBe(OUTAGE);
  });

  it("does not call an uncurated game missing when the game list cannot be read", async () => {
    expect(await open("uncurated")).toContain("404");
    wholesale.fetchGamesDetailed.mockResolvedValue({ games: [], source: "unavailable" });
    expect(await route.generateMetadata(props("uncurated"))).toEqual({ title: "Card prices — Cambridge TCG" });
    expect(await open("uncurated")).toBe(OUTAGE);
  });
});
