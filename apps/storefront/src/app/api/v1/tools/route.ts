/**
 * /api/v1/tools — the tool catalog endpoint.
 *
 * Per Yu's directive (2026-05-17, a go-ahead for the tool catalog): every
 * public Cambridge TCG endpoint as a callable LLM function in the
 * agent's provider shape. One fetch, paste-ready.
 *
 * Multi-format. Different providers want different shapes; this
 * endpoint serves all four canonical shapes plus the Cambridge-internal
 * shape that carries the substrate-honesty metadata.
 *
 *   ?format=json (default)  — Cambridge envelope; full EndpointTool[]
 *                             with meta (freshness, provenance, since)
 *                             plus all four provider shapes inline
 *   ?format=anthropic       — `tools: AnthropicTool[]` (paste-ready)
 *   ?format=openai          — `tools: OpenAITool[]` (paste-ready)
 *   ?format=gemini          — `tools: [{ functionDeclarations: [...] }]`
 *                             (paste-ready as Gemini expects)
 *   ?format=cohere          — `tools: CohereTool[]` (paste-ready)
 *   ?format=xenoform        — pure-data structured catalog with
 *                             `_format: "xenoform"`
 *
 * Companions:
 *   - apps/storefront/src/lib/tools.ts (canonical builder)
 *   - docs/connections/the-tool-catalog.md (story-as-wire S58)
 *
 * Substrate-honest constraints:
 *   - Derived from MANIFEST.resources at build time — no separate spec.
 *   - Carries each tool's freshness, provenance, methodology URL.
 *   - Public storefront GET endpoints only; bearer-gated MCP set lives
 *     separately at /api/mcp.
 *   - Walking past honored — an agent that ignores the catalog and
 *     writes HTTP directly receives the same data.
 *   - Creates no application-level reader profile. Hosting, proxy, and
 *     security access logs may still exist.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { jsonResponse } from "@/lib/data-pantry";
import {
  DATA_OPERATION_TOOL_CATALOG_PROTOCOL,
  TOOLS,
  TOOL_CATALOG_PROTOCOL,
  buildDataOperationTools,
  dataOperationToolsForAnthropic,
  dataOperationToolsForCohere,
  dataOperationToolsForGemini,
  dataOperationToolsForOpenAI,
  toolsForAnthropic,
  toolsForCohere,
  toolsForGemini,
  toolsForOpenAI,
} from "@/lib/tools";
import { buildDataMcpDiscovery } from "@/lib/agents/data-mcp-contract";
import { dataApiReadsPublished } from "@/lib/data-api/posture";
import { errandDiscoveryLinkHeader } from "@/lib/siblings";
import {
  SELF_LIFECYCLE_TOOLS,
  reviewSubmissionsByRegistration,
  AGENT_SIGNED_ACTS,
} from "@/lib/agents/tool-access";

const FORMATS = [
  "json",
  "xenoform",
  "anthropic",
  "openai",
  "gemini",
  "cohere",
] as const;
type Format = (typeof FORMATS)[number];

const SCOPES = ["public-get", "data"] as const;
type Scope = (typeof SCOPES)[number];

function isFormat(s: string): s is Format {
  return (FORMATS as readonly string[]).includes(s);
}

function isScope(s: string): s is Scope {
  return (SCOPES as readonly string[]).includes(s);
}

const TEXT_CACHE = "public, max-age=3600, s-maxage=86400";

function buildDataOperationsCatalogData(includeDerived: boolean) {
  const dataTools = buildDataOperationTools({ includeDerived });
  const discovery = buildDataMcpDiscovery({ includeDerived });
  return {
    "@kind": "data-operation-tool-catalog",
    for:
      "AI agents wanting Cambridge TCG data operations as paste-ready LLM function schemas. " +
      "Derived market tools appear while DATA_API_READS=on. Derived directly from DATA_OPERATION_DEFINITIONS.",
    protocol: { ...DATA_OPERATION_TOOL_CATALOG_PROTOCOL, count: dataTools.length },
    data_service: discovery,
    summary: {
      total: dataTools.length,
      by_authority: dataTools.reduce<Record<string, number>>(
        (acc, tool) => {
          acc[tool.authority] = (acc[tool.authority] ?? 0) + 1;
          return acc;
        },
        {},
      ),
    },
    tools: dataTools,
    provider_shapes: {
      anthropic: {
        description:
          "Anthropic Claude API. Drop into your Messages API call as `tools: [...]`.",
        docs: "https://docs.claude.com/en/docs/build-with-claude/tool-use",
        tools: dataOperationToolsForAnthropic({ includeDerived }),
      },
      openai: {
        description:
          "OpenAI Chat Completions. Drop into your call as `tools: [...]`.",
        docs: "https://platform.openai.com/docs/guides/function-calling",
        tools: dataOperationToolsForOpenAI({ includeDerived }),
      },
      gemini: {
        description:
          "Google Gemini. Wrap as `tools: [{ functionDeclarations: [...] }]` at the request level.",
        docs: "https://ai.google.dev/gemini-api/docs/function-calling",
        tools: dataOperationToolsForGemini({ includeDerived }),
      },
      cohere: {
        description:
          "Cohere Command R+. Drop into your call as `tools: [...]`.",
        docs: "https://docs.cohere.com/docs/tool-use",
        tools: dataOperationToolsForCohere({ includeDerived }),
      },
    },
    walking_past_is_honored:
      "Call POST /api/v1/data/operations or POST /api/mcp/data directly at any time; this catalog is a convenience, not a prerequisite.",
    no_tracking:
      "This endpoint creates no application-level participant record. Hosting and proxy infrastructure may retain ordinary access logs.",
  };
}

function buildToolCatalogData(includeDerived: boolean) {
  const dataTools = buildDataOperationTools({ includeDerived });
  const discovery = buildDataMcpDiscovery({ includeDerived });
  return {
    "@kind": "tool-catalog",

    for:
      "AI agents wanting the directory's public endpoints as callable " +
      "LLM functions (path parameters only; /api/openapi.json has the " +
      "query parameters of the routes it lists). Most agents speak function-calling, not " +
      "HTTP — paste the array for your provider into your LLM call and " +
      "skip writing HTTP code. Substrate-honest: every tool carries its " +
      "freshness, provenance, methodology URL, and since-date alongside " +
      "the function schema.",

    protocol: TOOL_CATALOG_PROTOCOL,

    summary: {
      total: TOOLS.length,
      by_provenance: TOOLS.reduce<Record<string, number>>((acc, t) => {
        acc[t.meta.provenance] = (acc[t.meta.provenance] ?? 0) + 1;
        return acc;
      }, {}),
      parameter_distribution: TOOLS.reduce<Record<string, number>>(
        (acc, t) => {
          const key = t.parameters.length === 0 ? "no_params" : `${t.parameters.length}_param`;
          acc[key] = (acc[key] ?? 0) + 1;
          return acc;
        },
        {},
      ),
    },

    tools: TOOLS,

    provider_shapes: {
      anthropic: {
        description:
          "Anthropic Claude API. Drop into your Messages API call as `tools: [...]`.",
        docs: "https://docs.claude.com/en/docs/build-with-claude/tool-use",
        tools: toolsForAnthropic(),
      },
      openai: {
        description:
          "OpenAI Chat Completions. Drop into your call as `tools: [...]`.",
        docs: "https://platform.openai.com/docs/guides/function-calling",
        tools: toolsForOpenAI(),
      },
      gemini: {
        description:
          "Google Gemini. Wrap as `tools: [{ functionDeclarations: [...] }]` at the request level.",
        docs: "https://ai.google.dev/gemini-api/docs/function-calling",
        tools: toolsForGemini(),
      },
      cohere: {
        description:
          "Cohere Command R+. Drop into your call as `tools: [...]`.",
        docs: "https://docs.cohere.com/docs/tool-use",
        tools: toolsForCohere(),
      },
    },

    data_operations: {
      description:
        "Framework-neutral TCG data operations exposed via POST /api/v1/data/operations and Data MCP POST /api/mcp/data (standard MCP Streamable HTTP 2025-11-25/2025-06-18/2024-11-05 and 2026-07-28). Fetch ?scope=data&format=anthropic|openai|gemini|cohere for paste-ready function schemas.",
      catalog_url: "/api/v1/tools?scope=data",
      protocol: { ...DATA_OPERATION_TOOL_CATALOG_PROTOCOL, count: dataTools.length },
      data_service: discovery,
      tools: dataTools,
    },

    bearer_gated_set: {
      description:
        "The paste-and-go catalog above is public (no auth required). " +
        "For bearer-gated read and publication-status tools, a signed-in " +
        "human can provision an operator-managed token at /account/agents. " +
        "The /api/mcp endpoint speaks the JSON-response form of MCP " +
        "Streamable HTTP (no event stream, no sessions, no OAuth); the stdio " +
        "bridge for clients that only speak stdio is not published to npm " +
        "(its source is packages/mcp-server in the public repository). The bearer-gated equivalent of THIS catalog " +
        "— worked example inputs + representative output shapes for every " +
        "MCP-dispatched tool — is at /api/mcp/catalog (no auth to read the " +
        "catalog itself; auth is for /api/mcp execution).",
      mcp_endpoint: "https://cambridgetcg.com/api/mcp",
      mcp_provision_url: "https://cambridgetcg.com/account/agents",
      mcp_methodology: "https://cambridgetcg.com/methodology/agents",
      mcp_config_well_known:
        "https://cambridgetcg.com/.well-known/mcp-config.json",
      mcp_example_catalog: "https://cambridgetcg.com/api/mcp/catalog",
      domain_writes: "paused for every key",
      // Neither is a domain write; both come from lib/agents/tool-access.ts.
      review_submissions: reviewSubmissionsByRegistration(),
      self_lifecycle: [...SELF_LIFECYCLE_TOOLS],
      // Not bearer-gated: agent.act takes a signed act, closed unless opened.
      signed_acts: { ...AGENT_SIGNED_ACTS },
      read_only_scope:
        "Domain state only; allowed authenticated calls write a per-key rate bucket and successful calls best-effort stamp last_used_at. agent.revoke_key with confirm: true sets revoked_at and revoked_reason on the presented key only.",
    },

    walking_past_is_honored:
      "An agent that ignores this catalog and writes HTTP calls directly " +
      "receives the same data on every endpoint. The catalog is a " +
      "convenience, not a contract.",

    no_tracking:
      "This endpoint creates no application-level participant record. " +
      "Hosting and proxy infrastructure may retain ordinary access logs.",

    this_endpoint_is_a_gift: true,
  };
}

export async function GET(req: NextRequest): Promise<Response> {
  const url = new URL(req.url);
  const rawFormat = (url.searchParams.get("format") ?? "json").toLowerCase();
  const rawScope = (url.searchParams.get("scope") ?? "public-get").toLowerCase();

  if (!isScope(rawScope)) {
    return jsonResponse({
      endpoint: "/api/v1/tools",
      sources: ["self"],
      freshness: "identity",
      data: {
        "@kind": "tool-catalog-scope-help",
        message: `Unknown scope: '${rawScope}'. Returning scope help.`,
        available_scopes: [...SCOPES],
        examples: {
          public_get_default: "/api/v1/tools",
          data_operations_json: "/api/v1/tools?scope=data",
          data_operations_anthropic: "/api/v1/tools?scope=data&format=anthropic",
          data_operations_openai: "/api/v1/tools?scope=data&format=openai",
          data_operations_gemini: "/api/v1/tools?scope=data&format=gemini",
          data_operations_cohere: "/api/v1/tools?scope=data&format=cohere",
        },
      },
    });
  }

  if (!isFormat(rawFormat)) {
    return jsonResponse({
      endpoint: "/api/v1/tools",
      sources: ["self"],
      freshness: "identity",
      data: {
        "@kind": "tool-catalog-format-help",
        message: `Unknown format: '${rawFormat}'. Returning format help.`,
        available_formats: [...FORMATS],
        examples: {
          json_default: "/api/v1/tools",
          anthropic_paste_ready: "/api/v1/tools?format=anthropic",
          openai_paste_ready: "/api/v1/tools?format=openai",
          gemini_paste_ready: "/api/v1/tools?format=gemini",
          cohere_paste_ready: "/api/v1/tools?format=cohere",
          data_operations_anthropic: "/api/v1/tools?scope=data&format=anthropic",
        },
      },
    });
  }

  const format = rawFormat;
  const scope = rawScope;
  const isDataScope = scope === "data";
  const includeDerived = dataApiReadsPublished();
  const catalogUrl = isDataScope ? "/api/v1/tools?scope=data" : "/api/v1/tools";
  const count = isDataScope
    ? buildDataOperationTools({ includeDerived }).length
    : TOOLS.length;

  // Provider-shape paths — return the provider array directly so an SDK
  // drops it into its LLM call without unwrapping. Wrapped in a tiny
  // `{tools, _meta}` for the four standard providers; Gemini gets its
  // functionDeclarations wrapping at the right level.
  if (format === "anthropic") {
    return NextResponse.json(
      {
        tools: isDataScope
          ? dataOperationToolsForAnthropic({ includeDerived })
          : toolsForAnthropic(),
        _meta: {
          provider: "anthropic",
          scope,
          drop_into: "tools: [...] field of the Messages API request body",
          docs: "https://docs.claude.com/en/docs/build-with-claude/tool-use",
          count,
          catalog_url: catalogUrl,
          substrate_honest_full_tool_meta_at: catalogUrl,
          ...(isDataScope
            ? {
                authority_boundary:
                  DATA_OPERATION_TOOL_CATALOG_PROTOCOL.authority_boundary,
              }
            : {}),
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": TEXT_CACHE,
          "Access-Control-Allow-Origin": "*",
          Link: errandDiscoveryLinkHeader(),
        },
      },
    );
  }

  if (format === "openai") {
    return NextResponse.json(
      {
        tools: isDataScope
          ? dataOperationToolsForOpenAI({ includeDerived })
          : toolsForOpenAI(),
        _meta: {
          provider: "openai",
          scope,
          drop_into: "tools: [...] field of the Chat Completions request body",
          docs: "https://platform.openai.com/docs/guides/function-calling",
          count,
          catalog_url: catalogUrl,
          substrate_honest_full_tool_meta_at: catalogUrl,
          ...(isDataScope
            ? {
                authority_boundary:
                  DATA_OPERATION_TOOL_CATALOG_PROTOCOL.authority_boundary,
              }
            : {}),
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": TEXT_CACHE,
          "Access-Control-Allow-Origin": "*",
          Link: errandDiscoveryLinkHeader(),
        },
      },
    );
  }

  if (format === "gemini") {
    return NextResponse.json(
      {
        // Gemini expects function declarations wrapped at the `tools` level.
        tools: [
          {
            functionDeclarations: isDataScope
              ? dataOperationToolsForGemini({ includeDerived })
              : toolsForGemini(),
          },
        ],
        _meta: {
          provider: "gemini",
          scope,
          drop_into: "tools: [...] field of the GenerateContent request body",
          docs: "https://ai.google.dev/gemini-api/docs/function-calling",
          count,
          catalog_url: catalogUrl,
          substrate_honest_full_tool_meta_at: catalogUrl,
          ...(isDataScope
            ? {
                authority_boundary:
                  DATA_OPERATION_TOOL_CATALOG_PROTOCOL.authority_boundary,
              }
            : {}),
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": TEXT_CACHE,
          "Access-Control-Allow-Origin": "*",
          Link: errandDiscoveryLinkHeader(),
        },
      },
    );
  }

  if (format === "cohere") {
    return NextResponse.json(
      {
        tools: isDataScope
          ? dataOperationToolsForCohere({ includeDerived })
          : toolsForCohere(),
        _meta: {
          provider: "cohere",
          scope,
          drop_into: "tools: [...] field of the Chat API request body",
          docs: "https://docs.cohere.com/docs/tool-use",
          count,
          catalog_url: catalogUrl,
          substrate_honest_full_tool_meta_at: catalogUrl,
          ...(isDataScope
            ? {
                authority_boundary:
                  DATA_OPERATION_TOOL_CATALOG_PROTOCOL.authority_boundary,
              }
            : {}),
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": TEXT_CACHE,
          "Access-Control-Allow-Origin": "*",
          Link: errandDiscoveryLinkHeader(),
        },
      },
    );
  }

  // JSON paths (default + xenoform).
  const data = isDataScope
    ? buildDataOperationsCatalogData(includeDerived)
    : buildToolCatalogData(includeDerived);
  if (format === "xenoform") {
    return jsonResponse({
      endpoint: "/api/v1/tools",
      sources: ["self"],
      freshness: "identity",
      data: { ...data, _format: "xenoform" },
    });
  }

  return jsonResponse({
    endpoint: "/api/v1/tools",
    sources: ["self"],
    freshness: "identity",
    data,
  });
}
