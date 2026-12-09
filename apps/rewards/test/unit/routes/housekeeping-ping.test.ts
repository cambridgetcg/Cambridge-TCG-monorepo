import { afterEach, describe, expect, it, vi } from "vitest";
import { ShopifyTimeoutError, TOKEN_PING_TIMEOUT_MS, pingAdmin } from "~/shopify/ask.server";
import { RewardsTokenPing, type GraphqlClient } from "~/shopify/graphql";

describe("housekeeping pingAdmin", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("resolves when RewardsTokenPing answers with a shop id and passes an AbortSignal", async () => {
    const graphql = vi.fn(async (query: string, options?: { variables?: Record<string, unknown>; signal?: AbortSignal }) => {
      expect(query).toBe(RewardsTokenPing);
      expect(options?.signal).toBeInstanceOf(AbortSignal);
      return { json: async () => ({ data: { shop: { id: "gid://shopify/Shop/1" } } }) };
    });
    const admin = { graphql } satisfies GraphqlClient;

    await expect(pingAdmin(admin)).resolves.toBeUndefined();
    expect(graphql).toHaveBeenCalledTimes(1);
  });

  it("throws when RewardsTokenPing answers without a shop id", async () => {
    const admin = {
      graphql: vi.fn(async () => ({ json: async () => ({ data: { shop: null } }) })),
    } satisfies GraphqlClient;

    await expect(pingAdmin(admin)).rejects.toThrow("RewardsTokenPing answered without the shop's id");
  });

  it("times out and aborts the signal if Shopify hangs", async () => {
    vi.useFakeTimers();
    let aborted = false;
    const admin = {
      graphql: vi.fn(
        async (_query: string, options?: { signal?: AbortSignal }) =>
          new Promise<never>(() => {
            options?.signal?.addEventListener("abort", () => {
              aborted = true;
            });
          }),
      ),
    } satisfies GraphqlClient;

    const pending = pingAdmin(admin, TOKEN_PING_TIMEOUT_MS);
    const expectation = expect(pending).rejects.toThrow(ShopifyTimeoutError);
    await vi.advanceTimersByTimeAsync(TOKEN_PING_TIMEOUT_MS);
    await expectation;
    expect(aborted).toBe(true);
  });
});
