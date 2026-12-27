import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const wholesale = vi.hoisted(() => ({
  fetchGamesDetailed: vi.fn(),
  fetchPrices: vi.fn(),
  fetchSetsDetailed: vi.fn(),
  fetchAggregatorCoverage: vi.fn(),
}));
vi.mock("@/lib/wholesale/client", () => wholesale);
vi.mock("@/lib/fx/rates", () => ({ fetchRates: async () => ({}) }));
vi.mock("@/lib/fx/currency-server", () => ({ getDisplayCurrency: async () => "GBP" }));
vi.mock("@/components/CurrencySelector", () => ({
  CurrencySelector: () => <div>Currency selector</div>,
  RateTablePanel: () => <div>Recorded exchange rates</div>,
  CurrencyWhyLink: () => <a href="/methodology/currency">Currency methodology</a>,
}));
vi.mock("@/lib/ui", () => ({
  Audience: () => null,
  Provenance: ({ kind, source }: { kind: string; source: string }) => (
    <span data-provenance={`${kind}|${source}`} />
  ),
  WhyLink: ({ href, label }: { href: string; label: string }) => <a href={href}>{label}</a>,
}));

import PriceGuidePerGamePage, { generateMetadata } from "./page";

beforeEach(() => {
  for (const fn of Object.values(wholesale)) fn.mockReset();
  wholesale.fetchGamesDetailed.mockResolvedValue({ games: [], source: "wholesale-db" });
  wholesale.fetchAggregatorCoverage.mockResolvedValue(null);
});

describe("/prices/[game] page", () => {
  it("reports unavailable provenance when wholesale returns zero sets and zero cards, and collapses currency tools", async () => {
    wholesale.fetchSetsDetailed.mockResolvedValue({ sets: [], source: "wholesale-db" });
    wholesale.fetchPrices.mockResolvedValue({ items: [], total: 0 });

    const markup = renderToStaticMarkup(
      await PriceGuidePerGamePage({ params: Promise.resolve({ game: "one-piece" }) }),
    );

    expect(markup).toContain("<main");
    expect(markup).toContain('data-provenance="unavailable|wholesale catalog"');
    expect(markup).not.toContain('data-provenance="synced|wholesale catalog"');
    expect(markup).toContain("Display currency &amp; reference exchange rates");
    expect(markup).not.toContain("#6a5a8f");
  });

  it("still opens a curated game in an outage, without saying it has no sets", async () => {
    wholesale.fetchPrices.mockResolvedValue({ items: [], total: 0, source: "unavailable" });
    const open = async () => renderToStaticMarkup(
      await PriceGuidePerGamePage({ params: Promise.resolve({ game: "one-piece" }) }),
    );
    wholesale.fetchSetsDetailed.mockResolvedValue({ sets: [], source: "wholesale-db" });
    expect(await open()).toContain("No sets in the catalog for this game yet");
    wholesale.fetchSetsDetailed.mockResolvedValue({ sets: [], source: "unavailable" });
    const outage = await open();
    expect(outage).toContain("The set list can’t be loaded right now");
    expect(outage).not.toContain("No sets in the catalog");
  });

  it("is a 404 for an unknown game and an error, not a 404, when the game list cannot be read", async () => {
    const params = () => ({ params: Promise.resolve({ game: "uncurated" }) });
    await expect(PriceGuidePerGamePage(params())).rejects.toMatchObject({ digest: expect.stringContaining("404") });
    wholesale.fetchGamesDetailed.mockResolvedValue({ games: [], source: "unavailable" });
    expect(await generateMetadata(params())).toEqual({ title: "Card prices — Cambridge TCG" });
    await expect(PriceGuidePerGamePage(params())).rejects.toThrow("Structural catalog temporarily unavailable");
  });
});
