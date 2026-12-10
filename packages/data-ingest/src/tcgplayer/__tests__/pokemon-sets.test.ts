import { describe, expect, it } from 'vitest';
import {
  lookupTcgplayerPokemonSet,
  TCGPLAYER_POKEMON_SET_CROSSWALK_VERSION,
  TCGPLAYER_POKEMON_SET_CROSSWALKS,
  TCGPLAYER_POKEMON_SET_ENTRIES,
} from '../pokemon-sets';

describe('TCGplayer reviewed Pokemon set crosswalks', () => {
  it('enforces global uniqueness of setId and setCode across EN and JA without collisions', () => {
    expect(TCGPLAYER_POKEMON_SET_CROSSWALK_VERSION).toMatch(/^tcgplayer-pokemon-sets\//);
    expect(TCGPLAYER_POKEMON_SET_ENTRIES.length).toBeGreaterThanOrEqual(250);

    const setIds = new Set<number>();
    const setCodes = new Set<string>();
    let enCount = 0;
    let jaCount = 0;

    for (const entry of TCGPLAYER_POKEMON_SET_ENTRIES) {
      expect(Number.isSafeInteger(entry.setId) && entry.setId > 0).toBe(true);
      expect(entry.categoryId === 3 || entry.categoryId === 85).toBe(true);
      expect(entry.setCode).toMatch(/^[a-z0-9]+$/);
      expect(entry.name.trim().length).toBeGreaterThan(0);

      expect(setIds.has(entry.setId)).toBe(false);
      expect(setCodes.has(entry.setCode)).toBe(false);
      setIds.add(entry.setId);
      setCodes.add(entry.setCode);

      if (entry.categoryId === 3) enCount++;
      else jaCount++;
    }

    expect(enCount).toBeGreaterThanOrEqual(150);
    expect(jaCount).toBeGreaterThanOrEqual(90);
    expect(TCGPLAYER_POKEMON_SET_CROSSWALKS.size).toBe(TCGPLAYER_POKEMON_SET_ENTRIES.length);
  });

  it('resolves iconic EN and JP sets and refuses cross-category mismatches', () => {
    expect(lookupTcgplayerPokemonSet(3, 22873)?.setCode).toBe('svi');
    expect(lookupTcgplayerPokemonSet(3, 24448)?.setCode).toBe('pfl');
    expect(lookupTcgplayerPokemonSet(3, 23821)?.setCode).toBe('pre');
    expect(lookupTcgplayerPokemonSet(3, 23651)?.setCode).toBe('ssp');
    expect(lookupTcgplayerPokemonSet(3, 23237)?.setCode).toBe('mew');
    expect(lookupTcgplayerPokemonSet(3, 2765)?.setCode).toBe('bst');
    expect(lookupTcgplayerPokemonSet(3, 2328)?.setCode).toBe('lot');

    expect(lookupTcgplayerPokemonSet(85, 23598)?.setCode).toBe('sv1a');
    expect(lookupTcgplayerPokemonSet(85, 23599)?.setCode).toBe('sv2a');
    expect(lookupTcgplayerPokemonSet(85, 23687)?.setCode).toBe('sm8');

    // Category guard: EN setId never resolves under JP categoryId and vice versa.
    expect(lookupTcgplayerPokemonSet(85, 24448)).toBeNull();
    expect(lookupTcgplayerPokemonSet(3, 23598)).toBeNull();
    // Ambiguous / unreviewed sets stay null.
    expect(lookupTcgplayerPokemonSet(3, 1853)).toBeNull();
    expect(lookupTcgplayerPokemonSet(85, 23822)).toBeNull();
  });
});
