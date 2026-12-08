import {
  DATA_OPERATION_PATH,
  listDataOperations,
} from "@/lib/datafeed/data-operation-contracts";

/** Pure transport discovery; importing it performs no authentication or data read. */
export const DATA_MCP_VERSION = "2026-07-28";
export const DATA_MCP_PATH = "/api/mcp/data";
export const DATA_MCP_DISCOVERY = {
  endpoint: `https://cambridgetcg.com${DATA_MCP_PATH}`,
  protocol_version: DATA_MCP_VERSION,
  transport: "streamable-http",
  response_profile: "application/json",
  methods: ["server/discover", "tools/list", "tools/call"],
  operations: listDataOperations().map((operation) => ({
    name: operation.name,
    title: operation.title,
    authority: operation.authority,
    source_use: operation.sourceUse,
    operational_effects: operation.operationalEffects,
  })),
  contracts: `https://cambridgetcg.com${DATA_OPERATION_PATH}`,
  authentication: {
    public: "Discovery, identity.resolve and datasets.list require no key.",
    protected:
      "Account-owned member price-read bearer in the Authorization header; agent keys from /account/agents grant no access. Active source-use pauses (including Cardmarket API export while paused) return unavailable rather than empty success.",
    key_management: "https://cambridgetcg.com/account/data",
    delegated_oauth: false,
  },
  separate_from_agent_mcp:
    "Separate from /api/mcp (bearer-gated agent tools speaking Streamable HTTP JSON 2025-11-25 / 2025-06-18 / 2024-11-05).",
  headers: [
    "Content-Type: application/json",
    "Accept: application/json, text/event-stream",
    `MCP-Protocol-Version: ${DATA_MCP_VERSION}`,
    "Mcp-Method: request method",
    "Mcp-Name: tool name for tools/call",
  ],
  metadata:
    "Each request requires params._meta protocolVersion and clientCapabilities using the io.modelcontextprotocol/ prefix. Mirrored headers must match the body.",
  qualification:
    "Direct HTTP JSON-RPC handler verified in unit tests. External host/SDK support requires separate verification.",
};
