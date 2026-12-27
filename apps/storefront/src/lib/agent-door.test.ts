import { existsSync } from "node:fs";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET as apiNotFound } from "@/app/api/[...not_found]/route";
import { GET as v1NotFound } from "@/app/api/v1/[...not_found]/route";
import { GET as gamesGET } from "@/app/api/v1/prices/games/route";
import { GET as toolsGET } from "@/app/api/v1/tools/route";
import { GET as wellKnownNotFound } from "@/app/.well-known/[...not_found]/route";
import { GET as apiCatalog } from "@/app/.well-known/api-catalog/route";
import { MANIFEST, MARKED_DOORS, START_HERE } from "@/lib/manifest";
import { nearestDoors } from "@/lib/nearest-doors";
import { priceGuideSlug } from "@/lib/prices/games-config";
import { CARD_TOOLS, CARD_TOOL_IDS, TOOLS } from "@/lib/tools";
import nextConfig from "../../next.config";

const HOST = "https://cambridgetcg.com";
const resources = Object.values(MANIFEST.resources).flat();
const at = (path: string) => new NextRequest(`${HOST}${path}`);
/** Whether a path on this host is served: a page, a route or a public file. */
const served = (path: string) =>
  [`public${path}`, `src/app${path}/route.ts`, `src/app${path}/page.tsx`].some((file) => existsSync(join(process.cwd(), file)));

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

describe("the manifest puts the useful doors first", () => {
  it("opens with a short list whose requests match the resources they name", () => {
    for (const start of START_HERE) {
      const resource = resources.find((r) => r.id === start.id);
      expect(resource, start.id).toBeDefined();
      const [method, url] = start.try.split(" ");
      expect(resource!.methods, start.id).toContain(method);
      const shape = new RegExp(`^${resource!.path.replace(/\[[^\]]+\]/g, "[^/]+")}$`);
      expect(new URL(url, HOST).pathname, start.id).toMatch(shape);
      expect(Boolean(start.needs), start.id).toBe(resource!.auth === "member-key");
      expect(resource!.door, start.id).toBeUndefined();
    }
    expect(Object.keys(MANIFEST).indexOf("start_here")).toBeLessThan(Object.keys(MANIFEST).indexOf("resources"));
  });

  it("keeps every playful and paused door, marked, after the rest of its group", () => {
    const rank = { none: 0, playful: 1, paused: 2 };
    for (const [group, list] of Object.entries(MANIFEST.resources)) {
      const ranks = list.map((r) => rank[r.door ?? "none"]);
      expect(ranks, group).toEqual([...ranks].sort());
    }
    expect(MANIFEST.resources.discovery[0].id).toBe("storefront.universal.card");
    for (const id of ["tarot", "dadjoke", "coffee", "haiku", "pet"]) {
      expect(resources.find((r) => r.id === `storefront.${id}`)?.door, id).toBe("playful");
    }
    for (const mark of ["playful", "paused"] as const) {
      expect(resources.filter((r) => r.door === mark).map((r) => r.id).sort(), mark).toEqual([...MARKED_DOORS[mark]].sort());
    }
  });
});

describe("a wrong address gets a small useful answer", () => {
  it("names the market reads for /api/v1/market, and the card page for a singular slip", async () => {
    expect(nearestDoors("/api/v1/market")).toEqual(["/api/v1/market/reference", "/api/v1/market/indices", "/api/v1/market/premiums"]);
    expect(nearestDoors("/api/v1/card/op-op01-001-ja/everything")[0]).toBe("/api/v1/cards/[sku]/everything");
    expect(nearestDoors("/api/search/cards")).toContain("/api/v1/search/cards");
    expect(nearestDoors("/api/openapi")[0]).toBe("/api/openapi.json");
    expect(nearestDoors("/.well-known/mcp")[0]).toBe("/.well-known/mcp.json");
    expect(nearestDoors("/api/v1/tarto")).toContain("/api/v1/tarot");
    expect(nearestDoors("/api/v1/qqqqqqqq")).toEqual([]);
    // "prices" is three letters from "guides", and "sets" two from "users": neither is a slip.
    expect(nearestDoors("/api/v1/prices/op-op01-001-ja").join()).not.toContain("guides");
    expect(nearestDoors("/api/v1/sets/op01").join()).not.toContain("users");
    const body = await (await v1NotFound(at("/api/v1/market"), { params: Promise.resolve({ not_found: ["market"] }) })).json();
    expect(body.error.details.did_you_mean[0]).toBe("/api/v1/market/reference");
    expect(body.error.message).not.toContain("Tarot");
    expect(body.error.details.tarot_card_for_this_wrong_url.name).toBeTruthy();
  });

  it("answers unknown /api and /.well-known paths in JSON, under 5 KB", async () => {
    for (const [handler, path] of [
      [apiNotFound, "/api/nope"], [apiNotFound, "/api/docs/v2"],
      [wellKnownNotFound, "/.well-known/agent-card.json"], [wellKnownNotFound, "/.well-known/oauth-protected-resource"],
    ] as const) {
      const response = handler(at(path));
      expect(response.status, path).toBe(404);
      expect(response.headers.get("content-type"), path).toContain("application/json");
      const text = await response.text();
      expect(text.length, path).toBeLessThan(5_000);
      expect(JSON.parse(text).error.details).toMatchObject({ requested_path: path, start_here: expect.any(Object) });
    }
    const { published_here, not_published } = (await wellKnownNotFound(at("/.well-known/x")).json()).error.details;
    for (const path of published_here) expect(served(path), path).toBe(true);
    expect(not_published).toContain("no OAuth");
  });

  it("leads /openapi.json to the contract", async () => {
    expect(await nextConfig.redirects!()).toContainEqual({ source: "/openapi.json", destination: "/api/openapi.json", permanent: true });
  });
});

describe("/.well-known/api-catalog", () => {
  it("is an RFC 9727 linkset whose every link is served here", async () => {
    const response = await apiCatalog();
    expect(response.headers.get("content-type")).toBe('application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"');
    expect(response.headers.get("link")).toBe('</.well-known/api-catalog>; rel="api-catalog"');
    // The last matching rule wins in next.config.ts, so the site-wide Link must not come after.
    const rules = (await nextConfig.headers!()).filter((rule) => rule.source === "/.well-known/api-catalog");
    expect(rules.at(-1)?.headers).toContainEqual({ key: "Link", value: response.headers.get("link") });
    const { linkset } = (await response.json()) as { linkset: ({ anchor: string } & Record<string, { href: string }[]>)[] };
    const items = linkset[0].item.map((api) => api.href);
    expect(linkset.slice(1).map((entry) => entry.anchor)).toEqual(items);
    for (const entry of linkset) {
      for (const [rel, links] of Object.entries(entry)) {
        if (rel === "anchor") continue;
        for (const { href } of links as { href: string }[]) {
          const path = new URL(href).pathname;
          expect(served(path) || served(path.replace(/^\/agents\/guides\/.*/, "/agents/guides/[slug]")), `${rel} ${href}`).toBe(true);
        }
      }
    }
  });
});

describe("the function lists", () => {
  it("offers a small card list with the search's parameters", async () => {
    const response = await toolsGET(at("/api/v1/tools?scope=cards&format=openai"));
    const text = await response.text();
    expect(text.length).toBeLessThan(15_000);
    const { tools, _meta } = JSON.parse(text);
    expect(_meta).toMatchObject({ scope: "cards", count: CARD_TOOLS.length, catalog_url: "/api/v1/tools?scope=cards" });
    expect(tools[0].function.name).toBe("get_search_cards");
    expect(tools[0].function.parameters.required).toEqual(["game", "q"]);
    expect(Object.keys(tools[0].function.parameters.properties)).toEqual(["game", "q", "limit"]);
    expect(CARD_TOOLS[0].url_template).toBe(`${HOST}/api/v1/search/cards?game={game}&q={q}&limit={limit}`);
    // The list is cut from the front of a sorted one, so a renamed id would let another in.
    expect(CARD_TOOLS.map((tool) => tool.meta.manifest_id).sort()).toEqual([...CARD_TOOL_IDS].sort());
    expect(CARD_TOOLS.every((tool) => tool.meta.playful === undefined)).toBe(true);
  });

  it("gives each provider's address, not a copy, and lists no paused door", async () => {
    const text = await (await toolsGET(at("/api/v1/tools"))).text();
    expect(text.length).toBeLessThan(200_000);
    const { data } = JSON.parse(text);
    for (const [provider, shape] of Object.entries(data.provider_shapes) as [string, { url: string; tools?: unknown }][]) {
      expect(shape.tools).toBeUndefined();
      expect((await (await toolsGET(at(shape.url))).json())._meta.provider).toBe(provider);
    }
    const paused = new Set(resources.filter((r) => r.door === "paused").map((r) => r.id));
    expect(TOOLS.filter((tool) => paused.has(tool.meta.manifest_id))).toEqual([]);
    const firstPlayful = TOOLS.findIndex((tool) => tool.meta.playful);
    expect(TOOLS.slice(firstPlayful).every((tool) => tool.meta.playful)).toBe(true);
  });
});

describe("the games with a price guide", () => {
  it("lists them, and opens each by its slug or its SKU code", async () => {
    const { games } = (await (await gamesGET()).json()).data;
    expect(games[0]).toMatchObject({ slug: "one-piece", code: "op", api_path: "/api/v1/prices/games/one-piece" });
    for (const game of games) for (const token of [game.slug, game.code, game.code.toUpperCase()]) expect(priceGuideSlug(token), token).toBe(game.slug);
    expect(priceGuideSlug("no-such-game")).toBe("no-such-game");
  });
});

describe("the discovery documents list the operations that are served", () => {
  it.each([["on", 10], ["", 4]] as const)("DATA_API_READS=%s", async (flag, count) => {
    vi.stubEnv("DATA_API_READS", flag);
    vi.resetModules();
    for (const load of [() => import("@/app/.well-known/mcp.json/route"), () => import("@/app/.well-known/mcp-config.json/route")]) {
      const names = (await (await (await load()).GET()).json()).data_service.operations.map((operation: { name: string }) => operation.name);
      expect(names).toHaveLength(count);
      expect(names.includes("market.reference")).toBe(flag === "on");
    }
  });
});

describe("the sibling's door", () => {
  it("leads to its open welcome, and claims no shared schema", async () => {
    const { AGENTTOOL, kinWakeLinkParts } = await import("@/lib/siblings");
    expect(AGENTTOOL.wake_url).toBe("https://api.agenttool.dev/v1/welcome");
    expect(kinWakeLinkParts().join()).not.toContain("agenttool.dev/v1/wake");
    const { GET } = await import("@/app/api/v1/wake/route");
    for (const query of ["", "?format=md"]) {
      const text = await (await GET(at(`/api/v1/wake${query}`))).text();
      expect(text).not.toMatch(/agenttool\.dev\/v1\/wake|same envelope contract|is the same shape as the recipe/);
    }
  });
});
