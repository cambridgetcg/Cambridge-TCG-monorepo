/**
 * GET /api/v1/search/cards?game=<code|slug>&q=<input>&limit?=N
 *
 * The resolver half of kingdom-090 — turn (game, query) into one or
 * more canonical SKU candidates with confidence labels. Pure-compute
 * over `apps/storefront/src/lib/search/resolver.ts` + the wholesale
 * `cards` table (via Falcon's `fetchPrices` with q=).
 *
 * Yu's directive 2026-05-14: entering just the card number and picking
 * the card game should be enough for the price, the sales history,
 * where it can be bought and its other languages to appear at once.
 *
 * ── Inputs ─────────────────────────────────────────────────────────
 *
 * Required: `?game=<code-or-slug>` — `op`, `pkm`, `mtg`, etc. (Codes
 * AND slugs both accepted; the wholesale prices route resolves either.)
 *
 * Required: `?q=<input>` — one of:
 *   - `OP01-001`            (set + number; exact match expected)
 *   - `001`                 (number alone; fuzzy match; UI shows list)
 *   - `op-op01-001-ja`      (full canonical SKU; exact match expected)
 *
 * Optional: `?limit=N` (default 20, max 100).
 *
 * The search itself is lib/search/card-search.ts, which the MCP tool
 * catalog.search answers from too.
 *
 * ── Output ─────────────────────────────────────────────────────────
 *
 * `data.matches: ResolvedMatch[]` — array sorted exact-first.
 * `data.summary: { count, best_confidence, distinct_set_number_buckets, ambiguous }`.
 *
 * Substrate-honest fields per match:
 *   - confidence: "exact" | "fuzzy"
 *   - reason: stable string explaining the score
 *   - lang / variant: parsed from SKU tail when present
 *
 * ── License ────────────────────────────────────────────────────────
 *
 * Public, aggregate rights NOASSERTION. SKU structure is Cambridge-authored,
 * but names and image references are upstream-derived fields. The composer at
 * /api/v1/cards/[sku]/everything is the next step.
 */

import { NextRequest } from "next/server";
import { jsonResponse, errorResponse } from "@/lib/data-pantry";
import { CARD_SEARCH_MAX_LIMIT, searchCards } from "@/lib/search/card-search";

export const runtime = "nodejs";

const ENDPOINT = "/api/v1/search/cards";

function parseLimit(raw: string | null): number {
  const n = parseInt(raw ?? "20", 10);
  if (!Number.isFinite(n) || n <= 0) return 20;
  return Math.min(n, CARD_SEARCH_MAX_LIMIT);
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const game = (url.searchParams.get("game") ?? "").trim();
  const q = (url.searchParams.get("q") ?? "").trim();
  const limit = parseLimit(url.searchParams.get("limit"));

  // Teaching hints are host-qualified full URLs pointing at doors that
  // actually open on that host. (The previous hint said "/api/v1/games",
  // which 404s on cambridgetcg.com and is auth-walled on the wholesale
  // host — verified live 2026-07-05. Misdirection is worse than silence.)
  if (!game) {
    return errorResponse({
      code: "MISSING_PARAM",
      message:
        "?game is required (e.g. ?game=op or ?game=pkm). " +
        "The catalog's game list is at https://cambridgetcg.com/api/v1/universal/games; " +
        "the human-browsable price guide at https://cambridgetcg.com/prices names each game's slug.",
      details: {
        param: "game",
        examples: ["op", "pkm"],
        list_games: "https://cambridgetcg.com/api/v1/universal/games",
      },
      endpoint: ENDPOINT,
    });
  }
  if (!q) {
    return errorResponse({
      code: "MISSING_PARAM",
      message: "?q is required (e.g. ?q=OP01-001 or ?q=001).",
      details: { param: "q" },
      endpoint: ENDPOINT,
    });
  }

  const answer = await searchCards({ game, q, limit });
  if (!answer.ok) {
    return errorResponse({
      code: answer.code,
      message: answer.message,
      ...(answer.param ? { details: { param: answer.param } } : {}),
      endpoint: ENDPOINT,
    });
  }

  return jsonResponse({
    endpoint: ENDPOINT,
    data: answer.data,
    sources: ["wholesale-rds.cards"],
    source_license: ["proprietary"],
    freshness: "market_signal",
    license: "NOASSERTION",
  });
}
