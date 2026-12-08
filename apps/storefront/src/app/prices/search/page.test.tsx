import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  fetchGames: vi.fn(),
  searchEverything: vi.fn(),
}));

vi.mock("@/lib/wholesale/client", () => ({
  fetchGames: mocks.fetchGames,
}));
vi.mock("@/lib/search/everything", () => ({
  searchEverything: mocks.searchEverything,
}));
vi.mock("@/lib/ui", async () => {
  const actual = await vi.importActual<typeof import("@/lib/ui")>("@/lib/ui");
  return {
    ...actual,
    Provenance: ({ kind, at }: { kind: string; at?: string | null }) => (
      <span data-provenance={`${kind}|${at ?? ""}`} />
    ),
  };
});

import PriceSearchPage from "./page";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.fetchGames.mockResolvedValue([
    { code: "op", slug: "one-piece", name: "One Piece" },
  ]);
});

describe("/prices/search server component", () => {
  it("calls shared searchEverything() directly with zero self-HTTP fetch and bridges resolved cards to member prices", async () => {
    mocks.searchEverything.mockResolvedValue({
      ok: true,
      gameCode: "op",
      data: {
        input: { game: "one-piece", q: "OP01-001", lang: null },
        lookup: { limit: 50, truncated: false },
        matches: [],
        summary: {
          count: 1,
          best_confidence: "exact",
          distinct_set_number_buckets: 1,
          ambiguous: false,
        },
        folded_sku: "op-op01-001-en",
        everything: {
          card: {
            sku: "op-op01-001-en",
            game: "op",
            set_code: "OP01",
            card_number: "001",
            lang: "en",
            variant: null,
            name: "Roronoa Zoro",
            name_en: "Roronoa Zoro",
            name_translations: null,
            image_url: null,
            rarity: "L",
            set_name: "Romance Dawn",
          },
          prices_today: {
            snapshot_date: null,
            rows: [],
            agreement: null,
            note: "Withheld.",
          },
          history: [],
          siblings: [],
          reference_price: {
            reference_price_gbp: null,
            provenance: "no publishable sources",
            is_offer: false,
          },
        },
        composition: { composer_call: "ok" },
      },
      sources: ["wholesale-rds.cards", "ctcg-storefront"],
      source_license: ["proprietary", "proprietary"],
      retrieved_at: "2026-12-08T12:00:00.000Z",
      freshness_seconds: 300,
    });

    const markup = renderToStaticMarkup(
      await PriceSearchPage({
        searchParams: Promise.resolve({ game: "one-piece", q: "OP01-001" }),
      }),
    );

    expect(mocks.searchEverything).toHaveBeenCalledWith({
      game: "one-piece",
      q: "OP01-001",
      lang: "",
    });
    expect(markup).toContain("Roronoa Zoro");
    expect(markup).toContain("op-op01-001-en");
    expect(markup).toContain("/prices?game=one-piece&amp;sku=op-op01-001-en");
    expect(markup).toContain("/product/op-op01-001-en");
    expect(markup).toContain("/standards/validator?sku=op-op01-001-en");
  });

  it("shows explicit validation message on INVALID_INPUT instead of generic outage text", async () => {
    mocks.searchEverything.mockResolvedValue({
      ok: false,
      error: {
        code: "INVALID_INPUT",
        message: "Choose a registered public game that agrees with the supplied SKU.",
      },
    });

    const markup = renderToStaticMarkup(
      await PriceSearchPage({
        searchParams: Promise.resolve({ game: "bad-game", q: "OP01-001" }),
      }),
    );

    expect(markup).toContain("Choose a registered public game that agrees with the supplied SKU.");
    expect(markup).not.toContain("Card search is unavailable right now");
  });
});
