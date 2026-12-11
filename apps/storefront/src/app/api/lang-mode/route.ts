/**
 * Language & math-mode preference setter.
 *
 * GET `/api/lang-mode?mode=ja|zh-Hant|zh-Hans|es|en|math` saves an explicit
 * `lang-mode` cookie for 1 year. Saving `en` explicitly overrides browser
 * `Accept-Language` auto-detection so a visitor on a non-English browser who
 * chooses English stays in English.
 *
 * GET `/api/lang-mode?mode=auto` or `?mode=default` (or any unrecognized value)
 * clears the cookie so automatic `Accept-Language` detection resumes.
 *
 * No body, no auth — the visitor's display preference is theirs alone.
 */

import { NextResponse } from "next/server";
import { LANG_MODE_COOKIE, parseExplicitLangMode } from "@/lib/lang-mode";
import { safeRelativeRedirectPath } from "@/lib/safe-redirect";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const explicit = parseExplicitLangMode(url.searchParams.get("mode"));
  const back = safeRelativeRedirectPath(url.searchParams.get("back"), "/");

  const res = new NextResponse(null, {
    status: 307,
    headers: {
      Location: back,
      "Cache-Control": "no-store",
    },
  });
  if (explicit) {
    res.cookies.set(LANG_MODE_COOKIE, explicit, {
      httpOnly: false, // user-readable so client toggles reflect state
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365, // 1 year
    });
  } else {
    res.cookies.delete(LANG_MODE_COOKIE);
  }
  return res;
}
