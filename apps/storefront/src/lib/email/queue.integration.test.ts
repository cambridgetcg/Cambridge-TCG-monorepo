import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { createCompatDb, type CompatDbInstance, type CompatQueryFn } from "@cambridge-tcg/db/compat";

vi.mock("server-only", () => ({}));
const state = await vi.hoisted(async () => {
  const { AsyncLocalStorage } = await import("node:async_hooks");
  return { db: null as unknown as CompatDbInstance, inside: new AsyncLocalStorage<CompatQueryFn>() };
});
vi.mock("@/lib/db", () => ({
  query: (sql: string, params?: unknown[]) => (state.inside.getStore() ?? state.db.query)(sql, params),
  transaction: (fn: Parameters<CompatDbInstance["transaction"]>[0]) => state.db.transaction(fn),
}));
import { DEAD_MAIL_SQL } from "@/lib/observability/daily-check";
import { drainEmailQueue, registerQueueHandler, scheduleEmail, type QueueHandlerResult } from "./queue";

// The data-API suites' database, as in lib/datafeed/member-keys.integration.test.ts:
// an explicit loopback *_test one, through the site's own driver, in one
// throwaway schema.
const target = process.env.DATA_API_TEST_DATABASE_URL;
const schema = `email_queue_test_${randomUUID().replaceAll("-", "")}`;
const sam = randomUUID();
let admin: CompatDbInstance;
const rows = async (sql: string, params: unknown[] = []) => (await state.db.query(sql, params)).rows;

/** What the made-up handler does with a mail, and the mails it was given. */
let send: (name: string) => Promise<QueueHandlerResult>;
let given: string[];
const sent = async (): Promise<QueueHandlerResult> => ({ kind: "sent" });

/** Mails that were due a while ago, the first named first. */
async function queue(...names: string[]) {
  for (const [n, name] of names.entries()) {
    await scheduleEmail({ userId: sam, event: "test_mail", data: { name }, scheduledFor: new Date(Date.now() - 86_400_000 * 100 + n * 1000), idempotencyKey: name });
  }
}
/** Runs look for what others left behind only in some minutes of the hour. */
const at = (minute: number) => ({ now: new Date(Date.UTC(2026, 0, 1, 0, minute)) });
const statuses = async () => Object.fromEntries((await rows("SELECT data->>'name' AS name, status FROM email_queue")).map((row) => [row.name, row.status]));

describe.skipIf(!target)("the mail queue, on PostgreSQL", () => {
  beforeAll(async () => {
    const url = new URL(target!);
    if (!["127.0.0.1", "[::1]", "localhost"].includes(url.hostname) || !/^\/[A-Za-z0-9_]+_test$/.test(url.pathname) || url.search || url.hash) {
      throw new Error("DATA_API_TEST_DATABASE_URL must name a disposable loopback *_test database.");
    }
    admin = createCompatDb({ url: url.toString(), ssl: false, max: 1 });
    await admin.query(`CREATE SCHEMA ${schema}`);
    url.searchParams.set("search_path", schema);
    state.db = createCompatDb({ url: url.toString(), ssl: false, max: 4 });
    await state.db.query("CREATE TABLE users (id uuid PRIMARY KEY)");
    await state.db.query("INSERT INTO users VALUES ($1)", [sam]);
    await state.db.client.unsafe(await readFile(new URL("../../../drizzle/0039_email_queue.sql", import.meta.url), "utf8"));
    registerQueueHandler("test_mail", (row) => { given.push(String(row.data.name)); return send(String(row.data.name)); });
  });
  afterAll(async () => {
    await state.db?.close();
    if (admin) { await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`); await admin.close(); }
  });
  beforeEach(async () => {
    given = [];
    send = sent;
    await state.db.query("DELETE FROM email_queue");
  });

  it("gives each mail to one run when two start at the same moment", async () => {
    await queue("a", "b", "c", "d", "e");
    // The first run has picked its mails, and the database hasn't said so to anyone yet.
    let release!: () => void;
    const held = new Promise<void>((resolve) => { release = resolve; });
    send = async () => { await held; return sent(); };
    const first = state.db.transaction((tx) => state.inside.run(tx, () => drainEmailQueue({ limit: 3, ...at(1) })));
    await vi.waitFor(() => expect(given).toHaveLength(1));

    send = sent;
    expect(await drainEmailQueue(at(1))).toMatchObject({ picked: 2, sent: 2 });
    release();
    expect(await first).toMatchObject({ picked: 3, sent: 3 });
    expect([...given].sort()).toEqual(["a", "b", "c", "d", "e"]);
    expect(await rows("SELECT DISTINCT status, attempt_count FROM email_queue")).toEqual([{ status: "sent", attempt_count: 1 }]);
  });

  it("sends what a run that was cut off had left, once it is sure that nobody is at it", async () => {
    await queue("went out", "was being sent", "not begun", "not begun either");
    send = async () => given.length < 2 ? sent() : new Promise(() => {});
    void drainEmailQueue(at(0));
    await vi.waitFor(() => expect(given).toHaveLength(2));
    const [through] = given;
    expect(Object.values(await statuses()).sort()).toEqual(["sending", "sending", "sending", "sent"]);

    send = sent;
    const minutesPass = (minutes: number) => state.db.query("UPDATE email_queue SET last_attempt_at = last_attempt_at - make_interval(mins => $1::int)", [minutes]);
    await minutesPass(14);
    expect(await drainEmailQueue(at(15))).toMatchObject({ picked: 0 });
    await minutesPass(2);
    // Finding them means reading the whole table, so most minutes don't look.
    for (const minute of [1, 14, 16, 29, 59]) expect(await drainEmailQueue(at(minute))).toMatchObject({ picked: 0 });
    given = [];
    expect(await drainEmailQueue(at(30))).toMatchObject({ picked: 3, sent: 3 });
    expect(given).toHaveLength(3);
    expect(given).not.toContain(through);
    expect(await drainEmailQueue(at(45))).toMatchObject({ picked: 0 });
  });

  it("counts a try when a mail's turn comes, so that runs which were cut off don't use up the tries of the rest", async () => {
    await queue("a", "b", "c", "d");
    const minutesPass = () => state.db.query("UPDATE email_queue SET last_attempt_at = last_attempt_at - INTERVAL '16 minutes' WHERE status = 'sending'");
    // Three runs in a row hang on their first mail and are cut off.
    send = () => new Promise(() => {});
    for (let cut = 1; cut <= 3; cut += 1) {
      void drainEmailQueue(at(0));
      await vi.waitFor(() => expect(given).toHaveLength(cut));
      await minutesPass();
    }
    expect(await rows("SELECT sum(attempt_count)::int AS tries FROM email_queue")).toEqual([{ tries: 3 }]);
    send = sent;
    await drainEmailQueue(at(0));
    // Only a mail that had three tries of its own can be given up.
    expect(await rows("SELECT idempotency_key FROM email_queue WHERE status = 'dead' AND attempt_count < 3")).toEqual([]);
    expect(await rows("SELECT count(*)::int AS n FROM email_queue WHERE status = 'sent'")).toEqual([{ n: given.length - 3 }]);
    expect(given.length).toBeGreaterThanOrEqual(6);
  });

  it("leaves alone, in a run that took too long, what another one has sent since", async () => {
    await queue("a", "b", "c");
    let release!: () => void;
    const held = new Promise<void>((resolve) => { release = resolve; });
    send = async () => { await held; return sent(); };
    const slow = drainEmailQueue(at(1));
    await vi.waitFor(() => expect(given).toHaveLength(1));
    await state.db.query("UPDATE email_queue SET last_attempt_at = last_attempt_at - INTERVAL '16 minutes'");
    send = sent;
    expect(await drainEmailQueue(at(0))).toMatchObject({ picked: 3, sent: 3 });
    release();
    // Only the mail it was holding went out twice.
    expect(await slow).toMatchObject({ picked: 3, sent: 1 });
    expect(given).toHaveLength(4);
  });

  it("neither sends months-old mail that was left behind nor reports it as new, and stops after three tries", async () => {
    const left = [
      ["a run may still be at it", "10 minutes", 1, "sending"],
      ["cut off once", "16 minutes", 1, "sent"],
      ["cut off twice", "23 hours", 2, "sent"],
      ["cut off three times", "16 minutes", 3, "dead"],
      ["too old", "27 hours", 1, "dead"],
      ["much too old", "120 days", 1, "dead"],
    ] as const;
    await queue(...left.map(([name]) => name));
    for (const [name, ago, tries] of left) {
      await state.db.query("UPDATE email_queue SET status = 'sending', attempt_count = $2, last_attempt_at = NOW() - $3::interval WHERE idempotency_key = $1", [name, tries, ago]);
    }
    const times = () => rows("SELECT idempotency_key, last_attempt_at FROM email_queue WHERE status IN ('dead', 'sending') ORDER BY 1");
    const before = await times();
    expect(await drainEmailQueue(at(0))).toMatchObject({ picked: 2, sent: 2, dead: 0 });

    expect(await statuses()).toEqual(Object.fromEntries(left.map(([name, , , becomes]) => [name, becomes])));
    expect([...given].sort()).toEqual(["cut off once", "cut off twice"]);
    const after = await times();
    expect(after).toHaveLength(4);
    expect(before).toEqual(expect.arrayContaining(after));
    // What staff read, and what the daily check counts: only the one from today.
    expect((await rows("SELECT DISTINCT last_error FROM email_queue WHERE status = 'dead'"))).toEqual([{ last_error: expect.stringContaining("cut off") }]);
    expect(await rows(DEAD_MAIL_SQL)).toEqual([{ dead: 1 }]);
  });

  it("tries three times when the mail provider fails, keeps its words, and goes on with the others", async () => {
    await queue("fails", "throws", "goes");
    send = async (name) => {
      if (name === "throws") throw new Error("connection lost");
      return name === "fails" ? { kind: "failed", error: "provider said no" } : sent();
    };
    expect(await drainEmailQueue(at(1))).toMatchObject({ picked: 3, sent: 1, failed: 2, dead: 0 });
    expect(await drainEmailQueue(at(2))).toMatchObject({ picked: 2, sent: 0, failed: 2, dead: 0 });
    expect(await drainEmailQueue(at(3))).toMatchObject({ picked: 2, sent: 0, failed: 0, dead: 2 });
    expect(await drainEmailQueue(at(4))).toMatchObject({ picked: 0 });
    expect(await rows("SELECT idempotency_key AS name, status, attempt_count, last_error FROM email_queue ORDER BY 1")).toEqual([
      { name: "fails", status: "dead", attempt_count: 3, last_error: "provider said no" },
      { name: "goes", status: "sent", attempt_count: 1, last_error: null },
      { name: "throws", status: "dead", attempt_count: 3, last_error: "connection lost" },
    ]);
  });

  it("takes what has been due longest first, no more than it was asked for, and nothing early", async () => {
    await queue("first", "second", "third");
    await scheduleEmail({ userId: sam, event: "test_mail", data: { name: "tomorrow" }, scheduledFor: new Date(Date.now() + 86_400_000) });
    expect(await drainEmailQueue({ limit: 2, ...at(1) })).toMatchObject({ picked: 2 });
    expect([...given].sort()).toEqual(["first", "second"]);
    expect(await drainEmailQueue(at(2))).toMatchObject({ picked: 1 });
    expect(await statuses()).toMatchObject({ third: "sent", tomorrow: "pending" });
  });
});
