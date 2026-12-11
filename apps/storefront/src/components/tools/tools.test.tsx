import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FALLBACK_RATES, type RateTable } from "@/lib/fx/rates";
import { PullOddsCalculator } from "./PullOddsCalculator";
import { ImportCostCalculator } from "./ImportCostCalculator";
import { SellerMarginWorkspace } from "./SellerMarginWorkspace";
import { GradingRoiCalculator } from "./GradingRoiCalculator";
import { DrawOddsCalculator } from "./DrawOddsCalculator";
import { DataPlatformCtaStrip } from "./DataPlatformCtaStrip";

const MOCK_FX: RateTable = {
  base: "GBP",
  rates: {
    ...FALLBACK_RATES,
    GBP: 1,
    USD: 1.3,
    EUR: 1.2,
    JPY: 210,
    HKD: 10.19,
    CHF: 1.12,
  },
  source: "ecb.europa.eu",
  as_of: "2026-12-10",
  fetched_at: "2026-12-10T12:00:00.000Z",
  is_fallback: false,
};

describe("Tier 1 interactive TCG tool components", () => {
  it("renders PullOddsCalculator with game pre-selection and shareable card controls", () => {
    const html = renderToStaticMarkup(<PullOddsCalculator initialGameSlug="pokemon" embedded />);
    expect(html).toContain("Special Illustration Rare");
    expect(html).toContain("50% odds mark");
    expect(html).toContain("Download PNG");
    expect(html).toContain("Download SVG");
  });

  it("renders ImportCostCalculator with live ECB FX badge and itemized landed breakdown", () => {
    const html = renderToStaticMarkup(<ImportCostCalculator fxRates={MOCK_FX} />);
    expect(html).toContain("Japan (Remambo)");
    expect(html).toContain("ECB 2026-12-10");
    expect(html).toContain("Total landed cost");
    expect(html).toContain("Download PNG");
  });

  it("renders SellerMarginWorkspace with all 7 channels and buylist desk tab", () => {
    const html = renderToStaticMarkup(<SellerMarginWorkspace fxRates={MOCK_FX} />);
    expect(html).toContain("Channel Margin Comparator");
    expect(html).toContain("Card-Show Buylist Desk");
    expect(html).toContain("Cardmarket · Private Seller");
    expect(html).toContain("eBay (Standard / Business)");
    expect(html).toContain("TCGplayer");
    expect(html).toContain("Whatnot");
  });

  it("renders GradingRoiCalculator with CGC UK / PSA presets and breakeven readout", () => {
    const html = renderToStaticMarkup(<GradingRoiCalculator fxRates={MOCK_FX} />);
    expect(html).toContain("CGC UK");
    expect(html).toContain("PSA · Regular");
    expect(html).toContain("Breakeven Gem-10 rate");
    expect(html).toContain("/guides/condition/checklist");
  });

  it("renders DrawOddsCalculator with game presets, mulligan rules, and combo toggle", () => {
    const html = renderToStaticMarkup(<DrawOddsCalculator />);
    expect(html).toContain("One Piece TCG");
    expect(html).toContain("Pokémon TCG");
    expect(html).toContain("Disney Lorcana");
    expect(html).toContain("2-Group Combo Check");
    expect(html).toContain("Turn-by-turn cumulative probability");
  });

  it("renders DataPlatformCtaStrip linking visitors to Market Pulse and Membership plans", () => {
    const html = renderToStaticMarkup(<DataPlatformCtaStrip context="import" />);
    expect(html).toContain('href="/market/pulse"');
    expect(html).toContain('href="/membership"');
    expect(html).toContain("Market Pulse");
    expect(html).toContain("Data API &amp; MCP plans");
  });
});
