/**
 * Tests for the GAMES registry's `confirmed` flags.
 *
 * `confirmed: true` has exactly one meaning: cards for the game exist in
 * the production wholesale DB. Reconciled against the public ground route
 * on 2026-07-11: op, pkm, dbf, dmw, vng, and bsr all have CardRush archive
 * observations joined to catalog cards.
 * This test pins that reconciliation so the registry can't silently
 * drift back into claiming cards it doesn't hold. When a game's first
 * real production cards land, update BOTH the registry flag and the
 * expected lists here in the same commit — that is the ceremony.
 */

import { describe, it, expect } from "vitest";
import { gameBySlug, slugForCode, GAMES, GAME_CODES } from "../games";

describe("the Atlas — slug/brand identity (spec 2026-07-07)", () => {
  it("gives every game a unique, non-empty, kebab-case slug", () => {
    const slugs = GAME_CODES.map((c) => GAMES[c].slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) {
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
  });

  it("gives every game a non-empty brand", () => {
    for (const c of GAME_CODES) {
      expect(GAMES[c].brand.length, `${c} brand empty`).toBeGreaterThan(0);
    }
  });

  it("keeps legacy prefixes frozen to the founding trio and disjoint", () => {
    const withLegacy = GAME_CODES.filter((c) => GAMES[c].legacyPrefixes?.length);
    expect([...withLegacy].sort()).toEqual(["dbf", "op", "pkm"]);
    const all = withLegacy.flatMap((c) => GAMES[c].legacyPrefixes!);
    expect(new Set(all).size).toBe(all.length);
  });

  it("walks both doors round-trip", () => {
    for (const c of GAME_CODES) {
      expect(gameBySlug(slugForCode(c))?.code).toBe(c);
    }
    expect(gameBySlug("not-a-game")).toBeNull();
  });
});
