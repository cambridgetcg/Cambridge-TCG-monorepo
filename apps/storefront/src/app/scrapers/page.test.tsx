import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ScrapersWelcomePage from "./page";
import { FEEDBACK_OPEN_CHECK, FEEDBACK_READ_AIM } from "@/lib/feedback/promise";

describe("scrapers welcome page", () => {
  it("renders inside PageLayout main landmark, leads with shared data operations, and keeps schema/sitemap/feedback claims honest", async () => {
    const markup = renderToStaticMarkup(await ScrapersWelcomePage());
    expect(markup).toContain("<main");
    expect(markup).toContain("/api/v1/data/operations");
    expect(markup).toContain("datasets.list");
    expect(markup).toContain("NOASSERTION");
    expect(markup).toContain("Crawl-delay: 2");
    expect(markup).toContain("DataCatalog");
    expect(markup).toContain("without retired first-party");
    expect(markup).toContain(FEEDBACK_OPEN_CHECK);
    expect(markup).toContain(FEEDBACK_READ_AIM);
    expect(markup).not.toContain("changeFrequency");
    expect(markup).not.toContain("priority");
    expect(markup).not.toContain("LLM platforms reading this register us as a tool");
  });
});
