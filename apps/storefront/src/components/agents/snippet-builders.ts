import type { DataOperationDefinition } from "@/lib/datafeed/data-operation-contracts";
import { DATA_OPERATION_PATH } from "@/lib/datafeed/data-operation-contracts";
import {
  DATA_MCP_PATH,
  DATA_MCP_STANDARD_VERSIONS,
  DATA_MCP_VERSION,
} from "@/lib/agents/data-mcp-contract";

export type SnippetTransport = "curl" | "fetch" | "python" | "mcp-standard" | "mcp";
export type McpSnippetMethod = "tools/call" | "tools/list" | "server/discover";
export type StandardMcpSnippetMethod = "initialize" | "tools/list" | "tools/call";

export const PUBLIC_API_ORIGIN = "https://cambridgetcg.com";

function requiresMemberToken(authority: DataOperationDefinition["authority"]): boolean {
  return authority === "member-price-read" || authority === "member-data-api";
}

export interface HttpOperationRequestSpec {
  url: string;
  headers: Record<string, string>;
  body: {
    operation: string;
    arguments: Record<string, unknown>;
  };
}

export interface McpRequestSpec {
  url: string;
  headers: Record<string, string>;
  body: {
    jsonrpc: "2.0";
    id: number;
    method: McpSnippetMethod;
    params: Record<string, unknown>;
  };
}

function shellSingleQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

export function buildHttpOperationRequest(
  operation: Pick<DataOperationDefinition, "name" | "authority">,
  args: Record<string, unknown>,
  origin = PUBLIC_API_ORIGIN,
): HttpOperationRequestSpec {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (requiresMemberToken(operation.authority)) {
    headers.Authorization = "Bearer $CTCG_MEMBER_TOKEN";
  }
  return {
    url: `${origin}${DATA_OPERATION_PATH}`,
    headers,
    body: {
      operation: operation.name,
      arguments: args,
    },
  };
}

export function buildMcpRequest(
  method: McpSnippetMethod,
  operation?: Pick<DataOperationDefinition, "name" | "authority">,
  args: Record<string, unknown> = {},
  origin = PUBLIC_API_ORIGIN,
): McpRequestSpec {
  const meta = {
    "io.modelcontextprotocol/protocolVersion": DATA_MCP_VERSION,
    "io.modelcontextprotocol/clientCapabilities": {},
  };

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    "Mcp-Protocol-Version": DATA_MCP_VERSION,
    "Mcp-Method": method,
  };

  if (method === "tools/call") {
    if (!operation) {
      throw new Error("tools/call requires an operation definition");
    }
    headers["Mcp-Name"] = operation.name;
    if (requiresMemberToken(operation.authority)) {
      headers.Authorization = "Bearer $CTCG_MEMBER_TOKEN";
    }
    return {
      url: `${origin}${DATA_MCP_PATH}`,
      headers,
      body: {
        jsonrpc: "2.0",
        id: 1,
        method,
        params: {
          _meta: meta,
          name: operation.name,
          arguments: args,
        },
      },
    };
  }

  return {
    url: `${origin}${DATA_MCP_PATH}`,
    headers,
    body: {
      jsonrpc: "2.0",
      id: 1,
      method,
      params: {
        _meta: meta,
      },
    },
  };
}

export function formatCurlHttpSnippet(
  operation: Pick<DataOperationDefinition, "name" | "authority">,
  args: Record<string, unknown>,
  origin = PUBLIC_API_ORIGIN,
): string {
  const spec = buildHttpOperationRequest(operation, args, origin);
  const lines = [`curl ${spec.url} \\`, `  -H 'Content-Type: application/json' \\`];
  if (requiresMemberToken(operation.authority)) {
    lines.push(`  -H "Authorization: Bearer \${CTCG_MEMBER_TOKEN:?Set CTCG_MEMBER_TOKEN}" \\`);
  }
  lines.push(`  -d ${shellSingleQuote(JSON.stringify(spec.body))}`);
  return lines.join("\n");
}

export function formatFetchSnippet(
  operation: Pick<DataOperationDefinition, "name" | "authority">,
  args: Record<string, unknown>,
  origin = PUBLIC_API_ORIGIN,
): string {
  const spec = buildHttpOperationRequest(operation, args, origin);
  const authLine = requiresMemberToken(operation.authority)
    ? `    Authorization: \`Bearer \${process.env.CTCG_MEMBER_TOKEN}\`,\n`
    : "";
  const bodyJson = JSON.stringify(spec.body, null, 2)
    .split("\n")
    .map((line, index) => (index === 0 ? line : `  ${line}`))
    .join("\n");

  return [
    `const response = await fetch("${spec.url}", {`,
    `  method: "POST",`,
    `  headers: {`,
    `    "Content-Type": "application/json",`,
    ...(authLine ? [authLine.trimEnd()] : []),
    `  },`,
    `  body: JSON.stringify(${bodyJson}),`,
    `});`,
    `const payload = await response.json();`,
    `console.log(payload.availability, payload.freshness, payload.data);`,
  ].join("\n");
}

export function formatPythonSnippet(
  operation: Pick<DataOperationDefinition, "name" | "authority">,
  args: Record<string, unknown>,
  origin = PUBLIC_API_ORIGIN,
): string {
  const spec = buildHttpOperationRequest(operation, args, origin);
  const needsOs = requiresMemberToken(operation.authority);
  const headersLines = [`    "Content-Type": "application/json",`];
  if (needsOs) {
    headersLines.push(`    "Authorization": f"Bearer {os.environ['CTCG_MEMBER_TOKEN']}",`);
  }

  return [
    `import json${needsOs ? ", os" : ""}, urllib.request`,
    ``,
    `body = json.dumps(${JSON.stringify(spec.body)}).encode("utf-8")`,
    `req = urllib.request.Request(`,
    `    "${spec.url}",`,
    `    data=body,`,
    `    headers={`,
    ...headersLines,
    `    },`,
    `    method="POST",`,
    `)`,
    `with urllib.request.urlopen(req, timeout=15) as res:`,
    `    payload = json.loads(res.read().decode("utf-8"))`,
    `print(payload["availability"], payload["freshness"], payload["data"])`,
  ].join("\n");
}

export function formatMcpCurlSnippet(
  method: McpSnippetMethod,
  operation?: Pick<DataOperationDefinition, "name" | "authority">,
  args: Record<string, unknown> = {},
  origin = PUBLIC_API_ORIGIN,
): string {
  const spec = buildMcpRequest(method, operation, args, origin);
  const lines = [
    `curl ${spec.url} \\`,
    `  -H 'Content-Type: application/json' \\`,
    `  -H 'Accept: application/json, text/event-stream' \\`,
    `  -H 'Mcp-Protocol-Version: ${DATA_MCP_VERSION}' \\`,
    `  -H 'Mcp-Method: ${method}' \\`,
  ];
  if (method === "tools/call" && operation) {
    lines.push(`  -H 'Mcp-Name: ${operation.name}' \\`);
    if (requiresMemberToken(operation.authority)) {
      lines.push(`  -H "Authorization: Bearer \${CTCG_MEMBER_TOKEN:?Set CTCG_MEMBER_TOKEN}" \\`);
    }
  }
  lines.push(`  -d ${shellSingleQuote(JSON.stringify(spec.body))}`);
  return lines.join("\n");
}

export interface StandardMcpRequestSpec {
  url: string;
  headers: Record<string, string>;
  body: {
    jsonrpc: "2.0";
    id: number;
    method: StandardMcpSnippetMethod;
    params: Record<string, unknown>;
  };
}

export function buildStandardMcpRequest(
  method: StandardMcpSnippetMethod,
  operation?: Pick<DataOperationDefinition, "name" | "authority">,
  args: Record<string, unknown> = {},
  origin = PUBLIC_API_ORIGIN,
  protocolVersion: string = DATA_MCP_STANDARD_VERSIONS[0],
): StandardMcpRequestSpec {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
  };
  if (method !== "initialize") {
    headers["MCP-Protocol-Version"] = protocolVersion;
  }

  if (method === "initialize") {
    return {
      url: `${origin}${DATA_MCP_PATH}`,
      headers,
      body: {
        jsonrpc: "2.0",
        id: 1,
        method,
        params: {
          protocolVersion,
          capabilities: {},
          clientInfo: { name: "cambridge-data-client", version: "1.0.0" },
        },
      },
    };
  }

  if (method === "tools/call") {
    if (!operation) {
      throw new Error("tools/call requires an operation definition");
    }
    if (requiresMemberToken(operation.authority)) {
      headers.Authorization = "Bearer $CTCG_MEMBER_TOKEN";
    }
    return {
      url: `${origin}${DATA_MCP_PATH}`,
      headers,
      body: {
        jsonrpc: "2.0",
        id: 2,
        method,
        params: {
          name: operation.name,
          arguments: args,
        },
      },
    };
  }

  return {
    url: `${origin}${DATA_MCP_PATH}`,
    headers,
    body: {
      jsonrpc: "2.0",
      id: 2,
      method,
      params: {},
    },
  };
}

export function formatStandardMcpCurlSnippet(
  method: StandardMcpSnippetMethod,
  operation?: Pick<DataOperationDefinition, "name" | "authority">,
  args: Record<string, unknown> = {},
  origin = PUBLIC_API_ORIGIN,
  protocolVersion: string = DATA_MCP_STANDARD_VERSIONS[0],
): string {
  const spec = buildStandardMcpRequest(method, operation, args, origin, protocolVersion);
  const lines = [
    `curl ${spec.url} \\`,
    `  -H 'Content-Type: application/json' \\`,
    `  -H 'Accept: application/json, text/event-stream' \\`,
  ];
  if (method !== "initialize") {
    lines.push(`  -H 'MCP-Protocol-Version: ${protocolVersion}' \\`);
  }
  if (method === "tools/call" && operation && requiresMemberToken(operation.authority)) {
    lines.push(`  -H "Authorization: Bearer \${CTCG_MEMBER_TOKEN:?Set CTCG_MEMBER_TOKEN}" \\`);
  }
  lines.push(`  -d ${shellSingleQuote(JSON.stringify(spec.body))}`);
  return lines.join("\n");
}

export function formatStandardMcpClientConfig(origin = PUBLIC_API_ORIGIN): string {
  return JSON.stringify(
    {
      mcpServers: {
        "cambridge-tcg-data": {
          type: "http",
          url: `${origin}${DATA_MCP_PATH}`,
          headers: {
            Authorization: "Bearer ${CTCG_MEMBER_TOKEN}",
          },
        },
      },
    },
    null,
    2,
  );
}
