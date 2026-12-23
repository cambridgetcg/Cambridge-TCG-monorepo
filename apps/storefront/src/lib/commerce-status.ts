/**
 * What is closed here and what may be on sale, in words every surface can share.
 *
 * Two different things get called "commerce": trading cards here (retired on
 * 23 September 2026, 410 in code) and membership and data plans (their own
 * admission since December 2026). Pages that typed the first by hand went on
 * telling visitors that all paid commerce was retired after plans went live.
 *
 * Whether plans can be bought is a runtime setting (dataApiSaleStatus), so
 * these sentences say where that is answered instead of repeating the answer.
 */
export const CARD_SALES_RETIRED =
  "Buying and selling cards here was retired on 23 September 2026: new orders, listings, offers, auctions, lots and checkout return 410, and existing agreements still settle.";

export const PLANS_ARE_SEPARATE =
  "Membership and data plans are separate: /membership and /api/v1/plans list them and say whether they are on sale.";

export const COMMERCE_STATUS = `${CARD_SALES_RETIRED} ${PLANS_ARE_SEPARATE}`;
