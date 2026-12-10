import type { ValuatedCard } from "./types";

const FORMULA_TRIGGER = /^[\s\x00-\x1f]*[=+@-]/;
const PLAIN_SIGNED_NUMBER = /^-?\d+(?:\.\d+)?$/;

export function portfolioCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const raw = String(value);
  if (PLAIN_SIGNED_NUMBER.test(raw)) return raw;
  const safe = FORMULA_TRIGGER.test(raw) ? `'${raw}` : raw;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

const HEADERS = [
  "sku",
  "card_name",
  "set_code",
  "set_name",
  "card_number",
  "rarity",
  "condition",
  "quantity",
  "unit_cost",
  "total_cost",
  "unit_value",
  "current_value",
  "pnl",
  "pnl_percent",
  "trend_7d_percent",
  "trend_30d_percent",
  "notes",
] as const;

export function serializePortfolioCsv(
  cards: readonly ValuatedCard[],
  trends: Record<string, { d7: number | null; d30: number | null }> = {},
): string {
  const lines = [HEADERS.join(",")];
  for (const card of cards) {
    const t = trends[card.sku];
    const row = [
      card.sku,
      card.card_name,
      card.set_code,
      card.set_name,
      card.card_number,
      card.rarity,
      card.condition,
      card.quantity,
      card.acquisition_price,
      card.total_cost != null ? card.total_cost.toFixed(2) : "",
      card.market_price != null ? card.market_price.toFixed(2) : "",
      card.current_value.toFixed(2),
      card.pnl != null ? card.pnl.toFixed(2) : "",
      card.pnl_percent != null ? card.pnl_percent.toFixed(1) : "",
      t?.d7 != null ? t.d7.toFixed(1) : "",
      t?.d30 != null ? t.d30.toFixed(1) : "",
      card.notes,
    ];
    lines.push(row.map(portfolioCsvCell).join(","));
  }
  return `${lines.join("\r\n")}\r\n`;
}

export function extractUniquePortfolioSkus(cards: readonly Pick<ValuatedCard, "sku">[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const card of cards) {
    const sku = card.sku.trim().toLowerCase();
    if (!sku || seen.has(sku)) continue;
    seen.add(sku);
    out.push(sku);
  }
  return out;
}
