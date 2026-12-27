import { errorResponse } from "@/lib/data-pantry";

/**
 * POST /api/quotes — retired 2026-07-06
 * (collectors-first, docs/decisions/2026-07-06-collectors-first.md).
 *
 * This was the we-buy desk's quote door: submit cards for a house
 * credit/cash quote. The platform no longer buys, sells, or quotes;
 * sellers price their own cards to other collectors. The quote records
 * and the admin desk were removed after the dated close-out decision recorded
 * no outstanding balance. This tombstone does not query production history and
 * stays as a 410 so stale clients meet a teaching envelope, not a 404.
 */
export async function POST(request: Request) {
  return errorResponse({
    code: "DEPRECATED",
    message:
      "The Cambridge TCG quote desk closed on 2026-07-06 — the platform " +
      "no longer buys cards for store credit or cash. " +
      "New card sales between collectors here were retired on 2026-09-23 too. " +
      "Existing trades are at /account/trades.",
    docs: "/methodology/regulator",
    endpoint: new URL(request.url).pathname,
    details: {
      retired_at: "2026-07-06",
      replacement: {
        trades: "/account/trades",
        explainer: "/trade-in",
      },
    },
  });
}
