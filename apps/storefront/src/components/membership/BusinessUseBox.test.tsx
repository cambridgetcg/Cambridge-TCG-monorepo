// @vitest-environment jsdom
import { act, type ReactElement } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AccountBillingPanel } from "@/app/account/data/_billing";
import { MembershipPlansClient } from "@/app/membership/_client";
import { DATA_API_PLANS, DATA_API_PLAN_IDS, type DataApiPlanId } from "@/lib/data-api/plans";

const plans = DATA_API_PLAN_IDS.map((id) => DATA_API_PLANS[id]);
const asks: readonly DataApiPlanId[] = ["pro", "business"];
const free = DATA_API_PLANS.free;

const pages: Record<string, ReactElement> = {
  "/membership": (
    <MembershipPlansClient
      plans={plans} businessUsePlanIds={asks} currentPlanId="free" hasOpenSubscription={false}
      hasBillingCustomer={false} signedIn canCheckout saleStatus="live" subscriptionNotice={null}
    />
  ),
  "/account/data": (
    <AccountBillingPanel
      planName={free.name} planSummary={free.summary} hasBillingCustomer={false} canCheckout saleStatus="live"
      paidPlans={plans.filter((plan) => plan.id !== "free")} businessUsePlanIds={asks} statusNote={null}
      limits={{ rpm: 30, monthly: 25_000, historyDays: 30, maxKeys: 2, maxBatch: 15, maxAlerts: 5 }}
    />
  ),
};

const send = vi.fn(async () => Response.json({ error: { message: "stopped here by the test" } }, { status: 503 }));
let container: HTMLDivElement;
let root: Root | null = null;

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  send.mockClear();
  vi.stubGlobal("fetch", send);
  container = document.createElement("div");
  document.body.append(container);
});
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  container.remove();
  vi.unstubAllGlobals();
});

/** The page as the server sends it, before its script has loaded. */
const arrive = (page: ReactElement) => { container.innerHTML = renderToString(page); };
const load = (page: ReactElement) => act(async () => { root = hydrateRoot(container, page); });
const box = () => container.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
const buy = (plan: string) => [...container.querySelectorAll("button")].find((one) => one.textContent?.includes(`to ${plan}`))!;
const click = (one: HTMLElement) => act(async () => one.click());
const sent = () => (send.mock.calls as unknown as [string, RequestInit][]).map(([url, init]) => [url, JSON.parse(String(init.body))]);

describe.each(Object.entries(pages))("buying a business plan on %s", (_name, page) => {
  it("holds the button until the box is ticked, then sends the answer", async () => {
    arrive(page);
    await load(page);
    expect(box().checked).toBe(false);
    expect(buy("Pro").disabled).toBe(true);
    await click(box());
    expect(buy("Pro").disabled).toBe(false);
    await click(buy("Pro"));
    expect(sent()).toEqual([["/api/data-api/checkout", { plan: "pro", interval: "month", business_use: true }]]);
    await click(box());
    expect(buy("Pro").disabled).toBe(true);
  });

  it("counts a tick made before the page's script loaded, and asks the browser not to restore an old one", async () => {
    arrive(page);
    expect(box().getAttribute("autocomplete")).toBe("off");
    box().checked = true;
    await load(page);
    expect(box().checked).toBe(true);
    expect(buy("Pro").disabled).toBe(false);
  });

  it("asks nothing of a Collector buyer", async () => {
    arrive(page);
    await load(page);
    await click(buy("Collector"));
    expect(sent()).toEqual([["/api/data-api/checkout", { plan: "collector", interval: "month" }]]);
  });
});
