// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PLAN_CATALOG, type BillingPageData } from "~/lib/billing";
import { fieldsOf, letFetchersPost } from "../helpers/fetcher-posts";

vi.mock("~/db.server", () => ({ default: {}, databaseSchema: "rewards" }));
vi.mock("~/shopify.server", () => ({ authenticate: {}, unauthenticated: {} }));

const { billingReturnUrl, default: Billing } = await import("~/routes/app.billing");

type BillingLoaderData = BillingPageData & {
  timezone: string;
  synced: boolean;
  syncWarning: string | null;
};

function billingData(o: Partial<BillingLoaderData> = {}): BillingLoaderData {
  return {
    plan: {
      planKey: "free",
      planName: "Free",
      status: "active",
      billingInterval: null,
      membershipFeeBps: 600,
      membershipFeePercentLabel: "6%",
      shopifySubscriptionId: null,
      shopifyUsageLineItemId: null,
      usageCappedAmount: null,
      usageCurrency: "USD",
      currentPeriodEndsAt: null,
      lastSyncedAt: "2026-12-10T00:00:00.000Z",
    },
    catalog: PLAN_CATALOG,
    usageThisCycle: {
      passSalesCount: 4,
      grossAmount: "196.00",
      feeAmount: "11.76",
      cappedAmount: null,
      currency: "USD",
    },
    upgradeSavings: null,
    timezone: "Europe/London",
    synced: false,
    syncWarning: null,
    ...o,
  };
}

async function renderBilling(
  data: BillingLoaderData = billingData(),
  o: { posted?: Array<Record<string, string>>; answer?: () => Promise<unknown> } = {},
) {
  const Stub = createRoutesStub([
    {
      id: "routes/app.billing",
      path: "/app/billing",
      Component: Billing,
      loader: () => data,
      action: async ({ request }) => {
        o.posted?.push(await fieldsOf(request));
        return o.answer ? o.answer() : { ok: true };
      },
    },
  ]);
  render(<Stub initialEntries={["/app/billing"]} hydrationData={{ loaderData: { "routes/app.billing": data } }} />);
  await screen.findByText("Manage Paid VIP Passes");
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Billing page (/app/billing)", () => {
  it("shows current Free plan, 30-day VIP Pass usage, and switches plan prices between monthly and annual", async () => {
    await renderBilling();
    expect(document.querySelector('s-link[slot="breadcrumb-actions"]')?.getAttribute("href")).toBe("/app/settings");
    expect(document.body.textContent).toContain("Paid VIP Pass fee: 6% of net pass sales ($0 upfront).");
    expect(document.body.textContent).toContain("$29 / month");
    expect(document.body.textContent).toContain("$79 / month");
    expect(document.body.textContent).toContain("$196.00");
    expect(document.body.textContent).toContain("$11.76");
    // No usage cap editor until a usage billing line item is approved
    expect(document.querySelector('s-section[heading="Monthly VIP Pass fee cap"]')).toBeNull();

    const list = document.querySelector('s-choice-list[name="billingInterval"]')!;
    await act(async () => {
      Object.defineProperty(list, "values", { value: ["annual"], configurable: true });
      fireEvent.change(list);
    });
    expect(document.body.textContent).toContain("$290 / year");
    expect(document.body.textContent).toContain("$790 / year");
  });

  it("posts select_plan and redirects top-level to Shopify confirmationUrl", async () => {
    letFetchersPost();
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    const posted: Array<Record<string, string>> = [];
    await renderBilling(billingData(), {
      posted,
      answer: async () => ({ ok: true, confirmationUrl: "https://shop.myshopify.com/admin/charges/confirm/123" }),
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Choose Growth"));
    });

    expect(posted).toEqual([{ intent: "select_plan", planKey: "growth", interval: "monthly" }]);
    await waitFor(() => expect(openSpy).toHaveBeenCalledWith("https://shop.myshopify.com/admin/charges/confirm/123", "_top"));
  });

  it("never redirects to a non-https confirmationUrl", async () => {
    letFetchersPost();
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    await renderBilling(billingData(), {
      answer: async () => ({ ok: true, confirmationUrl: "javascript:alert(1)" }),
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Choose Pro"));
    });
    await act(async () => {});
    expect(openSpy).not.toHaveBeenCalled();
  });

  it("shows upgrade savings banner and updates usage cap when usage line item is active", async () => {
    letFetchersPost();
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    const posted: Array<Record<string, string>> = [];
    await renderBilling(
      billingData({
        plan: {
          ...billingData().plan,
          shopifySubscriptionId: "gid://shopify/AppSubscription/1",
          shopifyUsageLineItemId: "gid://shopify/AppSubscriptionLineItem/2",
          usageCappedAmount: "500.00",
        },
        usageThisCycle: {
          passSalesCount: 30,
          grossAmount: "1500.00",
          feeAmount: "90.00",
          cappedAmount: "500.00",
          currency: "USD",
        },
        upgradeSavings: {
          recommendedPlan: "growth",
          recommendedPlanName: "Growth",
          monthlyPlanPriceUsd: 29,
          currentFeeBps: 600,
          recommendedFeeBps: 300,
          estimatedMonthlyFeeSavings: "45.00",
          estimatedNetMonthlySavings: "16.00",
          breakEvenMonthlySalesUsd: 967,
        },
      }),
      {
        posted,
        answer: async () => ({ ok: true, confirmationUrl: "https://shop.myshopify.com/admin/charges/cap/456" }),
      },
    );

    expect(document.querySelector('s-banner[tone="info"]')?.getAttribute("heading")).toBe("Save with Growth");
    expect(document.body.textContent).toContain("$16.00/mo net");

    const capField = document.querySelector('s-money-field[name="cappedAmountUsd"]')!;
    await act(async () => {
      Object.defineProperty(capField, "value", { value: "1000", configurable: true, writable: true });
      fireEvent.input(capField);
    });
    await act(async () => {
      fireEvent.click(screen.getByText("Update cap in Shopify"));
    });

    expect(posted).toEqual([{ intent: "update_usage_cap", cappedAmountUsd: "1000" }]);
    await waitFor(() => expect(openSpy).toHaveBeenCalledWith("https://shop.myshopify.com/admin/charges/cap/456", "_top"));
  });

  it("shows a critical banner when a billing action fails", async () => {
    letFetchersPost();
    await renderBilling(billingData(), {
      answer: async () => ({ ok: false, error: "Shopify couldn't start this plan change. Try again." }),
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Choose Growth"));
    });

    expect(await screen.findByText("Shopify couldn't start this plan change. Try again.")).toBeTruthy();
  });

  it("advertises only shipped Sprint 1 capabilities on purchasable plan cards (Req 1.1.4)", async () => {
    await renderBilling();
    const text = document.body.textContent ?? "";
    expect(text).toContain("3% Paid VIP Pass fee");
    expect(text).toContain("1.5% Paid VIP Pass fee");
    expect(text).not.toMatch(/Weekly Missions|Prize Draws|White-label/i);
  });

  it("formats monthly usage cap in plan.usageCurrency (USD) even on GBP stores", async () => {
    await renderBilling(
      billingData({
        plan: {
          ...billingData().plan,
          shopifyUsageLineItemId: "gid://shopify/AppSubscriptionLineItem/2",
          usageCappedAmount: "500.00",
          usageCurrency: "USD",
        },
        usageThisCycle: {
          passSalesCount: 2,
          grossAmount: "100.00",
          feeAmount: "6.00",
          cappedAmount: "500.00",
          currency: "GBP",
        },
      }),
    );
    const text = document.body.textContent ?? "";
    expect(text).toContain("£100.00");
    expect(text).toContain("$500.00");
    expect(text).not.toContain("£500.00");
  });

  it("builds Shopify Admin embedded returnUrl when SHOPIFY_API_KEY is configured", () => {
    const prevKey = process.env.SHOPIFY_API_KEY;
    const prevUrl = process.env.SHOPIFY_APP_URL;
    try {
      process.env.SHOPIFY_API_KEY = "client-key-123";
      process.env.SHOPIFY_APP_URL = "https://rewardspro-production.vercel.app";
      const req = new Request("https://rewardspro-production.vercel.app/app/billing");
      expect(billingReturnUrl("cambridge-tcg.myshopify.com", req)).toBe(
        "https://admin.shopify.com/store/cambridge-tcg/apps/client-key-123/app/billing?sync=1",
      );

      delete process.env.SHOPIFY_API_KEY;
      expect(billingReturnUrl("cambridge-tcg.myshopify.com", req)).toBe(
        "https://rewardspro-production.vercel.app/app/billing?sync=1&shop=cambridge-tcg.myshopify.com",
      );
    } finally {
      if (prevKey === undefined) delete process.env.SHOPIFY_API_KEY;
      else process.env.SHOPIFY_API_KEY = prevKey;
      if (prevUrl === undefined) delete process.env.SHOPIFY_APP_URL;
      else process.env.SHOPIFY_APP_URL = prevUrl;
    }
  });
});
