/**
 * POST /api/tradein/submit — retired 2026-07-06 (collectors-first,
 * docs/decisions/2026-07-06-collectors-first.md).
 *
 * This accepted trade-in submissions: cards a collector wanted to sell
 * TO the platform for store credit or cash. The desk closed with zero
 * submissions ever received and zero credit outstanding. The platform
 * no longer buys cards.
 */

import { errorResponse } from "@/lib/data-pantry";

export async function POST() {
  return errorResponse({
    code: "DEPRECATED",
    message:
      "The Cambridge TCG trade-in desk closed on 2026-07-06 — the platform " +
      "no longer buys cards. " +
      "New card sales between collectors here were retired on 2026-09-23 too. " +
      "Existing trades are at /account/trades.",
    docs: "/methodology/regulator",
    endpoint: "/api/tradein/submit",
    details: {
      retired_at: "2026-07-06",
      replacement: {
        trades: "/account/trades",
        explainer: "/trade-in",
      },
    },
  });
}
