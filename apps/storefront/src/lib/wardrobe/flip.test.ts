// @vitest-environment jsdom
/**
 * The instant lights flip contract (2026-07-07 wardrobe fast path).
 */
import { describe, expect, it, vi } from "vitest";
import { applyLightsFlip, applyThemeViewport, keepThemeViewport } from "./flip";

describe("the instant lights flip", () => {
  it("re-inks the root immediately and persists over the anchor's own url", () => {
    const root = { setAttribute: vi.fn() };
    const fetchFn = vi.fn().mockResolvedValue(undefined);
    applyLightsFlip(
      { target: "midnight", href: "/api/appearance?theme=midnight&back=%2F" },
      root,
      fetchFn,
    );
    expect(root.setAttribute).toHaveBeenCalledWith("data-theme", "midnight");
    expect(fetchFn).toHaveBeenCalledWith(
      "/api/appearance?theme=midnight&back=%2F",
      { redirect: "manual" },
    );
  });

  it("survives a failed persist — the flip stands, no unhandled rejection", async () => {
    const root = { setAttribute: vi.fn() };
    const fetchFn = vi.fn().mockRejectedValue(new Error("offline"));
    applyLightsFlip({ target: "gallery", href: "/x" }, root, fetchFn);
    await new Promise((r) => setTimeout(r, 0));
    expect(root.setAttribute).toHaveBeenCalledWith("data-theme", "gallery");
  });
});

const SYSTEM_HEAD = `
  <meta name="theme-color" content="#080c12">
  <meta name="color-scheme" content="dark">`;
const LIGHT_HEAD = `
  <meta name="theme-color" content="#f4f7fb">
  <meta name="color-scheme" content="light">`;

function page(head: string) {
  const doc = document.implementation.createHTMLDocument();
  doc.head.innerHTML = head;
  return doc;
}

const themeColors = (doc: Document) =>
  [...doc.querySelectorAll('meta[name="theme-color"]')].map((meta) => [meta.getAttribute("media"), meta.getAttribute("content")]);
const colorScheme = (doc: Document) => doc.querySelector('meta[name="color-scheme"]')?.getAttribute("content");

describe("the browser bar follows the flip", () => {
  it("moves a Dark-first page to Light when flipped", () => {
    const doc = page(SYSTEM_HEAD);
    const fetchFn = vi.fn().mockResolvedValue(undefined);
    applyLightsFlip({ target: "gallery", href: "/x" }, doc.documentElement, fetchFn, doc.head);
    expect(doc.documentElement.getAttribute("data-theme")).toBe("gallery");
    expect(themeColors(doc)).toEqual([[null, "#f4f7fb"]]);
    expect(colorScheme(doc)).toBe("light");
  });

  it("moves a saved Light page back to Dark Obsidian", () => {
    const doc = page(LIGHT_HEAD);
    const fetchFn = vi.fn().mockResolvedValue(undefined);
    applyLightsFlip({ target: "midnight", href: "/x" }, doc.documentElement, fetchFn, doc.head);
    expect(themeColors(doc)).toEqual([[null, "#080c12"]]);
    expect(colorScheme(doc)).toBe("dark");
  });

  it("restores Dark-first Obsidian when the page resets to system", () => {
    const doc = page(SYSTEM_HEAD);
    applyThemeViewport("terminal", doc.head);
    expect(themeColors(doc).map(([, colour]) => colour)).toEqual(["#05070a"]);
    applyThemeViewport("system", doc.head);
    expect(themeColors(doc)).toEqual([[null, "#080c12"]]);
    expect(colorScheme(doc)).toBe("dark");
  });

  it("writes nothing when the tags already say it", () => {
    const doc = page(SYSTEM_HEAD);
    const setAttribute = vi.spyOn(Element.prototype, "setAttribute");
    applyThemeViewport("midnight", doc.head);
    expect(setAttribute).not.toHaveBeenCalled();
    setAttribute.mockRestore();
  });
});

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("a cached route's head after a flip (Back, Forward)", () => {
  it("puts the restored tags back on the theme <html> wears", async () => {
    const doc = page(SYSTEM_HEAD);
    const stop = keepThemeViewport(doc.documentElement, doc.head);
    const fetchFn = vi.fn().mockResolvedValue(undefined);
    applyLightsFlip({ target: "gallery", href: "/x" }, doc.documentElement, fetchFn, doc.head);
    doc.head.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#080c12");
    doc.head.querySelector('meta[name="color-scheme"]')?.setAttribute("content", "dark");
    await settle();
    expect(themeColors(doc)).toEqual([[null, "#f4f7fb"]]);
    expect(colorScheme(doc)).toBe("light");
    stop();
  });

  it("holds tags React swaps in, and stops when disconnected", async () => {
    const doc = page(SYSTEM_HEAD);
    doc.documentElement.setAttribute("data-theme", "gallery");
    const stop = keepThemeViewport(doc.documentElement, doc.head);
    expect(themeColors(doc).map(([, colour]) => colour)).toEqual(["#f4f7fb"]);
    doc.head.innerHTML = SYSTEM_HEAD;
    await settle();
    expect(themeColors(doc)).toEqual([[null, "#f4f7fb"]]);
    expect(colorScheme(doc)).toBe("light");
    stop();
    doc.head.innerHTML = SYSTEM_HEAD;
    await settle();
    expect(themeColors(doc)).toEqual([[null, "#080c12"]]);
  });
});
