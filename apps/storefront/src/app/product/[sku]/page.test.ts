import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ fetchCardDetailed: vi.fn() }));
vi.mock("@/lib/wholesale/client", () => ({ fetchCardDetailed: mocks.fetchCardDetailed, fetchPrices: vi.fn(), cardAltText: () => "" }));
vi.mock("@/lib/market/unified", () => ({ getUnifiedMarketView: async () => null }));
vi.mock("@/lib/db", () => ({ query: vi.fn() }));
vi.mock("@/lib/ui", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/ui")>()), Audience: () => null, Provenance: () => "[record date]" }));
vi.mock("@/components/product/CardEvidence", () => ({ default: () => null }));
vi.mock("@/components/product/CollectorWitnessPanel", () => ({ default: () => null }));
vi.mock("@/components/product/AnsweringRhyme", () => ({ default: () => null }));
vi.mock("@/components/product/AddToPortfolio", () => ({ default: () => null }));
import ProductPage, { generateMetadata } from "./page";

const title = async (sku: string) => (await generateMetadata({ params: Promise.resolve({ sku }) })).title;
const open = (sku: string) => ProductPage({ params: Promise.resolve({ sku }) }).then(() => null, (error: Error & { digest?: string }) => error.digest ?? error.message);

beforeEach(() => { mocks.fetchCardDetailed.mockReset(); });

describe("/product/[sku]", () => {
  it("sends a plain SKU to the one address its card has", async () => {
    mocks.fetchCardDetailed.mockResolvedValue({ source: "wholesale-db", absence: null, card: { sku: "OP-OP01-001-JP-V11L1" } });
    expect(await open("op-op01-001-ja")).toContain(";/product/OP-OP01-001-JP-V11L1;307;");
  });

  it("is a 404 for a missing card and an error, not a 404, when the catalogue cannot be read", async () => {
    mocks.fetchCardDetailed.mockResolvedValue({ source: "wholesale-db", card: null, absence: { reason: "none_plain", listings: [] } });
    expect(await open("op-op01-077-ja")).toContain("404");
    expect(await title("op-op01-077-ja")).toBe("Card Not Found — Cambridge TCG");
    mocks.fetchCardDetailed.mockResolvedValue({ source: "unavailable", card: null, absence: null });
    expect(await open("op-op01-077-ja")).toBe("Card catalogue temporarily unavailable");
    expect(await title("op-op01-077-ja")).toBe("Card Reference — Cambridge TCG");
  });

  it("says the price is withheld and why, and does not date it with the card's record", async () => {
    mocks.fetchCardDetailed.mockResolvedValue({ source: "wholesale-db", absence: null, card: {
      sku: "OP-OP01-001-JP", card_number: "OP01-001", name: "Zoro", name_en: "Zoro", rarity: "L", set_code: null, set_name: null,
      image_url: null, price_gbp: null, channel_price: null, updated_at: "2026-07-11T22:02:28.000Z",
    } });
    const html = renderToStaticMarkup(await ProductPage({ params: Promise.resolve({ sku: "OP-OP01-001-JP" }) }));
    const price = html.slice(html.indexOf("Reference price"));
    expect(price).toContain("Withheld");
    expect(price).toContain("source permissions are unverified");
    expect(price).not.toMatch(/published data point|Unavailable|\[record date\]/);
    expect(html).toContain("[record date]");
  });
});
