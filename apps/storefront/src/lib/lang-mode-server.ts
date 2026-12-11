/**
 * lang-mode-server — server-side cookie helpers for the language toggle.
 *
 * Originally `import "server-only"` + top-level `import { cookies } from
 * "next/headers"`. That broke Vercel builds when client components
 * (e.g. AuctionStatusBadge inside a "use client" page) pulled this file
 * transitively via the `@/lib/ui` barrel — Turbopack rejects server-only
 * imports anywhere in the client module graph.
 *
 * Fix (2026-05-13): use a *dynamic* import inside getLangMode() so the
 * module's top-level eval is safe in any bundle. The function still
 * requires server context at *call* time; if called from client it'll
 * throw the same way `cookies()` does today. The `langModeFromCookies`
 * sync variant takes a cookies() handle the caller already has —
 * unchanged behaviour, just with a forward-declared type.
 *
 * Anything that needs to read the cookie imports from here. Anything
 * that just needs pure formatting helpers stays on `lang-mode.ts`.
 */

import {
  LANG_MODE_COOKIE,
  resolveLangState,
  type LangMode,
  type ResolvedLangState,
  type UiLang,
} from "./lang-mode";

// Forward declarations for cookies() and headers() return types. We avoid
// statically importing `next/headers` so client bundles never pull server-only
// code transitively through `@/lib/ui` re-exports.
interface CookieStore {
  get(name: string): { value: string } | undefined;
}

interface HeaderStore {
  get(name: string): string | null;
}

/** Resolve full language state from already-awaited cookies() and optional
 *  headers() handles. Explicit `lang-mode` cookie wins; otherwise falls back to
 *  `Accept-Language` auto-detection, then English default. */
export function langStateFromRequest(
  cookieStore: CookieStore,
  headerStore?: HeaderStore | null,
): ResolvedLangState {
  return resolveLangState(
    cookieStore.get(LANG_MODE_COOKIE)?.value,
    headerStore?.get("accept-language"),
  );
}

/** Server-side full state read (cookie override → Accept-Language → English).
 *  Fails soft to the English default if called outside a Next.js request scope
 *  (e.g. direct Server Component unit tests that do not mock `next/headers`). */
export async function getLangState(): Promise<ResolvedLangState> {
  const mod = await import("next/headers").catch(() => null);
  if (!mod) return { langMode: "default", uiLang: "en", source: "default" };

  let cookieValue: string | undefined;
  let acceptLanguage: string | null = null;

  try {
    if (typeof mod.cookies === "function") {
      cookieValue = (await mod.cookies()).get(LANG_MODE_COOKIE)?.value;
    }
  } catch {
    // Outside Next.js request scope or partial test mock.
  }

  try {
    if (typeof mod.headers === "function") {
      acceptLanguage = (await mod.headers()).get("accept-language");
    }
  } catch {
    // Outside Next.js request scope or partial test mock.
  }

  return resolveLangState(cookieValue, acceptLanguage);
}

/** Server-side LangMode read (cookie override → Accept-Language → default). */
export async function getLangMode(): Promise<LangMode> {
  return (await getLangState()).langMode;
}

/** Server-side UI language read (cookie override → Accept-Language → en). */
export async function getUiLang(): Promise<UiLang> {
  return (await getLangState()).uiLang;
}

/** Sync variant for callers that already have a cookies() handle (and
 *  optionally a headers() handle for Accept-Language auto-detection). */
export function langModeFromCookies(
  store: CookieStore,
  headerStore?: HeaderStore | null,
): LangMode {
  return langStateFromRequest(store, headerStore).langMode;
}
