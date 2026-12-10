/**
 * Appearance registry: stable cookie IDs, plain labels and CSS swatches.
 * The historical IDs midnight/gallery now label Obsidian Dark (default) and
 * Precision Light; terminal and high-contrast remain selectable.
 * themes.sync.test.ts checks every CSS value and WCAG AA contrast ratio.
 */

export type ThemeId = "gallery" | "terminal" | "midnight" | "high-contrast";
export type ThemeEntitlement = "free" | "member";

/**
 * The fifth choice — not a bundle, a deferral. "system" is what <html>
 * wears when the visitor has never chosen (or reset to default):
 * Obsidian Dark values at first paint (themes.css, sync-guarded by
 * src/app/themes.sync.test.ts). It is deliberately NOT a ThemeId —
 * isThemeId() keeps rejecting it so no swatch, entitlement check, or
 * cookie write ever treats it as a wearable bundle.
 */
export const SYSTEM_THEME = "system" as const;
export type ThemeChoice = ThemeId | typeof SYSTEM_THEME;

/** What <html data-theme> should carry: the explicit choice, else default dark-first system. */
export function themeAttr(theme: ThemeId | null): ThemeChoice {
  return theme ?? SYSTEM_THEME;
}

export interface WardrobeTheme {
  id: ThemeId;
  label: string;
  /** One-sentence gloss shown on the settings surface. */
  gloss: string;
  entitlement: ThemeEntitlement;
  /** Display swatches for the settings cards: [ground, surface, ink, accent]. */
  swatches: [string, string, string, string];
  /** Form-control hint; mirrors the bundle's color-scheme. */
  scheme: "light" | "dark";
}

export const THEMES: readonly WardrobeTheme[] = [
  {
    id: "gallery",
    label: "Light",
    gloss: "Precision alabaster ground, slate text, and blueprint cyan accents.",
    entitlement: "free",
    swatches: ["#f4f7fb", "#ffffff", "#0f172a", "#0369a1"],
    scheme: "light",
  },
  {
    id: "terminal",
    label: "Terminal",
    gloss: "Carbon-black trading desk with amber accents and emerald market ticks.",
    entitlement: "free",
    swatches: ["#05070a", "#0d1117", "#f1f5f9", "#fbbf24"],
    scheme: "dark",
  },
  {
    id: "midnight",
    label: "Dark",
    gloss: "Obsidian vault ground, crisp slate surfaces, and precision cyan telemetry.",
    entitlement: "free",
    swatches: ["#080c12", "#0f1622", "#eef4fb", "#5cd1ff"],
    scheme: "dark",
  },
  {
    id: "high-contrast",
    label: "High contrast",
    gloss: "Maximum legibility — pure black on white, hard borders. Always free.",
    entitlement: "free",
    swatches: ["#ffffff", "#ffffff", "#000000", "#00309f"],
    scheme: "light",
  },
] as const;

/** Default dark-first bundle. */
export const DEFAULT_THEME: ThemeId = "midnight";

export const THEME_COOKIE = "theme";
export const TONE_COOKIE = "tone";

/** True only for wearable bundles — "system" is deliberately not one. */
export function isThemeId(value: string | undefined | null): value is ThemeId {
  return !!value && THEMES.some((t) => t.id === value);
}

export function getTheme(id: ThemeId): WardrobeTheme {
  // The registry is exhaustive over ThemeId, so find() cannot miss.
  return THEMES.find((t) => t.id === id)!;
}
