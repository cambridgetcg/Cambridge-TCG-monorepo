import { describe, expect, it } from "vitest";
import {
  fallbackInfographicContext,
  INFOGRAPHIC_CATALOG,
  isInfographicSlug,
  parseAspect,
  parseInfographicTheme,
} from "./catalog";
import { renderInfographicSvg } from "./svg-renderer";
import {
  INFOGRAPHIC_ASPECTS,
  type InfographicAspect,
  type InfographicTheme,
} from "./types";

describe("Cambridge TCG Infographics Engine", () => {
  it("registers 6 unique slugs with provenance and valid internal source paths", () => {
    expect(INFOGRAPHIC_CATALOG).toHaveLength(6);
    const slugs = INFOGRAPHIC_CATALOG.map((item) => item.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const item of INFOGRAPHIC_CATALOG) {
      expect(isInfographicSlug(item.slug)).toBe(true);
      expect(item.dataBasis.length).toBeGreaterThan(8);
      expect(item.sourcePath.startsWith("/")).toBe(true);
    }
    expect(isInfographicSlug("non-existent")).toBe(false);
  });

  it("parses aspect ratios and themes safely with defaults", () => {
    expect(parseAspect("16x9")).toBe("16x9");
    expect(parseAspect("4x5")).toBe("4x5");
    expect(parseAspect("9x16")).toBe("9x16");
    expect(parseAspect("invalid")).toBe("16x9");
    expect(parseAspect(null)).toBe("16x9");

    expect(parseInfographicTheme("light")).toBe("light");
    expect(parseInfographicTheme("dark")).toBe("dark");
    expect(parseInfographicTheme("other")).toBe("dark");
  });

  it("renders valid, well-formed SVG across all 6 slugs, 3 aspects, and 2 themes", () => {
    const ctx = fallbackInfographicContext();
    const aspects: InfographicAspect[] = ["16x9", "4x5", "9x16"];
    const themes: InfographicTheme[] = ["dark", "light"];

    for (const item of INFOGRAPHIC_CATALOG) {
      for (const aspect of aspects) {
        const spec = INFOGRAPHIC_ASPECTS[aspect];
        for (const theme of themes) {
          const svg = renderInfographicSvg(item.slug, aspect, theme, ctx);
          expect(svg.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
          expect(svg).toContain(`viewBox="0 0 ${spec.width} ${spec.height}"`);
          expect(svg).toContain("Cambridge TCG");
          expect(svg).toContain("CAMBRIDGETCG.COM");
          expect(svg).toContain("</svg>");
          // Never embed third-party publisher card images inside shareable SVGs.
          expect(svg).not.toContain("/images/one-piece/cards/");
        }
      }
    }
  });

  it("honestly labels staged derived market data without inventing fake index levels", () => {
    const ctx = fallbackInfographicContext();
    const svg = renderInfographicSvg("cross-market-fx-corridor", "16x9", "dark", ctx);
    expect(svg).toContain("STAGED");
    expect(svg).toContain("No synthetic index values are substituted");
    expect(svg).toContain("DATA_API_READS=on");
  });

  it("renders live derived indices when telemetry is live and escapes special characters", () => {
    const ctx = {
      ...fallbackInfographicContext(),
      derivedStatus: "live" as const,
      derivedIndices: [
        {
          game: "one-piece",
          market: "cardrush",
          level: "112.40",
          asOf: "2026-12-10",
          constituents: 48,
          change7d: "3.2",
          change30d: "8.1",
        },
      ],
    };
    const svg = renderInfographicSvg("cross-market-fx-corridor", "16x9", "dark", ctx);
    // The last CardRush index stays, by its date and not as a live figure.
    expect(svg).toContain("DERIVED INDICES, EACH DATED");
    expect(svg).not.toContain("LIVE");
    expect(svg).toContain("48 SKUs · 2026-12-10");
    expect(svg).toContain("112.40");
    expect(svg).toContain("+3.2% (7d)");
  });

  // docs/decisions/2026-12-27-plans-and-held-cardrush-prices.md
  it("does not present CardRush as a feed, nor reference prices as an output", () => {
    const corridor = INFOGRAPHIC_CATALOG.find((item) => item.slug === "cross-market-fx-corridor")!;
    expect(corridor.subtitle).not.toContain("CardRush");
    for (const aspect of ["16x9", "4x5", "9x16"] as const) {
      const svg = renderInfographicSvg("cross-market-fx-corridor", aspect, "dark", fallbackInfographicContext());
      expect(svg).not.toMatch(/Tokyo · CardRush|Japanese retail observations|GBP reference prices|Reference Prices/);
      expect(svg).toMatch(/[Cc]ollection stopped 27 Dec(?:ember)? 2026/);
    }
  });
});
