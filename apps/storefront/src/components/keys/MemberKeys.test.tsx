// @vitest-environment jsdom
import { act } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MemberKeySummary } from "@/lib/datafeed/member-keys";
import { MemberKeys } from "./MemberKeys";

const NOW = "2027-01-10T12:00:00.000Z";
// Built here, never a real key.
const TOKEN = "ctcg_member_" + "Hn4".repeat(14) + "W";
const PLAN = { maxKeys: 2, requestsPerMinute: 30, forSources: 30 };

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

/** What the page asked the server to do, and how often it asked for the list. */
let sent: { method: string; path: string; body: unknown }[] = [];
let reads = 0;
/** The server's clock, and the list it has when nothing else is said. */
let clock = NOW;
let list: readonly MemberKeySummary[] = [];
/** The server's next answers, in order. A thrown error is a lost connection. */
let answers: Array<() => Response | Promise<Response>> = [];
const answer = (body: unknown, status = 200) => Response.json(body, { status, headers: { date: new Date(clock).toUTCString() } });
/** What the server did is in its list from then on. */
function did(body: unknown) {
  const { key: one, ended: count } = body as { key?: MemberKeySummary; ended?: number };
  if (one) list = list.some(({ id }) => id === one.id) ? list.map((old) => (old.id === one.id ? one : old)) : [one, ...list];
  if (typeof count === "number") list = list.map((old) => (old.revokedAt ? old : ended(old)));
}
const says = (body: unknown, status = 200) => answers.push(() => { did(body); return answer(body, status); });
/** An answer that is still on its way until the returned function is called. */
function saysLater(body: unknown) {
  let arrive!: () => void;
  const wait = new Promise<void>((done) => { arrive = done; });
  answers.push(async () => { await wait; did(body); return answer(body); });
  return () => act(async () => arrive());
}
const loses = () => answers.push(() => { throw new TypeError("Failed to fetch"); });
const goTo = vi.fn();
const copied = vi.fn<(text: string) => Promise<void>>(async () => {});

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  sent = [];
  reads = 0;
  answers = [];
  clock = NOW;
  vi.clearAllMocks();
  vi.stubGlobal("location", { assign: goTo, pathname: "/key", search: "?for=Claude%20Code" });
  vi.stubGlobal("fetch", async (path: string, init: RequestInit) => {
    if (init.method === "GET") reads += 1;
    else sent.push({ method: init.method!, path, body: init.body ? JSON.parse(String(init.body)) : undefined });
    const next = answers.shift();
    if (next) return next();
    if (init.method !== "GET") throw new Error(`nothing was said to ${init.method} ${path}`);
    return answer({ keys: list });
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

/** The page as it is once it has read its list again, which nobody has to press for. */
async function show(props: Partial<Parameters<typeof MemberKeys>[0]> = {}) {
  list = props.initialKeys ?? [];
  await act(async () => root.render(<MemberKeys initialKeys={list} renderedAt={NOW} {...props} />));
  reads = 0;
}
const text = () => container.textContent!.replace(/\s+/g, " ");
const buttons = (label: string) => [...container.querySelectorAll("button")].filter((one) => one.textContent!.trim() === label);
const endOf = (name: string, day = "1 April 2027") => `End “${name}”, the one that ends on ${day}`;
async function press(label: string) {
  const [one] = buttons(label);
  if (!one) throw new Error(`no button "${label}" in: ${[...container.querySelectorAll("button")].map((b) => b.textContent).join(" | ")}`);
  await act(async () => one.click());
}
const links = (within: ParentNode | undefined | null) => [...(within?.querySelectorAll("a") ?? [])].map((one) => one.getAttribute("href"));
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
      expect(text()).toContain("ends on 9 February 2027");
      expect(text()).toContain(when);
      const open = [...container.querySelectorAll("details[open] > summary")].map((one) => one.textContent);
      expect(open).toEqual(["Codex"]);
    });

  it("at the plan's limit, gives the server's reason and the keys that could end, newer ones too", async () => {
    const full = "You have 2 working keys, the most on the Free plan. End one first. cambridgetcg.com/membership shows what other plans allow.";
    await show({ initialKeys: [LAPTOP], suggestedName: "Codex" });
    says({ error: full }, 409);
    says({ keys: [SHEET, LAPTOP, OLD] });
    await makeIt();
    expect(text()).toContain(full);
    expect(sent.map(({ method }) => method)).toEqual(["POST"]);
    expect(reads).toBe(1);
    expect(buttons(endOf("Spreadsheet"))).toHaveLength(1);
    expect(buttons(endOf("Laptop"))).toHaveLength(1);
    expect(links(container.querySelector("[role=alert]"))).toEqual(["/membership"]);
    // The form is still there, with what was typed.
    expect(container.querySelector<HTMLInputElement>("input[name=name]")!.value).toBe("Codex");

    // Once a key has ended, that reason isn't true any more.
    await press(endOf("Laptop"));
    says({ revoked: true, key: ended(LAPTOP) });
    await press("End it");
    expect(container.querySelector("[role=alert]")).toBeNull();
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
    expect(text()).not.toContain("didn’t work");
    expect(container.querySelector("form")).not.toBeNull();
  });

  it("can't be asked for before the script is there, when the browser would send the form by itself", async () => {
    const page = <MemberKeys initialKeys={[]} renderedAt={NOW} />;
    container.innerHTML = renderToString(page);
    const button = container.querySelector<HTMLButtonElement>("form button[type=submit]")!;
    expect(button.disabled).toBe(true);
    expect(container.querySelector("form noscript")!.textContent).toContain("JavaScript");
    const hydrated = await act(async () => hydrateRoot(container, page));
    expect(button.disabled).toBe(false);
    await act(async () => hydrated.unmount());
  });
});

describe("a list that was old", () => {
  const appears = (persisted: boolean) => act(async () => { window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted })); });

  it("is read again when the page appears, and when the browser brings it back", async () => {
    // As Back shows it: what was made or ended since isn't in what the page started with.
    await act(async () => { list = [ended(LAPTOP), SHEET]; root.render(<MemberKeys initialKeys={[LAPTOP]} renderedAt={NOW} plan={PLAN} />); });
    expect(row("Laptop")!.textContent).toContain("Ended from your account");
    expect(row("Spreadsheet")).toBeDefined();

    reads = 0;
    list = [ended(LAPTOP), ended(SHEET)];
    await appears(false);
    expect(reads).toBe(0);
    await appears(true);
    expect(reads).toBe(1);
    expect(row("Spreadsheet")!.textContent).toContain("Ended from your account");
  });

  it("never undoes what was made or ended while its answer was on the way", async () => {
    list = [LAPTOP];
    const arrives = saysLater({ keys: [LAPTOP] });
    await act(async () => root.render(<MemberKeys initialKeys={[LAPTOP]} renderedAt={NOW} plan={PLAN} suggestedName="Spreadsheet" />));
    says({ key: SHEET, token: TOKEN }, 201);
    await makeIt();
    await press(endOf("Laptop"));
    says({ revoked: true, key: ended(LAPTOP) });
    await press("End it");
    await arrives();
    expect(row("Spreadsheet")).toBeDefined();
    expect(row("Laptop")!.textContent).toContain("Ended from your account");
  });

  it("lists a key once, also when the list brought it before the answer that made it", async () => {
    await show({ suggestedName: "Laptop" });
    const arrives = saysLater({ key: LAPTOP, token: TOKEN });
    await makeIt();
    list = [LAPTOP];
    await appears(true);
    await arrives();
    expect([...container.querySelectorAll("li h3")].map((one) => one.textContent)).toEqual(["Laptop"]);
  });
});

describe("a new key that waits to be saved", () => {
  const leaves = () => { const leaving = new Event("beforeunload", { cancelable: true }); window.dispatchEvent(leaving); return leaving.defaultPrevented; };

  it("makes the browser ask before the page goes, until it was copied or put away", async () => {
    await show({ suggestedName: "Laptop" });
    expect(leaves()).toBe(false);
    says({ key: LAPTOP, token: TOKEN }, 201);
    await makeIt();
    expect(leaves()).toBe(true);
    await press("Copy your key");
    expect(leaves()).toBe(false);
  });

  it("goes away when it turns out to be over, here or in another tab, and is never listed as working", async () => {
    await show({ suggestedName: "Laptop" });
    // "End every key" was pressed elsewhere while this one was being made.
    const arrives = saysLater({ key: LAPTOP, token: TOKEN });
    await makeIt();
    answers.push(() => answer({ keys: [ended(LAPTOP)] }));
    await arrives();
    expect(text()).not.toContain("Your key is ready");
    expect(row("Laptop")).toBeUndefined();
  });
});

describe("someone who was signed out in another tab", () => {
  it.each([
    ["making a key", () => makeIt()],
    ["ending one", async () => { await press(endOf("Laptop")); says({ error: "whatever the server says" }, 401); await press("End it"); }],
    ["ending all", async () => { await press("End every key"); says({ error: "whatever the server says" }, 401); await press("End them all"); }],
    ["signing out everywhere", async () => { await press("Sign out everywhere"); says({ error: "whatever the server says" }, 401); await press("Yes, sign out"); }],
  ])("is offered the way back to this page, when %s", async (what, does) => {
    await show({ initialKeys: [LAPTOP], plan: PLAN, suggestedName: "Codex" });
    if (what === "making a key") says({ error: "whatever the server says" }, 401);
    await does();
    const said = [...container.querySelectorAll("[role=alert], [role=status]")].find((one) => one.textContent!.includes("signed out here"));
    expect(links(said)).toEqual(["/login?return=%2Fkey%3Ffor%3DClaude%2520Code"]);
    expect(goTo).not.toHaveBeenCalled();
  });
});

describe("ending one key", () => {
  it("asks first, and does nothing when the answer is no", async () => {
    await show({ initialKeys: [LAPTOP, SHEET], plan: PLAN });
    await press(endOf("Laptop"));
    expect(sent).toEqual([]);
    expect(document.activeElement?.getAttribute("role")).toBe("group");
    await press("Keep it");
    expect(sent).toEqual([]);
    expect(document.activeElement).toBe(buttons(endOf("Laptop"))[0]);
  });

  it("ends that key on the second press, and says so", async () => {
    await show({ initialKeys: [LAPTOP, SHEET], plan: PLAN });
    await press(endOf("Laptop"));
    says({ revoked: true, key: ended(LAPTOP) });
    await press("End it");
    expect(sent).toEqual([{ method: "DELETE", path: "/api/account/data/keys", body: { keyId: "k-laptop" } }]);
    expect(row("Laptop")!.textContent).toContain("Ended from your account, 10 January 2027");
    expect(buttons(endOf("Laptop"))).toHaveLength(0);
    expect(buttons(endOf("Spreadsheet"))).toHaveLength(1);
    expect(text()).toContain("“Laptop” no longer works.");
    expect(document.activeElement?.textContent).toContain("“Laptop” no longer works.");
  });

  it("tells the truth when the key had been ended by its holder in the meantime", async () => {
    await show({ initialKeys: [LAPTOP] });
    await press(endOf("Laptop"));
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
    await press(endOf("Laptop"));
    happens();
    await press("End it");
    expect(text()).toContain(words);
    expect(row("Laptop")!.textContent).toContain("Ends on 1 April 2027");
    // Still asking, so that it can be tried again.
    says({ revoked: true, key: ended(LAPTOP) });
    await press("End it");
    expect(row("Laptop")!.textContent).toContain("Ended from your account");
  });

  it("says it of a key whose last day has passed while the page was open", async () => {
    const lastDay = key("k-week", "Laptop", { expiresAt: "2027-01-10T23:59:59.000Z" });
    await show({ initialKeys: [lastDay], plan: PLAN });
    await press(endOf("Laptop", "10 January 2027"));
    clock = "2027-01-11T08:00:00.000Z";
    says({ revoked: true, key: lastDay });
    await press("End it");
    expect(text()).toContain("“Laptop” no longer works. Reached its end date, 10 January 2027.");
    expect(row("Laptop")!.querySelector("button")).toBeNull();
    expect(text()).toContain("0 of 2 in use");
  });

  it("asks about the right one of two keys with the same name", async () => {
    const older = key("k-older", "Laptop", { expiresAt: "2027-01-12T23:59:59.000Z" });
    await show({ initialKeys: [LAPTOP, older] });
    await press(endOf("Laptop", "12 January 2027"));
    expect(container.querySelector("[role=group] p")!.textContent).toContain("“Laptop”, the one that ends on 12 January 2027?");
    says({ revoked: true, key: ended(older) });
    await press("End it");
    expect(sent.at(-1)!.body).toEqual({ keyId: "k-older" });
    expect(buttons(endOf("Laptop"))).toHaveLength(1);
  });

  it("takes a key that was just made off the page when it is ended", async () => {
    await show({ suggestedName: "Laptop" });
    says({ key: LAPTOP, token: TOKEN }, 201);
    await makeIt();
    await press("Show your key");
    await press(endOf("Laptop"));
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
    expect(sent).toEqual([{ method: "DELETE", path: "/api/account/data/keys", body: { all: true } }]);
    expect(reads).toBe(1);
    expect(text()).toContain("3 keys ended, and none of the keys in this list works now.");
    // The other kind of key goes on working, so the page says where that one ends.
    expect(links(container.querySelector("#member-keys"))).toContain("/account/agents");
    expect(row("Made elsewhere")!.textContent).toContain("Ended from your account");
    expect(text()).toContain("0 of 2 in use");
  });

  it("shows them as ended even when the list can't be read again, and leaves older ends as they were", async () => {
    await show({ initialKeys: [LAPTOP, OLD], plan: PLAN });
    await press("End every key");
    says({ revoked: true, ended: 1 });
    loses();
    await press("End them all");
    expect(text()).toContain("One key ended");
    expect(row("Laptop")!.textContent).toContain("Ended from your account");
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

  it("signs out everywhere on the second press, and goes to the sign-in page, which says so and leads back", async () => {
    await show({ plan: PLAN });
    await press("Sign out everywhere");
    expect(sent).toEqual([]);
    says({ signedOut: true });
    await press("Yes, sign out");
    expect(sent).toEqual([{ method: "POST", path: "/api/account/sign-out-everywhere", body: undefined }]);
    const to = new URL(goTo.mock.calls[0]![0], "https://cambridgetcg.com");
    expect([to.pathname, to.searchParams.get("out"), to.searchParams.get("return")]).toEqual(["/login", "everywhere", "/key?for=Claude%20Code"]);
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

  it("/key keeps the steps for each app, closed, for someone who saved the key first; a new key brings its own", async () => {
    const steps = () => [...container.querySelectorAll("summary")].filter((one) => one.textContent === "Codex");
    await show({ suggestedName: "Codex" });
    expect(steps()).toHaveLength(1);
    expect(container.querySelector("#member-keys > details")!.hasAttribute("open")).toBe(false);
    says({ key: LAPTOP, token: TOKEN }, 201);
    await makeIt();
    expect(steps()).toHaveLength(1);
    expect(container.querySelector("#member-keys > details")).toBeNull();
    await press("I’ve saved it, take it off this page");
    expect(steps()).toHaveLength(1);
    // /account/data has them in a tab of its own.
    await show({ plan: PLAN });
    expect(steps()).toHaveLength(0);
  });

  it("/account/data says whom to ask about a key that we ended", async () => {
    await show({ initialKeys: [key("k-staff", "Got out", { revokedAt: NOW, endedBy: "staff" }), OLD], plan: PLAN });
    expect(links(row("Got out"))).toEqual(["/contact"]);
    expect(links(row("Old notebook"))).toEqual([]);
  });

  it("/account/data names the lower limit for other sources' prices only where a plan has a higher one", async () => {
    await show({ plan: { ...PLAN, requestsPerMinute: 60 } });
    expect(text()).toContain("60 times a minute (30 for prices from other sources)");
    await show({ plan: PLAN });
    expect(text()).toContain("30 times a minute.");
  });

  it("/account/data lists every key, and offers End only on those that work", async () => {
    await show({ initialKeys: [LAPTOP, SHEET, OLD], plan: PLAN });
    expect([...container.querySelectorAll("li h3")].map((one) => one.textContent)).toEqual(["Laptop", "Spreadsheet", "Old notebook"]);
    expect(row("Spreadsheet")!.textContent).toMatch(/Reads price data · Last used on 9 January 2027/);
    expect(row("Old notebook")!.querySelector("button")).toBeNull();
    expect(text()).toContain("2 of 2 in use");
  });
});
