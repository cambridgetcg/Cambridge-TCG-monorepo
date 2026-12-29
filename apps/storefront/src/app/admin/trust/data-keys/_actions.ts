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
 *
 * The privacy notice promises that entry, so the key ends and the entry is
 * written in one transaction. adminAction, which other staff actions use, logs
 * afterwards and goes on when that fails.
 */

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";
import { writeAdminAction } from "@/lib/admin/governance-log";
import { transaction } from "@/lib/db";

/** Throws when the database fails: both things were done then, or neither. */
export async function adminEndDataKey(input: { id: string; owner_id: string; reason: string }): Promise<ActionResult<{ id: string }>> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Not authorized", code: "unauthorized" };
  if (!input.reason.trim()) return { ok: false, error: "Reason required.", code: "validation" };
  const ended = await transaction(async (tx) => {
    // The owner is part of the match, so the log can't name anyone else.
    const key = await tx(
      `UPDATE member_data_keys
          SET revoked_at = NOW(),
              ended_by = 'staff'
        WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL AND expires_at > NOW()
        RETURNING id`,
      [input.id, input.owner_id],
    );
    if (key.rows.length === 0) return false;
    await writeAdminAction({
      actorId: admin.id,
      actorLabel: admin.email,
      targetUserId: input.owner_id,
      targetKind: "member_data_key",
      targetId: input.id,
      action: "member_data_key.end",
      reason: input.reason,
    }, tx);
    return true;
  });
  if (!ended) return { ok: false, error: "Key not found, or it no longer works.", code: "validation" };
  revalidatePath("/admin/trust/data-keys");
  return { ok: true, data: { id: input.id } };
}
