import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  lists: { disputes: vi.fn(), refunds: vi.fn(), paymentIntents: vi.fn() },
  made: vi.fn(), chargeback: vi.fn(), refund: vi.fn(), failed: vi.fn(),
}));
vi.mock("stripe", () => ({
  default: class {
    constructor(key: string) { mocks.made(key); }
    disputes = { list: mocks.lists.disputes };
    refunds = { list: mocks.lists.refunds };
    paymentIntents = { list: mocks.lists.paymentIntents };
  },
}));
vi.mock("@/lib/db", () => ({ query: async () => ({ rows: [] }) }));
vi.mock("./chargebacks", () => ({ ingestChargeback: mocks.chargeback }));
vi.mock("./chargeback-effects", () => ({ handleNewChargeback: vi.fn() }));
vi.mock("./refunds", () => ({ ingestRefund: mocks.refund }));
vi.mock("./refund-effects", () => ({ handleRefundReceived: vi.fn() }));
vi.mock("./failed-payments", () => ({ ingestFailedPayment: mocks.failed, handleFailedPayment: vi.fn() }));
import { runChargebackReconciler } from "./chargeback-reconciler";

const LISTS = ["disputes", "refunds", "paymentIntents"] as const;
const row = { id: "x", status: "requires_payment_method", last_payment_error: { code: "c" } };
/** One row, then Stripe's refusal if `refuse`. */
async function* page(refuse = false) { yield row; if (refuse) throw new Error("Expired API Key"); }
async function* refusal(): AsyncGenerator<typeof row> { throw new Error("Expired API Key"); }
const COUNTS = { disputes: "newlyIngested", refunds: "refundsNewlyIngested", paymentIntents: "failedNewlyIngested" } as const;

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_not_a_key");
  for (const list of LISTS) mocks.lists[list].mockImplementation(() => page());
  for (const ingest of [mocks.chargeback, mocks.refund, mocks.failed]) ingest.mockResolvedValue({ created: true });
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

it("a clean run names no failed list", async () => {
  expect(await runChargebackReconciler({ force: true })).toMatchObject({ failures: 0, failedLists: [], newlyIngested: 1, refundsNewlyIngested: 1, failedNewlyIngested: 1 });
});

it("one list failing is counted and named, and the other two are still read", async () => {
  for (const broken of LISTS) {
    mocks.lists[broken].mockImplementationOnce(() => refusal());
    const result = await runChargebackReconciler({ force: true });
    expect(result).toMatchObject({ failures: 1, failedLists: [broken] });
    for (const list of LISTS) expect([broken, list, result[COUNTS[list]]]).toEqual([broken, list, list === broken ? 0 : 1]);
  }
});

it("keeps what a list brought in before it failed", async () => {
  mocks.lists.refunds.mockImplementation(() => page(true));
  expect(await runChargebackReconciler({ force: true })).toMatchObject({ failedLists: ["refunds"], refundsFetched: 1, refundsNewlyIngested: 1 });
});

it("an expired key fails all three", async () => {
  for (const list of LISTS) mocks.lists[list].mockImplementation(() => refusal());
  expect(await runChargebackReconciler({ force: true })).toMatchObject({ fetched: 0, failures: 3, failedLists: [...LISTS] });
});

it("runs on a restricted key as well as a full one", async () => {
  vi.stubEnv("STRIPE_SECRET_KEY", "rk_test_not_a_key");
  expect(await runChargebackReconciler({ force: true })).toMatchObject({ failures: 0, failedLists: [], newlyIngested: 1 });
  expect(mocks.made).toHaveBeenCalledWith("rk_test_not_a_key");
});

it("a missing or unusable key fails all three without calling Stripe", async () => {
  for (const key of ["", "  ", "pk_live_wrong"]) {
    vi.stubEnv("STRIPE_SECRET_KEY", key);
    expect(await runChargebackReconciler({ force: true })).toMatchObject({ ranInWindow: true, failures: 3, failedLists: [...LISTS] });
  }
  expect(mocks.made).not.toHaveBeenCalled();
});

it("outside its window it does nothing and fails nothing", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-22T12:00:00Z") });
  vi.stubEnv("STRIPE_SECRET_KEY", "");
  expect(await runChargebackReconciler()).toMatchObject({ ranInWindow: false, failures: 0, failedLists: [] });
  vi.useRealTimers();
});
