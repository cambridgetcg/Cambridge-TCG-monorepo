import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { createCompatDb, type CompatDbInstance } from "@cambridge-tcg/db/compat";

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({ db: null as unknown as CompatDbInstance }));
vi.mock("@/lib/db", () => ({
  query: (sql: string, params?: unknown[]) => state.db.query(sql, params),
  transaction: (fn: Parameters<CompatDbInstance["transaction"]>[0]) => state.db.transaction(fn),
}));
import { createMemberKey, endAllMemberKeys, endPresentedMemberKey, listMemberKeys, resolveMemberBearer, revokeMemberKey } from "./member-keys";
import { endAllSessions } from "@/lib/auth/sessions";

// The data-API suites' database: an explicit loopback *_test one, through the
// driver the site itself uses, so times arrive as text and numbers as they do
// in production. Everything happens in one throwaway schema.
const target = process.env.DATA_API_TEST_DATABASE_URL;
const schema = `member_keys_test_${randomUUID().replaceAll("-", "")}`;
const owner = randomUUID();
const other = randomUUID();
let admin: CompatDbInstance;
const migration = (name: string) => readFile(new URL(`../../../drizzle/${name}`, import.meta.url), "utf8");
const rows = async (sql: string, params: unknown[] = []) => (await state.db.query(sql, params)).rows;
const today = () => new Date().toISOString().slice(0, 10);
const bearer = (token: string) => `Bearer ${token}`;
/** A key straight into the table, for ages and ends that createMemberKey can't make. */
async function aged(token: string, id: string, age: string, end: string) {
  await state.db.query(`UPDATE member_data_keys SET created_at = NOW() - $2::interval, expires_at = NOW() + $3::interval WHERE id = $1`, [id, age, end]);
  return bearer(token);
}

describe.skipIf(!target)("member keys on PostgreSQL", () => {
  beforeAll(async () => {
    const url = new URL(target!);
    if (!["127.0.0.1", "[::1]", "localhost"].includes(url.hostname) || !/^\/[A-Za-z0-9_]+_test$/.test(url.pathname) || url.search || url.hash) {
      throw new Error("DATA_API_TEST_DATABASE_URL must name a disposable loopback *_test database.");
    }
    admin = createCompatDb({ url: url.toString(), ssl: false, max: 1 });
    await admin.query(`CREATE SCHEMA ${schema}`);
    url.searchParams.set("search_path", schema);
    state.db = createCompatDb({ url: url.toString(), ssl: false, max: 12 });
    await state.db.query("CREATE TABLE users (id uuid PRIMARY KEY, email text)");
    await state.db.query("INSERT INTO users (id, email) VALUES ($1, 'Owner@example.test'), ($2, 'other@example.test')", [owner, other]);
    await state.db.query(`CREATE TABLE sessions (session_token text PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id), expires timestamptz NOT NULL)`);
    await state.db.query(`CREATE TABLE verification_tokens (identifier text, token text, expires timestamptz NOT NULL, PRIMARY KEY (identifier, token))`);
    for (const name of ["0039_email_queue.sql", "0138_member_data_keys.sql"]) await state.db.client.unsafe(await migration(name));
    // Keys from before 0154: one live, one its owner had ended.
    await state.db.query(`INSERT INTO member_data_keys (user_id, key_hash, key_prefix, name, revoked_at)
      VALUES ($1, repeat('a', 64), 'ctcg_member_oldlive', 'old live', NULL), ($1, repeat('b', 64), 'ctcg_member_oldover', 'old over', NOW())`, [other]);
    await state.db.client.unsafe(await migration("0154_member_key_brakes.sql"));
  });
  afterAll(async () => {
    await state.db?.close();
    if (admin) { await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`); await admin.close(); }
  });

  it("0154 keeps old keys as they were, and says who had ended one", async () => {
    expect((await listMemberKeys(other)).map((key) => [key.name, key.endedBy, key.lastUsedOn, key.revokedAt === null])).toEqual([
      ["old live", null, null, true], ["old over", "owner", null, false],
    ]);
    // It can be applied again, and code from before it still works on the result.
    await state.db.client.unsafe(await migration("0154_member_key_brakes.sql"));
    const [{ id }] = await rows(`INSERT INTO member_data_keys (user_id, key_hash, key_prefix, name) VALUES ($1, repeat('c', 64), 'ctcg_member_oldcode', 'older code') RETURNING id`, [other]);
    await state.db.query("UPDATE member_data_keys SET revoked_at = COALESCE(revoked_at, NOW()) WHERE id = $1", [id]);
    expect((await listMemberKeys(other)).find((key) => key.id === id)).toMatchObject({ endedBy: null, revokedAt: expect.any(String) });
    await state.db.query("DELETE FROM member_data_keys WHERE user_id = $1", [other]);
  });

  it("keeps the hash only, shows a key to its owner, and gives it the life its maker picked", async () => {
    for (const [days, name] of [[7, "week"], [365, "year"]] as const) {
      const { key, token } = await createMemberKey(owner, name, days);
      expect(JSON.stringify(await rows("SELECT * FROM member_data_keys WHERE id = $1", [key.id]))).not.toContain(token);
      // To the last second of its last day, counted by the UTC calendar.
      const made = Date.parse(`${key.createdAt.slice(0, 10)}T00:00:00.000Z`);
      expect(Date.parse(key.expiresAt)).toBe(made + (days + 1) * 86_400_000 - 1_000);
      expect(key).toMatchObject({ name, lastUsedOn: null, endedBy: null, revokedAt: null });
    }
    expect((await listMemberKeys(owner)).map((key) => key.name)).toEqual(["year", "week"]);
    expect(await listMemberKeys(other)).toEqual([]);
    expect(await endAllMemberKeys(owner)).toBe(2);
    expect((await listMemberKeys(owner)).map((key) => key.endedBy)).toEqual(["owner", "owner"]);
    expect(await endAllMemberKeys(owner)).toBe(0);
  });

  it("queues the mail with the key, and neither without the other", async () => {
    const { key } = await createMemberKey(owner, "mailed");
    expect(await rows("SELECT event, data, status, idempotency_key FROM email_queue WHERE data->>'keyId' = $1", [key.id])).toEqual([
      { event: "member_key_made", data: { keyId: key.id }, status: "pending", idempotency_key: `member_key_made:${key.id}` },
    ]);
    await state.db.query("ALTER TABLE email_queue RENAME TO email_queue_away");
    await expect(createMemberKey(owner, "unmailed")).rejects.toThrow();
    await state.db.query("ALTER TABLE email_queue_away RENAME TO email_queue");
    expect(await rows("SELECT id FROM member_data_keys WHERE name = 'unmailed'")).toEqual([]);
    await endAllMemberKeys(owner);
  });

  it("makes, uses and ends a key over a single connection, which is all production gives a request", async () => {
    const wide = state.db;
    const url = new URL(target!);
    url.searchParams.set("search_path", schema);
    state.db = createCompatDb({ url: url.toString(), ssl: false, max: 1 });
    try {
      const { token } = await createMemberKey(owner, "one connection");
      expect(await resolveMemberBearer(bearer(token))).toMatchObject({ ok: true });
      expect(await endPresentedMemberKey(bearer(token), true)).toMatchObject({ ok: true, state: "ended" });
    } finally {
      await state.db.close();
      state.db = wide;
    }
  });

  it("stamps the day of use once, and only for a request it let through", async () => {
    const { key, token } = await createMemberKey(owner, "used");
    expect(await resolveMemberBearer(bearer(token))).toMatchObject({ ok: true, actor: { userId: owner }, key: { id: key.id, name: "used", endsAt: key.expiresAt } });
    const row = async () => (await rows("SELECT last_used_on::text AS day, xmin::text AS version FROM member_data_keys WHERE id = $1", [key.id]))[0];
    const first = await row();
    expect(first.day).toBe(today());
    await resolveMemberBearer(bearer(token));
    expect(await row()).toEqual(first);
    // Past its minute it is refused, and a refusal isn't a use.
    await state.db.query("UPDATE member_data_keys SET last_used_on = NULL WHERE id = $1", [key.id]);
    await state.db.query("UPDATE member_data_rate_buckets SET request_count = 31, bucket_minute = date_trunc('minute', NOW()) WHERE key_id = $1", [key.id]);
    const refused = await resolveMemberBearer(bearer(token));
    if (!refused.ok) expect((await row()).day).toBeNull();
    await endAllMemberKeys(owner);
  });

  it("tells ended from expired from unknown, and only to someone with that key", async () => {
    const mine = await createMemberKey(owner, "mine");
    expect(await revokeMemberKey(other, mine.key.id)).toBeNull();
    expect(await resolveMemberBearer(bearer(mine.token))).toMatchObject({ ok: true });
    const ended = await revokeMemberKey(owner, mine.key.id);
    expect(ended).toMatchObject({ id: mine.key.id, endedBy: "owner", lastUsedOn: today() });
    expect(await resolveMemberBearer(bearer(mine.token))).toEqual({ ok: false, status: 401, why: { reason: "ended", on: ended!.revokedAt, by: "owner" } });
    // Ending it again keeps the first end and who made it.
    expect((await revokeMemberKey(owner, mine.key.id))!.revokedAt).toBe(ended!.revokedAt);

    const old = await createMemberKey(owner, "old");
    const header = await aged(old.token, old.key.id, "91 days", "-1 day");
    expect(await resolveMemberBearer(header)).toMatchObject({ ok: false, status: 401, why: { reason: "expired" } });
    expect(await resolveMemberBearer(bearer(`ctcg_member_${"z".repeat(43)}`))).toEqual({ ok: false, status: 401, why: { reason: "unknown" } });
  });

  it("lets whoever holds a key end that key and no other", async () => {
    const [mine, sibling] = [await createMemberKey(owner, "mine"), await createMemberKey(owner, "sibling")];
    const look = await endPresentedMemberKey(bearer(mine.token), false);
    expect(look).toEqual({ ok: true, state: "live", key: { name: "mine", startsWith: mine.token.slice(0, 19), endsAt: mine.key.expiresAt }, otherLiveKeys: 1 });
    expect(await resolveMemberBearer(bearer(mine.token))).toMatchObject({ ok: true });

    // Several at once: one of them ends it, and nobody ends anything else.
    const answers = await Promise.all(Array.from({ length: 6 }, () => endPresentedMemberKey(bearer(mine.token), true)));
    expect(answers.map((answer) => answer.ok && answer.state).sort()).toEqual(["ended", ...Array.from({ length: 5 }, () => "not_active")]);
    expect(await resolveMemberBearer(bearer(mine.token))).toMatchObject({ ok: false, why: { reason: "ended", by: "holder" } });
    expect(await resolveMemberBearer(bearer(sibling.token))).toMatchObject({ ok: true });
    expect((await listMemberKeys(owner)).filter((key) => key.revokedAt === null && key.name === "sibling")).toHaveLength(1);

    const old = await createMemberKey(owner, "old");
    expect(await endPresentedMemberKey(await aged(old.token, old.key.id, "91 days", "-1 day"), true)).toMatchObject({ ok: true, state: "expired" });
    // Pressing End on a page that was left open keeps the end it already had.
    expect(await revokeMemberKey(owner, old.key.id)).toMatchObject({ revokedAt: null, endedBy: null });
    expect((await rows("SELECT revoked_at FROM member_data_keys WHERE id = $1", [old.key.id]))[0].revoked_at).toBeNull();
    expect(await endPresentedMemberKey(bearer(`ctcg_member_${"z".repeat(43)}`), true)).toEqual({ ok: true, state: "not_active" });
    await endAllMemberKeys(owner);
  });

  it("ends a key that is over its limit, without counting the call", async () => {
    const { key, token } = await createMemberKey(owner, "busy");
    await state.db.query("INSERT INTO member_data_rate_buckets (key_id, bucket_minute, request_count) VALUES ($1, date_trunc('minute', NOW()), 31), ($1, date_trunc('minute', NOW()) + interval '1 minute', 31)", [key.id]);
    expect(await resolveMemberBearer(bearer(token))).toMatchObject({ ok: false, status: 429 });
    expect(await endPresentedMemberKey(bearer(token), true)).toMatchObject({ ok: true, state: "ended" });
    expect((await rows("SELECT max(request_count)::int AS n FROM member_data_rate_buckets WHERE key_id = $1", [key.id]))[0].n).toBe(31);
  });

  it("signs one person out of every browser, and leaves their keys and everyone else alone", async () => {
    const { token } = await createMemberKey(owner, "kept");
    await state.db.query("INSERT INTO sessions VALUES ('a', $1, NOW() + interval '1 day'), ('b', $1, NOW() + interval '1 day'), ('c', $2, NOW() + interval '1 day')", [owner, other]);
    // A sign-in link that is still waiting in somebody's inbox counts as a way in.
    await state.db.query("INSERT INTO verification_tokens (identifier, token, expires) VALUES ('owner@example.test', 'mine', NOW() + interval '1 hour'), ('other@example.test', 'theirs', NOW() + interval '1 hour')");
    expect(await endAllSessions(owner)).toBe(2);
    expect(await rows("SELECT session_token FROM sessions")).toEqual([{ session_token: "c" }]);
    expect(await rows("SELECT token FROM verification_tokens")).toEqual([{ token: "theirs" }]);
    expect(await resolveMemberBearer(bearer(token))).toMatchObject({ ok: true });
    await endAllMemberKeys(owner);
  });

  it("goes with its owner", async () => {
    const leaving = randomUUID();
    await state.db.query("INSERT INTO users VALUES ($1)", [leaving]);
    const { key, token } = await createMemberKey(leaving, "leaving");
    await resolveMemberBearer(bearer(token));
    await state.db.query("DELETE FROM users WHERE id = $1", [leaving]);
    expect(await resolveMemberBearer(bearer(token))).toEqual({ ok: false, status: 401, why: { reason: "unknown" } });
    expect(await rows("SELECT * FROM member_data_rate_buckets WHERE key_id = $1", [key.id])).toEqual([]);
  });

  it("the database itself refuses another scope, a life past 366 days, and an end without a time or by nobody we know", async () => {
    const { key } = await createMemberKey(owner, "constraints");
    const refused = (sql: string) => expect(state.db.query(`UPDATE member_data_keys SET ${sql} WHERE id = $1`, [key.id]), sql).rejects.toMatchObject({ code: "23514" });
    await refused("scope = 'write'");
    await refused("expires_at = created_at + interval '8785 hours'");
    await refused("expires_at = created_at");
    await refused("ended_by = 'owner'");
    await refused("ended_by = 'someone', revoked_at = NOW()");
    await endAllMemberKeys(owner);
  });

  it("ends a key that is being made while every key is ended, and none made later", async () => {
    let made!: () => void;
    const making = state.db.transaction(async (tx) => {
      await tx("SELECT id FROM users WHERE id = $1 FOR NO KEY UPDATE", [owner]);
      await tx(`INSERT INTO member_data_keys (user_id, key_hash, key_prefix, name) VALUES ($1, repeat('d', 64), 'ctcg_member_meanwhile', 'meanwhile')`, [owner]);
      await new Promise<void>((resolve) => { made = resolve; setTimeout(resolve, 2_000); });
    });
    while (!made) await new Promise((resolve) => setTimeout(resolve, 5));
    const ending = endAllMemberKeys(owner);
    setTimeout(made, 50);
    await making;
    expect(await ending).toBe(1);
    expect((await listMemberKeys(owner)).find((key) => key.name === "meanwhile")).toMatchObject({ endedBy: "owner" });
  });

  it("lets nobody make more than fifty keys in a day", async () => {
    const busy = randomUUID();
    await state.db.query("INSERT INTO users VALUES ($1)", [busy]);
    await state.db.query(`INSERT INTO member_data_keys (user_id, key_hash, key_prefix, name, created_at, expires_at, revoked_at)
      SELECT $1, lpad(to_hex(n), 64, 'e'), 'ctcg_member_busy', 'busy', NOW() - interval '1 hour', NOW() + interval '1 day', NOW() FROM generate_series(1, 49) n`, [busy]);
    const { key } = await createMemberKey(busy, "fiftieth");
    await expect(createMemberKey(busy, "one too many")).rejects.toMatchObject({ status: 429 });
    await state.db.query("UPDATE member_data_keys SET created_at = NOW() - interval '25 hours' WHERE id = $1", [key.id]);
    await expect(createMemberKey(busy, "a day later")).resolves.toMatchObject({ key: { name: "a day later" } });
  });

  it("serializes concurrent mints at two live keys on the free tier", async () => {
    const results = await Promise.allSettled(Array.from({ length: 8 }, (_, i) => createMemberKey(other, `parallel ${i}`)));
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(2);
    expect((await rows("SELECT count(*)::int AS n FROM member_data_keys WHERE user_id = $1", [other]))[0].n).toBe(2);
  });

  it("permits exactly 30 of 40 simultaneous requests, stamps the day once, and clears old counts in bounded steps", { timeout: 15_000 }, async () => {
    const { key, token } = await createMemberKey(owner, "concurrency");
    // Avoid straddling a wall-clock minute while testing one minute's atomic bucket.
    const [{ seconds }] = await rows("SELECT EXTRACT(EPOCH FROM date_trunc('minute', NOW()) + interval '1 minute' - NOW())::float AS seconds");
    if (seconds < 3) await new Promise((resolve) => setTimeout(resolve, seconds * 1000 + 100));
    const results = await Promise.all(Array.from({ length: 40 }, () => resolveMemberBearer(bearer(token))));
    expect(results.filter((result) => result.ok)).toHaveLength(30);
    expect(results.filter((result) => !result.ok && result.status === 429)).toHaveLength(10);
    expect((await rows("SELECT last_used_on::text AS day FROM member_data_keys WHERE id = $1", [key.id]))[0].day).toBe(today());
    const old = async () => (await rows("SELECT count(*)::int AS n FROM member_data_rate_buckets WHERE bucket_minute < NOW() - interval '1 day'"))[0].n;
    await state.db.query("INSERT INTO member_data_rate_buckets (key_id, bucket_minute, request_count) SELECT $1, NOW() - interval '2 days' - (n * interval '1 minute'), 1 FROM generate_series(1, 150) n", [key.id]);
    const before = await old();
    await resolveMemberBearer(bearer(token));
    expect(before - await old()).toBe(100);
  });
});
