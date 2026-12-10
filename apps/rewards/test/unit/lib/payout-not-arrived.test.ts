import { Prisma } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";

const { transactionMock, findFirstMock } = vi.hoisted(() => ({
  transactionMock: vi.fn(),
  findFirstMock: vi.fn(async () => ({ id: "22222222-2222-4222-8222-222222222222" })),
}));

vi.mock("~/db.server", () => ({
  default: { $transaction: transactionMock, payout: { findFirst: findFirstMock } },
  db: { $transaction: transactionMock, payout: { findFirst: findFirstMock } },
  databaseSchema: "rewards",
}));

import { answerNeedsLook } from "~/lib/payouts.server";

const MERCHANT_ID = "11111111-1111-4111-8111-111111111111";
const PAYOUT_ID = "22222222-2222-4222-8222-222222222222";
const LEDGER_ID = "33333333-3333-4333-8333-333333333333";
const ORDER_ID = "44444444-4444-4444-8444-444444444444";

function makeTx(direction: "credit" | "debit") {
  const payoutUpdate = vi.fn(async () => ({}));
  const tx = {
    $executeRaw: vi.fn(async () => 1),
    payout: {
      findUnique: vi.fn(async () => ({
        id: PAYOUT_ID,
        merchantId: MERCHANT_ID,
        customerId: "cust-1",
        direction,
        amount: new Prisma.Decimal("5.00"),
        currency: "GBP",
        state: "needs_look",
        lookReason: "could_not_confirm",
        attempts: 6,
        firstFailedAt: new Date("2026-12-01T00:00:00Z"),
        claimedAt: new Date("2026-12-02T00:00:00Z"),
        unconfirmedAt: new Date("2026-12-02T00:05:00Z"),
        debitedAmount: direction === "debit" ? new Prisma.Decimal("5.00") : null,
        shortfall: direction === "debit" ? new Prisma.Decimal("0.00") : null,
        updatedAt: new Date("2026-12-02T00:10:00Z"),
        ledgerEntry: {
          id: LEDGER_ID,
          orderId: ORDER_ID,
          connectionId: "conn-1",
          kind: direction === "credit" ? "cashback" : "reversal",
          amount: new Prisma.Decimal(direction === "credit" ? "5.00" : "-5.00"),
          shopAmount: new Prisma.Decimal(direction === "credit" ? "5.00" : "-5.00"),
        },
        customer: { externalCustomerId: "7001" },
      })),
      findFirst: vi.fn(async () => null),
      findMany: vi.fn(async () => []),
      update: payoutUpdate,
      updateMany: vi.fn(async () => ({ count: 0 })),
    },
  };
  return { tx, payoutUpdate };
}

describe("answerNeedsLook not_arrived resets retry counters", () => {
  it("clears firstFailedAt and attempts when merchant answers not_arrived on a credit", async () => {
    const { tx, payoutUpdate } = makeTx("credit");
    transactionMock.mockImplementationOnce(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx));
    const now = new Date("2026-12-09T12:00:00Z");

    await expect(answerNeedsLook(MERCHANT_ID, PAYOUT_ID, "not_arrived", now)).resolves.toEqual({ ok: true, sendNow: [PAYOUT_ID] });

    expect(payoutUpdate).toHaveBeenCalledWith({
      where: { id: PAYOUT_ID },
      data: expect.objectContaining({
        state: "pending",
        nextAttemptAt: now,
        firstFailedAt: null,
        attempts: 0,
        unconfirmedAt: null,
        lookReason: null,
      }),
    });
  });

  it("clears firstFailedAt, attempts, and unconfirmedAt when merchant answers not_arrived on a debit", async () => {
    const { tx, payoutUpdate } = makeTx("debit");
    transactionMock.mockImplementationOnce(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx));
    const now = new Date("2026-12-09T12:00:00Z");

    await expect(answerNeedsLook(MERCHANT_ID, PAYOUT_ID, "not_arrived", now)).resolves.toEqual({ ok: true, sendNow: [PAYOUT_ID] });

    expect(payoutUpdate).toHaveBeenCalledWith({
      where: { id: PAYOUT_ID },
      data: expect.objectContaining({
        state: "pending",
        nextAttemptAt: now,
        firstFailedAt: null,
        attempts: 0,
        unconfirmedAt: null,
        lookReason: null,
        debitedAmount: null,
        shortfall: null,
      }),
    });
  });
});
