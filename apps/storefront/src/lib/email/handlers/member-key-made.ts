/**
 * "A key was made for your account": sent for every member data key.
 * createMemberKey queues it in the transaction that makes the key.
 *
 * It is there for someone who didn't make the key. So a key that is over by
 * the time this is sent still gets its mail: somebody could make a key, use it
 * and end it to hide it. Like the sign-in mail, it can't be switched off.
 *
 * member-key-ending.ts shares the reading and the sending below. Neither mail
 * holds the key, its first characters or its hash, so neither reads them.
 */

import { dbTimestamp } from "@cambridge-tcg/db/timestamp";
import { query } from "@/lib/db";
import { MEMBER_KEY_MADE_EVENT, type MemberKeyEndedBy } from "@/lib/datafeed/member-keys";
import { memberKeyDate } from "@/lib/datafeed/member-key-life";
import { registerQueueHandler, type QueueHandlerResult, type QueueRow } from "../queue";
import { escapeHtml, renderLayout } from "../layout";
import { sendEmail } from "../send";

/** The key as it is now, and whom to write to. Undefined once either is gone. */
export async function readKey(row: QueueRow) {
  const { rows } = await query(
    `SELECT k.name, k.created_at, k.expires_at, k.expires_at <= NOW() AS past_end, k.revoked_at, k.ended_by,
            to_char(k.last_used_on, 'YYYY-MM-DD') AS last_used_on,
            u.email, u.name AS person, u.memorial_at IS NOT NULL AS memorial
       FROM member_data_keys k JOIN users u ON u.id = k.user_id
      WHERE k.id = $1`,
    [row.data.keyId],
  );
  return rows[0];
}

/** The UTC day of a time the database gave us. */
export const day = (value: unknown) => memberKeyDate(dbTimestamp(value) ?? "");

/** What a person typed, fit for a subject line: one line, nothing that turns
 * the words around it, and no key that somebody pasted in as a name. */
export function typed(value: unknown): string {
  return String(value ?? "")
    .replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, " ")
    .replace(/\p{Bidi_Control}+/gu, "")
    .replace(/ctcg_[a-z]+_[\w-]+/g, "ctcg_…")
    .trim();
}

/** A paragraph, or a few lines of a label and its value. Plain text. */
type Part = string | [label: string, value: string][];

/** Sends the same words as HTML and as plain text. sendEmail can make the text
 * from the HTML, but then it is one long line without the button's address. */
export async function writeToOwner(
  key: { email: unknown; person: unknown },
  { subject, heading = subject, preheader, parts, button, why }: {
    subject: string;
    heading?: string;
    preheader: string;
    parts: Part[];
    button: { label: string; url: string };
    why: string;
  },
): Promise<QueueHandlerResult> {
  if (!key.email) return { kind: "failed", error: "user has no email" };
  const all: Part[] = [`Hi ${typed(key.person) || "there"},`, ...parts];
  const sent = await sendEmail({
    to: String(key.email),
    subject,
    html: renderLayout({
      preheader,
      heading,
      bodyHtml: all.map((part) => typeof part === "string"
        ? `<p style="margin:0 0 12px;">${escapeHtml(part)}</p>`
        : `<div style="background:#f3f0e9;border-radius:8px;padding:14px 16px;margin:16px 0;color:#201d18;word-break:break-word;">${
          part.map(([label, value]) => `${escapeHtml(label)}: <strong>${escapeHtml(value)}</strong>`).join("<br>")}</div>`,
      ).join("\n"),
      cta: button,
      footer: escapeHtml(why),
    }),
    text: [
      ...all.map((part) => typeof part === "string" ? part : part.map((line) => line.join(": ")).join("\n")),
      `${button.label}: ${button.url}`,
      why,
    ].join("\n\n"),
  });
  return sent.ok ? { kind: "sent", messageId: sent.messageId } : { kind: "failed", error: sent.error };
}

const ENDED_BY: Record<MemberKeyEndedBy, string> = {
  owner: ", from your account",
  holder: ", by whoever held it",
  staff: ", by our staff",
};

export async function handleMemberKeyMade(row: QueueRow): Promise<QueueHandlerResult> {
  const key = await readKey(row);
  if (!key) return { kind: "cancelled", reason: "the key or its account is gone" };

  const over = key.revoked_at ? `${day(key.revoked_at)}${ENDED_BY[key.ended_by as MemberKeyEndedBy] ?? ""}`
    : key.past_end ? `${day(key.expires_at)}, its end date`
      : null;
  return writeToOwner(key, {
    subject: "A key was made for your account",
    preheader: "If you made it, there’s nothing to do.",
    parts: [
      `A key was made for your Cambridge TCG account.${over ? " It no longer works." : ""}`,
      [
        ["Name", typed(key.name)],
        ["Made on", day(key.created_at)],
        over ? ["Ended on", over] : ["Ends on", day(key.expires_at)],
      ],
      over
        ? "While it worked, whoever held it, such as an AI agent, could read the price figures on your plan. It didn’t open your collection, orders, messages, address or payments."
        : "Whoever holds it, such as an AI agent you gave it to, can read the price figures on your plan. It doesn’t open your collection, orders, messages, address or payments.",
      "If you made it, there’s nothing to do.",
      `If you didn’t, someone else may be signed in to your account, where they could see all of that. On the page below, end ${
        over ? "any other key you don’t know" : "the key"}, then choose “Sign out everywhere”.`,
    ],
    button: { label: "See or end your keys", url: "https://cambridgetcg.com/account/data" },
    why: "You’re getting this because a key was made for your account. We send it for every key, so that you can spot one you didn’t make. Dates are in UTC.",
  });
}

registerQueueHandler(MEMBER_KEY_MADE_EVENT, handleMemberKeyMade);
