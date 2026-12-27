// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import AddToPortfolio from "./AddToPortfolio";

let container: HTMLDivElement;
let root: Root;

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.useFakeTimers();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root.render(<AddToPortfolio sku="op-op01-001-ja" name="Zoro" />));
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const track = async (status: number) => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "no" }, { status })));
  await act(async () => container.querySelector("button")!.click());
};

it("offers sign-in, and the way back to this card, to someone signed out, and keeps it there", async () => {
  await track(401);
  await act(async () => vi.advanceTimersByTime(10_000));
  expect(container.textContent).toBe("Sign in to track this card");
  expect(container.querySelector("a")!.getAttribute("href")).toBe("/login?return=%2Fproduct%2Fop-op01-001-ja");
});

it("still says when tracking itself failed", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  await track(500);
  expect(container.textContent).toBe("Failed — try again");
});
