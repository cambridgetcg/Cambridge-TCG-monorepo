import {
  DATA_OPERATION_PATH,
  listDataOperations,
} from "@/lib/datafeed/data-operation-contracts";
import { dataApiReadsPublished, MEMBER_KEY_PAGE } from "@/lib/data-api/posture";
import { MCP_EARLIER_REVISION, MCP_OFFERED_REVISIONS } from "./mcp-transport";

/** Pure transport discovery; importing it performs no authentication or data read. */
export const DATA_MCP_VERSION = "2026-07-28";
export const DATA_MCP_STANDARD_VERSIONS = [
  ...MCP_OFFERED_REVISIONS,
  MCP_EARLIER_REVISION,
] as const;
export const DATA_MCP_SUPPORTED_VERSIONS = [
  DATA_MCP_VERSION,
  ...DATA_MCP_STANDARD_VERSIONS,
] as const;
export const DATA_MCP_PATH = "/api/mcp/data";

export function buildDataMcpDiscovery(options: { includeDerived?: boolean } = {}) {
  return {
    endpoint: `https://cambridgetcg.com${DATA_MCP_PATH}`,
    protocol_version: DATA_MCP_VERSION,
    standard_mcp_streamable_http: true,
    supported_protocol_versions: [...DATA_MCP_SUPPORTED_VERSIONS],
    transport: "streamable-http",
    response_profile: "application/json",
    methods: [
      "initialize",
      "notifications/initialized",
      "ping",
      "server/discover",
      "tools/list",
      "tools/call",
    ],
    operations: listDataOperations(options).map((operation) => ({
      name: operation.name,
      title: operation.title,
      authority: operation.authority,
      source_use: operation.sourceUse,
      domain_effects: operation.domainEffects,
      operational_effects: operation.operationalEffects,
    })),
    contracts: `https://cambridgetcg.com${DATA_OPERATION_PATH}`,
    authentication: {
      public: "Discovery, initialize, catalog.search, identity.resolve and datasets.list require no key.",
      protected:
        "Account-owned member price-read bearer (ctcg_member_…) in the Authorization header; agent keys from /account/agents grant no access. Derived market tools (market.indices, market.premiums, market.radar, market.reference, market.reference.history, account.usage) serve while DATA_API_READS=on under the account's plan limits. Active source-use pauses on raw observations return unavailable rather than empty success. key.end ends the key that sends it.",
      key_management: MEMBER_KEY_PAGE,
      delegated_oauth: false,
    },
    separate_from_agent_mcp:
      "Separate from /api/mcp (the same card search without a key, and tools for agents that hold an agent key).",
    headers: [
      "Content-Type: application/json",
      "Accept: application/json, text/event-stream",
      "Authorization: Bearer <ctcg_member_key> (for protected tools)",
      "Standard MCP clients (2025-11-25, 2025-06-18, 2024-11-05): initialize -> notifications/initialized -> tools/list -> tools/call.",
      `MCP ${DATA_MCP_VERSION} clients: MCP-Protocol-Version: ${DATA_MCP_VERSION}, Mcp-Method, Mcp-Name (for tools/call), and matching params._meta.`,
    ],
    metadata:
      "Standard MCP Streamable HTTP (2025-11-25 / 2025-06-18 / 2024-11-05) requires no custom headers beyond standard Content-Type/Accept/MCP-Protocol-Version. Draft 2026-07-28 requests require mirrored Mcp-Method/Mcp-Name headers and params._meta with the io.modelcontextprotocol/ prefix.",
    qualification:
      "Direct HTTP JSON-RPC handler verified in unit tests for both standard MCP Streamable HTTP (2025-11-25/2025-06-18/2024-11-05) and 2026-07-28. External host/SDK support requires separate verification.",
  };
}

/** What the discovery documents publish: the operations tools/list offers on this deployment. */
export const DATA_MCP_DISCOVERY = buildDataMcpDiscovery({ includeDerived: dataApiReadsPublished() });
