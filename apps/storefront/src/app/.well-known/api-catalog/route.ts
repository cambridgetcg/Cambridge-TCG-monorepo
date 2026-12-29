/**
 * /.well-known/api-catalog — the API catalog of RFC 9727, as an RFC 9264
 * linkset. It lists the APIs this host runs and, for each, where its contract,
 * its documentation and its state are.
 */
import { NextResponse } from "next/server";
import { DATA_MCP_PATH } from "@/lib/agents/data-mcp-contract";
import { DATA_OPERATION_PATH } from "@/lib/datafeed/data-operation-contracts";
import { API_CATALOG_LINK } from "@/lib/siblings";

const HOST = "https://cambridgetcg.com";
const link = (path: string, type: string, title: string) => ({ href: `${HOST}${path}`, type, title });
const JSON_TYPE = "application/json";
const HTML = "text/html";

const MCP_DISCOVERY = link("/.well-known/mcp.json", JSON_TYPE, "Transport, keys and tools of both MCP endpoints");
const DATA_TERMS = [link("/terms/data-api", HTML, "Data API terms")];
const DATA_GUIDE = [
  link("/auth.md", "text/markdown", "How an agent gets access, with a key and without one"),
  link("/agents/guides/data-operations", HTML, "Calling the data operations"),
];

const CATALOG = {
  linkset: [
    {
      anchor: `${HOST}/.well-known/api-catalog`,
      item: [
        { href: `${HOST}/api/v1`, title: "REST API: card search, cards, sets, plans and market data" },
        { href: `${HOST}${DATA_OPERATION_PATH}`, title: "Data operations over HTTP JSON" },
        { href: `${HOST}${DATA_MCP_PATH}`, title: "Data MCP: card search, and the same operations as MCP tools" },
        { href: `${HOST}/api/mcp`, title: "Agent MCP: card search, and tools for agents holding an agent key" },
      ],
    },
    {
      anchor: `${HOST}/api/v1`,
      "service-desc": [link("/api/openapi.json", JSON_TYPE, "OpenAPI 3.1 contract")],
      "service-doc": [link("/api", HTML, "API documentation"), link("/llms.txt", "text/plain", "Plain-text index")],
      "service-meta": [
        link("/api/v1/manifest", JSON_TYPE, "Directory of resources, with access and rights"),
        link("/api/v1/plans", JSON_TYPE, "Data plans: prices, limits and whether they are on sale"),
      ],
      status: [link("/api/v1/health", JSON_TYPE, "Whether the database answers, and when each job last ran")],
    },
    {
      anchor: `${HOST}${DATA_OPERATION_PATH}`,
      "service-desc": [link(DATA_OPERATION_PATH, JSON_TYPE, "GET returns each operation's JSON Schemas")],
      "service-doc": DATA_GUIDE,
      "terms-of-service": DATA_TERMS,
    },
    {
      anchor: `${HOST}${DATA_MCP_PATH}`,
      "service-doc": DATA_GUIDE,
      "service-meta": [MCP_DISCOVERY],
      "terms-of-service": DATA_TERMS,
    },
    {
      anchor: `${HOST}/api/mcp`,
      "service-doc": [link("/methodology/agents", HTML, "Agent keys and what they can do")],
      "service-meta": [MCP_DISCOVERY],
    },
  ],
} as const;

// Next answers HEAD from this handler; the RFC asks HEAD for the Link below.
export async function GET(): Promise<NextResponse> {
  return NextResponse.json(CATALOG, {
    headers: {
      "Content-Type": 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
      "Access-Control-Allow-Origin": "*",
      Link: API_CATALOG_LINK,
    },
  });
}
