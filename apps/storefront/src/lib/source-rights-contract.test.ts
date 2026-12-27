import { describe, expect, it } from "vitest";
import { GET as getOpenApi } from "@/app/api/openapi.json/route";
import { EXAMPLES } from "@/lib/examples";
import { GUIDES } from "@/lib/guides";
import { MANIFEST } from "@/lib/manifest";
import {
  LEGACY_WHOLESALE_FIELD_PUBLICATION_ENABLED,
  withholdUnreviewedWholesaleFields,
} from "@/lib/public-wholesale-fields";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function manifestResource(id: string) {
  const resource = Object.values(MANIFEST.resources)
    .flat()
    .find((candidate) => candidate.id === id);
  if (!resource) throw new Error(`missing manifest resource ${id}`);
  return resource;
}

function manifestDescription(id: string): string {
  return manifestResource(id).description;
}

describe("public source-rights contracts", () => {
  it("keeps OpenAPI mixed price responses aligned with runtime NOASSERTION", async () => {
    const response = await getOpenApi();
    const spec = (await response.json()) as {
      paths: Record<
        string,
        {
          get: {
            description: string;
            responses: Record<
              string,
              {
                content?: Record<
                  string,
                  { schema: { $ref?: string } }
                >;
              }
            >;
          };
        }
      >;
    };

    expect(spec.paths["/api/v1/prices/games/{game}"].get.description)
      .toContain("NOASSERTION");
    expect(spec.paths["/api/v1/prices/games/{game}/sets/{set}"].get.description)
      .toContain("NOASSERTION");
    expect(spec.paths["/api/at/{date}/card/{sku}"].get.description)
      .toContain("does not reconstruct historical price or structural state");
    expect(spec.paths["/api/v1/federation/at/{date}/{hash}"].get.description)
      .toContain("requested date does not affect the hash");
    expect(spec.paths["/api/v1/datasets"].get.description)
      .toContain("paused paths are never advertised as downloads");
    expect(spec.paths["/api/v1/coverage"].get.description)
      .toContain("aggregate rights remain NOASSERTION");
    expect(spec.paths["/api/v1/coverage/history"].get.description)
      .toContain("explicit aggregate NOASSERTION");
    expect(spec.paths["/api/v1/coverage/history"].get.description)
      .toContain("not fetch timestamps");
    expect(
      spec.paths["/api/v1/coverage/history"].get.responses["200"].content?.[
        "application/json"
      ].schema.$ref,
    ).toBe("#/components/schemas/CoverageHistoryEnvelope");
    expect(spec.paths["/api/v1/sold-comps"].get.description)
      .toContain("no transaction database read");
  });

  it("does not advertise catalog-backed manifest resources as CC0 payloads", () => {
    for (const id of [
      "storefront.search.cards",
      "storefront.federation.identify_at",
      "storefront.buy_the_kingdom",
    ]) {
      expect(manifestDescription(id)).toContain("NOASSERTION");
    }
  });

  it("does not promise access to raw quarantine payloads", () => {
    const list = manifestDescription("wholesale.ingest_quarantine.list");
    const detail = manifestDescription("wholesale.ingest_quarantine.detail");

    expect(list).toContain("never returns raw_payload itself");
    expect(list).toContain("detail door is closed");
    expect(detail).toContain("HTTP 503");
    expect(detail).toContain("before authentication or database access");
    expect(detail).not.toContain("GET returns the row");
  });

  it("keeps public source inspectability free of operational text", async () => {
    for (const id of ["storefront.sources.json", "storefront.sources.detail"]) {
      const description = manifestDescription(id);
      expect(description).toContain("NOASSERTION");
      expect(description).toMatch(/notes|Run notes/);
      expect(description).toMatch(/withheld|not fetched or published/);
    }

    const response = await getOpenApi();
    const spec = (await response.json()) as {
      paths: Record<string, { get: { description: string } }>;
    };
    expect(spec.paths["/api/v1/sources/{id}"].get.description)
      .toContain("quarantine rows are not fetched or returned");
  });

  it("describes wholesale price routes as public status-only boundaries", () => {
    for (const id of ["wholesale.prices.list", "wholesale.prices.single"]) {
      const resource = manifestResource(id);
      expect(resource.description).toContain("HTTP 503");
      expect(resource.description).toContain("before authentication or database access");
      expect(resource.auth).toBe("public");
      expect(resource.provenance).toBe("static");
    }
  });

  it("does not describe structural federation hashes as price-dependent", () => {
    const current = manifestDescription("storefront.federation.identify");
    const dated = manifestDescription("storefront.federation.identify_at");

    expect(current).toContain("Price and capture-date inputs are fixed to null");
    expect(current).toContain("price-dependent scheme are not resolvable");
    expect(dated).toContain("does not reconstruct historical prices");
    expect(dated).toContain("requested date does not affect the hash");
  });

  it("tells guide and example readers to preserve rather than invent rights", () => {
    const firstRequest = GUIDES.find((guide) => guide.slug === "first-request");
    const citation = GUIDES.find((guide) => guide.slug === "cite-cambridge-tcg");
    const welcomeExample = EXAMPLES.find((example) => example.endpoint_id === "welcome");

    expect(JSON.stringify(firstRequest)).toContain("NOASSERTION");
    expect(JSON.stringify(citation)).toContain("absence means undeclared, not CC0");
    expect(JSON.stringify(citation)).not.toContain("Catalog and price data from Cambridge TCG (https://cambridgetcg.com) — CC0-1.0");
    expect(JSON.stringify(welcomeExample)).toContain("Absence means undeclared, not CC0");
  });

  // docs/decisions/2026-12-27-plans-and-held-cardrush-prices.md
  it("never tells an API reader that CardRush prices are shown on Cambridge pages", async () => {
    const spec = await (await getOpenApi()).json();
    expect(spec.info.description).toContain("CardRush prices are no longer collected or shown");
    expect(MANIFEST.description).toContain("CardRush prices are no longer shown");
    for (const text of [spec, MANIFEST, EXAMPLES, GUIDES].map((value) => JSON.stringify(value))) {
      expect(text).not.toMatch(/(?:TCGplayer and CardRush|CardRush and TCGplayer|CardRush)(?: prices)?(?: are)? display-only|CardRush prices appear/);
    }
    const sources = EXAMPLES.find((example) => example.endpoint_id === "sources")!;
    expect(sources.sample_response).toContain('"reviewed_uses": []');
    expect(sources.sample_response).toContain('"paused": { "uses": ["member-display"], "since": "2026-12-27"');
  });

  it("withholds legacy price and image sentinels instead of substituting zero", () => {
    const projected = withholdUnreviewedWholesaleFields({
      price_gbp: 1234.56,
      channel_price: 2345.67,
      image_url: "https://www.cardrush-op.jp/sentinel.jpg",
      sku: "sentinel",
    });

    expect(LEGACY_WHOLESALE_FIELD_PUBLICATION_ENABLED).toBe(false);
    expect(projected).toEqual({
      price_gbp: null,
      channel_price: null,
      image_url: null,
      sku: "sentinel",
    });
  });

  it("keeps public history routes free of legacy archive reads", () => {
    for (const file of [
      "src/app/api/v1/cards/[sku]/cardrush-history/route.ts",
      "../wholesale/src/app/api/v1/cardrush/history/[sku]/route.ts",
    ]) {
      const source = readFileSync(resolve(process.cwd(), file), "utf8");
      expect(source).not.toMatch(/priceArchive|price_archive|fetchCardrushHistory/);
      expect(source).toMatch(/503|SOURCE_UNAVAILABLE/);
    }
  });

  it("has no client call left for the withheld legacy series", () => {
    const client = readFileSync(resolve(process.cwd(), "src/lib/wholesale/client.ts"), "utf8");
    expect(client).not.toMatch(
      /cardrush\/history|tcgplayer\/(?:history|resolve)|prices\/movers|ingest-quarantine/i,
    );
    expect(client).not.toMatch(
      /fetch(?:CardrushHistory|TcgplayerHistory|TcgplayerResolve|Movers|Quarantine)\b/,
    );

    // The movers page says the view is withdrawn, and reads nothing to say it.
    const movers = readFileSync(
      resolve(process.cwd(), "src/app/prices/[game]/movers/page.tsx"),
      "utf8",
    );
    expect(movers).not.toMatch(/@\/lib\/(?:wholesale|db)\b|\bfetch\s*\(/);
  });

  it("keeps coverage scans on their column-limited database login", () => {
    const source = readFileSync(
      resolve(process.cwd(), "src/lib/wholesale/db-source.ts"),
      "utf8",
    );

    expect(source).toContain("process.env.WHOLESALE_COVERAGE_DATABASE_URL");
    expect(source).toContain("getCoveragePool().connect()");
    expect(source).not.toMatch(
      /WHOLESALE_COVERAGE_DATABASE_URL\s*\|\|\s*process\.env\.WHOLESALE_DATABASE_URL/,
    );
  });

  it("keeps the agent ladder status-only without a participant read", () => {
    const source = readFileSync(
      resolve(process.cwd(), "src/app/leaderboards/agents/page.tsx"),
      "utf8",
    );
    expect(source).not.toContain("@/lib/db");
    expect(source).not.toMatch(/\bquery\s*\(/);
    expect(source).not.toContain("next/script");
    expect(source).not.toContain("application/ld+json");
    expect(source).not.toContain("components/site/JsonLd");
    expect(source).toContain('dynamic = "force-dynamic"');
    expect(source).toContain("No agent handle, display name, model tag, operator identity");
  });
});
