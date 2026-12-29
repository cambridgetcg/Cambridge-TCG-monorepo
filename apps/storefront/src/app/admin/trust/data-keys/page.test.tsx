import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  sfQuery: vi.fn(),
  redirect: vi.fn((to: string) => { throw Object.assign(new Error("NEXT_REDIRECT"), { digest: `NEXT_REDIRECT;replace;${to};307;` }); }),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect, usePathname: () => "/admin/trust/data-keys" }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/admin/db", () => ({ sfQuery: mocks.sfQuery }));
vi.mock("@/lib/db", () => ({ query: vi.fn(), transaction: vi.fn() }));

import Page from "./page";
import { ADMIN_NAV } from "@/components/admin/AdminShell";

const session = (role: string | null) => mocks.auth.mockResolvedValue(role ? { user: { id: "u-1", email: "someone@example.test", role } } : null);
const key = (fields: Record<string, unknown> = {}) => ({
  id: "key-1", name: "Claude Code", key_prefix: "ctcg_member_abcdefg", owner_id: "owner-1", owner_email: "sam@example.test",
  made_on: "2026-12-29", ends_on: "2027-03-29", last_used_on: "2027-01-03", ended_on: null, ended_by: null, works: true, ...fields,
});
async function page(rows: Record<string, unknown>[], search: { q?: string; page?: string } = {}, count = rows.length) {
  mocks.sfQuery.mockResolvedValueOnce({ rows: [{ count }] }).mockResolvedValueOnce({ rows });
  const markup = renderToStaticMarkup(await Page({ searchParams: Promise.resolve(search) }));
  return { markup, text: markup.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ") };
}

beforeEach(() => {
  vi.clearAllMocks();
  session("admin");
});

describe("/admin/trust/data-keys", () => {
  it.each([[null, "/login"], ["user", "/"], ["wholesale", "/"]])("sends a %s session to %s before reading anything", async (role, to) => {
    session(role);
    await expect(Page({ searchParams: Promise.resolve({ q: "sam@example.test" }) })).rejects.toThrow("NEXT_REDIRECT");
    expect(mocks.redirect).toHaveBeenCalledWith(to);
    expect(mocks.sfQuery).not.toHaveBeenCalled();
  });

  it("shows the newest keys, fifty at a time, and never reads a hash", async () => {
    const { markup, text } = await page([key()], {}, 120);
    for (const words of ["Claude Code", "ctcg_member_abcdefg…", "sam@example.test", "29 December 2026", "29 March 2027", "3 January 2027", "works", "1–50 of 120"]) expect(text).toContain(words);
    expect(markup).toContain('href="/admin/catalog/users/owner-1"');
    expect(markup).toContain('href="/admin/trust/data-keys?page=2"');
    const [[, none], [sql, params]] = mocks.sfQuery.mock.calls as [string, unknown[]][];
    expect([none, params]).toEqual([[""], [""]]);
    expect(sql).toMatch(/ORDER BY k\.created_at DESC, k\.id DESC\s+LIMIT 50 OFFSET 0$/);
    expect(JSON.stringify(mocks.sfQuery.mock.calls)).not.toMatch(/key_hash|k\.\*/);
    expect(mocks.sfQuery).toHaveBeenCalledTimes(2);
  });

  // Right after the key: further on, a phone doesn't show it.
  it("says next to each key what became of it, and offers there to end one that works", async () => {
    const state = async (fields: Record<string, unknown>) => {
      const { markup, text } = await page([key({ works: false, last_used_on: null, ...fields })]);
      expect(markup).not.toContain("<button type=\"button\"");
      return /abcdefg… (.*?) sam@example\.test/.exec(text)![1];
    };
    expect(await state({ ended_on: "2026-12-30", ended_by: "owner" })).toBe("ended by its owner, 30 December 2026");
    expect(await state({ ended_on: "2026-12-30", ended_by: "holder" })).toBe("ended by whoever held it, 30 December 2026");
    expect(await state({ ended_on: "2026-12-30", ended_by: "staff" })).toBe("ended by staff, 30 December 2026");
    expect(await state({ ended_on: "2026-12-30", ended_by: null })).toBe("ended 30 December 2026");
    expect(await state({})).toBe("reached its end date");
    const { markup, text } = await page([key()]);
    expect(text).toContain("abcdefg… works End sam@example.test");
    expect(markup).toMatch(/<button type="button" aria-label="End “Claude Code”"[^>]*>End<\/button>/);
  });

  it("looks for an email or a key's first characters, and for no more of a key than that", async () => {
    await page([], { q: " Sam@Example.test " });
    expect(mocks.sfQuery.mock.calls.map(([, params]) => params)).toEqual([["Sam@Example.test"], ["Sam@Example.test"]]);
    mocks.sfQuery.mockClear();
    const whole = `ctcg_member_${"aB3-_".repeat(8)}xyz`;
    const { markup, text } = await page([], { q: whole });
    expect(mocks.sfQuery.mock.calls.map(([, params]) => params)).toEqual([["ctcg_member_aB3-_aB"], ["ctcg_member_aB3-_aB"]]);
    expect(markup).not.toContain("ctcg_member_aB3-_aB3");
    expect(text).toContain("No key has that owner or those first characters.");
  });

  it("keeps the search from page to page, and stops at the last", async () => {
    const { markup } = await page([key()], { q: "sam@example.test", page: "99" }, 120);
    expect(mocks.sfQuery.mock.lastCall![0]).toMatch(/LIMIT 50 OFFSET 100$/);
    expect(markup).toContain('href="/admin/trust/data-keys?q=sam%40example.test&amp;page=2"');
  });

  it("brings the admin ground and bar, and is in its menu", async () => {
    const { markup } = await page([]);
    expect(markup).toMatch(/^<main class="min-h-screen bg-neutral-950 text-white">/);
    const bar = /<nav class="([^"]*)">([\s\S]*?)<\/nav>/.exec(markup)!;
    expect(bar[1]).not.toMatch(/sticky/);
    expect(bar[2]!.match(/amber-300[^>]*>[^<]*/g)).toEqual([expect.stringMatching(/>Data keys$/)]);
    expect(ADMIN_NAV).toContainEqual({ href: "/admin/trust/data-keys", label: "Data keys", group: "ops" });
  });
});
