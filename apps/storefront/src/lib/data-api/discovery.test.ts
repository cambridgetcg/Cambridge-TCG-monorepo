import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const { dbQuery } = vi.hoisted(() => ({ dbQuery: vi.fn() }));
vi.mock("@/lib/db", () => ({ query: dbQuery, transaction: vi.fn() }));
import * as reference from "@/app/api/v1/market/reference/route";
import * as history from "@/app/api/v1/market/reference/history/route";
import * as indices from "@/app/api/v1/market/indices/route";
import * as premiums from "@/app/api/v1/market/premiums/route";
import * as radar from "@/app/api/v1/market/radar/route";
import * as exported from "@/app/api/v1/market/export/route";
import * as batchResolve from "@/app/api/v1/identity/resolve/batch/route";
import * as usage from "@/app/api/v1/account/usage/route";
import * as plans from "@/app/api/v1/plans/route";
import { GET as getOpenApi } from "@/app/api/openapi.json/route";
import { assessResponse, expectedFor } from "../../../scripts/deploy-verify-contract";
import { DATA_API_OPENAPI_PATHS, publishedDataApiPaths } from "./openapi";
import { DATA_API_PLANS } from "./plans";

const getRoutes = {
  "/api/v1/market/reference": reference,
  "/api/v1/market/reference/history": history,
  "/api/v1/market/indices": indices,
  "/api/v1/market/premiums": premiums,
  "/api/v1/market/radar": radar,
  "/api/v1/market/export": exported,
  "/api/v1/account/usage": usage,
} as const;
const postRoutes = {
  "/api/v1/identity/resolve/batch": batchResolve,
} as const;
const allReadPaths = [...Object.keys(getRoutes).slice(0, 6), ...Object.keys(postRoutes), "/api/v1/account/usage"];
const request = (path: string, method = "GET") => new Request(`https://cambridgetcg.com${path}`, { method });
afterEach(() => vi.unstubAllEnvs());

describe("discovery waits for publication", () => {
  it("registers each operation exactly while its route serves: the reads with DATA_API_READS, the catalogue with DATA_API_PLANS_PUBLISHED", async () => {
    const readPaths = Object.keys(DATA_API_OPENAPI_PATHS).filter(path => path !== "/api/v1/plans");
    expect(readPaths).toEqual(allReadPaths);
    for (const [reads, plansOn, expected] of [
      [undefined, undefined, []], ["on", undefined, readPaths], [undefined, "on", ["/api/v1/plans"]], ["on", "on", Object.keys(DATA_API_OPENAPI_PATHS)],
    ] as const) {
      vi.unstubAllEnvs();
      if (reads) vi.stubEnv("DATA_API_READS", reads);
      if (plansOn) vi.stubEnv("DATA_API_PLANS_PUBLISHED", plansOn);
      expect(Object.keys(publishedDataApiPaths())).toEqual(expected);
      const spec = await (await getOpenApi()).json();
      for (const path of Object.keys(DATA_API_OPENAPI_PATHS)) expect(Boolean(spec.paths[path]), `${path} reads=${reads} plans=${plansOn}`).toBe((expected as readonly string[]).includes(path));
      expect(Boolean(spec.components.schemas.MarketReferencePrice)).toBe(reads === "on");
      expect(spec.tags.some((tag: { name: string }) => tag.name === "market-data")).toBe(expected.length > 0);
      for (const [path, route] of Object.entries(getRoutes)) {
        expect((await route.GET(request(path))).status).toBe(reads === "on" ? 401 : 404);
      }
      for (const [path, route] of Object.entries(postRoutes)) {
        expect((await route.POST(request(path, "POST"))).status).toBe(reads === "on" ? 401 : 404);
      }
    }
    vi.unstubAllEnvs();
    const unpublished = await (await getOpenApi()).json();
    vi.stubEnv("DATA_API_READS", "on");
    vi.stubEnv("DATA_API_PLANS_PUBLISHED", "on");
    const published = await (await getOpenApi()).json();
    expect(published.paths["/api/v1/member-prices"]).toEqual(unpublished.paths["/api/v1/member-prices"]);
    for (const [path, operation] of Object.entries(DATA_API_OPENAPI_PATHS)) {
      expect(published.paths[path]).toEqual(JSON.parse(JSON.stringify(operation)));
      const methodObj = published.paths[path].get ?? published.paths[path].post;
      expect(methodObj.security).toEqual(path === "/api/v1/plans" ? [] : [{ MemberDataKey: [] }]);
    }
    expect(published.components.schemas.MarketReferencePrice.$id).toBe("https://cambridgetcg.com/spec/v1/MarketReferencePrice.schema.json");
    expect(published.tags.map((tag: { name: string }) => tag.name)).toContain("market-data");
    expect(JSON.stringify(published.paths["/api/v1/market/export"])).toContain("not licensed for AI training");
  });

  it("gives each plan's batch limit as plans.ts has it, and says no new spreads or references come", () => {
    const batch = DATA_API_OPENAPI_PATHS["/api/v1/identity/resolve/batch"].post.description;
    for (const plan of Object.values(DATA_API_PLANS)) expect(batch).toContain(`${plan.name} ${plan.maxBatchResolveSize.toLocaleString("en-GB")}`);
    for (const path of ["/api/v1/market/premiums", "/api/v1/market/radar", "/api/v1/market/reference"] as const) {
      expect(DATA_API_OPENAPI_PATHS[path].get.description, path).toContain("are made after about 3 January 2027");
    }
  });

  it("meets deploy-verify's member-key contract once the manifest lists the routes, without touching storage", async () => {
    vi.stubEnv("DATA_API_READS", "on");
    vi.stubEnv("DATA_API_PLANS_PUBLISHED", "on");
    for (const [path, route] of Object.entries(getRoutes)) {
      const resource = { id: `storefront.data_api.${path}`, path, host: "storefront" as const, methods: ["GET"], auth: "member-key" };
      expect(expectedFor(resource).codes).toEqual([401]);
      expect((await assessResponse(resource, await route.GET(request(path)))).passed, path).toBe(true);
    }
    expect(dbQuery).not.toHaveBeenCalled();
    const catalogue = { id: "storefront.data_api.plans", path: "/api/v1/plans", host: "storefront" as const, methods: ["GET"], auth: "public" };
    expect((await assessResponse(catalogue, await plans.GET())).passed).toBe(true);
  });
});
