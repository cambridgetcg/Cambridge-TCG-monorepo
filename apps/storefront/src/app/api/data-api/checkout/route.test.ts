import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  getClient: vi.fn(),
  findCustomer: vi.fn(),
  bindCustomer: vi.fn(),
  listOpen: vi.fn(),
  createCustomer: vi.fn(),
  createSession: vi.fn(),
  retrievePrice: vi.fn(),
  listSessions: vi.fn(),
  expireSession: vi.fn(),
  listSubscriptions: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ query: vi.fn(), transaction: vi.fn() }));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/data-api/billing", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/data-api/billing")>()),
  getDataApiStripeClient: mocks.getClient,
  getDataApiStripeTestClient: mocks.getClient,
  findDataApiCustomer: mocks.findCustomer,
  bindDataApiCustomer: mocks.bindCustomer,
  listOpenDataApiSubscriptions: mocks.listOpen,
}));

import { DataApiBillingNotProvisionedError } from "@/lib/data-api/billing";
import { BUSINESS_USE_VERSION } from "@/lib/data-api/business-use";
import { DATA_API_PLANS } from "@/lib/data-api/plans";
import { POST } from "./route";

const USER = "8b7f0d2e-3c1a-4f5e-9a6b-1c2d3e4f5a6b";
const OPERATOR = { user: { id: USER, role: "admin", email: "ops@cambridgetcg.com" } };
const MEMBER = { user: { id: USER, role: "user", email: "member@example.test" } };
const CUSTOMER = "cus_dataapiroute001";
const TEST_ENV = {
  DATA_API_STRIPE_SECRET_KEY: "rk_test_fixture_dataapi_0000001",
  DATA_API_STRIPE_WEBHOOK_SECRET: "whsec_fixture_dataapi_00000001",
  DATA_API_STRIPE_PRICE_COLLECTOR: "price_dataapicol0001",
  DATA_API_STRIPE_PRICE_PRO: "price_dataapipro0001",
  DATA_API_STRIPE_PRICE_BUSINESS: "price_dataapibiz0001",
  DATA_API_STRIPE_PORTAL_CONFIGURATION: "bpc_dataapiportal01",
};
const LIVE_ENV = {
  DATA_API_STRIPE_SECRET_KEY: "rk_live_fixture_dataapi_0000001",
  DATA_API_STRIPE_WEBHOOK_SECRET: "whsec_fixture_dataapi_live0001",
  DATA_API_STRIPE_PRICE_COLLECTOR: "price_livecol000001",
  DATA_API_STRIPE_PRICE_PRO: "price_livepro000001",
  DATA_API_STRIPE_PRICE_BUSINESS: "price_livebiz000001",
  DATA_API_STRIPE_PORTAL_CONFIGURATION: "bpc_liveportal00001",
};

/** Pro and Business buyers tick the business box. A body that leaves the answer
 * out gets that tick, so only the tests about the box have to mention it. */
function ticked(body: string): string {
  return body.replace(/^\{"plan":"(pro|business)"(?!.*"business_use")/, '{"plan":"$1","business_use":true');
}
function request(body = '{"plan":"pro"}', options: { origin?: string | null; contentType?: string; asIs?: boolean } = {}): Request {
  const headers = new Headers({ "content-type": options.contentType ?? "application/json", "sec-fetch-site": "same-origin" });
  const origin = options.origin === undefined ? "https://cambridgetcg.com" : options.origin;
  if (origin !== null) headers.set("origin", origin);
  return new Request("https://cambridgetcg.com/api/data-api/checkout", { method: "POST", headers, body: options.asIs ? body : ticked(body) });
}
function stubEnv(values: Record<string, string>) {
  for (const [key, value] of Object.entries(values)) vi.stubEnv(key, value);
}
function openTestIntake(extra: Record<string, string> = {}) {
  stubEnv({ ...TEST_ENV, DATA_API_CHECKOUT_INTAKE: "test", ...extra });
}
function openLiveIntake(extra: Record<string, string> = {}) {
  stubEnv({ ...LIVE_ENV, DATA_API_CHECKOUT_INTAKE: "live", ...extra });
}
function session(overrides: Record<string, unknown> = {}) {
  return {
    id: "cs_test_dataapiroute001", object: "checkout.session", livemode: false, mode: "subscription",
    customer: CUSTOMER, client_reference_id: USER, metadata: { type: "data_api_subscription", plan: "pro", user_id: USER },
    url: "https://checkout.stripe.com/c/pay/cs_test_dataapiroute001", ...overrides,
  };
}
function stripePrice(id: string, overrides: Record<string, unknown> = {}, livemode = false) {
  const plan = id.includes("col") ? "collector" : id.includes("pro") ? "pro" : "business";
  const isAnnual = id.includes("yr");
  const cat = isAnnual ? DATA_API_PLANS[plan].annualPrice : DATA_API_PLANS[plan].price;
  return {
    id, object: "price", active: true, livemode, type: "recurring", currency: "gbp", unit_amount: cat.amountPence,
    recurring: { interval: cat.interval, interval_count: 1, usage_type: "licensed" },
    product: { id: `ctcg_data_api_${plan}`, object: "product", active: true, livemode, metadata: { type: "data_api_subscription", plan } },
    ...overrides,
  };
}
const nothingReached = () => {
  expect(mocks.getClient).not.toHaveBeenCalled();
  expect(mocks.createCustomer).not.toHaveBeenCalled();
  expect(mocks.createSession).not.toHaveBeenCalled();
  expect(mocks.findCustomer).not.toHaveBeenCalled();
  expect(mocks.listOpen).not.toHaveBeenCalled();
};

beforeEach(() => {
  vi.clearAllMocks();
  for (const key of [
    ...Object.keys(TEST_ENV),
    "DATA_API_STRIPE_PRICE_COLLECTOR_ANNUAL",
    "DATA_API_STRIPE_PRICE_PRO_ANNUAL",
    "DATA_API_STRIPE_PRICE_BUSINESS_ANNUAL",
    "DATA_API_CHECKOUT_INTAKE",
    "DATA_API_STRIPE_AUTOMATIC_TAX",
  ]) vi.stubEnv(key, "");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  mocks.auth.mockResolvedValue(OPERATOR);
  mocks.listOpen.mockResolvedValue([]);
  mocks.findCustomer.mockResolvedValue(null);
  mocks.bindCustomer.mockImplementation(async (_user: string, customer: string) => customer);
  mocks.createCustomer.mockResolvedValue({ id: CUSTOMER, object: "customer", livemode: false });
  mocks.createSession.mockResolvedValue(session());
  mocks.retrievePrice.mockImplementation(async (id: string) => stripePrice(id, {}, id.startsWith("price_live")));
  mocks.listSessions.mockResolvedValue({ data: [] });
  mocks.listSubscriptions.mockResolvedValue({ data: [] });
  mocks.expireSession.mockResolvedValue({});
  mocks.getClient.mockReturnValue({
    customers: { create: mocks.createCustomer },
    checkout: { sessions: { create: mocks.createSession, list: mocks.listSessions, expire: mocks.expireSession } },
    subscriptions: { list: mocks.listSubscriptions },
    prices: { retrieve: mocks.retrievePrice },
  });
});
afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); });

describe("membership checkout admission", () => {
  it("answers 410 while intake is closed, even to an operator, before configuration, DB or Stripe", async () => {
    for (const intake of ["", "closed", "open", "TEST", "LIVE"]) {
      stubEnv({ ...TEST_ENV, DATA_API_CHECKOUT_INTAKE: intake });
      const response = await POST(request());
      expect(response.status).toBe(410);
      expect(response.headers.get("cache-control")).toContain("no-store");
      await expect(response.json()).resolves.toMatchObject({ error: { code: "DATA_API_CHECKOUT_CLOSED" } });
    }
    nothingReached();
  });

  it("checks origin and body before authentication", async () => {
    expect((await POST(request('{"plan":"pro"}', { origin: "https://other.example" }))).status).toBe(403);
    expect((await POST(request('{"plan":"pro"}', { origin: null }))).status).toBe(403);
    for (const body of ["not-json", "{}", '{"plan":"free"}', '{"plan":"enterprise"}', '{"plan":"pro","price":"price_forged0001"}', '{"plan":"pro","business_use":"true"}', '{"plan":"pro","business_use":1}', '["pro"]']) {
      expect((await POST(request(body))).status).toBe(400);
    }
    expect((await POST(request('{"plan":"pro"}', { contentType: "text/plain" }))).status).toBe(400);
    expect((await POST(request(`{"plan":"pro","pad":"${"x".repeat(2000)}"}`))).status).toBe(413);
    expect(mocks.auth).not.toHaveBeenCalled();
    nothingReached();
  });

  it("admits only operators to test-mode checkout, refusing ordinary members", async () => {
    openTestIntake();
    for (const user of [{ id: USER, role: "user" }, { id: USER, role: "wholesale" }, { id: USER, role: "Admin" }, { id: USER, role: "" }, { id: USER }]) {
      mocks.auth.mockResolvedValue({ user });
      const response = await POST(request());
      expect(response.status).toBe(410);
      await expect(response.json()).resolves.toMatchObject({ error: { code: "DATA_API_CHECKOUT_CLOSED" } });
    }
    nothingReached();
    mocks.auth.mockResolvedValue(OPERATOR);
    expect((await POST(request())).status).toBe(200);
  });

  it("admits ordinary signed-in members in live mode with automatic tax when enabled", async () => {
    openLiveIntake({ DATA_API_STRIPE_AUTOMATIC_TAX: "on", DATA_API_COLLECTOR_SIGN_UPS: "open" });
    mocks.auth.mockResolvedValue(MEMBER);
    mocks.createCustomer.mockResolvedValueOnce({ id: CUSTOMER, object: "customer", livemode: true });
    mocks.createSession.mockResolvedValueOnce(session({
      id: "cs_live_dataapiroute001", livemode: true, metadata: { type: "data_api_subscription", plan: "collector", user_id: USER },
      url: "https://checkout.stripe.com/c/pay/cs_live_dataapiroute001",
    }));
    const response = await POST(request('{"plan":"collector"}'));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      schema: "cambridgetcg.data-api-billing-redirect/1", kind: "checkout", url: "https://checkout.stripe.com/c/pay/cs_live_dataapiroute001",
    });
    expect(mocks.bindCustomer).toHaveBeenCalledWith(USER, CUSTOMER, { environment: "live" });
    expect(mocks.createSession.mock.calls[0]![0]).toMatchObject({
      line_items: [{ price: "price_livecol000001", quantity: 1 }],
      automatic_tax: { enabled: true },
      tax_id_collection: { enabled: true },
      customer_update: { address: "auto", name: "auto" },
    });
  });

  it("opens no Collector checkout during the pause, before touching billing or Stripe, and still opens Pro", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-01T12:00:00Z") });
    try {
      openLiveIntake();
      mocks.auth.mockResolvedValue(MEMBER);
      const paused = await POST(request('{"plan":"collector"}'));
      expect(paused.status).toBe(410);
      expect((await paused.json()).error).toMatchObject({ code: "plan_sign_ups_paused", message: expect.stringContaining("Existing Collector plans carry on as usual") });
      nothingReached();
      mocks.createCustomer.mockResolvedValueOnce({ id: CUSTOMER, object: "customer", livemode: true });
      mocks.createSession.mockResolvedValueOnce(session({ id: "cs_live_dataapiroute001", livemode: true, url: "https://checkout.stripe.com/c/pay/cs_live_dataapiroute001" }));
      expect((await POST(request('{"plan":"pro"}'))).status).toBe(200);
      // Operators can still test the Collector pages in Stripe test mode.
      openTestIntake();
      mocks.auth.mockResolvedValue(OPERATOR);
      expect((await POST(request('{"plan":"collector"}'))).status).toBe(200);
    } finally {
      vi.useRealTimers();
    }
  });

  it("sells Pro and Business from 2027 only to a buyer who confirms it is for a business, before touching billing or Stripe", async () => {
    openLiveIntake();
    mocks.auth.mockResolvedValue(MEMBER);
    mocks.createCustomer.mockResolvedValue({ id: CUSTOMER, object: "customer", livemode: true });
    mocks.createSession.mockResolvedValue(session({ id: "cs_live_dataapiroute001", livemode: true, url: "https://checkout.stripe.com/c/pay/cs_live_dataapiroute001" }));
    const metadata = () => mocks.createSession.mock.calls.at(-1)![0];

    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-31T22:59:59Z") });
    expect((await POST(request('{"plan":"pro"}', { asIs: true }))).status).toBe(200);
    expect(metadata().metadata).not.toHaveProperty("business_use");

    vi.setSystemTime(new Date("2026-12-31T23:00:00Z"));
    vi.clearAllMocks();
    for (const body of ['{"plan":"pro"}', '{"plan":"business","interval":"month"}', '{"plan":"pro","business_use":false}', '{"plan":"pro","business_use":null}']) {
      const refused = await POST(request(body, { asIs: true }));
      expect(refused.status).toBe(400);
      expect((await refused.json()).error.code).toBe("business_use_required");
    }
    nothingReached();

    for (const plan of ["pro", "business"]) {
      expect((await POST(request(JSON.stringify({ plan, business_use: true }), { asIs: true }))).status).toBe(200);
      expect(metadata().metadata).toMatchObject({ plan, business_use: BUSINESS_USE_VERSION });
      expect(metadata().subscription_data.metadata).toEqual(metadata().metadata);
    }
  });

  it("never asks a Collector buyer, and always asks in test mode so operators can try it early", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-23T12:00:00Z") });
    openTestIntake();
    const refused = await POST(request('{"plan":"pro"}', { asIs: true }));
    expect((await refused.json()).error.code).toBe("business_use_required");
    nothingReached();
    expect((await POST(request('{"plan":"collector","business_use":true}', { asIs: true }))).status).toBe(200);
    expect(mocks.createSession.mock.calls[0]![0].metadata).not.toHaveProperty("business_use");
  });

  it("fails closed (503) on cross-mode mismatches (live intake + test key, or test intake + live key)", async () => {
    mocks.auth.mockResolvedValue(MEMBER);
    stubEnv({ ...TEST_ENV, DATA_API_CHECKOUT_INTAKE: "live" });
    expect((await POST(request())).status).toBe(503);

    mocks.auth.mockResolvedValue(OPERATOR);
    stubEnv({ ...LIVE_ENV, DATA_API_CHECKOUT_INTAKE: "test" });
    expect((await POST(request())).status).toBe(503);
    nothingReached();
  });

  it("requires a signed-in account before revealing whether intake is open", async () => {
    mocks.auth.mockResolvedValue(null);
    openLiveIntake();
    expect((await POST(request())).status).toBe(401);
    nothingReached();
  });

  it("sells nothing while no billing portal configuration is pinned", async () => {
    openTestIntake({ DATA_API_STRIPE_PORTAL_CONFIGURATION: "" });
    const response = await POST(request());
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({ error: { code: "checkout_unavailable" } });
    nothingReached();
  });

  it("refuses to stack a second subscription on one Stripe may still bill", async () => {
    openTestIntake();
    mocks.listOpen.mockResolvedValue([{ planId: "pro", status: "past_due", cancelAtPeriodEnd: false, currentPeriodEnd: null }]);
    const response = await POST(request('{"plan":"business"}'));
    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({ error: { code: "subscription_exists" } });
    expect(mocks.createSession).not.toHaveBeenCalled();
  });
});

/** Stripe as this route meets it: sessions stay payable until paid or expired,
 * a paid one leaves a subscription, and a repeated key replays the first answer. */
function rememberingStripe() {
  type Kept = { id: string; status: "open" | "complete" | "expired"; answer: ReturnType<typeof session> };
  const sessions: Kept[] = [];
  const subscriptions: { id: string; status: string }[] = [];
  const answers = new Map<string, Kept>();
  mocks.findCustomer.mockResolvedValue(CUSTOMER);
  mocks.listSessions.mockImplementation(async () => ({ data: [...sessions].reverse().map(({ id, status }) => ({ id, status })) }));
  mocks.listSubscriptions.mockImplementation(async () => ({ data: [...subscriptions] }));
  mocks.expireSession.mockImplementation(async (id: string) => {
    const one = sessions.find((kept) => kept.id === id)!;
    if (one.status !== "open") throw Object.assign(new Error("not open"), { type: "StripeInvalidRequestError" });
    one.status = "expired";
  });
  mocks.createSession.mockImplementation(async (params: { metadata: Record<string, string> }, { idempotencyKey }: { idempotencyKey: string }) => {
    const before = answers.get(idempotencyKey);
    if (before) return before.answer;
    const id = `cs_test_remembered00${sessions.length + 1}`;
    const kept: Kept = { id, status: "open", answer: session({ id, metadata: params.metadata, url: `https://checkout.stripe.com/c/pay/${id}` }) };
    sessions.push(kept);
    answers.set(idempotencyKey, kept);
    return kept.answer;
  });
  const pay = (id: string) => {
    const one = sessions.find((kept) => kept.id === id)!;
    if (one.status !== "open") return false;
    one.status = "complete";
    subscriptions.push({ id: `sub_${id}`, status: "active" });
    return true;
  };
  const payable = () => sessions.filter((kept) => kept.status === "open").map((kept) => kept.id);
  const opened = async (plan: string) => {
    const response = await POST(request(JSON.stringify({ plan })));
    const body = await response.json();
    return { status: response.status, code: body.error?.code as string | undefined, id: (body.url as string | undefined)?.split("/").pop() ?? "" };
  };
  return { pay, payable, opened, subscriptions };
}

describe("one plan at a time, by Stripe's own record", () => {
  beforeEach(() => openTestIntake());

  it("closes the first plan's page when a second is opened, so only one can be paid", async () => {
    const stripe = rememberingStripe();
    const collector = await stripe.opened("collector");
    const pro = await stripe.opened("pro");
    expect(stripe.payable()).toEqual([pro.id]);
    expect(stripe.pay(collector.id)).toBe(false);
    expect(stripe.pay(pro.id)).toBe(true);
    expect(stripe.subscriptions).toHaveLength(1);
  });

  it("gives a page that can be paid to someone who goes back to their first plan", async () => {
    const stripe = rememberingStripe();
    const first = await stripe.opened("collector");
    await stripe.opened("pro");
    const again = await stripe.opened("collector");
    expect(again.id).not.toBe(first.id);
    expect(stripe.payable()).toEqual([again.id]);
  });

  it("refuses a second plan once the first is paid, before our own table has heard", async () => {
    const stripe = rememberingStripe();
    stripe.pay((await stripe.opened("collector")).id);
    expect(mocks.listOpen).toHaveBeenCalled();
    await expect(stripe.opened("pro")).resolves.toMatchObject({ status: 409, code: "subscription_exists" });
    expect(stripe.payable()).toEqual([]);
  });

  it("stops when the open page is paid while it is being closed", async () => {
    const stripe = rememberingStripe();
    const collector = await stripe.opened("collector");
    const expire = mocks.expireSession.getMockImplementation()!;
    mocks.expireSession.mockImplementationOnce(async (id: string) => { stripe.pay(collector.id); return expire(id); });
    await expect(stripe.opened("pro")).resolves.toMatchObject({ status: 409, code: "checkout_finishing" });
    expect(mocks.createSession).toHaveBeenCalledTimes(1);
  });

  it("lets someone subscribe again after their last plan has ended", async () => {
    const stripe = rememberingStripe();
    stripe.subscriptions.push({ id: "sub_old1", status: "canceled" }, { id: "sub_old2", status: "incomplete_expired" });
    await expect(stripe.opened("pro")).resolves.toMatchObject({ status: 200 });
    stripe.subscriptions.push({ id: "sub_unpaid", status: "past_due" });
    await expect(stripe.opened("pro")).resolves.toMatchObject({ status: 409, code: "subscription_exists" });
  });

  it("opens no page when Stripe cannot say what is already there", async () => {
    const stripe = rememberingStripe();
    mocks.listSubscriptions.mockRejectedValueOnce(Object.assign(new Error("no right"), { type: "StripePermissionError" }));
    await expect(stripe.opened("pro")).resolves.toMatchObject({ status: 503, code: "checkout_unavailable" });
    expect(mocks.createSession).not.toHaveBeenCalled();
  });
});

describe("membership checkout session", () => {
  it("creates the account's environment-scoped customer, then a typed subscription Checkout", async () => {
    openTestIntake();
    vi.useFakeTimers({ now: new Date("2026-10-28T12:34:56Z"), toFake: ["Date"] });
    const response = await POST(request());
    expect(response.status).toBe(200);
    expect(mocks.createCustomer).toHaveBeenCalledWith(
      { email: "ops@cambridgetcg.com", metadata: { type: "data_api_customer", user_id: USER, environment: "test" } },
      { idempotencyKey: `data-api:test:customer:${USER}` },
    );
    expect(mocks.bindCustomer).toHaveBeenCalledWith(USER, CUSTOMER, { environment: "test" });
    const [params, options] = mocks.createSession.mock.calls[0]!;
    const metadata = { type: "data_api_subscription", plan: "pro", interval: "month", user_id: USER, business_use: BUSINESS_USE_VERSION };
    expect(params).toEqual({
      mode: "subscription", customer: CUSTOMER, client_reference_id: USER,
      line_items: [{ price: "price_dataapipro0001", quantity: 1 }],
      allow_promotion_codes: true,
      success_url: "https://cambridgetcg.com/account/data?billing=complete&session_id={CHECKOUT_SESSION_ID}",
      cancel_url: "https://cambridgetcg.com/membership?billing=cancelled",
      expires_at: Date.parse("2026-10-28T12:30:00Z") / 1000 + 3600,
      metadata, subscription_data: { metadata },
    });
    expect(options.idempotencyKey).toMatch(/^data-api:test:checkout:[0-9a-f]{64}$/);
  });

  it("supports annual interval checkout with 2-months-free annual price and rejects annual when unconfigured", async () => {
    openTestIntake();
    const unconfigured = await POST(request('{"plan":"pro","interval":"year"}'));
    expect(unconfigured.status).toBe(400);
    await expect(unconfigured.json()).resolves.toMatchObject({ error: { code: "annual_billing_unavailable" } });

    const badInterval = await POST(request('{"plan":"pro","interval":"week"}'));
    expect(badInterval.status).toBe(400);

    openTestIntake({
      DATA_API_STRIPE_PRICE_COLLECTOR_ANNUAL: "price_dataapicolyr01",
      DATA_API_STRIPE_PRICE_PRO_ANNUAL: "price_dataapiproyr01",
      DATA_API_STRIPE_PRICE_BUSINESS_ANNUAL: "price_dataapibizyr01",
    });
    const response = await POST(request('{"plan":"pro","interval":"year"}'));
    expect(response.status).toBe(200);
    expect(mocks.retrievePrice).toHaveBeenCalledWith("price_dataapiproyr01", { expand: ["product"] });
    expect(mocks.createSession.mock.calls[0]![0]).toMatchObject({
      line_items: [{ price: "price_dataapiproyr01", quantity: 1 }],
      allow_promotion_codes: true,
      metadata: { type: "data_api_subscription", plan: "pro", interval: "year", user_id: USER },
      subscription_data: { metadata: { type: "data_api_subscription", plan: "pro", interval: "year", user_id: USER } },
    });
  });

  it("reuses an existing customer and replays an identical request under the same key", async () => {
    openTestIntake();
    mocks.findCustomer.mockResolvedValue(CUSTOMER);
    vi.useFakeTimers({ now: new Date("2026-10-28T12:31:00Z"), toFake: ["Date"] });
    await POST(request());
    vi.setSystemTime(new Date("2026-10-28T12:39:59Z"));
    await POST(request());
    mocks.createSession.mockResolvedValueOnce(session({ metadata: { type: "data_api_subscription", plan: "business", user_id: USER } }));
    expect((await POST(request('{"plan":"business"}'))).status).toBe(200);
    expect(mocks.createCustomer).not.toHaveBeenCalled();
    const keys = mocks.createSession.mock.calls.map(([, options]) => options.idempotencyKey);
    expect(keys[0]).toBe(keys[1]);
    expect(keys[2]).not.toBe(keys[0]);
  });

  it.each<[string, Record<string, unknown>]>([
    ["a live session in test mode", { livemode: true }],
    ["an untyped session", { metadata: {} }],
    ["another customer", { customer: "cus_someoneelse001" }],
    ["another account", { client_reference_id: "someone-else" }],
    ["a payment session", { mode: "payment" }],
    ["a non-Stripe URL", { url: "https://evil.example/pay" }],
    ["a live session id in test mode", { id: "cs_live_dataapiroute001" }],
  ])("refuses %s from Stripe", async (_label, overrides) => {
    openTestIntake();
    mocks.createSession.mockResolvedValueOnce(session(overrides));
    const response = await POST(request());
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({ error: { code: "checkout_session_mismatch" } });
  });

  it("refuses mismatched price attestation before creating a customer or session", async () => {
    openTestIntake();
    mocks.retrievePrice.mockImplementationOnce(async (id: string) => stripePrice(id, { unit_amount: 1 }));
    const response = await POST(request());
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({ error: { code: "checkout_price_mismatch" } });
    expect(mocks.createCustomer).not.toHaveBeenCalled();
    expect(mocks.createSession).not.toHaveBeenCalled();
  });

  it("reports missing tables as not provisioned and hides provider detail", async () => {
    openTestIntake();
    mocks.listOpen.mockRejectedValueOnce(new DataApiBillingNotProvisionedError());
    let response = await POST(request());
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({ error: { code: "billing_not_provisioned" } });
    mocks.createSession.mockRejectedValueOnce(new Error("secret provider detail"));
    response = await POST(request());
    const body = await response.json();
    expect(response.status).toBe(503);
    expect(body.error.code).toBe("checkout_unavailable");
    expect(JSON.stringify(body)).not.toContain("secret provider detail");
  });
});
