import { describe, expect, it } from "vitest";
import type { ValuatedCard } from "./types";
import { extractUniquePortfolioSkus, portfolioCsvCell, serializePortfolioCsv } from "./csv-export";

const sampleCard: ValuatedCard = {
  id: "pc-1",
  user_id: "user-1",
  sku: "OP-OP01-001-EN",
  card_name: "Roronoa Zoro, Pirate Hunter",
  card_number: "001",
  set_code: "OP01",
  set_name: "Romance Dawn",
  image_url: null,
  rarity: "L",
  condition: "NM",
  quantity: 2,
  acquisition_price: "12.50",
  acquired_at: "2026-10-01",
  notes: "=HYPERLINK(\"https://evil.example\")",
  created_at: "2026-10-01T00:00:00.000Z",
  updated_at: "2026-10-01T00:00:00.000Z",
  spot_price: 18.25,
  best_bid: null,
  market_price: 18.25,
  current_value: 36.5,
  total_cost: 25,
  pnl: 11.5,
  pnl_percent: 46,
};

describe("portfolio CSV export helpers", () => {
  it("guards spreadsheet formula triggers and quotes commas/quotes while keeping plain negative numbers numeric", () => {
    expect(portfolioCsvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(portfolioCsvCell("-1+cmd")).toBe("'-1+cmd");
    expect(portfolioCsvCell(" +123")).toBe("' +123");
    expect(portfolioCsvCell("-1.5")).toBe("-1.5");
    expect(portfolioCsvCell("a, \"b\"")).toBe("\"a, \"\"b\"\"\"");
  });

  it("serializes portfolio rows with formula-safe notes and trend values", () => {
    const csv = serializePortfolioCsv([sampleCard], {
      "OP-OP01-001-EN": { d7: 4.2, d30: -1.5 },
    });
    const [header, row] = csv.trim().split("\r\n");
    expect(header).toContain("sku,card_name,set_code");
    expect(row).toContain("OP-OP01-001-EN");
    expect(row).toContain("\"Roronoa Zoro, Pirate Hunter\"");
    expect(row).toContain("36.50,11.50,46.0,4.2,-1.5");
    expect(row).toContain("\"'=HYPERLINK(\"\"https://evil.example\"\")\"");
  });

  it("extracts deduplicated lowercase SKUs preserving first-seen order", () => {
    expect(
      extractUniquePortfolioSkus([
        { sku: "OP-OP01-001-EN" },
        { sku: "op-op01-001-en" },
        { sku: " op-op05-119-en " },
      ]),
    ).toEqual(["op-op01-001-en", "op-op05-119-en"]);
  });
});
