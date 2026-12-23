import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), getConnectStatus: vi.fn(), syncAccountFromStripe: vi.fn() }));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/payouts/stripe-connect", () => ({ getConnectStatus: mocks.getConnectStatus, syncAccountFromStripe: mocks.syncAccountFromStripe }));
import { POST } from "./route";

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  mocks.auth.mockResolvedValue({ user: { id: "u1" } });
  mocks.getConnectStatus.mockResolvedValue({ accountId: "acct_1", status: "pending" });
});
afterEach(() => vi.restoreAllMocks());

it("returns the fresh status", async () => {
  mocks.syncAccountFromStripe.mockResolvedValue({ accountId: "acct_1", status: "verified" });
  const response = await POST();
  expect([response.status, await response.json()]).toEqual([200, { status: { accountId: "acct_1", status: "verified" } }]);
});

it("says a failure is ours, and keeps Stripe's words in the log", async () => {
  const refused = new Error("Expired API Key provided: sk_live_********abcd");
  mocks.syncAccountFromStripe.mockRejectedValue(refused);
  const response = await POST();
  const body = await response.json();
  expect(response.status).toBe(500);
  expect(Object.keys(body)).toEqual(["error"]);
  expect(body.error).toMatch(/on our side.*support@cambridgetcg\.com/);
  expect(body.error).not.toMatch(/sk_live|API Key/);
  expect(console.error).toHaveBeenCalledWith(expect.any(String), refused);
});
