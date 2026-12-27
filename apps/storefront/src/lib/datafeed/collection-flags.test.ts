import { describe, expect, it } from 'vitest';
import {
  BATCH_COLLECTED_SOURCES, batchCollected, COLLECTION_REMOVED, collectionOn, collectionRemoved, collectionSchedule, scheduledCollection,
} from './collection-flags';

describe('scheduling copy', () => {
  it('names the games the Cardmarket collector is configured to read', () => {
    expect(collectionSchedule('cardmarket')).toBe("Cardmarket's One Piece files daily");
  });

  it('says what is collected and how often, never just "on a schedule"', () => {
    expect(scheduledCollection({})).toBeNull();
    expect(scheduledCollection({ DATA_COLLECT_CARDMARKET: 'off', DATA_COLLECT_TCGPLAYER: 'ON' })).toBeNull();
    expect(scheduledCollection({ DATA_COLLECT_CARDMARKET: 'on' })).toBe("Cardmarket's One Piece files daily");
    // CardRush collection was removed on 2026-12-27: its flag no longer
    // makes it collected, so the copy never names it.
    expect(scheduledCollection({ DATA_COLLECT_CARDMARKET: 'on', DATA_COLLECT_CARDRUSH: 'on', DATA_COLLECT_TCGPLAYER: 'on' })).toBe(
      "Cardmarket's One Piece files daily and TCGplayer price guides hourly (product lines in turn, each line's stalest sets first)",
    );
    expect(scheduledCollection({ DATA_COLLECT_CARDRUSH: 'on' })).toBeNull();
  });

  // docs/decisions/2026-12-17-cardrush-collection-removed.md
  it('keeps a removed collector off whatever its flag says, and names the record', () => {
    for (const value of [undefined, '', 'off', 'on', 'ON', ' on']) expect(collectionOn('cardrush', { DATA_COLLECT_CARDRUSH: value })).toBe(false);
    expect(collectionRemoved('cardrush')).toBe(true);
    expect(COLLECTION_REMOVED.cardrush).toEqual({ since: '2026-12-27', record: 'docs/decisions/2026-12-17-cardrush-collection-removed.md' });
    // The others still follow their flags.
    expect(collectionOn('cardmarket', { DATA_COLLECT_CARDMARKET: 'on' })).toBe(true);
    expect(collectionOn('tcgplayer', { DATA_COLLECT_TCGPLAYER: 'on' })).toBe(true);
    expect(collectionRemoved('cardmarket')).toBe(false);
    expect(collectionRemoved('tcgplayer')).toBe(false);
  });

  it('judges every collected source by its batches, and nothing else', () => {
    expect(BATCH_COLLECTED_SOURCES).toEqual(['cardmarket', 'cardrush', 'tcgplayer']);
    expect(['cardrush', 'tcgplayer', 'cardmarket', 'scryfall', 'toString', '__proto__'].map(batchCollected)).toEqual([true, true, true, false, false, false]);
  });
});
