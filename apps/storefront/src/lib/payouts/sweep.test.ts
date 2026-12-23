import Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ query: vi.fn(), trade: vi.fn(), auction: vi.fn() }));
vi.mock("@/lib/db", () => ({ query: mocks.query }));
vi.mock("@/lib/market/db", () => ({ recordTradePayout: mocks.trade }));
vi.mock("@/lib/auction/db", () => ({ recordAuctionPayout: mocks.auction }));
import { stripeFailureKind } from "./stripe-failure";
import { runPayoutSweep } from "./sweep";

const { errors } = Stripe;
const paid = { ok: true };
const failed = (error: string, stripeFailure?: string) => ({ ok: false, error, stripeFailure });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.query.mockImplementation(async (sql: string) => ({ rows: (sql.includes("FROM market_trades") ? ["t1", "t2", "t3"] : ["a1", "a2"]).map(id => ({ id })) }));
  mocks.trade.mockResolvedValue(paid);
  mocks.auction.mockResolvedValue(paid);
});

describe("whose failure it is", () => {
  it("our key, its permissions and our connection are ours; the rest has no kind", () => {
    const raw = (more = {}) => ({ message: "m", ...more }) as never;
    expect(stripeFailureKind(new errors.StripeAuthenticationError(raw()))).toBe("authentication");
    expect(stripeFailureKind(new Error("STRIPE_SECRET_KEY is not set"))).toBe("authentication");
    expect(stripeFailureKind(new errors.StripePermissionError(raw()))).toBe("permission");
    expect(stripeFailureKind(new errors.StripeConnectionError(raw()))).toBe("connection");
    for (const theirs of [new errors.StripePermissionError(raw({ code: "account_invalid" })), new errors.StripeInvalidRequestError(raw()),
      new Error("Seller has not connected a Stripe account."), "a string", null]) expect(stripeFailureKind(theirs)).toBeUndefined();
  });

  it("missing-key messages match what the real clients throw", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "");
    const { getStripe } = await import("@/lib/stripe");
    let thrown: unknown;
    try { getStripe(); } catch (err) { thrown = err; }
    expect(stripeFailureKind(thrown)).toBe("authentication");
    try { new Stripe(""); thrown = null; } catch (err) { thrown = err; }
    expect(stripeFailureKind(thrown)).toBe("authentication");
    vi.unstubAllEnvs();
  });
});

describe("the sweep", () => {
  it("goes on past a seller's own failure, and does not call it ours", async () => {
    mocks.trade.mockResolvedValueOnce(failed("account closed"));
    expect(await runPayoutSweep()).toEqual({
      tradesPaid: 2, auctionsPaid: 2, tradeFailures: [{ id: "t1", error: "account closed" }], auctionFailures: [], throttled: false, stripeFailure: null,
    });
  });

  it("stops when Stripe refuses our key, keeping what was paid before", async () => {
    mocks.trade.mockResolvedValueOnce(paid).mockResolvedValueOnce(failed("Expired API Key", "authentication"));
    expect(await runPayoutSweep()).toMatchObject({ tradesPaid: 1, auctionsPaid: 0, tradeFailures: [{ id: "t2" }], stripeFailure: "authentication" });
    expect(mocks.trade).toHaveBeenCalledTimes(2);
    expect(mocks.auction).not.toHaveBeenCalled();
  });

  it("stops among the auctions too, and on a thrown refusal", async () => {
    mocks.auction.mockRejectedValueOnce(new errors.StripeAuthenticationError({ message: "Expired API Key" } as never));
    expect(await runPayoutSweep()).toMatchObject({ tradesPaid: 3, auctionsPaid: 0, auctionFailures: [{ id: "a1" }], stripeFailure: "authentication" });
    expect(mocks.auction).toHaveBeenCalledTimes(1);
  });

  it("tries the other rows after a permission or connection failure, and still names it", async () => {
    for (const kind of ["permission", "connection"]) {
      mocks.trade.mockResolvedValueOnce(failed("m", kind)).mockResolvedValueOnce(failed("account closed"));
      expect(await runPayoutSweep()).toMatchObject({ tradesPaid: 1, auctionsPaid: 2, stripeFailure: kind });
    }
  });
});
