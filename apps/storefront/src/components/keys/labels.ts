import { memberKeyDate } from "@/lib/datafeed/member-key-life";
import type { MemberKeySummary } from "@/lib/datafeed/member-keys";

export function isOver(key: MemberKeySummary, now: number): boolean {
  return key.revokedAt !== null || Date.parse(key.expiresAt) <= now;
}

/** A key made before we kept this day may have been used without a note, so an
 * empty day is never called "never". */
export function lastUse(key: MemberKeySummary, now: number): string {
  if (key.lastUsedOn) return `Last used on ${memberKeyDate(key.lastUsedOn)}`;
  return isOver(key, now) ? "No use noted" : "No use noted yet";
}

const ENDED_BY = {
  owner: "Ended by you",
  holder: "Ended by whoever was using it",
  staff: "Ended by Cambridge TCG",
} as const;

/** The day it ends, or how it ended and when. */
export function howItEnds(key: MemberKeySummary, now: number): string {
  if (key.revokedAt) return `${key.endedBy ? ENDED_BY[key.endedBy] : "Ended"}, ${memberKeyDate(key.revokedAt)}`;
  return isOver(key, now) ? `Reached its end date, ${memberKeyDate(key.expiresAt)}` : `Ends on ${memberKeyDate(key.expiresAt)}`;
}
