import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ query: vi.fn(), sendEmail: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ query: mocks.query }));
vi.mock("../send", () => ({ sendEmail: mocks.sendEmail }));

import type { QueueRow } from "../queue";
import { handleMemberKeyMade, typed } from "./member-key-made";

const KEY_ID = "10000000-0000-4000-8000-000000000001";
const row = { id: "q-1", user_id: "user-1", event: "member_key_made", data: { keyId: KEY_ID } } as unknown as QueueRow;
// Times as the database's own driver gives them: text, near midnight in UTC.
const stored = (fields: Record<string, unknown> = {}) => ({
  name: "Claude Code", created_at: "2026-12-29 23:59:21.828+00", expires_at: "2027-03-29 23:59:21.828+00", past_end: false,
  revoked_at: null, ended_by: null, last_used_on: null, email: "sam@example.test", person: "Sam", memorial: false, ...fields,
});
async function mail(fields: Record<string, unknown> = {}) {
  mocks.query.mockResolvedValueOnce({ rows: [stored(fields)] });
  expect(await handleMemberKeyMade(row)).toEqual({ kind: "sent", messageId: "m-1" });
  return mocks.sendEmail.mock.lastCall![0] as { to: string; subject: string; html: string; text: string; unsubscribe?: unknown };
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.sendEmail.mockResolvedValue({ ok: true, messageId: "m-1" });
});

describe("the mail that says a key was made", () => {
  it("reads the key again and tells its owner about it, in words that also read well as plain text", async () => {
    const sent = await mail();
    expect(mocks.query.mock.calls[0]![1]).toEqual([KEY_ID]);
    expect(sent).toMatchObject({ to: "sam@example.test", subject: "A key was made for your account" });
    expect(sent.unsubscribe).toBeUndefined();
    expect(sent.text).toBe(`Hi Sam,

A key was made for your Cambridge TCG account.

Name: Claude Code
Made on: 29 December 2026
Ends on: 29 March 2027

Whoever holds it, such as an AI agent you gave it to, can read the price figures on your plan. It doesn’t open your collection, orders, messages, address or payments.

If you made it, there’s nothing to do.

If you didn’t, someone else may be signed in to your account, where they could see all of that. On the page below, end the key, then choose “Sign out everywhere”.

See or end your keys: https://cambridgetcg.com/account/data

You’re getting this because a key was made for your account. We send it for every key, so that you can spot one you didn’t make. Dates are in UTC.`);
    for (const words of ["Hi Sam,", "Claude Code", "29 December 2026", "29 March 2027", "price figures on your plan", "Sign out everywhere", "because a key was made"]) expect(sent.html).toContain(words);
    expect(sent.html).toMatch(/<a href="https:\/\/cambridgetcg\.com\/account\/data"[^>]*>\s*See or end your keys\s*<\/a>/);
  });

  it("is still sent when the key is over by then, and says so", async () => {
    for (const [fields, ended] of [
      [{ revoked_at: "2026-12-30 08:00:00+00", ended_by: "owner" }, "30 December 2026, from your account"],
      [{ revoked_at: "2026-12-30 08:00:00+00", ended_by: "holder" }, "30 December 2026, by whoever held it"],
      [{ revoked_at: "2026-12-30 08:00:00+00", ended_by: "staff" }, "30 December 2026, by our staff"],
      [{ revoked_at: "2026-12-30 08:00:00+00", ended_by: null }, "30 December 2026"],
      [{ expires_at: "2027-01-05 08:00:00+00", past_end: true }, "5 January 2027, its end date"],
    ] as const) {
      const { text, html, subject } = await mail(fields);
      expect(subject).toBe("A key was made for your account");
      expect(text).toContain("A key was made for your Cambridge TCG account. It no longer works.");
      expect(text).toContain(`Made on: 29 December 2026\nEnded on: ${ended}\n\nWhile it worked, whoever held it, such as an AI agent, could read`);
      expect(html).toContain(`Ended on: <strong>${ended}</strong>`);
      expect(text).toContain("On the page below, end any other key you don’t know, then choose “Sign out everywhere”.");
      expect(text).not.toContain("Ends on");
    }
  });

  it("goes to a memorial account too, and is cancelled only when the key or the account is gone", async () => {
    expect((await mail({ memorial: true })).subject).toBe("A key was made for your account");
    mocks.query.mockResolvedValueOnce({ rows: [] });
    expect(await handleMemberKeyMade(row)).toEqual({ kind: "cancelled", reason: "the key or its account is gone" });
    expect(mocks.sendEmail).toHaveBeenCalledTimes(1);
  });

  it("shows what a person typed as they typed it, and lets none of it act on the mail", async () => {
    const { html, text } = await mail({ name: `<img src=x onerror="go()">\r\nEnds on: never`, person: "<b>Sam</b>\u2028& co" });
    expect(html).not.toMatch(/<img|<b>/);
    expect(html).toContain("Name: <strong>&lt;img src=x onerror=&quot;go()&quot;&gt; Ends on: never</strong>");
    expect(html).toContain("Hi &lt;b&gt;Sam&lt;/b&gt; &amp; co,");
    expect(text).toContain(`Name: <img src=x onerror="go()"> Ends on: never\nMade on:`);
    expect(typed("a\tb\u0085c\u2029d")).toBe("a b c d");
    expect(typed("\u202egnp.x\u2069 é 日本 👩‍👧")).toBe("gnp.x é 日本 👩‍👧");
    expect((await mail({ person: null })).text).toMatch(/^Hi there,\n/);
  });

  it("never holds the key, its first characters or its hash", async () => {
    // Somebody can paste a key where its name goes.
    const key = `ctcg_member_${"aB3-_".repeat(8)}xyz`;
    const sent = await mail({ name: `my ${key}`, person: key });
    expect(JSON.stringify(sent)).not.toMatch(/ctcg_member|aB3/);
    expect(sent.text).toContain("Name: my ctcg_…");
    expect(mocks.query.mock.calls[0]![0]).not.toMatch(/key_hash|key_prefix/);
  });

  it("says when it could not be sent, so that the queue tries again", async () => {
    mocks.query.mockResolvedValue({ rows: [stored()] });
    mocks.sendEmail.mockResolvedValueOnce({ ok: false, error: "email transport not configured" });
    expect(await handleMemberKeyMade(row)).toEqual({ kind: "failed", error: "email transport not configured" });
    mocks.query.mockResolvedValue({ rows: [stored({ email: null })] });
    expect(await handleMemberKeyMade(row)).toEqual({ kind: "failed", error: "user has no email" });
  });
});
