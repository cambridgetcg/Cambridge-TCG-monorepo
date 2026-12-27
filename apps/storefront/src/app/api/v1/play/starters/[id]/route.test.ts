import { describe, expect, it, vi } from "vitest";
import { getStarterDeck } from "@/lib/play/starter-decks";
import { resolveStarter, type ResolvedStarter } from "@/lib/play/starter-resolve";
import { GET } from "./route";

vi.mock("@/lib/play/starter-resolve", () => ({ resolveStarter: vi.fn() }));

const mockResolveStarter = vi.mocked(resolveStarter);

describe("GET /api/v1/play/starters/[id] rights boundary", () => {
  it("does not relicense resolved catalog fields as CC0", async () => {
    const deck = getStarterDeck("st-01-red-luffy");
    expect(deck).not.toBeNull();

    mockResolveStarter.mockResolvedValueOnce({
      deck: deck!,
      leader: {
        card_number: deck!.leader_card_number,
        quantity: 1,
        role: "leader",
        resolved: true,
        sku: "op-st01-001-en",
        name: "Upstream leader name",
        image_url: "https://upstream.example/leader.jpg",
        image_attribution: null,
        image_reference: null,
        rarity: "L",
        set_code: "ST01",
        effect_text: null,
        text_attribution: null,
        artist: null,
      },
      cards: [],
      catalog_unavailable: true,
    });

    const response = await GET(
      new Request("https://cambridgetcg.example/api/v1/play/starters/st-01-red-luffy"),
      { params: Promise.resolve({ id: "st-01-red-luffy" }) },
    );
    const body = await response.json();

    expect(body._meta.sources).toEqual(["ctcg-derived", "wholesale-rds.cards"]);
    expect(body._meta.source_license).toEqual(["cc0", "proprietary"]);
    expect(body._meta.license).toBe("NOASSERTION");
    expect(body.data.catalog_unavailable).toBe(true);
  });

  it("lets caches keep the deck, but not an answer cut short by an outage", async () => {
    const leader = { resolved: true } as ResolvedStarter["leader"];
    const cacheControl = async (catalog_unavailable: boolean) => {
      mockResolveStarter.mockResolvedValueOnce({ deck: getStarterDeck("st-01-red-luffy")!, leader, cards: [], catalog_unavailable });
      const response = await GET(new Request("https://cambridgetcg.example"), { params: Promise.resolve({ id: "st-01-red-luffy" }) });
      return response.headers.get("cache-control");
    };
    expect(await cacheControl(false)).toContain("max-age=3600");
    expect(await cacheControl(true)).toBe("no-store");
  });
});
