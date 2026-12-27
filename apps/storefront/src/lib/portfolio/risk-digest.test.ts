import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  readEntitlement: vi.fn(),
  readRefs: vi.fn(),
  readHist: vi.fn(),
  readIdx: vi.fn(),
  scheduleEmail: vi.fn(),
  sendEmail: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ query: mocks.query }));
vi.mock("@/lib/data-api/entitlements", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/data-api/entitlements")>()),
  readAccountEntitlement: mocks.readEntitlement,
}));
vi.mock("@/lib/data-api/reads", () => ({
  MAX_REFERENCE_SKUS: 250,
  readReferencePrices: mocks.readRefs,
  readReferenceHistory: mocks.readHist,
  readMarketIndices: mocks.readIdx,
}));
vi.mock("@/lib/email/queue", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/email/queue")>()),
  scheduleEmail: mocks.scheduleEmail,
}));
vi.mock("@/lib/email/send", () => ({ sendEmail: mocks.sendEmail }));

import { entitlementFor } from "@/lib/data-api/plans";
import type { QueueRow } from "@/lib/email/queue";
import { handlePortfolioRiskDigest } from "@/lib/email/handlers/portfolio-risk-digest";
import {
  buildPortfolioRiskSummary,
  computeUserPortfolioRiskSummary,
  runPortfolioRiskDigestSweep,
} from "./risk-digest";

const NOW = new Date("2026-12-14T09:00:00.000Z"); // Monday 09:00 UTC

beforeEach(() => {
  vi.resetAllMocks();
  mocks.readEntitlement.mockResolvedValue({
    status: "ok",
    entitlement: entitlementFor("collector"),
    entitlingSubscriptions: 1,
  });
  mocks.sendEmail.mockResolvedValue({ ok: true, messageId: "digest-msg-1" });
});

describe("buildPortfolioRiskSummary", () => {
  it("flags set concentration (>=50%/75%), sharp 7d card drops (>=15%), and 30d set drawdowns (>=10%)", () => {
    const summary = buildPortfolioRiskSummary({
      holdings: [
        { sku: "op-op01-001-en", cardName: "Luffy Leader", setCode: "op01", quantity: 3 },
        { sku: "op-op01-002-en", cardName: "Zoro SR", setCode: "op01", quantity: 1 },
        { sku: "op-op02-004-en", cardName: "Ace SEC", setCode: "op02", quantity: 1 },
      ],
      movers: [
        {
          sku: "op-op01-001-en",
          cardName: "Luffy Leader",
          setCode: "op01",
          quantity: 3,
          latestGbp: 24.0,
          priorGbp: 30.0,
          changePct7d: -20.0,
          asOf: "2026-12-13",
          confidence: "high",
        },
        {
          sku: "op-op02-004-en",
          cardName: "Ace SEC",
          setCode: "op02",
          quantity: 1,
          latestGbp: 45.0,
          priorGbp: 40.0,
          changePct7d: 12.5,
          asOf: "2026-12-13",
          confidence: "medium",
        },
      ],
      setSwings: [
        { game: "one-piece", setCode: "op01", market: "cardmarket", asOf: "2026-12-13", change7d: -4.2, change30d: -13.5 },
      ],
      now: NOW,
    });

    expect(summary.trackedSkus).toBe(3);
    expect(summary.pricedSkus).toBe(2);
    expect(summary.movers[0]!.sku).toBe("op-op01-001-en");
    expect(summary.riskFlags.map((f) => f.kind)).toEqual([
      "set_concentration",
      "price_volatility",
      "set_drawdown",
    ]);
    expect(summary.riskFlags[0]).toMatchObject({
      kind: "set_concentration",
      severity: "watch",
      title: "High concentration in OP01 (80% of tracked copies)",
    });
    expect(summary.riskFlags[2]!.title).toContain("OP01 (cardmarket) index down 13.5% over 30 days");
    expect(summary.riskFlags[2]!.detail).toContain("over the 30 days to 2026-12-13");
    expect(summary.riskFlags[1]!.detail).toContain("derived reference on 2026-12-13");
  });
});

describe("computeUserPortfolioRiskSummary", () => {
  it("computes movers and set index drawdowns from derived reads using IndexChange.changePercent", async () => {
    const queryFn = vi.fn().mockResolvedValueOnce({
      rows: [
        { sku: "op-op01-001-en", card_name: "Luffy", set_code: "op01", quantity: 4 },
      ],
    });
    const readReferencesFn = vi.fn().mockResolvedValueOnce({
      status: "available",
      items: [
        {
          sku: "op-op01-001-en",
          setCode: "op01",
          amount: "16.00",
          asOf: "2026-12-13",
          confidence: "high",
        },
      ],
    });
    const readHistoryFn = vi.fn().mockResolvedValueOnce({
      status: "available",
      items: [
        { sku: "op-op01-001-en", amount: "20.00", asOf: "2026-12-06" },
        { sku: "op-op01-001-en", amount: "16.00", asOf: "2026-12-13" },
      ],
    });
    const readIndicesFn = vi.fn().mockImplementation(async (_actor, _ent, opts) => {
      if (opts.game === "one-piece") {
        return {
          status: "available",
          items: [
            {
              point: { setCode: "op01", market: "cardmarket", asOf: "2026-12-13" },
              changes: {
                d7: { baseAsOf: "2026-12-06", changePercent: "-5.0" },
                d30: { baseAsOf: "2026-11-13", changePercent: "-12.4" },
                d90: null,
              },
            },
          ],
        };
      }
      return { status: "empty", items: [] };
    });

    const summary = await computeUserPortfolioRiskSummary("user-1", entitlementFor("collector"), {
      queryFn: queryFn as never,
      readReferencesFn: readReferencesFn as never,
      readHistoryFn: readHistoryFn as never,
      readIndicesFn: readIndicesFn as never,
      now: () => NOW,
    });

    expect(summary.movers[0]).toMatchObject({
      sku: "op-op01-001-en",
      latestGbp: 16,
      priorGbp: 20,
      changePct7d: -20,
    });
    expect(summary.riskFlags.some((f) => f.kind === "set_drawdown")).toBe(true);
    expect(summary.riskFlags.some((f) => f.kind === "price_volatility")).toBe(true);
    expect(summary.riskFlags.some((f) => f.kind === "set_concentration")).toBe(true);
  });

  it("warns about a set only to someone who holds it in that game", async () => {
    const readIndicesFn = vi.fn().mockImplementation(async (_actor, _ent, opts) => ({
      status: opts.game === "one-piece" ? "available" : "empty",
      items: opts.game === "one-piece" ? [{
        point: { setCode: "st01", market: "tcgplayer", asOf: "2026-12-13" },
        changes: { d7: null, d30: { baseAsOf: "2026-11-13", changePercent: "-12.4" }, d90: null },
      }] : [],
    }));
    const flagsFor = async (sku: string) => (await computeUserPortfolioRiskSummary("user-1", entitlementFor("collector"), {
      queryFn: vi.fn().mockResolvedValue({ rows: [{ sku, card_name: "Card", set_code: "ST01", quantity: 1 }] }) as never,
      readReferencesFn: vi.fn().mockResolvedValue({ status: "empty", items: [] }) as never,
      readIndicesFn: readIndicesFn as never,
      now: () => NOW,
    })).riskFlags.map((flag) => flag.kind);

    expect(await flagsFor("OP-ST01-001-JP-V1L1")).toEqual(["set_drawdown"]);
    expect(await flagsFor("dbf-st01-001-ja")).toEqual([]);
    // A SKU that names no game still counts by its set code.
    expect(await flagsFor("ST01-001-JP")).toEqual(["set_drawdown"]);
  });
});

describe("set checks", () => {
  const summaryFor = (rows: { sku: string; set_code: string | null; quantity: number }[], deps: Record<string, unknown> = {}) =>
    computeUserPortfolioRiskSummary("user-1", entitlementFor("collector"), {
      queryFn: vi.fn().mockResolvedValue({ rows: rows.map((row) => ({ card_name: "Card", ...row })) }) as never,
      readReferencesFn: vi.fn().mockResolvedValue({ status: "empty", items: [] }) as never,
      readIndicesFn: vi.fn().mockResolvedValue({ status: "empty", items: [] }) as never,
      now: () => NOW,
      ...deps,
    });
  const down = (setCode: string) => vi.fn().mockImplementation(async (_actor, _ent, opts) => opts.game === "one-piece"
    ? { status: "available", items: [{ point: { setCode, market: "tcgplayer", asOf: "2026-12-13" }, changes: { d7: null, d30: { baseAsOf: "2026-11-13", changePercent: "-20" }, d90: null } }] }
    : { status: "empty", items: [] }) as never;

  it("read every holding, not only the 50 most held", async () => {
    const rows = ["op01", "op02", "op03", "op04"].flatMap((set) =>
      Array.from({ length: 50 }, (_, i) => ({ sku: `op-${set}-${String(i + 1).padStart(3, "0")}-ja`, set_code: set, quantity: 1 })));
    const summary = await summaryFor(rows, { readIndicesFn: down("op03") });
    expect(summary.trackedSkus).toBe(200);
    expect(summary.riskFlags.map((flag) => flag.title)).toEqual(["OP03 (tcgplayer) index down 20.0% over 30 days"]);
  });

  it("keep games that share a set code apart, and don't call sealed products a set", async () => {
    const shared = await summaryFor([
      { sku: "op-st01-001-ja", set_code: "ST01", quantity: 2 },
      { sku: "dbf-st01-001-ja", set_code: "ST01", quantity: 2 },
      { sku: "op-op05-001-ja", set_code: "OP05", quantity: 1 },
    ]);
    expect(shared.riskFlags).toEqual([]);
    const sealed = await summaryFor([{ sku: "SEALED-OP01-BOX", set_code: "SEALED", quantity: 6 }]);
    expect(sealed.riskFlags).toEqual([]);
  });

  it("take the set from the SKU when the catalogue shelf holds several starter decks", async () => {
    const summary = await summaryFor([{ sku: "ST-ST16-002-JP-VC", set_code: "ST15-20", quantity: 1 }], { readIndicesFn: down("st16") });
    expect(summary.riskFlags.map((flag) => flag.kind)).toEqual(["set_drawdown"]);
  });

  it("say when the indices could not be read, and don't send that as an all-clear", async () => {
    const summary = await summaryFor([{ sku: "op-op01-001-ja", set_code: "OP01", quantity: 1 }], {
      readIndicesFn: vi.fn().mockResolvedValue({ status: "unavailable", items: [] }) as never,
    });
    expect(summary).toMatchObject({ riskFlags: [], setIndicesRead: false });

    mocks.query.mockResolvedValueOnce({ rows: [{ email: "ada@example.test", name: "Ada" }] })
      .mockResolvedValue({ rows: [{ sku: "op-op01-001-ja", card_name: "Card", set_code: "OP01", quantity: 1 }] });
    mocks.readRefs.mockResolvedValue({ status: "empty", items: [] });
    mocks.readIdx.mockResolvedValue({ status: "unavailable", items: [] });
    const row = { id: "q-1", user_id: "u-col", event: "portfolio_risk_digest", data: { userId: "u-col" } } as unknown as QueueRow;
    expect(await handlePortfolioRiskDigest(row)).toEqual({ kind: "failed", error: "set indices unavailable" });
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });
});

describe("7-day changes", () => {
  it("are left blank without a price from at least 7 days before, never measured over fewer", async () => {
    const summary = await computeUserPortfolioRiskSummary("user-1", entitlementFor("collector"), {
      queryFn: vi.fn().mockResolvedValue({ rows: [{ sku: "op-op01-001-en", card_name: "Luffy", set_code: "op01", quantity: 1 }] }) as never,
      readReferencesFn: vi.fn().mockResolvedValue({ status: "available", items: [{ sku: "op-op01-001-en", setCode: "op01", amount: "10.00", asOf: "2026-12-14", confidence: "medium" }] }) as never,
      readHistoryFn: vi.fn().mockResolvedValue({ status: "available", items: [{ amount: "17.00", asOf: "2026-12-13" }, { amount: "10.00", asOf: "2026-12-14" }] }) as never,
      readIndicesFn: vi.fn().mockResolvedValue({ status: "empty", items: [] }) as never,
      now: () => NOW,
    });
    expect(summary.movers[0]).toMatchObject({ latestGbp: 10, priorGbp: null, changePct7d: null });
    expect(summary.riskFlags).toEqual([]);
  });
});

describe("figures that stopped", () => {
  // CardRush collection stopped on 2026-12-27, so its last index is about a week later.
  const summaryAt = (now: string, lastMade: string) => computeUserPortfolioRiskSummary("user-1", entitlementFor("collector"), {
    queryFn: vi.fn().mockResolvedValue({ rows: [
      { sku: "op-op01-001-en", card_name: "Luffy", set_code: "op01", quantity: 1 },
      { sku: "op-op02-001-en", card_name: "Ace", set_code: "op02", quantity: 1 },
    ] }) as never,
    readReferencesFn: vi.fn().mockResolvedValue({ status: "available", items: [
      { sku: "op-op01-001-en", setCode: "op01", amount: "16.00", asOf: lastMade, confidence: "medium" },
    ] }) as never,
    readHistoryFn: vi.fn().mockResolvedValue({ status: "empty", items: [] }) as never,
    readIndicesFn: vi.fn(async (_actor, _entitlement, { game }) => game !== "one-piece" ? { status: "empty", items: [] } : { status: "available", items: [
      { point: { setCode: "op01", market: "cardrush", asOf: lastMade }, changes: { d7: null, d30: { baseAsOf: "2026-12-04", changePercent: "-23.4" }, d90: null } },
      { point: { setCode: "op02", market: "tcgplayer", asOf: now.slice(0, 10) }, changes: { d7: null, d30: { baseAsOf: "2026-12-04", changePercent: "-11" }, d90: null } },
    ] }) as never,
    now: () => new Date(now),
  });

  it("count in the digest of their own week, with their date", async () => {
    const summary = await summaryAt("2027-01-04T09:00:00.000Z", "2027-01-03");
    expect(summary.riskFlags.map(flag => flag.title)).toEqual(["OP01 (cardrush) index down 23.4% over 30 days", "OP02 (tcgplayer) index down 11.0% over 30 days"]);
    expect(summary.riskFlags[0]!.detail).toContain("to 2027-01-03");
    expect(summary.movers.map(mover => [mover.sku, mover.asOf])).toEqual([["op-op01-001-en", "2027-01-03"]]);
  });

  it("still count six days on, when a series stops early in the week", async () => {
    const summary = await summaryAt("2027-01-04T09:00:00.000Z", "2026-12-29");
    expect(summary.riskFlags[0]!.detail).toContain("to 2026-12-29");
    expect(summary.pricedSkus).toBe(1);
  });

  it("are not repeated the week after, while a series that goes on still counts", async () => {
    for (const lastMade of ["2027-01-03", "2027-01-04"]) {
      const summary = await summaryAt("2027-01-11T09:00:00.000Z", lastMade);
      expect(summary.riskFlags.map(flag => flag.title)).toEqual(["OP02 (tcgplayer) index down 11.0% over 30 days"]);
      expect(summary).toMatchObject({ trackedSkus: 2, pricedSkus: 0, movers: [] });
    }
  });
});

describe("runPortfolioRiskDigestSweep", () => {
  it("skips outside the Monday 09:00 UTC window unless forced", async () => {
    const tuesday = new Date("2026-12-15T09:00:00.000Z");
    const res = await runPortfolioRiskDigestSweep({ now: () => tuesday });
    expect(res).toEqual({ skipped: true, queued: 0 });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it("claims digest_runs and enqueues idempotent jobs for Collector+ subscribers with holdings", async () => {
    const queryFn = vi.fn(async (sql: string) => {
      if (sql.includes("INSERT INTO digest_runs")) return { rows: [{ kind: "portfolio_risk_digest" }] };
      if (sql.includes("FROM data_api_subscriptions")) return { rows: [{ user_id: "u-col" }, { user_id: "u-free" }] };
      return { rows: [] };
    });
    mocks.readEntitlement
      .mockResolvedValueOnce({ status: "ok", entitlement: entitlementFor("collector"), entitlingSubscriptions: 1 })
      .mockResolvedValueOnce({ status: "ok", entitlement: entitlementFor("free"), entitlingSubscriptions: 0 });

    const res = await runPortfolioRiskDigestSweep({
      queryFn: queryFn as never,
      scheduleEmailFn: mocks.scheduleEmail,
      now: () => NOW,
    });

    expect(res).toEqual({ skipped: false, queued: 1 });
    expect(mocks.scheduleEmail).toHaveBeenCalledTimes(1);
    expect(mocks.scheduleEmail).toHaveBeenCalledWith({
      userId: "u-col",
      event: "portfolio_risk_digest",
      data: { weekDate: "2026-12-14" },
      scheduledFor: NOW,
      idempotencyKey: "portfolio_risk_digest:u-col:2026-12-14",
    });
  });
});

describe("handlePortfolioRiskDigest email handler", () => {
  const row = {
    id: "q-digest-1",
    user_id: "u-col",
    event: "portfolio_risk_digest",
    data: { weekDate: "2026-12-14" },
  } as unknown as QueueRow;

  // The handler reads the clock itself, and figures older than a week are left out.
  beforeEach(() => { vi.useFakeTimers({ now: NOW, toFake: ["Date"] }); });
  afterEach(() => { vi.useRealTimers(); });

  it("cancels at send time when the user downgraded to Free", async () => {
    mocks.query.mockResolvedValueOnce({ rows: [{ email: "a@example.test", name: "Ada" }] });
    mocks.readEntitlement.mockResolvedValueOnce({
      status: "ok",
      entitlement: entitlementFor("free"),
      entitlingSubscriptions: 0,
    });
    expect(await handlePortfolioRiskDigest(row)).toEqual({
      kind: "cancelled",
      reason: "plan no longer includes portfolio-risk-digest",
    });
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("sends the weekly risk digest email for entitled Collector+ members", async () => {
    mocks.query
      .mockResolvedValueOnce({ rows: [{ email: "ada@example.test", name: "Ada" }] })
      .mockResolvedValueOnce({
        rows: [{ sku: "op-op01-001-en", card_name: "Luffy Leader", set_code: "op01", quantity: 4 }],
      });
    mocks.readRefs.mockResolvedValueOnce({
      status: "available",
      items: [{ sku: "op-op01-001-en", setCode: "op01", amount: "18.50", asOf: "2026-12-13", confidence: "high" }],
    });
    mocks.readHist.mockResolvedValueOnce({
      status: "available",
      items: [
        { sku: "op-op01-001-en", amount: "22.00", asOf: "2026-12-06" },
        { sku: "op-op01-001-en", amount: "18.50", asOf: "2026-12-13" },
      ],
    });
    mocks.readIdx.mockResolvedValue({ status: "empty", items: [] });

    const result = await handlePortfolioRiskDigest(row);
    expect(result).toEqual({ kind: "sent", messageId: "digest-msg-1" });
    const emailArg = mocks.sendEmail.mock.calls[0]![0];
    expect(emailArg.to).toBe("ada@example.test");
    expect(emailArg.html).toContain("Luffy Leader");
    expect(emailArg.html).toContain("£18.50");
    expect(emailArg.html).toContain("(OP01 ×4 · 2026-12-13)");
    expect(emailArg.html).toContain("1 priced holding, 2 concentration/volatility watch notes.");
    expect(emailArg.html).toContain("High concentration in OP01");
    expect(emailArg.unsubscribe).toEqual({ userId: "u-col", category: "follow_activity" });
  });

  it("counts the cards a member tracks in the subject, and says nothing of prices or movers when none has a recent price", async () => {
    mocks.query
      .mockResolvedValueOnce({ rows: [{ email: "ada@example.test", name: "Ada" }] })
      .mockResolvedValueOnce({ rows: [{ sku: "op-op01-001-en", card_name: "Luffy Leader", set_code: "op01", quantity: 4 }] });
    mocks.readRefs.mockResolvedValueOnce({ status: "available", items: [{ sku: "op-op01-001-en", setCode: "op01", amount: "18.50", asOf: "2026-12-01", confidence: "high" }] });
    mocks.readIdx.mockResolvedValue({ status: "empty", items: [] });
    expect(await handlePortfolioRiskDigest(row)).toMatchObject({ kind: "sent" });
    const { subject, html } = mocks.sendEmail.mock.calls[0]![0];
    expect(subject).toBe("Weekly portfolio risk digest: 1 tracked card & 1 watch note");
    expect(html).toContain("High concentration in OP01");
    expect(html).not.toContain("£18.50");
    expect(html).not.toMatch(/priced|mover|reference|spread/i);
    expect(html).not.toContain("Not every set index could be read");
    // A card sold here stays as a row with quantity 0 (realize.ts); it is not held any more.
    expect(mocks.query.mock.calls[1]![0]).toContain("quantity > 0");
  });

  it("says when a set index could not be read, instead of letting silence read as no fall", async () => {
    mocks.query
      .mockResolvedValueOnce({ rows: [{ email: "ada@example.test", name: "Ada" }] })
      .mockResolvedValueOnce({ rows: [{ sku: "op-op01-001-en", card_name: "Luffy Leader", set_code: "op01", quantity: 4 }] });
    mocks.readRefs.mockResolvedValueOnce({ status: "empty", items: [] });
    mocks.readIdx.mockResolvedValue({ status: "unavailable", items: [] });
    expect(await handlePortfolioRiskDigest(row)).toMatchObject({ kind: "sent" });
    const { html } = mocks.sendEmail.mock.calls[0]![0];
    expect(html).toContain("High concentration in OP01");
    expect(html).toContain("Not every set index could be read when this was written");
  });
});
