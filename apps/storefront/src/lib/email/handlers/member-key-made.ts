/**
 * "A key was made for your account": sent for every member data key.
 * createMemberKey queues it in the transaction that makes the key.
 *
 * It is there for someone who didn't make the key. So a key that is over by
 * the time this is sent still gets its mail: somebody could make a key, use it
 * and end it to hide it. Like the sign-in mail, it can't be switched off.
 *
 * member-key-ending.ts shares the reading, the sending and the words that both
 * need. Neither mail holds the key, its first characters or its hash, so
 * neither reads them.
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

/** What a person typed, fit to repeat in a mail: one line, nothing that turns
 * the words around it, no key that somebody pasted in as a name, and no web
 * address, because a mail app makes a link of one. Of those two only the start
 * is left: “ctcg_…”, “https:…”, “shop.…”. */
export function typed(value: unknown): string {
  return String(value ?? "")
    .replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, " ")
    .replace(/\p{Bidi_Control}+/gu, "")
    .replace(/ctcg_[a-z]+_[\w-]+/g, "ctcg_…")
    .replace(/:\/\/\S*/g, ":…")
    .replace(/(?<=\S)\.\p{L}{2}\S*/gu, ".…")
    .trim();
}

/** Whoever made the key chose its name, and could use it to speak to the owner
 * in our place. So the label says whose words they are. */
export const NAME = "Name, as whoever made it typed it";
export const A_KEY_IS = "A key is a long code that lets an app or an AI agent read our price figures on your plan.";

/** What to do about a key you don't know. Signing everyone out comes first:
 * someone who is still signed in can make another key. */
const strangersKey = (button: string) => [
  `1. Press “${button}” below, and on that page choose “Sign out everywhere”. That signs them out too.`,
  "2. Sign in again, come back to that page, and end every key you don’t know.",
  "If you’re not sure, write to contact@cambridgetcg.com.",
];

/** A paragraph, or a few lines of a label and its value. Plain text. */
type Part = string | [label: string, value: string][];

/** The address to write to is a link: not every mail app makes one of it. */
const CONTACT = "contact@cambridgetcg.com";
const withLink = (paragraph: string) => escapeHtml(paragraph).replace(
  CONTACT, `<a href="mailto:${CONTACT}" style="color:#86661c;word-break:break-word;">${CONTACT}</a>`,
);

/** Sends the same words as HTML and as plain text. sendEmail can make the text
 * from the HTML, but then it is one long line without the button's address. */
export async function writeToOwner(
  key: { email: unknown; person: unknown },
  { subject, preheader, parts, button, why }: {
    subject: string;
    preheader: string;
    parts: Part[];
    button: { label: string; url: string };
    why: string;
  },
): Promise<QueueHandlerResult> {
  if (!key.email) return { kind: "failed", error: "user has no email" };
  const person = typed(key.person);
  // A name that had to be cut is no way to greet anyone.
  const all: Part[] = [`Hi ${person && !person.includes("…") ? person : "there"},`, ...parts];
  const sent = await sendEmail({
    to: String(key.email),
    subject,
    html: renderLayout({
      preheader,
      heading: subject,
      bodyHtml: all.map((part) => typeof part === "string"
        ? `<p style="margin:0 0 12px;">${withLink(part)}</p>`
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
  const button = { label: "See or end your keys", url: "https://cambridgetcg.com/account/data" };
  return writeToOwner(key, {
    subject: "A key was made for your account",
    preheader: "If you made it, there’s nothing to do.",
    parts: [
      `A key was made for your Cambridge TCG account${over ? ", and it no longer works" : ""}. ${A_KEY_IS}`,
      [
        [NAME, typed(key.name)],
        ["Made on", day(key.created_at)],
        over ? ["Ended on", over] : ["Ends on", day(key.expires_at)],
      ],
      "If you made it, there’s nothing to do.",
      `If you didn’t, someone else may be signed in to your account. The key itself ${over ? "didn’t" : "doesn’t"} open your collection, orders, messages, address or payments, but whoever is signed in can see them.`,
      ...strangersKey(button.label),
    ],
    button,
    why: "You’re getting this because a key was made for your account. We send it for every data key, so that you can spot one you didn’t make. Dates are in UTC.",
  });
}

registerQueueHandler(MEMBER_KEY_MADE_EVENT, handleMemberKeyMade);
