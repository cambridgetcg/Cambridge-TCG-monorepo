import "server-only";
import { query } from "@/lib/db";

/** Signs the account out of every browser, this one included: each session
 * row is what a browser's cookie points at. Keys are separate, and stay. */
export async function endAllSessions(userId: string): Promise<number> {
  const result = await query(`DELETE FROM sessions WHERE user_id = $1 RETURNING user_id`, [userId]);
  return result.rows.length;
}
