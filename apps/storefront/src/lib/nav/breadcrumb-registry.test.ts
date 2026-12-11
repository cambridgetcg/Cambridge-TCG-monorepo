import { describe, expect, it } from "vitest";
import {
  BREADCRUMB_REGISTRY,
  resolveBreadcrumbs,
} from "./breadcrumb-registry";

describe("storefront breadcrumb registry", () => {
  it("keeps patterns unique and every trail ending on the current page", () => {
    const patterns = BREADCRUMB_REGISTRY.map((entry) => entry.pattern);

    expect(new Set(patterns).size).toBe(patterns.length);
    for (const entry of BREADCRUMB_REGISTRY) {
      expect(entry.pattern.startsWith("/")).toBe(true);
      expect(entry.steps.length).toBeGreaterThan(0);
      expect(entry.steps.at(-1)?.href).toBeUndefined();
    }
  });

  it("prefers the most specific pattern over a dynamic sibling", () => {
    expect(resolveBreadcrumbs("/prices/one-piece/movers")).toEqual([
      { label: "Prices", href: "/prices" },
      { label: "one-piece", href: "/prices/one-piece" },
      { label: "Movers" },
    ]);
  });

  it("decodes labels while preserving encoded link destinations", () => {
    expect(resolveBreadcrumbs("/u/Ada%20Lovelace/trust")).toEqual([
      { label: "Community", href: "/community" },
      { label: "@Ada Lovelace", href: "/u/Ada%20Lovelace" },
      { label: "Trust" },
    ]);
  });

  it("only exposes root-owned trails to the global slot", () => {
    expect(resolveBreadcrumbs("/u/collector", "global")).not.toBeNull();
    expect(resolveBreadcrumbs("/c/cambridge-card-club", "global")).not.toBeNull();
    expect(resolveBreadcrumbs("/auctions/sell", "global")).not.toBeNull();
    expect(resolveBreadcrumbs("/prices/one-piece/op01", "global")).toBeNull();
    expect(resolveBreadcrumbs("/account/trades/42/review", "global")).toBeNull();
    expect(resolveBreadcrumbs("/play/adventure/3", "global")).toBeNull();
  });

  it("registers the public dynamic detail routes that were previously missing", () => {
    const patterns = new Set(BREADCRUMB_REGISTRY.map((entry) => entry.pattern));

    for (const pattern of [
      "/c/:slug",
      "/decks/:slug",
      "/artists/:slug",
      "/bounty/verify/:id",
      "/product/:sku",
      "/pulls/:game",
      "/rewards/mystery-boxes/:id",
      "/rewards/raffles/:id",
    ]) {
      expect(patterns.has(pattern)).toBe(true);
    }
  });

  it("resolves the artist, pull-rate, and bounty compatibility trails", () => {
    expect(resolveBreadcrumbs("/artists/Ada%20Lovelace")).toEqual([
      { label: "Artists", href: "/artists" },
      { label: "Ada Lovelace" },
    ]);
    expect(resolveBreadcrumbs("/pulls/one-piece")).toEqual([
      { label: "Pull rates", href: "/pulls" },
      { label: "one-piece" },
    ]);
    expect(resolveBreadcrumbs("/bounty/verify/pull-42")).toEqual([
      { label: "Verify", href: "/verify" },
      { label: "Pull pull-42" },
    ]);
  });

  it("keeps the PRISM preview and terms in one exact trail", () => {
    expect(resolveBreadcrumbs("/prism-signals")).toBeNull();
    expect(resolveBreadcrumbs("/prism-signals/terms", "global")).toEqual([
      { label: "PRISM Signals", href: "/prism-signals" },
      { label: "Preview terms" },
    ]);
    expect(resolveBreadcrumbs("/prism-signals/beta", "global")).toEqual([
      { label: "PRISM Signals", href: "/prism-signals" },
      { label: "Closed-beta interest" },
    ]);
  });

  it("registers and resolves all blog, set dossier, authentication, scam and studio trails", () => {
    expect(resolveBreadcrumbs("/blog/sets", "global")).toEqual([
      { label: "Research Blog", href: "/blog" },
      { label: "Booster Set Hits" },
    ]);
    expect(resolveBreadcrumbs("/blog/authentication", "global")).toEqual([
      { label: "Research Blog", href: "/blog" },
      { label: "Fake Detection" },
    ]);
    expect(resolveBreadcrumbs("/blog/scams", "global")).toEqual([
      { label: "Research Blog", href: "/blog" },
      { label: "Scam Forensics" },
    ]);
    expect(resolveBreadcrumbs("/blog/studio", "global")).toEqual([
      { label: "Research Blog", href: "/blog" },
      { label: "Content Studio" },
    ]);
    expect(resolveBreadcrumbs("/blog/mtg-green-dot-test-t-test-rebacks", "global")).toBeNull();
    expect(resolveBreadcrumbs("/blog/mtg-green-dot-test-t-test-rebacks")).toEqual([
      { label: "Research Blog", href: "/blog" },
      { label: "mtg-green-dot-test-t-test-rebacks" },
    ]);
    expect(resolveBreadcrumbs("/blog/sets/pokemon-evolving-skies")).toEqual([
      { label: "Research Blog", href: "/blog" },
      { label: "Booster Set Hits", href: "/blog/sets" },
      { label: "pokemon-evolving-skies" },
    ]);
    expect(resolveBreadcrumbs("/blog/authentication/pokemon")).toEqual([
      { label: "Research Blog", href: "/blog" },
      { label: "Fake Detection", href: "/blog/authentication" },
      { label: "pokemon" },
    ]);
    expect(resolveBreadcrumbs("/tools/pull-odds", "global")).toBeNull();
    expect(resolveBreadcrumbs("/tools/pull-odds")).toEqual([
      { label: "Tools", href: "/tools" },
      { label: "pull-odds" },
    ]);
  });

  it("renders nothing for an unregistered path", () => {
    expect(resolveBreadcrumbs("/not/a/real/route", "global")).toBeNull();
  });
});
