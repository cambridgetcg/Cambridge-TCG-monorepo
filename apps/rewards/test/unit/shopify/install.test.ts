import type { AdminApiContext, Session } from "@shopify/shopify-app-react-router/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const { ensureMerchantMock, startImportMock, syncWidgetConfigMock } = vi.hoisted(() => ({
  ensureMerchantMock: vi.fn(),
  startImportMock: vi.fn(),
  syncWidgetConfigMock: vi.fn(),
}));

vi.mock("~/lib/merchant.server", () => ({ ensureMerchant: ensureMerchantMock }));
vi.mock("~/shopify/bulk-import.server", () => ({ startImport: startImportMock }));
vi.mock("~/shopify/widget-config.server", () => ({ syncWidgetConfig: syncWidgetConfigMock }));

import { isAuthRedirectResponse, onAppOpened } from "~/shopify/install.server";

describe("isAuthRedirectResponse", () => {
  it("identifies auth redirects and 401/403 responses while excluding transient 5xx and 429", () => {
    expect(isAuthRedirectResponse(new Response(null, { status: 302, headers: { Location: "/auth" } }))).toBe(true);
    expect(isAuthRedirectResponse(new Response(null, { status: 401 }))).toBe(true);
    expect(isAuthRedirectResponse(new Response(null, { status: 403 }))).toBe(true);
    expect(isAuthRedirectResponse(new Response(null, { status: 200, headers: { "X-Shopify-API-Request-Failure-Reauthorize": "1" } }))).toBe(true);

    expect(isAuthRedirectResponse(new Response(null, { status: 429 }))).toBe(false);
    expect(isAuthRedirectResponse(new Response(null, { status: 500 }))).toBe(false);
    expect(isAuthRedirectResponse(new Response(null, { status: 502 }))).toBe(false);
    expect(isAuthRedirectResponse(new Response(null, { status: 503 }))).toBe(false);
  });
});

describe("onAppOpened startPastOrders resilience", () => {
  const admin = {
    graphql: vi.fn(async () => ({
      json: async () => ({
        data: { shop: { name: "Test Shop", currencyCode: "GBP", ianaTimezone: "Europe/London" } },
      }),
    })),
  } as unknown as AdminApiContext;
  const session = { shop: "open-test.myshopify.com" } as Session;

  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it("logs and swallows a transient 502 or 429 Response from startImport so app open still succeeds", async () => {
    ensureMerchantMock.mockResolvedValue({
      merchantId: "m-1",
      connectionId: "c-1",
      importState: "not_started",
      installedAt: new Date("2026-12-09T00:00:00Z"),
    });
    syncWidgetConfigMock.mockResolvedValue(undefined);
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});

    for (const status of [502, 429]) {
      startImportMock.mockRejectedValueOnce(new Response(null, { status }));
      await expect(onAppOpened({ session, admin })).resolves.toBeUndefined();
      expect(errors).toHaveBeenCalledWith(expect.stringContaining("open-test.myshopify.com"), `HTTP ${status}`);
    }
  });

  it("still rethrows a 401 or 302 auth redirect Response from startImport", async () => {
    ensureMerchantMock.mockResolvedValue({
      merchantId: "m-1",
      connectionId: "c-1",
      importState: "not_started",
      installedAt: new Date("2026-12-09T00:00:00Z"),
    });
    const redirect = new Response(null, { status: 302, headers: { Location: "/auth/login" } });
    startImportMock.mockRejectedValueOnce(redirect);

    await expect(onAppOpened({ session, admin })).rejects.toBe(redirect);
  });
});
