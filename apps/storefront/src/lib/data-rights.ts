// What anyone may do with what this site serves, in four lines. Updated
// 2026-12-08 alongside the live membership & derived-data plans (see
// docs/decisions/2026-12-08-membership-plans-and-live-billing.md and
// docs/plans/tcg-data-platform/paid-data-api.md §7).
export const DATA_RIGHTS_LINES = [
  "Our own catalogue data, specs and pages are CC0: use them freely, including for AI training.",
  "Card art and card text belong to their publishers; we host official images with credit and take them down on request.",
  "Third-party prices name their source, and we use them only as that source permits: some appear only on our pages, never in our API or downloads. Paid plans sell market data we derive, never a source's own prices.",
  "We don't scrape sites that forbid it, and we don't collect personal data about people on other platforms.",
] as const;

export const DATA_RIGHTS = DATA_RIGHTS_LINES.join(" ");
