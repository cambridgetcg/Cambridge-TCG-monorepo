import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({ bearer: vi.fn(), prices: vi.fn(), batch: vi.fn(), card: vi.fn() }));
vi.mock("@/lib/db", () => ({ query: vi.fn(), transaction: vi.fn() }));
vi.mock("@/lib/datafeed/member-keys", async (original) => ({
  ...(await original<typeof import("@/lib/datafeed/member-keys")>()), resolveMemberBearer: mocks.bearer,
}));
vi.mock("@/lib/prices/member-feed", async (original) => ({
  ...(await original<typeof import("@/lib/prices/member-feed")>()), readMemberPrices: mocks.prices,
}));
vi.mock("@/lib/catalog/card-batch", () => ({ resolveCardBatch: mocks.batch }));
vi.mock("@/lib/universal/card", async (original) => ({
  ...(await original<typeof import("@/lib/universal/card")>()), findCardRow: mocks.card,
}));

import { POST } from "@/app/api/v1/data/operations/route";
import { ALL_DATA_OPERATION_DEFINITIONS } from "@/lib/datafeed/data-operation-contracts";
import { GET } from "./route";

type Rule = { const?: unknown; enum?: unknown[] };
type Shape = { required: string[]; properties: Record<string, Rule> };

const DAY = 86_400_000;
const call = async (operation: string, args: object) => {
  const response = await POST(new Request("https://cambridgetcg.com/api/v1/data/operations", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ operation, arguments: args }),
  }));
  return { status: response.status, body: await response.json() };
};
/** The fields it must have, none it doesn't name, and only values it lists. */
const fits = (shape: Shape, body: Record<string, unknown>) =>
  shape.required.every((key) => key in body)
  && Object.entries(body).every(([key, value]) => {
    const rule = shape.properties[key];
    return rule !== undefined && (!rule.enum || rule.enum.includes(value)) && (!("const" in rule) || rule.const === value);
  });

beforeEach(() => {
  mocks.bearer.mockResolvedValue({
    ok: true, actor: { userId: "member" }, remaining: 29, resetSeconds: 20,
    key: { id: "key-1", name: "desk", madeAt: new Date(Date.now() - 80 * DAY).toISOString(), endsAt: new Date(Date.now() + DAY).toISOString() },
  });
  mocks.prices.mockResolvedValue({
    status: "unavailable", items: [], nextCursor: null, watermark: null, asOf: null, total: 0, count: 0, complete: false,
    reason: "Paused since November.", paused: { source: "cardmarket", uses: ["member-api"], since: "2026-11-24" },
  });
  mocks.batch.mockResolvedValue({ results: [{ status: "not_in_storefront_mirror" }] });
  mocks.card.mockResolvedValue({ row: null, match: null, miss: { unavailable: true, absence: null } });
});

describe("the contract for POST /api/v1/data/operations", () => {
  it("fits what the address answers, a 503 with a result in it too", async () => {
    const { paths, components: { schemas } } = await (await GET()).json();
    const { responses } = paths["/api/v1/data/operations"].post;
    const shapes = (status: number): Shape[] => {
      const { schema } = responses[status].content["application/json"];
      return (schema.oneOf ?? [schema]).map(({ $ref }: { $ref: string }) => schemas[$ref.split("/").at(-1)!]);
    };

    const listed = await call("datasets.list", {});
    const paused = await call("observations.read", { game: "one-piece" });
    const unread = await call("identity.resolve", { sku: "op-op01-001-ja" });
    mocks.bearer.mockRejectedValue(new Error("no database"));
    const unchecked = await call("observations.read", { game: "one-piece" });
    expect([listed, paused, unread, unchecked].map(({ status }) => status)).toEqual([200, 503, 503, 503]);

    // The news about the key comes with a paused read, where it matters most.
    expect(paused.body).toMatchObject({ availability: "unavailable", data: { paused: { source: "cardmarket" } }, notice: expect.stringContaining("This key ends on") });
    expect(unread.body.availability).toBe("unavailable");
    expect(unchecked.body.error.code).toBe("AUTH_UNAVAILABLE");
    for (const { status, body } of [listed, paused, unread, unchecked]) {
      expect(shapes(status).filter((shape) => fits(shape, body)), JSON.stringify(body)).toHaveLength(1);
    }
  });

  it("has the fields and values of every operation's own schema", async () => {
    const { DataOperationResult } = (await (await GET()).json()).components.schemas;
    for (const { name, outputSchema } of ALL_DATA_OPERATION_DEFINITIONS) {
      const own = outputSchema as unknown as Shape;
      expect(Object.keys(own.properties).sort(), name).toEqual(Object.keys(DataOperationResult.properties).sort());
      expect(own.required, name).toEqual(DataOperationResult.required);
      for (const field of ["availability", "freshness"]) expect(own.properties[field].enum, name).toEqual(DataOperationResult.properties[field].enum);
    }
  });
});
