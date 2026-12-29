import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ query: vi.fn(), sendEmail: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ query: mocks.query }));
vi.mock("../send", () => ({ sendEmail: mocks.sendEmail }));

import type { QueueRow } from "../queue";
import { handleMemberKeyMade, typed } from "./member-key-made";

const KEY_ID = "10000000-0000-4000-8000-000000000001";
const PAGE = "https://cambridgetcg.com/account/data";
const row = { id: "q-1", user_id: "user-1", event: "member_key_made", data: { keyId: KEY_ID } } as unknown as QueueRow;
// Times as the database's own driver gives them: text, near midnight in UTC.
const stored = (fields: Record<string, unknown> = {}) => ({
  name: "Claude Code", created_at: "2026-12-29 23:59:21.828+00", expires_at: "2027-03-29 23:59:59+00", past_end: false,
  revoked_at: null, ended_by: null, last_used_on: null, email: "sam@example.test", person: "Sam", memorial: false, ...fields,
});
async function mail(fields: Record<string, unknown> = {}) {
  mocks.query.mockResolvedValueOnce({ rows: [stored(fields)] });
  expect(await handleMemberKeyMade(row)).toEqual({ kind: "sent", messageId: "m-1" });
  return mocks.sendEmail.mock.lastCall![0] as { to: string; subject: string; html: string; text: string; unsubscribe?: unknown };
}
const linksIn = (html: string) => [...html.matchAll(/<a href="([^"]*)"/g)].map(([, to]) => to);

beforeEach(() => {
  vi.resetAllMocks();
  mocks.sendEmail.mockResolvedValue({ ok: true, messageId: "m-1" });
});

describe("the mail that says a key was made", () => {
  it("reads the key again and tells its owner about it, the same in HTML and in plain text", async () => {
    const sent = await mail();
    expect(mocks.query.mock.calls[0]![1]).toEqual([KEY_ID]);
    expect(sent).toMatchObject({ to: "sam@example.test", subject: "A key was made for your account" });
    expect(sent.unsubscribe).toBeUndefined();
    expect(sent.text).toMatch(/^Hi Sam,\n/);
    expect(sent.text).toMatch(/\bmade it typed it: Claude Code\nMade on: 29 December 2026\nEnds on: 29 March 2027\n/);

    const shown = sent.html.replace(/<br>/g, "\n").replace(/<[^>]+>/g, "");
    const paragraphs = sent.text.split("\n\n");
    expect(paragraphs.filter((paragraph) => !shown.includes(paragraph))).toEqual([`See or end your keys: ${PAGE}`]);
    expect(linksIn(sent.html)).toEqual(["mailto:contact@cambridgetcg.com", PAGE]);
  });

  it("has the person sign everyone out before they end a key, since whoever is signed in can make another", async () => {
    for (const fields of [{}, { revoked_at: "2026-12-30 08:00:00+00", ended_by: "holder" }]) {
      const { text } = await mail(fields);
      const steps = ["See or end your keys", "Sign out everywhere", "Sign in again", "end every key you don’t know"].map((step) => text.indexOf(step));
      expect(steps).not.toContain(-1);
      expect(steps).toEqual([...steps].sort((a, b) => a - b));
    }
  });

  it("is still sent when the key is over by then, and says so", async () => {
    for (const [fields, ended] of [
      [{ revoked_at: "2026-12-30 08:00:00+00", ended_by: "owner" }, "30 December 2026, from your account"],
      [{ revoked_at: "2026-12-30 08:00:00+00", ended_by: "holder" }, "30 December 2026, by whoever held it"],
      [{ revoked_at: "2026-12-30 08:00:00+00", ended_by: "staff" }, "30 December 2026, by our staff"],
      [{ revoked_at: "2026-12-30 08:00:00+00", ended_by: null }, "30 December 2026"],
      [{ expires_at: "2027-01-05 23:59:59+00", past_end: true }, "5 January 2027, its end date"],
    ] as const) {
      const { text, html, subject } = await mail(fields);
      expect(subject).toBe("A key was made for your account");
      expect(text).toContain("no longer works");
      expect(text).toContain(`Made on: 29 December 2026\nEnded on: ${ended}\n`);
      expect(html).toContain(`Ended on: <strong>${ended}</strong>`);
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
    expect(html).toContain("typed it: <strong>&lt;img src=x onerror=&quot;go()&quot;&gt; Ends on: never</strong>");
    expect(html).toContain("Hi &lt;b&gt;Sam&lt;/b&gt; &amp; co,");
    expect(text).toContain(`typed it: <img src=x onerror="go()"> Ends on: never\nMade on:`);
    expect(typed("a\tb\u0085c\u2029d")).toBe("a b c d");
    expect(typed("\u202egnp.x\u2069 é 日本 👩‍👧")).toBe("gnp.x é 日本 👩‍👧");
    expect((await mail({ person: null })).text).toMatch(/^Hi there,\n/);
  });

  it("leaves nothing in a name that a mail app would make a link of, and leaves other names as they are", async () => {
    // Roughly what mail apps look for.
    const link = /:\/\/\S|[^\s.]\.\p{L}{2}/u;
    for (const name of [
      "Not you? Sign in at https://cambridgetcg.evil.example to stop it", "go to evil.example/login now", "WWW.EVIL.EXAMPLE",
      "write to help@evil.example", "(http://10.0.0.1/x)", "https:/a:///evil", "https://a.example https://b.example", "пример.рф",
    ]) {
      expect(name).toMatch(link);
      expect(typed(name)).not.toMatch(link);
      const { html, text } = await mail({ name, person: name });
      expect(linksIn(html)).toEqual(["mailto:contact@cambridgetcg.com", PAGE]);
      expect(html + text).not.toMatch(/evil\.example|10\.0\.0\.1|b\.example|пример\.рф/i);
      expect(text).toMatch(/^Hi there,\n/);
    }
    for (const name of ["Claude Code", "Price sheet v1.2", "J. Smith’s laptop, 10.30", "価格を見る", "either/or: both"]) expect(typed(name)).toBe(name);
  });

  it("never holds the key, its first characters or its hash", async () => {
    // Somebody can paste a key where its name goes.
    const key = `ctcg_member_${"aB3-_".repeat(8)}xyz`;
    const sent = await mail({ name: `my ${key}`, person: key });
    expect(JSON.stringify(sent)).not.toMatch(/ctcg_member|aB3/);
    expect(sent.text).toContain("typed it: my ctcg_…");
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
