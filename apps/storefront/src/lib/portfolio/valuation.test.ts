import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/db", () => ({ query: mocks.query }));

import { runValuationSnapshotSweep } from "./valuation";

beforeEach(() => {
  mocks.query.mockReset();
  mocks.query.mockImplementation(async (sql: string) => {
    if (sql.includes("SELECT DISTINCT user_id")) return { rows: [{ user_id: "u1" }, { user_id: "u2" }] };
    if (sql.includes("INSERT INTO portfolio_snapshots")) return { rows: [{ snapshot_date: "2026-12-22" }] };
    return { rows: [] };
  });
});

const inserts = () => mocks.query.mock.calls.filter(([sql]) => sql.includes("INSERT INTO portfolio_snapshots")).length;

describe("the portfolio snapshot sweep", () => {
  it("runs in one minute of every hour, however often the cron calls it", async () => {
    const ranAt: string[] = [];
    for (let minute = 0; minute < 24 * 60; minute++) {
      const now = new Date(Date.UTC(2026, 11, 22, 0, minute, 30));
      const before = mocks.query.mock.calls.length;
      const result = await runValuationSnapshotSweep(now);
      if (mocks.query.mock.calls.length > before) {
        expect(result).toEqual({ ran: 2, skipped: 0 });
        ranAt.push(now.toISOString().slice(11, 16));
      } else {
        expect(result).toEqual({ ran: 0, skipped: 0 });
      }
    }
    expect(ranAt).toEqual(Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, "0")}:53`));
    expect(inserts()).toBe(48);
  });

  it("reads the clock itself when the cron passes nothing", async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2026-12-22T10:52:59Z"));
      await runValuationSnapshotSweep();
      expect(mocks.query).not.toHaveBeenCalled();
      vi.setSystemTime(new Date("2026-12-22T10:53:00Z"));
      await runValuationSnapshotSweep();
      expect(inserts()).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
