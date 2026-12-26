// Kept out of _actions.ts on purpose: every export of a "use server" file can
// be called from outside, and only the page needs this read.

import { wsQuery } from "@/lib/admin/db";

/**
 * Read the wholesale runtime's channel-pricing load status. Surfaces
 * fallback-to-defaults state to the admin UI banner. Reads through
 * wsQuery to verify DB connectivity; the wholesale-side getLoadStatus()
 * is in-process to that app and not accessible from admin, so we
 * approximate by checking that all 8 expected channels are present.
 */
export async function getLoadStatusSafe(): Promise<{
  source: "db" | "fallback-defaults";
  lastError: { message: string } | null;
}> {
  const EXPECTED = [
    "wholesale", "shopify", "cambridgetcg", "ebay",
    "cardmarket", "tradein-cash", "tradein-credit",
  ];
  try {
    const r = await wsQuery<{ channel: string }>(
      `SELECT channel FROM channel_pricing WHERE active = true`,
    );
    const present = new Set(r.rows.map((x) => x.channel));
    const missing = EXPECTED.filter((c) => !present.has(c));
    if (missing.length > 0) {
      return {
        source: "fallback-defaults",
        lastError: { message: `Missing channels in DB: ${missing.join(", ")}. Run drizzle/0010_seed_channel_pricing.sql.` },
      };
    }
    return { source: "db", lastError: null };
  } catch (err) {
    return {
      source: "fallback-defaults",
      lastError: { message: err instanceof Error ? err.message : String(err) },
    };
  }
}
