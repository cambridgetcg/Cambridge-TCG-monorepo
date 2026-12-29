/**
 * "One of your keys ends on …": one mail before a member data key ends, queued
 * by the hourly sweep (lib/datafeed/member-key-reminders.ts). It is about the
 * person's own key, so like the sign-in mail it can't be switched off. That
 * also means sendEmail doesn't look for a memorial account; this does.
 */

import { MEMBER_KEY_ENDING_EVENT } from "@/lib/datafeed/member-key-reminders";
import { memberKeyDate } from "@/lib/datafeed/member-key-life";
import { registerQueueHandler, type QueueHandlerResult, type QueueRow } from "../queue";
import { A_KEY_IS, day, NAME, readKey, typed, writeToOwner } from "./member-key-made";

export async function handleMemberKeyEnding(row: QueueRow): Promise<QueueHandlerResult> {
  const key = await readKey(row);
  if (!key) return { kind: "cancelled", reason: "the key or its account is gone" };
  if (key.revoked_at) return { kind: "cancelled", reason: "the key was ended" };
  if (key.past_end) return { kind: "cancelled", reason: "the key reached its end date" };
  if (key.memorial) return { kind: "cancelled", reason: "memorial account" };

  const end = day(key.expires_at);
  // One button for everybody: that page makes a new key, and it is also where
  // someone who doesn't know this one can act.
  const button = { label: "See your keys", url: "https://cambridgetcg.com/account/data" };
  return writeToOwner(key, {
    subject: `One of your keys ends on ${end}`,
    preheader: "If nothing uses it any more, there’s nothing to do.",
    parts: [
      `A key on your Cambridge TCG account is about to end. ${A_KEY_IS}`,
      [
        [NAME, typed(key.name)],
        // A key from before we kept this day may have been used, and we can't know.
        ["Last used", key.last_used_on ? memberKeyDate(key.last_used_on) : "never, as far as we know"],
        ["Ends on", end],
      ],
      "If nothing uses it any more, there’s nothing to do. It ends by itself.",
      `If an agent or an app still uses it, press “${button.label}” on the computer your agent runs on. Make a new key there before this one ends, and put it where this one is now. If you already have as many keys as your plan allows, end this one first.`,
      `If you don’t know this key, someone else may be signed in to your account. Press “${button.label}”, choose “Sign out everywhere”, sign in again, and end every key you don’t know. If you’re not sure, write to contact@cambridgetcg.com.`,
    ],
    button,
    why: "You’re getting this because you have a key with us. We send one mail before each data key ends. Dates are in UTC.",
  });
}

registerQueueHandler(MEMBER_KEY_ENDING_EVENT, handleMemberKeyEnding);
