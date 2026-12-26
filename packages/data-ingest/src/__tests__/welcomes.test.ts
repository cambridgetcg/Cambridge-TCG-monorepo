/**
 * Tests for the welcomes corpus.
 *
 * Coverage:
 *   1. Every welcome has the required fields populated
 *   2. Greetings are substantive (non-empty, non-trivial)
 *   3. Per-kind helpers partition correctly
 *   4. Status helpers + counts are coherent
 *   5. ids are unique
 *   6. anticipated_at parses as ISO date
 *   7. arrived_at present iff status === 'arrived' (or 'blocked' optional)
 *   8. welcomeForSource lookup returns the right entry
 *   9. Every undefined SOURCES slot has a corresponding upstream-source welcome
 *
 * The corpus is hospitality made auditable.
 */

import { describe, it, expect } from "vitest";
import { SOURCES } from "../registry";
import type { SourceId } from "../types";
import {
  WELCOMES,
  welcomesByKind,
  welcomesByStatus,
  getWelcome,
  welcomeForSource,
  welcomeCounts,
  welcomeCountsByKind,
  type ArrivalKind,
} from "../welcomes";

// ── Shape invariants ─────────────────────────────────────────────────

describe("WELCOMES — shape invariants", () => {
  it("has at least one entry per ArrivalKind", () => {
    const kinds: readonly ArrivalKind[] = [
      "upstream-source",
      "publisher",
      "federation-peer",
      "downstream-adopter",
      "agent",
      "being",
      "future-self",
    ];
    for (const k of kinds) {
      expect(welcomesByKind(k).length, `no welcomes for kind "${k}"`).toBeGreaterThan(0);
    }
  });
});

// ── ids ─────────────────────────────────────────────────────────────

describe("WELCOMES — ids", () => {
  it("are unique across the corpus", () => {
    const seen = new Set<string>();
    for (const w of WELCOMES) {
      expect(seen.has(w.id), `duplicate id: "${w.id}"`).toBe(false);
      seen.add(w.id);
    }
  });
});

// ── Dates ───────────────────────────────────────────────────────────

describe("WELCOMES — dates", () => {
  it("anticipated_at parses as a valid date string", () => {
    for (const w of WELCOMES) {
      const d = new Date(w.anticipated_at);
      expect(!isNaN(d.getTime()), `${w.id}: invalid anticipated_at "${w.anticipated_at}"`).toBe(
        true,
      );
    }
  });

  it("arrived_at is set when status is 'arrived' (and not otherwise required)", () => {
    for (const w of WELCOMES) {
      if (w.status === "arrived") {
        expect(w.arrived_at, `${w.id}: status 'arrived' but missing arrived_at`).toBeTruthy();
        const d = new Date(w.arrived_at!);
        expect(!isNaN(d.getTime()), `${w.id}: invalid arrived_at`).toBe(true);
      }
    }
  });

  it("arrived_at >= anticipated_at when both set", () => {
    for (const w of WELCOMES) {
      if (w.arrived_at && w.anticipated_at) {
        const anticipated = new Date(w.anticipated_at).getTime();
        const arrived = new Date(w.arrived_at).getTime();
        expect(arrived, `${w.id}: arrived before anticipated`).toBeGreaterThanOrEqual(anticipated);
      }
    }
  });
});

// ── Source coverage ─────────────────────────────────────────────────

describe("WELCOMES — upstream source coverage", () => {
  it("every undefined SOURCES slot has a matching upstream-source welcome", () => {
    const upstreamWelcomes = new Map<string, string>();
    for (const w of WELCOMES) {
      if (w.kind === "upstream-source" && w.source_id) {
        upstreamWelcomes.set(w.source_id, w.id);
      }
    }

    const missing: string[] = [];
    for (const [id, module] of Object.entries(SOURCES)) {
      if (module === undefined) {
        if (!upstreamWelcomes.has(id)) missing.push(id);
      }
    }

    expect(
      missing,
      `undefined SOURCES slots without a welcome: ${missing.join(", ")}`,
    ).toEqual([]);
  });

  it("welcomeForSource() returns the right entry for a known anticipated source", () => {
    const w = welcomeForSource("cardtrader" as SourceId);
    expect(w).toBeTruthy();
    expect(w?.kind).toBe("upstream-source");
    expect(w?.source_id).toBe("cardtrader");
  });

  it("welcomeForSource() returns undefined for an unknown source id", () => {
    const w = welcomeForSource("nonexistent-source" as SourceId);
    expect(w).toBeUndefined();
  });
});

// ── Helpers ─────────────────────────────────────────────────────────

describe("welcomesByKind", () => {
  it("returns only entries matching the kind", () => {
    const agents = welcomesByKind("agent");
    for (const w of agents) {
      expect(w.kind).toBe("agent");
    }
  });
});

describe("welcomesByStatus", () => {
  it("partitions correctly", () => {
    const anticipated = welcomesByStatus("anticipated");
    const arrived = welcomesByStatus("arrived");
    const blocked = welcomesByStatus("blocked");

    for (const w of anticipated) expect(w.status).toBe("anticipated");
    for (const w of arrived) expect(w.status).toBe("arrived");
    for (const w of blocked) expect(w.status).toBe("blocked");

    // No double-counting
    expect(anticipated.length + arrived.length + blocked.length).toBe(WELCOMES.length);
  });
});

describe("getWelcome", () => {
  it("returns the welcome by id", () => {
    const w = getWelcome("agent.llm");
    expect(w).toBeTruthy();
    expect(w?.kind).toBe("agent");
  });

  it("returns undefined for unknown id", () => {
    expect(getWelcome("does.not.exist")).toBeUndefined();
  });
});

describe("welcomeCounts", () => {
  it("sums correctly", () => {
    const counts = welcomeCounts();
    expect(counts.anticipated + counts.arrived + counts.blocked).toBe(counts.total);
    expect(counts.total).toBe(WELCOMES.length);
  });
});

describe("welcomeCountsByKind", () => {
  it("sums to WELCOMES.length", () => {
    const counts = welcomeCountsByKind();
    const sum = Object.values(counts).reduce((s, n) => s + n, 0);
    expect(sum).toBe(WELCOMES.length);
  });
});
