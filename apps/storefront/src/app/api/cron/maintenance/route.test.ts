import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The sweeps themselves are not run here: the settled results are given.
const never = vi.hoisted(() => () => new Promise<never>(() => {}));
const inserts = vi.hoisted(() => [] as unknown[][]);
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({
  query: (sql: string, params: unknown[] = []) => {
    if (sql.startsWith("INSERT INTO ops_job_outcomes")) inserts.push(params);
    return /ops_job_outcomes/.test(sql) ? Promise.resolve({ rows: [] }) : never();
  },
  transaction: never,
}));
import { GET } from "./route";

const SWEEPS = 38;
async function run(hour: number, settled: Record<number, PromiseSettledResult<unknown>> = {}) {
  vi.setSystemTime(new Date(Date.UTC(2026, 10, 25, hour, 5)));
  // A value every log line can read: no counts, no lists of failures.
  const value = new Proxy({ ok: true, skipped: true }, { get: (target, key) => key === "then" ? undefined : Reflect.get(target, key) ?? (/failures|errors/i.test(String(key)) ? [] : 0) });
  vi.spyOn(Promise, "allSettled").mockImplementationOnce((async (sweeps: Iterable<unknown>) => {
    const list = [...sweeps];
    for (const sweep of list) Promise.resolve(sweep).catch(() => undefined);
    expect(list).toHaveLength(SWEEPS);
    return list.map((_, index) => settled[index] ?? { status: "fulfilled", value });
  }) as typeof Promise.allSettled);
  const response = await GET(new Request("https://cambridgetcg.example/api/cron/maintenance", { headers: { authorization: "Bearer test-cron-secret" } }));
  return { status: response.status, body: await response.json(), recorded: inserts.splice(0).map(params => [params[3], params[4], JSON.parse(params[5] as string)]) };
}
const rejected = { status: "rejected", reason: new Error("connect ECONNREFUSED person@example.test") } as const;

beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.stubEnv("CRON_SECRET", "test-cron-secret"); vi.spyOn(console, "error").mockImplementation(() => undefined); vi.spyOn(console, "log").mockImplementation(() => undefined); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe("the minute cron", () => {
  it("answers 200 and records nothing when every sweep was fulfilled", async () => {
    expect(await run(1)).toMatchObject({ status: 200, recorded: [] });
  });

  it("answers 500 and names each rejected sweep, whichever it is, and no word of its error", async () => {
    for (let index = 0; index < SWEEPS; index++) {
      const { status, body, recorded } = await run(2 + index, { [index]: rejected });
      expect([index, status, recorded.length, Object.keys((recorded[0]?.[2] as { rejected?: object })?.rejected ?? {}).length]).toEqual([index, 500, 1, 1]);
      expect(JSON.stringify([body, recorded])).not.toContain("example.test");
    }
  });

  const PAYOUTS = 2, RECONCILER = 29;
  const fulfilled = (value: object) => ({ status: "fulfilled", value }) as const;

  it("records the Stripe check as failed when a list could not be read, and still reports what the others brought in", async () => {
    const value = { ranInWindow: true, fetched: 0, newlyIngested: 0, statusChanged: 0, failures: 1, failedLists: ["disputes"], refundsFetched: 3, refundsNewlyIngested: 2 };
    const { status, body, recorded } = await run(50, { [RECONCILER]: fulfilled(value) });
    expect(status).toBe(500);
    expect(body.chargebackReconciler).toEqual({ status: "rejected", ...value });
    expect(recorded).toEqual([[500, "unavailable:sweep-rejected", { rejected: { chargebackReconciler: true } }]]);
    expect(await run(51, { [RECONCILER]: fulfilled({ ...value, failures: 0, failedLists: [] }) })).toMatchObject({ status: 200, recorded: [], body: { chargebackReconciler: { status: "fulfilled" } } });
  });

  it("records the payout sweep as failed when the failure is ours, not when it is one seller's, and logs each once an hour", async () => {
    const value = { tradesPaid: 1, auctionsPaid: 0, tradeFailures: [{ id: "t1", error: "account closed" }], auctionFailures: [], throttled: false, stripeFailure: null };
    const quiet = { ...value, tradesPaid: 0 };
    const logged = () => vi.mocked(console.error).mock.calls.filter(([line]) => String(line).startsWith("[cron] payout failure"));
    expect(await run(60, { [PAYOUTS]: fulfilled(value) })).toMatchObject({ status: 200, recorded: [], body: { payouts: { status: "fulfilled", ...value } } });
    vi.mocked(console.log).mockClear();
    await run(60, { [PAYOUTS]: fulfilled(quiet) });
    expect(logged()).toEqual([["[cron] payout failure t1: account closed"]]);
    expect(vi.mocked(console.log).mock.calls.filter(([line]) => String(line).startsWith("[cron] payouts"))).toEqual([]);

    const ours = { ...quiet, tradeFailures: [{ id: "t1", error: "Expired API Key" }], stripeFailure: "authentication" };
    const { status, body, recorded } = await run(60, { [PAYOUTS]: fulfilled(ours) });
    expect([status, body.payouts.status, recorded]).toEqual([500, "rejected", [[500, "unavailable:sweep-rejected", { rejected: { payouts: true } }]]]);
    expect(logged()).toHaveLength(2);
    // The next minute answers 500 too, and adds neither a row nor a line.
    expect(await run(60, { [PAYOUTS]: fulfilled(ours) })).toMatchObject({ status: 500, recorded: [] });
    expect(logged()).toHaveLength(2);
    await run(61, { [PAYOUTS]: fulfilled(ours) });
    expect(logged()).toHaveLength(3);
  });
});
