import type Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findCustomer: vi.fn(),
  recordEvent: vi.fn(),
  queueNotice: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ query: vi.fn(), transaction: vi.fn() }));
vi.mock("./notifications.server", () => ({ queueDataApiBillingNotice: mocks.queueNotice }));
vi.mock("./store.server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./store.server")>()),
  findDataApiCustomer: mocks.findCustomer,
  recordDataApiStripeEvent: mocks.recordEvent,
}));

import { readDataApiBillingConfig } from "./config.server";
import { reconcileDataApiSubscriptions, syncDataApiCheckoutSession } from "./reconcile.server";

const USER = "8b7f0d2e-3c1a-4f5e-9a6b-1c2d3e4f5a6b";
const CUSTOMER = "cus_reconcile00001";
const SUB_ID = "sub_reconcile00001";
const SESSION_ID = "cs_test_reconcile00001";
const NOW = new Date("2026-12-11T04:00:00.000Z");

const config = readDataApiBillingConfig({
  DATA_API_STRIPE_SECRET_KEY: "rk_test_fixture_dataapi_0000001",
  DATA_API_STRIPE_WEBHOOK_SECRET: "whsec_fixture_dataapi_00000001",
  DATA_API_STRIPE_PRICE_COLLECTOR: "price_dataapicol0001",
  DATA_API_STRIPE_PRICE_PRO: "price_dataapipro0001",
  DATA_API_STRIPE_PRICE_BUSINESS: "price_dataapibiz0001",
  DATA_API_STRIPE_PRICE_COLLECTOR_ANNUAL: "price_dataapicolyr01",
  DATA_API_STRIPE_PRICE_PRO_ANNUAL: "price_dataapiproyr01",
  DATA_API_STRIPE_PRICE_BUSINESS_ANNUAL: "price_dataapibizyr01",
});

function stripeSub(overrides: Record<string, unknown> = {}): Stripe.Subscription {
  return {
    id: SUB_ID,
    object: "subscription",
    livemode: false,
    customer: CUSTOMER,
    status: "active",
    cancel_at_period_end: false,
    metadata: { type: "data_api_subscription", plan: "pro", user_id: USER },
    items: {
      object: "list",
      has_more: false,
      data: [{ quantity: 1, current_period_end: 1_800_000_000, price: { id: "price_dataapipro0001" } }],
    },
    ...overrides,
  } as unknown as Stripe.Subscription;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  mocks.findCustomer.mockResolvedValue(CUSTOMER);
  mocks.recordEvent.mockResolvedValue({ disposition: "recorded", outcome: "applied", code: "subscription_synced" });
  mocks.queueNotice.mockResolvedValue({ queued: true, kind: "activated" });
});

describe("reconcileDataApiSubscriptions", () => {
  it("returns ran=false when billing tables are not provisioned", async () => {
    const query = vi.fn().mockRejectedValueOnce(Object.assign(new Error("missing"), { code: "42P01" }));
    const stripe = { checkout: { sessions: { list: vi.fn() } }, subscriptions: { retrieve: vi.fn() } };
    const result = await reconcileDataApiSubscriptions({
      config,
      query,
      stripe: stripe as unknown as Pick<Stripe, "checkout" | "subscriptions">,
      now: () => NOW,
    });
    expect(result).toMatchObject({ ran: false, reason: "not_provisioned", errors: 0 });
    expect(stripe.checkout.sessions.list).not.toHaveBeenCalled();
  });

  it("repairs drifted local rows and missed recent Checkout sessions while skipping unchanged subscriptions", async () => {
    const subUnchanged = "sub_unchanged00001";
    const subMissed = "sub_missed00000001";
    const query = vi.fn(async (sql: string, params?: unknown[]) => {
      if (sql.includes("status <> ALL")) {
        return {
          rows: [
            {
              stripe_subscription_id: subUnchanged,
              plan_id: "pro",
              status: "active",
              cancel_at_period_end: false,
              current_period_end: new Date(1_800_000_000_000).toISOString(),
            },
            {
              stripe_subscription_id: SUB_ID,
              plan_id: "collector",
              status: "active",
              cancel_at_period_end: false,
              current_period_end: new Date(1_800_000_000_000).toISOString(),
            },
          ],
        };
      }
      if (sql.includes("WHERE stripe_subscription_id = $1") && params?.[0] === subMissed) {
        return { rows: [] };
      }
      return { rows: [] };
    });

    const stripe = {
      checkout: {
        sessions: {
          list: vi.fn().mockResolvedValue({
            data: [
              {
                id: "cs_test_missed000001",
                livemode: false,
                mode: "subscription",
                metadata: { type: "data_api_subscription" },
                subscription: subMissed,
              },
              // Non-data-api session is ignored
              {
                id: "cs_test_other0000001",
                livemode: false,
                mode: "subscription",
                metadata: { type: "other" },
                subscription: "sub_ignored0000001",
              },
            ],
          }),
        },
      },
      subscriptions: {
        retrieve: vi.fn(async (id: string) => {
          if (id === subUnchanged) return stripeSub({ id: subUnchanged });
          if (id === SUB_ID) return stripeSub({ id: SUB_ID, items: { has_more: false, data: [{ quantity: 1, current_period_end: 1_800_000_000, price: { id: "price_dataapiproyr01" } }] } });
          return stripeSub({ id: subMissed });
        }),
      },
    };

    const result = await reconcileDataApiSubscriptions({
      config,
      query,
      stripe: stripe as unknown as Pick<Stripe, "checkout" | "subscriptions">,
      now: () => NOW,
    });

    expect(result).toEqual({
      ran: true,
      environment: "test",
      checkedSessions: 1,
      checkedSubscriptions: 3,
      synced: 2,
      unchanged: 1,
      errors: 0,
    });
    expect(mocks.recordEvent).toHaveBeenCalledTimes(2);
    expect(mocks.recordEvent.mock.calls[0]![0]).toMatchObject({
      eventId: expect.stringMatching(/^evt_rec[0-9a-f]{32}$/),
      eventType: "reconcile.subscription.sync",
      environment: "test",
      livemode: false,
    });
  });
});

describe("syncDataApiCheckoutSession", () => {
  it("rejects malformed or wrong-mode session ids before calling Stripe", async () => {
    const stripe = { checkout: { sessions: { retrieve: vi.fn() } }, subscriptions: { retrieve: vi.fn() } };
    const bad = await syncDataApiCheckoutSession(USER, "not-a-session", {
      config,
      stripe: stripe as unknown as Pick<Stripe, "checkout" | "subscriptions">,
    });
    expect(bad).toMatchObject({ ok: false, code: "invalid_session_id", status: 400 });

    const mismatch = await syncDataApiCheckoutSession(USER, "cs_live_1234567890", {
      config,
      stripe: stripe as unknown as Pick<Stripe, "checkout" | "subscriptions">,
    });
    expect(mismatch).toMatchObject({ ok: false, code: "session_mode_mismatch", status: 400 });
    expect(stripe.checkout.sessions.retrieve).not.toHaveBeenCalled();
  });

  it("refuses sessions belonging to another user or customer with 403", async () => {
    const stripe = {
      checkout: {
        sessions: {
          retrieve: vi.fn().mockResolvedValue({
            id: SESSION_ID,
            livemode: false,
            mode: "subscription",
            customer: "cus_someoneelse001",
            client_reference_id: USER,
            metadata: { type: "data_api_subscription" },
            subscription: SUB_ID,
          }),
        },
      },
      subscriptions: { retrieve: vi.fn() },
    };
    const res = await syncDataApiCheckoutSession(USER, SESSION_ID, {
      config,
      stripe: stripe as unknown as Pick<Stripe, "checkout" | "subscriptions">,
    });
    expect(res).toMatchObject({ ok: false, code: "session_not_owned", status: 403 });
    expect(stripe.subscriptions.retrieve).not.toHaveBeenCalled();
  });

  it("syncs a caller-owned session immediately and queues the activated notice", async () => {
    const stripe = {
      checkout: {
        sessions: {
          retrieve: vi.fn().mockResolvedValue({
            id: SESSION_ID,
            livemode: false,
            mode: "subscription",
            customer: CUSTOMER,
            client_reference_id: USER,
            metadata: { type: "data_api_subscription" },
            subscription: SUB_ID,
          }),
        },
      },
      subscriptions: {
        retrieve: vi.fn().mockResolvedValue(stripeSub()),
      },
    };
    const res = await syncDataApiCheckoutSession(USER, SESSION_ID, {
      config,
      stripe: stripe as unknown as Pick<Stripe, "checkout" | "subscriptions">,
      now: () => NOW,
    });
    expect(res).toEqual({ ok: true, synced: true, planId: "pro", status: "active" });
    expect(mocks.recordEvent).toHaveBeenCalledTimes(1);
    expect(mocks.recordEvent.mock.calls[0]![0]).toMatchObject({
      eventId: expect.stringMatching(/^evt_rec[0-9a-f]{32}$/),
      eventType: "checkout.session.sync",
    });
    expect(mocks.queueNotice).toHaveBeenCalledWith(
      "checkout.session.completed",
      expect.objectContaining({ subscriptionId: SUB_ID, planId: "pro", status: "active" }),
      expect.any(Object),
    );
  });
});
