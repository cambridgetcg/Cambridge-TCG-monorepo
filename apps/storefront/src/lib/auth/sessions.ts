import "server-only";
import { transaction } from "@/lib/db";

/** Signs the account out of every browser, this one included: each session
 * row is what a browser's cookie points at. A sign-in link that was mailed and
 * not used yet goes too, or whoever saw that mail could still come in. Keys are
 * separate, and stay. */
export async function endAllSessions(userId: string): Promise<number> {
  return transaction(async (tx) => {
    await tx(`DELETE FROM verification_tokens WHERE lower(identifier) = (SELECT lower(email) FROM users WHERE id = $1)`, [userId]);
    const result = await tx(`DELETE FROM sessions WHERE user_id = $1 RETURNING user_id`, [userId]);
    return result.rows.length;
  });
}
