import https from "node:https";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import Stripe from "stripe";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const vercel = vi.hoisted(() => ({ getToken: vi.fn(), deleteTokenCacheEntry: vi.fn() }));
vi.mock("@vercel/connect", () => vercel);

// The real SDK over a pretend network: these are the requests Stripe would get.
type Sent = { path: string; key: string; body: string | null; idempotencyKey: unknown };
let sent: Sent[];
let answer: (request: Sent) => { status: number; body: object };

const OK = { status: 200, body: { id: "ok_1", object: "balance" } };
const REFUSED = { status: 401, body: { error: { type: "invalid_request_error", code: "api_key_expired", message: "Expired API Key provided" } } };
const NAME = "stripe/test-key";
const APP = { subject: { type: "app" } };
let errors: ReturnType<typeof vi.spyOn>;

async function stripe() { return import("./stripe"); }

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  sent = [];
  answer = () => OK;
  errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.stubEnv("STRIPE_CONNECTOR", "");
  vi.stubEnv("STRIPE_SECRET_KEY", "");
  vi.spyOn(Stripe, "createNodeHttpClient").mockReturnValue({
    getClientName: () => "node",
    async makeRequest(_host: string, _port: unknown, path: string, _method: string, headers: Record<string, unknown>, body: string | null) {
      const request = { path, key: String(headers.Authorization), body, idempotencyKey: headers["Idempotency-Key"] };
      sent.push(request);
      const { status, body: json } = answer(request);
      return { getStatusCode: () => status, getHeaders: () => ({}), getRawResponse: () => ({}), toStream: () => null, toJSON: async () => structuredClone(json) };
    },
  } as never);
  // The SDK's own client, which a stored key uses, stops here: nothing leaves this machine.
  vi.spyOn(https, "request").mockImplementation(((options: { path: string; headers: Record<string, unknown> }) => {
    sent.push({ path: options.path, key: String(options.headers.Authorization), body: null, idempotencyKey: undefined });
    throw new Error("no network in tests");
  }) as never);
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

const keys = () => sent.map(request => request.key);

describe("with a managed key", () => {
  beforeEach(() => vi.stubEnv("STRIPE_CONNECTOR", ` ${NAME}\n`));

  it("asks Vercel for the key on each request, so a rotated key is used with no restart", async () => {
    vercel.getToken.mockResolvedValueOnce("rk_live_one").mockResolvedValueOnce("rk_live_two");
    const { getStripe } = await stripe();
    const client = getStripe();
    await client.balance.retrieve();
    await client.balance.retrieve();
    expect(keys()).toEqual(["Bearer rk_live_one", "Bearer rk_live_two"]);
    expect(vercel.getToken).toHaveBeenCalledWith(NAME, APP);
    expect(getStripe()).toBe(client);
  });

  it("asks once more when Stripe refuses the key, and sends the same request again", async () => {
    vercel.getToken.mockResolvedValueOnce("rk_live_old").mockResolvedValueOnce("rk_live_new");
    answer = ({ key }) => key.endsWith("old") ? REFUSED : { status: 200, body: { id: "tr_1", object: "transfer" } };
    const { getStripe } = await stripe();
    const transfer = await getStripe().transfers.create({ amount: 500, currency: "gbp", destination: "acct_1" }, { idempotencyKey: "payout-trade-1" });
    expect(transfer.id).toBe("tr_1");
    expect(vercel.deleteTokenCacheEntry).toHaveBeenCalledWith(NAME, APP);
    const [first, second] = sent;
    expect(sent).toHaveLength(2);
    expect(second).toEqual({ ...first, key: "Bearer rk_live_new" });
    expect(second.idempotencyKey).toBe("payout-trade-1");
  });

  it("reports the refusal when the key is no different, or the new one is refused too", async () => {
    answer = () => REFUSED;
    const { getStripe } = await stripe();
    vercel.getToken.mockResolvedValue("rk_live_dead");
    await expect(getStripe().balance.retrieve()).rejects.toMatchObject({ type: "StripeAuthenticationError" });
    expect(sent).toHaveLength(1);

    sent = [];
    vercel.getToken.mockResolvedValueOnce("rk_live_dead").mockResolvedValueOnce("rk_live_also_dead");
    await expect(getStripe().balance.retrieve()).rejects.toMatchObject({ type: "StripeAuthenticationError" });
    expect(sent).toHaveLength(2);

    sent = [];
    vercel.getToken.mockResolvedValueOnce("rk_live_dead").mockRejectedValueOnce(new Error("away"));
    await expect(getStripe().balance.retrieve()).rejects.toMatchObject({ type: "StripeAuthenticationError" });
    expect(sent).toHaveLength(1);
  });

  it("sends any other refusal once: a declined payment is not a bad key", async () => {
    vercel.getToken.mockResolvedValue("rk_live_one");
    const { getStripe } = await stripe();
    for (const status of [400, 402, 403, 404]) {
      sent = [];
      answer = () => ({ status, body: { error: { type: "invalid_request_error", message: "no" } } });
      await expect(getStripe().balance.retrieve()).rejects.toBeInstanceOf(Error);
      expect([status, sent.length]).toEqual([status, 1]);
    }
    expect(vercel.deleteTokenCacheEntry).not.toHaveBeenCalled();
  });

  it("uses the stored key while Vercel cannot hand over the managed one, and says so without either", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", " rk_live_stored\n");
    vercel.getToken.mockRejectedValue(Object.assign(new Error("not linked: rk_live_leak"), { name: "ConnectError", status: 403, code: "forbidden" }));
    const { getStripe } = await stripe();
    await getStripe().balance.retrieve();
    expect(keys()).toEqual(["Bearer rk_live_stored"]);
    expect(errors.mock.calls).toEqual([["[stripe] Vercel did not hand over the managed key (ConnectError 403 forbidden); using STRIPE_SECRET_KEY"]]);
  });

  it("does not wait for ever on Vercel", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "rk_live_stored");
    vercel.getToken.mockReturnValue(new Promise(() => undefined));
    const { getStripe } = await stripe();
    vi.useFakeTimers();
    const balance = getStripe().balance.retrieve();
    await vi.advanceTimersByTimeAsync(4_900);
    expect(sent).toEqual([]);
    await vi.advanceTimersByTimeAsync(200);
    await balance;
    expect(keys()).toEqual(["Bearer rk_live_stored"]);
  });

  it("fails, and does not hang, when there is no key at all; nothing is sent", async () => {
    vercel.getToken.mockRejectedValue(new Error("away"));
    for (const stored of ["", "pk_live_publishable"]) {
      vi.stubEnv("STRIPE_SECRET_KEY", stored);
      const { getStripe } = await stripe();
      await expect(getStripe().balance.retrieve(undefined, { maxNetworkRetries: 0 })).rejects.toMatchObject({ type: "StripeConnectionError" });
    }
    expect(sent).toEqual([]);
  });

  it("tells the daily check whether Vercel answers", async () => {
    const { managedStripeKeyAnswers } = await stripe();
    vercel.getToken.mockResolvedValueOnce("rk_live_one").mockResolvedValueOnce("not a stripe key").mockRejectedValueOnce(new Error("away"));
    expect([await managedStripeKeyAnswers(), await managedStripeKeyAnswers(), await managedStripeKeyAnswers()]).toEqual([true, false, false]);
  });
});

describe("with only a stored key", () => {
  it("works as before, and never asks Vercel", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", " sk_live_stored\n");
    const { getStripe, managedStripeKeyAnswers } = await stripe();
    await expect(getStripe().balance.retrieve(undefined, { maxNetworkRetries: 0 })).rejects.toMatchObject({ type: "StripeConnectionError" });
    expect(keys()).toEqual(["Bearer sk_live_stored"]);
    expect(await managedStripeKeyAnswers()).toBe(true);
    expect(vercel.getToken).not.toHaveBeenCalled();
  });

  it("throws at once when nothing is set", async () => {
    const { getStripe } = await stripe();
    expect(() => getStripe()).toThrow(/^STRIPE_SECRET_KEY is not configured/);
  });
});

it("knows which keys Stripe could accept", async () => {
  const { stripeConfigured } = await stripe();
  const usable = (key: string) => { vi.stubEnv("STRIPE_SECRET_KEY", key); return stripeConfigured(); };
  expect(["sk_live_x", " rk_live_x\n", "rk_test_x"].map(usable)).toEqual([true, true, true]);
  expect(["", "  ", "pk_live_x", "leftover"].map(usable)).toEqual([false, false, false, false]);
  vi.stubEnv("STRIPE_CONNECTOR", NAME);
  expect(stripeConfigured()).toBe(true);
});

it("checks a webhook's signature whatever state the key is in", async () => {
  const body = JSON.stringify({ id: "evt_1", object: "event" });
  const header = Stripe.webhooks.generateTestHeaderString({ payload: body, secret: "whsec_test" });
  const { getStripe } = await stripe();
  for (const [connector, stored] of [[NAME, ""], ["", "pk_live_x"], ["", "sk_live_x"]]) {
    vi.stubEnv("STRIPE_CONNECTOR", connector);
    vi.stubEnv("STRIPE_SECRET_KEY", stored);
    expect(getStripe().webhooks.constructEvent(body, header, "whsec_test").id).toBe("evt_1");
  }
  expect(vercel.getToken).not.toHaveBeenCalled();
});

it("is the only place that reads the main key, so one rotation reaches everything", () => {
  const src = join(__dirname, "..");
  const readers = readdirSync(src, { recursive: true, encoding: "utf8" })
    .filter(file => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
    .filter(file => /process\.env\.STRIPE_SECRET_KEY|new Stripe\(/.test(readFileSync(join(src, file), "utf8").replace(/^\s*\/\/.*$/gm, "")))
    .map(file => relative(src, join(src, file)));
  expect(readers.sort()).toEqual([
    "lib/data-api/billing/client.server.ts",
    "lib/prism-signals/stripe/client.server.ts",
    "lib/stripe.ts",
  ]);
});
