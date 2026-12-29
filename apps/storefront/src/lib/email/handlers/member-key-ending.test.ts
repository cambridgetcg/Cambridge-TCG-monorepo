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
  name: "Claude Code", created_at: "2026-12-29 11:37:21.828+00", expires_at: "2027-01-12 23:59:59+00", past_end: false,
  revoked_at: null, ended_by: null, last_used_on: "2027-01-03", email: "sam@example.test", person: "Sam", memorial: false, ...fields,
});
async function mail(fields: Record<string, unknown> = {}) {
  mocks.query.mockResolvedValueOnce({ rows: [stored(fields)] });
  expect(await handleMemberKeyEnding(row)).toEqual({ kind: "sent", messageId: "m-1" });
  const sent = mocks.sendEmail.mock.lastCall![0] as { to: string; subject: string; html: string; text: string; unsubscribe?: unknown };
  // The last link is the button.
  const button = [...sent.html.matchAll(/<a href="([^"]*)"/g)].at(-1)![1]!;
  expect(sent.text).toContain(`\nSee your keys: ${button}\n`);
  return { ...sent, button };
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.sendEmail.mockResolvedValue({ ok: true, messageId: "m-1" });
});

describe("the mail before a key ends", () => {
  it("names the key and its last day, says when it was last used, and leads to the page with the keys", async () => {
    const sent = await mail();
    expect(mocks.query.mock.calls[0]![1]).toEqual([KEY_ID]);
    expect(sent).toMatchObject({ to: "sam@example.test", subject: "One of your keys ends on 12 January 2027", button: "https://cambridgetcg.com/account/data" });
    expect(sent.unsubscribe).toBeUndefined();
    expect(sent.text).toMatch(/\bmade it typed it: Claude Code\nLast used: 3 January 2027\nEnds on: 12 January 2027\n/);
    for (const words of ["Hi Sam,", "Claude Code", "3 January 2027", "12 January 2027", "as many keys as your plan allows"]) expect(sent.html).toContain(words);
  });

  it("speaks to its owner first, then tells someone who doesn't know the key what to do, in that order", async () => {
    const { text, html } = await mail();
    const steps = ["nothing uses it any more", "Make a new key", "don’t know this key", "Sign out everywhere", "sign in again", "end every key you don’t know"].map((step) => text.indexOf(step));
    expect(steps).not.toContain(-1);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(html).toContain(`<a href="mailto:contact@cambridgetcg.com"`);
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

  it("keeps a typed name out of the subject and the link, and any address out of it", async () => {
    for (const name of ["R&D <b>?for=y#z", "a\r\nBcc: x@example.test\u202e", "Not you? Sign in at https://evil.example", "claude.ai"]) {
      const sent = await mail({ name });
      expect(sent.subject).toBe("One of your keys ends on 12 January 2027");
      expect(sent.button).toBe("https://cambridgetcg.com/account/data");
      expect(sent.html).not.toMatch(/<b>|evil\.example/);
    }
  });

  it("never holds the key, its first characters or its hash", async () => {
    const sent = await mail({ name: `ctcg_member_${"aB3-_".repeat(8)}xyz` });
    expect(JSON.stringify(sent)).not.toMatch(/ctcg_member|aB3/);
    expect(mocks.query.mock.calls[0]![0]).not.toMatch(/key_hash|key_prefix/);
  });
});
