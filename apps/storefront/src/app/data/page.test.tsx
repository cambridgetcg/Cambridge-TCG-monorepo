import { describe, expect, it } from "vitest";
import { GET as getDataJson } from "../data.json/route";

describe("/data public directory", () => {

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
