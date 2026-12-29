import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({
  noDatabase: vi.fn(async () => { throw new Error("no database in this test"); }),
  bearer: vi.fn(), memberBearer: vi.fn(), endKey: vi.fn(),
  candidates: vi.fn(), card: vi.fn(), indices: vi.fn(), prices: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ query: mocks.noDatabase, transaction: mocks.noDatabase }));
vi.mock("@/lib/data-api/bearer", () => ({ resolveDataApiBearer: mocks.bearer }));
vi.mock("@/lib/datafeed/member-keys", async (original) => ({
  ...(await original<typeof import("@/lib/datafeed/member-keys")>()),
  resolveMemberBearer: mocks.memberBearer, endPresentedMemberKey: mocks.endKey,
}));
vi.mock("@/lib/search/catalog-lookup", async (original) => ({
  ...(await original<typeof import("@/lib/search/catalog-lookup")>()), fetchSearchCandidates: mocks.candidates,
}));
vi.mock("@/lib/universal/card", async (original) => ({
  ...(await original<typeof import("@/lib/universal/card")>()), readUniversalCard: mocks.card,
}));
vi.mock("@/lib/data-api/reads", async (original) => ({
  ...(await original<typeof import("@/lib/data-api/reads")>()), readMarketIndices: mocks.indices,
}));
vi.mock("@/lib/prices/member-feed", async (original) => ({
  ...(await original<typeof import("@/lib/prices/member-feed")>()), readMemberPrices: mocks.prices,
}));
// Card art for a practice game comes from another service; the game starts without it.
vi.mock("@/lib/play/starter-resolve", () => ({ resolveStarter: async () => null }));

import { skuIdentity } from "@cambridge-tcg/sku";
import * as dataMcp from "@/app/api/mcp/data/route";
import * as operationsRoute from "@/app/api/v1/data/operations/route";
import * as indicesRoute from "@/app/api/v1/market/indices/route";
import * as practiceRoute from "@/app/api/v1/play/practice/route";
import * as searchRoute from "@/app/api/v1/search/cards/route";
import * as cardRoute from "@/app/api/v1/universal/card/[sku]/route";
import { MEMBER_KEY_EXPIRES_HEADER, MEMBER_KEY_REASON_CODES, memberKeyLink } from "@/lib/data-api/key-refusal";
import { DATA_API_PLAN_IDS, DATA_API_PLANS, entitlementFor } from "@/lib/data-api/plans";
import { AGENT_ACCESS_GUIDE, NO_SELF_REGISTRATION } from "@/lib/data-api/posture";
import { ALL_DATA_OPERATION_DEFINITIONS } from "@/lib/datafeed/data-operation-contracts";
import { MEMBER_KEY_LIFETIMES, memberKeyLifetimeLabel } from "@/lib/datafeed/member-key-life";
import { MEMBER_REQUESTS_PER_MINUTE, memberKeyFromHeader, mintMemberSecret } from "@/lib/datafeed/member-keys";
import { errandDiscoveryLinkHeader } from "@/lib/siblings";
import nextConfig from "../../../next.config";
import { buildAuthGuide } from "./guide";
import { GET } from "./route";

const HOST = "https://cambridgetcg.com";
const TOKEN = mintMemberSecret().token;
const KEY = { id: "key-1", name: "desk", madeAt: "2026-12-29T00:00:00.000Z", endsAt: "2099-01-01T00:00:00.000Z" };
const env = (values: Record<string, string> = {}) => ({ NODE_ENV: "production", ...values }) as unknown as NodeJS.ProcessEnv;
const served = env({ DATA_API_READS: "on" });
const section = (guide: string, title: string) => guide.split(/^## /m).find((part) => part.startsWith(`${title}\n`)) ?? "";
/** What a section's list explains, in its order. */
const listed = (text: string) => [...text.matchAll(/^- (?:\d+ )?`([^`]+)`:/gm)].map((match) => match[1]);

/** A curl command as the request it sends, with a real-looking key in it. */
function requestOf(command: string): NextRequest {
  const line = command.replaceAll("\\\n", " ").replace(/\$\{CTCG_MEMBER_TOKEN[^}]*\}/, TOKEN);
  const body = /-d '([^']*)'/.exec(line)?.[1];
  const headers = [...line.matchAll(/-H (?:'([^']*)'|"([^"]*)")/g)].map((match) => (match[1] ?? match[2]).split(/: (.*)/s, 2) as [string, string]);
  return new NextRequest(/https:\/\/[^\s']+/.exec(line)![0], { method: body === undefined ? "GET" : "POST", headers, body });
}
const commands = (guide: string) => [...guide.matchAll(/```sh\n([\s\S]*?)\n```/g)].map((match) => match[1]);
const DOORS: Record<string, (request: NextRequest) => Response | Promise<Response>> = {
  "GET /api/v1/search/cards": searchRoute.GET,
  "GET /api/v1/universal/card/op-op01-001-ja": (request) => cardRoute.GET(request, { params: Promise.resolve({ sku: request.nextUrl.pathname.split("/").at(-1)! }) }),
  "POST /api/v1/play/practice": practiceRoute.POST,
  "POST /api/v1/data/operations": operationsRoute.POST,
  "GET /api/v1/market/indices": indicesRoute.GET,
};
const call = (command: string) => {
  const request = requestOf(command);
  const door = DOORS[`${request.method} ${request.nextUrl.pathname}`];
  expect(door, `no handler here for: ${command}`).toBeDefined();
  return door(request);
};
const mcp = async (name: string, args: Record<string, unknown>) => (await (await dataMcp.POST(new Request(`${HOST}/api/mcp/data`, {
  method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${TOKEN}` },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
}))).json()).result;

/** Whether the app answers at a path: a route, a page, [slots] included. */
function answers(path: string, dir = join(process.cwd(), "src/app")): boolean {
  const [head, ...rest] = path.split("/").filter(Boolean);
  if (!head) return ["route.ts", "page.tsx"].some((file) => existsSync(join(dir, file)));
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && (entry.name === head || /^\[\w+\]$/.test(entry.name)))
    .some((entry) => answers(rest.join("/"), join(dir, entry.name)));
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("no network in this test"); }));
  vi.stubEnv("DATA_API_READS", "on");
  const entitlement = entitlementFor("free");
  const accepted = {
    ok: true, actor: { userId: "member" }, key: KEY, entitlement,
    minute: { limit: 30, remaining: 29, resetSeconds: 20 },
    month: { start: "2026-12-01", limit: 25_000, remaining: 24_999, used: 1, resetSeconds: 400_000 },
  };
  mocks.bearer.mockImplementation(async (header: string | null) =>
    memberKeyFromHeader(header) ? accepted : { ok: false, status: 401, why: { reason: "missing" } });
  mocks.memberBearer.mockImplementation(async (header: string | null) =>
    memberKeyFromHeader(header) ? { ok: true, actor: { userId: "member" }, key: KEY, remaining: 29, resetSeconds: 20 } : { ok: false, status: 401, why: { reason: "missing" } });
  mocks.candidates.mockResolvedValue({ source: "catalog", items: [], truncated: false });
  mocks.card.mockResolvedValue({ card: { document: { "@kind": "card" } }, miss: null });
  mocks.indices.mockResolvedValue({ status: "empty", items: [], nextCursor: null, ceiling: null, asOf: null, count: 0, complete: true, history: { days: 30, start: null, clipped: true } });
  mocks.prices.mockResolvedValue({ status: "empty", items: [], count: 0, total: 0, nextCursor: null, watermark: null, asOf: null, complete: true });
});
afterEach(() => {
  expect(fetch).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("/auth.md", () => {
  it("is open to all as Markdown, and kept for five minutes at most", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    expect(response.headers.get("cache-control")).toBe("public, max-age=300, s-maxage=300");
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(response.headers.get("link")).toBe(errandDiscoveryLinkHeader());
    expect(response.headers.has("set-cookie")).toBe(false);
    expect(await response.text()).toBe(buildAuthGuide());
    expect(answers(new URL(AGENT_ACCESS_GUIDE).pathname)).toBe(true);
  });

  it.each([["with the derived reads", served], ["without them", env()]])("makes only calls that work, %s", async (_state, state) => {
    vi.stubEnv("DATA_API_READS", state.DATA_API_READS ?? "");
    const examples = commands(buildAuthGuide(state));
    expect(examples.length).toBeGreaterThan(3);
    for (const command of examples) {
      const response = await call(command);
      expect(response.status, command).toBe(200);
      expect(await response.text(), command).not.toContain('"error"');
    }
    // An example that needs a key takes it from the environment, never from the page.
    expect(buildAuthGuide(state)).not.toMatch(/ctcg_member_[A-Za-z0-9_-]{8}/);
    expect(skuIdentity("op-op01-001-ja")).toMatchObject({ game: "op", lang: "ja" });
  });

  it.each([["with the derived reads", served], ["without them", env()]])("names only addresses that answer, %s", async (_state, state) => {
    const sentOn = (await nextConfig.redirects!()).map((rule) => rule.source);
    const paths = [...buildAuthGuide(state).matchAll(/https:\/\/cambridgetcg\.com(\/[\w./-]*)/g)].map((match) => match[1].replace(/\.$/, ""));
    expect(paths.length).toBeGreaterThan(10);
    for (const path of new Set(paths)) expect(answers(path) || sentOn.includes(path), path).toBe(true);
  });

  it.each(["on", ""])("lists the tools the address offers, with DATA_API_READS=%j", async (flag) => {
    vi.stubEnv("DATA_API_READS", flag);
    const guide = buildAuthGuide(env({ DATA_API_READS: flag }));
    const list = await (await dataMcp.POST(new Request(`${HOST}/api/mcp/data`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    }))).json();
    const tools: { name: string; _meta: Record<string, string> }[] = list.result.tools;
    const needs = (authority: string) => tools.filter((tool) => tool._meta["com.cambridgetcg/authority"] === authority).map((tool) => tool.name);
    const open = section(guide, "Open, without a key");
    expect([...open.matchAll(/`([\w.]+)`/g)].map((match) => match[1])).toEqual(needs("public"));
    expect(listed(section(guide, "With a key from your person")).sort()).toEqual([...needs("member-price-read"), ...needs("member-data-api")].sort());
    // key.end is the one tool left, and it has its own place.
    expect(needs("member-key")).toEqual(["key.end"]);
    expect(section(guide, "How a key ends")).toContain("`key.end`");
    // Nothing else in the guide passes for a tool.
    for (const [, name] of guide.matchAll(/`((?:[a-z]+\.)+[a-z]+)`/g)) expect(tools.map((tool) => tool.name)).toContain(name);
  });

  it("explains each reason code once, and the 403 and 429 a working key can meet", async () => {
    const refused = section(buildAuthGuide(served), "When you are refused");
    expect(listed(refused)).toEqual([...MEMBER_KEY_REASON_CODES, "INSUFFICIENT_TIER", "RATE_LIMITED"]);
    const [, more] = /`ctcg_member_` and (\d+) more characters/.exec(refused)!;
    expect(TOKEN).toHaveLength("ctcg_member_".length + Number(more));

    // Where the guide says to look: over HTTP, and over MCP.
    mocks.bearer.mockResolvedValue({ ok: false, status: 401, why: { reason: "expired", on: KEY.madeAt } });
    const usage = { operation: "account.usage", arguments: {} };
    const post = (body: unknown) => operationsRoute.POST(new Request(`${HOST}/api/v1/data/operations`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));
    const http = await post(usage);
    expect([http.status, (await http.json()).error.reason_code]).toEqual([401, "key_expired"]);
    expect(await mcp("account.usage", {})).toMatchObject({ isError: true, structuredContent: { error: { reason_code: "key_expired" } } });

    mocks.bearer.mockResolvedValue({ ok: false, status: 429, window: "minute", limit: 30, resetSeconds: 17 });
    const limited = await post(usage);
    expect([limited.status, limited.headers.get("retry-after"), (await limited.json()).error.code]).toEqual([429, "17", "RATE_LIMITED"]);
    expect(await mcp("account.usage", {})).toMatchObject({ isError: true, structuredContent: { error: { code: "RATE_LIMITED", retryAfter: 17 } } });
    mocks.bearer.mockReset().mockResolvedValue({ ok: true, actor: { userId: "member" }, key: KEY, entitlement: entitlementFor("free") });
    const denied = await post({ operation: "market.radar", arguments: { game: "one-piece" } });
    expect([denied.status, (await denied.json()).error.code]).toEqual([403, "INSUFFICIENT_TIER"]);
    expect(await mcp("market.radar", { game: "one-piece" })).toMatchObject({ isError: true, structuredContent: { error: { code: "INSUFFICIENT_TIER" } } });

    // A range that starts too early is an answer, and says where it was cut.
    expect(refused).toContain("`history` in the answer says `clipped: true`");
    const cut = await mcp("market.indices", { game: "one-piece", from: "2024-01-01" });
    expect(cut).toMatchObject({ isError: false, structuredContent: { data: { history: { clipped: true } } } });
  });

  it("gives each plan's own limits", () => {
    const rows = buildAuthGuide(served).split("\n").filter((line) => line.startsWith("| ")).slice(2).map((line) => line.split("|").slice(1, -1).map((cell) => cell.trim().replaceAll(",", "")));
    expect(rows).toEqual(DATA_API_PLAN_IDS.map((id) => DATA_API_PLANS[id]).map((plan) =>
      [plan.name, String(plan.requestsPerMinutePerKey), String(plan.requestsPerMonthPerAccount), String(plan.maxActiveKeys), plan.historyDays === null ? "all" : String(plan.historyDays)]));
    expect(buildAuthGuide(env())).not.toContain("| Free |");
    // The raw price reads have one limit of their own, whatever the plan.
    expect(buildAuthGuide(served)).toContain(`\`observations.read\` and \`observations.explain\` stop at ${MEMBER_REQUESTS_PER_MINUTE} requests a minute for each key`);
  });

  it("hands over the page that makes a key, with every life a person can pick", () => {
    const steps = section(buildAuthGuide(served), "With a key from your person");
    expect(steps).toContain(memberKeyLink("YOUR-NAME"));
    for (const days of MEMBER_KEY_LIFETIMES) expect(steps).toContain(memberKeyLifetimeLabel(days));
    expect(steps).toContain(`Bearer ${TOKEN.slice(0, "ctcg_member_".length)}`);
  });

  it("says new accounts are closed only while they are, and always that an agent can't sign itself up", () => {
    const closed = /accounts are closed/;
    expect(buildAuthGuide(served)).toMatch(closed);
    expect(buildAuthGuide(env({ ACCOUNT_ADMISSION_MODE: "paused" }))).toMatch(closed);
    const open = buildAuthGuide(env({ ACCOUNT_ADMISSION_MODE: "reviewed-adult-terms-v1" }));
    expect(open).not.toMatch(closed);
    for (const guide of [buildAuthGuide(served), open]) expect(guide).toContain(NO_SELF_REGISTRATION);
  });

  it("tells the truth about ending a key: a look changes nothing, and the time it ends is sent", async () => {
    const ends = section(buildAuthGuide(served), "How a key ends");
    expect(ends).toContain("`confirm: true`");
    const key = { name: "desk", startsWith: TOKEN.slice(0, 19), endsAt: KEY.endsAt };
    mocks.endKey.mockImplementation(async (_header: string, confirm: boolean) => ({ ok: true, state: confirm ? "ended" : "live", key, otherLiveKeys: 0 }));
    expect((await mcp("key.end", {})).structuredContent.data).toMatchObject({ state: "live", ended: false });
    expect((await mcp("key.end", { confirm: true })).structuredContent.data).toMatchObject({ state: "ended", ended: true });
    expect(mocks.endKey.mock.calls.map(([, confirm]) => confirm)).toEqual([false, true]);

    expect(ends).toContain(`\`${MEMBER_KEY_EXPIRES_HEADER}\``);
    const plain = commands(buildAuthGuide(served)).find((command) => command.includes("/api/v1/market/"))!;
    expect((await call(plain)).headers.get(MEMBER_KEY_EXPIRES_HEADER)).toBe(KEY.endsAt);
    // The notice comes with every tool that takes the key, and only near the end.
    expect((await mcp("account.usage", {})).structuredContent).not.toHaveProperty("notice");
    const near = { ...KEY, endsAt: new Date(Date.now() + 86_400_000).toISOString() };
    mocks.bearer.mockResolvedValue({ ...(await mocks.bearer(`Bearer ${TOKEN}`)), key: near });
    expect((await mcp("account.usage", {})).structuredContent.notice).toContain("This key ends on");
    for (const { name, outputSchema } of ALL_DATA_OPERATION_DEFINITIONS) expect(outputSchema.properties, name).toHaveProperty("notice");

    // When it was us, whoever sends the key next hears that.
    expect(ends).toContain("We can end it too");
    mocks.bearer.mockResolvedValue({ ok: false, status: 401, why: { reason: "ended", on: KEY.madeAt, by: "staff" } });
    expect((await mcp("account.usage", {})).content[0].text).toContain("by Cambridge TCG");
  });

  it("gives the address the contact page gives, and asks for no key", () => {
    const lost = section(buildAuthGuide(served), "Lost or leaked");
    const [address] = /[\w.]+@cambridgetcg\.com/.exec(lost)!;
    expect(readFileSync(join(process.cwd(), "src/app/contact/page.tsx"), "utf8")).toContain(`mailto:${address}`);
    expect(lost).toContain("Never send the key itself");
  });
});
