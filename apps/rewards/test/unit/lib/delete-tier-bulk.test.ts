import { Prisma, type PrismaClient } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";

vi.mock("~/db.server", () => ({
  default: {},
  db: {},
  databaseSchema: "rewards",
}));

import { deleteTier } from "~/lib/tiers.server";

const MERCHANT_ID = "11111111-1111-4111-8111-111111111111";
const TIER_BASE = "22222222-2222-4222-8222-222222222221";
const TIER_SILVER = "22222222-2222-4222-8222-222222222222";
const TIER_GOLD = "22222222-2222-4222-8222-222222222223";
const CUST_HIGH = "33333333-3333-4333-8333-333333333331";
const CUST_LOW = "33333333-3333-4333-8333-333333333332";
const CUST_LOCKED_OTHER = "33333333-3333-4333-8333-333333333333";
const CUST_UNCHANGED = "33333333-3333-4333-8333-333333333334";

describe("deleteTier bulk reassignment", () => {
  it("reassigns all affected members via a single GROUP BY spend query and grouped updateMany calls", async () => {
    const customerUpdateMany = vi.fn<(arg: unknown) => Promise<{ count: number }>>(async () => ({ count: 1 }));
    const tierDelete = vi.fn(async () => ({}));
    let queryRawCalls = 0;
    const queryRaw = vi.fn(async (strings: TemplateStringsArray, ...values: unknown[]) => {
      queryRawCalls++;
      const sql = strings.join(" ");
      const tableRef = values.map((v) => (v && typeof v === "object" && "strings" in v ? (v as { strings: string[] }).strings.join("") : String(v))).join(" ");
      if (tableRef.includes('."merchant"')) return [{ id: MERCHANT_ID }];
      if (tableRef.includes('."tier"')) return [{ id: TIER_GOLD }];
      if (tableRef.includes('."orders"')) {
        expect(sql).toContain("GROUP BY customer_id");
        // CUST_HIGH qualifies for SILVER (spend 250 >= 200); CUST_LOW has no orders (0 -> BASE);
        // CUST_UNCHANGED was locked to GOLD while already in SILVER, and spend 250 keeps them in SILVER.
        return [
          { customer_id: CUST_HIGH, spend: "250.0000" },
          { customer_id: CUST_UNCHANGED, spend: "250.0000" },
        ];
      }
      throw new Error(`Unexpected raw query: ${sql} / ${tableRef}`);
    });

    const tx = {
      $queryRaw: queryRaw,
      tier: {
        findMany: vi.fn(async () => [
          { id: TIER_BASE, name: "Everyone", minSpend: new Prisma.Decimal(0), cashbackPercent: new Prisma.Decimal(5), position: 0 },
          { id: TIER_SILVER, name: "Silver", minSpend: new Prisma.Decimal(200), cashbackPercent: new Prisma.Decimal(7), position: 1 },
          { id: TIER_GOLD, name: "Gold", minSpend: new Prisma.Decimal(500), cashbackPercent: new Prisma.Decimal(10), position: 2 },
        ]),
        delete: tierDelete,
      },
      merchant: {
        findUniqueOrThrow: vi.fn(async () => ({ tierWindow: "rolling_12_months" })),
      },
      vipPassProduct: {
        findFirst: vi.fn(async () => null),
      },
      vipPassGrant: {
        findFirst: vi.fn(async () => null),
        findMany: vi.fn(async () => []),
      },
      customer: {
        findMany: vi.fn(async () => [
          { id: CUST_HIGH, tierId: TIER_GOLD, lockedTierId: null },
          { id: CUST_LOW, tierId: TIER_GOLD, lockedTierId: TIER_GOLD },
          { id: CUST_LOCKED_OTHER, tierId: TIER_GOLD, lockedTierId: TIER_SILVER },
          { id: CUST_UNCHANGED, tierId: TIER_SILVER, lockedTierId: TIER_GOLD },
        ]),
        updateMany: customerUpdateMany,
      },
    };

    const db = {
      $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
    } as unknown as PrismaClient;

    const result = await deleteTier(MERCHANT_ID, TIER_GOLD, db);

    expect(result).toEqual({ ok: true, moved: 4 });
    // 1 merchant lock + 1 tier lock + 1 bulk GROUP BY spend query (never N+1!)
    expect(queryRawCalls).toBe(3);
    expect(tierDelete).toHaveBeenCalledWith({ where: { id: TIER_GOLD } });

    // 1 clear deleted locks + 1 unchanged (CUST_UNCHANGED) + 1 SILVER batch (CUST_HIGH + CUST_LOCKED_OTHER) + 1 BASE batch (CUST_LOW)
    const calls = customerUpdateMany.mock.calls.map(([arg]) => arg);
    expect(calls).toEqual([
      { where: { merchantId: MERCHANT_ID, lockedTierId: TIER_GOLD }, data: { lockedTierId: null } },
      { where: { merchantId: MERCHANT_ID, id: { in: [CUST_UNCHANGED] } }, data: { resolvedAt: expect.any(Date) } },
      {
        where: { merchantId: MERCHANT_ID, id: { in: [CUST_HIGH, CUST_LOCKED_OTHER] } },
        data: { tierId: TIER_SILVER, tierSince: expect.any(Date), resolvedAt: expect.any(Date) },
      },
      {
        where: { merchantId: MERCHANT_ID, id: { in: [CUST_LOW] } },
        data: { tierId: TIER_BASE, tierSince: expect.any(Date), resolvedAt: expect.any(Date) },
      },
    ]);
  });
});
