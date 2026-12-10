import { describe, expect, it, vi } from "vitest";
import { FALLBACK_RATES } from "@/lib/fx/rates";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prices/public-telemetry", async () => {
  const actual = await vi.importActual<typeof import("@/lib/prices/public-telemetry")>(
    "@/lib/prices/public-telemetry",
  );
  return {
    ...actual,
    readPublicMarketTelemetry: async () => ({
      generatedAt: "2026-12-10T12:00:00.000Z",
      catalogAvailable: true,
      totalObservedCards: 10326,
      observedGameCount: 2,
      registeredGameCount: 13,
      catalogGames: [
        { slug: "one-piece", code: "OP", name: "One Piece", cardCount: 3956, observed: true },
        { slug: "pokemon", code: "PKM", name: "Pokémon", cardCount: 6370, observed: true },
      ],
      fxRates: {
        base: "GBP" as const,
        rates: FALLBACK_RATES,
        source: "fallback" as const,
        as_of: "2026-05-14",
        fetched_at: "2026-05-14T00:00:00.000Z",
        is_fallback: true,
      },
      derivedStatus: "staged" as const,
      derivedReason: "Staged for test.",
      indices: [],
      premiums: [],
      pullSummary: {
        asOf: "2026-07-23",
        trackedGames: 13,
        publishersTotal: 8,
        publishersFull: 2,
        publishersPartial: 3,
        publishersNone: 3,
      },
      sources: actual.REGIONAL_SOURCE_POSTURE,
    }),
  };
});

import { GET } from "./route";

describe("GET /api/infographics/[slug]", () => {
  it("returns 404 JSON for unknown slugs", async () => {
    const res = await GET(new Request("https://cambridgetcg.com/api/infographics/nope"), {
      params: Promise.resolve({ slug: "nope" }),
    });
    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ error: "Unknown infographic slug" });
  });

  it("serves SVG with download headers across aspect ratios and themes", async () => {
    const res = await GET(
      new Request(
        "https://cambridgetcg.com/api/infographics/tcg-catalog-atlas?format=svg&aspect=4x5&theme=light&download=1",
      ),
      { params: Promise.resolve({ slug: "tcg-catalog-atlas" }) },
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("image/svg+xml");
    expect(res.headers.get("content-disposition")).toContain(
      "cambridgetcg-tcg-catalog-atlas-4x5-light.svg",
    );
    const body = await res.text();
    expect(body).toContain('viewBox="0 0 1080 1350"');
    expect(body).toContain("6,370 rows");
    expect(body).toContain("3,956 rows");
  });

  it("renders a real binary PNG via ImageResponse", async () => {
    const res = await GET(
      new Request(
        "https://cambridgetcg.com/api/infographics/pull-rate-transparency?format=png&aspect=16x9&theme=dark&download=1",
      ),
      { params: Promise.resolve({ slug: "pull-rate-transparency" }) },
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("image/png");
    expect(res.headers.get("content-disposition")).toContain(
      "cambridgetcg-pull-rate-transparency-16x9-dark.png",
    );
    const bytes = new Uint8Array(await res.arrayBuffer());
    // PNG magic signature: 89 50 4E 47
    expect(bytes[0]).toBe(0x89);
    expect(bytes[1]).toBe(0x50);
    expect(bytes[2]).toBe(0x4e);
    expect(bytes[3]).toBe(0x47);
  });
});
