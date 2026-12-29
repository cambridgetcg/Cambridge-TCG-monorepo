import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BUSINESS_USE_STATEMENT } from "@/lib/data-api/business-use";
import { DATA_API_PLANS, DATA_API_PLAN_IDS, entitlementFor } from "@/lib/data-api/plans";
import type { UiLang } from "@/lib/lang-mode";
import { NEW_ACCOUNTS_CLOSED } from "@/lib/release/production-gates";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  entitlement: vi.fn(),
  findCustomer: vi.fn(),
  listOpenSubs: vi.fn(),
  inspectConfig: vi.fn(),
  uiLang: "en" as UiLang,
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/lang-mode-server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/lang-mode-server")>()),
  getUiLang: async () => mocks.uiLang,
}));
vi.mock("@/lib/data-api/entitlements", () => ({
  DATA_API_PAST_DUE_GRACE_DAYS: 3,
  readAccountEntitlement: mocks.entitlement,
}));
vi.mock("@/lib/data-api/billing", () => ({
  findDataApiCustomer: mocks.findCustomer,
  listOpenDataApiSubscriptions: mocks.listOpenSubs,
  inspectDataApiBillingConfig: mocks.inspectConfig,
}));

import MembershipPage, { generateMetadata } from "./page";
import { MembershipPlansClient } from "./_client";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.uiLang = "en";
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
    expect(html).toContain("Weekly portfolio risk digest");
    expect(html).toContain("Commercial redisplay rights");

    // Honest live coverage callout
    expect(html).toContain("Honest live coverage today");
    expect(html).toContain("One Piece TCG (live today):");
    expect(html).toContain("US (TCGplayer) and EU (Cardmarket) derived set &amp; game indices are live on");
    expect(html).toContain("Pokémon TCG (expanding):");
    // docs/decisions/2026-12-17-cardrush-collection-removed.md
    expect(html).toContain("We stopped collecting Japanese (CardRush) prices on 27 December 2026.");
  });

  // docs/decisions/2026-12-27-plans-and-held-cardrush-prices.md
  it.each<[UiLang, string]>([
    ["en", "Weekly portfolio risk digest"],
    ["ja", "週次ポートフォリオリスク要約"],
    ["zh-Hant", "每週收藏風險摘要"],
    ["zh-Hans", "每周收藏风险简报"],
    ["es", "Resumen semanal de riesgo del portafolio"],
  ])("offers no radar, price alerts or card movers in %s", async (lang, digest) => {
    mocks.uiLang = lang;
    const html = renderToStaticMarkup(await MembershipPage({ searchParams: Promise.resolve({}) }));
    const { description } = await generateMetadata();
    expect(html).toContain(digest);
    expect(`${description} ${html}`).not.toMatch(/radar|レーダー|雷[達达]|alerts|alertas|通知|提醒|movers?\b|変動|[異异][動动]/i);
  });

  it.each<UiLang>(["en", "ja", "zh-Hant", "zh-Hans", "es"])("offers no yearly billing in %s while its prices are not set up", async (lang) => {
    vi.stubEnv("DATA_API_CHECKOUT_INTAKE", "live");
    mocks.uiLang = lang;
    const page = async () => `${(await generateMetadata()).description} ${renderToStaticMarkup(await MembershipPage({ searchParams: Promise.resolve({}) }))}`;
    const yearly = /annual|yearly|\/ yr|年払い|年額|年繳|年付|\banual|\/ año/i;
    expect(await page()).toMatch(yearly);
    mocks.inspectConfig.mockReturnValue({ ok: true, config: { annualPrices: null } });
    expect(await page()).not.toMatch(yearly);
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
    expect(html).not.toContain("will not renew");
    expect(html).toContain("Update payment in Billing Portal");
  });

  it.each([
    ["an unpaid plan without calling it active", { status: "unpaid", cancelAtPeriodEnd: false }, "Subscription on file: Pro (unpaid).", "Active subscription"],
    ["a late plan that is also cancelled", { status: "past_due", cancelAtPeriodEnd: true }, "Your Pro subscription is set to end and will not renew.", "Active subscription"],
  ])("describes %s", async (_label, fields, shown, hidden) => {
    mocks.auth.mockResolvedValue({ user: { id: "u-1", role: "user" } });
    mocks.findCustomer.mockResolvedValue("cus_12345678");
    mocks.listOpenSubs.mockResolvedValue([{ planId: "pro", currentPeriodEnd: "2026-12-10T00:00:00.000Z", ...fields }]);
    const html = renderToStaticMarkup(await MembershipPage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain(shown);
    expect(html).not.toContain(hidden);
  });

  it("says so once the grace period is over", async () => {
    vi.stubEnv("DATA_API_CHECKOUT_INTAKE", "live");
    mocks.auth.mockResolvedValue({ user: { id: "u-1", role: "user" } });
    mocks.findCustomer.mockResolvedValue("cus_12345678");
    mocks.listOpenSubs.mockResolvedValue([
      { planId: "pro", status: "past_due", cancelAtPeriodEnd: false, currentPeriodEnd: "2026-12-10T00:00:00.000Z" },
    ]);
    const html = renderToStaticMarkup(await MembershipPage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("3-day grace period has ended, so your account is on Free limits");
    expect(html).toContain("Stripe may try your card again for the full price");
    // They still subscribe to Pro, so there is nothing to switch to on that card.
    expect(html).not.toContain("Switch to Pro in portal");
    expect(html).toContain("Manage or cancel");
    // Stripe's portal lets a late payer cancel, but greys out "Update plan" (seen 2026-12-27).
    expect(html).not.toContain("Switch to Business in portal");
    expect(html).toContain("Pay the overdue amount to switch plan");
    expect(html).not.toContain("limits remain active during");
    expect(html).toContain("Update payment in Billing Portal");
  });

  it("offers no way into Collector during the January pause, signed in or out, and leaves subscribers alone", async () => {
    vi.stubEnv("DATA_API_CHECKOUT_INTAKE", "live");
    vi.stubEnv("DATA_API_COLLECTOR_SIGN_UPS", "");
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-01T12:00:00Z") });
    const page = async () => renderToStaticMarkup(await MembershipPage({ searchParams: Promise.resolve({}) }));
    try {
      const signedOut = await page();
      expect(signedOut).toContain("New sign-ups paused");
      expect(signedOut).toContain("Existing Collector plans carry on as usual");
      expect(signedOut).not.toContain("Sign in to choose Collector");
      expect(signedOut).toContain("Sign in to choose Pro");

      mocks.auth.mockResolvedValue({ user: { id: "u-1", role: "user" } });
      const signedIn = await page();
      expect(signedIn).toContain("New sign-ups paused");
      expect(signedIn).not.toContain("Subscribe to Collector");
      expect(signedIn).toContain("Subscribe to Pro (monthly)");

      // Pro and Business can't be bought until the buyer ticks the box, which starts empty.
      expect(signedOut).toContain("Pro and Business are for business buyers");
      expect(signedOut).not.toContain('type="checkbox"');
      expect(signedIn.match(/<input[^>]*type="checkbox"[^>]*>/g)).toHaveLength(2);
      expect(signedIn).not.toMatch(/<input[^>]*checked/);
      expect(signedIn.split(BUSINESS_USE_STATEMENT.en.replace("'", "&#x27;"))).toHaveLength(3);
      for (const plan of ["Pro", "Business"]) expect(signedIn).toMatch(new RegExp(`<button[^>]*disabled=""[^>]*>Subscribe to ${plan} `));

      mocks.entitlement.mockResolvedValue({ status: "ok", entitlement: entitlementFor("collector"), entitlingSubscriptions: 1 });
      mocks.findCustomer.mockResolvedValue("cus_12345678");
      mocks.listOpenSubs.mockResolvedValue([
        { planId: "collector", status: "active", cancelAtPeriodEnd: false, currentPeriodEnd: "2027-01-10T00:00:00.000Z" },
      ]);
      const subscriber = await page();
      expect(subscriber).not.toContain("New sign-ups paused");
      expect(subscriber).toContain("Manage or cancel");
      expect(subscriber).not.toContain("Pro and Business are for business buyers");
      expect(subscriber).not.toContain('type="checkbox"');
    } finally {
      vi.useRealTimers();
    }
  });

  it.each<UiLang>(["en", "ja", "zh-Hant", "zh-Hans", "es"])("tells a visitor in %s, above the plans, that new accounts are closed, only while they are", async (lang) => {
    vi.stubEnv("DATA_API_CHECKOUT_INTAKE", "live");
    mocks.uiLang = lang;
    const page = async () => renderToStaticMarkup(await MembershipPage({ searchParams: Promise.resolve({}) }));
    const closed = NEW_ACCOUNTS_CLOSED[lang]!;
    vi.stubEnv("ACCOUNT_ADMISSION_MODE", "paused");
    const html = await page();
    expect(html.split(closed)).toHaveLength(2);
    expect(html.indexOf(closed)).toBeLessThan(html.indexOf('href="/login?return='));

    // Someone signed in has an account, and nothing is said of it while accounts are open.
    mocks.auth.mockResolvedValue({ user: { id: "u-1", role: "user" } });
    expect(await page()).not.toContain(closed);
    mocks.auth.mockResolvedValue(null);
    vi.stubEnv("ACCOUNT_ADMISSION_MODE", "reviewed-adult-terms-v1");
    expect(await page()).not.toContain(closed);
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
    expect(html).not.toContain('type="checkbox"');
  });
});
