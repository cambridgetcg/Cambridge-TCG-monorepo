import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import GuidesIndex, { metadata } from "./page";

describe("/guides collector handbook index", () => {
  it("renders all six collector guides with editorial structure and cross-links", () => {
    const html = renderToStaticMarkup(<GuidesIndex />);

    expect(html).toContain('lang="en"');
    expect(html).toContain("Guides");
    expect(html).toContain('href="/guides/read-a-card"');
    expect(html).toContain('href="/guides/buying"');
    expect(html).toContain('href="/guides/condition"');
    expect(html).toContain('href="/guides/condition/checklist"');
    expect(html).toContain('href="/guides/from-japan"');
    expect(html).toContain('href="/guides/how-to-play"');
    expect(html).toContain("New paid commerce on Cambridge TCG is retired.");
    expect(html).toContain('href="/agents/guides"');
    expect(html).toContain('href="/blog"');
    expect(html).toContain('href="/blog/authentication"');
    expect(html).toContain('href="/blog/scams"');
    expect(metadata.alternates).toEqual({ canonical: "https://cambridgetcg.com/guides" });
  });
});
