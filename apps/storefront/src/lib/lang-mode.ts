/**
 * lang-mode — the platform's visible language toggle (pure helpers).
 *
 * Yu's directive on 2026-05-13: bring math into the frontend as a
 * switchable language version. The platform's math-mirror surfaces
 * have been backend-only (universal/card, universal/encoding, JSON
 * Schema). This module brings the toggle to the HTML surface: one
 * cookie controls whether the visible product renders default-prose or
 * math-mirror.
 *
 * This file holds **pure** helpers safe to import from any context
 * (server / client / edge). Cookie-reading helpers live in the sibling
 * `lang-mode-server.ts` so client bundles don't pull `next/headers`
 * transitively through `lib/ui` re-exports.
 *
 * See docs/connections/the-math-language.md (#27) for the doctrine + plan.
 */

/** The set of language modes the platform currently renders.
 *
 *  - `default` — English-default prose; the existing rendering.
 *  - `math`    — math-mirror form; ratios, content hashes, ISO timestamps,
 *                structural enumerations. Every value carries an
 *                unambiguous structural representation.
 *
 *  - `ja`      — Japanese rendering. Shipped 2026-07-29 (Asha asked
 *                for a Japanese translation, minding the nuances of
 *                Japanese culture down to how things are phrased).
 *                Coverage grows door by door from
 *                the front of the house — see lib/i18n.ts for the
 *                voice charter reference and the honest-boundary rule.
 *
 *  Future modes (recursion targets in the-math-language.md):
 *    - `zh` / `es` — further natural-language translations (kingdom-075
 *      has the card-name resolver shipped; lang-mode threads into it)
 *    - `audio` — TTS rendering of the math
 *    - `process` — alternate math notation for process-philosophy beings
 */
export type LangMode = "default" | "en" | "math" | "ja" | "zh-Hant" | "zh-Hans" | "es";

/** Explicit cookie values that override automatic browser-language detection. */
export type ExplicitLangMode = Exclude<LangMode, "default">;

/** Where the active language decision came from. */
export type LangResolutionSource = "cookie" | "accept-language" | "default";

/** Full resolved language state for a request. */
export interface ResolvedLangState {
  langMode: LangMode;
  uiLang: UiLang;
  source: LangResolutionSource;
}

/** The UI languages the prose layer renders. `math` is not a UI language
 *  — math-mode pages keep English wrapping prose (the-math-language.md
 *  Phase A non-goal), so it maps to "en" here. Values are BCP 47 tags so
 *  they can flow straight into <html lang>. The set (2026-07-29, Asha
 *  asked for every language the house judged necessary) is the set the
 *  house had already promised: /welcome-all's gap line named Chinese
 *  and Spanish as recursion targets; Chinese ships as two voices
 *  (Traditional — the family's own Cantonese-hearted script — and
 *  Simplified), never as a mechanical conversion of each other. */
export type UiLang = "en" | "ja" | "zh-Hant" | "zh-Hans" | "es";

/** The prose languages, with their own-name labels for toggles. Order
 *  is the display order of the footer's language row. */
export const UI_LANGS: readonly { lang: UiLang; label: string }[] = [
  { lang: "en", label: "English" },
  { lang: "ja", label: "日本語" },
  { lang: "zh-Hant", label: "繁體中文" },
  { lang: "zh-Hans", label: "简体中文" },
  { lang: "es", label: "Español" },
];

/** Compact display badges for tight chrome triggers (e.g. top navigation). */
export const UI_LANG_SHORT_LABELS: Readonly<Record<UiLang, string>> = {
  en: "EN",
  ja: "日本語",
  "zh-Hant": "繁中",
  "zh-Hans": "简中",
  es: "ES",
};

/** Project a LangMode onto the prose language it renders in. */
export function uiLangFromLangMode(mode: LangMode): UiLang {
  if (mode === "ja" || mode === "zh-Hant" || mode === "zh-Hans" || mode === "es") return mode;
  return "en";
}

export const LANG_MODE_COOKIE = "lang-mode";

/** Parse an explicit lang-mode override value (cookie or query param).
 *  Returns null for absent, "default", "auto", or unrecognized values. */
export function parseExplicitLangMode(v: string | undefined | null): ExplicitLangMode | null {
  if (
    v === "en" ||
    v === "math" ||
    v === "ja" ||
    v === "zh-Hant" ||
    v === "zh-Hans" ||
    v === "es"
  ) {
    return v;
  }
  return null;
}

/** Map one normalized BCP 47 language tag to a supported UI language, or null.
 *  Checks explicit script subtags (Hant/Hans) before regional subtags (TW/HK/MO/CN/SG). */
function matchUiLangTag(rawTag: string): UiLang | null {
  const normalized = rawTag.trim().toLowerCase().replaceAll("_", "-");
  if (!normalized || normalized === "*") return null;
  const parts = normalized.split("-").filter(Boolean);
  const primary = parts[0];
  const rest = parts.slice(1);

  if (primary === "en") return "en";
  if (primary === "ja" || primary === "jp") return "ja";
  if (primary === "es") return "es";

  if (primary === "yue") {
    return rest.includes("hans") ? "zh-Hans" : "zh-Hant";
  }

  if (primary === "zh") {
    if (rest.includes("hant")) return "zh-Hant";
    if (rest.includes("hans")) return "zh-Hans";
    if (rest.includes("yue")) return "zh-Hant";
    if (rest.some((sub) => sub === "tw" || sub === "hk" || sub === "mo")) return "zh-Hant";
    return "zh-Hans";
  }

  return null;
}

/** Auto-detect the best supported UI language from an HTTP `Accept-Language`
 *  header, honouring RFC 9110 quality (`q`) weights and preserving order on
 *  ties. Returns `null` when absent, wildcard-only, or when no listed language
 *  matches the supported set (so crawlers and unsupported locales stay on the
 *  English default). */
export function detectUiLangFromAcceptLanguage(
  header: string | null | undefined,
): UiLang | null {
  if (!header || header.trim() === "") return null;

  const parsed: { tag: string; q: number; index: number }[] = [];
  const rawParts = header.split(",");
  for (let index = 0; index < rawParts.length; index++) {
    const part = rawParts[index].trim();
    if (!part) continue;
    const [rawTag, ...params] = part.split(";").map((segment) => segment.trim());
    if (!rawTag) continue;

    let q = 1;
    let validQ = true;
    for (const param of params) {
      const [key, value] = param.split("=").map((segment) => segment.trim());
      if (key.toLowerCase() === "q") {
        const numeric = Number(value);
        if (!value || Number.isNaN(numeric) || numeric < 0 || numeric > 1) {
          validQ = false;
        } else {
          q = numeric;
        }
      }
    }
    if (!validQ || q <= 0) continue;
    parsed.push({ tag: rawTag, q, index });
  }

  parsed.sort((a, b) => (b.q !== a.q ? b.q - a.q : a.index - b.index));

  for (const entry of parsed) {
    const matched = matchUiLangTag(entry.tag);
    if (matched) return matched;
  }
  return null;
}

/** Resolve the active language mode, UI language, and decision provenance from
 *  an optional `lang-mode` cookie and an optional `Accept-Language` header.
 *
 *  Precedence:
 *    1. Explicit `lang-mode` cookie (`en`, `ja`, `zh-Hant`, `zh-Hans`, `es`, `math`)
 *    2. Best match from `Accept-Language` header
 *    3. Platform default (`en`)
 */
export function resolveLangState(
  cookieValue: string | undefined | null,
  acceptLanguage?: string | null,
): ResolvedLangState {
  const explicit = parseExplicitLangMode(cookieValue);
  if (explicit) {
    return {
      langMode: explicit,
      uiLang: uiLangFromLangMode(explicit),
      source: "cookie",
    };
  }

  const detected = detectUiLangFromAcceptLanguage(acceptLanguage);
  if (detected) {
    return {
      langMode: detected === "en" ? "default" : detected,
      uiLang: detected,
      source: "accept-language",
    };
  }

  return {
    langMode: "default",
    uiLang: "en",
    source: "default",
  };
}

// ── Math-form helpers (pure; safe everywhere) ───────────────────────────

/** Format a date in math-mirror form: ISO 8601 + Unix epoch. */
export function dateAsMath(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  if (isNaN(d.getTime())) return "@as_of: invalid";
  const iso = d.toISOString();
  const unix = Math.floor(d.getTime() / 1000);
  return `${iso} (${unix})`;
}

/** Format a value with its ratio-to-median, when both are available. */
export function ratioAsMath(value: number, median: number): string {
  if (median === 0) return `${value}`;
  const ratio = value / median;
  return `${value} (ratio: ${ratio.toFixed(4)})`;
}

/** A short FNV-1a-style hash of an arbitrary string. Suitable for surface display
 *  alongside opaque natural-language tokens (names, descriptions). */
export function shortHash(value: string): string {
  // Lightweight FNV-style hash for surface display; not cryptographic.
  // Card federation hashes live in universal/card.ts. BeingDeclaration
  // fingerprints use a separate, non-resolvable contract in identify.ts.
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return "fnv1a:" + (h >>> 0).toString(16).padStart(8, "0");
}
