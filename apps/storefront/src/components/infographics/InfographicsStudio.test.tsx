import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { fallbackInfographicContext, INFOGRAPHIC_CATALOG } from "@/lib/infographics/catalog";
import { InfographicsStudio } from "./InfographicsStudio";

describe("InfographicsStudio", () => {
  it("renders all 6 infographic templates, format buttons, and PNG/SVG download links", () => {
    const html = renderToStaticMarkup(
      <InfographicsStudio context={fallbackInfographicContext()} />,
    );
    expect(html).toContain("16:9 Landscape");
    expect(html).toContain("4:5 Portrait");
    expect(html).toContain("9:16 Vertical");
    expect(html).toContain("Obsidian Dark");
    expect(html).toContain("Swiss Light");
    expect(html).toContain("/api/infographics/pull-rate-transparency?format=png");
    expect(html).toContain("/api/infographics/pull-rate-transparency?format=svg");
    for (const item of INFOGRAPHIC_CATALOG) {
      expect(html).toContain(item.title);
    }
  });
});
