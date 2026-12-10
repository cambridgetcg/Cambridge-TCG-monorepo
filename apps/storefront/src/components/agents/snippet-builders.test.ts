import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ query: vi.fn(), getPool: vi.fn() }));
import {
  buildHttpOperationRequest,
  buildMcpRequest,
  buildStandardMcpRequest,
  formatCurlHttpSnippet,
  formatFetchSnippet,
  formatMcpCurlSnippet,
  formatPythonSnippet,
  formatStandardMcpClientConfig,
  formatStandardMcpCurlSnippet,
} from "./snippet-builders";
import { listDataOperations } from "@/lib/datafeed/data-operation-contracts";
import { handleDataMcp } from "@/lib/agents/data-mcp";
import { POST as postDataOperations } from "@/app/api/v1/data/operations/route";

describe("agent workbench snippet builders", () => {
  it("generates HTTP requests that succeed against the real /api/v1/data/operations handler for datasets.list", async () => {
    const datasetsOp = listDataOperations().find((op) => op.name === "datasets.list")!;
    const spec = buildHttpOperationRequest(datasetsOp, {});
    const response = await postDataOperations(
      new Request(spec.url, {
        method: "POST",
        headers: spec.headers,
        body: JSON.stringify(spec.body),
      }),
    );

    expect(response.status).toBe(200);
    const payload = (await response.json()) as {
      operation: string;
      availability: string;
      data: { datasets: unknown[] };
    };
    expect(payload.operation).toBe("datasets.list");
    expect(payload.availability).toBe("available");
    expect(payload.data.datasets.length).toBeGreaterThan(0);
  });

  it("generates MCP 2026-07-28 requests that pass every header/metadata check in handleDataMcp", async () => {
    const datasetsOp = listDataOperations().find((op) => op.name === "datasets.list")!;
    for (const [method, op, args] of [
      ["server/discover", undefined, {}],
      ["tools/list", undefined, {}],
      ["tools/call", datasetsOp, {}],
    ] as const) {
      const spec = buildMcpRequest(method, op, args);
      const response = await handleDataMcp(
        new Request(spec.url, {
          method: "POST",
          headers: spec.headers,
          body: JSON.stringify(spec.body),
        }),
      );
      expect(response.status).toBe(200);
      const payload = (await response.json()) as {
        jsonrpc: string;
        result?: Record<string, unknown>;
        error?: unknown;
      };
      expect(payload.jsonrpc).toBe("2.0");
      expect(payload.error).toBeUndefined();
      expect(payload.result).toBeDefined();
    }
  });

  it("uses scoped environment variables for member-protected operations and never embeds key prefixes", () => {
    const readOp = listDataOperations().find((op) => op.name === "observations.read")!;
    const snippets = [
      formatCurlHttpSnippet(readOp, { game: "one-piece", limit: 10 }),
      formatFetchSnippet(readOp, { game: "one-piece", limit: 10 }),
      formatPythonSnippet(readOp, { game: "one-piece", limit: 10 }),
      formatMcpCurlSnippet("tools/call", readOp, { game: "one-piece", limit: 10 }),
    ];

    for (const snippet of snippets) {
      expect(snippet).toContain("CTCG_MEMBER_TOKEN");
      expect(snippet).toContain("Authorization");
      expect(snippet).not.toContain("ctcg_member_");
    }

    const mcpSnippet = snippets[3];
    expect(mcpSnippet).toContain("Accept: application/json, text/event-stream");
    expect(mcpSnippet).toContain("Mcp-Protocol-Version: 2026-07-28");
    expect(mcpSnippet).toContain("Mcp-Method: tools/call");
    expect(mcpSnippet).toContain("Mcp-Name: observations.read");
  });

  it("omits Authorization headers from public operation snippets", () => {
    const publicOp = listDataOperations().find((op) => op.name === "datasets.list")!;
    for (const snippet of [
      formatCurlHttpSnippet(publicOp, {}),
      formatFetchSnippet(publicOp, {}),
      formatPythonSnippet(publicOp, {}),
      formatMcpCurlSnippet("tools/call", publicOp, {}),
      formatStandardMcpCurlSnippet("tools/call", publicOp, {}),
    ]) {
      expect(snippet).not.toContain("Authorization");
      expect(snippet).not.toContain("CTCG_MEMBER_TOKEN");
    }
  });

  it("generates standard MCP Streamable HTTP (2025-11-25) requests that succeed against handleDataMcp", async () => {
    const datasetsOp = listDataOperations().find((op) => op.name === "datasets.list")!;
    for (const [method, op, args] of [
      ["initialize", undefined, {}],
      ["tools/list", undefined, {}],
      ["tools/call", datasetsOp, {}],
    ] as const) {
      const spec = buildStandardMcpRequest(method, op, args);
      const response = await handleDataMcp(
        new Request(spec.url, {
          method: "POST",
          headers: spec.headers,
          body: JSON.stringify(spec.body),
        }),
      );
      expect(response.status).toBe(200);
      const payload = (await response.json()) as {
        jsonrpc: string;
        result?: Record<string, unknown>;
        error?: unknown;
      };
      expect(payload.jsonrpc).toBe("2.0");
      expect(payload.error).toBeUndefined();
      expect(payload.result).toBeDefined();
    }

    const config = formatStandardMcpClientConfig();
    expect(config).toContain("https://cambridgetcg.com/api/mcp/data");
    expect(config).toContain("${CTCG_MEMBER_TOKEN}");
    expect(config).not.toContain("ctcg_member_");
  });

  it("attaches Authorization Bearer $CTCG_MEMBER_TOKEN to member-data-api derived operations", () => {
    const indicesOp = listDataOperations({ includeDerived: true }).find(
      (op) => op.name === "market.indices",
    )!;
    for (const snippet of [
      formatCurlHttpSnippet(indicesOp, { game: "one-piece", scope: "sets" }),
      formatFetchSnippet(indicesOp, { game: "one-piece", scope: "sets" }),
      formatPythonSnippet(indicesOp, { game: "one-piece", scope: "sets" }),
      formatMcpCurlSnippet("tools/call", indicesOp, { game: "one-piece", scope: "sets" }),
      formatStandardMcpCurlSnippet("tools/call", indicesOp, { game: "one-piece", scope: "sets" }),
    ]) {
      expect(snippet).toContain("CTCG_MEMBER_TOKEN");
      expect(snippet).toContain("Authorization");
      expect(snippet).not.toContain("ctcg_member_");
    }
  });
});
