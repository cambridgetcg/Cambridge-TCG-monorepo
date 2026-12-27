import type { MemberPriceUse, MemberPriceObservation, MemberPriceSource } from '@cambridge-tcg/data-spec';

export type { MemberPriceUse, MemberPriceSource };
export interface MemberPriceQuery {
  /** Any reviewed source. Scryfall, which has no API or download release,
   * reads there as empty, as before; a derivation input that was never
   * released there (CardRush, TCGplayer) is refused there, as an unknown
   * source was. */
  source?: MemberPriceSource;
  game?: string;
  /** Canonical set code; only exact mapped rows can match this filter. */
  set?: string;
  sku?: string;
  metric?: string;
  q?: string;
  mode: 'current' | 'history';
  limit: number;
  cursor?: string;
}
export type MemberPriceItem = MemberPriceObservation;
/** Raw TCGplayer values are display-only (Yu, 2026-10-28): a member may look
 * at them, not harvest them. CardRush's were too, until its display was paused
 * on 2026-12-27; now no view offers them. A source that feeds Cambridge-
 * derived data and has never had a member-api release is offered only to the
 * current view of a narrowed search (a SKU, a set within a game, or a name
 * search), at most DISPLAY_ONLY_INPUT_PAGE_LIMIT rows a page, and a cursor
 * chain whose filtered snapshot holds its rows ends after
 * DISPLAY_ONLY_INPUT_PAGES pages. Cardmarket (whose member-api release is
 * paused, not absent) and Scryfall (never a derivation input) read exactly as
 * before, and so does any view that holds no display-only row.
 */
export const DISPLAY_ONLY_INPUT_PAGE_LIMIT = 50;
export const DISPLAY_ONLY_INPUT_PAGES = 3;
export const DISPLAY_ONLY_INPUT_PAGES_END = `TCGplayer prices are for looking at, not collecting, so a view that includes them ends after ${DISPLAY_ONLY_INPUT_PAGES} pages. Narrow the search, or choose another source, to see other rows.`;
/** A history page reads a bounded number of stored rows, matching or not. */
export const HISTORY_PAGE_PARTIAL = 'This page stopped at its reading limit before the end of the stored history. More rows may match: follow nextCursor.';
/** The API and downloads never carry the rows of a source isDisplayOnlyInput
 * names, shown on /prices (TCGplayer) or no longer (CardRush). */
export const DISPLAY_ONLY_INPUT_NOT_EXPORTED = 'This price source is never served through the API or downloads.';
export const isDisplayOnlyInput = (policy: { uses: readonly MemberPriceUse[]; paused: { uses: readonly MemberPriceUse[] } | null; derivation: object | null }): boolean =>
  policy.derivation !== null && !policy.uses.includes('member-api') && !policy.paused?.uses.includes('member-api');
export const displayOnlyInputsNarrowed = (query: Pick<MemberPriceQuery, 'sku' | 'set' | 'game' | 'q'>): boolean =>
  Boolean(query.sku || (query.set && query.game) || query.q);
export const displayOnlyInputsOffered = (query: Pick<MemberPriceQuery, 'mode' | 'limit' | 'sku' | 'set' | 'game' | 'q'>): boolean =>
  query.mode === 'current' && query.limit <= DISPLAY_ONLY_INPUT_PAGE_LIMIT && displayOnlyInputsNarrowed(query);
export interface MemberPricePage {
  status: 'available' | 'empty' | 'unavailable';
  items: MemberPriceItem[];
  nextCursor: string | null;
  /** Immutable committed-batch ID ceiling, NOT a source freshness claim. */
  watermark: string | null;
  /** Time this pagination snapshot was opened, NOT source freshness. */
  asOf: string | null;
  /** Rows in this filtered snapshot, or null when it was not counted: a
   * history read counts only one SKU, or an answer that fits its first page. */
  total: number | null;
  count: number;
  /** The end of this filtered result. A history page may hold fewer rows than
   * its limit, or none, and not be complete: follow nextCursor. */
  complete: boolean;
  reason?: string;
  /** Set when this use of the source's rows is paused; `reason` says why. */
  paused?: { source: MemberPriceSource; uses: readonly MemberPriceUse[]; since: string };
}
export class MemberPriceQueryError extends Error {
  constructor(message: string) { super(message); this.name = 'MemberPriceQueryError'; }
}
