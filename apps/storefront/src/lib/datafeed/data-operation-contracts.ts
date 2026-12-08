import { MEMBER_PRICE_OBSERVATION_SCHEMA } from "@cambridge-tcg/data-spec";
import { SKU_IDENTITY_SCHEMA } from "@cambridge-tcg/sku";

export const DATA_OPERATION_VERSION = "ctcg.data-operations/v1";
export const DATA_OPERATION_PATH = "/api/v1/data/operations";

const text = { type: "string", minLength: 1, maxLength: 1024 };
const nullableText = { anyOf: [text, { type: "null" }] };
const id = { type: "string", pattern: "^[1-9][0-9]{0,17}$" };
const filter = {
  type: "string",
  minLength: 1,
  maxLength: 160,
  pattern: "^[a-zA-Z0-9][a-zA-Z0-9._-]*$",
};
const object = (
  properties: Record<string, unknown>,
  required = Object.keys(properties),
) => ({
  type: "object",
  additionalProperties: false,
  properties,
  required,
});
const boundedText = {
  type: "string",
  minLength: 1,
  maxLength: 160,
  pattern: "^[^\\u0000-\\u001f\\u007f]+$",
};
const memberObservation = {
  ...MEMBER_PRICE_OBSERVATION_SCHEMA,
  $id: undefined,
  $schema: undefined,
};
const strings = { type: "array", maxItems: 1000, items: text };
const pausedNotice = {
  anyOf: [
    object({
      source: text,
      uses: strings,
      since: text,
    }),
    { type: "null" },
  ],
};

export const PROVIDER_IDENTITY_RESOLUTION_SCHEMA = object({
  status: { enum: ["exact", "ambiguous", "unmapped"] },
  printing: {
    anyOf: [
      object({
        canonicalSku: text,
        game: text,
        setCode: text,
        cardNumber: text,
        language: text,
        variant: nullableText,
      }),
      { type: "null" },
    ],
  },
  candidates: {
    type: "array",
    maxItems: 50,
    items: object({
      canonicalSku: text,
      confidence: text,
    }),
  },
  reasons: strings,
});

const response = (name: string, data: Record<string, unknown>) =>
  object({
    schemaVersion: { const: DATA_OPERATION_VERSION },
    operation: { const: name },
    availability: { enum: ["available", "absent", "withheld", "unavailable"] },
    freshness: {
      enum: ["fresh", "stale", "unknown"],
      description:
        "For returned price observations, stale means any source timestamp is older than 24 hours at freshnessEvaluatedAt, including historical reads. Empty, invalid or future source times yield unknown. This is not feed health or coverage; identity and dataset metadata remain unknown.",
    },
    complete: { type: "boolean" },
    data,
  });

export interface DataOperationDefinition {
  name: string;
  title: string;
  description: string;
  authority: "public" | "member-price-read";
  sourceUse: "public-identity" | "public-metadata" | "member-api";
  inputSchema: Record<string, unknown>;
  outputSchema: Record<string, unknown>;
  domainEffects: "none";
  operationalEffects: readonly string[];
  example: Record<string, unknown>;
}

/** The same schemas drive request validation, response validation and tool discovery. */
export const DATA_OPERATION_DEFINITIONS: readonly DataOperationDefinition[] = [
  {
    name: "identity.resolve",
    title: "Resolve a card",
    description:
      "Resolve a supplied SKU or source product. Syntax and mirror matches are not proof of an exact printing; reviewed mappings preserve ambiguity.",
    authority: "public",
    sourceUse: "public-identity",
    domainEffects: "none",
    operationalEffects: [],
    inputSchema: {
      oneOf: [
        object({ sku: boundedText }),
        object({ source: filter, sourceProductId: boundedText }),
      ],
    },
    outputSchema: response(
      "identity.resolve",
      object({
        lookup: { enum: ["sku", "provider"] },
        syntax: {
          anyOf: [
            { ...SKU_IDENTITY_SCHEMA, $id: undefined, $schema: undefined },
            { type: "null" },
          ],
        },
        mappingStatus: {
          enum: ["syntax-only", "exact", "ambiguous", "unmapped", "invalid"],
        },
        resolution: {
          anyOf: [PROVIDER_IDENTITY_RESOLUTION_SCHEMA, { type: "null" }],
        },
        mirror: {
          anyOf: [
            object({ status: text, storedSku: nullableText }),
            { type: "null" },
          ],
        },
        reasons: strings,
      }),
    ),
    example: { sku: "op-op01-001-en" },
  },
  {
    name: "observations.read",
    title: "Read prices",
    description:
      "Read a bounded page of permitted native price observations using an account-owned member price-read bearer. Display-only sources (CardRush, TCGplayer) and paused API uses (such as Cardmarket while API export is paused) are refused with explicit status rather than returned as empty success. Estimates and aggregates are not individual sales.",
    authority: "member-price-read",
    sourceUse: "member-api",
    domainEffects: "none",
    operationalEffects: ["member-key rate-limit bucket"],
    inputSchema: {
      ...object(
        {
          source: { enum: ["cardmarket", "scryfall", "cardrush", "tcgplayer"] },
          sourceProductId: boundedText,
          game: filter,
          set: filter,
          sku: filter,
          metric: filter,
          q: {
            type: "string",
            minLength: 1,
            maxLength: 120,
            pattern: "^[^\\u0000-\\u001f\\u007f]+$",
          },
          mode: { enum: ["current", "history"] },
          limit: { type: "integer", minimum: 1, maximum: 500 },
          cursor: {
            type: "string",
            maxLength: 4096,
            pattern: "^[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+$",
          },
        },
        [],
      ),
      dependentRequired: { sourceProductId: ["source"] },
    },
    outputSchema: response(
      "observations.read",
      object({
        observations: { type: "array", maxItems: 500, items: memberObservation },
        count: { type: "integer", minimum: 0, maximum: 500 },
        total: { type: "integer", minimum: 0 },
        nextCursor: nullableText,
        watermark: nullableText,
        asOf: nullableText,
        reason: nullableText,
        paused: pausedNotice,
        freshnessEvaluatedAt: { type: "string", format: "date-time" },
      }),
    ),
    example: { game: "one-piece", limit: 10 },
  },
  {
    name: "observations.explain",
    title: "Explain a price",
    description:
      "Inspect one currently eligible observation's source, mapping and price meaning. Superseded, display-only, or paused-export records are not exposed through this operation.",
    authority: "member-price-read",
    sourceUse: "member-api",
    domainEffects: "none",
    operationalEffects: ["member-key rate-limit bucket"],
    inputSchema: object({ id }),
    outputSchema: response(
      "observations.explain",
      object({
        observation: { anyOf: [memberObservation, { type: "null" }] },
        kind: { const: "source-aggregate" },
        explanations: strings,
        reason: nullableText,
        paused: pausedNotice,
        freshnessEvaluatedAt: { type: "string", format: "date-time" },
      }),
    ),
    example: { id: "1" },
  },
  {
    name: "datasets.list",
    title: "Find datasets",
    description:
      "Discover authored dataset metadata and access paths. This does not fetch dataset rows or grant their reuse rights.",
    authority: "public",
    sourceUse: "public-metadata",
    domainEffects: "none",
    operationalEffects: [],
    inputSchema: object({ id: filter }, []),
    outputSchema: response(
      "datasets.list",
      object({
        metadataLicense: { const: "CC0-1.0" },
        recordsLicense: {
          const: "Source-specific; metadata licensing does not license records.",
        },
        datasets: {
          type: "array",
          maxItems: 100,
          items: object({
            id: text,
            name: text,
            availability: { enum: ["available", "paused", "conditional"] },
            access: { enum: ["public", "member"] },
            license: text,
            recordsPublished: { type: "boolean" },
            distributions: {
              type: "array",
              maxItems: 20,
              items: object({ kind: text, url: text, label: text }),
            },
          }),
        },
      }),
    ),
    example: {},
  },
];

export function listDataOperations(): readonly DataOperationDefinition[] {
  return DATA_OPERATION_DEFINITIONS;
}
