import type { PrismaClient } from "@prisma/client";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("~/db.server", () => ({
  default: {},
  db: {},
  databaseSchema: "rewards",
}));

import { acquireCronLock, cleanupExpiredLocks, verifyCronAuth } from "~/lib/cron.server";

describe("verifyCronAuth", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("accepts the exact Bearer CRON_SECRET and refuses mismatches or missing config", () => {
    vi.stubEnv("CRON_SECRET", "top-secret-value");

    expect(verifyCronAuth(new Request("https://rewards.test/api/cron/payouts", { headers: { Authorization: "Bearer top-secret-value" } }))).toBe(true);
    expect(verifyCronAuth(new Request("https://rewards.test/api/cron/payouts", { headers: { Authorization: "Bearer wrong-secret-val" } }))).toBe(false);
    expect(verifyCronAuth(new Request("https://rewards.test/api/cron/payouts", { headers: { Authorization: "top-secret-value" } }))).toBe(false);
    expect(verifyCronAuth(new Request("https://rewards.test/api/cron/payouts"))).toBe(false);

    vi.stubEnv("CRON_SECRET", "");
    expect(verifyCronAuth(new Request("https://rewards.test/api/cron/payouts", { headers: { Authorization: "Bearer " } }))).toBe(false);
  });
});

describe("acquireCronLock (DB-clock atomic upsert)", () => {
  it("acquires the lock via Postgres UTC clock SQL and returns lockId", async () => {
    const queryRaw = vi.fn(async (strings: TemplateStringsArray) => {
      const sql = strings.join(" ");
      expect(sql).toContain("ON CONFLICT (job_name) DO UPDATE");
      expect(sql).toContain("now() AT TIME ZONE 'UTC'");
      return [{ id: "lock-1" }];
    });
    const db = { $queryRaw: queryRaw, cronLock: { findUnique: vi.fn() } } as unknown as PrismaClient;

    const result = await acquireCronLock("payouts", 15, db);
    expect(result.acquired).toBe(true);
    expect(result.lockId).toMatch(/^[0-9a-f-]{36}$/);
    expect(queryRaw).toHaveBeenCalledTimes(1);
  });

  it("returns existingLock when another instance holds an unexpired lock", async () => {
    const lockedAt = new Date("2026-12-09T10:00:00Z");
    const expiresAt = new Date("2026-12-09T10:15:00Z");
    const db = {
      $queryRaw: vi.fn(async () => []),
      cronLock: {
        findUnique: vi.fn(async () => ({ lockedAt, instanceId: "other-instance", expiresAt })),
      },
    } as unknown as PrismaClient;

    const result = await acquireCronLock("payouts", 15, db);
    expect(result).toEqual({
      acquired: false,
      existingLock: { lockedAt, instanceId: "other-instance", expiresAt },
    });
  });

  it("retries once when a lock is released between upsert and read", async () => {
    const queryRaw = vi.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([{ id: "lock-2" }]);
    const findUnique = vi.fn().mockResolvedValueOnce(null);
    const db = { $queryRaw: queryRaw, cronLock: { findUnique } } as unknown as PrismaClient;

    const result = await acquireCronLock("tiers", 10, db);
    expect(result.acquired).toBe(true);
    expect(queryRaw).toHaveBeenCalledTimes(2);
    expect(findUnique).toHaveBeenCalledTimes(1);
  });

  it("throws a clear wrapped error when the database cannot be reached", async () => {
    const cause = new Error("connection refused");
    const db = { $queryRaw: vi.fn().mockRejectedValue(cause), cronLock: { findUnique: vi.fn() } } as unknown as PrismaClient;

    await expect(acquireCronLock("housekeeping", 15, db)).rejects.toThrow("[cron] Could not take the lock for housekeeping");
  });
});

describe("cleanupExpiredLocks", () => {
  it("deletes expired locks using Postgres UTC clock", async () => {
    const executeRaw = vi.fn(async (strings: TemplateStringsArray) => {
      const sql = strings.join(" ");
      expect(sql).toContain("expires_at < now() AT TIME ZONE 'UTC'");
      return 2;
    });
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const db = { $executeRaw: executeRaw } as unknown as PrismaClient;

    await expect(cleanupExpiredLocks(db)).resolves.toBe(2);
    expect(executeRaw).toHaveBeenCalledTimes(1);
    log.mockRestore();
  });
});
