// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { STORE_KEY } from "./list";
import WholesaleEmail from "./WholesaleEmail";

// What a visitor does with the list, and what never happens: no request.

const calls = { fetch: vi.fn(), beacon: vi.fn(), xhr: vi.fn(), copy: vi.fn<() => boolean>(), write: vi.fn<(text: string) => Promise<void>>(), open: vi.fn<(address: string) => void>() };
let copied = "";
let container: HTMLDivElement;
let root: Root;

const text = () => container.textContent!.replace(/\s+/g, " ");
const named = (label: string) => [...container.querySelectorAll("button")].find((element) => element.textContent!.startsWith(label));
const click = (label: string) => act(async () => named(label)!.click());
const control = <T extends HTMLElement>(label: string) => {
  const found = [...container.querySelectorAll("label")].find((element) => element.textContent!.replace(/\s+/g, " ").trim().startsWith(label));
  return document.getElementById(found!.htmlFor) as T;
};
const type = (label: string, value: string) => act(async () => {
  const element = control<HTMLInputElement | HTMLTextAreaElement>(label);
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), "value")!.set!.call(element, value);
  element.dispatchEvent(new Event("input", { bubbles: true }));
});
const change = (element: HTMLElement, value: string) => act(async () => {
  (element as HTMLSelectElement).value = value;
  element.dispatchEvent(new Event("change", { bubbles: true }));
});
const choose = (label: string) => act(async () => control<HTMLInputElement>(label).click());
const BOX = "Sealed products, singles, anything";
const body = () => container.querySelector("pre")!.textContent!;
const press = (key: string, init: KeyboardEventInit = {}) => act(async () => { control(BOX).dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init })); });
const render = () => act(async () => { root = createRoot(container); root.render(<WholesaleEmail />); });
const fillIn = async () => { await choose("We need stock"); await type("Business name", "Lantern Street Cards"); await type("Town and country", "Leeds, UK"); };

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  for (const mock of Object.values(calls)) mock.mockReset();
  copied = "";
  calls.copy.mockImplementation(() => { copied = (document.activeElement as HTMLTextAreaElement).value; return true; });
  vi.stubGlobal("fetch", calls.fetch);
  vi.stubGlobal("XMLHttpRequest", calls.xhr);
  vi.stubGlobal("confirm", () => true);
  Object.assign(navigator, { sendBeacon: calls.beacon });
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: calls.write } });
  document.execCommand = calls.copy as unknown as typeof document.execCommand;
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) { calls.open(this.href); });
  window.sessionStorage.clear();
  container = document.createElement("div");
  document.body.append(container);
  await render();
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  expect([calls.fetch, calls.beacon, calls.xhr].map((mock) => mock.mock.calls.length)).toEqual([0, 0, 0]);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("WholesaleEmail", () => {
  it("chooses no side for anyone and fills in no number", async () => {
    expect([...container.querySelectorAll<HTMLInputElement>("input[type=radio]")].map((radio) => radio.checked)).toEqual([false, false]);
    await type(BOX, "op18");
    await click("+ Japanese");
    expect(control<HTMLInputElement>("How many?").value).toBe("");
    expect(body()).toContain("1. Boxes, number not given: One Piece OP-18 The Dominance of God, Japanese [op-op18-box-ja]");
  });

  it("adds the tapped language with the number and unit that were typed", async () => {
    await type(BOX, "2 cartons m2a");
    await click("+ Japanese");
    expect(body()).toContain("1. 2 cartons: Pokémon M2a High Class Pack MEGA Dream ex, Japanese [pkm-m2a-carton-ja]");
    expect(control<HTMLTextAreaElement>(BOX).value).toBe("");
    expect(document.activeElement).toBe(control(BOX));
    await type(BOX, "5 cartons m2a");
    expect(named("✓ Japanese, added")).toBeTruthy();
    await click("✓ Japanese, added");
    expect(body()).toContain("1. 5 cartons: Pokémon M2a");
    expect(body()).not.toContain("2. ");
  });

  it("keeps everything else word for word, however much it looks like a product", async () => {
    for (const words of ["1,200 commons from OP-18 Japanese", "30 mega brave jp packs"]) {
      await type(BOX, words);
      expect(named("+ Japanese")).toBeUndefined();
      await press("Enter");
      expect(body()).toContain(`. ${words}`);
    }
    await type(BOX, "6 op18");
    await click("Add");
    expect(body()).toContain("3. 6 op18");
    expect(body()).not.toContain("[");
    expect(text()).toContain("On our sealed list? Tap to use the exact product, or leave your own words.");
    await click("One Piece OP-18 The Dominance of God, English");
    expect(body()).toContain("3. 6 boxes: One Piece OP-18 The Dominance of God, English [op-op18-box-en]");
    expect(body()).not.toContain("4. ");
  });

  it("does not add a line while Japanese is being composed", async () => {
    await type(BOX, "かみのしはい");
    await press("Enter", { isComposing: true });
    expect(text()).toContain("Nothing yet.");
    await press("Enter");
    expect(body()).toContain("1. かみのしはい");
  });

  it("takes a pasted list whole, and refuses one that is too long without losing it", async () => {
    await type(BOX, "Zoro OP01-025, 4\n\nNami OP01-016, 2");
    expect(body()).toContain("1. Zoro OP01-025, 4\n2. Nami OP01-016, 2");
    const long = Array.from({ length: 99 }, (_, index) => `card ${index}`).join("\n");
    await type(BOX, long);
    expect(text()).toContain("That would make 101 lines, and the most is 100. Attach it as a file instead.");
    expect(control<HTMLTextAreaElement>(BOX).value).toBe(long);
    expect(body()).not.toContain("3. ");
  });

  it("asks for what is missing before it copies or opens anything", async () => {
    await click("Copy and open my email");
    expect([...container.querySelectorAll('[role="alert"]')].map((element) => element.textContent)).toEqual([
      "Choose one, so the email says the right thing.", "Add at least one line, or tick the box to attach a file.", "Add your business name.", "Add your town and country.",
    ]);
    expect((document.activeElement as HTMLInputElement).value).toBe("need");
    expect([calls.copy.mock.calls.length, calls.open.mock.calls.length]).toEqual([0, 0]);
  });

  it("copies the text, opens the visitor's own mail program, and says nothing was sent", async () => {
    await fillIn();
    await type(BOX, "6 op18");
    await click("+ English");
    await choose("I’ll attach a file");
    await click("Copy and open my email");
    expect(copied.replace(/\r\n/g, "\n")).toBe(body());
    expect(calls.open).toHaveBeenCalledTimes(1);
    expect(calls.open.mock.calls[0][0]).toMatch(/^mailto:contact@cambridgetcg\.com\?subject=Wholesale%20NEED%3A%20Lantern/);
    expect(text()).toContain("We get nothing until you do. Attach your file before you send.");
  });

  it("opens a long list nearly empty, with the whole text copied", async () => {
    await fillIn();
    await type(BOX, Array.from({ length: 60 }, (_, index) => `Some card number ${index}, Japanese, near mint, 4`).join("\n"));
    expect(text()).toContain("Your list is long, so the email will open almost empty.");
    await click("Copy and open my email");
    expect(calls.open.mock.calls[0][0]).toContain("Please%20paste%20the%20copied%20text%20here.");
    expect(copied).toContain("60. Some card number 59");
  });

  it("when nothing can be copied, selects the text and doesn't open a long email empty", async () => {
    calls.copy.mockReturnValue(false);
    calls.write.mockRejectedValue(new Error("no"));
    await fillIn();
    await type(BOX, Array.from({ length: 60 }, (_, index) => `Some card number ${index}, Japanese, near mint, 4`).join("\n"));
    await click("Copy and open my email");
    expect(calls.open).not.toHaveBeenCalled();
    expect(text()).toContain("The text is selected, so copy it by hand");
    await click("Only copy the text");
    expect(text()).toContain("Your browser didn’t let us copy.");
  });

  it("comes back after a reload, and Clear everything empties the tab's storage too", async () => {
    await fillIn();
    await type(BOX, "3 m2");
    await click("+ Japanese");
    const before = body();
    await act(async () => root.unmount());
    await render();
    expect(body()).toBe(before);
    expect(window.sessionStorage.getItem(STORE_KEY)).toContain("pkm-m2-box-ja");
    expect(window.localStorage.length).toBe(0);
    await click("Clear everything");
    expect(window.sessionStorage.getItem(STORE_KEY)).toBeNull();
    expect(text()).toContain("Nothing yet.");
  });

  it("never makes a product without a tap, even from one exact match", async () => {
    await type(BOX, "2 cartons m2a");
    await press("Enter");
    await type(BOX, "6 op18 japanese\n4 st38 english");
    expect(body()).toContain("1. 2 cartons m2a\n2. 6 op18 japanese\n3. 4 st38 english");
    expect(body()).not.toContain("[");
  });

  it("keeps two typed numbers for one product as two lines", async () => {
    await type(BOX, "10 op18 jp\n20 op18 jp");
    await click("One Piece OP-18 The Dominance of God, Japanese");
    expect(body()).toContain("1. 10 boxes: One Piece OP-18");
    expect(body()).toContain("2. 20 op18 jp");
    expect(text()).not.toContain("On our sealed list?");
  });

  it("leaves the number blank after a pick by game and a swap, and says a number it did read", async () => {
    await change(control("Game"), "lgr");
    await click("+ English");
    expect(body()).toContain("1. Boxes, number not given: Disney Lorcana Set 14");
    await type(BOX, "op18 english");
    await click("Add");
    await click("One Piece OP-18 The Dominance of God, English");
    expect(body()).toContain("2. Boxes, number not given: One Piece OP-18");
    await type(BOX, "3 cartons op17");
    await click("+ Japanese");
    expect(text()).toContain("Added: 3 cartons, One Piece OP-17 The World's Strongest Warriors, Japanese");
  });

  it("holds 100 lines on every path, and keeps what was typed when it refuses", async () => {
    await type(BOX, ["op18 english", ...Array.from({ length: 99 }, (_, index) => `card ${index}`)].join("\n"));
    expect(body()).toContain("100. card 98");
    await type(BOX, "op17");
    await click("+ Japanese");
    expect(body()).not.toContain("op-op17");
    expect(text()).toContain("that is the most");
    expect(control<HTMLTextAreaElement>(BOX).value).toBe("op17");
    await click("One Piece OP-18 The Dominance of God, English");
    expect(body()).toContain("1. Boxes, number not given: One Piece OP-18");
    expect(body()).toContain("100. card 98");
  });

  it("changes and removes only the line it belongs to", async () => {
    await type(BOX, "first\nsecond\nthird");
    await click("Remove: second");
    expect(body()).toContain("1. first\n2. third\n");
    expect(document.activeElement!.textContent).toContain("third");
    await type(BOX, "op18");
    await click("+ Japanese");
    await type(BOX, "op17");
    await click("+ Japanese");
    await type("How many? One Piece OP-17", "１2");
    expect(body()).toContain("3. Boxes, number not given: One Piece OP-18");
    expect(body()).toContain("4. 12 boxes: One Piece OP-17");
    const units = () => container.querySelector<HTMLSelectElement>('select[aria-label^="Unit for One Piece OP-17"]')!;
    await change(units(), "carton");
    expect(body()).toContain("4. 12 cartons: One Piece OP-17");
    await type(BOX, "op17");
    await click("+ Japanese");
    expect([...units().options].map((option) => option.disabled)).toEqual([true, false]);
  });

  it("does not copy an email while a line is still in the box", async () => {
    await fillIn();
    await type(BOX, "Zoro OP01-025, 4");
    await click("Copy and open my email");
    expect(text()).toContain("This line isn’t in your email yet. Press Add, or empty the box.");
    expect(document.activeElement).toBe(control(BOX));
    expect([calls.copy.mock.calls.length, calls.open.mock.calls.length]).toEqual([0, 0]);
  });

  it("selects the text when copying is refused, and uses the newer way when the first fails", async () => {
    const select = vi.spyOn(Selection.prototype, "selectAllChildren");
    await fillIn();
    await type(BOX, "x1");
    await press("Enter");
    calls.copy.mockReturnValue(false);
    calls.write.mockRejectedValue(new Error("no"));
    await click("Copy and open my email");
    expect(select).toHaveBeenCalledWith(container.querySelector("pre"));
    expect(text()).toContain("Copy the text above.");
    expect(calls.open).toHaveBeenCalledTimes(1);
    calls.write.mockResolvedValue(undefined);
    await click("Only copy the text");
    expect(text()).toContain("Copied. Paste it into an email to contact@cambridgetcg.com, and use the subject shown above.");
  });

  it("works when storage is refused, and Clear asks first", async () => {
    vi.stubGlobal("confirm", () => false);
    await type(BOX, "x1");
    await press("Enter");
    await click("Clear everything");
    expect(body()).toContain("1. x1");
    const refused = () => { throw new Error("refused"); };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(refused);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(refused);
    await act(async () => root.unmount());
    await render();
    await type(BOX, "x2");
    await press("Enter");
    expect(body()).toContain("1. x2");
  });

  it("lists a game's products to tap, with the day the list was checked", async () => {
    expect(text()).toContain("Checked on the makers’ own websites on 27 Dec 2026.");
    await act(async () => {
      const select = control<HTMLSelectElement>("Game");
      select.value = "lgr";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(text()).toContain("Set 13 Attack of the Vine!");
    expect(text()).not.toContain("Inkdark");
  });
});
