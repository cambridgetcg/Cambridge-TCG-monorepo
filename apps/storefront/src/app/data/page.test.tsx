import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import OpenDataIndex from "./page";
import { GET as getDataJson } from "../data.json/route";

describe("/data public directory", () => {
  it("renders the Voyage layout with Data Operations, Data MCP, tool schemas, and two-realm key boundaries", () => {
    const html = renderToStaticMarkup(<OpenDataIndex />);

    expect(html).toContain("Data directory");
    expect(html).toContain("/agents#workbench");
    expect(html).toContain("/agents/guides/data-operations");
    expect(html).toContain("/api/v1/data/operations");
    expect(html).toContain("/api/mcp/data");
    expect(html).toContain("/api/v1/tools?scope=data");
    expect(html).toContain("2026-07-28");
    expect(html).toContain("Two separate key realms");
    expect(html).toContain("/account/data");
    expect(html).toContain("/account/agents");
    expect(html).toContain("Public reachability is not an open-data license.");
    expect(html).toContain("Cardmarket API export while paused");
    expect(html).toContain("withheld");
    expect(html).toContain("not reconstruct");
  });

  it("keeps /data.json synced with Data Operations, Data MCP, and scoped tool schemas", async () => {
    const response = await getDataJson();
    expect(response.status).toBe(200);
    const body = await response.json();
    const paths = body.data.endpoints.map((entry: { path: string }) => entry.path);

    expect(paths).toContain("/api/v1/data/operations");
    expect(paths).toContain("/api/mcp/data");
    expect(paths).toContain("/api/v1/tools?scope=data");
    expect(paths).toContain("/api/v1/member-prices");
    expect(paths).toContain("/api/account/prices/export");
    expect(paths).toContain("/data.json");
    expect(body.data.counts.total).toBe(body.data.endpoints.length);
  });
});
