import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const { dbQuery } = vi.hoisted(() => ({ dbQuery: vi.fn() }));
vi.mock("@/lib/db", () => ({ query: dbQuery, transaction: (fn: (query: typeof dbQuery) => unknown) => fn(dbQuery) }));
import { createMemberKey, endAllMemberKeys, endPresentedMemberKey, hashMemberKey, listMemberKeys, mintMemberSecret, resolveMemberBearer, revokeMemberKey } from "./member-keys";

// Times as the database's own driver gives them: text, not a Date.
const stored = (fields: Record<string, unknown> = {}) => ({
  id: "key", name: "notebook", keyPrefix: "ctcg_member_abcdefg", scope: "price-read",
  createdAt: "2026-12-29 11:37:21.828+00", expiresAt: "2027-03-29 11:37:21.828+00", revokedAt: null, lastUsedOn: null, endedBy: null, ...fields,
});
const presented = (fields: Record<string, unknown> = {}) => ({
  id: "key", user_id: "owner", name: "notebook", live: true, created_at: "2026-12-29 11:37:21.828+00", expires_at: "2027-03-29 11:37:21.828+00", revoked_at: null, ended_by: null,
  request_count: 1, reset_seconds: 9, ...fields,
});
const inUse = { id: "key", name: "notebook", madeAt: "2026-12-29T11:37:21.828Z", endsAt: "2027-03-29T11:37:21.828Z" };
beforeEach(() => dbQuery.mockReset());
describe("member credentials", () => {
  it("mints independent 256-bit secrets, hash-only database values", async () => {
    const first = mintMemberSecret();
    expect(first.token).toMatch(/^ctcg_member_[A-Za-z0-9_-]{43}$/);
    expect(first.hash).toBe(hashMemberKey(first.token));
    expect(first.hash).toHaveLength(64);
    expect(mintMemberSecret().token).not.toBe(first.token);
    dbQuery.mockResolvedValueOnce({ rows: [{ id: "owner" }] }).mockResolvedValueOnce({ rows: [{ n: 0 }] }).mockResolvedValueOnce({ rows: [stored()] }).mockResolvedValueOnce({ rows: [{ id: "mail" }], rowCount: 1 });
    const created = await createMemberKey("owner", "  notebook  ");
    const [sql, values] = dbQuery.mock.calls[2];
    expect(sql).not.toMatch(/token/);
    expect(values).toEqual(["owner", hashMemberKey(created.token), created.token.slice(0, 19), "notebook", 90]);
    expect(dbQuery.mock.calls[0][0]).toContain("FOR NO KEY UPDATE");
    expect(created.key).toMatchObject({ expiresAt: "2027-03-29T11:37:21.828Z", createdAt: "2026-12-29T11:37:21.828Z", lastUsedOn: null, endedBy: null });
    // The mail that tells its owner is queued by the same transaction, and never holds the key.
    const [mailSql, mail] = dbQuery.mock.calls[3];
    expect(mailSql).toContain("INSERT INTO email_queue");
    expect(mail.slice(0, 3)).toEqual(["owner", "member_key_made", JSON.stringify({ keyId: "key" })]);
    expect(JSON.stringify(mail)).not.toContain(created.token);
  });
  it("lasts as long as its maker picked, from the choices offered", async () => {
    dbQuery.mockResolvedValueOnce({ rows: [{ id: "owner" }] }).mockResolvedValueOnce({ rows: [{ n: 0 }] }).mockResolvedValueOnce({ rows: [stored()] }).mockResolvedValueOnce({ rows: [{ id: "mail" }], rowCount: 1 });
    await createMemberKey("owner", "notebook", 365);
    expect(dbQuery.mock.calls[2][1][4]).toBe(365);
    dbQuery.mockReset();
    for (const days of [0, 8, 366, 90.5]) await expect(createMemberKey("owner", "notebook", days), String(days)).rejects.toMatchObject({ status: 400, message: "A key can last 7, 30, 90, 365 days." });
    expect(dbQuery).not.toHaveBeenCalled();
  });
  it.each([null, "", "Basic anything", "Bearer ctcg_agt_abcdefghijklmnopqrstuv", "Bearer ctcg_member_short", "Bearer " + "x".repeat(10000), "Bearer ctcg_member_" + "a".repeat(44)])("rejects malformed or foreign token before database access (%s)", async header => {
    expect(await resolveMemberBearer(header)).toEqual({ ok: false, status: 401, why: { reason: header ? "malformed" : "missing" } });
    expect(await endPresentedMemberKey(header, true)).toEqual({ ok: false, why: { reason: header ? "malformed" : "missing" } });
    expect(dbQuery).not.toHaveBeenCalled();
  });
  it("checks owner existence, scope, revocation and expiry on each uncached use", async () => {
    dbQuery.mockResolvedValue({ rows: [] });
    const token = mintMemberSecret().token;
    expect(await resolveMemberBearer(`Bearer ${token}`)).toEqual({ ok: false, status: 401, why: { reason: "unknown" } });
    const [sql, values] = dbQuery.mock.calls[0];
    expect(sql).toContain("JOIN users u ON u.id = k.user_id");
    expect(sql).toContain("k.scope = 'price-read'");
    expect(sql).toContain("k.revoked_at IS NULL AND k.expires_at > NOW()");
    expect(sql).toContain("ON CONFLICT (key_id, bucket_minute) DO UPDATE");
    expect(sql).toContain("LIMIT 100");
    expect(values).toEqual([hashMemberKey(token)]);
  });
  it("allows the thirtieth request but rejects the thirty-first", async () => {
    dbQuery.mockResolvedValueOnce({ rows: [presented({ request_count: 30 })] })
      .mockResolvedValueOnce({ rows: [presented({ request_count: 31 })] });
    const header = `Bearer ${mintMemberSecret().token}`;
    expect(await resolveMemberBearer(header)).toEqual({ ok: true, actor: { userId: "owner" }, key: inUse, remaining: 0, resetSeconds: 9 });
    expect(await resolveMemberBearer(header)).toEqual({ ok: false, status: 429, resetSeconds: 9 });
  });
  it("tells whoever sent a key that is over when it ended, and who ended it", async () => {
    const header = `Bearer ${mintMemberSecret().token}`;
    dbQuery.mockResolvedValueOnce({ rows: [presented({ live: false, revoked_at: "2027-01-03 10:00:00+00", ended_by: "holder", request_count: null })] })
      .mockResolvedValueOnce({ rows: [presented({ live: false, expires_at: "2027-01-04 10:00:00+00", request_count: null })] });
    expect(await resolveMemberBearer(header)).toEqual({ ok: false, status: 401, why: { reason: "ended", on: "2027-01-03T10:00:00.000Z", by: "holder" } });
    expect(await resolveMemberBearer(header)).toEqual({ ok: false, status: 401, why: { reason: "expired", on: "2027-01-04T10:00:00.000Z" } });
  });
  it("ends the presented key and no other, and only when told to", async () => {
    const header = `Bearer ${mintMemberSecret().token}`;
    const row = (fields: Record<string, unknown> = {}) => ({ name: "notebook", key_prefix: "ctcg_member_abcdefg", live: true, expires_at: "2027-03-29 11:37:21.828+00", revoked_at: null, ended_now: false, other_live: 1, ...fields });
    const key = { name: "notebook", startsWith: "ctcg_member_abcdefg", endsAt: "2027-03-29T11:37:21.828Z" };
    const answer = async (fields: Record<string, unknown> | null, confirm: boolean) => { dbQuery.mockResolvedValueOnce({ rows: fields ? [row(fields)] : [] }); return endPresentedMemberKey(header, confirm); };
    expect(await answer({}, false)).toEqual({ ok: true, state: "live", key, otherLiveKeys: 1 });
    expect(dbQuery.mock.calls[0][1]).toEqual([hashMemberKey(header.slice(7)), false]);
    expect(dbQuery.mock.calls[0][0]).toContain("$2::boolean AND p.live");
    expect(await answer({ ended_now: true }, true)).toMatchObject({ ok: true, state: "ended" });
    // Whoever finds an old key hears nothing about the person's other ones.
    expect(await answer({ live: false }, true)).toEqual({ ok: true, state: "expired", key });
    // Unknown, ended before, and ended by someone else in the same moment: one answer.
    for (const over of [null, { live: false, revoked_at: "2027-01-03 10:00:00+00" }, {}]) expect(await answer(over, true)).toEqual({ ok: true, state: "not_active" });
  });
  it("ends every working key of one owner, and counts them", async () => {
    dbQuery.mockResolvedValueOnce({ rows: [{ id: "owner" }] }).mockResolvedValueOnce({ rows: [{ id: "a" }, { id: "b" }] });
    expect(await endAllMemberKeys("owner")).toBe(2);
    expect(dbQuery.mock.calls[0][0]).toContain("FOR NO KEY UPDATE");
    expect(dbQuery.mock.calls[1][0]).toContain("WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > NOW()");
    expect(dbQuery.mock.calls[1][1]).toEqual(["owner"]);
  });
  it("stops at fifty keys a day, because each one sends a mail", async () => {
    dbQuery.mockResolvedValueOnce({ rows: [{ id: "owner" }] }).mockResolvedValueOnce({ rows: [{ n: 0, made_today: 50 }] });
    await expect(createMemberKey("owner", "one more")).rejects.toMatchObject({ status: 429 });
    expect(dbQuery).toHaveBeenCalledTimes(2);
  });
  it("owner-binds list and revoke without revealing hashes", async () => {
    const id = "10000000-0000-0000-0000-000000000001";
    dbQuery.mockResolvedValue({ rows: [] });
    expect(await revokeMemberKey("other", id)).toBeNull();
    expect(dbQuery.mock.calls[0][0]).toContain("WHERE id = $1 AND user_id = $2");
    expect(dbQuery.mock.calls[0][1]).toEqual([id, "other"]);
    await listMemberKeys("owner");
    expect(dbQuery.mock.calls[1][0]).not.toContain("key_hash");
    expect(dbQuery.mock.calls[1][1]).toEqual(["owner"]);
  });
  it("refuses deleted owners, excess keys and bad names", async () => {
    dbQuery.mockResolvedValueOnce({ rows: [] });
    await expect(createMemberKey("missing", "key")).rejects.toMatchObject({ status: 401 });
    // At two (free cap), the account's entitlement is read under a savepoint; no subscription is free.
    dbQuery.mockResolvedValueOnce({ rows: [{ id: "owner" }] }).mockResolvedValueOnce({ rows: [{ n: 2 }] })
      .mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rows: [] });
    await expect(createMemberKey("owner", "third")).rejects.toMatchObject({ status: 409 });
    dbQuery.mockReset();
    for (const name of ["", "a".repeat(81), "bad\nname", "line\u2028break", "right\u202Eto left", "ctcg_member_abcdefgh", "\u200b\u2060", "\u3164", "\u2800"]) await expect(createMemberKey("owner", name)).rejects.toMatchObject({ status: 400 });
    expect(dbQuery).not.toHaveBeenCalled();
  });

  describe("key cap follows the data-API entitlement", () => {
    const free409 = { status: 409, message: "You have 2 working keys, the most on the Free plan. End one first. cambridgetcg.com/membership shows what other plans allow." };
    const minted = (n: number) => dbQuery.mockResolvedValueOnce({ rows: [{ id: "owner" }] }).mockResolvedValueOnce({ rows: [{ n }] });
    const entitlement = (rows: unknown[]) => dbQuery.mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rows }).mockResolvedValueOnce({ rows: [] });
    it("below two reads no entitlement: owner lock, count, insert, mail", async () => {
      minted(1).mockResolvedValueOnce({ rows: [stored()] }).mockResolvedValueOnce({ rows: [{ id: "mail" }], rowCount: 1 });
      await createMemberKey("owner", "second");
      expect(dbQuery).toHaveBeenCalledTimes(4);
      expect(dbQuery.mock.calls.map(call => String(call[0]))).not.toContain("SAVEPOINT data_api_entitlement");
    });
    it("a free account stops at two with the Free limit upgrade message", async () => {
      minted(2); entitlement([]);
      await expect(createMemberKey("owner", "third")).rejects.toMatchObject(free409);
      expect(dbQuery.mock.calls.map(call => String(call[0]).split(/\s/)[0])).toEqual(["SELECT", "SELECT", "SAVEPOINT", "SELECT", "RELEASE"]);
      expect(dbQuery.mock.calls[3]![0]).toContain("data_api_subscriptions");
      expect(dbQuery.mock.calls[3]![1]).toEqual(["owner", "test"]);
    });
    it("an unprovisioned subscription table is free, rolled back to its savepoint", async () => {
      minted(2);
      dbQuery.mockResolvedValueOnce({ rows: [] }).mockRejectedValueOnce(Object.assign(new Error("missing"), { code: "42P01" })).mockResolvedValueOnce({ rows: [] });
      await expect(createMemberKey("owner", "third")).rejects.toMatchObject(free409);
      expect(dbQuery.mock.calls[4]![0]).toBe("ROLLBACK TO SAVEPOINT data_api_entitlement");
    });
    it("any other entitlement failure refuses the mint without claiming the cap", async () => {
      minted(2);
      dbQuery.mockResolvedValueOnce({ rows: [] }).mockRejectedValueOnce(new Error("connection reset"));
      await expect(createMemberKey("owner", "third")).rejects.toThrow("connection reset");
      expect(dbQuery).toHaveBeenCalledTimes(4);
    });
    it("a pro account mints a third and stops at ten", async () => {
      minted(2); entitlement([{ planId: "pro", count: 1 }]); dbQuery.mockResolvedValueOnce({ rows: [stored()] }).mockResolvedValueOnce({ rows: [{ id: "mail" }], rowCount: 1 });
      expect((await createMemberKey("owner", "third")).token).toMatch(/^ctcg_member_/);
      minted(10); entitlement([{ planId: "pro", count: 1 }]);
      await expect(createMemberKey("owner", "eleventh")).rejects.toMatchObject({ status: 409, message: "You have 10 working keys, the most your plan allows. End one first." });
    });
  });
});
