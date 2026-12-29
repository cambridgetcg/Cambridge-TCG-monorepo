// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { JumpLink } from "./JumpLink";

it("goes to the place without leaving a step in the browser's history, and takes the focus along", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  // jsdom has no layout to scroll.
  const scrolled = vi.fn();
  Element.prototype.scrollIntoView = function (this: Element) { scrolled(this.id); };
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => root.render(<><JumpLink to="form">Make the key</JumpLink><div id="form"><input /></div></>));

  const steps = history.length;
  const link = container.querySelector("a")!;
  // What a browser follows before the script is there.
  expect(link.getAttribute("href")).toBe("#form");
  await act(async () => link.click());
  expect(scrolled).toHaveBeenCalledWith("form");
  expect(document.activeElement?.id).toBe("form");
  expect([history.length, location.hash]).toEqual([steps, ""]);

  await act(async () => root.unmount());
  container.remove();
});
