import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MemberKeySummary } from "@/lib/datafeed/member-keys";
import { DATA_OPERATION_PATH } from "@/lib/datafeed/data-operation-contracts";
import { DATA_MCP_PATH, DATA_MCP_VERSION } from "@/lib/agents/data-mcp-contract";
import { entitlementFor } from "@/lib/data-api/plans";

vi.mock("server-only", () => ({}));

const mocks = vi.hoisted(() => ({
  actor: vi.fn(),
  listMemberKeys: vi.fn(),
  pausedPriceUse: vi.fn(),
  readAccountEntitlement: vi.fn(),
  readAccountMonthlyUsage: vi.fn(),
  redirect: vi.fn((target: string) => {
    throw new Error(`REDIRECT:${target}`);
  }),
}));

vi.mock("@/lib/prices/member-access", () => ({ getMemberSessionActor: mocks.actor }));
vi.mock("@/lib/datafeed/member-keys", () => ({ listMemberKeys: mocks.listMemberKeys }));
vi.mock("@/lib/data-api/entitlements", () => ({
  readAccountEntitlement: mocks.readAccountEntitlement,
  readAccountMonthlyUsage: mocks.readAccountMonthlyUsage,
}));
vi.mock("@cambridge-tcg/data-ingest/member-prices", () => ({
  pausedPriceUse: mocks.pausedPriceUse,
}));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

import MemberDataPage from "./page";
import { MemberDataClient } from "./_client";

const sampleKeys: MemberKeySummary[] = [
  {
    id: "mk-active",
    name: "One Piece MCP",
    keyPrefix: "ctcg_mp_abcd",
    scope: "price-read",
    createdAt: "2026-10-01T00:00:00.000Z",
    expiresAt: "2099-01-01T00:00:00.000Z",
    revokedAt: null,
  },
  {
    id: "mk-expired",
    name: "Old notebook",
    keyPrefix: "ctcg_mp_expd",
    scope: "price-read",
    createdAt: "2024-01-01T00:00:00.000Z",
    expiresAt: "2024-04-01T00:00:00.000Z",
    revokedAt: null,
  },
  {
    id: "mk-revoked",
    name: "Rotated laptop",
    keyPrefix: "ctcg_mp_revk",
    scope: "price-read",
    createdAt: "2026-09-01T00:00:00.000Z",
    expiresAt: "2099-01-01T00:00:00.000Z",
    revokedAt: "2026-09-15T00:00:00.000Z",
  },
];

beforeEach(() => {
  vi.resetAllMocks();
  mocks.actor.mockResolvedValue({ userId: "member-1" });
  mocks.listMemberKeys.mockResolvedValue(sampleKeys);
  mocks.pausedPriceUse.mockReturnValue(undefined);
  mocks.readAccountEntitlement.mockResolvedValue({
    status: "ok",
    entitlement: entitlementFor("free", { includeBetaFeatures: true }),
    entitlingSubscriptions: 0,
  });
  mocks.readAccountMonthlyUsage.mockResolvedValue({
    status: "ok",
    monthStart: "2026-12-01",
    used: 420,
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("/account/data member data console", () => {
  it("redirects unauthenticated visitors back to login with return path", async () => {
    mocks.actor.mockResolvedValue(null);
    await expect(MemberDataPage()).rejects.toThrow("REDIRECT:/login?return=%2Faccount%2Fdata");
    expect(mocks.listMemberKeys).not.toHaveBeenCalled();
  });

  it("degrades honestly when member key storage is unavailable", async () => {
    mocks.listMemberKeys.mockRejectedValue(new Error("private db error"));
    const html = renderToStaticMarkup(await MemberDataPage());
    expect(html).toContain("Member key management is unavailable");
    expect(html).not.toContain("private db error");
  });

  it("surfaces Data Operations, Data MCP, Member Feed, realm separation, and session exports when unpaused", async () => {
    const html = renderToStaticMarkup(await MemberDataPage());

    expect(html).toContain(DATA_OPERATION_PATH);
    expect(html).toContain(DATA_MCP_PATH);
    expect(html).toContain(DATA_MCP_VERSION);
    expect(html).toContain("/api/v1/member-prices");
    expect(html).toContain('href="/account/agents"');
    expect(html).toContain("Agent keys and wholesale keys cannot read member prices");
    expect(html).toContain("$CTCG_MEMBER_TOKEN");
    expect(html).toContain("/api/account/prices/export?format=csv");
    expect(html).toContain("/api/account/prices/export?format=ndjson");
    expect(html).not.toContain("format=bundle");
    expect(html).not.toContain("dist/data.js");
    expect(html).toContain("Data Operations");
    expect(html).toContain(`Data MCP (${DATA_MCP_VERSION})`);
    expect(html).toContain("Member Feed");
  });

  it("honors pausedPriceUse by showing the pause reason and hiding direct export links", async () => {
    mocks.pausedPriceUse.mockReturnValue({
      reason: "Cardmarket prices are shown on our pages and paused in API downloads.",
    });
    const html = renderToStaticMarkup(await MemberDataPage());

    expect(html).toContain("Member price API and downloads are paused");
    expect(html).toContain("Cardmarket prices are shown on our pages and paused in API downloads.");
    expect(html).not.toContain('href="/api/account/prices/export?format=csv"');
    expect(html).not.toContain('href="/api/account/prices/export?format=ndjson"');
    expect(html).toContain("Your keys are unchanged and can still be created and revoked here.");
  });

  it("distinguishes active, expired, and revoked member keys clearly", () => {
    const html = renderToStaticMarkup(
      <MemberDataClient initialKeys={sampleKeys} renderedAtIso="2026-12-08T14:00:00.000Z" />,
    );
    expect(html).toContain("1 of 5 active keys");
    expect(html).toContain("One Piece MCP");
    expect(html).toContain("Not revoked");
    expect(html).toContain("Expired");
    expect(html).toContain("Revoked");
  });

  it("shows plan usage, three-tier comparison, standard MCP client config tab, and derived CSV/NDJSON exports when DATA_API_READS=on", async () => {
    vi.stubEnv("DATA_API_READS", "on");
    const html = renderToStaticMarkup(await MemberDataPage());

    expect(html).toContain("420 / 50,000");
    expect(html).toContain("Free Beta · paid checkout not yet open");
    expect(html).toContain("Free Beta · daily CSV/NDJSON export open");
    expect(html).toContain("Pro");
    expect(html).toContain("£15/mo");
    expect(html).toContain("£150/yr");
    expect(html).toContain("Builder");
    expect(html).toContain("£49/mo");
    expect(html).toContain("£490/yr");
    expect(html).toContain("Claude / Cursor / Codex (MCP)");
    expect(html).toContain("Derived REST &amp; CSV");
    expect(html).toContain('href="/api/account/market/export?format=csv"');
    expect(html).toContain('href="/api/account/market/export?format=ndjson"');
    expect(html).toContain('href="/market/pulse"');
  });

  it("hides derived snapshot download links while DATA_API_READS is off", async () => {
    vi.stubEnv("DATA_API_READS", "");
    const html = renderToStaticMarkup(await MemberDataPage());

    expect(html).toContain("Derived market API routes and snapshot downloads are staged");
    expect(html).not.toContain('href="/api/account/market/export?format=csv"');
  });
});
