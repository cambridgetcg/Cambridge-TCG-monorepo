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

export const MEMBER_KEY_ENDING_EVENT = "member_key_ending";

/** The rest wait for the next hour; the soonest to end go first. */
const PER_RUN = 200;

/** memberKeyReminderDays for the life each key was given, as SQL. In hours, so
 * that a clock change can't move it. */
const LAST_DAYS = `CASE ${MEMBER_KEY_LIFETIMES.map((days) =>
  `WHEN k.expires_at - k.created_at <= INTERVAL '${days * 24} hours' THEN INTERVAL '${memberKeyReminderDays(days) * 24} hours'`,
).join(" ")} ELSE INTERVAL '168 hours' END`;

export type MemberKeyReminderSweep = { ranInWindow: false } | { ranInWindow: true; queued: number };

/** Runs in the maintenance cron's minute 23, like the other hourly sweeps. */
export async function runMemberKeyReminderSweep(now = new Date(), limit = PER_RUN): Promise<MemberKeyReminderSweep> {
  if (now.getUTCMinutes() !== 23) return { ranInWindow: false };
  const due = await query(
    `SELECT k.id, k.user_id
       FROM member_data_keys k JOIN users u ON u.id = k.user_id
      WHERE k.revoked_at IS NULL AND k.expires_at > NOW() AND k.expires_at <= NOW() + ${LAST_DAYS}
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
      scheduledFor: now,
      idempotencyKey: `${MEMBER_KEY_ENDING_EVENT}:${key.id}`,
    });
    if (!alreadyScheduled) queued += 1;
  }
  return { ranInWindow: true, queued };
}
