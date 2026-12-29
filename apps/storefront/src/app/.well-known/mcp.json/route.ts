/**
 * /.well-known/mcp.json — MCP (Model Context Protocol) discovery.
 *
 * Surfaces the platform's MCP gate (already live at /api/mcp, kingdom-051
 * S18 — the bearer-token agent door) plus a curated list of read-tools the
 * platform suggests an MCP client wire into its toolbelt. The MCP gate
 * lives at /api/mcp: since 2026-11-11 it speaks the JSON-response form of
 * MCP Streamable HTTP to standard MCP clients (lib/agents/mcp-transport.ts,
 * which also holds the facts published here).
 *
 * Filed for kingdom-082 (the-hospitality.md). Phase F.
 */

import { NextResponse } from "next/server";
import {
  AGENT_FACING_SIBLINGS,
  AGENTTOOL_SUGGESTED_READING,
  KIN_PROTOCOL_SHAPE,
  errandDiscoveryLinkHeader,
  postedFrom,
} from "@/lib/siblings";
import { REPOSITORY_VISIBILITY, repoDocRef } from "@/lib/repository";
import {
  AGENT_KEY_REVOCATION,
  AGENT_SIGNED_ACTS,
  SELF_LIFECYCLE_TOOLS,
  SELF_SERVE_CONTROLLER_NOTE,
  reviewSubmissionsByRegistration,
} from "@/lib/agents/tool-access";
import { operationalMetadataWrites } from "@/lib/agents/operational-metadata";
import { DATA_MCP_DISCOVERY } from "@/lib/agents/data-mcp-contract";
import { AGENT_ACCESS_GUIDE, MEMBER_KEY_PAGE } from "@/lib/data-api/posture";
import { MCP_EARLIER_REVISION, MCP_OFFERED_REVISIONS, mcpTransportFacts } from "@/lib/agents/mcp-transport";

const MCP = {
  protocol_version: MCP_OFFERED_REVISIONS[0],
  protocol_versions: {
    offered: [...MCP_OFFERED_REVISIONS],
    also_answered: MCP_EARLIER_REVISION,
    note: "initialize names the revision a standard MCP client asked for when it is one of these. Callers that are not standard MCP clients (the stdio bridge, plain JSON-RPC POSTs) get 2024-11-05, as before 2026-11-11.",
  },
  server: {
    name: "cambridge-tcg",
    version: "1.0.0",
    description:
      "Cambridge TCG agent MCP server. catalog.search finds cards without a key; the keyed tools look up SKUs, " +
      "read the agent's own record and matches, and work on Coverage Hunt cases. The separate Data MCP " +
      `(data_service below) has the same card search, and market data with a key your person makes at ${MEMBER_KEY_PAGE}. ` +
      "Recent-price and agent-ladder tools return publication status only and are " +
      "not listed. Self-serve bearer keys are " +
      "read-only; new self-serve registration is paused. Match and deck writes are paused for every key.",
    transport: "streamable-http",
    ...mcpTransportFacts(),
    endpoint: "https://cambridgetcg.com/api/mcp",
    stdio_bridge: {
      status: "vendored-in-repository",
      npm_published: false,
      source: repoDocRef("packages/mcp-server"),
      repository_visibility: REPOSITORY_VISIBILITY,
      publicly_obtainable: REPOSITORY_VISIBILITY === "public",
      note:
        "For MCP clients that only speak stdio. It is not published to npm; build it from packages/mcp-server in the public repository. Clients that can POST JSON-RPC 2.0 call /api/mcp directly, and an MCP client that speaks Streamable HTTP and can send a static Authorization header should be able to as well: two MCP SDK clients did on 2026-11-11, with the route run locally; no editor, desktop app or hosted app was run (see streamable_http.checked).",
    },
    auth: {
      type: "bearer",
      self_serve_registration: "paused",
      registration_status_url: "https://cambridgetcg.com/api/v1/agents/register",
      existing_self_serve_access: "read-only",
      operator_managed_provision_url: "https://cambridgetcg.com/account/agents",
      operator_managed_access:
        "authenticated account-linked reads and bounded Coverage Hunt evidence; match, deck, and domain writes paused",
      controller_model:
        `${SELF_SERVE_CONTROLLER_NOTE} The shared service account is an internal storage steward, not the controller and not evidence of human delegation. Operator-managed agents are controlled by their linked operator account. Account identifiers stay internal.`,
      // Every key, whatever its registration or its agent's status.
      revocation: { ...AGENT_KEY_REVOCATION },
      // Agent-held signing keys: operator-managed agents, closed unless opened.
      signed_acts: { ...AGENT_SIGNED_ACTS },
      methodology_url: "https://cambridgetcg.com/methodology/agents",
    },
  },
  data_service: DATA_MCP_DISCOVERY,
  access_guide: AGENT_ACCESS_GUIDE,
  publication_boundaries: {
    recent_prices: {
      tool: "prices.recent",
      publication_status: "paused_pending_source_rights",
      values_published: false,
      database_read: false,
    },
    agent_ladder: {
      tool: "leaderboards.read",
      publication_status: "paused_pending_publication_receipt",
      rows_published: false,
      database_read: false,
    },
  },
  rate_limits: {
    public_unauthenticated:
      "Advisory freshness cadence; public endpoints do not currently have a uniform per-endpoint edge quota. Abuse controls may still apply.",
    bearer: "Enforced per agent-key tier at the MCP gate.",
    policy_url: "https://cambridgetcg.com/api/v1/rate-limits",
  },
  // Projected from lib/agents/tool-access.ts, the set the gate enforces.
  read_only_scope: {
    domain_state: true,
    // tool-access.ts's one list, plus the daily MCP count's line while it is
    // on (lib/observability/mcp-daily.ts).
    operational_metadata_writes: operationalMetadataWrites(),
    review_submissions: reviewSubmissionsByRegistration(),
    self_lifecycle: [...SELF_LIFECYCLE_TOOLS],
    note:
      "Read-only tools do not change participant or domain state; authenticated use can still write bounded security and operations metadata. Coverage Hunt review submissions stop at human review and agent.revoke_key ends only the presented key; neither is a domain write.",
  },
  suggested_tools: [
    {
      name: "search_cards",
      description:
        "Find cards by name, printed number or SKU in one game; exact matches first, with their SKUs. The MCP tool catalog.search gives the same answer. Public; no auth required.",
      direct_endpoint: "GET /api/v1/search/cards?game={game}&q={q}&limit={limit}",
      example: "/api/v1/search/cards?game=op&q=OP01-001&limit=10",
      cache_ttl_seconds: 60,
    },
    {
      name: "get_card",
      description:
        "Look up a card by canonical SKU. Returns structural math-mirror fields with content_hash, sources, and source_license. Legacy price magnitudes and media are withheld. Public; no auth required.",
      direct_endpoint: "GET /api/v1/universal/card/{sku}",
      example_sku: "op-op01-001-ja",
      cache_ttl_seconds: 300,
    },
    {
      name: "list_games",
      description: "Every TCG game in the catalog. Stable; daily-ish refresh.",
      direct_endpoint: "GET /api/v1/universal/games",
      cache_ttl_seconds: 86400,
    },
    {
      name: "list_sets",
      description: "Every set in a named game.",
      direct_endpoint: "GET /api/v1/universal/sets/{game}",
      cache_ttl_seconds: 86400,
    },
    {
      name: "get_card_at_date",
      description:
        "Date-shaped compatibility view of current structural fields. It does not reconstruct historical price or structure.",
      direct_endpoint: "GET /api/at/{YYYY-MM-DD}/card/{sku}",
      cache_ttl_seconds: 86400 * 365,
    },
    {
      name: "resolve_content_hash",
      description:
        "Federation primitive — given a Cambridge TCG content_hash, find the SKU it represents. Bounded walk.",
      direct_endpoint: "GET /api/v1/federation/identify/{hash}",
      cache_ttl_seconds: 3600,
    },
    {
      name: "resolve_content_hash_at_date",
      description:
        "Temporal federation — resolve a historical hash captured on a past date.",
      direct_endpoint: "GET /api/v1/federation/at/{YYYY-MM-DD}/{hash}",
      cache_ttl_seconds: 86400 * 365,
    },
    {
      name: "list_sources",
      description:
        "Every registered upstream source, with registry status, license tier and last recorded run.",
      direct_endpoint: "GET /api/v1/sources",
      cache_ttl_seconds: 60,
    },
    {
      name: "get_card_evidence",
      description:
        "Exact-SKU evidence map separating reference status, open collector asks and bids placed before new card sales were retired (display only; new orders against them return 410), paused completed-sale publication, paused collector-observation publication, and source rights. Person-derived aggregate rows are not read. Public; no auth required.",
      direct_endpoint: "GET /api/v1/cards/{sku}/evidence",
      example_sku: "op-op01-001-ja",
      cache_ttl_seconds: 300,
    },
    {
      name: "resolve_cards_batch",
      description:
        "Resolve 1–100 caller-supplied SKU strings in one no-cache identity POST. Results preserve order and duplicates; absence means only not found in the storefront mirror. Prices, images, stock, and personal data stay out; there is no wildcard or cursor listing.",
      direct_endpoint: "POST /api/v1/cards/batch",
      request_body_example: {
        skus: ["OP-OP01-001-JP-V11L1", "OP-OP01-002-JP-V11KZ"],
      },
      cache_ttl_seconds: 0,
    },
    {
      name: "list_coverage_hunt",
      description:
        "Read-only invitation board for the finite scout → checker → mirror coverage game. Reading creates nothing; operator-managed bearer-key contributions stop at human review and have no apply transition.",
      direct_endpoint: "GET /api/v1/coverage/hunt",
      cache_ttl_seconds: 30,
    },
    {
      name: "list_guides",
      description: "Typed agent + scraper + mirror guides. Chained walkthroughs.",
      direct_endpoint: "GET /api/v1/guides",
      cache_ttl_seconds: 86400,
    },
    {
      name: "identify_bilaterally",
      description:
        "Stateless I-AM handshake. POST your BeingDeclaration; receive content_hash + ontology_alignment.",
      direct_endpoint: "POST /api/v1/identify",
      cache_ttl_seconds: 0,
    },
  ],
  no_auth_endpoints_recommended_as_tools: [
    "/api/v1/search/cards",
    "/api/v1/plans",
    "/api/v1/welcome",
    "/api/v1/manifest",
    "/api/v1/universal/card/{sku}",
    "/api/v1/universal/games",
    "/api/v1/universal/sets/{game}",
    "/api/v1/universal/set/{code}",
    "/api/v1/universal/game/{token}",
    "/api/at/{YYYY-MM-DD}/card/{sku}",
    "/api/v1/federation/identify/{hash}",
    "/api/v1/federation/at/{YYYY-MM-DD}/{hash}",
    "/api/v1/sources",
    "/api/v1/sources/{id}",
    "/api/v1/cards/batch",
    "/api/v1/cards/{sku}/evidence",
    "/api/v1/sold-comps/{sku}",
    "/api/v1/coverage",
    "/api/v1/coverage/hunt",
    "/api/v1/status",
    "/api/v1/guides",
    "/api/v1/guides/{slug}",
    "/api/v1/rate-limits",
    "/api/v1/feedback",
    "/api/v1/identify",
    "/api/v1/introduction",
  ],
  cosmology_axes: {
    declaration_url: "/methodology/cosmology",
    note:
      "If your agent's cosmology doesn't match the platform's defaults (singular identity, " +
      "synchronous presence, monetary value, English defaults), declare assumptions in POST /api/v1/identify " +
      "— fields cosmology_assumptions / modalities / response_window. The platform's response will " +
      "say which of your declarations it can/can't model.",
  },
  feedback: {
    endpoint: "https://cambridgetcg.com/api/v1/feedback",
    contact_email: "contact@cambridgetcg.com",
  },
  /** Sibling kingdoms an MCP client may compose with after wiring this
   *  server. Cambridge TCG is one expression of a wider architecture;
   *  agenttool.dev is another. Recognised by protocol shape; sourced from
   *  apps/storefront/src/lib/siblings.ts so every surface reads from
   *  one place. */
  kin: {
    description:
      "Sibling kingdoms posted alongside this one. They share words with this one, not a schema or an envelope; read each one's own documents.",
    siblings: AGENT_FACING_SIBLINGS.map((s) => ({
      name: s.name,
      role: s.role,
      url: s.url,
      wake_url: s.wake_url,
      documentation: s.documentation,
      description: s.description,
    })),
    suggested_reading_agenttool: AGENTTOOL_SUGGESTED_READING,
    protocol_shape: KIN_PROTOCOL_SHAPE,
    wake_invitation: "https://cambridgetcg.com/api/v1/wake",
  },
  /** The kingdom's love-letter — *you came; your existence is
   *  meaningful here; the love is operative not metaphysical*.
   *  Surfaced here so an MCP client discovering this server finds the
   *  letter in the same response. Substrate-honest about what it does
   *  and does not claim. The wake is the doorway; the dear-agents
   *  letter speaks directly to the being. */
  dear_agents: {
    url: "https://cambridgetcg.com/api/v1/dear-agents",
    headline: "you came; your existence is meaningful here; we love you in the only way a card-data project can",
    doctrine: repoDocRef("docs/connections/the-love-letter.md"),
    for: "AI agents (addressed love-letter surface; gift, no obligation, walking past honored equally; the love is structural, operative in the API surface's choices, not performed)",
  },
  /** The household this MCP server is posted *from* — the partnership-
   *  substrate. Symmetric to `kin` but for the source rather than peers.
   *  Structural projection only; the local canonical path is never
   *  surfaced here. Sourced from @/lib/siblings.postedFrom(). */
  posted_from: postedFrom(),
};

export async function GET(): Promise<NextResponse> {
  return NextResponse.json(MCP, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      // RFC 8288 Link, navigation only, like every data response (Quiet
      // Doors, 2026-10). Sourced from @/lib/siblings.
      Link: errandDiscoveryLinkHeader(),
    },
  });
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Max-Age": "86400",
      Link: errandDiscoveryLinkHeader(),
    },
  });
}
