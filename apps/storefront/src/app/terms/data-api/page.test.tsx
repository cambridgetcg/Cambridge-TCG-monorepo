import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DATA_API_PLANS_VERSION } from "@/lib/data-api/plans";
import DataApiTermsPage from "./page";

describe("/terms/data-api page", () => {
  it("publishes plain-language derived market data terms, current plan limits, and AI/raw-price boundaries", () => {
    const html = renderToStaticMarkup(<DataApiTermsPage />);

    expect(html).toContain("Data API &amp; Derived Market Data Terms");
    expect(html).toContain("ctcg.market-derived/v1");
    expect(html).toContain(DATA_API_PLANS_VERSION);
    expect(html).toContain("not CC0");
    expect(html).toContain("Not licensed for AI model training");
    expect(html).toContain("never raw provider prices");
    expect(html).toContain("£0");
    expect(html).toContain("£15/mo");
    expect(html).toContain("£150/yr");
    expect(html).toContain("£49/mo");
    expect(html).toContain("£490/yr");
    expect(html).toContain("50,000/mo");
    expect(html).toContain("300,000/mo");
    expect(html).toContain("2,000,000/mo");
    expect(html).toContain("25 SKUs/req");
    expect(html).toContain("100 SKUs/req");
    expect(html).toContain("250 SKUs/req");
    expect(html).toContain("aggregate per-minute counts per key and aggregate monthly request counts");
    expect(html).toContain("England &amp; Wales");
    expect(html).toContain("Honest gaps");
    expect(html).toContain('href="/terms"');
    expect(html).toContain('href="/account/data"');
    expect(html).toContain('href="/market/pulse"');
    expect(html).toContain('href="/methodology/member-pricing"');
  });
});
