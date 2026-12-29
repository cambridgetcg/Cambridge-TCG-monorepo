// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NEW_ACCOUNTS_CLOSED } from "@/lib/release/production-gates";
import { LoginForm } from "./_client";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));

const sent: URLSearchParams[] = [];
let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  sent.length = 0;
  // Auth.js answers every address with the same page, sent or not (lib/auth/admission.ts).
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === "POST") sent.push(init.body as URLSearchParams);
    return { ok: true, url: `https://cambridgetcg.com/login/check-email?for=${url}`, json: async () => ({ csrfToken: "token" }) };
  }));
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

/** What the page says once an address has been sent, with the address itself taken out. */
async function answerTo(address: string, accountsClosed: string | null) {
  await act(async () => root.render(<LoginForm key={address} accountsClosed={accountsClosed} />));
  const input = container.querySelector<HTMLInputElement>("input[type=email]")!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, address);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => input.form!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  expect(sent.at(-1)!.get("email")).toBe(address);
  expect(container.querySelector("h1")!.textContent).toBe("Check your email");
  return container.textContent!.replaceAll(address, "ADDRESS");
}

describe("what the sign-in form says after an address is sent", () => {
  it("is the same for every address, and explains an empty inbox while accounts are closed", async () => {
    const known = await answerTo("someone@example.com", NEW_ACCOUNTS_CLOSED.en);
    expect(await answerTo("stranger@example.org", NEW_ACCOUNTS_CLOSED.en)).toBe(known);
    expect(known).toContain("If an eligible account can sign in with ADDRESS, a sign-in link will arrive.");
    expect(known).toContain("New accounts are closed for now, so an address without an account gets no email.");
  });

  it("says nothing of it while accounts are open", async () => {
    expect(await answerTo("someone@example.com", null)).not.toContain("closed");
  });
});
