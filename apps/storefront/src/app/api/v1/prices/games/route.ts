/**
 * GET /api/v1/prices/games — the games that have a price guide, which the
 * per-game routes' 404 points to. Read from the config, not the catalogue.
 */
import { jsonResponse } from "@/lib/data-pantry";
import { PRICE_GUIDE_GAMES } from "@/lib/prices/games-config";

export async function GET(): Promise<Response> {
  return jsonResponse({
    endpoint: "/api/v1/prices/games",
    sources: ["ctcg-derived"],
    source_license: ["cc0"],
    freshness: "methodology",
    data: {
      note: "Open a game by its slug or its code. The guides list sets and cards; legacy prices in them are withheld (null). Cambridge's own reference prices are at /api/v1/market/reference and need a member data key.",
      games: [...PRICE_GUIDE_GAMES]
        .sort((a, b) => a.display_priority - b.display_priority)
        .map((g) => ({
          slug: g.slug,
          code: g.game_code,
          name: g.display_name,
          coverage_status: g.coverage_status,
          api_path: `/api/v1/prices/games/${g.slug}`,
          html: `/prices/${g.slug}`,
        })),
    },
  });
}
