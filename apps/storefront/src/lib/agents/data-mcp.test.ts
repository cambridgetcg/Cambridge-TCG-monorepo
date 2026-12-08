import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ query: vi.fn() }));
import { DATA_MCP_VERSION, handleDataMcp } from "./data-mcp";

vi.mock("@/lib/catalog/card-batch", () => ({
  resolveCardBatch: vi.fn(async () => ({
    results: [
      {
        requested: "op-op01-001-en",
        status: "found",
        card: { sku: "op-op01-001-en", name: "Monkey.D.Luffy" },
      },
    ],
  })),
}));

vi.mock("@/lib/datafeed/member-keys", () => ({
  resolveMemberBearer: vi.fn(async () => ({
    ok: false,
    status: 401,
    resetSeconds: 60,
  })),
}));

function makeMcpRequest(
  method: string,
  params: Record<string, unknown>,
  extraHeaders: Record<string, string> = {},
) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    "MCP-Protocol-Version": DATA_MCP_VERSION,
    "Mcp-Method": method,
    ...extraHeaders,
  };
  return new Request("https://cambridgetcg.com/api/mcp/data", {
    method: "POST",
    headers,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method,
      params: {
        ...params,
        _meta: {
          "io.modelcontextprotocol/protocolVersion": DATA_MCP_VERSION,
          "io.modelcontextprotocol/clientCapabilities": {},
        },
      },
    }),
  });
}

describe("data-mcp (2026-07-28)", () => {
  it("answers server/discover with protocol version and tool capability", async () => {
    const res = await handleDataMcp(makeMcpRequest("server/discover", {}));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.result.supportedVersions).toEqual([DATA_MCP_VERSION]);
    expect(body.result.capabilities).toEqual({ tools: {} });
  });

  it("answers tools/list with canonical title, annotations.title, and example metadata", async () => {
    const res = await handleDataMcp(makeMcpRequest("tools/list", {}));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.result.tools).toHaveLength(4);
    const resolveTool = body.result.tools.find(
      (t: { name: string }) => t.name === "identity.resolve",
    );
    expect(resolveTool.title).toBe("Resolve a card");
    expect(resolveTool.annotations.title).toBe("Resolve a card");
    expect(resolveTool._meta["com.cambridgetcg/example"]).toEqual({
      sku: "op-op01-001-en",
    });
  });

  it("executes public tools/call datasets.list", async () => {
    const res = await handleDataMcp(
      makeMcpRequest(
        "tools/call",
        { name: "datasets.list", arguments: {} },
        { "Mcp-Name": "datasets.list" },
      ),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.result.isError).toBe(false);
    expect(body.result.structuredContent.operation).toBe("datasets.list");
  });

  it("returns sanitized issues in tools/call domain errors", async () => {
    const res = await handleDataMcp(
      makeMcpRequest(
        "tools/call",
        { name: "datasets.list", arguments: { unknownKey: "x" } },
        { "Mcp-Name": "datasets.list" },
      ),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.result.isError).toBe(true);
    expect(body.result.structuredContent.error.code).toBe("INVALID_INPUT");
    expect(body.result.structuredContent.error.issues.length).toBeGreaterThan(0);
    expect(JSON.stringify(body.result.structuredContent)).not.toContain(
      "unknownKey",
    );
  });

  it("rejects foreign origins with 403", async () => {
    const res = await handleDataMcp(
      makeMcpRequest("server/discover", {}, { Origin: "https://evil.example" }),
    );
    expect(res.status).toBe(403);
  });
});
