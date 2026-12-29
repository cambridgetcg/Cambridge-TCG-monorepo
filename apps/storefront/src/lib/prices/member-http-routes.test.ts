import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MemberPriceItem, MemberPricePage } from "./member-feed-types";
import { DISPLAY_ONLY_INPUT_NOT_EXPORTED, MemberPriceQueryError } from "./member-feed-types";
vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({ session: vi.fn(), bearer: vi.fn(), read: vi.fn(), parse: vi.fn(), mint: vi.fn(), list: vi.fn(), revoke: vi.fn(), endAll: vi.fn(), signOut: vi.fn() }));
vi.mock("@/lib/prices/member-access", () => ({ getMemberSessionActor: mocks.session }));
vi.mock("@/lib/prices/member-feed", async () => ({ ...await import("./member-feed-types"), readMemberPrices: mocks.read, parseMemberPriceQuery: mocks.parse }));
vi.mock("@/lib/datafeed/member-keys", () => ({
  resolveMemberBearer: mocks.bearer, createMemberKey: mocks.mint, listMemberKeys: mocks.list, revokeMemberKey: mocks.revoke, endAllMemberKeys: mocks.endAll,
  MemberKeyError: class extends Error {},
}));
vi.mock("@/lib/auth/sessions", () => ({ endAllSessions: mocks.signOut }));
import * as feed from "@/app/api/v1/member-prices/route";
import * as download from "@/app/api/account/prices/export/route";
import * as keys from "@/app/api/account/data/keys/route";
import * as signOut from "@/app/api/account/sign-out-everywhere/route";
import { MEMBER_CSV_COLUMNS, memberCsvCell } from "./member-export";

const item: MemberPriceItem = {
  id: "1", source: "cardmarket", sourceProductId: "123", sku: null, mappingStatus: "unmapped", game: "pokemon", setCode: null,
  productName: 'A "quoted", card\nname', granularity: "source-product", finish: null, language: null, condition: null,
  metric: "trend", amount: "12.34", currency: "EUR", underlyingMarket: "cardmarket",
  sourceUpdatedAt: "2026-09-06T00:00:00.000Z", retrievedAt: "2026-09-07T00:00:00.000Z",
  sourceUrl: "https://downloads.cardmarket.com/priceGuide.json", parserVersion: "test/1", crosswalkVersion: "test/1", evidenceVersion: "test/1", artifactSha256: "a".repeat(64),
  catalogSourceUrl: "https://downloads.cardmarket.com/catalog.json", catalogUpdatedAt: "2026-08-01T00:00:00.000Z", catalogArtifactSha256: "b".repeat(64),
  quality: "accepted", permittedUses: ["member-display", "member-api", "member-download"], attribution: "Cardmarket official dataset",
};
const page: MemberPricePage = { status: "available", items: [item], count: 1, total: 2, complete: false, nextCursor: "opaque.cursor", watermark: "1", asOf: "2026-09-07T10:00:00.000Z" };
const url = "https://cambridgetcg.com";
function request(path: string, headers?: HeadersInit) { return new Request(url + path, { headers }); }
function privateResponse(response: Response) {
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(response.headers.get("vary")).toBe("Cookie, Authorization");
  expect(response.headers.has("access-control-allow-origin")).toBe(false);
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.session.mockResolvedValue(null);
  mocks.bearer.mockResolvedValue({ ok: false, status: 401, why: { reason: "missing" } });
  mocks.read.mockResolvedValue(page);
  mocks.parse.mockReturnValue({ mode: "current", limit: 100 });
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", url);
});
afterEach(() => vi.unstubAllEnvs());

describe("member route authentication before pricing", () => {
  it("anonymous, forged-cookie and cookie-only feed requests never parse or read prices", async () => {
    for (const headers of [{}, { cookie: "authjs.session-token=forged" }] as HeadersInit[]) {
      const response = await feed.GET(request("/api/v1/member-prices?limit=bad", headers));
      expect(response.status).toBe(401); privateResponse(response);
    }
    expect(mocks.session).not.toHaveBeenCalled();
    expect(mocks.parse).not.toHaveBeenCalled();
    expect(mocks.read).not.toHaveBeenCalled();
  });
  it("invalid session and bearer-only download requests never parse or read prices", async () => {
    const response = await download.GET(request("/api/account/prices/export?format=bad", { authorization: "Bearer ctcg_member_abc", cookie: "authjs.session-token=forged" }));
    expect(response.status).toBe(401); privateResponse(response);
    expect(mocks.bearer).not.toHaveBeenCalled();
    expect(mocks.parse).not.toHaveBeenCalled(); expect(mocks.read).not.toHaveBeenCalled();
  });
  it("rate-limited keys receive private retry information before source parsing", async () => {
    mocks.bearer.mockResolvedValue({ ok: false, status: 429, resetSeconds: 12 });
    const response = await feed.GET(request("/api/v1/member-prices"));
    expect(response.status).toBe(429); expect(response.headers.get("retry-after")).toBe("12"); privateResponse(response);
    expect(mocks.parse).not.toHaveBeenCalled(); expect(mocks.read).not.toHaveBeenCalled();
  });
  it("authenticated feed requests use only the API projection and preserve the envelope", async () => {
    mocks.bearer.mockResolvedValue({ ok: true, actor: { userId: "member" }, key: { id: "key-1", name: "desk", madeAt: "2098-10-01T00:00:00.000Z", endsAt: "2099-01-01T00:00:00.000Z" }, remaining: 29, resetSeconds: 20 });
    const response = await feed.GET(request("/api/v1/member-prices?game=pokemon"));
    expect(response.status).toBe(200); privateResponse(response);
    const body = await response.json();
    expect(body.data).toEqual(page); expect(body._meta.license).toBe("NOASSERTION");
    expect(body._meta.price_observation_contract).toBe("ctcg.member-prices/v1");
    expect(response.headers.get("link")).toContain('/api/v1/contracts/card-data');
    expect(response.headers.get("x-member-key-expires")).toBe("2099-01-01T00:00:00.000Z");
    expect(body.data.items[0].amount).toBe("12.34");
    expect(body.data.items[0].currency).toBe("EUR");
    expect(body._meta.next_link).toContain("game=pokemon&cursor=opaque.cursor");
    expect(mocks.read).toHaveBeenCalledWith({ userId: "member" }, { mode: "current", limit: 100 }, "member-api");
  });
  it("query failures and backend outages are private and non-disclosing", async () => {
    mocks.bearer.mockResolvedValue({ ok: true, actor: { userId: "member" }, key: { id: "key-1", name: "desk", madeAt: "2098-10-01T00:00:00.000Z", endsAt: "2099-01-01T00:00:00.000Z" }, remaining: 29, resetSeconds: 20 });
    mocks.parse.mockImplementationOnce(() => { throw new MemberPriceQueryError("Invalid cursor."); });
    const invalid = await feed.GET(request("/api/v1/member-prices?cursor=bad"));
    expect(invalid.status).toBe(400); privateResponse(invalid); expect(mocks.read).not.toHaveBeenCalled();
    mocks.read.mockRejectedValueOnce(new Error("DATABASE_URL=secret"));
    const unavailable = await feed.GET(request("/api/v1/member-prices"));
    expect(unavailable.status).toBe(503); privateResponse(unavailable); expect(await unavailable.text()).not.toContain("secret");
  });
  it("answers 400, as for an unknown source, when the reader refuses a display-only source for the API or a download", async () => {
    mocks.bearer.mockResolvedValue({ ok: true, actor: { userId: "member" }, key: { id: "key-1", name: "desk", madeAt: "2098-10-01T00:00:00.000Z", endsAt: "2099-01-01T00:00:00.000Z" }, remaining: 29, resetSeconds: 20 });
    mocks.session.mockResolvedValue({ userId: "member" });
    mocks.read.mockRejectedValue(new MemberPriceQueryError(DISPLAY_ONLY_INPUT_NOT_EXPORTED));
    for (const response of [await feed.GET(request("/api/v1/member-prices?source=cardrush")), await download.GET(request("/api/account/prices/export?source=tcgplayer&format=csv"))]) {
      expect(response.status).toBe(400); privateResponse(response);
      expect(response.headers.has("content-disposition")).toBe(false);
      expect(await response.json()).toEqual({ error: DISPLAY_ONLY_INPUT_NOT_EXPORTED });
    }
  });
});

describe("a paused use at the routes", () => {
  it("answers 503 with the pause and its reason, never an empty success or an attachment, and only to a caller it has authenticated", async () => {
    const paused: MemberPricePage = { status: "unavailable", items: [], count: 0, total: 0, complete: false, nextCursor: null, watermark: null, asOf: null,
      reason: "Fixture reason.", paused: { source: "cardmarket", uses: ["member-api", "member-download"], since: "2026-11-24" } };
    mocks.read.mockResolvedValue(paused);
    expect((await feed.GET(request("/api/v1/member-prices"))).status).toBe(401);
    expect((await download.GET(request("/api/account/prices/export?format=csv"))).status).toBe(401);
    expect(mocks.read).not.toHaveBeenCalled();
    mocks.bearer.mockResolvedValue({ ok: true, actor: { userId: "member" }, key: { id: "key-1", name: "desk", madeAt: "2098-10-01T00:00:00.000Z", endsAt: "2099-01-01T00:00:00.000Z" }, remaining: 29, resetSeconds: 20 });
    mocks.session.mockResolvedValue({ userId: "member" });
    const api = await feed.GET(request("/api/v1/member-prices"));
    expect(api.status).toBe(503); privateResponse(api);
    expect((await api.json()).data).toEqual(paused);
    expect(api.headers.get("x-price-complete")).toBe("false");
    expect(api.headers.get("retry-after")).toBe("86400");
    const csv = await download.GET(request("/api/account/prices/export?format=csv"));
    expect(csv.status).toBe(503); privateResponse(csv);
    expect(csv.headers.get("retry-after")).toBe("86400");
    expect(csv.headers.has("content-disposition")).toBe(false);
    expect(await csv.json()).toEqual(paused);
  });
});

describe("bounded member export consistency", () => {
  it("CSV and NDJSON carry the same complete record fields and explicit continuation", async () => {
    mocks.session.mockResolvedValue({ userId: "member" });
    const csv = await download.GET(request("/api/account/prices/export?format=csv"));
    expect(csv.status).toBe(200); privateResponse(csv);
    expect(csv.headers.get("x-next-cursor")).toBe("opaque.cursor");
    expect(csv.headers.get("x-price-complete")).toBe("false"); expect(csv.headers.get("x-price-total")).toBe("2");
    const csvText = await csv.text();
    expect(csvText).toContain('"A ""quoted"", card\nname"');
    expect([...MEMBER_CSV_COLUMNS].sort()).toEqual(Object.keys(item).sort());
    const ndjson = await download.GET(request("/api/account/prices/export?format=ndjson"));
    const [manifest, observation, footer] = (await ndjson.text()).trim().split("\n").map(line => JSON.parse(line));
    expect(observation).toEqual({ type: "observation", ...item });
    expect(manifest.nextCursor).toBe("opaque.cursor"); expect(manifest.asOf).toBe(page.asOf);
    expect(footer).toMatchObject({ type: "footer", pageComplete: true, complete: false, count: 1, total: 2 });
    for (const call of mocks.read.mock.calls) expect(call[2]).toBe("member-download");
    expect(mocks.parse.mock.calls[0][0].has("format")).toBe(false);
  });
  it.each(["=1+1", "+SUM(A1)", "-1+2", "@SUM(A1)", " \t=CMD()", "\tplain"])("neutralizes spreadsheet formulas %s", value => {
    expect(memberCsvCell(value)).toBe(`"'${value}"`);
  });
  it("does not stream or label an unavailable reader as a completed download", async () => {
    mocks.session.mockResolvedValue({ userId: "member" });
    mocks.read.mockResolvedValue({ ...page, status: "unavailable", items: [], count: 0, complete: false });
    const response = await download.GET(request("/api/account/prices/export?format=csv"));
    expect(response.status).toBe(503); privateResponse(response);
    expect(response.headers.has("content-disposition")).toBe(false);
  });
  it("rejects duplicate or unknown formats before source reads", async () => {
    mocks.session.mockResolvedValue({ userId: "member" });
    for (const suffix of ["format=xml", "format=csv&format=ndjson"]) {
      const response = await download.GET(request(`/api/account/prices/export?${suffix}`));
      expect(response.status).toBe(400); privateResponse(response);
    }
    expect(mocks.read).not.toHaveBeenCalled();
  });
});

describe("session-only key management", () => {
  it("denies unauthenticated key operations even when a bearer exists", async () => {
    const response = await keys.POST(new Request(url + "/api/account/data/keys", { method: "POST", headers: { authorization: "Bearer key" } }));
    expect(response.status).toBe(401); privateResponse(response); expect(mocks.mint).not.toHaveBeenCalled();
    expect((await keys.GET()).status).toBe(401); expect(mocks.list).not.toHaveBeenCalled();
  });
  it("denies a forged matching Host/Origin before reading the mutation body", async () => {
    mocks.session.mockResolvedValue({ userId: "member" });
    const response = await keys.POST(new Request("https://evil.example/api/account/data/keys", { method: "POST", headers: { host: "evil.example", origin: "https://evil.example", "content-type": "application/json" }, body: '{"name":"key"}' }));
    expect(response.status).toBe(403); privateResponse(response); expect(mocks.mint).not.toHaveBeenCalled();
  });
  it("mints for the authenticated owner, never for a submitted user ID", async () => {
    mocks.session.mockResolvedValue({ userId: "member" });
    mocks.mint.mockResolvedValue({ key: { id: "new" }, token: "shown-once" });
    const req = (body: unknown) => new Request(url + "/api/account/data/keys", { method: "POST", headers: { origin: url, "content-type": "application/json" }, body: JSON.stringify(body) });
    expect((await keys.POST(req({ name: "key", userId: "other" }))).status).toBe(400);
    expect(mocks.mint).not.toHaveBeenCalled();
    for (const wrong of [{}, { name: 1 }, { name: "key", days: "30" }]) expect((await keys.POST(req(wrong))).status, JSON.stringify(wrong)).toBe(400);
    expect(mocks.mint).not.toHaveBeenCalled();
    const response = await keys.POST(req({ name: "key" }));
    expect(response.status).toBe(201); privateResponse(response);
    // Without a length it lasts 90 days, as before there was a choice.
    expect(mocks.mint).toHaveBeenLastCalledWith("member", "key", 90);
    await keys.POST(req({ name: "key", days: 7 }));
    expect(mocks.mint).toHaveBeenLastCalledWith("member", "key", 7);
  });
  it("ends every key only for all: true, and one key only by its id", async () => {
    mocks.session.mockResolvedValue({ userId: "member" }); mocks.endAll.mockResolvedValue(3);
    const req = (body: unknown) => new Request(url + "/api/account/data/keys", { method: "DELETE", headers: { origin: url, "content-type": "application/json" }, body: JSON.stringify(body) });
    for (const wrong of [{}, { all: false }, { all: "true" }, { all: true, keyId: "a" }, { all: false, keyId: "a" }, { keyId: 1 }]) {
      expect((await keys.DELETE(req(wrong))).status, JSON.stringify(wrong)).toBe(400);
    }
    expect(mocks.endAll).not.toHaveBeenCalled(); expect(mocks.revoke).not.toHaveBeenCalled();
    const all = await keys.DELETE(req({ all: true }));
    expect(all.status).toBe(200); privateResponse(all);
    expect(await all.json()).toEqual({ revoked: true, ended: 3 });
    expect(mocks.endAll).toHaveBeenCalledWith("member");
  });
  it("signs out everywhere only for the signed-in person, from our own page", async () => {
    const post = (origin: string) => signOut.POST(new Request(url + "/api/account/sign-out-everywhere", { method: "POST", headers: { origin } }));
    expect((await post(url)).status).toBe(401);
    mocks.session.mockResolvedValue({ userId: "member" });
    expect((await post("https://evil.example")).status).toBe(403);
    expect(mocks.signOut).not.toHaveBeenCalled();
    const response = await post(url);
    expect(response.status).toBe(200); privateResponse(response);
    expect(await response.json()).toEqual({ signedOut: true });
    expect(mocks.signOut).toHaveBeenCalledWith("member");
    expect(signOut.GET().status).toBe(405);
  });
  it("revoke has owner scope and never reports success after server refusal", async () => {
    mocks.session.mockResolvedValue({ userId: "member" }); mocks.revoke.mockResolvedValue(null);
    const response = await keys.DELETE(new Request(url + "/api/account/data/keys", { method: "DELETE", headers: { origin: url, "content-type": "application/json" }, body: '{"keyId":"other-key"}' }));
    expect(response.status).toBe(404); privateResponse(response);
    expect(mocks.revoke).toHaveBeenCalledWith("member", "other-key");
    expect(await response.json()).not.toHaveProperty("revoked");
  });
  it("explicitly returns private errors for unsupported verbs, including OPTIONS", () => {
    for (const route of [feed, download, keys]) for (const method of [route.PUT, route.PATCH, route.HEAD, route.OPTIONS]) {
      const response = method(); expect(response.status).toBe(405); privateResponse(response);
    }
  });
});
