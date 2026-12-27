import { MEMBER_PRICE_POLICIES } from '@cambridge-tcg/data-ingest/member-prices';

/** Tests only. CardRush's policy as it ran while its prices were collected and
 * shown, from 2026-10-28 to 2026-12-27. The policy as written opens no use, so
 * the writer refuses CardRush rows
 * (docs/decisions/2026-12-27-plans-and-held-cardrush-prices.md). */
export function restoreCardRushPolicyAsItRan(): void {
  Object.assign(MEMBER_PRICE_POLICIES.cardrush, { uses: ['member-display'], paused: null });
}

/** Tests only. Stores CardRush rows as its collector did, leaving everything
 * else in the suite under the policy as written: production's position, which
 * holds such rows and may not show them. The writer checks each row's
 * permission before its first await, so the policy is put back at once. */
export function writtenWhileCardRushRan<T>(write: () => Promise<T>): Promise<T> {
  const { uses, paused } = MEMBER_PRICE_POLICIES.cardrush;
  restoreCardRushPolicyAsItRan();
  try { return write(); } finally { Object.assign(MEMBER_PRICE_POLICIES.cardrush, { uses, paused }); }
}
