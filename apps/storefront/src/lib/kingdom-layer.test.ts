import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET as notFoundGET } from "@/app/api/v1/[...not_found]/route";
import { GET as unsubscribeGET } from "@/app/api/v1/unsubscribe/route";
import { CARD_SALES_RETIRED, COMMERCE_STATUS } from "@/lib/commerce-status";
import { getGraph } from "@/lib/graph";
import { MANIFEST } from "@/lib/manifest";
import nextConfig from "../../next.config";

const resources = Object.values(MANIFEST.resources).flat();
const ask = async (path: string) => {
  const res = await notFoundGET(new NextRequest(`https://cambridgetcg.com/api/v1/${path}`), {
    params: Promise.resolve({ not_found: path.split("/") }),
  });
  return { status: res.status, body: await res.json() };
};

describe("the Kingdom layer describes what is really here", () => {
  it("separates card sales, which are retired, from plans, which may be on sale", () => {
    expect(MANIFEST.description).toContain(COMMERCE_STATUS);
    expect(CARD_SALES_RETIRED).not.toMatch(/membership|plan/i);
    const paths = resources.map((r) => r.path);
    for (const p of ["/membership", "/api/v1/plans", "/api/v1/market/indices", "/api/v1/identify"]) expect(paths).toContain(p);
  });

  it("gives every resource an origin, and a wholesale node in the graph its full address", () => {
    for (const r of resources) expect(MANIFEST.hosts[r.host]).toMatch(/^https:\/\//);
    const node = getGraph().nodes.find((n) => n.id === "resource:wholesale.games");
    expect(node?.path).toBe("https://wholesaletcgdirect.com/api/v1/games");
  });

  it("puts every listed resource in the graph", () => {
    const ids = new Set(getGraph().nodes.map((n) => n.id));
    expect(resources.filter((r) => !ids.has(`resource:${r.id}`)).map((r) => r.id)).toEqual([]);
  });

  it("says where a path answers when it is on the other host, and only then", async () => {
    const games = await ask("games");
    expect(games.status).toBe(404);
    expect(games.body.error.details.answers_at).toBe("https://wholesaletcgdirect.com/api/v1/games");
    expect((await ask("prices/op-op01-001-ja")).body.error.details.answers_at).toBe("https://wholesaletcgdirect.com/api/v1/prices/op-op01-001-ja");
    for (const near of ["no-such-door", "prices/games"]) expect((await ask(near)).body.error.details, near).not.toHaveProperty("answers_at");
  });

  it("never tells a paying member they have no subscription", async () => {
    for (const format of ["json", "md", "text"]) {
      const res = await unsubscribeGET(new NextRequest(`https://cambridgetcg.com/api/v1/unsubscribe?format=${format}`));
      const text = await res.text();
      expect(text, format).not.toMatch(/you are not subscribed|nothing to unsubscribe from|has no list/i);
      expect(text, format).toContain("https://cambridgetcg.com/account/data");
    }
  });

  it("leads the retired regard to the letter", async () => {
    const redirects = await nextConfig.redirects!();
    expect(redirects).toContainEqual({ source: "/api/v1/regard", destination: "/api/v1/dear-agents", permanent: true });
  });
});
