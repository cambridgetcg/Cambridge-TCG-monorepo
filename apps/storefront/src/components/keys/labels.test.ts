import { describe, expect, it } from "vitest";
import type { MemberKeySummary } from "@/lib/datafeed/member-keys";
import { howItEnds, isOver, lastUse } from "./labels";

const NOW = Date.parse("2027-01-10T12:00:00.000Z");
const key = (over: Partial<MemberKeySummary> = {}): MemberKeySummary => ({
  id: "k", name: "Claude Code", keyPrefix: "ctcg_member_Ab3dE9x", scope: "price-read",
  createdAt: "2027-01-01T00:00:00.000Z", expiresAt: "2027-04-01T00:00:00.000Z",
  revokedAt: null, lastUsedOn: null, endedBy: null, ...over,
});
const revokedAt = "2027-01-05T09:00:00.000Z";

describe("what the list says about a key", () => {
  it.each([
    ["the person who made it", key({ revokedAt, endedBy: "owner" }), "Ended by you, 5 January 2027"],
    ["whoever held it", key({ revokedAt, endedBy: "holder" }), "Ended by whoever was using it, 5 January 2027"],
    ["staff", key({ revokedAt, endedBy: "staff" }), "Ended by Cambridge TCG, 5 January 2027"],
    ["someone we didn't note", key({ revokedAt }), "Ended, 5 January 2027"],
    ["its own date", key({ expiresAt: "2027-01-08T00:00:00.000Z" }), "Reached its end date, 8 January 2027"],
  ])("a key ended by %s", (_by, ended, words) => {
    expect(howItEnds(ended, NOW)).toBe(words);
    expect(isOver(ended, NOW)).toBe(true);
  });

  it("a key that works, with the day it ends", () => {
    expect(isOver(key(), NOW)).toBe(false);
    expect(howItEnds(key(), NOW)).toBe("Ends on 1 April 2027");
    // The end itself is already over, as it is for the server.
    expect(isOver(key({ expiresAt: new Date(NOW).toISOString() }), NOW)).toBe(true);
  });

  it("the day of last use, and never \"not used\", which nobody knows of a key from before use was noted", () => {
    expect(lastUse(key({ lastUsedOn: "2027-01-09" }), NOW)).toBe("Last used on 9 January 2027");
    for (const unused of [key(), key({ revokedAt, endedBy: "owner" })]) expect(lastUse(unused, NOW)).toMatch(/^No use noted/);
  });
});
