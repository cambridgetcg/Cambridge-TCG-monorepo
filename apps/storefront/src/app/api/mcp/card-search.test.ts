import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// The agent MCP's keyless card search beside the REST route it shares a
// function with, and what tools/list offers. Only the catalogue client and the
// database are replaced.
const { dbQuery } = vi.hoisted(() => ({ dbQuery: vi.fn() }));
vi.mock("@/lib/db", () => ({ query: dbQuery, transaction: vi.fn() }));
vi.mock("@/lib/wholesale/client", () => ({ fetchGames: vi.fn(), fetchPrices: vi.fn() }));

import { fetchGames, fetchPrices, type PriceItem } from "@/lib/wholesale/client";
import { GET as restSearch } from "@/app/api/v1/search/cards/route";
import { SWITCHED_OFF_TOOLS } from "@/lib/agents/tool-access";
import { AGENT_TOOLS } from "@/lib/agent-tools-catalog";
import { POST } from "./route";

const prices = vi.mocked(fetchPrices);
const card = (sku: string, name = "Monkey.D.Luffy"): PriceItem => ({
  sku, card_number: "OP01-001", set_code: "OP01", name, name_en: null,
  price_gbp: 4321.09, stock: 777, pending_stock: 0, image_url: null, set_name: null,
  rarity: null, category: null, updated_at: null,
});
const rpc = (method: string, params?: unknown, headers: Record<string, string> = {}) =>
  POST(new Request("https://cambridgetcg.example/api/mcp", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  }));
const search = async (args: unknown, headers?: Record<string, string>) => {
  const response = await rpc("tools/call", { name: "catalog.search", arguments: args }, headers);
  return { status: response.status, result: (await response.json()).result };
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  vi.mocked(fetchGames).mockResolvedValue([{ code: "onepiece", slug: "one-piece", name: "One Piece TCG", image_url: null, card_count: 1 }]);
  prices.mockResolvedValue({ items: [card("OP-OP01-001-JP-V1"), card("OP-OP01-001-EN")], count: 2, total: 2, channel: "", source: "wholesale-db" });
});

describe("catalog.search on the agent MCP", () => {
  it("finds what the open REST search finds, without a key and without reading one", async () => {
    const rest = (await (await restSearch(new NextRequest("https://cambridgetcg.example/api/v1/search/cards?game=op&q=OP01-001&limit=10"))).json());
    for (const headers of [{}, { Authorization: "Bearer nonsense" }] as Record<string, string>[]) {
      const { status, result } = await search({ game: "op", q: "OP01-001" }, headers);
      expect(status).toBe(200);
      expect(result.isError).toBe(false);
      const found = JSON.parse(result.content[0].text);
      expect(found.matches).toHaveLength(2);
      for (const key of ["input", "lookup", "matches", "summary"]) expect(found[key]).toEqual(rest.data[key]);
      expect(found.license).toBe(rest._meta.license);
      expect(found.next_step === null ? null : new URL(found.next_step).pathname).toBe(rest.data.next_step);
    }
    // The catalogue row holds a price and a stock count; neither comes out.
    const said = JSON.stringify((await search({ game: "op", q: "OP01-001" })).result);
    for (const held of ["4321", "777"]) expect(said).not.toContain(held);
    // No key lookup, no rate bucket: the database is not touched.
    expect(dbQuery).not.toHaveBeenCalled();
  });

  it("asks for ten unless told, and never for more than a hundred", async () => {
    for (const [args, limit] of [[{}, 10], [{ limit: 3 }, 3], [{ limit: 5000 }, 100], [{ limit: 0 }, 10]] as const) {
      prices.mockClear();
      await search({ game: "one-piece", q: "luffy", ...args });
      expect(prices).toHaveBeenCalledWith(expect.objectContaining({ q: "luffy", limit }));
    }
  });

  it("says what is missing, and tells an outage from no match", async () => {
    const missing = await search({ q: "luffy" });
    expect(missing.result.isError).toBe(true);
    expect(missing.result.content[0].text).toContain("game is required");

    prices.mockResolvedValue({ items: [], count: 0, total: 0, channel: "", source: "wholesale-db" });
    const none = JSON.parse((await search({ game: "op", q: "zzz" })).result.content[0].text);
    expect(none).toMatchObject({ matches: [], summary: { count: 0 }, next_step: null });

    prices.mockResolvedValue({ items: [], count: 0, total: 0, channel: "", source: "unavailable" });
    const down = await search({ game: "op", q: "luffy" });
    expect(down.status).toBe(503);
    expect(down.result.isError).toBe(true);
    expect(down.result._meta["cambridgetcg.com/refusal"]).toMatchObject({ reason_code: "source_unavailable", effect: "not_applied" });
  });
});

describe("what tools/list offers", () => {
  it("leaves out every switched-off tool, which still answers by name", async () => {
    for (const method of ["tools/list", "mcp.list_tools"]) {
      const names = (await (await rpc(method)).json()).result.tools.map((tool: { name: string }) => tool.name);
      expect(names, method).toContain("catalog.search");
      for (const off of [...SWITCHED_OFF_TOOLS, "agent.act"]) expect(names, `${method} ${off}`).not.toContain(off);
    }
    expect((await rpc("tools/call", { name: "prices.recent", arguments: { sku: "op-op01-001-ja" } })).status).toBe(401);
    // The example catalogue keeps them, labelled.
    for (const tool of AGENT_TOOLS) expect(SWITCHED_OFF_TOOLS.has(tool.dotted_name), tool.dotted_name).toBe(["paused", "status-only"].includes(tool.availability));
  });

  it("marks the reads as read-only and ending a key as destructive", async () => {
    const tools: { name: string; annotations: Record<string, boolean> }[] = (await (await rpc("tools/list")).json()).result.tools;
    const hints = Object.fromEntries(tools.map((tool) => [tool.name, tool.annotations]));
    const changes = ["agent.revoke_key", "coverage.hunt.contribute"];
    for (const tool of tools) {
      expect(tool.annotations.readOnlyHint, tool.name).toBe(!changes.includes(tool.name));
      expect(tool.annotations.openWorldHint, tool.name).toBe(false);
    }
    expect(hints["agent.revoke_key"].destructiveHint).toBe(true);
    expect(hints["coverage.hunt.contribute"].destructiveHint).toBe(false);
    expect(hints["catalog.search"]).toEqual({ readOnlyHint: true, destructiveHint: false, openWorldHint: false });
  });
});
