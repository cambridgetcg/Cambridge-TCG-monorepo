import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ fetchCardDetailed: vi.fn(), getCardOrderBook: vi.fn() }));
vi.mock("@/lib/wholesale/client", () => ({ fetchCardDetailed: mocks.fetchCardDetailed }));
vi.mock("./db", () => ({ getCardOrderBook: mocks.getCardOrderBook }));
import { getUnifiedMarketView } from "./unified";

beforeEach(() => {
  mocks.getCardOrderBook.mockResolvedValue({
    sku: "OP-OP01-001-JP", card_name: null, image_url: null, best_bid: null, best_ask: null,
    bids: [{ price: "8.00", total_quantity: 1, order_count: 1 }], asks: [], trade_aggregates: [],
  });
});

it("keeps the order book in a catalogue outage and says the card could not be read", async () => {
  mocks.fetchCardDetailed.mockResolvedValue({ card: null, source: "unavailable", absence: null });
  expect(await getUnifiedMarketView("OP-OP01-001-JP")).toMatchObject({ card_name: null, catalog_unavailable: true, best_bid: 8 });
  mocks.fetchCardDetailed.mockResolvedValue({ card: null, source: "wholesale-db", absence: { reason: "unknown_sku", listings: [] } });
  expect(await getUnifiedMarketView("OP-OP01-001-JP")).toMatchObject({ card_name: null, catalog_unavailable: false });
});
