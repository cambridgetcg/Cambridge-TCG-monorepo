import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const wholesale = vi.hoisted(() => ({
  fetchGames: vi.fn(),
  fetchPrices: vi.fn(),
  fetchSets: vi.fn(),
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

import PriceGuidePerGamePage from "./page";

beforeEach(() => {
  for (const fn of Object.values(wholesale)) fn.mockReset();
  wholesale.fetchGames.mockResolvedValue([]);
  wholesale.fetchAggregatorCoverage.mockResolvedValue(null);
});

describe("/prices/[game] page", () => {
  it("reports unavailable provenance when wholesale returns zero sets and zero cards, and collapses currency tools", async () => {
    wholesale.fetchSets.mockResolvedValue([]);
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
});
