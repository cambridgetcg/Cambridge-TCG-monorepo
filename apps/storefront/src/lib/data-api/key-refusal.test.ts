import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { knownAgentName, memberKeyEndingNotice, memberKeyLink, memberKeyRefusal } from "./key-refusal";

const OPEN = { NODE_ENV: "production", ACCOUNT_ADMISSION_MODE: "reviewed-adult-terms-v1" } as unknown as NodeJS.ProcessEnv;
const CLOSED = { NODE_ENV: "production", ACCOUNT_ADMISSION_MODE: "paused" } as unknown as NodeJS.ProcessEnv;
const on = "2027-01-03T23:30:00.000Z";

describe("what a call without a working key is told", () => {
  it("gives each case its reason code and the link to pass on", () => {
    const say = (why: Parameters<typeof memberKeyRefusal>[0]) => memberKeyRefusal(why, { env: OPEN });
    expect(say({ reason: "missing" })).toMatchObject({ reasonCode: "missing_credentials", message: expect.stringContaining("none came with the call") });
    expect(say({ reason: "malformed" })).toMatchObject({ reasonCode: "malformed_credentials", message: expect.stringContaining("check that all of it was copied, without quotes") });
    expect(say({ reason: "unknown" })).toMatchObject({ reasonCode: "unknown_or_revoked_key", message: expect.stringContaining("We don't know this key") });
    expect(say({ reason: "expired", on })).toMatchObject({ reasonCode: "key_expired", message: expect.stringContaining("reached its end date, 3 January 2027") });
    for (const why of [{ reason: "missing" }, { reason: "malformed" }, { reason: "unknown" }, { reason: "expired", on }, { reason: "ended", on, by: "owner" }] as const) {
      const { message } = say(why);
      expect(message, why.reason).toContain("https://cambridgetcg.com/key");
      expect(message, why.reason).toContain("your person");
    }
  });

  it("says who ended a key, and not to go on with it", () => {
    const ended = (by: "owner" | "holder" | "staff" | null) => memberKeyRefusal({ reason: "ended", on, by }, { env: OPEN }).message;
    expect(ended("owner")).toContain("ended on 3 January 2027 from the account it belongs to. Stop using it.");
    expect(ended("holder")).toContain("by whoever was using it, with key.end. Stop using it.");
    expect(ended("staff")).toContain("by Cambridge TCG; https://cambridgetcg.com/contact answers questions about that. Stop using it.");
    expect(ended(null)).toContain("ended on 3 January 2027. Stop using it.");
  });

  it("says accounts are closed only while they are, and only to someone who may have none", () => {
    const closed = "New accounts are closed for now";
    for (const reason of ["missing", "malformed"] as const) {
      expect(memberKeyRefusal({ reason }, { env: CLOSED }).message).toContain(closed);
      expect(memberKeyRefusal({ reason }, { env: OPEN }).message).not.toContain(closed);
    }
    expect(memberKeyRefusal({ reason: "expired", on }, { env: CLOSED }).message).not.toContain(closed);
  });

  it("names an app only when it named itself, and never repeats what it sent", () => {
    expect(knownAgentName("claude-code/2.1.354 (sdk-cli)")).toBe("Claude Code");
    expect(knownAgentName("codex-mcp-client/0.179.0")).toBe("Codex");
    for (const other of [null, "", "node", "Mozilla/5.0 claude-code/1", "<script>alert(1)</script>"]) expect(knownAgentName(other), String(other)).toBeNull();
    expect(memberKeyLink("Claude Code")).toBe("https://cambridgetcg.com/key?for=Claude%20Code");
    expect(memberKeyLink()).toBe("https://cambridgetcg.com/key");
  });

  it("speaks of the end only as it comes near", () => {
    const now = Date.parse("2026-12-29T12:00:00.000Z");
    const madeAt = "2026-10-15T12:00:00.000Z";
    expect(memberKeyEndingNotice({ madeAt, endsAt: "2027-01-12T23:59:59.000Z" }, now)).toContain("This key ends on 12 January 2027.");
    expect(memberKeyEndingNotice({ madeAt, endsAt: "2027-01-13T23:59:59.000Z" }, now)).toBeNull();
    // On its last day too, until it has ended.
    expect(memberKeyEndingNotice({ madeAt, endsAt: "2026-12-29T23:59:59.000Z" }, now, "Codex")).toContain("/key?for=Codex.");
    expect(memberKeyEndingNotice({ madeAt, endsAt: "2026-12-29T11:00:00.000Z" }, now)).toBeNull();
    // A key made for a week says nothing on its first day.
    expect(memberKeyEndingNotice({ madeAt: "2026-12-29T11:00:00.000Z", endsAt: "2027-01-05T23:59:59.000Z" }, now)).toBeNull();
  });
});
