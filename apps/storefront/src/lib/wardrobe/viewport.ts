/**
 * @module @/lib/wardrobe/viewport
 *
 * What the browser wears around the page: the theme-color that tints its
 * bar and the color-scheme its own controls follow. With no saved theme,
 * the storefront is Dark-first (Obsidian Vault / midnight) so the browser
 * chrome matches first paint seamlessly.
 */

import { DEFAULT_THEME, getTheme, type ThemeId } from "./themes";

export interface ThemeViewport {
  /** One colour, or one per prefers-color-scheme. */
  themeColor: string | { media: string; color: string }[];
  colorScheme: "light" | "dark" | "light dark";
}

/** The viewport for a visitor's theme: null means no saved choice (Dark-first default). */
export function themeViewport(theme: ThemeId | null): ThemeViewport {
  const { swatches, scheme } = getTheme(theme ?? DEFAULT_THEME);
  return { themeColor: swatches[0], colorScheme: scheme };
}
