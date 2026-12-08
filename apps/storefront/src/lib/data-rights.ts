// What anyone may do with what this site serves, in four lines. Yu approved
// this wording on 2026-10-19 in place of the longer access/reuse boundary
// text, so crawlers, agents and people all read the same short answer. Line 3
// was reworded at Yu's request on 2026-10-29, and line 1 + the derived-data
// sentence on line 3 were updated on 2026-12-08 with Yu's approval for Data
// API publication (docs/plans/tcg-data-platform/paid-data-api.md §7).
export const DATA_RIGHTS_LINES = [
  "Our own catalogue data, specs and pages are CC0: use them freely, including for AI training.",
  "Card art and card text belong to their publishers; we host official images with credit and take them down on request.",
  "Third-party prices name their source, and we use them only as that source permits: some appear only on our pages, never in our API or downloads. Paid plans sell market data we derive, never a source's own prices.",
  "We don't scrape sites that forbid it, and we don't collect personal data about people on other platforms.",
] as const;

export const DATA_RIGHTS = DATA_RIGHTS_LINES.join(" ");
