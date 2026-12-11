import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  LANG_MODE_COOKIE,
  detectUiLangFromAcceptLanguage,
  parseExplicitLangMode,
  resolveLangState,
  uiLangFromLangMode,
  type UiLang,
} from "./lang-mode";
import {
  getLangMode,
  getLangState,
  getUiLang,
  langModeFromCookies,
  langStateFromRequest,
} from "./lang-mode-server";

const requestState = vi.hoisted(() => ({
  cookies: {} as Record<string, string>,
  headers: {} as Record<string, string>,
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      requestState.cookies[name] === undefined
        ? undefined
        : { value: requestState.cookies[name] },
  }),
  headers: async () => ({
    get: (name: string) => requestState.headers[name.toLowerCase()] ?? null,
  }),
}));

beforeEach(() => {
  requestState.cookies = {};
  requestState.headers = {};
});

describe("detectUiLangFromAcceptLanguage", () => {
  it.each<[string | null | undefined, UiLang | null]>([
    // Absent / blank / wildcard
    [undefined, null],
    [null, null],
    ["", null],
    ["   ", null],
    ["*", null],
    ["*;q=0.5", null],
    // Unsupported languages fall back (return null -> default en)
    ["de", null],
    ["de-DE,de;q=0.9", null],
    ["fr-FR,fr;q=0.9,ko;q=0.8", null],
    ["pt-BR,it;q=0.7", null],
    // Direct supported matches
    ["en-GB,en;q=0.9", "en"],
    ["en-US", "en"],
    ["ja", "ja"],
    ["ja-JP,ja;q=0.9,en-US;q=0.8,en;q=0.7", "ja"],
    ["jp", "ja"],
    ["es", "es"],
    ["es-ES,es;q=0.9", "es"],
    ["es-419,es;q=0.8,en;q=0.7", "es"],
    // Chinese script & regional matching (Traditional vs Simplified)
    ["zh-TW,zh;q=0.9,en-US;q=0.8", "zh-Hant"],
    ["zh-HK,zh;q=0.9", "zh-Hant"],
    ["zh-MO", "zh-Hant"],
    ["zh-Hant", "zh-Hant"],
    ["zh-Hant-CN", "zh-Hant"],
    ["yue", "zh-Hant"],
    ["yue-HK", "zh-Hant"],
    ["zh-yue", "zh-Hant"],
    ["zh-CN,zh;q=0.9,en;q=0.8", "zh-Hans"],
    ["zh-SG", "zh-Hans"],
    ["zh-Hans", "zh-Hans"],
    ["zh-Hans-TW", "zh-Hans"],
    ["zh", "zh-Hans"],
    ["yue-Hans", "zh-Hans"],
    // Normalization: underscores and uppercase
    ["ZH_TW", "zh-Hant"],
    ["JA_jp", "ja"],
    ["ES_MX", "es"],
    // q-value sorting
    ["fr-FR,fr;q=0.9,ja;q=0.8,en;q=0.7", "ja"],
    ["en-US;q=0.5,es-MX;q=0.9", "es"],
    ["de-DE;q=1.0,fr-FR;q=0.9,zh-HK;q=0.6,zh-CN;q=0.5", "zh-Hant"],
    ["en;q=0.4,zh-CN;q=0.8,ja;q=0.9", "ja"],
    // Tie-breaking preserves original header order
    ["zh-TW;q=0.8,ja;q=0.8", "zh-Hant"],
    ["ja;q=0.8,zh-TW;q=0.8", "ja"],
    // Excluded (q=0) and malformed q entries are skipped
    ["ja;q=0,es;q=0.8", "es"],
    ["ja;q=0", null],
    ["ja;q=1.5,zh-CN;q=0.7", "zh-Hans"],
    ["ja;q=-0.2,en;q=0.6", "en"],
    ["ja;q=abc,es;q=0.5", "es"],
  ])("parses %j as %j", (header, expected) => {
    expect(detectUiLangFromAcceptLanguage(header)).toBe(expected);
  });
});

describe("parseExplicitLangMode & uiLangFromLangMode", () => {
  it("accepts every explicit override mode and rejects auto/default/unknown", () => {
    expect(parseExplicitLangMode("en")).toBe("en");
    expect(parseExplicitLangMode("ja")).toBe("ja");
    expect(parseExplicitLangMode("zh-Hant")).toBe("zh-Hant");
    expect(parseExplicitLangMode("zh-Hans")).toBe("zh-Hans");
    expect(parseExplicitLangMode("es")).toBe("es");
    expect(parseExplicitLangMode("math")).toBe("math");
    expect(parseExplicitLangMode("auto")).toBeNull();
    expect(parseExplicitLangMode("default")).toBeNull();
    expect(parseExplicitLangMode("")).toBeNull();
    expect(parseExplicitLangMode("de")).toBeNull();
    expect(parseExplicitLangMode(undefined)).toBeNull();
  });

  it("maps math and default modes to English prose uiLang", () => {
    expect(uiLangFromLangMode("default")).toBe("en");
    expect(uiLangFromLangMode("en")).toBe("en");
    expect(uiLangFromLangMode("math")).toBe("en");
    expect(uiLangFromLangMode("ja")).toBe("ja");
    expect(uiLangFromLangMode("zh-Hant")).toBe("zh-Hant");
    expect(uiLangFromLangMode("zh-Hans")).toBe("zh-Hans");
    expect(uiLangFromLangMode("es")).toBe("es");
  });
});

describe("resolveLangState precedence", () => {
  it("gives explicit cookie precedence over Accept-Language (including explicit en)", () => {
    expect(resolveLangState("en", "ja-JP,ja;q=0.9")).toEqual({
      langMode: "en",
      uiLang: "en",
      source: "cookie",
    });
    expect(resolveLangState("zh-Hant", "en-GB,en;q=0.9")).toEqual({
      langMode: "zh-Hant",
      uiLang: "zh-Hant",
      source: "cookie",
    });
    expect(resolveLangState("math", "ja-JP")).toEqual({
      langMode: "math",
      uiLang: "en",
      source: "cookie",
    });
  });

  it("uses Accept-Language when cookie is absent, auto, default, or invalid", () => {
    for (const cookie of [undefined, null, "", "auto", "default", "fr"]) {
      expect(resolveLangState(cookie, "ja-JP,en;q=0.7")).toEqual({
        langMode: "ja",
        uiLang: "ja",
        source: "accept-language",
      });
    }
    expect(resolveLangState(undefined, "en-GB,en;q=0.9")).toEqual({
      langMode: "default",
      uiLang: "en",
      source: "accept-language",
    });
  });

  it("falls back to default English when neither cookie nor Accept-Language matches", () => {
    expect(resolveLangState(undefined, undefined)).toEqual({
      langMode: "default",
      uiLang: "en",
      source: "default",
    });
    expect(resolveLangState("auto", "de-DE,fr-FR;q=0.9")).toEqual({
      langMode: "default",
      uiLang: "en",
      source: "default",
    });
  });
});

describe("lang-mode-server helpers", () => {
  it("resolves Accept-Language auto-detection via getLangState / getUiLang / getLangMode", async () => {
    requestState.headers["accept-language"] = "de-DE,zh-TW;q=0.8,en;q=0.5";
    await expect(getLangState()).resolves.toEqual({
      langMode: "zh-Hant",
      uiLang: "zh-Hant",
      source: "accept-language",
    });
    await expect(getUiLang()).resolves.toBe("zh-Hant");
    await expect(getLangMode()).resolves.toBe("zh-Hant");
  });

  it("prefers explicit lang-mode cookie over Accept-Language header", async () => {
    requestState.cookies[LANG_MODE_COOKIE] = "en";
    requestState.headers["accept-language"] = "ja-JP,ja;q=0.9";
    await expect(getLangState()).resolves.toEqual({
      langMode: "en",
      uiLang: "en",
      source: "cookie",
    });
    await expect(getUiLang()).resolves.toBe("en");
  });

  it("supports synchronous langStateFromRequest and langModeFromCookies", () => {
    const cookieStore = { get: (k: string) => (k === LANG_MODE_COOKIE ? { value: "auto" } : undefined) };
    const headerStore = { get: (k: string) => (k === "accept-language" ? "es-ES,es;q=0.9" : null) };
    expect(langStateFromRequest(cookieStore, headerStore)).toEqual({
      langMode: "es",
      uiLang: "es",
      source: "accept-language",
    });
    expect(langModeFromCookies(cookieStore, headerStore)).toBe("es");
  });
});
