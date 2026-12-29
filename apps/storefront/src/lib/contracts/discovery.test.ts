import { describe, expect, it, vi } from "vitest";
import { GET as getRooms } from "@/app/api/v1/rooms/route";
import { GET as getContract } from "@/app/api/v1/contracts/card-data/route";
import { GET as getSchema } from "@/app/spec/v1/[schema]/route";
import { GET as getOpenApi } from "@/app/api/openapi.json/route";
import { getPublicRoomDirectory } from "@/lib/rooms/directory";
import { PUBLIC_SCHEMAS } from "./schemas";
import { CARD_DATA_CONTRACT } from "./card-data";
import { discoveryResources, publicSitemap } from "@/lib/public-discovery";
import { IMAGE_REFERENCE_SCHEMA } from "@/lib/cards/image-reference";
import { CARD_NUMBER_IMAGE_REFERENCE_SCHEMA } from "@/lib/cards/card-number-image-reference";
import { SAME_LANGUAGE_IMAGE_REFERENCE_SCHEMA } from "@/lib/cards/same-language-image-reference";
import { MEMBER_KEY_EXPIRES_HEADER, MEMBER_KEY_REASON_CODES } from "@/lib/data-api/key-refusal";
import { MEMBER_KEY_PAGE } from "@/lib/data-api/posture";

vi.mock("server-only", () => ({}));

describe("public room and card contract discovery", () => {
  it("serves the same allowlisted rooms as the visitor map, without contributor context", async () => {
    const response = getRooms();
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.data).toEqual(getPublicRoomDirectory());
    expect(body.data.rooms).toHaveLength(8);
    expect(body.data.trails).toHaveLength(3);
    expect(JSON.stringify(body.data)).not.toMatch(/modulePaths|proposedCanonicalPath|editorialState|\/admin|\/Users\//);
    expect(body._meta.as_of).toBe("2026-09-29T00:00:00.000Z");
  });

  it("preserves identity scope, native units and source access rules in the contract", async () => {
    const body = await getContract().json();
    expect(body.data).toEqual(CARD_DATA_CONTRACT);
    expect(body.data.identity.example).toMatchObject({ raw_sku: "PK-SV2A-011-JP-V4K5", canonical_sku: "pkm-sv2a-011-ja-v4k5", scope: "syntax_only" });
    expect(body.data.prices.legacy_gbp).toMatchObject({ currency: "GBP", unit: "major" });
    expect(body.data.prices.native_observations.amount_type).toBe("positive decimal string");
    expect(body.data.prices.native_observations.access).toContain("member data key");
    expect(body.data).not.toHaveProperty("observations");
  });

  it("describes the implemented English reference without claiming exact printing or image rights", async () => {
    const { data } = await getContract().json();
    const reference = data.images.english_base_reference;
    expect(reference).toMatchObject({
      status: "implemented", games: ["op", "dbf"],
      relationship: "reference", scope: "syntax_only", reason: "english_base_reference",
      example: {
        requested_sku: "OP-OP01-001-JP-V11DZ", requested_canonical_sku: "op-op01-001-ja-v11dz",
        depicted_sku: "OP-OP01-001-EN", depicted_canonical_sku: "op-op01-001-en",
        relationship: "reference", scope: "syntax_only", reason: "english_base_reference",
      },
    });
    expect(reference.example_scope).toContain("no image row, catalog record or provider was queried");
    expect(data.images.rights).toContain("does not establish image rights");
    expect(data.images.planned_scope).toContain("remain planned");
    expect(data.schemas.image_reference).toEqual(IMAGE_REFERENCE_SCHEMA);
  });

  it.each(Object.entries(PUBLIC_SCHEMAS))("serves %s at its exact declared $id", async (name, schema) => {
    const url = new URL(schema.$id);
    expect(url.pathname).toBe(`/spec/v1/${name}`);
    const response = await getSchema(new Request(url), { params: Promise.resolve({ schema: name }) });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/schema+json");
    expect(await response.json()).toEqual(schema);
  });

  it("keeps practice card-number references separate from the existing base-SKU contract", async () => {
    const { data } = await getContract().json();
    expect(data.schemas.image_reference).toEqual(IMAGE_REFERENCE_SCHEMA);
    expect(data.schemas.card_number_image_reference).toEqual(CARD_NUMBER_IMAGE_REFERENCE_SCHEMA);
    expect(data.images.practice_card_number_reference.example).toMatchObject({
      requested_game: "op", requested_card_number: "ST01-001", depicted_sku: "OP-ST01-001-EN-P1",
      relationship: "reference", scope: "syntax_only", reason: "english_card_number_reference",
    });
    expect(data.images.practice_card_number_reference.example).not.toHaveProperty("requested_sku");
    const spec = await (await getOpenApi()).json();
    expect(spec.components.schemas.CardNumberImageReference).toEqual(CARD_NUMBER_IMAGE_REFERENCE_SCHEMA);
  });

  it.each(["__proto__", "constructor", "../../private", "Unknown.schema.json"])("rejects unlisted schema %s", async (name) => {
    const response = await getSchema(new Request("https://example.test/spec"), { params: Promise.resolve({ schema: name }) });
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "unknown_schema" });
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("connects contracts to OpenAPI, curated discovery and human references", async () => {
    const spec = await (await getOpenApi()).json();
    const resources = discoveryResources();
    for (const path of ["/api/v1/rooms", "/api/v1/contracts/card-data"]) {
      expect(spec.paths[path].get.security).toEqual([]);
      expect(resources.find((r) => r.path === path)).toMatchObject({ auth: "public", provenance: "static", contract: "envelope" });
    }
    expect(spec.components.schemas.Money).toEqual(PUBLIC_SCHEMAS["Money.schema.json"]);
    expect(spec.components.schemas.ImageReference).toEqual(PUBLIC_SCHEMAS["ImageReference.schema.json"]);
    expect(spec.components.schemas.MemberPriceObservation).toEqual(PUBLIC_SCHEMAS["MemberPriceObservation.schema.json"]);
    expect(spec.components.schemas.ResponseMeta).toEqual(PUBLIC_SCHEMAS["Meta.schema.json"]);
    expect(spec.paths["/spec/v1/{schema}"].get.parameters[0].schema.enum).toEqual(Object.keys(PUBLIC_SCHEMAS));
    const sitemap = publicSitemap();
    for (const path of ["/map", "/standards/card-data", "/guides/read-a-card"]) {
      expect(sitemap.some((entry) => entry.url === `https://cambridgetcg.com${path}`)).toBe(true);
    }
  });

  it("allows nullable English reference metadata in the universal schema without requiring it at sparse density", async () => {
    const spec = await (await getOpenApi()).json();
    const card = spec.components.schemas.UniversalCard.allOf[1];
    expect(card.properties.image_url).toMatchObject({ type: ["string", "null"], format: "uri" });
    expect(card.properties.image_attribution).toMatchObject({ type: ["string", "null"] });
    expect(card.properties.image_reference.anyOf).toEqual([
      { $ref: "#/components/schemas/ImageReference" }, { type: "null" },
    ]);
    expect(card.required ?? []).not.toContain("image_reference");
    expect(spec.components.schemas.ImageReference.properties.relationship).toEqual({ const: "reference" });
    expect(spec.components.schemas.ImageReference.properties.scope).toEqual({ const: "syntax_only" });
  });

  it("adds the same-language image as one nullable unit, leaving the English fields and ImageReference unchanged", async () => {
    const spec = await (await getOpenApi()).json();
    const card = spec.components.schemas.UniversalCard.allOf[1];
    expect(card.properties.image_same_language.anyOf).toEqual([
      expect.objectContaining({ type: "object", additionalProperties: false, required: ["url", "attribution", "language", "reference"] }),
      { type: "null" },
    ]);
    expect(card.properties.image_same_language.anyOf[0].properties.reference).toEqual({ $ref: "#/components/schemas/SameLanguageImageReference" });
    expect(card.required ?? []).not.toContain("image_same_language");
    expect(card.properties.image_url.description).toBe("Eligible self-hosted English reference image; nullable in normal/saturated density, omitted at sparse density. Carries attribution and image_reference together; never an exact-printing assertion.");
    expect(spec.components.schemas.ImageReference).toEqual(IMAGE_REFERENCE_SCHEMA);
    expect(spec.components.schemas.ImageReference.properties.reason).toEqual({ const: "english_base_reference" });
    expect(spec.components.schemas.SameLanguageImageReference).toEqual(SAME_LANGUAGE_IMAGE_REFERENCE_SCHEMA);
    const { data } = await getContract().json();
    expect(data.schemas.same_language_image_reference).toEqual(SAME_LANGUAGE_IMAGE_REFERENCE_SCHEMA);
    expect(data.images.same_language_reference.example).toMatchObject({ requested_sku: "OP-OP01-001-JP-V11DZ", depicted_sku: "OP-OP01-001-JA", language: "ja", reason: "same_language_base_reference" });
    expect(data.images.english_base_reference.representation).toContain("A same-language official image travels separately in image_same_language.");
    expect(PUBLIC_SCHEMAS["SameLanguageImageReference.schema.json"]).toBe(SAME_LANGUAGE_IMAGE_REFERENCE_SCHEMA);
  });

  it("documents Data Operations, Data MCP (2026-07-28), and scoped tool schemas in OpenAPI and curated discovery", async () => {
    const spec = await (await getOpenApi()).json();
    const resources = discoveryResources();

    expect(spec.paths["/api/v1/data/operations"].get.security).toEqual([]);
    expect(spec.paths["/api/v1/data/operations"].post.security).toEqual([{}, { MemberDataKey: [] }]);
    expect(spec.paths["/api/v1/data/operations"].post["x-max-request-bytes"]).toBe(65536);
    expect(spec.paths["/api/mcp/data"].post.security).toEqual([{}, { MemberDataKey: [] }]);
    expect(spec.paths["/api/mcp/data"].post.description).toContain("2026-07-28");
    expect(spec.paths["/api/mcp/data"].post.description).toContain("Separate from /api/mcp");
    expect(spec.paths["/api/v1/tools"].get.security).toEqual([]);
    expect(spec.paths["/api/v1/tools"].get.parameters.find((p: { name: string }) => p.name === "scope").schema.enum).toEqual(["public-get", "cards", "data"]);
    expect(spec.components.schemas.DataOperationRequest.properties.operation.enum).toEqual([
      "identity.resolve",
      "observations.read",
      "observations.explain",
      "datasets.list",
      "key.end",
    ]);
    expect(spec.components.schemas.DataOperationErrorResponse.required).toEqual(["error"]);

    // The key: where it is made, why it was refused, when it ends, and the search that needs none.
    expect(spec.components.securitySchemes.MemberDataKey["x-provisioning"]).toBe(MEMBER_KEY_PAGE);
    expect(spec.components.schemas.MemberKeyReasonCode.enum).toEqual(MEMBER_KEY_REASON_CODES);
    const reason = { $ref: "#/components/schemas/MemberKeyReasonCode" };
    expect(spec.components.schemas.DataOperationErrorResponse.properties.error.properties.reason_code).toMatchObject(reason);
    const memberPrices = spec.paths["/api/v1/member-prices"].get.responses;
    expect(memberPrices["401"].content["application/json"].schema.properties.reason_code).toEqual(reason);
    expect(Object.keys(memberPrices["200"].headers)).toEqual([MEMBER_KEY_EXPIRES_HEADER]);
    const names = spec.paths["/api/mcp/data"].post.parameters.find((p: { name: string }) => p.name === "Mcp-Name").schema.enum;
    expect(names).toEqual(["catalog.search", ...spec.components.schemas.DataOperationRequest.properties.operation.enum]);

    expect(resources.find((r) => r.id === "storefront.data.operations")).toMatchObject({
      path: "/api/v1/data/operations",
      methods: ["GET", "POST"],
      auth: "public",
      contract: "alternative",
    });
    expect(resources.find((r) => r.id === "storefront.mcp.data")).toMatchObject({
      path: "/api/mcp/data",
      methods: ["POST"],
      auth: "member-key",
      contract: "alternative",
    });
  });
});
