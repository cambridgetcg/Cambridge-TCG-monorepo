import { errorResponse } from "@/lib/data-pantry";

/**
 * POST /api/membership/subscribe — retired 2026-07-21.
 *
 * This sold a lower trading commission. Commission went to 0% for everyone, so
 * there was nothing left to sell. The membership and data plans at /membership
 * are a later, separate product with their own checkout. Existing subscriptions were cancelled and refunded when this
 * shipped. This answers 410 so stale clients meet a teaching envelope, not a
 * silent new charge.
 */
export async function POST() {
  return errorResponse({
    code: "DEPRECATED",
    message:
      "This membership was retired on 21 July 2026. It bought a lower trading " +
      "commission, and commission is now 0% for everyone. The current " +
      "membership and data plans are separate and are listed at /membership.",
    docs: "/methodology/fees",
    endpoint: "/api/membership/subscribe",
    details: { retired_at: "2026-07-21", replacement: { plans: "/membership", plans_json: "/api/v1/plans" } },
  });
}
