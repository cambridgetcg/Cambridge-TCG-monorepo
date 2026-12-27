// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import WishlistPage from "./page";

afterEach(() => vi.unstubAllGlobals());

it("shows an open listing without offering a purchase or an email", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ wishlist: [{
    id: "w1", sku: "op-op01-001-ja", card_name: "Zoro", max_price: "10.00", condition_min: "NM", fulfilled: false,
    availability: { p2p_price: 9, p2p_condition: "NM", p2p_qty: 1, matched: true },
  }] })));
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(async () => root.render(<WishlistPage />));
  const text = () => container.textContent!.replace(/\s+/g, " ");

  expect(text()).toContain("we don't email you about matches");
  expect(text()).toContain("it can't be bought");
  await act(async () => [...container.querySelectorAll("button")].find((b) => b.textContent!.startsWith("Matched"))!.click());
  expect(text()).toContain("Match — £9.00");
  expect(container.querySelector('a[href="/market/op-op01-001-ja"]')!.textContent).toBe("See listing");
  expect(text()).not.toMatch(/\bBuy\b|\bstore\b|we'll email/i);
  await act(async () => root.unmount());
});
