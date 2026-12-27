import { readFileSync } from "node:fs";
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

  it("offers plain email first, and says nothing reaches us until it is sent", () => {
    expect(html).toContain("mailto:contact@cambridgetcg.com");
    expect(html.indexOf("Write to us")).toBeLessThan(html.indexOf("Or let this page write the email"));
    expect(text).toContain("What you type stays in this browser tab until you copy it or open your email, and we get it only if you send it.");
    expect(text).toContain("Nothing is sent yet. You send it from your own email");
    expect(html).toContain("<noscript>");
  });

  it("has nothing that could send it: no form, no sign-in, no request in the source", () => {
    expect(html).not.toMatch(/<form|href="\/login/);
    for (const file of ["page.tsx", "WholesaleEmail.tsx", "list.ts", "sealed-products.ts"])
      expect(readFileSync(new URL(file, import.meta.url), "utf8"), file).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|document\.cookie|new Image|\.src\s*=|"use server"/);
  });

  it("keeps the spaces around links", () => {
    expect(text).toContain("Here is what we keep, and for how long.");
  });

  it("links to what we keep about trade contacts", () => {
    expect(html).toContain('href="/privacy#trade-contacts"');
  });
});
