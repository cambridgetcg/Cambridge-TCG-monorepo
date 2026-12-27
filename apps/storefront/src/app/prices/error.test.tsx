// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import GlobalError from "../error";
import AccountError from "../account/error";
import PricesError from "./error";

it.each([
  ["prices", PricesError],
  ["account", AccountError],
  ["site", GlobalError],
])("%s: Try again asks the server for the page, not only for a redraw of the failed answer", async (_name, ErrorPage) => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const container = document.createElement("div");
  const root = createRoot(container);
  const props = { error: new Error("outage"), unstable_retry: vi.fn(), reset: vi.fn() };
  await act(async () => root.render(<ErrorPage {...props} />));
  await act(async () => container.querySelector("button")!.click());
  expect(props.unstable_retry).toHaveBeenCalledOnce();
  await act(async () => root.unmount());
});
