// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
import AddToPortfolioPage from "./page";

const fetchMock = vi.fn<typeof fetch>();
const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
let search: () => Response;
let container: HTMLDivElement;
let root: Root;

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.useFakeTimers();
  fetchMock.mockReset().mockImplementation(async (url) =>
    String(url).startsWith("/api/auth/session") ? answer(200, { user: { email: "collector@example.test" } }) : search());
  vi.stubGlobal("fetch", fetchMock);
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root.render(<AddToPortfolioPage />));
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("says the search is not working when it fails, and 'No cards found' only for an answer", async () => {
  search = () => answer(503, { error: { code: "search_unavailable" }, source: "unavailable" });
  const box = container.querySelector<HTMLInputElement>("input[type=text]")!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(box, "zoro");
    box.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => { await vi.advanceTimersByTimeAsync(300); });
  expect(container.textContent).toContain("Card search isn't working right now");
  expect(container.textContent).not.toContain("No cards found");

  search = () => answer(200, { results: [], source: "wholesale-db" });
  const retry = [...container.querySelectorAll("button")].find((button) => button.textContent === "Try again")!;
  await act(async () => retry.click());
  expect(container.textContent).toContain("No cards found for “zoro”");
  expect(container.textContent).not.toContain("isn't working");
});
