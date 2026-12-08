/**
 * GET /api/v1/search/everything?game=<code|slug>&q=<input>&lang?=<iso>
 *
 * Thin HTTP adapter over the shared server-side searchEverything() composer
 * (src/lib/search/everything.ts). Combines the resolver and the card composer
 * into one round-trip for callers that want structural details in one fetch.
 */

import { NextRequest } from "next/server";
import { jsonResponse, errorResponse } from "@/lib/data-pantry";
import { searchEverything } from "@/lib/search/everything";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const game = (url.searchParams.get("game") ?? "").trim();
  const q = (url.searchParams.get("q") ?? "").trim();
  const lang = (url.searchParams.get("lang") ?? "").trim().toLowerCase();

  const result = await searchEverything({ game, q, lang });
  if (!result.ok) {
    return errorResponse({
      code: result.error.code,
      message: result.error.message,
      ...(result.error.details ? { details: result.error.details } : {}),
      ...(result.error.code !== "MISSING_PARAM"
        ? { endpoint: "/api/v1/search/everything" }
        : {}),
    });
  }

  return jsonResponse({
    endpoint: "/api/v1/search/everything",
    data: result.data,
    sources: [...result.sources],
    source_license: [...result.source_license],
    freshness: "market_signal",
    license: "NOASSERTION",
  });
}
