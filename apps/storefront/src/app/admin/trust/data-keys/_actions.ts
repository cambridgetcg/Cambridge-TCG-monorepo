"use server";

/**
 * Data keys: what staff can do to a person's key is end it.
 *
 * Only a key that still works: one that is over keeps its own end, and who
 * made it. The agent keys of the Coverage Hunt game are another table, with
 * their own page (/admin/trust/agents).
 *
 * The reason goes to the staff log (admin_actions_log), with the key's id and
 * its owner. The key itself says only that staff ended it.
 */

import { adminAction, ActionInputError } from "@/lib/admin/actions";
import { sfQuery } from "@/lib/admin/db";

export async function adminEndDataKey(input: { id: string; owner_id: string; reason: string }) {
  return adminAction({
    action: "member_data_key.end",
    targetKind: "member_data_key",
    targetId: input.id,
    targetUserId: input.owner_id,
    reason: input.reason,
    revalidate: "/admin/trust/data-keys",
    run: async () => {
      if (!input.reason.trim()) {
        throw new ActionInputError("Reason required.");
      }
      // The owner is part of the match, so the log can't name anyone else.
      const r = await sfQuery<{ id: string }>(
        `UPDATE member_data_keys
            SET revoked_at = NOW(),
                ended_by = 'staff'
          WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL AND expires_at > NOW()
          RETURNING id::text`,
        [input.id, input.owner_id],
      );
      if (r.rows.length === 0) {
        throw new ActionInputError("Key not found, or it no longer works.");
      }
      return { id: input.id, action: "end_key" as const };
    },
  });
}
