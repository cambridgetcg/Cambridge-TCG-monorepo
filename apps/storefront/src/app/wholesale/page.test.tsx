import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import WholesalePage, { metadata } from "./page";

const html = renderToStaticMarkup(<WholesalePage />);
const text = html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");

describe("/wholesale", () => {
  it("says the service is new, free and introductions only, for singles as well as sealed", () => {
    expect(text).toContain("starting a free service that introduces card shops to smaller wholesalers and resellers");
    expect(text).toContain("singles as well as sealed products");
    expect(text).toContain("We don’t hold the stock, take the payment or charge a fee.");
    expect(metadata.description).toContain("starting a free service");
  });

  it("promises no name is passed on without a yes, and no check of the goods", () => {
    expect(text).toContain("We give your name to the other only if you say yes.");
    expect(text).toContain("We don’t check the goods");
    expect(text).toContain("We aren’t an official distributor for any card publisher.");
  });

  it("collects nothing: an email address, and no form or sign-in", () => {
    expect(html).toContain("mailto:contact@cambridgetcg.com");
    expect(html).not.toMatch(/<form|<input|<button|href="\/login/);
  });

  it("keeps the spaces around links and bold words", () => {
    expect(text).toContain("Email contact@cambridgetcg.com with your business name");
    expect(text).toContain("Buying? Name the products");
    expect(text).toContain("Selling? Tell us the games");
    expect(text).toContain("Here is what we keep, and for how long.");
  });

  it("links to what we keep about trade contacts", () => {
    expect(html).toContain('href="/privacy#trade-contacts"');
  });
});
