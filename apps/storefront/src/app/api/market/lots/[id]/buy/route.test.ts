import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ begin: vi.fn(), query: vi.fn(), create: vi.fn() }));
vi.mock("@/lib/auth", () => ({ auth: async () => ({ user: { id: "u1", email: "buyer@example.test" } }) }));
vi.mock("@/lib/release/production-gates", () => ({ p2pCommitmentPauseResponse: () => null }));
vi.mock("@/lib/market/lots", () => ({ getLot: async () => ({ id: "l1", title: "Lot", price: "5.00", items: [] }), beginLotPurchase: mocks.begin }));
vi.mock("@/lib/db", () => ({ query: mocks.query }));
vi.mock("stripe", () => ({ default: class { checkout = { sessions: { create: mocks.create } }; } }));
import { POST } from "./route";

const buy = () => POST(new Request("https://example.test", { method: "POST" }), { params: Promise.resolve({ id: "l1" }) });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.begin.mockResolvedValue({ ok: true, trade: { id: "t1" } });
  mocks.create.mockResolvedValue({ id: "cs_1", url: "https://checkout.example.test/cs_1" });
});
afterEach(() => vi.unstubAllEnvs());

it("never marks a lot sold when no key could take the payment", async () => {
  for (const key of ["", "pk_live_publishable"]) {
    vi.stubEnv("STRIPE_SECRET_KEY", key);
    const response = await buy();
    expect([response.status, (await response.json()).code]).toEqual([503, "payments_unconfigured"]);
  }
  expect(mocks.begin).not.toHaveBeenCalled();
});

it("opens checkout with a usable key", async () => {
  vi.stubEnv("STRIPE_SECRET_KEY", "rk_test_not_a_key");
  expect(await (await buy()).json()).toEqual({ url: "https://checkout.example.test/cs_1", tradeId: "t1" });
});
