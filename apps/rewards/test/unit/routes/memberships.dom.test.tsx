// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MembershipsPageData } from "~/lib/vip-pass.server";
import { fieldsOf, letFetchersPost } from "../helpers/fetcher-posts";

vi.mock("~/db.server", () => ({ default: {}, databaseSchema: "rewards" }));
vi.mock("~/shopify.server", () => ({ authenticate: {}, unauthenticated: {} }));

const { default: Memberships } = await import("~/routes/app.memberships");

type LoaderData = MembershipsPageData & { titleMax: number };

const TIER_GOLD = "11111111-1111-4111-8111-111111111111";
const TIER_BASE = "22222222-2222-4222-8222-222222222222";
const PASS_ID = "33333333-3333-4333-8333-333333333333";

function pageData(o: Partial<LoaderData> = {}): LoaderData {
  return {
    plan: {
      planKey: "free",
      planName: "Free",
      status: "active",
      billingInterval: null,
      membershipFeeBps: 600,
      membershipFeePercentLabel: "6%",
      shopifySubscriptionId: "gid://shopify/AppSubscription/1",
      shopifyUsageLineItemId: "gid://shopify/AppSubscriptionLineItem/1",
      usageCappedAmount: "500.00",
      usageCurrency: "GBP",
      currentPeriodEndsAt: null,
      lastSyncedAt: "2026-12-10T00:00:00.000Z",
    },
    tiers: [
      { id: TIER_BASE, name: "Everyone", minSpend: "0", cashbackPercent: "5" },
      { id: TIER_GOLD, name: "Gold", minSpend: "500", cashbackPercent: "10" },
    ],
    products: [
      {
        id: PASS_ID,
        tierId: TIER_GOLD,
        tierName: "Gold",
        tierCashbackPercent: "10",
        externalProductId: "gid://shopify/Product/9001",
        externalVariantId: "gid://shopify/ProductVariant/9002",
        productHandle: "annual-gold-vip-pass",
        title: "Annual Gold VIP Pass",
        price: "49.00",
        currency: "GBP",
        durationDays: 365,
        active: true,
        activeHolders: 12,
      },
    ],
    summary: {
      activeHolders: 12,
      gross30d: "588.00",
      feeEstimate30d: "35.28",
      currency: "GBP",
    },
    upgradeSavings: null,
    titleMax: 80,
    ...o,
  };
}

async function renderMemberships(
  data: LoaderData = pageData(),
  o: { posted?: Array<Record<string, string>>; answer?: () => Promise<unknown> } = {},
) {
  const Stub = createRoutesStub([
    {
      id: "routes/app.memberships",
      path: "/app/memberships",
      Component: Memberships,
      loader: () => data,
      action: async ({ request }) => {
        o.posted?.push(await fieldsOf(request));
        return o.answer ? o.answer() : { ok: true };
      },
    },
  ]);
  render(<Stub initialEntries={["/app/memberships"]} hydrationData={{ loaderData: { "routes/app.memberships": data } }} />);
  await screen.findByText("Active pass holders");
}

const type = (field: Element, value: string) =>
  act(async () => {
    Object.defineProperty(field, "value", { value, configurable: true, writable: true });
    fireEvent.input(field);
  });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Paid VIP Passes page (/app/memberships)", () => {
  it("shows overview metrics, existing pass table with Shopify Admin link, and archives a pass", async () => {
    letFetchersPost();
    const posted: Array<Record<string, string>> = [];
    await renderMemberships(pageData(), { posted });

    expect(document.querySelector('s-link[slot="breadcrumb-actions"]')?.getAttribute("href")).toBe("/app/tiers");
    expect(document.body.textContent).toContain("£588.00");
    expect(document.body.textContent).toContain("£35.28");
    expect(document.body.textContent).toContain("Annual Gold VIP Pass");
    expect(document.body.textContent).toContain("365 days");
    expect(document.body.textContent).toContain("12 holders");
    expect(document.querySelector('s-link[href="shopify://admin/products/9001"]')?.getAttribute("target")).toBe("_top");

    await act(async () => {
      fireEvent.click(screen.getByText("Archive"));
    });
    expect(posted).toEqual([{ intent: "toggle", productId: PASS_ID, active: "off" }]);
  });

  it("creates a fixed-length VIP Pass product and clears the form on success", async () => {
    letFetchersPost();
    const posted: Array<Record<string, string>> = [];
    await renderMemberships(pageData({ products: [] }), { posted });

    await type(document.querySelector('s-text-field[name="title"]')!, "VIP Gold Pass");
    await type(document.querySelector('s-money-field[name="price"]')!, "49.00");
    await act(async () => {
      fireEvent.click(screen.getByText("Create VIP Pass"));
    });

    expect(posted).toEqual([
      {
        intent: "create",
        title: "VIP Gold Pass",
        tierId: TIER_GOLD,
        price: "49.00",
        durationMode: "days",
        durationDays: "365",
      },
    ]);
    await waitFor(() => expect(document.querySelector('s-text-field[name="title"]')?.getAttribute("value")).toBe(""));
  });

  it("supports lifetime VIP Pass creation without durationDays", async () => {
    letFetchersPost();
    const posted: Array<Record<string, string>> = [];
    await renderMemberships(pageData({ products: [] }), { posted });

    const modeList = document.querySelector('s-choice-list[name="durationMode"]')!;
    await act(async () => {
      Object.defineProperty(modeList, "values", { value: ["lifetime"], configurable: true });
      fireEvent.change(modeList);
    });
    expect(document.querySelector('s-number-field[name="durationDays"]')).toBeNull();

    await type(document.querySelector('s-text-field[name="title"]')!, "Founders Lifetime VIP");
    await type(document.querySelector('s-money-field[name="price"]')!, "199.00");
    await act(async () => {
      fireEvent.click(screen.getByText("Create VIP Pass"));
    });

    expect(posted).toEqual([
      {
        intent: "create",
        title: "Founders Lifetime VIP",
        tierId: TIER_GOLD,
        price: "199.00",
        durationMode: "lifetime",
      },
    ]);
  });

  it("warns when pass products exist without approved usage billing", async () => {
    await renderMemberships(
      pageData({
        plan: {
          ...pageData().plan,
          shopifySubscriptionId: null,
          shopifyUsageLineItemId: null,
          usageCappedAmount: null,
        },
      }),
    );

    expect(document.querySelector('s-banner[tone="warning"]')?.getAttribute("heading")).toBe("Approve Paid VIP Pass usage billing");
  });
});
