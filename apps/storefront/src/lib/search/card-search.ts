/**
 * Card search as one function: GET /api/v1/search/cards and the MCP tool
 * catalog.search both answer from it, so they find the same cards and give the
 * same fields.
 */

import { resolveGameToken } from "@cambridge-tcg/sku";
import { fetchSearchCandidates } from "@/lib/search/catalog-lookup";
import {
  nextMatch,
  parseSearchSku,
  parseSetNumberShape,
  scoreMatches,
  summarizeMatches,
  type ResolvedMatch,
} from "@/lib/search/resolver";

export const CARD_SEARCH_MAX_LIMIT = 100;
export const CARD_SEARCH_MAX_QUERY = 256;
/** The MCP tool's page when none is asked for: about 5 KB, which fits a
 *  model's context. The REST route keeps its 20. */
export const CARD_SEARCH_MCP_LIMIT = 10;

export interface CardSearchResult {
  input: { game: string; q: string };
  lookup: { limit: number; truncated: boolean };
  matches: ResolvedMatch[];
  summary: ReturnType<typeof summarizeMatches>;
  /** The plain printing, or the only exact match; null when it is the caller's
   *  choice. Absent when nothing matched. */
  next_step?: string | null;
}

export type CardSearchAnswer =
  | { ok: true; data: CardSearchResult }
  | { ok: false; code: "INVALID_INPUT" | "SOURCE_UNAVAILABLE"; param?: "game" | "q"; message: string };

/** `game` and `q` are trimmed and not empty; `limit` is 1 to CARD_SEARCH_MAX_LIMIT. */
export async function searchCards({ game, q, limit }: { game: string; q: string; limit: number }): Promise<CardSearchAnswer> {
  // Pre-parse the query so we can pass the most specific filter to the
  // wholesale prices route. When the input is `SET-NUM`, the `q=` filter
  // matches the cardNumber column (ilike); the wholesale route already
  // returns one row per language variant. When the input is the full
  // canonical SKU, we use it directly. Otherwise pass the raw token.
  const setNum = parseSetNumberShape(q);
  const skuShape = parseSearchSku(q);
  const gameCode = resolveGameToken(game);
  if (!gameCode || gameCode === "tst" || (skuShape && skuShape.game !== gameCode)) {
    return { ok: false, code: "INVALID_INPUT", param: "game", message: "Choose a registered public game that agrees with the supplied SKU." };
  }
  if (q.length > CARD_SEARCH_MAX_QUERY) {
    return { ok: false, code: "INVALID_INPUT", param: "q", message: `Search query must be at most ${CARD_SEARCH_MAX_QUERY} characters.` };
  }

  // Decide what to send to the wholesale prices route. The wholesale
  // route's `q=` does an ILIKE on cardNumber + name + name_en, so any of
  // these forms will surface the candidate rows; the resolver scores them.
  const wholesaleQ = skuShape
    ? `${skuShape.set}-${skuShape.number}`
    : setNum ? `${setNum.set}-${setNum.number}` : q;

  const found = await fetchSearchCandidates({ game: gameCode, q: wholesaleQ, limit });
  if (found.source === "unavailable") {
    return { ok: false, code: "SOURCE_UNAVAILABLE", message: "Card search could not reach its catalog source. Try again later." };
  }

  const head = { input: { game, q }, lookup: { limit, truncated: found.truncated } };
  // Substrate-honest empty: don't pretend an error occurred. Empty
  // matches array + summary.count=0 + ambiguous=false.
  if (found.items.length === 0) return { ok: true, data: { ...head, matches: [], summary: summarizeMatches([]) } };

  const matches = scoreMatches({ game: gameCode, q }, found.items);
  const next = nextMatch(matches);
  return {
    ok: true,
    data: {
      ...head,
      matches,
      summary: summarizeMatches(matches),
      next_step: next ? `/api/v1/cards/${encodeURIComponent(next.sku)}/everything` : null,
    },
  };
}
