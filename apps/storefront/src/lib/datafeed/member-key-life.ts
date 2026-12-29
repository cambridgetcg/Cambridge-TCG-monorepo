/**
 * How long a member data key lives, in words and numbers. Nothing here reads
 * the database or the environment, so pages, mail and answers can share it.
 */

/** The choices, in days. Whoever makes the key picks one (Yu, 2026-12-29). */
export const MEMBER_KEY_LIFETIMES = [7, 30, 90, 365] as const;
export type MemberKeyLifetime = (typeof MEMBER_KEY_LIFETIMES)[number];

/** Picked already on the form, and what a request that names no length gets. */
export const MEMBER_KEY_DEFAULT_DAYS: MemberKeyLifetime = 90;

const DAY_MS = 86_400_000;
/** Which day of the UTC calendar a moment falls on, counted from 1970. */
const utcDay = (at: string | Date | number) => Math.floor(new Date(at).getTime() / DAY_MS);

export function isMemberKeyLifetime(value: unknown): value is MemberKeyLifetime {
  return typeof value === "number" && (MEMBER_KEY_LIFETIMES as readonly number[]).includes(value);
}

export function memberKeyLifetimeLabel(days: MemberKeyLifetime): string {
  return days === 365 ? "1 year" : `${days} days`;
}

/** One mail goes out before a key ends: a week before, or a day before for a
 * key that only lasts a week. */
export function memberKeyReminderDays(lifetimeDays: number): number {
  return lifetimeDays <= 7 ? 1 : 7;
}

/** From how many days before its end every answer to a key says so: two weeks,
 * or the last third of a shorter life, so that a key made for a week doesn't
 * talk about ending from its first day. */
export function memberKeyNoticeDays(madeAt: string, endsAt: string): number {
  const life = utcDay(endsAt) - utcDay(madeAt);
  return Number.isFinite(life) ? Math.max(1, Math.min(14, Math.floor(life / 3))) : 14;
}

const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** "12 January 2027", in UTC: a key works to the end of that day. */
export function memberKeyDate(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isFinite(date.getTime()) ? DATE.format(date) : "an unknown date";
}

/** Days from today to the key's last day, by the calendar: 1 on the day before,
 * 0 on the last day itself and after it. */
export function memberKeyDaysLeft(endsAt: string | Date, now: number): number {
  const days = utcDay(endsAt) - utcDay(now);
  return Number.isFinite(days) ? Math.max(0, days) : 0;
}
