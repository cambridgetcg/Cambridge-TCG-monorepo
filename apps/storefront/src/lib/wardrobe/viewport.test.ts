/**
 * The browser bar follows the theme <html> wears (viewport.ts). The
 * swatches and schemes it reads are held to themes.css by
 * src/app/themes.sync.test.ts.
 */
import { describe, expect, it } from "vitest";
import { getTheme, THEMES } from "./themes";
import { themeViewport } from "./viewport";

describe("the theme's viewport", () => {
  it("gives a visitor with no saved theme the Dark-first Obsidian ground", () => {
    expect(themeViewport(null)).toEqual({
      themeColor: getTheme("midnight").swatches[0],
      colorScheme: "dark",
    });
    expect(themeViewport(null)).toEqual({
      themeColor: "#080c12",
      colorScheme: "dark",
    });
  });

  it("gives a saved theme its own page ground as one colour, and its own scheme", () => {
    expect(Object.fromEntries(THEMES.map((theme) => [theme.id, themeViewport(theme.id)]))).toEqual({
      gallery: { themeColor: "#f4f7fb", colorScheme: "light" },
      terminal: { themeColor: "#05070a", colorScheme: "dark" },
      midnight: { themeColor: "#080c12", colorScheme: "dark" },
      "high-contrast": { themeColor: "#ffffff", colorScheme: "light" },
    });
  });
});
