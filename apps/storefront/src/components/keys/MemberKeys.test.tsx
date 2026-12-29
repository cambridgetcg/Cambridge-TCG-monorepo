// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MemberKeySummary } from "@/lib/datafeed/member-keys";
import { MemberKeys } from "./MemberKeys";

const NOW = "2027-01-10T12:00:00.000Z";
// Built here, never a real key.
const TOKEN = "ctcg_member_" + "Hn4".repeat(14) + "W";
const PLAN = { maxKeys: 2, requestsPerMinute: 30 };

function key(id: string, name: string, over: Partial<MemberKeySummary> = {}): MemberKeySummary {
  return {
    id, name, keyPrefix: "ctcg_member_Ab3dE9x", scope: "price-read",
    createdAt: "2027-01-01T00:00:00.000Z", expiresAt: "2027-04-01T00:00:00.000Z",
    revokedAt: null, lastUsedOn: null, endedBy: null, ...over,
  };
}
const LAPTOP = key("k-laptop", "Laptop");
const SHEET = key("k-sheet", "Spreadsheet", { lastUsedOn: "2027-01-09" });
const OLD = key("k-old", "Old notebook", { revokedAt: "2027-01-05T00:00:00.000Z", endedBy: "holder" });
const ended = (one: MemberKeySummary): MemberKeySummary => ({ ...one, revokedAt: NOW, endedBy: "owner" });

type Sent = { method: string; path: string; body: unknown };
let sent: Sent[] = [];
/** The server's next answers, in order. A thrown error is a lost connection. */
let answers: Array<() => Response> = [];
const says = (body: unknown, status = 200) => answers.push(() => Response.json(body, { status }));
const loses = () => answers.push(() => { throw new TypeError("Failed to fetch"); });
const goTo = vi.fn();
const copied = vi.fn<(text: string) => Promise<void>>(async () => {});

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  sent = [];
  answers = [];
  vi.clearAllMocks();
  vi.stubGlobal("location", { assign: goTo });
  vi.stubGlobal("fetch", async (path: string, init: RequestInit) => {
    sent.push({ method: init.method!, path, body: init.body ? JSON.parse(String(init.body)) : undefined });
    const next = answers.shift();
    if (!next) throw new Error(`nothing was said to ${init.method} ${path}`);
    return next();
  });
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: copied } });
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

const show = (props: Partial<Parameters<typeof MemberKeys>[0]> = {}) =>
  act(async () => root.render(<MemberKeys initialKeys={[]} renderedAt={NOW} {...props} />));
const text = () => container.textContent!.replace(/\s+/g, " ");
const buttons = (label: string) => [...container.querySelectorAll("button")].filter((one) => one.textContent!.trim() === label);
async function press(label: string) {
  const [one] = buttons(label);
  if (!one) throw new Error(`no button "${label}" in: ${[...container.querySelectorAll("button")].map((b) => b.textContent).join(" | ")}`);
  await act(async () => one.click());
}
const row = (name: string) => [...container.querySelectorAll("li")].find((one) => one.querySelector("h3")?.textContent === name);
const pick = (days: number) => act(async () => container.querySelector<HTMLInputElement>(`input[type=radio][value="${days}"]`)!.click());
const makeIt = () => act(async () => container.querySelector("form")!.requestSubmit());
/** Whether the key is anywhere in the page: its words, its attributes or a field's value. */
const keyInPage = () => container.innerHTML.includes(TOKEN) || [...container.querySelectorAll("input")].some((field) => field.value.includes(TOKEN));

describe("making a key", () => {
  it("sends the name and the life that was picked, and 90 days when nothing was", async () => {
    await show({ suggestedName: "Claude Code" });
    says({ key: LAPTOP, token: TOKEN }, 201);
    await makeIt();
    expect(sent).toEqual([{ method: "POST", path: "/api/account/data/keys", body: { name: "Claude Code", days: 90 } }]);

    await press("I’ve saved it, take it off this page");
    await act(async () => { container.querySelector<HTMLInputElement>("input[name=name]")!.value = "Phone"; });
    await pick(7);
    says({ key: SHEET, token: TOKEN }, 201);
    await makeIt();
    expect(sent[1]!.body).toEqual({ name: "Phone", days: 7 });
  });

  it("keeps the key out of the page until Show is pressed, and after it is dismissed", async () => {
    await show({ suggestedName: "Claude Code" });
    says({ key: key("k-new", "Claude Code"), token: TOKEN }, 201);
    await makeIt();
    expect(text()).toContain("Your key is ready");
    expect(keyInPage()).toBe(false);
    // A second key can't be asked for while this one waits to be saved.
    expect(container.querySelector("form")).toBeNull();

    await press("Copy your key");
    expect(copied).toHaveBeenCalledWith(TOKEN);
    expect(keyInPage()).toBe(false);

    await press("Show your key");
    expect(keyInPage()).toBe(true);
    await press("Hide your key");
    expect(keyInPage()).toBe(false);

    await press("Show your key");
    await press("I’ve saved it, take it off this page");
    expect(keyInPage()).toBe(false);
    expect(container.querySelector<HTMLInputElement>("input[name=name]")!.value).toBe("");
    expect(row("Claude Code")).toBeDefined();
  });

  it("says how to copy by hand when the browser refuses", async () => {
    copied.mockRejectedValueOnce(new Error("denied"));
    await show();
    says({ key: LAPTOP, token: TOKEN }, 201);
    await act(async () => { container.querySelector<HTMLInputElement>("input[name=name]")!.value = "Laptop"; });
    await makeIt();
    await press("Copy your key");
    expect(text()).toContain("Press Show, then select the key");
    expect(keyInPage()).toBe(false);
  });

  it.each([[7, "a day before it ends"], [30, "a week before it ends"], [365, "a week before it ends"]])(
    "tells a %i-day key's owner of the mail to come, and opens the steps of the app it is named after", async (days, when) => {
      await show({ suggestedName: "Codex" });
      await pick(days);
      says({ key: key("k-new", "Codex", { expiresAt: "2027-02-09T12:00:00.000Z" }), token: TOKEN }, 201);
      await makeIt();
      expect(text()).toContain("works until 9 February 2027");
      expect(text()).toContain(when);
      const open = [...container.querySelectorAll("details[open] > summary")].map((one) => one.textContent);
      expect(open).toEqual(["Codex"]);
    });

  it("at the plan's limit, gives the server's reason and the keys that could end, newer ones too", async () => {
    const full = "You have 2 active keys, the Free plan limit (2). End one or upgrade at /membership before making another.";
    await show({ initialKeys: [LAPTOP], suggestedName: "Codex" });
    says({ error: full }, 409);
    says({ keys: [SHEET, LAPTOP, OLD] });
    await makeIt();
    expect(text()).toContain(full);
    expect(sent.map(({ method }) => method)).toEqual(["POST", "GET"]);
    expect(buttons("End Spreadsheet")).toHaveLength(1);
    expect(buttons("End Laptop")).toHaveLength(1);
    // The form is still there, with what was typed.
    expect(container.querySelector<HTMLInputElement>("input[name=name]")!.value).toBe("Codex");
  });

  it.each([
    ["the connection is lost", loses],
    ["something else answers in the server's place", () => answers.push(() => new Response("<!doctype html>", { status: 502 }))],
  ])("doesn't claim that no key was made when %s", async (_what, happens) => {
    await show({ suggestedName: "Codex" });
    happens();
    await makeIt();
    expect(text()).toContain("may or may not have been made");
    expect(container.querySelector("form")).not.toBeNull();
  });
});

describe("ending one key", () => {
  it("asks first, and does nothing when the answer is no", async () => {
    await show({ initialKeys: [LAPTOP, SHEET], plan: PLAN });
    await press("End Laptop");
    expect(sent).toEqual([]);
    expect(document.activeElement?.getAttribute("role")).toBe("group");
    await press("Keep it");
    expect(sent).toEqual([]);
    expect(document.activeElement).toBe(buttons("End Laptop")[0]);
  });

  it("ends that key on the second press, and says so", async () => {
    await show({ initialKeys: [LAPTOP, SHEET], plan: PLAN });
    await press("End Laptop");
    says({ revoked: true, key: ended(LAPTOP) });
    await press("End it");
    expect(sent).toEqual([{ method: "DELETE", path: "/api/account/data/keys", body: { keyId: "k-laptop" } }]);
    expect(row("Laptop")!.textContent).toContain("Ended by you, 10 January 2027");
    expect(buttons("End Laptop")).toHaveLength(0);
    expect(buttons("End Spreadsheet")).toHaveLength(1);
    expect(text()).toContain("“Laptop” no longer works.");
    expect(document.activeElement?.textContent).toContain("“Laptop” no longer works.");
  });

  it("tells the truth when the key had been ended by its holder in the meantime", async () => {
    await show({ initialKeys: [LAPTOP] });
    await press("End Laptop");
    says({ revoked: true, key: { ...LAPTOP, revokedAt: "2027-01-09T00:00:00.000Z", endedBy: "holder" } });
    await press("End it");
    expect(text()).toContain("“Laptop” no longer works. Ended by whoever was using it, 9 January 2027.");
    expect(row("Laptop")).toBeUndefined();
  });

  it.each([
    ["the server's reason", () => says({ error: "Key not found." }, 404), "Key not found."],
    ["that it can't tell, when no answer comes", loses, "this key may still work"],
  ])("gives %s, and the key stays listed as working", async (_what, happens, words) => {
    await show({ initialKeys: [LAPTOP], plan: PLAN });
    await press("End Laptop");
    happens();
    await press("End it");
    expect(text()).toContain(words);
    expect(row("Laptop")!.textContent).toContain("Ends on 1 April 2027");
    // Still asking, so that it can be tried again.
    says({ revoked: true, key: ended(LAPTOP) });
    await press("End it");
    expect(row("Laptop")!.textContent).toContain("Ended by you");
  });

  it("takes a key that was just made off the page when it is ended", async () => {
    await show({ suggestedName: "Laptop" });
    says({ key: LAPTOP, token: TOKEN }, 201);
    await makeIt();
    await press("Show your key");
    await press("End Laptop");
    says({ revoked: true, key: ended(LAPTOP) });
    await press("End it");
    expect(keyInPage()).toBe(false);
    expect(container.querySelector("form")).not.toBeNull();
  });
});

describe("ending more than one thing", () => {
  it("ends every key on the second press, and shows what the server has afterwards", async () => {
    await show({ initialKeys: [LAPTOP, SHEET, OLD], plan: PLAN });
    await press("End every key");
    expect(sent).toEqual([]);
    says({ revoked: true, ended: 3 });
    says({ keys: [ended(key("k-newer", "Made elsewhere")), ended(LAPTOP), ended(SHEET), OLD] });
    await press("End them all");
    expect(sent.map(({ method, body }) => [method, body])).toEqual([["DELETE", { all: true }], ["GET", undefined]]);
    expect(text()).toContain("3 keys ended, and none of your keys works now.");
    expect(row("Made elsewhere")!.textContent).toContain("Ended by you");
    expect(text()).toContain("0 of 2 in use");
  });

  it("shows them as ended even when the list can't be read again, and leaves older ends as they were", async () => {
    await show({ initialKeys: [LAPTOP, OLD], plan: PLAN });
    await press("End every key");
    says({ revoked: true, ended: 1 });
    loses();
    await press("End them all");
    expect(text()).toContain("One key ended");
    expect(row("Laptop")!.textContent).toContain("Ended by you");
    expect(row("Old notebook")!.textContent).toContain("Ended by whoever was using it, 5 January 2027");
  });

  it("changes nothing on the page when the server says no", async () => {
    await show({ initialKeys: [LAPTOP], plan: PLAN });
    await press("End every key");
    says({ error: "Member key management is unavailable." }, 503);
    await press("End them all");
    expect(text()).toContain("Member key management is unavailable.");
    expect(row("Laptop")!.textContent).toContain("Ends on 1 April 2027");
    await press("Keep them");
    expect(text()).not.toContain("Member key management is unavailable.");
  });

  it("signs out everywhere on the second press, and goes to the sign-in page", async () => {
    await show({ plan: PLAN });
    await press("Sign out everywhere");
    expect(sent).toEqual([]);
    says({ signedOut: true });
    await press("Yes, sign out");
    expect(sent).toEqual([{ method: "POST", path: "/api/account/sign-out-everywhere", body: undefined }]);
    expect(goTo).toHaveBeenCalledWith("/login");
  });

  it("stays, and says why, when signing out didn't happen", async () => {
    await show({ plan: PLAN });
    await press("Sign out everywhere");
    says({ error: "Signing out everywhere is unavailable. Please try again." }, 503);
    await press("Yes, sign out");
    expect(text()).toContain("Signing out everywhere is unavailable.");
    loses();
    await press("Yes, sign out");
    expect(text()).toContain("you may still be signed in elsewhere");
    expect(goTo).not.toHaveBeenCalled();
  });
});

describe("the two pages", () => {
  it("/key lists only the keys that work, and leaves the big switches to /account/data", async () => {
    await show({ initialKeys: [LAPTOP, OLD, key("k-past", "Past", { expiresAt: "2027-01-10T11:59:59.000Z" })] });
    expect([...container.querySelectorAll("li h3")].map((one) => one.textContent)).toEqual(["Laptop"]);
    expect(buttons("End every key")).toHaveLength(0);
    expect(buttons("Sign out everywhere")).toHaveLength(0);
  });

  it("/account/data lists every key, and offers End only on those that work", async () => {
    await show({ initialKeys: [LAPTOP, SHEET, OLD], plan: PLAN });
    expect([...container.querySelectorAll("li h3")].map((one) => one.textContent)).toEqual(["Laptop", "Spreadsheet", "Old notebook"]);
    expect(row("Spreadsheet")!.textContent).toMatch(/Reads price data · Last used on 9 January 2027/);
    expect(row("Old notebook")!.querySelector("button")).toBeNull();
    expect(text()).toContain("2 of 2 in use");
  });
});
