// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/account/trades",
  useRouter: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

import TradesPage from "./page";

const PAUSED = "New P2P payment sessions are temporarily paused.";
const trade = {
  id: "t1", sku: "X", card_name: "Card", price: "10.00", quantity: 1, buyer_id: "b", seller_id: "s",
  current_user_role: "buyer", escrow_status: "awaiting_payment", created_at: "2026-09-20T00:00:00Z",
  payment_expires_at: new Date(Date.now() + 3_600_000).toISOString(),
};

let container: HTMLDivElement;
let root: Root;
const press = (label: string) => act(async () =>
  [...container.querySelectorAll("button")].find((button) => button.textContent === label)!.click());

/** Opens the page with one trade to pay for; `pay` answers its Pay button. */
async function open(pay: () => Promise<Response>) {
  vi.stubGlobal("fetch", vi.fn(async (url: string) =>
    url === "/api/market/trades/t1/pay" ? pay() : Response.json({ trades: [trade] })));
  await act(async () => root.render(<TradesPage />));
}

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

describe("paying from the trades list, when it does not start", () => {
  it("says why under Action needed, and lets the buyer try again", async () => {
    await open(async () => Response.json({ error: PAUSED }, { status: 503 }));
    await press("Pay now");
    expect(container.querySelector("[role=alert]")!.textContent).toBe(PAUSED);
    expect([...container.querySelectorAll("button")].find((button) => button.textContent === "Pay now")!.disabled).toBe(false);
  });

  it("says so beside the button in the trades table, even when nothing answers", async () => {
    await open(async () => { throw new TypeError("offline"); });
    await press("Trades");
    await press("Pay Now");
    expect(container.querySelector("table")!.textContent).toContain("Failed to start payment.");
  });
});
