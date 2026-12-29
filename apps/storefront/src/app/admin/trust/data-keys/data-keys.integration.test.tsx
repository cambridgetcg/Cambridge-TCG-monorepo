import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { readFile } from "node:fs/promises";
import { randomBytes, randomUUID } from "node:crypto";
import { renderToStaticMarkup } from "react-dom/server";
import { createCompatDb, type CompatDbInstance } from "@cambridge-tcg/db/compat";

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({ db: null as unknown as CompatDbInstance, staff: { id: "", email: "staff@example.test", role: "admin" } }));
vi.mock("@/lib/db", () => ({
  query: (sql: string, params?: unknown[]) => state.db.query(sql, params),
  transaction: (fn: Parameters<CompatDbInstance["transaction"]>[0]) => state.db.transaction(fn),
}));
vi.mock("@/lib/admin/db", () => ({ sfQuery: (sql: string, params?: unknown[]) => state.db.query(sql, params) }));
vi.mock("@/lib/auth", () => ({ auth: async () => ({ user: state.staff }) }));
vi.mock("next/navigation", () => ({ redirect: vi.fn(), usePathname: () => "/admin/trust/data-keys" }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createMemberKey, listMemberKeys, resolveMemberBearer, revokeMemberKey } from "@/lib/datafeed/member-keys";
import { adminEndDataKey } from "./_actions";
import Page from "./page";

// The data-API suites' database, as in lib/datafeed/member-keys.integration.test.ts.
const target = process.env.DATA_API_TEST_DATABASE_URL;
const schema = `data_keys_page_test_${randomUUID().replaceAll("-", "")}`;
const [sam, ada, agentKey] = [randomUUID(), randomUUID(), randomUUID()];
let admin: CompatDbInstance;
const migration = (name: string) => readFile(new URL(`../../../../../drizzle/${name}`, import.meta.url), "utf8");
const rows = async (sql: string, params: unknown[] = []) => (await state.db.query(sql, params)).rows;
/** Every row of every table here but the staff log, so that a test can see all that changed. */
const everything = async (except = "") => Object.fromEntries(await Promise.all(
  ["users", "member_data_keys", "agent_keys", "email_queue"].map(async (table) => [table, await rows(`SELECT * FROM ${table} WHERE id::text <> $1 ORDER BY id::text`, [except])]),
));
/** A key straight into the table, for first characters and ages createMemberKey can't choose. */
async function stored(owner: string, name: string, startsWith: string, minutesAgo: number) {
  await state.db.query(
    `INSERT INTO member_data_keys (user_id, key_hash, key_prefix, name, created_at, expires_at)
     VALUES ($1, $2, $3, $4, NOW() - make_interval(mins => $5::int), NOW() + INTERVAL '1 day')`,
    [owner, randomBytes(32).toString("hex"), startsWith, name, minutesAgo],
  );
}

describe.skipIf(!target)("staff and data keys, on PostgreSQL", () => {
  beforeAll(async () => {
    const url = new URL(target!);
    if (!["127.0.0.1", "[::1]", "localhost"].includes(url.hostname) || !/^\/[A-Za-z0-9_]+_test$/.test(url.pathname) || url.search || url.hash) {
      throw new Error("DATA_API_TEST_DATABASE_URL must name a disposable loopback *_test database.");
    }
    admin = createCompatDb({ url: url.toString(), ssl: false, max: 1 });
    await admin.query(`CREATE SCHEMA ${schema}`);
    url.searchParams.set("search_path", schema);
    state.db = createCompatDb({ url: url.toString(), ssl: false, max: 4 });
    state.staff.id = randomUUID();
    await state.db.query("CREATE TABLE users (id uuid PRIMARY KEY, email text NOT NULL)");
    await state.db.query("INSERT INTO users VALUES ($1, 'Sam_K@example.test'), ($2, 'ada@example.test'), ($3, 'staff@example.test')", [sam, ada, state.staff.id]);
    for (const name of ["0039_email_queue.sql", "0138_member_data_keys.sql", "0154_member_key_brakes.sql"]) await state.db.client.unsafe(await migration(name));
    // As 0069 and 0088 leave it, without the tables they also change.
    await state.db.query(`CREATE TABLE admin_actions_log (id bigserial PRIMARY KEY, actor_id uuid REFERENCES users(id) ON DELETE SET NULL, actor_label text,
      target_user_id uuid REFERENCES users(id) ON DELETE SET NULL, target_kind varchar(30) NOT NULL, target_id text, action varchar(60) NOT NULL,
      before_value jsonb, after_value jsonb, reason text, metadata jsonb)`);
    await state.db.query("CREATE TABLE agent_keys (id uuid PRIMARY KEY, revoked_at timestamptz, revoked_reason text)");
    await state.db.query("INSERT INTO agent_keys (id) VALUES ($1)", [agentKey]);
  });
  afterAll(async () => {
    await state.db?.close();
    if (admin) { await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`); await admin.close(); }
  });

  it("ends one key that works, as staff, changes nothing else, and keeps the reason in the staff log", async () => {
    const [leaked, sibling] = [await createMemberKey(sam, "leaked", 7), await createMemberKey(sam, "sibling", 7)];
    const others = await createMemberKey(ada, "someone else's", 7);
    const before = await everything(leaked.key.id);
    expect(await adminEndDataKey({ id: leaked.key.id, owner_id: sam, reason: "Posted in a forum." })).toMatchObject({ ok: true });
    expect(await everything(leaked.key.id)).toEqual(before);

    expect(await resolveMemberBearer(`Bearer ${leaked.token}`)).toMatchObject({ ok: false, status: 401, why: { reason: "ended", by: "staff" } });
    for (const { token } of [sibling, others]) expect(await resolveMemberBearer(`Bearer ${token}`)).toMatchObject({ ok: true });
    expect((await listMemberKeys(sam)).map((key) => [key.name, key.endedBy])).toEqual([["sibling", null], ["leaked", "staff"]]);
    expect(await rows("SELECT actor_id, target_user_id, target_kind, target_id, action, reason FROM admin_actions_log")).toEqual([
      { actor_id: state.staff.id, target_user_id: sam, target_kind: "member_data_key", target_id: leaked.key.id, action: "member_data_key.end", reason: "Posted in a forum." },
    ]);
    expect(JSON.stringify(await rows("SELECT * FROM member_data_keys"))).not.toContain("forum");
  });

  it("refuses a key that is over, someone else's, and one from another table, and changes nothing anywhere", async () => {
    const ended = await createMemberKey(ada, "ended by its owner", 7);
    await revokeMemberKey(ada, ended.key.id);
    const [{ id: expired }] = await rows(`INSERT INTO member_data_keys (user_id, key_hash, key_prefix, name, created_at, expires_at)
      VALUES ($1, repeat('e', 64), 'ctcg_member_expired', 'past its end', NOW() - INTERVAL '8 days', NOW() - INTERVAL '1 day') RETURNING id`, [ada]);
    const [{ id: working }] = await rows("SELECT id FROM member_data_keys WHERE name = 'sibling'");
    const logged = async () => (await rows("SELECT count(*)::int AS n FROM admin_actions_log"))[0].n;

    const before = [await everything(), await logged()];
    for (const [id, owner_id] of [[ended.key.id, ada], [expired, ada], [working, ada], [agentKey, sam], [sam, sam]]) {
      expect(await adminEndDataKey({ id: id!, owner_id: owner_id!, reason: "too late" })).toEqual({ ok: false, error: "Key not found, or it no longer works.", code: "validation" });
    }
    expect(await adminEndDataKey({ id: working, owner_id: sam, reason: " " })).toMatchObject({ ok: false, error: "Reason required." });
    expect([await everything(), await logged()]).toEqual(before);
  });

  it("ends nothing when the staff log can't be written", async () => {
    const { key: leaked, token } = await createMemberKey(sam, "leaked too", 7);
    const before = await everything();
    await state.db.query("ALTER TABLE admin_actions_log RENAME TO admin_actions_log_away");
    await expect(adminEndDataKey({ id: leaked.id, owner_id: sam, reason: "Posted in a forum." })).rejects.toThrow();
    await state.db.query("ALTER TABLE admin_actions_log_away RENAME TO admin_actions_log");
    expect(await everything()).toEqual(before);
    expect(await resolveMemberBearer(`Bearer ${token}`)).toMatchObject({ ok: true });
  });

  it("finds keys by the owner's email or by their first characters, taking every character as itself", async () => {
    await state.db.query("DELETE FROM member_data_keys");
    await stored(sam, "Sam's first", "ctcg_member_a_Bcdef", 3);
    await stored(sam, "Sam's second", "ctcg_member_axBcdef", 2);
    await stored(ada, "Ada's", "ctcg_member_zzzzzzz", 1);
    const found = async (q?: string, page?: string) => {
      const markup = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ q, page }) }));
      return [...markup.matchAll(/font-semibold text-white">([^<]*)<\/div>/g)].map(([, name]) => name!.replace("&#x27;", "'"));
    };
    expect(await found()).toEqual(["Ada's", "Sam's second", "Sam's first"]);
    expect(await found("sam_k@EXAMPLE")).toEqual(["Sam's second", "Sam's first"]);
    expect(await found("ada@example.test")).toEqual(["Ada's"]);
    // In LIKE, _ and % would match anything.
    expect(await found("a_a@example")).toEqual([]);
    expect(await found("%")).toEqual([]);
    expect(await found("ctcg_member_a")).toEqual(["Sam's second", "Sam's first"]);
    expect(await found("ctcg_member_a_B")).toEqual(["Sam's first"]);
    expect(await found(`ctcg_member_a_Bcdef${"x".repeat(36)}`)).toEqual(["Sam's first"]);
    expect(await found("' OR true --")).toEqual([]);

    for (let n = 1; n <= 60; n += 1) await stored(ada, `n${n}`, "ctcg_member_nnnnnnn", 100 + n);
    expect(await found()).toHaveLength(50);
    expect(await found(undefined, "2")).toHaveLength(13);
    expect(await found("ctcg_member_n", "2")).toEqual(Array.from({ length: 10 }, (_, n) => `n${51 + n}`));
  });
});
