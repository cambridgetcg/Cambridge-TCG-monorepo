import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Pool } from "pg";

// Same explicit opt-in as the other integration tests: one disposable
// loopback database, never DATABASE_URL. Only the games read has its tables.
// The coverage read fails, which leaves its connection open in the pool.
const localUrl = process.env.MEMBER_PRICE_TEST_DATABASE_URL;
const watcher = localUrl ? new Pool({ connectionString: localUrl, max: 1, application_name: "pools-test-watcher" }) : null;
const schema = `wholesale_pools_test_${process.pid}`;
const REQUEST_CONTEXT = Symbol.for("@vercel/request-context");

async function connections(name: string): Promise<number> {
  const { rows } = await watcher!.query("SELECT count(*)::int AS n FROM pg_stat_activity WHERE application_name = $1", [name]);
  return rows[0].n;
}

async function openBothPools(search = "") {
  const url = `${localUrl}?${search}options=${encodeURIComponent(`-c search_path=${schema}`)}`;
  vi.stubEnv("WHOLESALE_DATABASE_URL", url);
  vi.stubEnv("WHOLESALE_COVERAGE_DATABASE_URL", url);
  vi.resetModules();
  const source = await import("../db-source");
  expect(await source.dbFetchGames()).toEqual([]);
  await expect(source.dbFetchAggregatorCoverage({})).rejects.toThrow(/does not exist/);
}

afterEach(() => {
  vi.unstubAllEnvs();
  Reflect.deleteProperty(globalThis, REQUEST_CONTEXT);
});
afterAll(() => watcher?.end());

describe.skipIf(!localUrl)("the wholesale pools (explicit loopback DB only)", () => {
  beforeAll(async () => {
    const { hostname, pathname, search } = new URL(localUrl!);
    if (!["127.0.0.1", "[::1]"].includes(hostname) || !pathname.includes("test") || search) throw new Error("Explicit disposable local test database required");
    await watcher!.query(`CREATE SCHEMA ${schema};
      CREATE TABLE ${schema}.games (id int PRIMARY KEY, code text, name text, slug text, image_url text, active boolean, sort_order int);
      CREATE TABLE ${schema}.cards (id int, game_id int, sku text, name text, rarity text)`);
  });
  afterAll(() => watcher!.query(`DROP SCHEMA ${schema} CASCADE`));

  it("name themselves, and on Vercel hold the instance until their idle connections close", async () => {
    const held: Promise<unknown>[] = [];
    vi.stubEnv("VERCEL_URL", "example.vercel.app");
    vi.stubEnv("VERCEL_REGION", "iad1");
    Reflect.set(globalThis, REQUEST_CONTEXT, { get: () => ({ waitUntil: (promise: Promise<unknown>) => held.push(promise) }) });

    await openBothPools();
    expect(await connections("ctcg-wholesale-read")).toBe(1);
    expect(await connections("ctcg-coverage")).toBe(1);
    expect(held).toHaveLength(2);

    await Promise.all(held);
    await vi.waitFor(async () => {
      expect(await connections("ctcg-wholesale-read")).toBe(0);
      expect(await connections("ctcg-coverage")).toBe(0);
    }, { timeout: 1_000 });
  }, 15_000);

  it("let a name in the URL win, wherever sslmode sits", async () => {
    await openBothPools("sslmode=require&application_name=named-in-url&");
    expect(await connections("named-in-url")).toBe(2);
  }, 15_000);
});
