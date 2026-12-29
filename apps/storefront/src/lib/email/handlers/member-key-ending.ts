/**
 * "Your key … ends on …": one mail before a member data key ends, queued by
 * the hourly sweep (lib/datafeed/member-key-reminders.ts). It is about the
 * person's own key, so like the sign-in mail it can't be switched off. That
 * also means sendEmail doesn't look for a memorial account; this does.
 */

import { memberKeyLink } from "@/lib/data-api/key-refusal";
import { MEMBER_KEY_ENDING_EVENT } from "@/lib/datafeed/member-key-reminders";
import { memberKeyDate } from "@/lib/datafeed/member-key-life";
import { registerQueueHandler, type QueueHandlerResult, type QueueRow } from "../queue";
import { day, readKey, typed, writeToOwner } from "./member-key-made";

export async function handleMemberKeyEnding(row: QueueRow): Promise<QueueHandlerResult> {
  const key = await readKey(row);
  if (!key) return { kind: "cancelled", reason: "the key or its account is gone" };
  if (key.revoked_at) return { kind: "cancelled", reason: "the key was ended" };
  if (key.past_end) return { kind: "cancelled", reason: "the key reached its end date" };
  if (key.memorial) return { kind: "cancelled", reason: "memorial account" };

  const name = typed(key.name);
  const end = day(key.expires_at);
  return writeToOwner(key, {
    subject: `Your key “${name}” ends on ${end}`,
    heading: `Your key ends on ${end}`,
    preheader: "If nothing uses it any more, there’s nothing to do.",
    parts: [
      "A key on your Cambridge TCG account is about to end.",
      [
        ["Name", name],
        // A key from before we kept this day may have been used, and we can't know.
        ["Last used", key.last_used_on ? memberKeyDate(key.last_used_on) : "never, as far as we know"],
        ["Ends on", end],
      ],
      "After that it stops working. If an agent or an app still uses it, make a new key and put it where this one is now.",
      "If nothing uses it any more, there’s nothing to do.",
    ],
    button: { label: "Make a new key", url: memberKeyLink(name) },
    why: "You’re getting this because you have a key with us. We send one mail before each key ends. Dates are in UTC.",
  });
}

registerQueueHandler(MEMBER_KEY_ENDING_EVENT, handleMemberKeyEnding);
