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

  it("says who can buy from 2027, and that a late payment can still be taken", () => {
    const html = renderToStaticMarkup(<DataApiTermsPage />);

    expect(html).toContain("Who can buy, from 23:00 UTC on 31 December 2026:");
    expect(html).toContain("you keep your consumer rights whatever you ticked");
    expect(html).toContain("still try your card for the full price");
    expect(html).toContain("Cancelling stops later renewals, not a payment that is already late.");
    expect(html).toContain("While a payment is late you can cancel, but not switch.");
  });

  // docs/decisions/2026-12-29-one-key-for-a-persons-agent.md
  it("says what using a key leaves behind, who answers for it and where it can be ended", () => {
    const html = renderToStaticMarkup(<DataApiTermsPage />);

    expect(html).toContain("one date, the UTC day each key was last used");
    expect(html).not.toContain("only aggregate counts");
    expect(html).toContain("whoever makes a key answers for what is done with it, until it ends.");
    expect(html).toMatch(/You can end one at any time at <a [^>]*href="\/account\/data"/);
    expect(html).toContain("We can end one too");
  });

  // docs/decisions/2026-12-27-plans-and-held-cardrush-prices.md
  it("sells no price alerts or new spreads, and does not say CardRush prices are shown", () => {
    const html = renderToStaticMarkup(<DataApiTermsPage />);

    expect(html).toContain("We stopped collecting CardRush prices on 27 December 2026");
    expect(html).toContain("raw CardRush prices are no longer shown");
    expect(html).not.toMatch(/alerts/i);
  });
});
