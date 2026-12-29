import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ requireAdmin: vi.fn(), sfQuery: vi.fn(), logAdminAction: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("@/lib/admin/auth", () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock("@/lib/admin/db", () => ({ sfQuery: mocks.sfQuery }));
vi.mock("@/lib/admin/audit", () => ({ logAdminAction: mocks.logAdminAction }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

import { adminEndDataKey } from "./_actions";

const KEY = { id: "10000000-0000-4000-8000-000000000001", owner_id: "20000000-0000-4000-8000-000000000002" };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireAdmin.mockResolvedValue({ id: "staff-1", email: "staff@example.test", role: "admin" });
  mocks.sfQuery.mockResolvedValue({ rows: [{ id: KEY.id }] });
});

// What the statement does to real rows is in data-keys.integration.test.tsx.
describe("adminEndDataKey", () => {
  it("ends the key as staff, and puts the reason in the staff log only", async () => {
    expect(await adminEndDataKey({ ...KEY, reason: "posted in a forum" })).toEqual({ ok: true, data: { id: KEY.id, action: "end_key" } });
    expect(mocks.sfQuery).toHaveBeenCalledTimes(1);
    const [sql, params] = mocks.sfQuery.mock.calls[0]!;
    expect(sql).toMatch(/^UPDATE member_data_keys\s+SET revoked_at = NOW\(\),\s+ended_by = 'staff'\s+WHERE/);
    expect(params).toEqual([KEY.id, KEY.owner_id]);
    expect(mocks.logAdminAction).toHaveBeenCalledWith(expect.objectContaining({
      action: "member_data_key.end", targetKind: "member_data_key", targetId: KEY.id, targetUserId: KEY.owner_id, reason: "posted in a forum",
    }));
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin/trust/data-keys");
  });

  it("needs a reason and an admin before it touches the database", async () => {
    for (const reason of ["", "  \n "]) expect(await adminEndDataKey({ ...KEY, reason })).toEqual({ ok: false, error: "Reason required.", code: "validation" });
    mocks.requireAdmin.mockResolvedValue(null);
    expect(await adminEndDataKey({ ...KEY, reason: "posted in a forum" })).toMatchObject({ ok: false, code: "unauthorized" });
    expect(mocks.sfQuery).not.toHaveBeenCalled();
    expect(mocks.logAdminAction).not.toHaveBeenCalled();
  });

  it("refuses a key that no longer works, and logs nothing", async () => {
    mocks.sfQuery.mockResolvedValue({ rows: [] });
    expect(await adminEndDataKey({ ...KEY, reason: "too late" })).toEqual({ ok: false, error: "Key not found, or it no longer works.", code: "validation" });
    expect(mocks.logAdminAction).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});
