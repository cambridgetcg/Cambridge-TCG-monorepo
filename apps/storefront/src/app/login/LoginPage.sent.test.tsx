// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));

import LoginPage from "./page";

let container: HTMLDivElement;
let root: Root;

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.stubGlobal("fetch", vi.fn(async (url: string) =>
    Response.json(url === "/api/auth/csrf" ? { csrfToken: "t" } : {})));
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root.render(<LoginPage />));
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

it("leads back from \"Check your email\" to the form, with the address still in it", async () => {
  const email = () => container.querySelector<HTMLInputElement>("input[type=email]");
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(email(), "typo@example.test");
    email()!.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => container.querySelector<HTMLButtonElement>("button[type=submit]")!.click());
  expect(container.textContent).toContain("Check your email");

  await act(async () => container.querySelector("button")!.click());
  expect(email()!.value).toBe("typo@example.test");
});
