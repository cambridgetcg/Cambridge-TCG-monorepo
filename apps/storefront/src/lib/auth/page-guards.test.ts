// Next.js can render a page without re-running its layout, so a role check
// in the layout alone leaves the page open to any signed-in visitor. These
// tests call each page directly, as if its layout never ran, and expect it to
// refuse before it reads anything.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  read: vi.fn<(...query: unknown[]) => Promise<unknown>>(async () => Object.assign([], { count: 0 })),
  redirect: vi.fn((to: string) => { throw Object.assign(new Error("NEXT_REDIRECT"), { digest: `NEXT_REDIRECT;replace;${to};307;` }); }),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), redirect: mocks.redirect }));
// Both databases are opened with createDb, so this sees their queries.
vi.mock("@cambridge-tcg/db", async (original) => ({
  ...(await original<object>()),
  createDb: () => ({
    client: Object.assign((...sql: unknown[]) => mocks.read(...sql), { unsafe: mocks.read, begin: mocks.read, json: (value: unknown) => value }),
    db: {},
    close: async () => {},
  }),
}));

// The card reads behind the wholesale catalogue use pg instead.
vi.mock("pg", () => {
  class Connection { query = mocks.read; connect = mocks.read; on() { return this; } end = async () => {}; }
  return { Pool: Connection, Client: Connection, default: { Pool: Connection, Client: Connection } };
});

type Args = { params: Promise<Record<string, string>>; searchParams: Promise<Record<string, string>> };
type PageModule = { default: (args: Args) => unknown; generateMetadata?: (args: Args) => unknown };

// A client page ships no data of its own; it asks /api/admin/*, which checks
// the role on every call. Only server pages are called here.
const APP = join(process.cwd(), "src/app");
const serverPages = (area: string) =>
  readdirSync(join(APP, area), { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith("page.tsx"))
    .filter((path) => !/^\s*["']use client["']/m.test(readFileSync(join(APP, area, path), "utf8")))
    .sort()
    .map((path): [string, () => Promise<PageModule>] => [`${area}/${path}`, () => import(/* @vite-ignore */ join(APP, area, path))]);
const ADMIN = serverPages("admin");
const WHOLESALE = serverPages("account/b2b");
const args = (): Args => ({
  params: Promise.resolve({ id: "00000000-0000-4000-8000-000000000001", sku: "OP01-001" }),
  searchParams: Promise.resolve({}),
});
const session = (role: string | null) => mocks.auth.mockResolvedValue(role ? { user: { id: "u-1", email: "someone@example.test", role } } : null);

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", mocks.read);
});

async function refuses(load: () => Promise<PageModule>, role: string | null, to: string) {
  session(role);
  const page = await load();
  mocks.read.mockClear();
  await expect((async () => page.default(args()))()).rejects.toThrow("NEXT_REDIRECT");
  expect(mocks.redirect).toHaveBeenLastCalledWith(to);
  // A title may be drawn for anyone while it only repeats the URL; it may not read.
  await (async () => page.generateMetadata?.(args()))().catch(() => {});
  expect(mocks.read).not.toHaveBeenCalled();
}

it("sees a page's reads, so that none below means none", async () => {
  session("admin");
  const page: PageModule = await import("@/app/admin/ops/orders/page");
  await (async () => page.default(args()))().catch(() => {});
  expect(mocks.redirect).not.toHaveBeenCalled();
  expect(mocks.read).toHaveBeenCalled();
});

describe("admin server pages refuse without their layout", () => {
  it("finds the pages", () => expect(ADMIN.length).toBeGreaterThanOrEqual(29));
  it.each(ADMIN)("%s", async (_path, load) => {
    await refuses(load, null, "/login");
    await refuses(load, "user", "/");
    await refuses(load, "wholesale", "/");
  }, 30_000);
});

describe("wholesale account pages refuse without their layout", () => {
  it("finds the pages", () => expect(WHOLESALE.length).toBeGreaterThanOrEqual(7));
  it.each(WHOLESALE)("%s", async (_path, load) => {
    await refuses(load, null, "/login");
    await refuses(load, "user", "/account");
  }, 30_000);
});
