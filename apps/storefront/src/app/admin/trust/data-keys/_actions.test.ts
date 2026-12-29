import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ requireAdmin: vi.fn(), query: vi.fn(), tx: vi.fn(), transaction: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("@/lib/admin/auth", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/lib/db", () => ({ query: mocks.query, transaction: mocks.transaction }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

import { adminEndDataKey } from "./_actions";

const KEY = { id: "10000000-0000-4000-8000-000000000001", owner_id: "20000000-0000-4000-8000-000000000002" };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.requireAdmin.mockResolvedValue({ id: "staff-1", email: "staff@example.test", role: "admin" });
  mocks.transaction.mockImplementation((work: (tx: unknown) => unknown) => work(mocks.tx));
  mocks.tx.mockResolvedValue({ rows: [{ id: KEY.id }] });
});

// What this does to real rows is in data-keys.integration.test.tsx.
describe("adminEndDataKey", () => {
  it("ends the key and writes the staff log in one transaction", async () => {
    expect(await adminEndDataKey({ ...KEY, reason: "posted in a forum" })).toMatchObject({ ok: true });
    expect(mocks.transaction).toHaveBeenCalledTimes(1);
    expect(mocks.query).not.toHaveBeenCalled();
    const [[end, ofKey], [log, entry]] = mocks.tx.mock.calls as [string, unknown[]][];
    expect(end).toMatch(/^UPDATE member_data_keys\s/);
    expect(ofKey).toEqual([KEY.id, KEY.owner_id]);
    expect(log).toMatch(/^INSERT INTO admin_actions_log\s/);
    expect(entry).toEqual(expect.arrayContaining(["staff-1", "staff@example.test", KEY.owner_id, "member_data_key", KEY.id, "member_data_key.end", "posted in a forum"]));
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin/trust/data-keys");
  });

  it("needs a reason and an admin before it touches the database", async () => {
    for (const reason of ["", "  \n "]) expect(await adminEndDataKey({ ...KEY, reason })).toEqual({ ok: false, error: "Reason required.", code: "validation" });
    mocks.requireAdmin.mockResolvedValue(null);
    expect(await adminEndDataKey({ ...KEY, reason: "posted in a forum" })).toMatchObject({ ok: false, code: "unauthorized" });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("refuses a key that no longer works, and logs nothing", async () => {
    mocks.tx.mockResolvedValue({ rows: [] });
    expect(await adminEndDataKey({ ...KEY, reason: "too late" })).toEqual({ ok: false, error: "Key not found, or it no longer works.", code: "validation" });
    expect(mocks.tx).toHaveBeenCalledTimes(1);
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});
