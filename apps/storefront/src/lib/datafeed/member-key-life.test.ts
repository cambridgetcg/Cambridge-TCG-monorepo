import { describe, expect, it } from "vitest";
import { isMemberKeyLifetime, memberKeyDate, memberKeyDaysLeft, memberKeyLifetimeLabel, memberKeyNoticeDays, memberKeyReminderDays, MEMBER_KEY_DEFAULT_DAYS, MEMBER_KEY_LIFETIMES } from "./member-key-life";

describe("how long a key lives", () => {
  it("offers a week, a month, three months or a year, and three months unless asked", () => {
    expect([...MEMBER_KEY_LIFETIMES]).toEqual([7, 30, 90, 365]);
    expect(MEMBER_KEY_DEFAULT_DAYS).toBe(90);
    expect(MEMBER_KEY_LIFETIMES.map(memberKeyLifetimeLabel)).toEqual(["7 days", "30 days", "90 days", "1 year"]);
    for (const no of [0, 8, 366, -7, 7.5, Number.NaN, "7", null, undefined]) expect(isMemberKeyLifetime(no), String(no)).toBe(false);
  });

  it("reminds a week ahead, or a day ahead for a key that lasts a week", () => {
    expect(MEMBER_KEY_LIFETIMES.map(memberKeyReminderDays)).toEqual([1, 7, 7, 7]);
  });

  it("speaks of the end for two weeks at most, and less for a short life", () => {
    const made = "2026-12-29T12:00:00.000Z";
    const after = (days: number) => new Date(Date.parse(made) + days * 86_400_000).toISOString();
    expect(MEMBER_KEY_LIFETIMES.map((days) => memberKeyNoticeDays(made, after(days)))).toEqual([2, 10, 14, 14]);
  });

  it("writes the day in UTC, whatever the reader's clock, and counts days by the calendar", () => {
    expect(memberKeyDate("2027-01-03T23:59:59.000Z")).toBe("3 January 2027");
    expect(memberKeyDate("not a date")).toBe("an unknown date");
    const left = (now: string) => memberKeyDaysLeft("2027-01-05T23:59:59.000Z", Date.parse(now));
    expect(left("2026-12-29T00:00:00.000Z")).toBe(7);
    expect(left("2026-12-29T23:59:59.000Z")).toBe(7);
    expect(left("2027-01-04T23:59:59.000Z")).toBe(1);
    expect(left("2027-01-05T00:00:00.000Z")).toBe(0);
    expect(left("2027-01-09T00:00:00.000Z")).toBe(0);
    expect(memberKeyDaysLeft("nonsense", 0)).toBe(0);
  });
});
