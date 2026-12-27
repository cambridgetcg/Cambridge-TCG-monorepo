// Enrich wishlist items with the cheapest eligible P2P ask still open.
// One query for the whole wishlist.

import { query } from "@/lib/db";

export interface WishlistItemLite {
  id: string;
  sku: string | null;
  max_price: string | null;
  condition_min: string;
}

export interface WishlistAvailability {
  wishlist_id: string;
  p2p_price: number | null;
  p2p_condition: string | null;
  p2p_qty: number;
  p2p_order_id: string | null;
  // Does that ask clear the user's max_price?
  matched: boolean;
}

const CONDITION_RANK: Record<string, number> = {
  NM: 5, LP: 4, MP: 3, HP: 2, DMG: 1,
};
function meetsCondition(candidate: string, min: string): boolean {
  const c = CONDITION_RANK[(candidate || "NM").toUpperCase()] ?? 0;
  const m = CONDITION_RANK[(min || "NM").toUpperCase()] ?? 5;
  return c >= m;
}

export async function enrichWishlist(items: WishlistItemLite[]): Promise<Map<string, WishlistAvailability>> {
  const out = new Map<string, WishlistAvailability>();
  const skus = [...new Set(items.map((i) => i.sku).filter((s): s is string => !!s))];
  if (skus.length === 0) return out;

  // One query for the cheapest open P2P ask per (sku, condition).
  const askRows = await query(
    `SELECT DISTINCT ON (sku, condition)
       id, sku, condition, price, (quantity - filled_quantity) AS remaining
     FROM market_orders o
     WHERE side = 'ask'
       AND status IN ('open', 'partially_filled')
       AND sku = ANY($1::text[])
       AND NOT EXISTS (
         SELECT 1 FROM trust_profiles suspended
          WHERE suspended.user_id = o.user_id
            AND suspended.is_suspended = TRUE
       )
     ORDER BY sku, condition, price ASC`,
    [skus],
  );
  const asksBySku = new Map<
    string,
    Array<{ id: string; condition: string; price: number; remaining: number }>
  >();
  for (const a of askRows.rows) {
    const arr = asksBySku.get(a.sku) ?? [];
    arr.push({
      id: a.id,
      condition: a.condition,
      price: parseFloat(a.price),
      remaining: parseInt(a.remaining, 10),
    });
    asksBySku.set(a.sku, arr);
  }

  for (const item of items) {
    const info: WishlistAvailability = {
      wishlist_id: item.id,
      p2p_price: null, p2p_condition: null, p2p_qty: 0, p2p_order_id: null,
      matched: false,
    };

    if (!item.sku) { out.set(item.id, info); continue; }

    const max = item.max_price != null ? parseFloat(item.max_price) : null;
    const conditionMin = (item.condition_min || "NM").toUpperCase();

    // Cheapest eligible P2P ask
    const asks = asksBySku.get(item.sku) ?? [];
    for (const a of asks) {
      if (a.remaining <= 0) continue;
      if (!meetsCondition(a.condition, conditionMin)) continue;
      if (!info.p2p_price || a.price < info.p2p_price) {
        info.p2p_price = a.price;
        info.p2p_condition = a.condition;
        info.p2p_qty = a.remaining;
        info.p2p_order_id = a.id;
      }
    }

    info.matched = info.p2p_price != null && (max == null || info.p2p_price <= max);

    out.set(item.id, info);
  }

  return out;
}
