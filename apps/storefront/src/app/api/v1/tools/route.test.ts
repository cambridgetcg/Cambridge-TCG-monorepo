import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("/api/v1/tools", () => {
  it("keeps default JSON backwards-compatible while surfacing data_operations inline", async () => {
    const res = await GET(
      new NextRequest("https://cambridgetcg.com/api/v1/tools"),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data["@kind"]).toBe("tool-catalog");
    expect(body.data.data_operations.tools).toHaveLength(4);
    expect(body.data.data_operations.catalog_url).toBe(
      "/api/v1/tools?scope=data",
    );
  });

  it("serves ?scope=data across json, anthropic, openai, gemini, and cohere formats", async () => {
    for (const format of ["json", "anthropic", "openai", "gemini", "cohere"]) {
      const res = await GET(
        new NextRequest(
          `https://cambridgetcg.com/api/v1/tools?scope=data&format=${format}`,
        ),
      );
      expect(res.status).toBe(200);
      const body = await res.json();
      if (format === "json") {
        expect(body.data["@kind"]).toBe("data-operation-tool-catalog");
        expect(body.data.tools).toHaveLength(4);
      } else if (format === "gemini") {
        expect(body.tools[0].functionDeclarations).toHaveLength(4);
        expect(body._meta.scope).toBe("data");
      } else {
        expect(body.tools).toHaveLength(4);
        expect(body._meta.scope).toBe("data");
      }
    }
  });

  it("returns tool-catalog-scope-help on unknown scope", async () => {
    const res = await GET(
      new NextRequest("https://cambridgetcg.com/api/v1/tools?scope=invalid"),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data["@kind"]).toBe("tool-catalog-scope-help");
  });
});
