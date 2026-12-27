import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const wholesale = vi.hoisted(() => ({ fetchGames: vi.fn(), fetchSets: vi.fn(), fetchPrices: vi.fn() }));
vi.mock("@/lib/wholesale/client", () => wholesale);
vi.mock("@/components/catalog/CatalogFilters", () => ({ default: () => null }));
vi.mock("@/components/catalog/SetSidebar", () => ({ default: () => null }));
vi.mock("@/components/catalog/CardGrid", () => ({ default: () => null }));
vi.mock("@/components/catalog/Pagination", () => ({ default: () => null }));

import CatalogPage from "./page";

const open = async () => renderToStaticMarkup(await CatalogPage({ searchParams: Promise.resolve({ q: "zoro" }) }));

beforeEach(() => {
  wholesale.fetchGames.mockResolvedValue([]);
});

describe("/catalog", () => {
  it("says the catalogue cannot be read in an outage, and counts cards only when it can", async () => {
    wholesale.fetchPrices.mockResolvedValue({ count: 0, total: 0, channel: "", items: [], source: "unavailable" });
    const outage = await open();
    expect(outage).toContain("Catalog rows are temporarily unreachable");
    expect(outage).not.toContain("Showing");

    wholesale.fetchPrices.mockResolvedValue({ count: 0, total: 0, channel: "", items: [], source: "wholesale-db" });
    const empty = await open();
    expect(empty).toContain("Showing 0 of 0 cards");
    expect(empty).not.toContain("temporarily unreachable");
  });
});
