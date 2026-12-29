/**
 * The mail before a key ends, once for each key. Once an hour the maintenance
 * cron asks which keys are in their last days (memberKeyReminderDays), still
 * work and have had no such mail, and queues one for each. It goes by the
 * dates on the key, so keys made before this existed get theirs too.
 *
 * The row in email_queue is the record that a key had its mail. When it is
 * sent, the key is read again (lib/email/handlers/member-key-ending.ts).
 */
import "server-only";
import { query } from "@/lib/db";
import { scheduleEmail } from "@/lib/email/queue";
import { MEMBER_KEY_LIFETIMES, memberKeyReminderDays } from "./member-key-life";
import { MEMBER_KEY_MADE_EVENT } from "./member-keys";

export const MEMBER_KEY_ENDING_EVENT = "member_key_ending";

/** The rest wait for the next hour; the soonest to end go first. */
const PER_RUN = 200;

const utcDate = (time: string) => `(${time} AT TIME ZONE 'UTC')::date`;
/** memberKeyReminderDays for the life each key was given, as SQL, by the UTC
 * calendar: a week before means the same day of the week. */
const DAYS_BEFORE = `CASE ${MEMBER_KEY_LIFETIMES.map((days) =>
  `WHEN ${utcDate("k.expires_at")} - ${utcDate("k.created_at")} <= ${days} THEN ${memberKeyReminderDays(days)}`,
).join(" ")} ELSE 7 END`;

/** Nine in the morning, UTC, on the day it is due; at once if that has passed. */
function morningOf(now: Date): Date {
  return new Date(Math.max(now.getTime(), Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 9)));
}

export type MemberKeyReminderSweep = { ranInWindow: false } | { ranInWindow: true; queued: number };

/** Runs in the maintenance cron's minute 23, like the other hourly sweeps. */
export async function runMemberKeyReminderSweep(now = new Date(), limit = PER_RUN): Promise<MemberKeyReminderSweep> {
  if (now.getUTCMinutes() !== 23) return { ranInWindow: false };
  // The queue gives a mail up after three tries, a minute apart, and mail can
  // be down for longer. Six hours later both kinds of key mail are tried
  // again: this one while its key works (the handler drops it after that), the
  // one that says a key was made for a week.
  await query(
    `UPDATE email_queue SET status = 'pending', attempt_count = 0, scheduled_for = NOW()
      WHERE status = 'dead' AND last_attempt_at < NOW() - INTERVAL '6 hours'
        AND (event = '${MEMBER_KEY_ENDING_EVENT}' OR (event = '${MEMBER_KEY_MADE_EVENT}' AND created_at > NOW() - INTERVAL '7 days'))`,
  );
  const due = await query(
    `SELECT k.id, k.user_id
       FROM member_data_keys k JOIN users u ON u.id = k.user_id
      WHERE k.revoked_at IS NULL AND k.expires_at > NOW()
        AND ${utcDate("k.expires_at")} - ${utcDate("NOW()")} <= ${DAYS_BEFORE}
        AND u.memorial_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM email_queue q WHERE q.idempotency_key = '${MEMBER_KEY_ENDING_EVENT}:' || k.id)
      ORDER BY k.expires_at, k.id LIMIT $1`,
    [limit],
  );
  let queued = 0;
  for (const key of due.rows) {
    const { alreadyScheduled } = await scheduleEmail({
      userId: key.user_id,
      event: MEMBER_KEY_ENDING_EVENT,
      data: { keyId: key.id },
      scheduledFor: morningOf(now),
      idempotencyKey: `${MEMBER_KEY_ENDING_EVENT}:${key.id}`,
    });
    if (!alreadyScheduled) queued += 1;
  }
  return { ranInWindow: true, queued };
}
