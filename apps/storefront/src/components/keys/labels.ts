import { memberKeyDate } from "@/lib/datafeed/member-key-life";
import type { MemberKeySummary } from "@/lib/datafeed/member-keys";

/** Said before signing in, and beside the button that makes a key. */
export const FOR_YOU = "This step is for you, not for your agent. If an agent can see this screen or controls this browser, open this page in your own browser first.";

export function isOver(key: MemberKeySummary, now: number): boolean {
  return key.revokedAt !== null || Date.parse(key.expiresAt) <= now;
}

/** A key made before we kept this day may have been used without a note, so an
 * empty day is never called "never". */
export function lastUse(key: MemberKeySummary): string {
  return key.lastUsedOn ? `Last used on ${memberKeyDate(key.lastUsedOn)}` : "Not used, as far as we know";
}

const ENDED_BY = {
  // Anyone signed in to the account can do this, so it doesn't say "by you".
  owner: "Ended from your account",
  holder: "Ended by whoever was using it",
  staff: "Ended by Cambridge TCG",
} as const;

/** The day it ends, or how it ended and when. */
export function howItEnds(key: MemberKeySummary, now: number): string {
  if (key.revokedAt) return `${key.endedBy ? ENDED_BY[key.endedBy] : "Ended"}, ${memberKeyDate(key.revokedAt)}`;
  return isOver(key, now) ? `Reached its end date, ${memberKeyDate(key.expiresAt)}` : `Ends on ${memberKeyDate(key.expiresAt)}`;
}
