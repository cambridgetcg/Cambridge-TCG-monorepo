import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { redeployFromMain } from "./_actions";

vi.mock("@/lib/admin/auth", () => ({ requireAdmin: async () => ({ id: "operator", email: "operator@example.test", role: "admin" }) }));
vi.mock("@/lib/admin/audit", () => ({ logAdminAction: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const fetched = vi.fn();
beforeEach(() => {
  vi.stubEnv("GITHUB_TOKEN", "test");
  vi.stubEnv("VERCEL_TOKEN", "test");
  vi.stubGlobal("fetch", fetched.mockReset().mockImplementation(async () => Response.json({ object: { sha: "abc123" }, id: "dpl_1", url: "x.vercel.app" })));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("redeployFromMain", () => {
  it("refuses the frozen wholesale app, says why, and calls nothing", async () => {
    expect(await redeployFromMain({ projectKey: "wholesale" })).toEqual({
      ok: false, code: "validation", error: expect.stringContaining("frozen on purpose since 2026-10-11"),
    });
    expect(fetched).not.toHaveBeenCalled();
  });

  it("still redeploys the storefront", async () => {
    expect(await redeployFromMain({ projectKey: "storefront" })).toMatchObject({ ok: true, data: { sha: "abc123" } });
    expect(JSON.parse(fetched.mock.calls.at(-1)![1].body)).toMatchObject({ name: "cambridgetcg-storefront", target: "production" });
  });
});
