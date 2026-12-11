import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  syncSession: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/data-api/billing", () => ({
  syncDataApiCheckoutSession: mocks.syncSession,
}));

import { POST } from "./route";

function req(body = '{"sessionId":"cs_test_1234567890"}', options: { origin?: string | null; contentType?: string } = {}): Request {
  const headers = new Headers({
    "content-type": options.contentType ?? "application/json",
    "sec-fetch-site": "same-origin",
  });
  const origin = options.origin === undefined ? "https://cambridgetcg.com" : options.origin;
  if (origin !== null) headers.set("origin", origin);
  return new Request("https://cambridgetcg.com/api/data-api/sync", { method: "POST", headers, body });
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({ user: { id: "user-1" } });
  mocks.syncSession.mockResolvedValue({ ok: true, synced: true, planId: "pro", status: "active" });
});

describe("POST /api/data-api/sync", () => {
  it("enforces same-origin and strict JSON body before authentication", async () => {
    expect((await POST(req(undefined, { origin: "https://evil.example" }))).status).toBe(403);
    expect((await POST(req(undefined, { origin: null }))).status).toBe(403);
    expect((await POST(req(undefined, { contentType: "text/plain" }))).status).toBe(400);
    for (const bad of ["{}", '{"sessionId":""}', '{"sessionId":"cs_test_12345678","extra":1}', "not-json"]) {
      expect((await POST(req(bad))).status).toBe(400);
    }
    expect(mocks.auth).not.toHaveBeenCalled();
  });

  it("returns 401 when unauthenticated", async () => {
    mocks.auth.mockResolvedValueOnce(null);
    const res = await POST(req());
    expect(res.status).toBe(401);
    expect(mocks.syncSession).not.toHaveBeenCalled();
  });

  it("returns 200 with synced plan payload when checkout session verifies", async () => {
    const res = await POST(req());
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");
    await expect(res.json()).resolves.toEqual({ ok: true, synced: true, planId: "pro", status: "active" });
    expect(mocks.syncSession).toHaveBeenCalledWith("user-1", "cs_test_1234567890");
  });

  it("propagates ownership and mode errors from syncDataApiCheckoutSession", async () => {
    mocks.syncSession.mockResolvedValueOnce({
      ok: false,
      code: "session_not_owned",
      message: "This Checkout Session does not belong to your account.",
      status: 403,
    });
    const res = await POST(req());
    expect(res.status).toBe(403);
    await expect(res.json()).resolves.toMatchObject({ error: { code: "session_not_owned" } });
  });
});
