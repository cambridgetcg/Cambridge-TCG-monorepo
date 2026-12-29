import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { dbTimestamp } from "@cambridge-tcg/db/timestamp";
import { query, transaction } from "@/lib/db";
import { readAccountEntitlementInTransaction } from "@/lib/data-api/entitlements";
import { scheduleEmail } from "@/lib/email/queue";
import { isMemberKeyLifetime, MEMBER_KEY_DEFAULT_DAYS, MEMBER_KEY_LIFETIMES } from "./member-key-life";

export const MEMBER_KEY_LIMIT = 2;
export const MEMBER_REQUESTS_PER_MINUTE = 30;
/** Each key sends its owner a mail, so making and ending them in a loop has to
 * stop somewhere. Twice the most live keys any plan allows. */
export const MEMBER_KEYS_PER_DAY = 50;
const TOKEN_RE = /^ctcg_member_[A-Za-z0-9_-]{43}$/;
export const MEMBER_KEY_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The mail that says a key was made; lib/email/handlers/member-key-made.ts sends it. */
export const MEMBER_KEY_MADE_EVENT = "member_key_made";

/** Who ended a key: its owner, whoever held it (key.end), or staff. */
export type MemberKeyEndedBy = "owner" | "holder" | "staff";

export interface MemberKeySummary {
  id: string;
  name: string;
  keyPrefix: string;
  scope: "price-read";
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
  /** The UTC day of its last accepted request (YYYY-MM-DD). Null: none noted,
   * which for a key from before 0154 is not the same as never used. */
  lastUsedOn: string | null;
  /** Null while it is live, or if it only reached its end date. */
  endedBy: MemberKeyEndedBy | null;
}

/** What a door knows about the key that came with an accepted call. */
export interface MemberKeyInUse {
  id: string;
  name: string;
  madeAt: string;
  endsAt: string;
}

/** Why a call got no further. "ended" and "expired" are said only to someone
 * who sent that exact key, so they give nothing away to a guess. */
export type MemberKeyRefusal =
  | { reason: "missing" | "malformed" | "unknown" }
  | { reason: "ended"; on: string; by: MemberKeyEndedBy | null }
  | { reason: "expired"; on: string };

export class MemberKeyError extends Error {
  constructor(message: string, public readonly status: number) { super(message); }
}

/** The member key in an Authorization header, or null. Bearer only: no URL
 * token, cookie or other credential. Shared with the data API's bearer. */
export function memberKeyFromHeader(header: string | null): string | null {
  const match = header?.match(/^Bearer ([A-Za-z0-9_-]+)$/i);
  return match && TOKEN_RE.test(match[1]) ? match[1] : null;
}

/** A header without one of our keys in it: nothing came, or something else did. */
export function memberKeyAbsent(header: string | null): MemberKeyRefusal {
  return { reason: header?.trim() ? "malformed" : "missing" };
}

/** The key a hash belongs to, given the hash as $1, and whether it works now:
 * owner exists, scope, not ended, not expired. Read on every use, uncached. */
export const PRESENTED_MEMBER_KEY_SQL = `SELECT k.id, k.user_id, k.name, k.created_at, k.expires_at, k.revoked_at, k.ended_by,
         (k.revoked_at IS NULL AND k.expires_at > NOW()) AS live
       FROM member_data_keys k JOIN users u ON u.id = k.user_id
       WHERE k.key_hash = $1 AND k.scope = 'price-read'`;

/** Today's UTC date on the key itself, at most one write per key per day.
 * `accepted` is a FROM item with a row only when the call was let through. */
export const stampMemberKeyUseSql = (accepted: string) => `UPDATE member_data_keys k
         SET last_used_on = (NOW() AT TIME ZONE 'UTC')::date
         FROM consumed c CROSS JOIN ${accepted} accepted
         WHERE k.id = c.key_id AND k.last_used_on IS DISTINCT FROM (NOW() AT TIME ZONE 'UTC')::date`;

interface PresentedRow {
  id: unknown;
  name: unknown;
  live: unknown;
  created_at: unknown;
  expires_at: unknown;
  revoked_at: unknown;
  ended_by: unknown;
}
/** The database gives a timestamp as its own text, which not every browser can
 * read as a date; ISO 8601 is one they all can. */
function iso(value: unknown): string {
  const at = dbTimestamp(value);
  if (!at) throw new TypeError("Unreadable timestamp on a member key.");
  return at.toISOString();
}

/** Null when the key works; otherwise what to tell whoever sent it. */
export function memberKeyRefusalOf(row: PresentedRow | undefined): MemberKeyRefusal | null {
  if (!row) return { reason: "unknown" };
  if (row.live === true) return null;
  if (row.revoked_at) return { reason: "ended", on: iso(row.revoked_at), by: (row.ended_by as MemberKeyEndedBy | null) ?? null };
  return { reason: "expired", on: iso(row.expires_at) };
}

export function memberKeyInUse(row: PresentedRow): MemberKeyInUse {
  return { id: String(row.id), name: String(row.name), madeAt: iso(row.created_at), endsAt: iso(row.expires_at) };
}

export function hashMemberKey(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function mintMemberSecret() {
  const token = `ctcg_member_${randomBytes(32).toString("base64url")}`;
  return { token, hash: hashMemberKey(token), prefix: token.slice(0, 19) };
}

const SUMMARY_COLUMNS = `id, name, key_prefix AS "keyPrefix", scope,
  created_at AS "createdAt", expires_at AS "expiresAt", revoked_at AS "revokedAt",
  to_char(last_used_on, 'YYYY-MM-DD') AS "lastUsedOn", ended_by AS "endedBy"`;

function summary(row: Record<string, unknown>): MemberKeySummary {
  return {
    id: String(row.id), name: String(row.name), keyPrefix: String(row.keyPrefix), scope: "price-read",
    createdAt: iso(row.createdAt), expiresAt: iso(row.expiresAt),
    revokedAt: row.revokedAt ? iso(row.revokedAt) : null,
    lastUsedOn: row.lastUsedOn ? String(row.lastUsedOn) : null,
    endedBy: (row.endedBy as MemberKeyEndedBy | null) ?? null,
  };
}

// Active keys first; the account surface explicitly labels its bounded history.
export async function listMemberKeys(userId: string): Promise<MemberKeySummary[]> {
  const result = await query(
    `SELECT ${SUMMARY_COLUMNS} FROM member_data_keys WHERE user_id = $1
     ORDER BY (revoked_at IS NULL AND expires_at > NOW()) DESC, created_at DESC, id DESC LIMIT 100`,
    [userId],
  );
  return result.rows.map(summary);
}

export async function createMemberKey(userId: string, name: string, days: number = MEMBER_KEY_DEFAULT_DAYS) {
  // Characters nobody sees, or that turn the words around them, would make the
  // question "End this key?" unreadable.
  if (typeof name !== "string" || !/[^\p{Default_Ignorable_Code_Point}\s\u2800]/u.test(name) || name.trim().length > 80
    || /[\p{Cc}\p{Zl}\p{Zp}\p{Bidi_Control}]/u.test(name)) {
    throw new MemberKeyError("Give the key a name of 1 to 80 characters, on one line.", 400);
  }
  // Pasting a key into the name box would show it on every page that lists it.
  if (/ctcg_[a-z]+_[\w-]{7}/.test(name)) {
    throw new MemberKeyError("That looks like a key. Give it a name instead, such as your agent's.", 400);
  }
  if (!isMemberKeyLifetime(days)) {
    throw new MemberKeyError(`A key can last ${MEMBER_KEY_LIFETIMES.join(", ")} days.`, 400);
  }
  return transaction(async (tx) => {
    // Serializes concurrent mints for this owner; the cap cannot race. NO KEY,
    // so that a read which counts this account's month never waits for it.
    const owner = await tx(`SELECT id FROM users WHERE id = $1 FOR NO KEY UPDATE`, [userId]);
    if (!owner.rows.length) throw new MemberKeyError("Sign in required.", 401);
    const active = await tx(
      `SELECT count(*) FILTER (WHERE revoked_at IS NULL AND expires_at > NOW())::int AS n,
              count(*) FILTER (WHERE created_at > NOW() - INTERVAL '24 hours')::int AS made_today
         FROM member_data_keys WHERE user_id = $1`, [userId],
    );
    if (Number(active.rows[0].made_today ?? 0) >= MEMBER_KEYS_PER_DAY) {
      throw new MemberKeyError(`You have made ${MEMBER_KEYS_PER_DAY} keys in the last 24 hours, the most in a day. Please try again tomorrow.`, 429);
    }
    const activeKeys = Number(active.rows[0].n);
    // Every plan allows at least the free cap (plans.test.ts), so the
    // entitlement is read only above it: below the free cap, minting is unchanged.
    if (activeKeys >= MEMBER_KEY_LIMIT) {
      const { entitlement } = await readAccountEntitlementInTransaction(tx, userId);
      if (activeKeys >= entitlement.maxActiveKeys) {
        throw new MemberKeyError(entitlement.planId === "free"
          ? `You have ${activeKeys} working keys, the most on the Free plan. End one first. cambridgetcg.com/membership shows what other plans allow.`
          : `You have ${activeKeys} working keys, the most your plan allows. End one first.`, 409);
      }
    }
    const secret = mintMemberSecret();
    // To the last second of its last day (UTC), so that "ends on 5 January" is
    // true for the whole of that day.
    const result = await tx(
      `INSERT INTO member_data_keys (user_id, key_hash, key_prefix, name, expires_at)
       VALUES ($1, $2, $3, $4, (date_trunc('day', NOW() AT TIME ZONE 'UTC') + make_interval(days => $5::int + 1, secs => -1)) AT TIME ZONE 'UTC')
       RETURNING ${SUMMARY_COLUMNS}`,
      [userId, secret.hash, secret.prefix, name.trim(), days],
    );
    const key = summary(result.rows[0]);
    // In the same transaction: no key without the mail that tells its owner.
    await scheduleEmail({
      userId, event: MEMBER_KEY_MADE_EVENT, data: { keyId: key.id },
      scheduledFor: new Date(), idempotencyKey: `${MEMBER_KEY_MADE_EVENT}:${key.id}`,
    }, tx);
    return { key, token: secret.token };
  });
}

/** Ends one of the owner's keys. One that is over already, ended or past its
 * last day, keeps the end it had. */
export async function revokeMemberKey(userId: string, keyId: string): Promise<MemberKeySummary | null> {
  if (!MEMBER_KEY_ID_RE.test(keyId)) throw new MemberKeyError("Invalid key ID.", 400);
  const live = "revoked_at IS NULL AND expires_at > NOW()";
  const result = await query(
    `UPDATE member_data_keys
        SET ended_by = CASE WHEN ${live} THEN 'owner' ELSE ended_by END,
            revoked_at = CASE WHEN ${live} THEN NOW() ELSE revoked_at END
      WHERE id = $1 AND user_id = $2 RETURNING ${SUMMARY_COLUMNS}`, [keyId, userId],
  );
  return result.rows.length ? summary(result.rows[0]) : null;
}

/** Ends every key of the owner's that still works; how many that was. It waits
 * for a key being made at that moment, so that one is ended too. */
export async function endAllMemberKeys(userId: string): Promise<number> {
  return transaction(async (tx) => {
    await tx(`SELECT id FROM users WHERE id = $1 FOR NO KEY UPDATE`, [userId]);
    const result = await tx(
      `UPDATE member_data_keys SET revoked_at = NOW(), ended_by = 'owner'
        WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > NOW() RETURNING id`, [userId],
    );
    return result.rows.length;
  });
}

interface PresentedKey { name: string; startsWith: string; endsAt: string }

export type EndPresentedKeyResult =
  | { ok: false; why: MemberKeyRefusal }
  /** "live": a look, nothing changed. "ended": this call ended it. */
  | { ok: true; state: "live" | "ended"; key: PresentedKey; otherLiveKeys: number }
  /** It had ended by itself, so there was nothing to end. Whoever finds an old
   * key learns nothing about the person's other ones. */
  | { ok: true; state: "expired"; key: PresentedKey }
  /** Unknown, or ended before: the same answer, and asking again is safe. */
  | { ok: true; state: "not_active" };

/**
 * Whoever holds a key can end that key, and only that key: over its limits,
 * uncounted, and without being told apart from a guess. Without `confirm` it
 * looks and writes nothing, because agents try a tool with {} to see what it
 * does.
 */
export async function endPresentedMemberKey(header: string | null, confirm: boolean): Promise<EndPresentedKeyResult> {
  const token = memberKeyFromHeader(header);
  if (!token) return { ok: false, why: memberKeyAbsent(header) };
  const hash = hashMemberKey(token);
  const result = await query(
    `WITH presented AS (${PRESENTED_MEMBER_KEY_SQL}), ended AS (
       UPDATE member_data_keys k SET revoked_at = NOW(), ended_by = 'holder'
         FROM presented p WHERE $2::boolean AND p.live AND k.id = p.id AND k.revoked_at IS NULL
       RETURNING k.id
     )
     SELECT p.name, p.expires_at, p.live, p.revoked_at, k.key_prefix,
       EXISTS (SELECT 1 FROM ended) AS ended_now,
       (SELECT count(*)::int FROM member_data_keys o
         WHERE o.user_id = p.user_id AND o.id <> p.id AND o.revoked_at IS NULL AND o.expires_at > NOW()) AS other_live
     FROM presented p JOIN member_data_keys k ON k.id = p.id`,
    [hash, confirm],
  );
  const row = result.rows[0];
  if (!row || row.revoked_at) return { ok: true, state: "not_active" };
  // Live when this call read it, but another call ended it first.
  if (row.live === true && confirm && row.ended_now !== true) return { ok: true, state: "not_active" };
  const key = { name: String(row.name), startsWith: String(row.key_prefix), endsAt: iso(row.expires_at) };
  if (row.live !== true) return { ok: true, state: "expired", key };
  return { ok: true, state: row.ended_now === true ? "ended" : "live", key, otherLiveKeys: Number(row.other_live ?? 0) };
}

export type MemberBearerResult =
  | { ok: true; actor: { userId: string }; key: MemberKeyInUse; remaining: number; resetSeconds: number }
  | { ok: false; status: 401; why: MemberKeyRefusal }
  | { ok: false; status: 429; resetSeconds: number };

/** No token in a URL, session fallback, agent credential, tier, or per-read tracking. */
export async function resolveMemberBearer(header: string | null): Promise<MemberBearerResult> {
  const token = memberKeyFromHeader(header);
  if (!token) return { ok: false, status: 401, why: memberKeyAbsent(header) };
  const result = await query(
    `WITH presented AS (
       ${PRESENTED_MEMBER_KEY_SQL}
     ), valid_key AS (
       SELECT id, user_id FROM presented WHERE live
     ), pruned AS (
       DELETE FROM member_data_rate_buckets WHERE (key_id, bucket_minute) IN (
         SELECT key_id, bucket_minute FROM member_data_rate_buckets
         WHERE bucket_minute < NOW() - interval '1 day'
           AND EXISTS (SELECT 1 FROM valid_key)
         ORDER BY bucket_minute LIMIT 100
       )
     ), consumed AS (
       INSERT INTO member_data_rate_buckets (key_id, bucket_minute, request_count)
       SELECT id, date_trunc('minute', NOW()), 1 FROM valid_key
       ON CONFLICT (key_id, bucket_minute) DO UPDATE
         SET request_count = LEAST(member_data_rate_buckets.request_count + 1, 31)
       RETURNING key_id, request_count
     ), stamped AS (
       ${stampMemberKeyUseSql(`(SELECT 1 FROM consumed WHERE request_count <= ${MEMBER_REQUESTS_PER_MINUTE})`)}
     )
     SELECT p.id, p.user_id, p.name, p.live, p.created_at, p.expires_at, p.revoked_at, p.ended_by, c.request_count,
       GREATEST(1, CEIL(EXTRACT(EPOCH FROM (date_trunc('minute', NOW()) + interval '1 minute' - NOW()))))::int AS reset_seconds
     FROM presented p LEFT JOIN consumed c ON c.key_id = p.id`,
    [hashMemberKey(token)],
  );
  const row = result.rows[0];
  const why = memberKeyRefusalOf(row);
  if (why) return { ok: false, status: 401, why };
  if (row.request_count > MEMBER_REQUESTS_PER_MINUTE) {
    return { ok: false, status: 429, resetSeconds: row.reset_seconds };
  }
  return {
    ok: true, actor: { userId: row.user_id }, key: memberKeyInUse(row),
    remaining: MEMBER_REQUESTS_PER_MINUTE - row.request_count,
    resetSeconds: row.reset_seconds,
  };
}
