import { expect, it, vi } from "vitest";
import { lookupCardBySkuAction } from "./_actions";
import { requireAdmin } from "@/lib/admin/auth";

const mocks = vi.hoisted(() => ({ wholesaleDb: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/admin/auth", () => ({ requireAdmin: vi.fn() }));
vi.mock("@/lib/admin/audit", () => ({ logAdminAction: vi.fn() }));
vi.mock("@/lib/admin/db", () => ({ wholesaleDb: mocks.wholesaleDb }));

it("looks up a SKU only for an admin", async () => {
  vi.mocked(requireAdmin).mockResolvedValue(null);
  expect(await lookupCardBySkuAction({ sku: "OP01-001" })).toEqual({ ok: false, error: "Forbidden" });
  expect(mocks.wholesaleDb).not.toHaveBeenCalled();

  vi.mocked(requireAdmin).mockResolvedValue({ id: "operator", email: "operator@example.test", role: "admin" });
  mocks.wholesaleDb.mockReturnValue({ client: async () => [{ sku: "OP01-001" }] });
  expect(await lookupCardBySkuAction({ sku: "OP01-001" })).toEqual({ ok: true, sku: "OP01-001" });
});
