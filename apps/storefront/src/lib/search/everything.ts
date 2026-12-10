/**
 * Shared server-side composer for card search + full detail folding.
 *
 * Consumed directly by both:
 *   - GET /api/v1/search/everything (HTTP JSON envelope)
 *   - /prices/search (human-facing Next.js Server Component)
 *
 * Keeping the composition logic here lets REST and UI adapters call shared
 * server functions directly instead of making self-HTTP requests using incoming
 * Host headers.
 */

import { NextRequest } from "next/server";
import { FRESHNESS } from "@cambridge-tcg/data-spec";
import { normalizeLanguageCode, resolveGameToken, type GameCode } from "@cambridge-tcg/sku";
import {
  scoreMatches,
  summarizeMatches,
  parseSetNumberShape,
  parseSearchSku,
  groupSiblings,
  type ResolvedMatch,
} from "@/lib/search/resolver";
import { fetchSearchCandidates } from "@/lib/search/catalog-lookup";
import { GET as composeCard } from "@/app/api/v1/cards/[sku]/everything/route";
import type { ReferencePrice } from "@/app/prices/search/ReferencePriceView";

export type MatchSummary = ReturnType<typeof summarizeMatches>;

export interface ComposedCardPriceRow {
  source: string;
  source_url: string | null;
  source_currency: string;
  source_license_tier: string;
  amount_gbp: number;
  snapshot_date: string;
}

export interface ComposedCardHistory {
  source: string;
  source_license_tier: string;
  count: number;
  summary: {
    earliest: string | null;
    latest: string | null;
    median_gbp: number | null;
    min_gbp: number | null;
    max_gbp: number | null;
    observations: number;
  };
}

export interface ComposedCardSibling {
  sku: string;
  lang: string | null;
  variant: string | null;
  set_code: string | null;
  rarity: string | null;
  name: string;
  image_url: string | null;
  has_current_price: boolean;
  price_gbp: number | null;
  is_self: boolean;
  variant_kind:
    | "self"
    | "language"
    | "alt-art"
    | "parallel"
    | "super-parallel"
    | "promo"
    | "unknown";
  variant_kind_reason: string;
  effective_language: "ja" | "en" | "unknown";
}

export interface ComposedCardEverything {
  card: {
    sku: string;
    game: string | null;
    set_code: string | null;
    card_number: string;
    lang: string | null;
    variant: string | null;
    name: string;
    name_en: string | null;
    name_translations: Record<string, string> | null;
    image_url: string | null;
    rarity: string | null;
    set_name: string | null;
  };
  prices_today: {
    snapshot_date: string | null;
    rows: ComposedCardPriceRow[];
    agreement: {
      distinct_source_count: number;
      min_gbp: number | null;
      max_gbp: number | null;
      spread_gbp: number | null;
      coefficient_of_variation: number | null;
    } | null;
    note: string;
  };
  history: ComposedCardHistory[];
  siblings: ComposedCardSibling[];
  reference_price: ReferencePrice;
}

export interface SearchEverythingData {
  input: { game: string; q: string; lang: string | null };
  lookup: { limit: number; truncated: boolean };
  matches: ResolvedMatch[];
  summary: MatchSummary;
  folded_sku: string | null;
  everything: ComposedCardEverything | null;
  composition: {
    composer_call: "ok" | "absent" | "error";
  };
}

export interface SearchEverythingSuccess {
  ok: true;
  gameCode: GameCode;
  data: SearchEverythingData;
  sources: readonly string[];
  source_license: readonly string[];
  upstream_proxy?: readonly string[];
  retrieved_at: string;
  freshness_seconds: number;
}

export interface SearchEverythingFailure {
  ok: false;
  error: {
    code: "MISSING_PARAM" | "INVALID_INPUT" | "SOURCE_UNAVAILABLE";
    message: string;
    details?: Record<string, unknown>;
  };
}

export type SearchEverythingResult = SearchEverythingSuccess | SearchEverythingFailure;

export interface SearchEverythingParams {
  game: string;
  q: string;
  lang?: string;
  limit?: number;
}

export async function searchEverything(
  params: SearchEverythingParams,
): Promise<SearchEverythingResult> {
  const game = params.game.trim();
  const q = params.q.trim();
  const lang = (params.lang ?? "").trim().toLowerCase();
  const limit = params.limit ?? 50;

  if (!game || !q) {
    return {
      ok: false,
      error: {
        code: "MISSING_PARAM",
        message: "?game and ?q are both required (e.g. ?game=op&q=OP01-001).",
        details: { game, q },
      },
    };
  }

  // Shared candidate retrieval keeps the requested game fixed.
  const setNum = parseSetNumberShape(q);
  const skuShape = parseSearchSku(q);
  const gameCode = resolveGameToken(game);
  if (!gameCode || gameCode === "tst" || (skuShape && skuShape.game !== gameCode)) {
    return {
      ok: false,
      error: {
        code: "INVALID_INPUT",
        message: "Choose a registered public game that agrees with the supplied SKU.",
        details: { param: "game" },
      },
    };
  }
  if (q.length > 256 || (lang && !normalizeLanguageCode(lang))) {
    return {
      ok: false,
      error: {
        code: "INVALID_INPUT",
        message:
          "Search query must be at most 256 characters; language must be a supported alias or two-letter code.",
      },
    };
  }

  const wholesaleQ = skuShape
    ? `${skuShape.set}-${skuShape.number}`
    : setNum
      ? `${setNum.set}-${setNum.number}`
      : q;

  const wholesaleResp = await fetchSearchCandidates({
    game: gameCode,
    q: wholesaleQ,
    limit,
  });
  if (wholesaleResp.source === "unavailable") {
    return {
      ok: false,
      error: {
        code: "SOURCE_UNAVAILABLE",
        message: "Card search could not reach its catalog source. Try again later.",
      },
    };
  }

  const matches: ResolvedMatch[] = scoreMatches({ game: gameCode, q }, wholesaleResp.items);
  const summary = summarizeMatches(matches);

  // Fold conditions (all must hold):
  //   1. At least one exact match exists.
  //   2. Exactly one eligible printing from a complete candidate page.
  //      Language filters narrow the choice; variants remain distinct.
  let foldedSku: string | null = null;
  if (!wholesaleResp.truncated && summary.count > 0 && summary.best_confidence === "exact") {
    const exactMatches = matches.filter((m) => m.confidence === "exact");
    const groups = groupSiblings(exactMatches);
    if (groups.size === 1) {
      const candidates = Array.from(groups.values())[0]!;
      const preferred =
        lang && candidates.find((m) => m.lang === normalizeLanguageCode(lang));
      const eligible = lang
        ? candidates.filter((m) => m.lang === normalizeLanguageCode(lang))
        : candidates;
      if (eligible.length === 1) foldedSku = preferred ? preferred.sku : eligible[0]!.sku;
    }
  }

  // Delegate locally with a fresh public GET request. Caller-controlled host,
  // protocol and authorization headers never become an outbound HTTP target
  // or grant this public composition another access level.
  let everything: ComposedCardEverything | null = null;
  let composer_call: "ok" | "absent" | "error" = "absent";
  if (foldedSku) {
    try {
      const composerRequest = new NextRequest(
        `https://cambridgetcg.com/api/v1/cards/${encodeURIComponent(foldedSku)}/everything`,
        { headers: { Accept: "application/json" } },
      );
      const composerRes = await composeCard(composerRequest, {
        params: Promise.resolve({ sku: foldedSku }),
      });
      if (composerRes.ok) {
        const body = await composerRes.json();
        everything = (body?.data as ComposedCardEverything | undefined) ?? null;
        composer_call = "ok";
      } else {
        composer_call = "error";
      }
    } catch {
      composer_call = "error";
    }
  }

  return {
    ok: true,
    gameCode,
    data: {
      input: { game, q, lang: lang || null },
      lookup: { limit, truncated: wholesaleResp.truncated },
      matches,
      summary,
      folded_sku: foldedSku,
      everything,
      composition: {
        composer_call,
      },
    },
    sources: foldedSku ? ["wholesale-rds.cards", "ctcg-storefront"] : ["wholesale-rds.cards"],
    source_license: foldedSku ? ["proprietary", "proprietary"] : ["proprietary"],
    retrieved_at: new Date().toISOString(),
    freshness_seconds: FRESHNESS.market_signal,
  };
}
