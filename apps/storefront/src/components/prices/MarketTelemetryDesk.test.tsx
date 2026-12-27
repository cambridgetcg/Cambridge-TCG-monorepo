import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FALLBACK_RATES } from "@/lib/fx/rates";

vi.mock("server-only", () => ({}));

import { readPublicMarketTelemetry } from "@/lib/prices/public-telemetry";
import { MarketTelemetryDesk } from "./MarketTelemetryDesk";

const LANGS = ["en", "ja", "zh-Hant", "zh-Hans", "es"] as const;

// The last CardRush index and spread: read long after they were made, they
// still come back, because the public read has no age limit.
function telemetry(readsPublished: boolean) {
  const runQuery = vi.fn()
    .mockResolvedValueOnce({ rows: [{
      game: "one-piece", market: "cardrush", level: "108.50", as_of: "2027-01-02", constituents: 12, base_7d: null, base_30d: null,
    }] })
    .mockResolvedValueOnce({ rows: [{
      game: "one-piece", set_code: "op01", market: "tcgplayer", base_market: "cardrush",
      ratio_p25: "1.12", ratio_median: "1.28", ratio_p75: "1.46", sku_count: 10, as_of: "2027-01-01",
    }] });
  return readPublicMarketTelemetry({
    readsPublished,
    runQuery,
    loadGames: async () => [],
    loadRates: async () => ({
      base: "GBP", rates: FALLBACK_RATES, source: "fallback", as_of: "2026-12-24", fetched_at: "2026-12-24T16:00:00.000Z", is_fallback: true,
    }),
  });
}

// docs/decisions/2026-12-27-plans-and-held-cardrush-prices.md
describe("MarketTelemetryDesk after CardRush collection stopped", () => {
  it.each(LANGS)("dates the last CardRush index and spread in %s and calls neither live", async (uiLang) => {
    const html = renderToStaticMarkup(<MarketTelemetryDesk telemetry={await telemetry(true)} uiLang={uiLang} />);
    expect(html).toContain("one-piece · cardrush");
    expect(html).toContain("2027-01-02");
    expect(html).toContain("op01 · tcgplayer/cardrush");
    expect(html).toContain("2027-01-01");
    // The day collection stopped, in the note above them.
    expect(html).toMatch(/27 December 2026|2026年12月27日|27 de diciembre de 2026/);
    expect(html).not.toMatch(/Derived telemetry live|指標ライブ配信|ライブ配信中|衍生指標即時|衍生指标实时|已上線|已上线|derivada en vivo|por Cambridge en vivo/);
  });

  it.each(LANGS)("puts no source beside the yen rate and no CardRush display promise in %s", async (uiLang) => {
    const html = renderToStaticMarkup(<MarketTelemetryDesk telemetry={await telemetry(false)} uiLang={uiLang} />);
    expect(html).toContain("£1 → JPY");
    expect(html).not.toContain("JP · CardRush");
    const cardrush = html.slice(html.indexOf("CardRush"), html.indexOf("TCGplayer", html.indexOf("CardRush")));
    expect(cardrush).toMatch(/27 December 2026|2026年12月27日|27 de diciembre de 2026/);
    expect(cardrush).toMatch(/No longer shown|現在は非表示|不再顯示|不再展示|Ya no se muestran/);
  });
});
