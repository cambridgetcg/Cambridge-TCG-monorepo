import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DATA_API_PLANS, DATA_API_PLAN_IDS, entitlementFor } from "@/lib/data-api/plans";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  entitlement: vi.fn(),
  findCustomer: vi.fn(),
  listOpenSubs: vi.fn(),
  inspectConfig: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/data-api/entitlements", () => ({
  DATA_API_PAST_DUE_GRACE_DAYS: 3,
  readAccountEntitlement: mocks.entitlement,
}));
vi.mock("@/lib/data-api/billing", () => ({
  findDataApiCustomer: mocks.findCustomer,
  listOpenDataApiSubscriptions: mocks.listOpenSubs,
  inspectDataApiBillingConfig: mocks.inspectConfig,
}));

import MembershipPage from "./page";
import { MembershipPlansClient } from "./_client";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue(null);
  mocks.entitlement.mockResolvedValue({
    status: "ok",
    entitlement: entitlementFor("free"),
    entitlingSubscriptions: 0,
  });
  mocks.findCustomer.mockResolvedValue(null);
  mocks.listOpenSubs.mockResolvedValue([]);
  mocks.inspectConfig.mockReturnValue({
    ok: true,
    config: {
      annualPrices: { collector: "price_yr1", pro: "price_yr2", business: "price_yr3" },
    },
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("/membership page", () => {
  it("renders updated 4-tier limits, monthly & annual 2-months-free pricing, UK VAT wording, and honest live coverage", async () => {
    vi.stubEnv("DATA_API_CHECKOUT_INTAKE", "live");
    const html = renderToStaticMarkup(await MembershipPage({ searchParams: Promise.resolve({}) }));

    // Billing toggle & UK VAT / Stripe Tax wording
    expect(html).toContain("Monthly");
    expect(html).toContain("Annual");
    expect(html).toContain("Save 2 months");
    expect(html).toContain("ex VAT; UK VAT calculated at Stripe Checkout");

    // Updated prices (monthly + annual subline)
    expect(html).toContain("£0");
    expect(html).toContain("£7");
    expect(html).toContain("£19");
    expect(html).toContain("£79");
    expect(html).toContain("£70 / yr");
    expect(html).toContain("£190 / yr");
    expect(html).toContain("£790 / yr");

    // Updated limits & differentiators
    expect(html).toContain("25,000");
    expect(html).toContain("30 days");
    expect(html).toContain("150,000");
    expect(html).toContain("1,000,000");
    expect(html).toContain("10,000,000");
    expect(html).toContain("Weekly portfolio mover &amp; risk digest");
    expect(html).toContain("JP / US / EU Cross-Market Spread Radar");
    expect(html).toContain("Commercial redisplay rights");

    // Honest live coverage callout
    expect(html).toContain("Honest live coverage today");
    expect(html).toContain("One Piece TCG (live today):");
    expect(html).toContain("Pokémon TCG (expanding):");
    // docs/decisions/2026-12-17-cardrush-collection-removed.md
    expect(html).toContain("We stopped collecting Japanese (CardRush) prices on 27 December 2026.");
  });

  it("shows a prominent past_due grace notice and Billing Portal CTA for delinquent subscribers", async () => {
    vi.stubEnv("DATA_API_CHECKOUT_INTAKE", "live");
    mocks.auth.mockResolvedValue({ user: { id: "u-1", role: "user" } });
    mocks.entitlement.mockResolvedValue({
      status: "ok",
      entitlement: entitlementFor("pro"),
      entitlingSubscriptions: 1,
    });
    mocks.findCustomer.mockResolvedValue("cus_12345678");
    mocks.listOpenSubs.mockResolvedValue([
      {
        planId: "pro",
        status: "past_due",
        cancelAtPeriodEnd: false,
        currentPeriodEnd: "2026-12-10T00:00:00.000Z",
      },
    ]);

    const html = renderToStaticMarkup(await MembershipPage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("3-day grace period");
    expect(html).toContain("Update payment in Billing Portal");
  });

  it("renders signed-in checkout buttons directly on MembershipPlansClient", () => {
    const plans = DATA_API_PLAN_IDS.map((id) => DATA_API_PLANS[id]);
    const html = renderToStaticMarkup(
      <MembershipPlansClient
        plans={plans}
        currentPlanId="free"
        hasOpenSubscription={false}
        hasBillingCustomer={false}
        signedIn={true}
        canCheckout={true}
        annualCheckoutAvailable={true}
        saleStatus="live"
        subscriptionNotice={null}
      />,
    );
    expect(html).toContain("Subscribe to Collector (monthly)");
    expect(html).toContain("Subscribe to Pro (monthly)");
    expect(html).toContain("Subscribe to Business (monthly)");
  });
});
