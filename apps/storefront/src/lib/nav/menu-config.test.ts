import { describe, expect, it } from "vitest";
import {
  collectNavUrls, isNavItemActive, navItemAriaCurrent, navLabel, navDescription,
  navGroupHeading, MORE_NAV_FOOTER, MORE_NAV_GROUPS, PRIMARY_NAV_ITEMS, FOOTER_NAV_GROUPS,
} from "./menu-config";
import type { NavItem } from "./menu-config";
import type { UiLang } from "@/lib/lang-mode";

const moreItems: NavItem[] = MORE_NAV_GROUPS.flatMap((group) => [...group.items]);
const itemAt = (href: string): NavItem => [...PRIMARY_NAV_ITEMS, ...moreItems].find((item) => item.href === href)!;

describe("storefront navigation", () => {
  it("prioritises prices, infographics, media, services, and standards while retaining collection, play and agent entries", () => {
    expect(PRIMARY_NAV_ITEMS).toHaveLength(5);
    expect(PRIMARY_NAV_ITEMS.map((item) => item.href)).toEqual([
      "/prices",
      "/infographics",
      "/media",
      "/services",
      "/standards",
    ]);
    expect(PRIMARY_NAV_ITEMS.map((item) => item.label)).toEqual([
      "Prices",
      "Infographics",
      "Media & Art",
      "Services",
      "Standards",
    ]);
    expect(moreItems.slice(0, 3).map((item) => item.href)).toEqual(["/culture", "/account/portfolio", "/play"]);
    expect(itemAt("/account/portfolio").requiresSignIn).toBe(true);
    expect(moreItems.find((item) => item.href === "/agents")).toMatchObject({
      label: "Agents & API", description: "Start with read-only discovery",
    });
    expect(collectNavUrls().length).toBeLessThanOrEqual(18);
  });

  it("avoids repeated header destinations and preserves the wider map", () => {
    const urls = [...PRIMARY_NAV_ITEMS, ...moreItems, ...MORE_NAV_FOOTER].map((item) => item.href);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).toContain("/map");
    expect(urls).toContain("/culture");
    expect(urls).toContain("/community");
    expect(urls).toContain("/infographics");
    expect(urls).toContain("/media");
    expect(urls).toContain("/blog");
    expect(urls).not.toContain("/start");
    expect(urls).not.toContain("/welcome");
  });

  it("keeps new paid-commerce actions out of global navigation while retaining existing records", () => {
    const urls = [...collectNavUrls(), ...FOOTER_NAV_GROUPS.flatMap((group) => group.items.map((item) => item.href))];
    expect(urls).toContain("/account/trades");
    expect(urls).toContain("/account/portfolio");
    for (const retired of ["/market/list", "/auctions/sell", "/checkout", "/membership", "/market"]) {
      expect(urls).not.toContain(retired);
    }
  });

  it("keeps nested routes under the correct task without matching sibling prefixes", () => {
    expect(isNavItemActive(itemAt("/prices"), "/prices/one-piece/op01")).toBe(true);
    expect(isNavItemActive(itemAt("/prices"), "/market/pulse")).toBe(true);
    expect(isNavItemActive(itemAt("/infographics"), "/infographics")).toBe(true);
    expect(isNavItemActive(itemAt("/media"), "/media")).toBe(true);
    expect(isNavItemActive(itemAt("/services"), "/tools/import-calculator")).toBe(true);
    expect(isNavItemActive(itemAt("/standards"), "/standards/card-data")).toBe(true);
    expect(isNavItemActive(itemAt("/data"), "/standards/card-data")).toBe(false);
    expect(isNavItemActive(itemAt("/roadmap"), "/roadmap")).toBe(true);
    expect(isNavItemActive(itemAt("/play"), "/deck-builder")).toBe(true);
    expect(isNavItemActive(itemAt("/blog"), "/blog/sets/pokemon-evolving-skies")).toBe(true);
    expect(isNavItemActive(itemAt("/blog"), "/blog/authentication/pokemon")).toBe(true);
    expect(isNavItemActive(itemAt("/blog"), "/blog/studio")).toBe(true);
    expect(isNavItemActive(itemAt("/culture"), "/workshop")).toBe(true);
    expect(isNavItemActive(itemAt("/culture"), "/pulls/one-piece")).toBe(true);
    expect(isNavItemActive(itemAt("/community"), "/rewards/packs")).toBe(true);
    expect(isNavItemActive(itemAt("/agents"), "/api/v1/manifest")).toBe(true);
    expect(isNavItemActive(itemAt("/agents"), "/agents/guides/first-request")).toBe(true);
    expect(isNavItemActive(itemAt("/agents"), "/agents-extra")).toBe(false);
    expect(isNavItemActive({ label: "Home", href: "/" }, "/prices")).toBe(false);
    expect(isNavItemActive(itemAt("/account/portfolio"), "/account/sets/op01")).toBe(true);
    expect(isNavItemActive(itemAt("/account/portfolio"), "/account/trades")).toBe(false);
  });

  it("distinguishes an exact page from an active section for assistive technology", () => {
    expect(navItemAriaCurrent(itemAt("/prices"), "/prices")).toBe("page");
    expect(navItemAriaCurrent(itemAt("/prices"), "/prices/search")).toBe("location");
    expect(navItemAriaCurrent(itemAt("/prices"), "/community")).toBeUndefined();
  });

  it.each(["ja", "es", "zh-Hans", "zh-Hant"] as UiLang[])("translates every visible navigation label and description in %s", (lang) => {
    const items: NavItem[] = [...PRIMARY_NAV_ITEMS, ...moreItems, ...MORE_NAV_FOOTER, ...FOOTER_NAV_GROUPS.flatMap((group) => [...group.items])];
    for (const item of items) {
      expect(item[lang as "ja" | "es" | "zh-Hans" | "zh-Hant"]).toBeTruthy();
      expect(navLabel(item, lang)).not.toBe(item.label);
      if (item.description) expect(navDescription(item, lang)).not.toBe(item.description);
    }
    for (const group of [...MORE_NAV_GROUPS, ...FOOTER_NAV_GROUPS]) {
      expect(navGroupHeading(group, lang)).not.toBe(group.heading);
    }
  });
});
