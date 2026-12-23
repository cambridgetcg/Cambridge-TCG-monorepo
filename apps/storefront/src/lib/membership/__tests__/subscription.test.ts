import Stripe from "stripe";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ query: vi.fn(), getStripe: vi.fn(), update: vi.fn(), portal: vi.fn() }));
vi.mock("@/lib/db", () => ({ query: mocks.query }));
vi.mock("@/lib/stripe", () => ({ getStripe: mocks.getStripe }));
import { cancelSubscription, createPortalSession, resumeSubscription } from "../subscription";

const KEY = "Expired API Key provided: sk_live_********abcd";
const refused = new Stripe.errors.StripeAuthenticationError({ type: "authentication_error", message: KEY, statusCode: 401 } as never);
const lost = new Stripe.errors.StripeConnectionError({ message: "An error occurred with our connection to Stripe." } as never);
// What Stripe answers for a subscription it has already ended.
const gone = new Stripe.errors.StripeInvalidRequestError({ type: "invalid_request_error", code: "resource_missing", message: "No such subscription", statusCode: 404 } as never);
const noKey = new Error("STRIPE_SECRET_KEY is not configured. Set it in .env.local");
const writes = () => mocks.query.mock.calls.filter(([sql]) => /^\s*UPDATE/.test(sql as string));
let row: Record<string, unknown>;

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  row = { subscription_stripe_id: "sub_1", subscription_status: "active", subscription_cancel_at_period_end: false, stripe_customer_id: "cus_1" };
  mocks.query.mockImplementation(async () => ({ rows: [row] }));
  mocks.getStripe.mockReturnValue({ subscriptions: { update: mocks.update }, billingPortal: { sessions: { create: mocks.portal } } });
});
afterEach(() => vi.restoreAllMocks());

function expectPlain(result: { ok: boolean; reason?: string; status?: number }, words: RegExp, logged: Error) {
  expect(result).toMatchObject({ ok: false, status: 500 });
  expect(result.reason).toMatch(words);
  expect(result.reason).toMatch(/on our side.*support@cambridgetcg\.com/);
  expect(result.reason).not.toMatch(/sk_live|API Key|STRIPE_/);
  expect(writes()).toEqual([]);
  expect(console.error).toHaveBeenCalledWith(expect.any(String), logged);
}

describe("when Stripe fails", () => {
  it("cancel says nothing was cancelled, or that it cannot tell, and changes nothing here", async () => {
    mocks.update.mockRejectedValueOnce(refused);
    expectPlain(await cancelSubscription("u1"), /^Your subscription was not cancelled\./, refused);
    // The request may have arrived before the connection was lost.
    mocks.update.mockRejectedValueOnce(lost);
    expectPlain(await cancelSubscription("u1"), /^We could not confirm the cancellation, so please treat your subscription as not cancelled\./, lost);
    mocks.update.mockRejectedValueOnce(gone);
    expectPlain(await cancelSubscription("u1"), /^We could not confirm the cancellation/, gone);
    mocks.getStripe.mockImplementationOnce(() => { throw noKey; });
    expectPlain(await cancelSubscription("u1"), /^Your subscription was not cancelled\./, noKey);
  });

  it("resume says it was not resumed, or that it cannot tell", async () => {
    row.subscription_cancel_at_period_end = true;
    mocks.update.mockRejectedValueOnce(refused);
    expectPlain(await resumeSubscription("u1"), /^Your subscription was not resumed and is still set to end\./, refused);
    mocks.update.mockRejectedValueOnce(lost);
    expectPlain(await resumeSubscription("u1"), /^We could not confirm that your subscription was resumed/, lost);
  });

  it("the portal says the page could not be opened", async () => {
    mocks.portal.mockRejectedValueOnce(refused);
    expectPlain(await createPortalSession("u1", "https://example.test"), /^The billing page could not be opened\./, refused);
  });
});

it("cancels when Stripe agrees", async () => {
  mocks.update.mockResolvedValue({ cancel_at: 1_800_000_000 });
  expect(await cancelSubscription("u1")).toEqual({ ok: true, cancelAt: "2027-01-15T08:00:00.000Z" });
  expect(mocks.update).toHaveBeenCalledWith("sub_1", { cancel_at_period_end: true });
  expect(writes()).toHaveLength(1);
});
