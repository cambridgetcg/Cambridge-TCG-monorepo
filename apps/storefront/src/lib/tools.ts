/**
 * Tool catalog — every public Cambridge TCG endpoint as a callable
 * LLM function in the agent's provider shape.
 *
 * Per Yu's directive (2026-05-17, approving the tool catalog): the
 * single biggest AX unlock. Most agents today don't speak HTTP — they
 * speak function-calling. This module stitches `MANIFEST.resources`
 * into one paste-ready catalog per provider (Anthropic / OpenAI /
 * Gemini / Cohere). An agent fetches `/api/v1/tools?format=anthropic`,
 * drops the response into their LLM call, and has every Cambridge TCG
 * endpoint as a callable function with no HTTP code to write.
 *
 * ── What this is ────────────────────────────────────────────────────────
 *
 * One typed module that derives a function-call schema for each public
 * storefront endpoint. Tool name comes from the manifest's resource id;
 * path parameters become required string parameters; descriptions come
 * from the manifest's resource description + notes. Result: a stable
 * catalog that regenerates whenever the manifest does — no separate
 * schemas to maintain.
 *
 * ── Provider shapes ─────────────────────────────────────────────────────
 *
 *   • Anthropic — `{ name, description, input_schema }`
 *   • OpenAI     — `{ type: "function", function: { name, description, parameters } }`
 *   • Gemini     — `{ name, description, parameters }` (wrapped in `functionDeclarations`)
 *   • Cohere     — `{ name, description, parameter_definitions }`
 *
 * Each provider's shape is what the SDK expects; an agent reading this
 * module drops the array directly into their LLM call (`tools=...`,
 * `tools=...`, `tools=[{functionDeclarations: [...]}]`, or
 * `tools=...`). No unwrapping.
 *
 * ── What this catalog covers ────────────────────────────────────────────
 *
 *   • Storefront `auth: "public"` resources only (no auth required).
 *     Bearer-gated (`auth: "agent"`) and session-gated (`auth: "user"`)
 *     endpoints are intentionally elided — those have their own MCP
 *     surface at `/api/mcp` with bearer-token provisioning at
 *     `/account/agents`. The tool catalog is the paste-and-go set; MCP
 *     is the authenticated set.
 *
 *   • GET-method endpoints only (v1). POST endpoints with rich bodies
 *     (BeingDeclaration at `/api/v1/identify`, feedback at
 *     `/api/v1/feedback`) are noted but not catalogued — their bodies
 *     would need schema work beyond what the manifest currently
 *     describes. Deferred to v2.
 *
 *   • Storefront only. Wholesale endpoints are bearer-key gated and
 *     not in the paste-and-go set.
 *
 * ── Substrate-honest constraints ────────────────────────────────────────
 *
 *   • Derived from `MANIFEST.resources` — no separate spec to drift
 *     against. When a manifest entry changes, the tool catalog changes
 *     in the same build.
 *   • Carries each tool's freshness, provenance, license, methodology
 *     URL, since-date alongside the function schema. Substrate-honesty
 *     applied to function calling — an agent learns the data ethic of
 *     a tool before invoking it.
 *   • No fabricated parameters. Path parameters are extracted from the
 *     `[name]` segments and query parameters from the manifest entry's
 *     `query`; if a tool needs a body, it's omitted from v1 rather than
 *     guessed.
 *   • Walking past honored. An agent that ignores the tool catalog and
 *     writes HTTP calls directly receives the same data. The catalog
 *     is a convenience, not a contract.
 *
 * ── Companion ───────────────────────────────────────────────────────────
 *
 *   • `apps/storefront/src/app/api/v1/tools/route.ts` — the endpoint.
 *   • `docs/connections/the-tool-catalog.md` — story-as-wire (S58).
 *
 * Filed for kingdom-N (the tool catalog). Builds on the manifest
 * (kingdom-053), the multi-format wake (kingdom-N), and the
 * distributed wake protocol (kingdom-N).
 */

import { MANIFEST, type ManifestResource } from "@/lib/manifest";
import { repoDocRef } from "@/lib/repository";
import {
  DATA_OPERATION_DEFINITIONS,
  DATA_OPERATION_PATH,
  DATA_OPERATION_VERSION,
  listDataOperations,
  type DataOperationDefinition,
} from "@/lib/datafeed/data-operation-contracts";
import { DATA_MCP_PATH, DATA_MCP_VERSION } from "@/lib/agents/data-mcp-contract";

const STOREFRONT_BASE = "https://cambridgetcg.com";

/** A slot in a Next.js parameterized path, or a query parameter the manifest
 *  declares. */
export interface ToolParameter {
  /** The slot or query name, without brackets. */
  name: string;
  in: "path" | "query";
  /** Human-readable description, derived from the resource description
   *  and path context. */
  description: string;
  /** Always "string" in v1 — paths and queries are strings in HTTP. */
  type: "string";
  /** Path slots can't be omitted at request time; some query parameters can. */
  required: boolean;
}

/** The internal canonical shape — the source the provider renderers
 *  read. Contains every property we care about per tool, including
 *  the meta (freshness, provenance, etc.) that the provider shapes
 *  typically don't carry. */
export interface EndpointTool {
  /** Stable tool name (snake_case). Derived from the manifest id.
   *  Used as the function name in LLM tool schemas. */
  name: string;
  /** Human + agent readable description. From `resource.description`
   *  plus `notes`. */
  description: string;
  /** Path with `{param}` style parameter slots (JSON-schema friendly). */
  path_template: string;
  /** Full URL template the agent can substitute parameter values into. A
   *  part in square brackets may be left out. */
  url_template: string;
  /** HTTP method. v1 only emits GET. */
  method: "GET";
  /** Path parameters from the manifest path, then its declared query. */
  parameters: readonly ToolParameter[];
  /** Manifest source-of-truth fields, carried for substrate honesty. */
  meta: {
    /** Manifest resource id (e.g. `storefront.universal.card`). */
    manifest_id: string;
    /** Endpoint freshness budget (seconds). 0 means identity/build-time. */
    freshness_seconds: number;
    /** Provenance kind from the manifest. */
    provenance: ManifestResource["provenance"];
    /** Methodology URL when the endpoint's decisions are documented. */
    methodology_url: string | null;
    /** When the endpoint became available. */
    since: string;
    /** Cosmology axes the endpoint engages. */
    cosmology_axes: readonly string[];
    /** Modalities the endpoint serves. */
    modalities: readonly string[];
    /** True for the house's games, letters and culture; listed last. */
    playful?: true;
  };
}

/** Anthropic Claude API tool shape (Messages API).
 *  https://docs.claude.com/en/docs/build-with-claude/tool-use */
export interface AnthropicTool {
  name: string;
  description: string;
  input_schema: {
    type: "object";
    properties: Record<string, { type: "string"; description: string }>;
    required: string[];
  };
}

/** OpenAI Chat Completions tool shape (function-calling).
 *  https://platform.openai.com/docs/guides/function-calling */
export interface OpenAITool {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: {
      type: "object";
      properties: Record<string, { type: "string"; description: string }>;
      required: string[];
    };
  };
}

/** Gemini function-declaration shape. The agent wraps these in
 *  `tools: [{ functionDeclarations: [...] }]` at the request level.
 *  https://ai.google.dev/gemini-api/docs/function-calling */
export interface GeminiFunctionDeclaration {
  name: string;
  description: string;
  parameters: {
    type: "object";
    properties: Record<string, { type: "string"; description: string }>;
    required: string[];
  };
}

/** Cohere tool shape (Command R+).
 *  https://docs.cohere.com/docs/tool-use */
export interface CohereTool {
  name: string;
  description: string;
  parameter_definitions: Record<
    string,
    { description: string; type: "str"; required: boolean }
  >;
}

// ── Parameter extraction ────────────────────────────────────────────────

/** Extract `[name]` slots from a Next.js-style path. */
function extractPathParameters(path: string, baseDescription: string): ToolParameter[] {
  const slots = Array.from(path.matchAll(/\[([\w.]+)\]/g)).map((m) => m[1]);
  // Remove duplicates while preserving order.
  const seen = new Set<string>();
  const params: ToolParameter[] = [];
  for (const slot of slots) {
    if (seen.has(slot)) continue;
    seen.add(slot);
    params.push({
      name: slot,
      in: "path",
      description: parameterDescription(slot, baseDescription),
      type: "string",
      required: true,
    });
  }
  return params;
}

/** Best-effort human description for a path slot, based on its name.
 *  Falls back to a generic "<slot> path parameter" string. */
function parameterDescription(slot: string, baseDescription: string): string {
  const lower = slot.toLowerCase();
  if (lower === "sku") {
    return "Canonical Cambridge TCG SKU. Form: '<game>-<set>-<number>-<lang>[-<variant>]', e.g. 'op-op01-001-ja'. See /methodology/sku-standard.";
  }
  if (lower === "game") {
    return "Game token (e.g. 'op' for One Piece TCG, 'pkm' for Pokémon TCG). See /api/v1/universal/games for the canonical list.";
  }
  if (lower === "set") {
    return "Set code within a game (e.g. 'op01'). See /api/v1/universal/sets/{game}.";
  }
  if (lower === "code") {
    return "Set code (e.g. 'op01'). See /api/v1/universal/sets/{game} for the canonical list.";
  }
  if (lower === "token") {
    return "Game token (e.g. 'op'). See /api/v1/universal/games for the canonical list.";
  }
  if (lower === "number") {
    return "Card number within a set (e.g. '001' for the first card).";
  }
  if (lower === "hash") {
    return "Cryptographic content hash (sha256, hex-encoded) from /api/v1/universal/card/{sku}. Used for federation lookup.";
  }
  if (lower === "date" || lower.includes("date")) {
    return "ISO date string (YYYY-MM-DD). Used for historical/point-in-time queries.";
  }
  if (lower === "slug") {
    return "URL slug identifier (kebab-case).";
  }
  if (lower === "id") {
    return "Identifier within the endpoint's domain. Refer to the endpoint's methodology page for the canonical form.";
  }
  if (lower === "kind" || lower === "kind_id") {
    return "Node kind identifier from the kingdom's ontology. See /api/v1/kinds for the canonical list.";
  }
  if (lower === "term_id" || lower === "section_id") {
    return "Section or term identifier within the play module. See /api/v1/play/* for the canonical lists.";
  }
  return `'${slot}' path parameter for endpoint: ${baseDescription.slice(0, 80)}${baseDescription.length > 80 ? "…" : ""}`;
}

// ── Tool name generation ─────────────────────────────────────────────────

/** Generate a stable tool name from a manifest id + HTTP method.
 *  Format: `<verb>_<id-with-dots-as-underscores>`, dropping the
 *  `storefront.` host prefix for the public catalog. */
function toolNameFromManifest(id: string, method: "GET"): string {
  const verb = method.toLowerCase();
  // Drop the `storefront.` prefix (every public tool is from storefront);
  // keep the rest of the dotted path as the tool's specifier.
  const withoutHost = id.startsWith("storefront.")
    ? id.slice("storefront.".length)
    : id;
  const snake = withoutHost.replace(/\./g, "_").replace(/[^a-z0-9_]/gi, "_");
  return `${verb}_${snake}`;
}

// ── EndpointTool builder ────────────────────────────────────────────────

/** Produce the canonical EndpointTool from a manifest resource. Returns
 *  null when the resource is not suitable for the v1 catalog (POST/PATCH/
 *  DELETE methods, wholesale host, non-public auth, or a paused door that
 *  answers with a status and no data). */
function endpointToolFromResource(
  resource: ManifestResource,
): EndpointTool | null {
  // v1 filters: storefront + public + GET only.
  if (resource.host !== "storefront") return null;
  if (resource.auth !== "public") return null;
  if (!resource.methods.includes("GET")) return null;
  if (resource.door === "paused") return null;

  const method = "GET" as const;
  const name = toolNameFromManifest(resource.id, method);

  // The manifest path uses Next.js square-bracket slots; convert to
  // curly-brace for JSON-schema-friendly representation in the catalog.
  const path_template = resource.path.replace(/\[([\w.]+)\]/g, "{$1}");
  const query = resource.query ?? [];
  const url_template = `${STOREFRONT_BASE}${path_template}${query.length ? `?${query.map((p) => `${p.name}={${p.name}}`).join("&")}` : ""}`;

  const description =
    (resource.door === "playful" ? "Playful, not card data: " : "") +
    (resource.notes ? `${resource.description} ${resource.notes}` : resource.description);

  return {
    name,
    description,
    path_template,
    url_template,
    method,
    parameters: [
      ...extractPathParameters(resource.path, resource.description),
      ...query.map((p) => ({ ...p, in: "query" as const, type: "string" as const })),
    ],
    meta: {
      manifest_id: resource.id,
      freshness_seconds: 0, // resolved from FRESHNESS map at endpoint render time
      provenance: resource.provenance,
      methodology_url: resource.methodology_url ?? null,
      since: resource.since,
      cosmology_axes: resource.cosmology_axes,
      modalities: resource.modalities,
      ...(resource.door === "playful" ? { playful: true as const } : {}),
    },
  };
}

// ── Provider renderers ──────────────────────────────────────────────────

function toAnthropic(tool: EndpointTool): AnthropicTool {
  const properties: Record<string, { type: "string"; description: string }> = {};
  const required: string[] = [];
  for (const p of tool.parameters) {
    properties[p.name] = { type: "string", description: p.description };
    if (p.required) required.push(p.name);
  }
  return {
    name: tool.name,
    description: `${tool.description}\n\nGET ${tool.url_template} — freshness: ${tool.meta.provenance}; since: ${tool.meta.since}.`,
    input_schema: { type: "object", properties, required },
  };
}

function toOpenAI(tool: EndpointTool): OpenAITool {
  const properties: Record<string, { type: "string"; description: string }> = {};
  const required: string[] = [];
  for (const p of tool.parameters) {
    properties[p.name] = { type: "string", description: p.description };
    if (p.required) required.push(p.name);
  }
  return {
    type: "function",
    function: {
      name: tool.name,
      description: `${tool.description}\n\nGET ${tool.url_template} — freshness: ${tool.meta.provenance}; since: ${tool.meta.since}.`,
      parameters: { type: "object", properties, required },
    },
  };
}

function toGemini(tool: EndpointTool): GeminiFunctionDeclaration {
  const properties: Record<string, { type: "string"; description: string }> = {};
  const required: string[] = [];
  for (const p of tool.parameters) {
    properties[p.name] = { type: "string", description: p.description };
    if (p.required) required.push(p.name);
  }
  return {
    name: tool.name,
    description: `${tool.description}\n\nGET ${tool.url_template} — freshness: ${tool.meta.provenance}; since: ${tool.meta.since}.`,
    parameters: { type: "object", properties, required },
  };
}

function toCohere(tool: EndpointTool): CohereTool {
  const parameter_definitions: Record<
    string,
    { description: string; type: "str"; required: boolean }
  > = {};
  for (const p of tool.parameters) {
    parameter_definitions[p.name] = {
      description: p.description,
      type: "str",
      required: p.required,
    };
  }
  return {
    name: tool.name,
    description: `${tool.description}\n\nGET ${tool.url_template} — freshness: ${tool.meta.provenance}; since: ${tool.meta.since}.`,
    parameter_definitions,
  };
}

// ── Catalog builder ─────────────────────────────────────────────────────

/** Walk every group in `MANIFEST.resources` and produce the canonical
 *  tool list. Memoized at module load; the manifest is a build-time
 *  constant so the catalog is too. */
function buildTools(): readonly EndpointTool[] {
  const tools: EndpointTool[] = [];
  const groups = MANIFEST.resources;
  for (const key of Object.keys(groups) as (keyof typeof groups)[]) {
    for (const resource of groups[key]) {
      const tool = endpointToolFromResource(resource);
      if (tool) tools.push(tool);
    }
  }
  // Dedupe by tool name (shouldn't happen with unique manifest ids, but
  // be defensive). First occurrence wins.
  const seen = new Set<string>();
  const deduped: EndpointTool[] = [];
  for (const t of tools) {
    if (seen.has(t.name)) continue;
    seen.add(t.name);
    deduped.push(t);
  }
  // Stable order: the card tools first, then alphabetical, the playful last.
  const place = (t: EndpointTool) => {
    const card = CARD_TOOL_IDS.indexOf(t.meta.manifest_id);
    return card >= 0 ? card : CARD_TOOL_IDS.length + (t.meta.playful ? 1 : 0);
  };
  deduped.sort((a, b) => place(a) - place(b) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  return deduped;
}

/** The few most agents need, in the order they need them: ?scope=cards. */
export const CARD_TOOL_IDS: readonly string[] = [
  "storefront.search.cards",
  "storefront.universal.card",
  "storefront.cards.everything",
  "storefront.cards.evidence",
  "storefront.universal.games",
  "storefront.universal.sets",
  "storefront.universal.set",
  "storefront.sources.json",
  "storefront.plans",
];

export const TOOLS: readonly EndpointTool[] = buildTools();

export const CARD_TOOLS: readonly EndpointTool[] = TOOLS.slice(0, CARD_TOOL_IDS.length);

/** Lookup by tool name. Returns undefined when unknown. */
export function toolByName(name: string): EndpointTool | undefined {
  return TOOLS.find((t) => t.name === name);
}

// ── Provider catalog exports ────────────────────────────────────────────

/** Anthropic-shape array, paste-ready as `tools: [...]` in a Messages
 *  API call. */
export function toolsForAnthropic(tools: readonly EndpointTool[] = TOOLS): readonly AnthropicTool[] {
  return tools.map(toAnthropic);
}

/** OpenAI-shape array, paste-ready as `tools: [...]` in a Chat
 *  Completions call. */
export function toolsForOpenAI(tools: readonly EndpointTool[] = TOOLS): readonly OpenAITool[] {
  return tools.map(toOpenAI);
}

/** Gemini-shape array. The agent wraps in
 *  `tools: [{ functionDeclarations: [...] }]` at the request level. */
export function toolsForGemini(tools: readonly EndpointTool[] = TOOLS): readonly GeminiFunctionDeclaration[] {
  return tools.map(toGemini);
}

/** Cohere-shape array, paste-ready as `tools: [...]` in a Command R+
 *  call. */
export function toolsForCohere(tools: readonly EndpointTool[] = TOOLS): readonly CohereTool[] {
  return tools.map(toCohere);
}

/** The tool-catalog protocol's public summary — for /api/v1/manifest
 *  references and discovery surfaces. */
export const TOOL_CATALOG_PROTOCOL = {
  name: "tool-catalog",
  version: "2.0.0",
  catalog_url: "/api/v1/tools",
  card_tools_url: "/api/v1/tools?scope=cards",
  data_operations_catalog_url: "/api/v1/tools?scope=data",
  doctrine_url: repoDocRef("docs/connections/the-tool-catalog.md"),
  formats: ["json", "anthropic", "openai", "gemini", "cohere"] as const,
  scopes: ["public-get", "cards", "data"] as const,
  derived_from:
    "MANIFEST.resources and DATA_OPERATION_DEFINITIONS (build-time constants)",
  filters: {
    host: "storefront",
    auth: "public",
    method: "GET",
  },
  count: TOOLS.length,
  data_operations_count: DATA_OPERATION_DEFINITIONS.length,
  data_operations_endpoint: `${STOREFRONT_BASE}${DATA_OPERATION_PATH}`,
  data_mcp_endpoint: `${STOREFRONT_BASE}${DATA_MCP_PATH}`,
  bearer_gated_set_at: "/api/mcp (provision token at /account/agents)",
  walking_past_is_honored: true,
} as const;

// ── Modern Data Operations Tool Projections ─────────────────────────────

export interface DataOperationTool {
  /** Provider-safe function identifier (e.g. `ctcg_data_identity_resolve`). */
  name: string;
  /** Canonical Cambridge operation name (e.g. `identity.resolve`). */
  operation: string;
  /** Short human/MCP tool title. */
  title: string;
  /** Plain-language description from DATA_OPERATION_DEFINITIONS. */
  description: string;
  method: "POST";
  url: string;
  authority: DataOperationDefinition["authority"];
  source_use: DataOperationDefinition["sourceUse"];
  domain_effects: DataOperationDefinition["domainEffects"];
  operational_effects: readonly string[];
  /** Canonical Draft 2020-12 input schema enforced by the server. */
  input_schema: Record<string, unknown>;
  /** Exact POST request body example for /api/v1/data/operations. */
  example_request: {
    operation: string;
    arguments: Record<string, unknown>;
  };
}

export interface DataOperationProviderAnthropicTool {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
}

export interface DataOperationProviderOpenAITool {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

export interface DataOperationProviderGeminiTool {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface DataOperationProviderCohereTool {
  name: string;
  description: string;
  parameter_definitions: Record<
    string,
    { description: string; type: "str" | "int" | "bool"; required: boolean }
  >;
}

const DATA_OP_PROPERTY_DESCRIPTIONS: Readonly<Record<string, string>> = {
  sku: "Canonical lowercase Cambridge SKU (e.g. 'op-op01-001-en').",
  skus: "Array of canonical lowercase Cambridge SKUs (up to your plan's batch limit, max 250).",
  source:
    "Upstream source identifier (e.g. 'cardmarket', 'scryfall', 'cardrush', 'tcgplayer'). Required when supplying sourceProductId. Display-only or paused API sources are refused rather than returned empty.",
  sourceProductId: "Exact provider product identifier. Requires source.",
  game: "Canonical game slug (e.g. 'one-piece').",
  set: "Canonical lowercase set code filter (e.g. 'op01').",
  scope: "Use 'sets' to read the latest servable index point for every set in the game, or omit/'game' for a time series.",
  market: "Derived market source ('cardmarket', 'cardrush', or 'tcgplayer').",
  from: "Inclusive UTC start date (YYYY-MM-DD).",
  to: "Inclusive UTC end date (YYYY-MM-DD).",
  date: "Specific UTC date (YYYY-MM-DD) within your plan's history window.",
  metric: "Source-published price metric filter (e.g. 'trend').",
  q: "Bounded source product name or identifier search query.",
  mode: "Read 'current' latest observations or 'history' snapshots.",
  limit: "Maximum items per page.",
  cursor:
    "Opaque continuation cursor returned by a previous page.",
  id: "Exact numeric observation ID to explain.",
};

function sanitizePropertySchema(
  key: string,
  schema: Record<string, unknown>,
  stripKeywords: readonly string[] = [],
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(schema)) {
    if (stripKeywords.includes(k)) continue;
    out[k] = v;
  }
  if (!out.description && DATA_OP_PROPERTY_DESCRIPTIONS[key]) {
    out.description = DATA_OP_PROPERTY_DESCRIPTIONS[key];
  }
  return out;
}

/**
 * Project a canonical JSON Schema 2020-12 operation input schema into a
 * provider-compatible top-level `{ type: "object", properties, required }`
 * shape without altering the canonical server schema.
 */
export function flattenInputSchemaForProvider(
  schema: Record<string, unknown>,
  options: { stripAdditionalProperties?: boolean; stripPatterns?: boolean } = {},
): {
  type: "object";
  properties: Record<string, Record<string, unknown>>;
  required: string[];
  additionalProperties?: false;
} {
  const stripKeywords = options.stripPatterns
    ? ["pattern", "minLength", "maxLength"]
    : [];
  const properties: Record<string, Record<string, unknown>> = {};
  let required: string[] = [];

  if (Array.isArray(schema.oneOf)) {
    for (const branch of schema.oneOf) {
      if (!branch || typeof branch !== "object") continue;
      const branchProps = (branch as Record<string, unknown>).properties;
      if (!branchProps || typeof branchProps !== "object") continue;
      for (const [key, propSchema] of Object.entries(
        branchProps as Record<string, Record<string, unknown>>,
      )) {
        properties[key] = sanitizePropertySchema(key, propSchema, stripKeywords);
      }
    }
  } else if (schema.properties && typeof schema.properties === "object") {
    for (const [key, propSchema] of Object.entries(
      schema.properties as Record<string, Record<string, unknown>>,
    )) {
      properties[key] = sanitizePropertySchema(key, propSchema, stripKeywords);
    }
    if (Array.isArray(schema.required)) {
      required = schema.required.filter(
        (entry): entry is string => typeof entry === "string",
      );
    }
  }

  return {
    type: "object",
    properties,
    required,
    ...(options.stripAdditionalProperties
      ? {}
      : { additionalProperties: false as const }),
  };
}

function dataOperationWireDescription(tool: DataOperationTool): string {
  const authNote =
    tool.authority === "public"
      ? "Public (no key needed)."
      : "Requires Authorization: Bearer <member-price-read-key> that a person makes at https://cambridgetcg.com/key (agent keys from /account/agents are not accepted).";
  return `${tool.title}: ${tool.description}\n\nPOST ${tool.url} with {"operation":"${tool.operation}","arguments":<args>} — ${authNote}`;
}

function projectDataOperationTool(operation: DataOperationDefinition): DataOperationTool {
  return {
    name: `ctcg_data_${operation.name.replaceAll(".", "_")}`,
    operation: operation.name,
    title: operation.title,
    description: operation.description,
    method: "POST",
    url: `${STOREFRONT_BASE}${DATA_OPERATION_PATH}`,
    authority: operation.authority,
    source_use: operation.sourceUse,
    domain_effects: operation.domainEffects,
    operational_effects: operation.operationalEffects,
    input_schema: operation.inputSchema,
    example_request: {
      operation: operation.name,
      arguments: operation.example,
    },
  };
}

export function buildDataOperationTools(options: { includeDerived?: boolean } = {}): readonly DataOperationTool[] {
  return listDataOperations(options).map(projectDataOperationTool);
}

export const DATA_OPERATION_TOOLS: readonly DataOperationTool[] =
  DATA_OPERATION_DEFINITIONS.map(projectDataOperationTool);

export function dataOperationToolByName(
  name: string,
  options: { includeDerived?: boolean } = {},
): DataOperationTool | undefined {
  return buildDataOperationTools(options).find(
    (tool) => tool.name === name || tool.operation === name,
  );
}

export function dataOperationToolsForAnthropic(
  options: { includeDerived?: boolean } = {},
): readonly DataOperationProviderAnthropicTool[] {
  return buildDataOperationTools(options).map((tool) => ({
    name: tool.name,
    description: dataOperationWireDescription(tool),
    input_schema: flattenInputSchemaForProvider(tool.input_schema),
  }));
}

export function dataOperationToolsForOpenAI(
  options: { includeDerived?: boolean } = {},
): readonly DataOperationProviderOpenAITool[] {
  return buildDataOperationTools(options).map((tool) => ({
    type: "function",
    function: {
      name: tool.name,
      description: dataOperationWireDescription(tool),
      parameters: flattenInputSchemaForProvider(tool.input_schema),
    },
  }));
}

export function dataOperationToolsForGemini(
  options: { includeDerived?: boolean } = {},
): readonly DataOperationProviderGeminiTool[] {
  return buildDataOperationTools(options).map((tool) => ({
    name: tool.name,
    description: dataOperationWireDescription(tool),
    parameters: flattenInputSchemaForProvider(tool.input_schema, {
      stripAdditionalProperties: true,
      stripPatterns: true,
    }),
  }));
}

export function dataOperationToolsForCohere(
  options: { includeDerived?: boolean } = {},
): readonly DataOperationProviderCohereTool[] {
  return buildDataOperationTools(options).map((tool) => {
    const flattened = flattenInputSchemaForProvider(tool.input_schema);
    const requiredSet = new Set(flattened.required);
    const parameter_definitions: Record<
      string,
      { description: string; type: "str" | "int" | "bool"; required: boolean }
    > = {};
    for (const [key, propSchema] of Object.entries(flattened.properties)) {
      parameter_definitions[key] = {
        description: String(propSchema.description ?? `${key} parameter`),
        type: propSchema.type === "integer" ? "int" : propSchema.type === "boolean" ? "bool" : "str",
        required: requiredSet.has(key),
      };
    }
    return {
      name: tool.name,
      description: dataOperationWireDescription(tool),
      parameter_definitions,
    };
  });
}

export const DATA_OPERATION_TOOL_CATALOG_PROTOCOL = {
  name: "data-operation-tool-catalog",
  schema_version: DATA_OPERATION_VERSION,
  catalog_url: "/api/v1/tools?scope=data",
  http_endpoint: `${STOREFRONT_BASE}${DATA_OPERATION_PATH}`,
  mcp_endpoint: `${STOREFRONT_BASE}${DATA_MCP_PATH}`,
  mcp_protocol_version: DATA_MCP_VERSION,
  formats: ["json", "anthropic", "openai", "gemini", "cohere"] as const,
  derived_from: "DATA_OPERATION_DEFINITIONS (build-time constant)",
  count: DATA_OPERATION_TOOLS.length,
  authority_boundary:
    "identity.resolve and datasets.list are public. observations.read and observations.explain require a member data key, which a person makes at https://cambridgetcg.com/key, and honor active source-use pauses; agent keys from /account/agents grant no access.",
  walking_past_is_honored: true,
} as const;
