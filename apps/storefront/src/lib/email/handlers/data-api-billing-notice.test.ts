import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  sendEmail: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ query: mocks.query }));
vi.mock("../send", () => ({ sendEmail: mocks.sendEmail }));

import type { QueueRow } from "../queue";
import { ENTITLING_SUBSCRIPTION } from "@/lib/data-api/entitlements";
import { handleDataApiBillingNotice } from "./data-api-billing-notice";

function queueRow(kind: string, subscriptionId = "sub_mail000001"): QueueRow {
  return {
    id: "q-1",
    user_id: "user-1",
    event: "data_api_billing_notice",
    data: { kind, subscriptionId, environment: "live" },
    scheduled_for: new Date("2026-12-11T04:00:00Z"),
    attempts: 0,
    max_attempts: 3,
    idempotency_key: `data_api_billing:${kind}:${subscriptionId}:2027-01-11`,
  } as unknown as QueueRow;
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.sendEmail.mockResolvedValue({ ok: true, messageId: "msg-123" });
});

describe("handleDataApiBillingNotice", () => {
  it("sends an activation email with exact plan limits and omits marketing unsubscribe", async () => {
    mocks.query.mockResolvedValueOnce({
      rows: [{
        plan_id: "pro",
        status: "active",
        cancel_at_period_end: false,
        current_period_end: "2027-01-11T00:00:00.000Z",
        environment: "live",
        email: "trader@example.test",
        name: "Alex",
      }],
    });
    const result = await handleDataApiBillingNotice(queueRow("activated"));
    expect(result).toEqual({ kind: "sent", messageId: "msg-123" });
    const call = mocks.sendEmail.mock.calls[0]![0];
    expect(call.to).toBe("trader@example.test");
    expect(call.subject).toContain("Cambridge TCG Pro plan is active");
    expect(call.html).toContain("1,000,000 requests / month");
    expect(call.html).toContain("120 requests / min");
    expect(call.html).toContain("Full derived market history</li>");
    // docs/decisions/2026-12-27-plans-and-held-cardrush-prices.md: what a new member is not promised.
    expect(call.html).not.toMatch(/alert|spread|radar/i);
    expect(call.unsubscribe).toBeUndefined();
  });

  it("sends a payment_failed notice naming the 3-day grace window and cancels if already recovered", async () => {
    mocks.query.mockResolvedValueOnce({
      rows: [{
        plan_id: "collector",
        status: "past_due",
        cancel_at_period_end: false,
        current_period_end: "2026-12-10T00:00:00.000Z",
        entitling: true,
        environment: "live",
        email: "collector@example.test",
        name: null,
      }],
    });
    const sent = await handleDataApiBillingNotice(queueRow("payment_failed"));
    expect(sent).toEqual({ kind: "sent", messageId: "msg-123" });
    const { html } = mocks.sendEmail.mock.calls[0]![0];
    expect(html).toContain("3-day grace period");
    // The moment the limits stop, not "within 3 days": this can be sent on the second or third day.
    expect(html.match(/until 2026-12-13 00:00 UTC/g)).toHaveLength(2);
    expect(html).not.toMatch(/within 3 days|after 3 days/i);
    expect(html).toContain("Stripe may still try your card after that");

    // Re-fetch at send time: if Stripe retry succeeded, cancel without sending.
    mocks.query.mockResolvedValueOnce({
      rows: [{
        plan_id: "collector",
        status: "active",
        cancel_at_period_end: false,
        current_period_end: "2027-01-10T00:00:00.000Z",
        environment: "live",
        email: "collector@example.test",
        name: null,
      }],
    });
    const recovered = await handleDataApiBillingNotice(queueRow("payment_failed"));
    expect(recovered).toEqual({ kind: "cancelled", reason: "subscription recovered (active)" });
    expect(mocks.sendEmail).toHaveBeenCalledTimes(1);
  });

  it("does not promise a grace period that has already ended", async () => {
    mocks.query.mockResolvedValueOnce({
      rows: [{ plan_id: "collector", status: "past_due", cancel_at_period_end: false, current_period_end: "2026-11-10T00:00:00.000Z",
        entitling: false, environment: "live", email: "collector@example.test", name: null }],
    });
    expect(await handleDataApiBillingNotice(queueRow("payment_failed"))).toEqual({ kind: "sent", messageId: "msg-123" });
    const { html } = mocks.sendEmail.mock.calls[0]![0];
    expect(html).toContain("Your Collector limits are off until the payment goes through");
    expect(html).toContain("Stripe may still try your card for the full price");
    expect(html).not.toMatch(/grace|stays on|within 3 days/i);
    expect(mocks.query.mock.calls[0]![0]).toContain(`${ENTITLING_SUBSCRIPTION} AS entitling`);
  });

  it("sends cancel_scheduled with the minute the plan ends and cancels if user resumed", async () => {
    mocks.query.mockResolvedValueOnce({
      rows: [{
        plan_id: "business",
        status: "active",
        cancel_at_period_end: true,
        current_period_end: "2027-01-15T00:00:00.000Z",
        environment: "live",
        email: "shop@example.test",
        name: "Shop",
      }],
    });
    const sent = await handleDataApiBillingNotice(queueRow("cancel_scheduled"));
    expect(sent).toEqual({ kind: "sent", messageId: "msg-123" });
    const { html } = mocks.sendEmail.mock.calls[0]![0];
    expect(html).toContain("<strong>2027-01-15 00:00 UTC</strong>");
    expect(html).toContain("stays active until 2027-01-15 00:00 UTC");
    // Stripe still collects a plan switch made earlier in the period.
    expect(html).not.toContain("will not be billed again");
    expect(html).toContain("If you switched plan during this one, Stripe still settles the difference when it ends");

    mocks.query.mockResolvedValueOnce({
      rows: [{
        plan_id: "business",
        status: "active",
        cancel_at_period_end: false,
        current_period_end: "2027-01-15T00:00:00.000Z",
        environment: "live",
        email: "shop@example.test",
        name: "Shop",
      }],
    });
    const resumed = await handleDataApiBillingNotice(queueRow("cancel_scheduled"));
    expect(resumed).toEqual({ kind: "cancelled", reason: "cancellation no longer pending" });
  });

  it("cancels when subscription is missing or suppressed by memorial", async () => {
    mocks.query.mockResolvedValueOnce({ rows: [] });
    expect(await handleDataApiBillingNotice(queueRow("activated"))).toEqual({
      kind: "cancelled",
      reason: "subscription not found",
    });

    mocks.query.mockResolvedValueOnce({
      rows: [{
        plan_id: "pro",
        status: "active",
        cancel_at_period_end: false,
        current_period_end: "2027-01-11T00:00:00.000Z",
        environment: "live",
        email: "memorial@example.test",
        name: "Guest",
      }],
    });
    mocks.sendEmail.mockResolvedValueOnce({ ok: false, error: "suppressed_by_memorial" });
    expect(await handleDataApiBillingNotice(queueRow("activated"))).toEqual({
      kind: "cancelled",
      reason: "suppressed_by_memorial",
    });
  });
});
