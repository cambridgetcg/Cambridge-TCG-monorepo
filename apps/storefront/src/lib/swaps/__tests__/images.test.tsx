import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import SwapDetailPage from "@/app/account/swaps/[id]/page";
import { GET } from "@/app/api/swaps/[id]/route";
import { wsQuery } from "@/lib/admin/db";
import { query } from "@/lib/db";
import { catalogSnapshotsForSkus } from "../catalog";

vi.mock("@/lib/auth", () => ({ auth: async () => ({ user: { id: "me" } }) }));
vi.mock("@/lib/db", () => ({ query: vi.fn(), transaction: vi.fn() }));
vi.mock("@/lib/admin/db", () => ({ wsQuery: vi.fn() }));
vi.mock("@/lib/ui", async (original) => ({ ...(await original<typeof import("@/lib/ui")>()), Provenance: () => null, WhyLink: () => null }));
vi.mock("@/app/account/swaps/[id]/SwapActions", () => ({ default: () => null }));

const ID = "123e4567-e89b-42d3-a456-426614174000";
const elsewhere = "https://another-shop.example/listing.jpg";
const listingCopy = "https://jp-op-photos.s3.us-east-1.amazonaws.com/hires/OP01/OP-OP01-001-JP.jpg";
const swap = { id: ID, proposer_id: "me", recipient_id: "other", status: "accepted", cash_delta_pence: 125, note: "As agreed", created_at: "2026-08-01T00:00:00Z" };
const item = (id: string, snapshot_image_url: string) =>
  ({ id, sku: `sku-${id}`, side: "proposer", condition: "LP", quantity: 2, snapshot_name: `Card ${id}`, snapshot_image_url, snapshot_indicative_price_pence: 400 });
const stored = [item("a", elsewhere), item("b", listingCopy)];
const params = () => ({ params: Promise.resolve({ id: ID }) });

beforeEach(() => {
  vi.mocked(query).mockReset().mockImplementation((async (sql: string) => ({
    rows: sql.includes("FROM swap_proposal_items") ? stored : sql.includes("FROM swap_proposals s") ? [swap] : [],
  })) as never);
});

describe("pictures in a swap", () => {
  it("passes on only pictures the market pages would show, and leaves the stored terms alone", async () => {
    const before = JSON.stringify(stored);
    const body = await (await GET(new Request("https://cambridgetcg.com/x"), params())).json();
    expect(body.items).toEqual([{ ...stored[0], snapshot_image_url: null }, stored[1]]);
    expect(body.swap).toEqual(swap);
    expect(JSON.stringify(stored)).toBe(before);
    expect(vi.mocked(query).mock.calls.every(([sql]) => /^\s*SELECT/.test(sql))).toBe(true);
  });

  it("shows a blank or a labelled picture on the swap page, never an unexplained one", async () => {
    const html = renderToStaticMarkup(await SwapDetailPage(params()));
    expect(html).toContain("Card a");
    expect(html).not.toContain(elsewhere);
    expect(html.match(/<img [^>]*>/g)).toEqual([expect.stringMatching(/alt="CardRush listing photo · printing not verified"/)]);
  });

  it("saves no picture address from another site in a new swap", async () => {
    vi.mocked(wsQuery).mockResolvedValue({ rows: [
      { sku: "a", name: "A", name_en: null, image_url: elsewhere }, { sku: "b", name: "B", name_en: null, image_url: listingCopy },
    ] } as never);
    const found = await catalogSnapshotsForSkus(["a", "b"]);
    expect([found.get("a"), found.get("b")]).toEqual([{ name: "A", imageUrl: null }, { name: "B", imageUrl: listingCopy }]);
  });
});
