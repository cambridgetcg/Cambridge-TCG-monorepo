import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ query: vi.fn() }));
import { DATA_MCP_VERSION, handleDataMcp } from "./data-mcp";

const mocks = vi.hoisted(() => ({
  dataApiBearer: vi.fn(),
  endKey: vi.fn(),
  search: vi.fn(),
}));

vi.mock("@/lib/search/card-search", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/search/card-search")>()),
  searchCards: mocks.search,
}));

vi.mock("@/lib/data-api/bearer", () => ({
  resolveDataApiBearer: mocks.dataApiBearer,
}));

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
    why: { reason: "missing" },
  })),
  endPresentedMemberKey: mocks.endKey,
}));

import { entitlementFor } from "@/lib/data-api/plans";

afterEach(() => {
  vi.unstubAllEnvs();
  mocks.dataApiBearer.mockReset();
  mocks.endKey.mockReset();
  mocks.search.mockReset();
});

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
  it("says in the first 512 characters what works now and what to ask a person for", async () => {
    const { result } = await (await handleDataMcp(makeMcpRequest("server/discover", {}))).json();
    const heard = result.instructions.slice(0, 512);
    for (const said of ["identity.resolve", "catalog.search", "https://cambridgetcg.com/key", "never in the chat", "key.end"]) expect(heard).toContain(said);
  });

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
    expect(body.result.tools).toHaveLength(6);
    const resolveTool = body.result.tools.find(
      (t: { name: string }) => t.name === "identity.resolve",
    );
    expect(resolveTool.title).toBe("Resolve a card");
    expect(resolveTool.annotations.title).toBe("Resolve a card");
    expect(resolveTool._meta["com.cambridgetcg/example"]).toEqual({
      sku: "op-op01-001-en",
    });
  });

  it("lists tools whose schemas are plain objects at the top, which the official SDK and the model APIs require", async () => {
    vi.stubEnv("DATA_API_READS", "on");
    const { result } = await (await handleDataMcp(makeMcpRequest("tools/list", {}))).json();
    vi.unstubAllEnvs();
    expect(result.tools).toHaveLength(12);
    for (const tool of result.tools) {
      expect(tool.inputSchema.type, tool.name).toBe("object");
      for (const word of ["oneOf", "anyOf", "allOf"]) expect(tool.inputSchema, tool.name).not.toHaveProperty(word);
      if (tool.name !== "catalog.search") expect(tool.outputSchema.type, tool.name).toBe("object");
    }
  });

  it("marks ending a key as the one tool that changes something, so an app can ask its person first", async () => {
    const { result } = await (await handleDataMcp(makeMcpRequest("tools/list", {}))).json();
    for (const tool of result.tools) {
      const ends = tool.name === "key.end";
      expect(tool.annotations, tool.name).toMatchObject({ readOnlyHint: !ends, destructiveHint: ends });
    }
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

function makeStandardMcpRequest(
  payload: Record<string, unknown>,
  extraHeaders: Record<string, string> = {},
) {
  return new Request("https://cambridgetcg.com/api/mcp/data", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      ...extraHeaders,
    },
    body: JSON.stringify({ jsonrpc: "2.0", ...payload }),
  });
}

describe("data-mcp (standard MCP Streamable HTTP 2025-11-25 / 2025-06-18 / 2024-11-05)", () => {
  it("answers initialize, notifications/initialized (202), and ping without custom 2026-07-28 headers", async () => {
    const initRes = await handleDataMcp(
      makeStandardMcpRequest({
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-11-25",
          capabilities: {},
          clientInfo: { name: "claude-desktop", version: "1.0.0" },
        },
      }),
    );
    expect(initRes.status).toBe(200);
    const initBody = await initRes.json();
    expect(initBody.result.protocolVersion).toBe("2025-11-25");
    expect(initBody.result.capabilities).toEqual({ tools: { listChanged: false } });
    expect(initBody.result.serverInfo.name).toBe("cambridgetcg-data");

    const notifRes = await handleDataMcp(
      makeStandardMcpRequest(
        { method: "notifications/initialized" },
        { "MCP-Protocol-Version": "2025-11-25" },
      ),
    );
    expect(notifRes.status).toBe(202);

    const pingRes = await handleDataMcp(
      makeStandardMcpRequest(
        { id: 2, method: "ping" },
        { "MCP-Protocol-Version": "2025-11-25" },
      ),
    );
    expect(pingRes.status).toBe(200);
    expect((await pingRes.json()).result).toEqual({});
  });

  it("lists 6 tools while DATA_API_READS is off and 12 tools (including derived market tools) when DATA_API_READS=on", async () => {
    const offRes = await handleDataMcp(
      makeStandardMcpRequest(
        { id: 1, method: "tools/list", params: {} },
        { "MCP-Protocol-Version": "2025-11-25" },
      ),
    );
    expect(offRes.status).toBe(200);
    expect((await offRes.json()).result.tools).toHaveLength(6);

    vi.stubEnv("DATA_API_READS", "on");
    const onRes = await handleDataMcp(
      makeStandardMcpRequest(
        { id: 2, method: "tools/list", params: {} },
        { "MCP-Protocol-Version": "2025-11-25" },
      ),
    );
    expect(onRes.status).toBe(200);
    const names = (await onRes.json()).result.tools.map((t: { name: string }) => t.name);
    expect(names).toContain("market.indices");
    expect(names).toContain("market.premiums");
    expect(names).toContain("market.radar");
    expect(names).toContain("market.reference");
    expect(names).toContain("market.reference.history");
    expect(names).toContain("account.usage");
    expect(names).toHaveLength(12);
  });

  it("finds a card without a key, by the same function as the other address, so one address is enough", async () => {
    mocks.search.mockResolvedValueOnce({ ok: true, data: { input: { game: "op", q: "OP01-001" }, lookup: { limit: 10, truncated: false }, matches: [], summary: { count: 0 }, next_step: null } });
    const call = (args: Record<string, unknown>) => handleDataMcp(
      makeStandardMcpRequest({ id: 7, method: "tools/call", params: { name: "catalog.search", arguments: args } }, { "MCP-Protocol-Version": "2025-11-25" }),
    );
    const found = (await (await call({ game: "op", q: "OP01-001" })).json()).result;
    expect(mocks.search).toHaveBeenCalledWith({ game: "op", q: "OP01-001", limit: 10 });
    expect(found.isError).toBe(false);
    expect(found.structuredContent).toMatchObject({ input: { game: "op", q: "OP01-001" }, license: "NOASSERTION" });
    expect(JSON.parse(found.content[0].text)).toEqual(found.structuredContent);
    const wrong = (await (await call({ q: "OP01-001" })).json()).result;
    expect(wrong).toMatchObject({ isError: true, structuredContent: { error: { code: "invalid_input" } } });
    mocks.search.mockRejectedValueOnce(new Error("DATABASE_URL=secret"));
    const down = await call({ game: "op", q: "OP01-001" });
    expect(down.status).toBe(500);
    expect(await down.text()).not.toContain("secret");
    expect(mocks.dataApiBearer).not.toHaveBeenCalled();
  });

  it("ends the key a call came with, over MCP too", async () => {
    mocks.endKey.mockResolvedValueOnce({ ok: true, state: "ended", key: { name: "notebook", startsWith: "ctcg_member_abcdefg", endsAt: "2027-03-29T12:00:00.000Z" }, otherLiveKeys: 0 });
    const response = await handleDataMcp(
      makeStandardMcpRequest(
        { id: 8, method: "tools/call", params: { name: "key.end", arguments: { confirm: true } } },
        { "MCP-Protocol-Version": "2025-11-25", Authorization: "Bearer ctcg_member_fixture" },
      ),
    );
    expect(mocks.endKey).toHaveBeenCalledWith("Bearer ctcg_member_fixture", true);
    expect((await response.json()).result.structuredContent.data).toMatchObject({ state: "ended", ended: true });
  });

  it("puts the app's own name in the link it passes on, and never the address of the data page, which Claude Code hides", async () => {
    vi.stubEnv("DATA_API_READS", "on");
    mocks.dataApiBearer.mockResolvedValue({ ok: false, status: 401, why: { reason: "missing" } });
    const refusedFor = async (userAgent: string) => (await (await handleDataMcp(
      makeStandardMcpRequest(
        { id: 9, method: "tools/call", params: { name: "market.indices", arguments: { game: "one-piece" } } },
        { "MCP-Protocol-Version": "2025-11-25", "User-Agent": userAgent },
      ),
    )).json()).result;
    const known = await refusedFor("claude-code/2.1.354 (sdk-cli)");
    expect(known.content[0].text).toContain("https://cambridgetcg.com/key?for=Claude%20Code ");
    expect(known.content[0].text).not.toContain("/account/data");
    expect(known.structuredContent.error).toMatchObject({ code: "UNAUTHORIZED", reason_code: "missing_credentials" });
    expect((await refusedFor("node")).content[0].text).toContain("https://cambridgetcg.com/key and");
  });

  it("executes public tools and authenticated derived account.usage over standard MCP", async () => {
    vi.stubEnv("DATA_API_READS", "on");
    const pubRes = await handleDataMcp(
      makeStandardMcpRequest(
        { id: 3, method: "tools/call", params: { name: "datasets.list", arguments: {} } },
        { "MCP-Protocol-Version": "2025-06-18" },
      ),
    );
    expect(pubRes.status).toBe(200);
    expect((await pubRes.json()).result.structuredContent.operation).toBe("datasets.list");

    mocks.dataApiBearer.mockResolvedValueOnce({ ok: false, status: 401, why: { reason: "missing" } });
    const unauthRes = await handleDataMcp(
      makeStandardMcpRequest(
        { id: 4, method: "tools/call", params: { name: "account.usage", arguments: {} } },
        { "MCP-Protocol-Version": "2025-11-25" },
      ),
    );
    // A tool error the app hands to its model, with where a key comes from.
    expect(unauthRes.status).toBe(200);
    const refused = (await unauthRes.json()).result;
    expect(refused.isError).toBe(true);
    expect(refused.content[0].text).toContain("https://cambridgetcg.com/key");
    expect(refused.structuredContent.error.code).toBe("UNAUTHORIZED");

    mocks.dataApiBearer.mockResolvedValueOnce({
      ok: true,
      actor: { userId: "trader-1" },
      key: { id: "key-1", name: "desk", madeAt: "2098-10-01T00:00:00.000Z", endsAt: "2099-01-01T00:00:00.000Z" },
      entitlement: entitlementFor("pro"),
      minute: { limit: 120, remaining: 119, resetSeconds: 50 },
      month: { start: "2026-12-01", limit: 300_000, remaining: 299_999, used: 1, resetSeconds: 1_000_000 },
    });
    const okRes = await handleDataMcp(
      makeStandardMcpRequest(
        { id: 5, method: "tools/call", params: { name: "account.usage", arguments: {} } },
        {
          "MCP-Protocol-Version": "2025-11-25",
          Authorization: "Bearer ctcg_member_fixture",
        },
      ),
    );
    expect(okRes.status).toBe(200);
    const okBody = await okRes.json();
    expect(okBody.result.isError).toBe(false);
    expect(okBody.result.structuredContent.data.plan.id).toBe("pro");
  });

  it("refuses unknown protocol versions with -32022 listing all supported versions", async () => {
    const res = await handleDataMcp(
      makeStandardMcpRequest(
        { id: 6, method: "tools/list" },
        { "MCP-Protocol-Version": "2025-03-26" },
      ),
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe(-32022);
    expect(body.error.data.supported).toContain("2025-11-25");
    expect(body.error.data.supported).toContain(DATA_MCP_VERSION);
  });
});
