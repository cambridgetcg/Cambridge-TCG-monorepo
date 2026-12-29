import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MemberKeySummary } from "@/lib/datafeed/member-keys";

const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  actor: vi.fn(),
  keys: vi.fn(),
  paused: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/realms", () => ({ getSessionUser: mocks.user }));
vi.mock("@/lib/prices/member-access", () => ({ getMemberSessionActor: mocks.actor }));
vi.mock("@/lib/datafeed/member-keys", () => ({ listMemberKeys: mocks.keys }));
vi.mock("@cambridge-tcg/data-ingest/member-prices", () => ({ pausedPriceUse: mocks.paused }));

import { agentNameFromLink } from "./agent-name";
import KeyPage, { dynamic, metadata } from "./page";

const key = (id: string, name: string, over: Partial<MemberKeySummary> = {}): MemberKeySummary => ({
  id, name, keyPrefix: "ctcg_member_Ab3dE9x", scope: "price-read",
  createdAt: "2026-12-30T00:00:00.000Z", expiresAt: "2099-01-01T00:00:00.000Z",
  revokedAt: null, lastUsedOn: null, endedBy: null, ...over,
});
const html = async (link?: string | string[]) => renderToStaticMarkup(await KeyPage({ searchParams: Promise.resolve({ for: link }) }));
const words = (markup: string) => markup.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const signIn = () => {
  mocks.actor.mockResolvedValue({ userId: "member-1" });
  mocks.user.mockResolvedValue({ id: "member-1", email: "collector@example.test", role: "user" });
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.actor.mockResolvedValue(null);
  mocks.keys.mockResolvedValue([]);
  mocks.paused.mockReturnValue(null);
  vi.stubEnv("DATA_API_READS", "on");
  vi.stubEnv("ACCOUNT_ADMISSION_MODE", "paused");
});
afterEach(() => vi.unstubAllEnvs());

describe("the name in the link", () => {
  it.each([
    ["Claude Code", "Claude Code"],
    [undefined, ""],
    ["   ", ""],
    [["Codex", "someone else"], "Codex"],
    ["two\r\nlines\tand\u2028more", "two lines and more"],
    ["\u0000be\u0007ll\u001b[31m\u007f\u0085", "bell[31m"],
    // A right-to-left override and a zero-width space.
    ["safe\u202Etxt.exe\u200B", "safetxt.exe"],
    ["x".repeat(500), "x".repeat(80)],
    // Cut between the two halves of one character, the half goes too.
    ["x".repeat(79) + "🃏", "x".repeat(79)],
  ])("%j becomes %j", (link, name) => {
    expect(agentNameFromLink(link)).toBe(name);
  });

  it("is shown as text, never as markup, and fills the name box", async () => {
    signIn();
    const markup = await html('<img src=x onerror=alert(1)> "Bot"');
    expect(markup).not.toContain("<img");
    expect(markup).toContain("A key for &lt;img src=x onerror=alert(1)&gt; &quot;Bot&quot;</h1>");
    expect(markup).toMatch(/<input[^>]*name="name"[^>]*value="&lt;img src=x onerror=alert\(1\)&gt; &quot;Bot&quot;"/);
  });

  it("stays out of the title that a shared link shows", () => {
    expect(metadata.title).toBe("A key for your agent — Cambridge TCG");
  });
});

describe("/key signed out", () => {
  it("shows no form and reads no keys, and signing in leads back to the same page", async () => {
    const markup = await html("Claude Code & co");
    expect(markup).toContain("A key for Claude Code &amp; co</h1>");
    expect(markup).not.toMatch(/<form|<input|type="submit"/);
    expect(mocks.keys).not.toHaveBeenCalled();
    const [, href] = markup.match(/href="(\/login\?return=[^"]+)"/)!;
    const back = new URL(href, "https://cambridgetcg.com").searchParams.get("return")!;
    expect(back).toBe("/key?for=Claude%20Code%20%26%20co");
    expect(new URL(back, "https://cambridgetcg.com").searchParams.get("for")).toBe("Claude Code & co");
    expect(await html()).toContain('href="/login?return=%2Fkey"');
  });

  it("says that new accounts are closed only while they are", async () => {
    expect(await html()).toContain("New accounts are closed for now. If you have one, sign in as usual.");
    vi.stubEnv("ACCOUNT_ADMISSION_MODE", "");
    expect(await html()).not.toContain("New accounts are closed");
  });
});

describe("/key signed in", () => {
  it("says whose account it is, and lists that account's working keys under the form", async () => {
    signIn();
    mocks.keys.mockResolvedValue([key("k1", "Laptop"), key("k2", "Old notebook", { revokedAt: "2026-12-31T00:00:00.000Z", endedBy: "owner" })]);
    const markup = await html("Codex");
    expect(mocks.keys).toHaveBeenCalledWith("member-1");
    expect(words(markup)).toContain("signed in as collector@example.test");
    expect(markup).toContain("<form");
    expect(markup).toContain("Laptop</h3>");
    expect(markup).not.toContain("Old notebook</h3>");
    expect(markup).not.toContain('href="/login');
  });

  it("offers nothing when the keys can't be read, and keeps the reason to itself", async () => {
    signIn();
    mocks.keys.mockRejectedValue(new Error("private db error"));
    const markup = await html();
    expect(markup).toContain("Your keys can’t be shown right now");
    expect(markup).not.toMatch(/<form|private db error/);
  });
});

describe("what the page says a key can read", () => {
  const PAUSE = "Those prices are paused, for a reason written elsewhere.";
  const OURS = ["price indices)", "price ratios)", "reference prices in pounds", "how much of it you have used"];

  it("names our own figures only while they are switched on", async () => {
    const on = words(await html());
    for (const one of OURS) expect(on).toContain(one);
    vi.stubEnv("DATA_API_READS", "");
    const off = words(await html());
    for (const one of OURS) expect(off).not.toContain(one);
    expect(off).toContain("switched off at the moment");
  });

  it("names the sources' own prices only while none is paused, and leaves the reason to /account/data", async () => {
    expect(words(await html())).toContain("sources that let us pass them on");
    mocks.paused.mockReturnValue({ reason: PAUSE });
    const paused = words(await html());
    expect(paused).not.toContain("sources that let us pass them on");
    expect(paused).not.toContain(PAUSE);
    expect(mocks.paused).toHaveBeenCalledWith("member-api");
  });

  it("says so when a key would read nothing at all", async () => {
    vi.stubEnv("DATA_API_READS", "");
    mocks.paused.mockReturnValue({ reason: PAUSE });
    expect(words(await html())).toContain("Nothing just now.");
  });
});

it("is made for each request and kept out of search", () => {
  expect(dynamic).toBe("force-dynamic");
  expect(metadata.robots).toEqual({ index: false, follow: false });
});
