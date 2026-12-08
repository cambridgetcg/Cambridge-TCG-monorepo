import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import GuidesIndexPage from "./page";
import GuidePage from "./[slug]/page";
import { GUIDES } from "@/lib/guides";

describe("agent integration guides UI", () => {
  it("renders the guides index inside PageLayout main landmark with every guide and the data-operations starting point", async () => {
    const markup = renderToStaticMarkup(await GuidesIndexPage());
    expect(markup).toContain("<main");
    expect(markup).toContain("Integration guides");
    expect(markup).toContain("Start here");
    expect(markup).toContain("/api/v1/guides");
    expect(markup).toContain("kind: guide-feedback");
    for (const guide of GUIDES) {
      expect(markup).toContain(`href="/agents/guides/${guide.slug}"`);
      expect(markup).toContain(
        guide.title.replace(/&/g, "&amp;").replace(/'/g, "&#x27;"),
      );
    }
  });

  it("renders the modern data-operations guide with HTTP, MCP 2026-07-28, and Cardmarket pause boundaries", async () => {
    const markup = renderToStaticMarkup(
      await GuidePage({ params: Promise.resolve({ slug: "data-operations" }) }),
    );
    expect(markup).toContain("<main");
    expect(markup).toContain("/api/v1/data/operations");
    expect(markup).toContain("/api/mcp/data");
    expect(markup).toContain("2026-07-28");
    expect(markup).toContain("Accept: application/json, text/event-stream");
    expect(markup).toContain("CTCG_MEMBER_TOKEN");
    expect(markup).toContain("24 November 2026");
    expect(markup).toContain('href="/api/v1/guides/data-operations"');
    expect(markup).toContain('href="/agents/guides/first-request"');
    expect(markup).not.toContain("ctcg_member_");
    expect(markup).not.toContain("dist/data.js");
  });
});
