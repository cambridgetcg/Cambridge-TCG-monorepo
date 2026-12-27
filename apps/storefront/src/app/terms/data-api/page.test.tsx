import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import DataApiTermsPage from "./page";

describe("/terms/data-api page", () => {
  it("publishes plain-language membership & derived market data terms, plan boundaries, and AI/raw-price limits", () => {
    const html = renderToStaticMarkup(<DataApiTermsPage />);

    expect(html).toContain("Membership &amp; Data-API Terms");
    expect(html).toContain("ctcg.market-derived/v1");
    expect(html).toContain("Collector");
    expect(html).toContain("Pro");
    expect(html).toContain("Business");
    expect(html).toContain("not CC0");
    expect(html).toContain("not licensed for AI model training");
    expect(html).toContain("No raw third-party price resale");
    expect(html).toContain("England &amp; Wales");
    expect(html).toContain('href="/membership"');
    expect(html).toContain('href="/account/data"');
    expect(html).toContain('href="/contact"');
  });

  // docs/decisions/2026-12-27-plans-and-held-cardrush-prices.md
  it("sells no price alerts or new spreads, and does not say CardRush prices are shown", () => {
    const html = renderToStaticMarkup(<DataApiTermsPage />);

    expect(html).toContain("We stopped collecting CardRush prices on 27 December 2026");
    expect(html).toContain("raw CardRush prices are no longer shown");
    expect(html).not.toMatch(/alerts/i);
  });
});
