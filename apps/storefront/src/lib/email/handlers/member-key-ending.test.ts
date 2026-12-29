import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ query: vi.fn(), sendEmail: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ query: mocks.query }));
vi.mock("../send", () => ({ sendEmail: mocks.sendEmail }));

import type { QueueRow } from "../queue";
import { handleMemberKeyEnding } from "./member-key-ending";

const KEY_ID = "10000000-0000-4000-8000-000000000001";
const row = { id: "q-1", user_id: "user-1", event: "member_key_ending", data: { keyId: KEY_ID } } as unknown as QueueRow;
const stored = (fields: Record<string, unknown> = {}) => ({
  name: "Claude Code", created_at: "2026-12-29 11:37:21.828+00", expires_at: "2027-01-12 23:59:21.828+00", past_end: false,
  revoked_at: null, ended_by: null, last_used_on: "2027-01-03", email: "sam@example.test", person: "Sam", memorial: false, ...fields,
});
async function mail(fields: Record<string, unknown> = {}) {
  mocks.query.mockResolvedValueOnce({ rows: [stored(fields)] });
  expect(await handleMemberKeyEnding(row)).toEqual({ kind: "sent", messageId: "m-1" });
  return mocks.sendEmail.mock.lastCall![0] as { to: string; subject: string; html: string; text: string; unsubscribe?: unknown };
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.sendEmail.mockResolvedValue({ ok: true, messageId: "m-1" });
});

describe("the mail before a key ends", () => {
  it("names the key and its last day, says when it was last used, and where to make a new one", async () => {
    const sent = await mail();
    expect(mocks.query.mock.calls[0]![1]).toEqual([KEY_ID]);
    expect(sent).toMatchObject({ to: "sam@example.test", subject: "Your key “Claude Code” ends on 12 January 2027" });
    expect(sent.unsubscribe).toBeUndefined();
    expect(sent.text).toBe(`Hi Sam,

A key on your Cambridge TCG account is about to end.

Name: Claude Code
Last used: 3 January 2027
Ends on: 12 January 2027

After that it stops working. If an agent or an app still uses it, make a new key and put it where this one is now.

If nothing uses it any more, there’s nothing to do.

Make a new key: https://cambridgetcg.com/key?for=Claude%20Code

You’re getting this because you have a key with us. We send one mail before each key ends. Dates are in UTC.`);
    for (const words of ["Your key ends on 12 January 2027", "Claude Code", "3 January 2027", "nothing to do", "because you have a key with us"]) expect(sent.html).toContain(words);
    expect(sent.html).toMatch(/<a href="https:\/\/cambridgetcg\.com\/key\?for=Claude%20Code"[^>]*>\s*Make a new key\s*<\/a>/);
  });

  it("claims no more than we know about a key without a day of use", async () => {
    expect((await mail({ last_used_on: null })).text).toContain("Last used: never, as far as we know");
  });

  it("is cancelled when there is nothing left to say", async () => {
    for (const [rows, reason] of [
      [[], "the key or its account is gone"],
      [[stored({ revoked_at: "2027-01-05 10:00:00+00", ended_by: "holder" })], "the key was ended"],
      [[stored({ past_end: true })], "the key reached its end date"],
      [[stored({ memorial: true })], "memorial account"],
    ] as const) {
      mocks.query.mockResolvedValueOnce({ rows });
      expect(await handleMemberKeyEnding(row)).toEqual({ kind: "cancelled", reason });
    }
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("keeps the subject one line of our words around the name, and the name out of the link's own words", async () => {
    const { subject, html, text } = await mail({ name: "a\r\nBcc: x@example.test\u202e & <b>?for=y#z" });
    expect(subject).toBe("Your key “a Bcc: x@example.test & <b>?for=y#z” ends on 12 January 2027");
    expect(html).not.toContain("<b>");
    expect(text).toContain("https://cambridgetcg.com/key?for=a%20Bcc%3A%20x%40example.test%20%26%20%3Cb%3E%3Ffor%3Dy%23z\n");
  });

  it("never holds the key, its first characters or its hash", async () => {
    const sent = await mail({ name: `ctcg_member_${"aB3-_".repeat(8)}xyz` });
    expect(JSON.stringify(sent)).not.toMatch(/ctcg_member|aB3/);
    expect(mocks.query.mock.calls[0]![0]).not.toMatch(/key_hash|key_prefix/);
  });
});
