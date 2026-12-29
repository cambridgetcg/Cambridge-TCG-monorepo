import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { readFile } from "node:fs/promises";
import { randomBytes, randomUUID } from "node:crypto";
import { createCompatDb, type CompatDbInstance } from "@cambridge-tcg/db/compat";

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({ db: null as unknown as CompatDbInstance, posted: [] as Record<string, unknown>[], down: false }));
vi.mock("@/lib/db", () => ({
  query: (sql: string, params?: unknown[]) => state.db.query(sql, params),
  transaction: (fn: Parameters<CompatDbInstance["transaction"]>[0]) => state.db.transaction(fn),
}));
// The last step before a mailbox: nothing leaves this test.
vi.mock("@cambridge-tcg/email", () => ({
  isMailConfigured: () => true,
  sendMail: async (mail: Record<string, unknown>) => {
    if (state.down) return { ok: false, error: "provider is down", transport: "console" };
    state.posted.push(mail);
    return { ok: true, messageId: "posted", transport: "console" };
  },
}));
// A member of staff who dismisses a mail (the last test).
vi.mock("@/lib/admin/auth", () => ({ requireAdmin: async () => ({ id: "staff-1", email: "staff@example.test", role: "admin" }) }));
vi.mock("@/lib/admin/db", () => ({ sfQuery: (sql: string, params?: unknown[]) => state.db.query(sql, params) }));
vi.mock("@/lib/admin/audit", () => ({ logAdminAction: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
import { dismissEmail } from "@/app/admin/system/email/_actions";
import { drainEmailQueue, scheduleEmail } from "@/lib/email/queue";
import { MEMBER_KEY_LIFETIMES, memberKeyDate, memberKeyReminderDays } from "./member-key-life";
import { runMemberKeyReminderSweep } from "./member-key-reminders";
import { createMemberKey, endPresentedMemberKey } from "./member-keys";

// The data-API suites' database, as in member-keys.integration.test.ts: an
// explicit loopback *_test one, through the site's own driver, in one
// throwaway schema.
const target = process.env.DATA_API_TEST_DATABASE_URL;
const schema = `member_key_reminders_test_${randomUUID().replaceAll("-", "")}`;
const sam = randomUUID();
let admin: CompatDbInstance;
let madeBefore0154: string;
const migration = (name: string) => readFile(new URL(`../../../drizzle/${name}`, import.meta.url), "utf8");
const rows = async (sql: string, params: unknown[] = []) => (await state.db.query(sql, params)).rows;

/** A key of this life whose last day is this many days from today, by the UTC
 * calendar: 0 is today, -1 was yesterday. createMemberKey only makes whole ones. */
async function key(name: string, days: number, daysLeft: number, owner: string = sam): Promise<string> {
  const [{ id }] = await rows(
    `INSERT INTO member_data_keys (user_id, key_hash, key_prefix, name, created_at, expires_at)
     SELECT $1, $2, 'ctcg_member_example', $3, ends - make_interval(hours => $4::int), ends
       FROM (SELECT (date_trunc('day', NOW() AT TIME ZONE 'UTC') + make_interval(days => $5::int + 1, secs => -1)) AT TIME ZONE 'UTC' AS ends) life RETURNING id`,
    [owner, randomBytes(32).toString("hex"), name, days * 24, daysLeft],
  );
  return id;
}
async function person(name: string): Promise<string> {
  const id = randomUUID();
  await state.db.query("INSERT INTO users (id, email, name) VALUES ($1, $2, $3)", [id, `${name}@example.test`, name]);
  return id;
}
/** Minute 23 of some hour. The database's own clock decides what is due. */
const sweep = (limit?: number) => runMemberKeyReminderSweep(new Date("2026-01-01T00:23:00Z"), limit);
const queued = async () => (await rows(
  `SELECT k.name FROM email_queue q JOIN member_data_keys k ON q.idempotency_key = 'member_key_ending:' || k.id ORDER BY k.name`,
)).map((row) => row.name);

describe.skipIf(!target)("the mail before a key ends, on PostgreSQL", () => {
  beforeAll(async () => {
    const url = new URL(target!);
    if (!["127.0.0.1", "[::1]", "localhost"].includes(url.hostname) || !/^\/[A-Za-z0-9_]+_test$/.test(url.pathname) || url.search || url.hash) {
      throw new Error("DATA_API_TEST_DATABASE_URL must name a disposable loopback *_test database.");
    }
    admin = createCompatDb({ url: url.toString(), ssl: false, max: 1 });
    await admin.query(`CREATE SCHEMA ${schema}`);
    url.searchParams.set("search_path", schema);
    state.db = createCompatDb({ url: url.toString(), ssl: false, max: 4 });
    await state.db.query("CREATE TABLE users (id uuid PRIMARY KEY, email text NOT NULL, name text, memorial_at timestamptz)");
    await state.db.query("INSERT INTO users (id, email, name) VALUES ($1, 'sam@example.test', 'Sam')", [sam]);
    for (const name of ["0039_email_queue.sql", "0138_member_data_keys.sql"]) await state.db.client.unsafe(await migration(name));
    // Made by the older code, whose keys all lasted 90 days.
    madeBefore0154 = await key("older, last days", 90, 5);
    await key("older, later", 90, 40);
    await state.db.client.unsafe(await migration("0154_member_key_brakes.sql"));
  });
  afterAll(async () => {
    await state.db?.close();
    if (admin) { await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`); await admin.close(); }
  });

  it("finds the older keys in their last days, tells their owner, and does it once", async () => {
    expect(await sweep()).toEqual({ ranInWindow: true, queued: 1 });
    expect(await rows("SELECT user_id, event, data, status, idempotency_key FROM email_queue")).toEqual([{
      user_id: sam, event: "member_key_ending", data: { keyId: madeBefore0154 }, status: "pending", idempotency_key: `member_key_ending:${madeBefore0154}`,
    }]);
    expect(await sweep()).toEqual({ ranInWindow: true, queued: 0 });

    expect(await drainEmailQueue()).toMatchObject({ picked: 1, sent: 1, errors: [] });
    const [{ ends }] = await rows("SELECT to_char(expires_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS ends FROM member_data_keys WHERE id = $1", [madeBefore0154]);
    expect(state.posted).toHaveLength(1);
    expect(state.posted[0]).toMatchObject({ to: "sam@example.test", subject: `One of your keys ends on ${memberKeyDate(ends)}`, headers: undefined });
    expect(state.posted[0]!.text).toContain("typed it: older, last days\nLast used: never, as far as we know\n");
    expect(await sweep()).toEqual({ ranInWindow: true, queued: 0 });
    expect(await drainEmailQueue()).toMatchObject({ picked: 0 });
  });

  describe("with keys of every kind", () => {
    beforeEach(async () => {
      state.posted.length = 0;
      state.down = false;
      await state.db.query("DELETE FROM email_queue");
      await state.db.query("DELETE FROM member_data_keys");
    });

    it("waits for each life's own last days", async () => {
      for (const days of MEMBER_KEY_LIFETIMES) {
        await key(`${days} days, still too soon`, days, memberKeyReminderDays(days) + 1);
        await key(`${days} days, now`, days, memberKeyReminderDays(days));
        await key(`${days} days, last day`, days, 0);
      }
      expect(await sweep()).toEqual({ ranInWindow: true, queued: 8 });
      expect(await queued()).toEqual(MEMBER_KEY_LIFETIMES.flatMap((days) => [`${days} days, last day`, `${days} days, now`]).sort());
      // The same key a day later: the one that was too soon is due.
      await state.db.query("UPDATE member_data_keys SET created_at = created_at - INTERVAL '24 hours', expires_at = expires_at - INTERVAL '24 hours' WHERE name = '7 days, still too soon'");
      expect(await sweep()).toEqual({ ranInWindow: true, queued: 1 });
    });

    it("goes by the day a key was made and not the hour, and sends in the morning", async () => {
      // As createMemberKey makes one: at any hour, to the end of the last day.
      const { key: week } = await createMemberKey(sam, "a week", 7);
      await state.db.query("DELETE FROM email_queue");
      expect(await sweep()).toEqual({ ranInWindow: true, queued: 0 });
      await state.db.query("UPDATE member_data_keys SET created_at = created_at - INTERVAL '144 hours', expires_at = expires_at - INTERVAL '144 hours' WHERE id = $1", [week.id]);
      const due = async (now: string) => {
        await state.db.query("DELETE FROM email_queue");
        expect(await runMemberKeyReminderSweep(new Date(now))).toEqual({ ranInWindow: true, queued: 1 });
        return (await rows("SELECT to_char(scheduled_for AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI') AS at FROM email_queue"))[0].at;
      };
      expect(await due("2027-01-04T00:23:00Z")).toBe("2027-01-04 09:00");
      expect(await due("2027-01-04T14:23:00Z")).toBe("2027-01-04 14:23");
    });

    it("leaves alone a key that is over, and a memorial account's", async () => {
      const ended = await key("ended", 30, 1);
      await state.db.query("UPDATE member_data_keys SET revoked_at = NOW(), ended_by = 'owner' WHERE id = $1", [ended]);
      await key("past its end", 30, -1);
      const departed = await person("departed");
      await state.db.query("UPDATE users SET memorial_at = NOW() WHERE id = $1", [departed]);
      await key("kept in memory", 30, 1, departed);
      expect(await sweep()).toEqual({ ranInWindow: true, queued: 0 });
      expect(await rows("SELECT id FROM email_queue")).toEqual([]);
    });

    it("queues a key once when two runs meet, and never again once the mail went out or was dropped", async () => {
      const id = await key("met", 90, 1);
      let commit!: () => void;
      const other = state.db.transaction(async (tx) => {
        await scheduleEmail({ userId: sam, event: "member_key_ending", data: { keyId: id }, scheduledFor: new Date(), idempotencyKey: `member_key_ending:${id}` }, tx);
        await new Promise<void>((resolve) => { commit = resolve; setTimeout(resolve, 2_000); });
      });
      while (!commit) await new Promise((resolve) => setTimeout(resolve, 5));
      const mine = sweep();
      setTimeout(commit, 50);
      await other;
      expect(await mine).toEqual({ ranInWindow: true, queued: 0 });
      expect(await queued()).toEqual(["met"]);
      for (const status of ["sent", "cancelled"]) {
        await state.db.query("UPDATE email_queue SET status = $1, last_attempt_at = NOW() - INTERVAL '7 hours'", [status]);
        expect(await sweep()).toEqual({ ranInWindow: true, queued: 0 });
        expect(await rows("SELECT DISTINCT status FROM email_queue")).toEqual([{ status }]);
      }
    });

    it("takes a bounded number each hour, the soonest to end first", async () => {
      for (const [name, daysLeft] of [["third", 2], ["first", 0], ["fourth", 3], ["second", 1], ["fifth", 4]] as const) await key(name, 90, daysLeft);
      expect(await sweep(2)).toEqual({ ranInWindow: true, queued: 2 });
      expect(await queued()).toEqual(["first", "second"]);
      expect(await sweep(2)).toEqual({ ranInWindow: true, queued: 2 });
      expect(await queued()).toEqual(["first", "fourth", "second", "third"]);
    });

    it("runs in one minute of the hour, and asks the database nothing in the others", async () => {
      await key("due", 90, 1);
      const asked = vi.spyOn(state.db, "query");
      for (const minute of [0, 22, 24, 59]) expect(await runMemberKeyReminderSweep(new Date(Date.UTC(2026, 0, 1, 0, minute)))).toEqual({ ranInWindow: false });
      expect(asked).not.toHaveBeenCalled();
      asked.mockRestore();
    });

    it("reads the key again when it sends, and drops the mail if there is nothing left to say", async () => {
      const ada = await person("ada");
      const used = await key("in use", 90, 1);
      const [ended, expired, gone] = [await key("ended since", 90, 1), await key("over since", 90, 1), await key("gone since", 90, 1)];
      await key("kept in memory", 90, 1, ada);
      expect(await sweep()).toEqual({ ranInWindow: true, queued: 5 });
      await state.db.query("UPDATE member_data_keys SET last_used_on = '2026-12-31', name = 'renamed since' WHERE id = $1", [used]);
      await state.db.query("UPDATE member_data_keys SET revoked_at = NOW(), ended_by = 'holder' WHERE id = $1", [ended]);
      await state.db.query("UPDATE member_data_keys SET created_at = NOW() - INTERVAL '90 days', expires_at = NOW() WHERE id = $1", [expired]);
      await state.db.query("DELETE FROM member_data_keys WHERE id = $1", [gone]);
      await state.db.query("UPDATE users SET memorial_at = NOW() WHERE id = $1", [ada]);

      expect(await drainEmailQueue()).toMatchObject({ picked: 5, sent: 1, cancelled: 4, errors: [] });
      expect(state.posted.map((mail) => mail.to)).toEqual(["sam@example.test"]);
      expect(state.posted[0]!.text).toContain("typed it: renamed since\nLast used: 31 December 2026\n");
      expect((await rows("SELECT last_error FROM email_queue WHERE status = 'cancelled'")).map((row) => row.last_error).sort()).toEqual([
        "memorial account", "the key or its account is gone", "the key reached its end date", "the key was ended",
      ]);
    });

    it("sends the mail that says a key was made, and says so when it is over already", async () => {
      const kept = await createMemberKey(sam, "kept", 7);
      const hidden = await createMemberKey(sam, "made and ended", 7);
      await endPresentedMemberKey(`Bearer ${hidden.token}`, true);
      // Queued a moment ago by this machine's clock; the database decides what is due.
      await state.db.query("UPDATE email_queue SET scheduled_for = NOW() - INTERVAL '1 minute'");
      expect(await drainEmailQueue()).toMatchObject({ picked: 2, sent: 2, errors: [] });
      const text = (name: string) => String(state.posted.find((mail) => String(mail.text).includes(`typed it: ${name}\n`))!.text);
      expect(text("kept")).toContain(`Made on: ${memberKeyDate(kept.key.createdAt)}\nEnds on: ${memberKeyDate(kept.key.expiresAt)}\n`);
      expect(text("made and ended")).toMatch(/no longer works[^]*\nEnded on: [^\n]*, by whoever held it\n/);
      expect(JSON.stringify(state.posted)).not.toContain("ctcg_member_");
    });

    describe("when mail was down", () => {
      const hoursPass = (hours: number) => state.db.query(
        "UPDATE email_queue SET created_at = created_at - make_interval(hours => $1::int), last_attempt_at = last_attempt_at - make_interval(hours => $1::int)", [hours],
      );
      const threeTries = async () => {
        state.down = true;
        for (let n = 0; n < 3; n += 1) await drainEmailQueue();
        state.down = false;
        expect(await rows("SELECT DISTINCT status, last_error FROM email_queue")).toEqual([{ status: "dead", last_error: "provider is down" }]);
      };
      const mails = async () => Object.fromEntries((await rows("SELECT event, status FROM email_queue")).map((row) => [row.event, row.status]));

      it("tries both key mails again six hours later, and no other mail", async () => {
        const { key: made } = await createMemberKey(sam, "made while mail was down", 90);
        await key("ends soon", 90, 1);
        expect(await sweep()).toEqual({ ranInWindow: true, queued: 1 });
        await scheduleEmail({ userId: sam, event: "vault_expiring_soon", data: {}, scheduledFor: new Date() });
        await state.db.query("UPDATE email_queue SET scheduled_for = NOW() - INTERVAL '1 minute'");
        // This event's own handler drops every mail, so it is set by hand.
        await state.db.query("UPDATE email_queue SET status = 'dead', attempt_count = 3, last_error = 'provider is down', last_attempt_at = NOW() WHERE event = 'vault_expiring_soon'");
        await threeTries();

        await hoursPass(5);
        expect(await sweep()).toEqual({ ranInWindow: true, queued: 0 });
        expect(await mails()).toEqual({ member_key_made: "dead", member_key_ending: "dead", vault_expiring_soon: "dead" });
        await hoursPass(2);
        expect(await sweep()).toEqual({ ranInWindow: true, queued: 0 });
        expect(await drainEmailQueue()).toMatchObject({ picked: 2, sent: 2 });
        expect(await mails()).toEqual({ member_key_made: "sent", member_key_ending: "sent", vault_expiring_soon: "dead" });
        expect(state.posted.map((mail) => mail.subject).sort()).toEqual(["A key was made for your account", expect.stringMatching(/^One of your keys ends on /)]);
        expect(String(state.posted.find((mail) => mail.subject === "A key was made for your account")!.text)).toContain(`Made on: ${memberKeyDate(made.createdAt)}`);
      });

      it("gives up on the mail about a new key after a week, and on the other once its key is over", async () => {
        await createMemberKey(sam, "made while mail was down", 90);
        const ending = await key("ends soon", 90, 1);
        await sweep();
        await state.db.query("UPDATE email_queue SET scheduled_for = NOW() - INTERVAL '1 minute'");
        await threeTries();
        await hoursPass(7 * 24 + 1);
        await state.db.query("UPDATE member_data_keys SET revoked_at = NOW(), ended_by = 'owner' WHERE id = $1", [ending]);
        await sweep();
        expect(await drainEmailQueue()).toMatchObject({ picked: 1, cancelled: 1 });
        expect(await mails()).toEqual({ member_key_made: "dead", member_key_ending: "cancelled" });
        expect(state.posted).toEqual([]);
      });

      it("leaves a mail alone that staff dismissed, and doesn't queue it anew", async () => {
        await key("ends soon", 90, 1);
        await sweep();
        await state.db.query("UPDATE email_queue SET scheduled_for = NOW() - INTERVAL '1 minute'");
        await threeTries();
        const [{ id }] = await rows("SELECT id FROM email_queue");
        expect(await dismissEmail({ id, reason: "The mailbox is gone." })).toMatchObject({ ok: true });
        // The page still shows it to someone else, who presses the button too.
        expect(await dismissEmail({ id, reason: "The mailbox is gone." })).toMatchObject({ ok: false, code: "validation" });
        await hoursPass(7);
        expect(await sweep()).toEqual({ ranInWindow: true, queued: 0 });
        expect(await drainEmailQueue()).toMatchObject({ picked: 0 });
        // Why it couldn't be sent stays on the row.
        expect(await rows("SELECT id, status, last_error FROM email_queue")).toEqual([{ id, status: "cancelled", last_error: "provider is down" }]);
      });
    });
  });
});
