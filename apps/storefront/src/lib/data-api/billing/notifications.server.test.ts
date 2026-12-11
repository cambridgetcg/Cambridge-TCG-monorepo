import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/email/queue", () => ({ scheduleEmail: vi.fn() }));

import type { DataApiSubscriptionSnapshot } from "./events";
import { billingNoticeKindForEvent, queueDataApiBillingNotice } from "./notifications.server";

function snap(overrides: Partial<DataApiSubscriptionSnapshot> = {}): DataApiSubscriptionSnapshot {
  return {
    subscriptionId: "sub_notice000001",
    customerId: "cus_notice000001",
    environment: "live",
    userId: "8b7f0d2e-3c1a-4f5e-9a6b-1c2d3e4f5a6b",
    planId: "pro",
    planUnresolved: null,
    status: "active",
    currentPeriodEnd: "2027-01-11T00:00:00.000Z",
    cancelAtPeriodEnd: false,
    ...overrides,
  };
}

describe("billingNoticeKindForEvent", () => {
  it("classifies activated, payment_failed, and cancel_scheduled transitions accurately", () => {
    expect(billingNoticeKindForEvent("checkout.session.completed", snap({ status: "active" }))).toBe("activated");
    expect(billingNoticeKindForEvent("checkout.session.completed", snap({ status: "trialing" }))).toBe("activated");
    expect(billingNoticeKindForEvent("checkout.session.completed", snap({ status: "incomplete" }))).toBeNull();
    expect(billingNoticeKindForEvent("checkout.session.completed", snap({ planId: null }))).toBeNull();

    expect(billingNoticeKindForEvent("invoice.payment_failed", snap({ status: "past_due" }))).toBe("payment_failed");
    expect(billingNoticeKindForEvent("invoice.payment_failed", snap({ status: "active" }))).toBeNull();

    expect(
      billingNoticeKindForEvent("customer.subscription.updated", snap({ cancelAtPeriodEnd: true, status: "active" })),
    ).toBe("cancel_scheduled");
    expect(
      billingNoticeKindForEvent("customer.subscription.updated", snap({ cancelAtPeriodEnd: false, status: "active" })),
    ).toBeNull();
    expect(billingNoticeKindForEvent("invoice.paid", snap())).toBeNull();
  });
});

describe("queueDataApiBillingNotice", () => {
  it("enqueues an idempotent billing notice with subscription & period bucket key", async () => {
    const enqueue = vi.fn().mockResolvedValue(undefined);
    const now = new Date("2026-12-11T04:00:00.000Z");
    const res = await queueDataApiBillingNotice("invoice.payment_failed", snap({ status: "past_due" }), {
      scheduleEmailFn: enqueue,
      now: () => now,
    });
    expect(res).toEqual({ queued: true, kind: "payment_failed" });
    expect(enqueue).toHaveBeenCalledWith({
      userId: "8b7f0d2e-3c1a-4f5e-9a6b-1c2d3e4f5a6b",
      event: "data_api_billing_notice",
      data: {
        kind: "payment_failed",
        subscriptionId: "sub_notice000001",
        environment: "live",
      },
      scheduledFor: now,
      idempotencyKey: "data_api_billing:payment_failed:sub_notice000001:2027-01-11",
    });
  });

  it("never throws when email_queue enqueue fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const enqueue = vi.fn().mockRejectedValue(new Error("queue down"));
    const res = await queueDataApiBillingNotice("checkout.session.completed", snap(), {
      scheduleEmailFn: enqueue,
    });
    expect(res).toEqual({ queued: false, kind: "activated" });
  });
});
