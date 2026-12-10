import { afterEach, describe, expect, it, vi } from "vitest";
import { authenticatedWebhook, webhookFailed } from "~/lib/webhook-helpers.server";
import { monitoring } from "~/lib/telemetry.server";
import * as waitUntilMod from "~/lib/wait-until.server";

afterEach(() => {
  vi.restoreAllMocks();
});

// OPERATIONS-8: a webhook's failure reaches Sentry with the store it was for
describe("authenticatedWebhook", () => {
  it("tags monitoring with the delivery's store once Shopify's signature is checked", async () => {
    const tagShop = vi.spyOn(monitoring, "tagShop");
    const delivery = { topic: "ORDERS_PAID", shop: "hooks.myshopify.com", payload: {} };

    await expect(authenticatedWebhook("orders/paid", async () => delivery)).resolves.toBe(delivery);

    expect(tagShop).toHaveBeenCalledWith("hooks.myshopify.com");
  });

  // Ruling 85: another renewal of the store's token is running, so Shopify delivers it again later
  it("answers a try-later 503 on, without reporting it as a failure", async () => {
    const captured = vi.spyOn(monitoring, "captureException");
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const later = new Response(null, { status: 503 });

    await expect(authenticatedWebhook("orders/paid", async () => Promise.reject(later))).rejects.toBe(later);

    expect(captured).not.toHaveBeenCalled();
    expect(errors).not.toHaveBeenCalled();
  });

  it("tags nothing for a delivery Shopify didn't sign", async () => {
    const tagShop = vi.spyOn(monitoring, "tagShop");
    const refused = new Response(null, { status: 401 });

    await expect(authenticatedWebhook("orders/paid", async () => Promise.reject(refused))).rejects.toBe(refused);

    expect(tagShop).not.toHaveBeenCalled();
  });

  it("captures and flushes Sentry via waitUntil when authentication throws a 500 Response", async () => {
    const captured = vi.spyOn(monitoring, "captureException");
    const flushed = vi.spyOn(monitoring, "flush").mockResolvedValue(undefined);
    const waited = vi.spyOn(waitUntilMod, "waitUntil");
    vi.spyOn(console, "error").mockImplementation(() => {});
    const serverError = new Response(null, { status: 500 });

    await expect(authenticatedWebhook("orders/paid", async () => Promise.reject(serverError))).rejects.toBe(serverError);

    expect(captured).toHaveBeenCalledTimes(1);
    expect(flushed).toHaveBeenCalledTimes(1);
    expect(waited).toHaveBeenCalledTimes(1);
  });
});

describe("webhookFailed", () => {
  it("captures the exception, flushes monitoring through waitUntil, and answers 500", () => {
    const captured = vi.spyOn(monitoring, "captureException");
    const flushed = vi.spyOn(monitoring, "flush").mockResolvedValue(undefined);
    const waited = vi.spyOn(waitUntilMod, "waitUntil");
    vi.spyOn(console, "error").mockImplementation(() => {});
    const boom = new Error("db timeout");

    const response = webhookFailed("orders/paid", "failed order #1001", boom);

    expect(response.status).toBe(500);
    expect(captured).toHaveBeenCalledWith(boom, { tags: { "webhook.topic": "orders/paid" } });
    expect(flushed).toHaveBeenCalledTimes(1);
    expect(waited).toHaveBeenCalledTimes(1);
  });
});
