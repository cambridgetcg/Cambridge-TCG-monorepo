/** Commercial acquisition is retired. Existing obligations keep their lifecycle. */
export const NEW_PAID_COMMERCE_RETIRED = true;
export const NEW_PAID_COMMERCE_RETIRED_CODE = "NEW_PAID_COMMERCE_RETIRED";
export const NEW_PAID_COMMERCE_RETIRED_MESSAGE =
  "New card orders, listings, bids and checkout have been retired. Existing records, settlement, cancellations and refunds remain available.";

/** The same, saying where those records are, for a notice that stands in
 *  for the site notice (DevBanner's copy says "through your account"), so
 *  hiding the banner loses nothing. */
export const NEW_PAID_COMMERCE_RETIRED_NOTICE =
  "New card orders, listings, bids and checkout have been retired. Existing records, settlement, cancellations and refunds remain available through your account.";

export class NewPaidCommerceRetiredError extends Error {
  readonly code = NEW_PAID_COMMERCE_RETIRED_CODE;
  readonly status = 410;

  constructor() {
    super(NEW_PAID_COMMERCE_RETIRED_MESSAGE);
    this.name = "NewPaidCommerceRetiredError";
  }
}

/**
 * Consolidated membership & data-API plans' own admission (Yu, 2026-10-28;
 * expanded to Collector / Pro / Business and live Stripe support on 2026-12-08).
 * It is separate from the retail/P2P/auction retirement above and reopens none
 * of it: NEW_PAID_COMMERCE_RETIRED stays true, and every retired commerce
 * admission stays closed (410). Checkout stays closed until
 * DATA_API_CHECKOUT_INTAKE is "test" (operators only, requires a test key) or
 * "live" (all authenticated members, requires a live key).
 */
export const DATA_API_PAID_PLANS = Object.freeze({
  scope: "membership-and-data-api-subscriptions",
  mode: "env-gated-test-or-live",
  livePayments: true,
  decidedBy: "Yu",
  decidedOn: "2026-12-08",
  decision: "docs/decisions/2026-12-08-membership-plans-and-live-billing.md",
} as const);

export function newPaidCommerceRetiredResponse(): Response {
  return Response.json(
    { code: NEW_PAID_COMMERCE_RETIRED_CODE, error: NEW_PAID_COMMERCE_RETIRED_MESSAGE },
    { status: 410, headers: { "Cache-Control": "private, no-store" } },
  );
}
