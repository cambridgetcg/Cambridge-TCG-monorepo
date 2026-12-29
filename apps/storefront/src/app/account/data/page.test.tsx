import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MemberKeySummary } from "@/lib/datafeed/member-keys";
import { DATA_OPERATION_PATH } from "@/lib/datafeed/data-operation-contracts";
import { DATA_MCP_PATH, DATA_MCP_VERSION } from "@/lib/agents/data-mcp-contract";
import { entitlementFor } from "@/lib/data-api/plans";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  actor: vi.fn(),
  listMemberKeys: vi.fn(),
  pausedPriceUse: vi.fn(),
  entitlement: vi.fn(),
  monthlyUsage: vi.fn(),
  findCustomer: vi.fn(),
  listOpenSubs: vi.fn(),
  inspectConfig: vi.fn(),
  redirect: vi.fn((target: string) => {
    throw new Error(`REDIRECT:${target}`);
  }),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/prices/member-access", () => ({ getMemberSessionActor: mocks.actor }));
vi.mock("@/lib/datafeed/member-keys", () => ({ listMemberKeys: mocks.listMemberKeys, MEMBER_REQUESTS_PER_MINUTE: 30 }));
vi.mock("@/lib/data-api/entitlements", () => ({
  DATA_API_PAST_DUE_GRACE_DAYS: 3,
  readAccountEntitlement: mocks.entitlement,
  readAccountMonthlyUsage: mocks.monthlyUsage,
}));
vi.mock("@/lib/data-api/billing", () => ({
  findDataApiCustomer: mocks.findCustomer,
  listOpenDataApiSubscriptions: mocks.listOpenSubs,
  inspectDataApiBillingConfig: mocks.inspectConfig,
}));
vi.mock("@cambridge-tcg/data-ingest/member-prices", () => ({
  pausedPriceUse: mocks.pausedPriceUse,
}));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

import MemberDataPage from "./page";
import { buildTabs } from "./_snippets";

const sampleKeys: MemberKeySummary[] = [
  {
    id: "mk-active",
    name: "One Piece MCP",
    keyPrefix: "ctcg_member_abcdefg",
    scope: "price-read",
    createdAt: "2026-12-29T00:00:00.000Z",
    expiresAt: "2099-01-01T00:00:00.000Z",
    revokedAt: null,
    lastUsedOn: "2026-12-30",
    endedBy: null,
  },
  {
    id: "mk-expired",
    name: "Old notebook",
    keyPrefix: "ctcg_member_expired",
    scope: "price-read",
    createdAt: "2024-01-01T00:00:00.000Z",
    expiresAt: "2024-04-01T00:00:00.000Z",
    revokedAt: null,
    lastUsedOn: null,
    endedBy: null,
  },
  {
    id: "mk-revoked",
    name: "Rotated laptop",
    keyPrefix: "ctcg_member_rotated",
    scope: "price-read",
    createdAt: "2026-09-01T00:00:00.000Z",
    expiresAt: "2099-01-01T00:00:00.000Z",
    revokedAt: "2026-09-15T00:00:00.000Z",
    lastUsedOn: null,
    endedBy: "owner",
  },
];

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue(null);
  mocks.actor.mockResolvedValue({ userId: "member-1" });
  mocks.listMemberKeys.mockResolvedValue(sampleKeys);
  mocks.pausedPriceUse.mockReturnValue(undefined);
  mocks.entitlement.mockRejectedValue(new Error("unprovisioned"));
  mocks.monthlyUsage.mockResolvedValue({
    status: "ok",
    monthStart: "2026-12-01",
    used: 420,
  });
  mocks.findCustomer.mockResolvedValue(null);
  mocks.listOpenSubs.mockResolvedValue([]);
  mocks.inspectConfig.mockReturnValue({ ok: false, reason: "not_configured" });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("/account/data member data console", () => {
  it("redirects unauthenticated visitors back to login with return path", async () => {
    mocks.actor.mockResolvedValue(null);
    await expect(MemberDataPage()).rejects.toThrow("REDIRECT:/login?return=%2Faccount%2Fdata");
    expect(mocks.listMemberKeys).not.toHaveBeenCalled();
  });

  it("degrades honestly when member key storage is unavailable", async () => {
    mocks.listMemberKeys.mockRejectedValue(new Error("private db error"));
    const html = renderToStaticMarkup(await MemberDataPage());
    expect(html).toContain("Your keys can’t be shown right now");
    expect(html).not.toMatch(/<form|private db error/);
  });

  it("surfaces Data Operations, Data MCP, Member Feed, the other kinds of key, and session exports when unpaused", async () => {
    const html = renderToStaticMarkup(await MemberDataPage());

    expect(html).toContain(DATA_OPERATION_PATH);
    expect(html).toContain(DATA_MCP_PATH);
    expect(html).toContain(DATA_MCP_VERSION);
    expect(html).toContain("/api/v1/member-prices");
    expect(html).toContain('href="/account/agents"');
    expect(html).toContain("Agent keys and wholesale keys cannot read member prices");
    expect(html).toContain("$CTCG_MEMBER_TOKEN");
    expect(html).toContain("/api/account/prices/export?format=csv");
    expect(html).toContain("/api/account/prices/export?format=ndjson");
    expect(html).not.toContain("format=bundle");
    expect(html).not.toContain("dist/data.js");
    expect(html).toContain("Data Operations");
    expect(html).toContain("Claude, Codex and other apps (MCP)");
    expect(html).toContain(`Data MCP (${DATA_MCP_VERSION})`);
    expect(html).toContain("Member Feed");
    expect(html).toContain("Derived market snapshots (CSV &amp; NDJSON)");
  });

  it("shows derived CSV/NDJSON snapshot links when DATA_API_READS is on, to plans that include them", async () => {
    vi.stubEnv("DATA_API_READS", "on");
    const pageFor = async (planId: "free" | "collector") => {
      mocks.entitlement.mockResolvedValue({ status: "ok", entitlement: entitlementFor(planId), entitlingSubscriptions: 0 });
      return renderToStaticMarkup(await MemberDataPage());
    };
    const collector = await pageFor("collector");
    expect(collector).toContain('href="/api/account/market/export?format=csv"');
    expect(collector).toContain('href="/api/account/market/export?format=ndjson"');
    // The route answers Free with 403, so Free is told which plans include it instead.
    const free = await pageFor("free");
    expect(free).not.toContain('href="/api/account/market/export');
    expect(free).toContain("every paid plan");
  });

  it("describes the digest by what it still checks, and lists no price alerts", async () => {
    vi.stubEnv("DATA_API_READS", "on");
    for (const planId of ["free", "collector", "pro"] as const) {
      mocks.entitlement.mockResolvedValue({ status: "ok", entitlement: entitlementFor(planId), entitlingSubscriptions: 0 });
      const html = renderToStaticMarkup(await MemberDataPage()).replace(/\s+/g, " ");
      expect(html, planId).toContain("Weekly portfolio risk digest");
      expect(html, planId).toContain("something to report");
      // docs/decisions/2026-12-27-plans-and-held-cardrush-prices.md: neither is offered any more.
      expect(html, planId).not.toMatch(/portfolio alerts|price alerts|mover|spread radar/i);
    }
  });

  it("copies an MCP example that still answers on every plan", () => {
    const tabs = buildTabs({ dataOperationPath: DATA_OPERATION_PATH, dataMcpPath: DATA_MCP_PATH, dataMcpVersion: DATA_MCP_VERSION, derivedReadsPublished: true });
    const code = tabs.find((tab) => tab.id === "mcp")!.code!;
    expect(code).toContain("Mcp-Name: market.indices");
    const { params } = JSON.parse(code.match(/-d '(.*)'$/)![1]!);
    expect(params).toMatchObject({ name: "market.indices", arguments: { game: "one-piece", scope: "sets" } });
  });

  it("honors pausedPriceUse by showing the pause reason and hiding direct export links", async () => {
    mocks.pausedPriceUse.mockReturnValue({
      reason: "Cardmarket prices are shown on our pages and paused in API downloads.",
    });
    const html = renderToStaticMarkup(await MemberDataPage());

    expect(html).toContain("Some prices are paused");
    expect(html).toContain("Cardmarket prices are shown on our pages and paused in API downloads.");
    // Our own figures are a separate switch, off here.
    expect(html).not.toContain("Our own figures still work");
    vi.stubEnv("DATA_API_READS", "on");
    expect(renderToStaticMarkup(await MemberDataPage())).toContain("Our own figures still work");
    expect(html).not.toContain('href="/api/account/prices/export?format=csv"');
    expect(html).not.toContain('href="/api/account/prices/export?format=ndjson"');
    // A pause stops prices, not keys.
    expect(html).toContain("Make the key");
    expect(html).toContain("End every key");
  });

  it("renders post-checkout auto-sync banner when ?billing=complete&session_id=... arrives", async () => {
    const html = renderToStaticMarkup(
      await MemberDataPage({
        searchParams: Promise.resolve({
          billing: "complete",
          session_id: "cs_test_1234567890",
        }),
      }),
    );
    expect(html).toContain("Confirming your Stripe subscription and updating plan limits");
    expect(html).toContain("Refresh plan status");
    // Whoever comes back from paying sees that first.
    expect(html.indexOf('id="membership-plan"')).toBeLessThan(html.indexOf('id="member-keys"'));
  });

  it("puts the keys above everything else, with a way down to the plan", async () => {
    mocks.pausedPriceUse.mockReturnValue({ reason: "Paused for a reason." });
    const html = renderToStaticMarkup(await MemberDataPage());
    const keys = html.indexOf('id="member-keys"');
    for (const later of ['id="membership-plan"', "Paused for a reason.", DATA_OPERATION_PATH]) expect(html.indexOf(later), later).toBeGreaterThan(keys);
    expect(html.indexOf('href="#membership-plan"')).toBeLessThan(keys);
    expect(html.match(/id="membership-plan"/g)).toHaveLength(1);
  });

  it("renders a 3-day past_due grace notice with 1-click Billing Portal CTA and Collector+ portfolio risk digest controls", async () => {
    vi.stubEnv("DATA_API_READS", "on");
    mocks.entitlement.mockResolvedValue({
      status: "ok",
      entitlement: entitlementFor("collector"),
      entitlingSubscriptions: 1,
    });
    mocks.findCustomer.mockResolvedValue("cus_member0001");
    mocks.listOpenSubs.mockResolvedValue([
      {
        planId: "collector",
        status: "past_due",
        cancelAtPeriodEnd: false,
        currentPeriodEnd: "2026-12-10T00:00:00.000Z",
      },
    ]);
    const html = renderToStaticMarkup(await MemberDataPage());
    expect(html).toContain("Payment failed — 3-day grace period active");
    expect(html).toContain("until 2026-12-13 00:00 UTC");
    expect(html).toContain("Update payment in Billing Portal");
    expect(html).toContain("Included on Collector");
    expect(html).toContain("Run live digest check");
  });

  it("says so once the grace period is over, and never dates a renewal while a payment is late", async () => {
    mocks.entitlement.mockResolvedValue({ status: "ok", entitlement: entitlementFor("free"), entitlingSubscriptions: 0 });
    mocks.findCustomer.mockResolvedValue("cus_member0001");
    mocks.listOpenSubs.mockResolvedValue([
      { planId: "collector", status: "past_due", cancelAtPeriodEnd: true, currentPeriodEnd: "2026-12-10T00:00:00.000Z" },
    ]);
    // The plan's own part: a key has an end date too.
    const [html] = renderToStaticMarkup(await MemberDataPage()).match(/<section id="membership-plan".*?<\/section>/s)!;
    expect(html).toContain("Payment failed — your account is on Free limits");
    expect(html).toContain("3-day grace period has ended");
    expect(html).toContain("Stripe may try your card again for the full price");
    // Collector takes no new sign-ups from 2027, so the digest line names no plan or price.
    expect(html).toMatch(/Paid plans<\/a>\s*include a weekly check/);
    expect(html).toContain("Subscription (past_due), payment late since 2026-12-10 UTC. It is set to end and will not renew.");
    expect(html).not.toMatch(/grace period active|limits stay on|renews|ends on/);
  });

  it.each([
    ["the one in good standing when an account holds two", [["collector", "past_due"], ["pro", "active"]], "Subscription (active), renews 2027-01-10 UTC."],
    ["an unpaid one without a renewal date", [["pro", "unpaid"]], "Subscription status: unpaid."],
  ] as const)("describes %s", async (_label, subs, note) => {
    mocks.entitlement.mockResolvedValue({ status: "ok", entitlement: entitlementFor("free"), entitlingSubscriptions: 0 });
    mocks.findCustomer.mockResolvedValue("cus_member0001");
    mocks.listOpenSubs.mockResolvedValue(subs.map(([planId, status]) => ({ planId, status, cancelAtPeriodEnd: false, currentPeriodEnd: "2027-01-10T00:00:00.000Z" })));
    const html = renderToStaticMarkup(await MemberDataPage());
    expect(html).toContain(note);
    expect(html).not.toContain("Payment failed");
  });

  it("lists Collector as paused, with no way to buy it, during the January pause", async () => {
    vi.stubEnv("DATA_API_CHECKOUT_INTAKE", "live");
    vi.stubEnv("DATA_API_COLLECTOR_SIGN_UPS", "");
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-01T12:00:00Z") });
    try {
      mocks.entitlement.mockResolvedValue({ status: "ok", entitlement: entitlementFor("free"), entitlingSubscriptions: 0 });
      const html = renderToStaticMarkup(await MemberDataPage());
      expect(html).toMatch(/<button[^>]*disabled=""[^>]*><span>Collector: new sign-ups paused/);
      expect(html).not.toContain("Upgrade to Collector");
      // Pro and Business wait for the box, which starts empty.
      expect(html).toContain("wholly or mainly for my business, trade or profession");
      expect(html.match(/<input[^>]*type="checkbox"[^>]*>/g)).toEqual([expect.not.stringContaining("checked")]);
      for (const plan of ["Pro", "Business"]) expect(html).toMatch(new RegExp(`<button[^>]*disabled=""[^>]*><span>Upgrade to ${plan}<`));
    } finally {
      vi.useRealTimers();
    }
  });

  it("offers inline monthly & annual upgrade selection when live intake is open and no subscription exists", async () => {
    vi.stubEnv("DATA_API_CHECKOUT_INTAKE", "live");
    vi.stubEnv("DATA_API_COLLECTOR_SIGN_UPS", "open");
    mocks.entitlement.mockResolvedValue({
      status: "ok",
      entitlement: entitlementFor("free"),
      entitlingSubscriptions: 0,
    });
    mocks.inspectConfig.mockReturnValue({
      ok: true,
      config: { annualPrices: { collector: "price_a1", pro: "price_a2", business: "price_a3" } },
    });
    const html = renderToStaticMarkup(await MemberDataPage());
    expect(html).toContain("Upgrade directly from your console");
    expect(html).toContain("Annual (2 mo free)");
    expect(html).toContain("Upgrade to Collector");
    expect(html).toContain("Upgrade to Pro");
    expect(html).toContain("GBP ex VAT; UK VAT calculated at Stripe Checkout.");

    mocks.inspectConfig.mockReturnValue({ ok: true, config: { annualPrices: null } });
    const monthly = renderToStaticMarkup(await MemberDataPage());
    expect(monthly).toContain("Upgrade to Pro");
    expect(monthly).not.toMatch(/annual|\/yr/i);
  });

  it("lists every key with how it stands, and counts only those that work against the plan", async () => {
    mocks.entitlement.mockResolvedValue({ status: "ok", entitlement: entitlementFor("collector"), entitlingSubscriptions: 1 });
    const html = renderToStaticMarkup(await MemberDataPage());
    const rows = [...html.matchAll(/<li[^>]*>(?:(?!<\/li>).)*<h3[^>]*>(.*?)<\/h3>(.*?)<\/li>/gs)].map(([, name, rest]) => [name, rest!.replace(/<[^>]+>/g, " ")]);
    expect(rows.map(([name]) => name)).toEqual(["One Piece MCP", "Old notebook", "Rotated laptop"]);
    expect(rows[0]![1]).toMatch(/Ends on 1 January 2099.*Last used on 30 December 2026.*End/);
    expect(rows[1]![1]).toContain("Reached its end date, 1 April 2024");
    expect(rows[2]![1]).toContain("Ended from your account, 15 September 2026");
    expect(html).toContain("1 of 5 in use");
    expect(html).toContain("(30 for prices from other sources)");
  });
});
