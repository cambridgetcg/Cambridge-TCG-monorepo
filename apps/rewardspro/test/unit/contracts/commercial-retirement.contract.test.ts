import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("retired commercial doors", () => {
  it("removes direct subscription creation from both route handlers", () => {
    for (const path of ["app/routes/app.billing.tsx", "app/routes/app.settings._index.tsx"]) {
      const source = read(path);
      expect(source).not.toContain("await billing.request(");
      expect(source).toContain("paidSubscriptionsRetiredResult()");
      expect(source).toContain('"cancel-subscription"');
    }
  });

  it("does not advertise purchasable plans from either public landing page", () => {
    const pages = [read("../rewardspro-site/landing/public/index.html"), read("app/routes/_index/route.tsx")];
    for (const source of pages) {
      expect(source).not.toContain("View Grow plan");
      expect(source).not.toContain("View Scale plan");
      expect(source).not.toContain("View Corporate plan");
      expect(source).not.toContain("Choose Your Plan");
      expect(source).not.toContain("pricingPlans.map");
    }
    // The home page's next step is the App Store listing, where RewardsPro is free and has no plans.
    // It links only to the listing itself (optionally with cookieless utm_* params), never to a plan or a charge.
    expect(pages[0]).toMatch(/href="https:\/\/apps\.shopify\.com\/rewards-pro(\?utm_[^"]*)?"/);
    const listingUrls = [...pages[0].matchAll(/https:\/\/apps\.shopify\.com\/[^"'\s]*/g)].map(([url]) =>
      new URL(url.replaceAll("&amp;", "&")),
    );
    expect(listingUrls.length).toBeGreaterThan(0);
    for (const url of listingUrls) {
      expect(`${url.origin}${url.pathname}`).toBe("https://apps.shopify.com/rewards-pro");
      for (const key of url.searchParams.keys()) {
        expect(key).toMatch(/^utm_(source|medium|campaign)$/);
      }
    }
    expect(pages[0]).toContain("Existing account support");
  });
});
