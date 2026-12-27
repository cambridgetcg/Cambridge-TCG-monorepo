import { createHmac } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
const { database } = vi.hoisted(() => ({ database: vi.fn() }));
vi.mock('@/lib/db', () => ({ query: database }));
import { DISPLAY_ONLY_INPUT_NOT_EXPORTED, DISPLAY_ONLY_INPUT_PAGES_END, HISTORY_PAGE_PARTIAL, MemberPriceQueryError, displayOnlySourcesWithRows, parseMemberPriceQuery, readMemberPrices } from './member-feed';
import { MEMBER_PRICE_POLICIES } from '@cambridge-tcg/data-ingest/member-prices';
import { MEMBER_PRICE_OBSERVATION_SCHEMA } from '@cambridge-tcg/data-spec';
import { MEMBER_CSV_COLUMNS, memberPageHeaders, serializeMemberExport } from './member-export';
const parse = (value = '') => parseMemberPriceQuery(new URLSearchParams(value));
// Cardmarket's API and download uses are paused in its policy. The reader's own
// rules for an exported source are tested here as they are with no pause; the
// pause, as written, has its own block at the end.
const written = { uses: MEMBER_PRICE_POLICIES.cardmarket.uses, paused: MEMBER_PRICE_POLICIES.cardmarket.paused };
const cardmarketPolicy = (policy: object) => Object.assign(MEMBER_PRICE_POLICIES.cardmarket, policy);
beforeEach(() => { database.mockReset(); cardmarketPolicy({ uses: ['member-display', 'member-api', 'member-download'], paused: null }); });
describe('a paused Cardmarket export, as the policy is written', () => {
  beforeEach(() => { cardmarketPolicy(written); });
  it('refuses the API and downloads with the date and reason before any read, and never as an empty success', async () => {
    for (const use of ['member-api', 'member-download'] as const) for (const value of ['', 'source=cardmarket', 'mode=history&limit=500', 'source=cardmarket&sku=op-op01-001-en', 'source=cardmarket&cursor=a.b']) {
      expect(await readMemberPrices({ userId: 'test' }, parse(value), use)).toEqual({
        status: 'unavailable', items: [], nextCursor: null, watermark: null, asOf: null, total: 0, count: 0, complete: false,
        reason: written.paused!.reason, paused: { source: 'cardmarket', uses: written.paused!.uses, since: written.paused!.since },
      });
    }
    expect(database).not.toHaveBeenCalled();
    // Sources that never had the use answer as before.
    expect(await readMemberPrices({ userId: 'test' }, parse('source=scryfall'), 'member-api')).toMatchObject({ status: 'empty', complete: true });
    await expect(readMemberPrices({ userId: 'test' }, parse('source=cardrush'), 'member-download')).rejects.toThrow(new MemberPriceQueryError(DISPLAY_ONLY_INPUT_NOT_EXPORTED));
  });
  it('leaves member display exactly as it was: every view, history and 500 rows a page', async () => {
    database.mockResolvedValue({ rows: [{ watermark: '0', total: '0', items: [] }] });
    for (const value of ['', 'mode=history', 'limit=500', 'source=cardmarket&mode=history&limit=500', 'limit=50&game=one-piece']) {
      database.mockClear();
      await readMemberPrices({ userId: 'test' }, parse(value), 'member-display');
      const offered = JSON.parse(database.mock.calls[0]![1][1]) as { source: string; displayOnly?: true }[];
      // Offered unnarrowed, and not marked as a display-only input (no page limit).
      expect(offered[0]).toEqual({ source: 'cardmarket', version: 'member-prices/2026-09-07.1', evidenceUrl: 'https://www.cardmarket.com/en/Insight/Articles/the-state-of-cardmarket-2024' });
    }
    database.mockResolvedValueOnce({ rows: [{ source: 'cardmarket' }] });
    // /prices names no new display-only source in its filter and note.
    expect(await displayOnlySourcesWithRows()).toEqual([]);
    expect(JSON.parse(database.mock.calls.at(-1)![1][0]).map((policy: { source: string }) => policy.source)).toEqual(['tcgplayer']);
  });
});
// Yu, 2026-12-27: held CardRush prices are no longer shown
// (docs/decisions/2026-12-27-plans-and-held-cardrush-prices.md).
describe('held CardRush prices, as the policy is written', () => {
  const { reason, uses, since } = MEMBER_PRICE_POLICIES.cardrush.paused!;
  it('answers a view that names CardRush with the date and reason before any read, whatever its filters', async () => {
    for (const value of ['source=cardrush', 'source=cardrush&limit=50&q=Zoro', 'source=cardrush&limit=50&game=one-piece&set=op01', 'source=cardrush&mode=history&limit=500', 'source=cardrush&cursor=a.b']) {
      expect(await readMemberPrices({ userId: 'test' }, parse(value), 'member-display')).toEqual({
        status: 'unavailable', items: [], nextCursor: null, watermark: null, asOf: null, total: 0, count: 0, complete: false,
        reason, paused: { source: 'cardrush', uses, since },
      });
    }
    // The API and downloads never had it, so there it is a refused filter, not a pause.
    for (const use of ['member-api', 'member-download'] as const) await expect(readMemberPrices({ userId: 'test' }, parse('source=cardrush'), use)).rejects.toThrow(new MemberPriceQueryError(DISPLAY_ONLY_INPUT_NOT_EXPORTED));
    expect(database).not.toHaveBeenCalled();
  });
  it('asks the store for no CardRush row in any other view, and fails a page that holds one', async () => {
    database.mockResolvedValue({ rows: [{ watermark: '0', total: '0', items: [] }] });
    for (const value of ['', 'mode=history', 'limit=50&q=Zoro', 'limit=50&sku=op-op01-001-ja', 'limit=50&game=one-piece&set=op01']) {
      database.mockClear();
      await readMemberPrices({ userId: 'test' }, parse(value), 'member-display');
      expect((JSON.parse(database.mock.calls[0]![1][1]) as { source: string }[]).map(policy => policy.source)).not.toContain('cardrush');
    }
    const held = { id: '1', source: 'cardrush', source_product_id: 'www.cardrush-op.jp/product/1234', sku: null, mapping_status: 'unmapped',
      game: 'one-piece', set_code: null, product_name: 'Example', granularity: 'printing', finish: null, language: 'ja', condition: null,
      metric: 'sell', amount: '1500.000000', currency: 'JPY', underlying_market: 'cardrush', source_updated_at: '2026-10-28T09:15:00Z', retrieved_at: '2026-10-28T09:15:00Z',
      source_url: 'https://www.cardrush-op.jp/product/1234', parser_version: 'test/1', crosswalk_version: 'test/1', evidence_version: 'cardrush/2026-10-28.1', artifact_sha256: 'a'.repeat(64),
      catalog_source_url: null, catalog_updated_at: null, catalog_artifact_sha256: null, permitted_uses: ['member-display'] };
    database.mockResolvedValue({ rows: [{ watermark: '1', total: '1', items: [held] }] });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(await readMemberPrices({ userId: 'test' }, parse('limit=50&q=1234'), 'member-display')).toMatchObject({ status: 'unavailable', items: [] });
    } finally { log.mockRestore(); }
  });
});
describe('private member reader query boundary', () => {
  it('uses bounded current defaults and literal named search', () => {
    expect(parse()).toEqual({ mode: 'current', limit: 100 });
    expect(parse('q=Zoro+100%25&source=cardmarket&limit=500')).toMatchObject({ q: 'Zoro 100%', source: 'cardmarket', limit: 500 });
  });
  it.each(['limit=0','limit=501','limit=-1','limit=1.5','source=ebay','source=__proto__','mode=all','sku=a%27--','source=cardmarket&source=scryfall','cursor=unsigned','q='+ 'x'.repeat(121)])('rejects invalid query %s', value => expect(() => parse(value)).toThrow(MemberPriceQueryError));
  it('denies empty actors before any query', async () => {
    await expect(readMemberPrices({userId:''},parse(),'member-api')).rejects.toThrow(/actor/); expect(database).not.toHaveBeenCalled();
  });
  it('does not query display-only source for API or download', async () => {
    for (const source of ['scryfall','cardrush','tcgplayer']) expect(parse(`source=${source}`).source).toBe(source);
    // Scryfall reads there as empty, exactly as before.
    for (const use of ['member-api','member-download'] as const) expect(await readMemberPrices({userId:'test'},parse('source=scryfall'),use)).toMatchObject({ status: 'empty', items: [] });
    // CardRush and TCGplayer are refused there (400 at both routes), as an unknown source was before them.
    for (const source of ['cardrush','tcgplayer']) for (const use of ['member-api','member-download'] as const) {
      await expect(readMemberPrices({userId:'test'},parse(`source=${source}&limit=50&q=Zoro`),use)).rejects.toThrow(new MemberPriceQueryError(DISPLAY_ONLY_INPUT_NOT_EXPORTED));
    }
    expect(database).not.toHaveBeenCalled();
  });
  it('offers TCGplayer to member display alone, under its own evidence', async () => {
    database.mockResolvedValue({ rows: [{ watermark:'0',total:'0',items:[] }] });
    const offered = async (use: 'member-display' | 'member-api' | 'member-download') => {
      database.mockClear(); await readMemberPrices({userId:'test'},parse('limit=50&q=Zoro'),use);
      return JSON.parse(database.mock.calls[0]![1][1]) as { source: string; version: string }[];
    };
    expect(await offered('member-display')).toContainEqual(expect.objectContaining({ source: 'tcgplayer', version: 'tcgplayer/2026-10-28.1' }));
    for (const use of ['member-api','member-download'] as const) expect((await offered(use)).map(policy => policy.source)).toEqual(['cardmarket']);
  });
  // Display-only derivation inputs can be looked at, not harvested.
  const offeredFor = async (value: string, use: 'member-display' | 'member-api' | 'member-download' = 'member-display') => {
    database.mockClear(); await readMemberPrices({userId:'test'},parse(value),use);
    return database.mock.calls.length ? (JSON.parse(database.mock.calls[0]![1][1]) as { source: string }[]).map(policy => policy.source) : null;
  };
  it('offers TCGplayer only to the current view of a narrowed search, at most 50 rows a page', async () => {
    database.mockResolvedValue({ rows: [{ watermark:'0',total:'0',items:[] }] });
    for (const value of ['limit=50&q=Zoro', 'limit=1&sku=op-op01-001-ja', 'mode=current&limit=50&game=one-piece&set=op01']) expect(await offeredFor(value)).toEqual(['cardmarket','scryfall','tcgplayer']);
    // A page over 50 rows, history, or a search narrowed by nothing but a game,
    // a set without its game or a metric leaves it out.
    for (const value of ['', 'limit=50', 'limit=1', 'limit=51&q=Zoro', 'limit=500&sku=op-op01-001-ja', 'mode=history&q=Zoro', 'mode=history&limit=1&game=one-piece&set=op01',
      'limit=50&game=one-piece', 'limit=50&set=op01', 'limit=50&metric=sell']) expect(await offeredFor(value)).toEqual(['cardmarket','scryfall']);
    // The statement is told which offered policies are display-only, and no other.
    database.mockClear(); await readMemberPrices({userId:'test'},parse('limit=50&q=Zoro'),'member-display');
    expect((JSON.parse(database.mock.calls[0]![1][1]) as { source: string; displayOnly?: true }[]).map(({ source, displayOnly }) => [source, displayOnly ?? false]))
      .toEqual([['cardmarket', false], ['scryfall', false], ['tcgplayer', true]]);
    expect(database.mock.calls[0]![0]).toContain('bool_or(display_only)');
    for (const value of ['mode=history&q=Zoro', 'limit=51&q=Zoro', 'mode=history&limit=500', 'limit=50', 'limit=50&game=one-piece'].map(rest => `source=tcgplayer&${rest}`)) {
      expect(await offeredFor(value)).toBeNull();
      expect(await readMemberPrices({userId:'test'},parse(value),'member-display')).toMatchObject({ status: 'empty', items: [], complete: true });
    }
    expect(await offeredFor('source=tcgplayer&limit=50&q=Zoro')).toEqual(['tcgplayer']);
  });
  describe('a cursor chain whose snapshot holds display-only rows', () => {
    const secret = 'fixture-only-cursor-secret-not-a-production-key';
    const decode = (cursor: string) => JSON.parse(Buffer.from(cursor.split('.')[0]!, 'base64url').toString()) as Record<string, unknown>;
    const sign = (body: Record<string, unknown>) => { const encoded = Buffer.from(JSON.stringify(body)).toString('base64url'); return `${encoded}.${createHmac('sha256', secret).update(encoded).digest('base64url')}`; };
    const rows = (count: number, from = 1) => Array.from({ length: count }, (_, i) => ({ ...tcgplayer, id: String(from + i), source_product_id: String(from + i) }));
    beforeEach(() => { vi.stubEnv('MEMBER_PRICE_CURSOR_SECRET', secret); return () => vi.unstubAllEnvs(); });
    it('numbers its pages in the signed cursor and ends after three, saying why', async () => {
      const view = parse('limit=50&q=Zoro');
      const pages = [];
      let cursor: string | undefined;
      for (let read = 0; read < 3; read++) {
        database.mockResolvedValueOnce({ rows: [{ watermark: '9', total: '200', display_only: true, items: rows(51, read * 50 + 1) }] });
        const page = await readMemberPrices({ userId: 'test' }, { ...view, cursor }, 'member-display');
        pages.push(page);
        cursor = page.nextCursor ?? undefined;
      }
      expect(pages.map(page => page.nextCursor && decode(page.nextCursor).page)).toEqual([2, 3, null]);
      expect(pages[2]).toMatchObject({ status: 'available', count: 50, total: 200, complete: false, nextCursor: null, reason: DISPLAY_ONLY_INPUT_PAGES_END });
      expect(pages.flatMap(page => page.items)).toHaveLength(150);
      // A last page that runs out ends as complete, with no note.
      database.mockResolvedValueOnce({ rows: [{ watermark: '9', total: '120', display_only: true, items: rows(20, 101) }] });
      const short = await readMemberPrices({ userId: 'test' }, { ...view, cursor: pages[1]!.nextCursor! }, 'member-display');
      expect(short).toMatchObject({ status: 'available', count: 20, complete: true, nextCursor: null });
      expect(short).not.toHaveProperty('reason');
    });
    it('refuses a fourth page and a malformed number before any read, and an unnumbered cursor once its snapshot holds them', async () => {
      const view = parse('limit=50&q=Zoro');
      database.mockResolvedValueOnce({ rows: [{ watermark: '9', total: '200', display_only: true, items: rows(51) }] });
      const first = decode((await readMemberPrices({ userId: 'test' }, view, 'member-display')).nextCursor!);
      database.mockClear();
      await expect(readMemberPrices({ userId: 'test' }, { ...view, cursor: sign({ ...first, page: 4 }) }, 'member-display')).rejects.toThrow(new MemberPriceQueryError(DISPLAY_ONLY_INPUT_PAGES_END));
      for (const body of [{ ...first, page: 1 }, { ...first, page: 2.5 }, { ...first, page: '2' }]) {
        await expect(readMemberPrices({ userId: 'test' }, { ...view, cursor: sign(body) }, 'member-display')).rejects.toThrow(/Invalid, expired, or filter-mismatched price cursor/);
      }
      expect(database).not.toHaveBeenCalled();
      // A continuation minted without a number cannot reach a later page of display-only rows.
      const { page: _page, ...unnumbered } = first;
      database.mockResolvedValueOnce({ rows: [{ watermark: '9', total: '200', display_only: true, items: rows(51, 51) }] });
      await expect(readMemberPrices({ userId: 'test' }, { ...view, cursor: sign(unnumbered) }, 'member-display')).rejects.toThrow(/Invalid, expired, or filter-mismatched price cursor/);
    });
    it('leaves Cardmarket and Scryfall chains, and any view holding no display-only row, unnumbered and unbounded', async () => {
      // The mixed view offers TCGplayer, but its snapshot holds none of its rows.
      for (const [value, use] of [['source=cardmarket&limit=50&q=Zoro', 'member-display'], ['limit=50&q=Zoro', 'member-api'], ['limit=50&q=Zoro&mode=history', 'member-display'], ['source=scryfall&limit=50&q=Zoro', 'member-display'], ['limit=50&q=Zoro', 'member-display']] as const) {
        const view = parse(value);
        const fixture = value.includes('scryfall') ? { ...row, source: 'scryfall', game: 'magic', granularity: 'printing', currency: 'USD', underlying_market: 'tcgplayer', language: 'en', metric: 'usd', permitted_uses: ['member-display'] } : { ...row, permitted_uses: ['member-display', 'member-api', 'member-download'] };
        let cursor: string | undefined;
        for (let read = 0; read < 5; read++) {
          database.mockResolvedValueOnce({ rows: [{ watermark: '9', total: '1000', display_only: false, items: Array.from({ length: 51 }, (_, i) => ({ ...fixture, id: String(read * 50 + i + 1) })) }] });
          const page = await readMemberPrices({ userId: 'test' }, { ...view, cursor }, use);
          expect(page.nextCursor).toBeTruthy();
          expect(decode(page.nextCursor!)).not.toHaveProperty('page');
          expect(page).not.toHaveProperty('reason');
          cursor = page.nextCursor!;
        }
      }
    });
  });
  it('names a display-only source for the /prices filter only when it holds rows, and none when the store cannot say', async () => {
    database.mockResolvedValueOnce({ rows: [{ source: 'tcgplayer' }] });
    expect(await displayOnlySourcesWithRows()).toEqual(['tcgplayer']);
    const [sql, args] = database.mock.calls[0]!;
    expect(sql).toContain('r.revoked_at IS NULL AND r.member_display');
    expect(sql).toContain('EXISTS (SELECT 1 FROM member_price_observations o');
    // CardRush, no longer displayed, is not asked about.
    expect(JSON.parse(args[0]).map((policy: { source: string }) => policy.source)).toEqual(['tcgplayer']);
    database.mockResolvedValueOnce({ rows: [] });
    expect(await displayOnlySourcesWithRows()).toEqual([]);
    database.mockRejectedValueOnce(new Error('private SQL host password'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try { expect(await displayOnlySourcesWithRows()).toEqual([]); } finally { log.mockRestore(); }
  });
  it('changes nothing Cardmarket and Scryfall readers get, in any mode or page size', async () => {
    database.mockResolvedValue({ rows: [{ watermark:'0',total:'0',items:[] }] });
    const cardmarket = { source: 'cardmarket', version: 'member-prices/2026-09-07.1', evidenceUrl: 'https://www.cardmarket.com/en/Insight/Articles/the-state-of-cardmarket-2024' };
    const scryfall = { source: 'scryfall', version: 'member-prices/2026-09-07.1', evidenceUrl: 'https://scryfall.com/docs/api#use-of-scryfall-data-and-images' };
    for (const mode of ['current', 'history']) for (const limit of ['1', '50', '51', '100', '500']) {
      for (const use of ['member-display', 'member-api', 'member-download'] as const) {
        database.mockClear();
        await readMemberPrices({userId:'test'},parse(`source=cardmarket&mode=${mode}&limit=${limit}`),use);
        const [sql, args] = database.mock.calls[0]!;
        expect(JSON.parse(args[1])).toEqual([cardmarket]);
        // The current view reads one row a key (0144); history walks a bounded number of rows and ranks none.
        expect(args.slice(2)).toEqual([null, null, null, null, null, '0', Number(limit) + 1, ...(mode === 'history' ? [100_000] : [])]);
        expect(sql).not.toContain('row_number()');
        expect(sql.includes('FROM member_price_latest l')).toBe(mode === 'current');
        expect(sql).toContain(`r.${use.replace('-', '_')}`);
      }
      database.mockClear();
      await readMemberPrices({userId:'test'},parse(`source=scryfall&mode=${mode}&limit=${limit}`),'member-display');
      expect(JSON.parse(database.mock.calls[0]![1][1])).toEqual([scryfall]);
    }
    for (const use of ['member-api', 'member-download'] as const) for (const value of ['', 'mode=history', 'limit=500', 'limit=50']) expect(await offeredFor(value, use)).toEqual(['cardmarket']);
    // A stored Cardmarket row still reaches a 500-row history page.
    database.mockResolvedValue({ rows: [{ watermark: '1', total: '1', items: [row] }] });
    expect((await readMemberPrices({userId:'test'},parse('mode=history&limit=500'),'member-api')).items).toHaveLength(1);
  });
  it('answers the current view from the ranked statement, as before, on a store without 0144', async () => {
    const missing = Object.assign(new Error('relation "member_price_latest" does not exist'), { code: '42P01' });
    for (const [value, use] of [['', 'member-api'], ['limit=50&q=Zoro', 'member-display'], ['source=cardmarket&limit=1&sku=op-op01-001-en', 'member-download']] as const) {
      database.mockReset();
      database.mockRejectedValueOnce(missing).mockResolvedValueOnce({ rows: [{ watermark: '1', total: '1', items: [{ ...row, permitted_uses: ['member-display', 'member-api', 'member-download'] }] }] });
      const page = await readMemberPrices({ userId: 'test' }, parse(value), use);
      expect(page).toMatchObject({ status: 'available', count: 1, total: 1, complete: true });
      expect(database).toHaveBeenCalledTimes(2);
      const [[bounded, boundedArgs], [ranked, rankedArgs]] = database.mock.calls as [string, unknown[]][];
      expect(bounded).toContain('FROM member_price_latest l');
      expect(ranked).not.toContain('member_price_latest');
      expect(ranked).toContain("($8::text='history' OR recency=1)");
      // The same snapshot inputs, with today's mode parameter between them and the page bounds.
      expect(rankedArgs).toEqual([...boundedArgs.slice(0, 7), 'current', ...boundedArgs.slice(7)]);
    }
    // Any other failure is unavailable, with no second statement.
    database.mockReset();
    database.mockRejectedValueOnce(Object.assign(new Error('canceling statement due to statement timeout'), { code: '57014' }));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try { expect(await readMemberPrices({ userId: 'test' }, parse(), 'member-api')).toMatchObject({ status: 'unavailable', items: [] }); } finally { log.mockRestore(); }
    expect(database).toHaveBeenCalledTimes(1);
    // History never reads the latest table, so a missing one is never consulted.
    database.mockReset();
    database.mockResolvedValueOnce({ rows: [{ watermark: '0', total: '0', items: [] }] });
    await readMemberPrices({ userId: 'test' }, parse('mode=history'), 'member-api');
    expect(database).toHaveBeenCalledTimes(1);
    expect(database.mock.calls[0]![0]).not.toContain('member_price_latest');
  });
  describe('a history page', () => {
    const stored = { ...row, permitted_uses: ['member-api'] };
    const after = (cursor: string) => (JSON.parse(Buffer.from(cursor.split('.')[0]!, 'base64url').toString()) as { after: string }).after;
    beforeEach(() => { vi.stubEnv('MEMBER_PRICE_CURSOR_SECRET', 'fixture-only-cursor-secret-not-a-production-key'); return () => vi.unstubAllEnvs(); });
    it('says its total is not counted unless the first page is the whole answer, and never sends a guess', async () => {
      const read = (value: string, cursor?: string) => readMemberPrices({ userId: 'test' }, { ...parse(value), cursor }, 'member-api');
      database.mockResolvedValueOnce({ rows: [{ watermark: '9', resume_after: null, items: [stored] }] });
      expect(await read('mode=history&limit=1')).toMatchObject({ total: 1, count: 1, complete: true, nextCursor: null });
      database.mockResolvedValueOnce({ rows: [{ watermark: '9', resume_after: null, items: [stored, { ...stored, id: '2' }] }] });
      const first = await read('mode=history&limit=1');
      expect(first).toMatchObject({ total: null, count: 1, complete: false });
      expect(first).not.toHaveProperty('reason');
      expect(after(first.nextCursor!)).toBe('1');
      database.mockResolvedValueOnce({ rows: [{ watermark: '9', resume_after: null, items: [{ ...stored, id: '2' }] }] });
      const last = await read('mode=history&limit=1', first.nextCursor!);
      expect(last).toMatchObject({ total: null, count: 1, complete: true, nextCursor: null });
      expect(memberPageHeaders(last).has('X-Price-Total')).toBe(false);
      expect(JSON.parse(serializeMemberExport(last, 'ndjson').split('\n')[0]!)).toMatchObject({ total: null, complete: true });
    });
    it('that stops at its reading limit resumes after the last row read, and is not called empty', async () => {
      for (const items of [[], [stored]]) {
        database.mockResolvedValueOnce({ rows: [{ watermark: '9', resume_after: '100000', items }] });
        const page = await readMemberPrices({ userId: 'test' }, parse('mode=history&q=rare'), 'member-api');
        expect(page).toMatchObject({ status: 'available', count: items.length, total: null, complete: false, reason: HISTORY_PAGE_PARTIAL });
        expect(after(page.nextCursor!)).toBe('100000');
      }
      // The walk that reached the watermark with nothing found is empty.
      database.mockResolvedValueOnce({ rows: [{ watermark: '9', resume_after: null, items: [] }] });
      expect(await readMemberPrices({ userId: 'test' }, parse('mode=history&q=rare'), 'member-api')).toMatchObject({ status: 'empty', total: 0, complete: true, nextCursor: null });
    });
    it('reads one SKU from its own rows, counted', async () => {
      database.mockResolvedValueOnce({ rows: [{ watermark: '9', total: '7', display_only: false, items: [stored, { ...stored, id: '2' }] }] });
      expect(await readMemberPrices({ userId: 'test' }, parse('mode=history&sku=op-op01-001-en&limit=1'), 'member-api')).toMatchObject({ total: 7, count: 1, complete: false });
      expect(database.mock.calls[0]![0]).toContain('o.sku=$5\n');
      expect(database.mock.calls[0]![1].slice(2)).toEqual([null, null, 'op-op01-001-en', null, null, '0', 2]);
    });
  });
  it('returns honest unavailable on storage failure, without leaking SQL or credentials', async () => {
    database.mockRejectedValue(new Error('private SQL host password'));
    const log = vi.spyOn(console,'error').mockImplementation(() => {});
    const page = await readMemberPrices({userId:'test'},parse(),'member-api');
    expect(page.status).toBe('unavailable'); expect(page.complete).toBe(false); expect(JSON.stringify(page)).not.toMatch(/password|SQL host/);
    log.mockRestore();
  });
  it('uses a single release-bound snapshot statement rather than timestamp pagination', async () => {
    database.mockResolvedValue({ rows: [{ watermark:'0',total:'0',items:[] }] });
    const page = await readMemberPrices({userId:'test'},parse(),'member-api');
    expect(page).toMatchObject({status:'empty',watermark:'0',complete:true,count:0,total:0}); expect(database).toHaveBeenCalledTimes(1);
    const sql = database.mock.calls[0]![0];
    expect(sql).toContain('o.batch_id <= c.watermark'); expect(sql).toContain('r.member_api'); expect(sql).toContain('r.revoked_at IS NULL'); expect(sql).toContain('r.evidence_version=o.evidence_version');
  });
  const row = {
    id: '1', source: 'cardmarket', source_product_id: '123', sku: null, mapping_status: 'unmapped',
    game: 'pokemon', set_code: null, product_name: 'Example', granularity: 'source-product',
    finish: null, language: null, condition: null, metric: 'trend', amount: '12.340000',
    currency: 'EUR', underlying_market: 'cardmarket', source_updated_at: '2026-09-06T00:00:00Z',
    retrieved_at: '2026-09-07T00:00:00Z', source_url: 'https://example.test/prices.json',
    parser_version: 'test/1', crosswalk_version: 'test/1', evidence_version: 'test/1', artifact_sha256: 'a'.repeat(64),
    catalog_source_url: 'https://example.test/catalog.json', catalog_updated_at: '2026-08-01T00:00:00Z',
    catalog_artifact_sha256: 'b'.repeat(64), permitted_uses: ['member-api'],
  };
  it('preserves native units, scope and source times through the storage projection', async () => {
    database.mockResolvedValue({ rows: [{ watermark: '1', total: '1', items: [row] }] });
    const page = await readMemberPrices({ userId: 'test' }, parse(), 'member-api');
    expect(page.status).toBe('available');
    expect(page.items[0]).toMatchObject({ amount: '12.340000', currency: 'EUR', sku: null,
      metric: 'trend', granularity: 'source-product', sourceUpdatedAt: '2026-09-06T00:00:00.000Z',
      retrievedAt: '2026-09-07T00:00:00.000Z', permittedUses: ['member-api'] });
  });
  // Identity images are for /prices alone (member-images.ts): the API item and
  // the downloads carry no image field, and no CardRush image URL, whatever a
  // row read from storage holds beside its observation.
  it('carries no image field or CardRush image URL in the API item or either download', async () => {
    const image = `https://www.cardrush-op.jp/data/cardrush-op/_/${Buffer.from('product/SYNTHETIC_15600.jpg').toString('hex')}.jpg`;
    const stored = { ...row, permitted_uses: ['member-api', 'member-download'], image_url: image, listing_image_url: image, image_attribution: 'Image: CardRush' };
    expect(Object.keys(MEMBER_PRICE_OBSERVATION_SCHEMA.properties).filter(key => /image/i.test(key))).toEqual([]);
    expect(MEMBER_CSV_COLUMNS.filter(key => /image/i.test(key))).toEqual([]);
    database.mockResolvedValue({ rows: [{ watermark: '1', total: '1', items: [stored] }] });
    const api = await readMemberPrices({ userId: 'test' }, parse(), 'member-api');
    expect(Object.keys(api.items[0]!).sort()).toEqual(Object.keys(MEMBER_PRICE_OBSERVATION_SCHEMA.properties).sort());
    const download = await readMemberPrices({ userId: 'test' }, parse(), 'member-download');
    expect([api.items.length, download.items.length]).toEqual([1, 1]);
    for (const body of [JSON.stringify(api), serializeMemberExport(download, 'csv'), serializeMemberExport(download, 'ndjson')]) {
      expect(body).not.toMatch(/image/i);
      expect(body).not.toContain('cardrush-op.jp/data/');
    }
  });
  it.each([{ amount: '0.000000' }, { amount: 'Infinity' }, { currency: 'GBP' },
    { amount: '1\n' }, { language: 'en' }, { condition: 'near-mint' },
    { mapping_status: 'exact' }, { mapping_status: 'ambiguous', set_code: 'sv01' },
    { sku: 'pkm-sv01-001-en' }, { permitted_uses: ['member-display'] }])(
    'withholds an entire invalid response page instead of emitting incorrect prices %j', async invalid => {
      database.mockResolvedValue({ rows: [{ watermark: '1', total: '1', items: [{ ...row, ...invalid }] }] });
      const log = vi.spyOn(console, 'error').mockImplementation(() => {});
      try {
        expect(await readMemberPrices({ userId: 'test' }, parse(), 'member-api')).toMatchObject({
          status: 'unavailable', items: [], complete: false,
        });
      } finally { log.mockRestore(); }
    },
  );
  const tcgplayer = { ...row, source: 'tcgplayer', source_product_id: '1234', game: 'one-piece',
    granularity: 'printing', finish: 'foil', language: 'en', condition: 'near-mint', metric: 'market', amount: '12.340000',
    currency: 'USD', underlying_market: 'tcgplayer', source_updated_at: '2026-10-28T09:15:00Z', retrieved_at: '2026-10-28T09:15:00Z',
    evidence_version: 'tcgplayer/2026-10-28.1', catalog_source_url: null, catalog_updated_at: null, catalog_artifact_sha256: null,
    permitted_uses: ['member-display'] };
  it('projects a TCGplayer display row in dollars, its read time as its source time', async () => {
    database.mockResolvedValue({ rows: [{ watermark: '1', total: '1', items: [tcgplayer] }] });
    const page = await readMemberPrices({ userId: 'test' }, parse('source=tcgplayer&limit=50&q=1234'), 'member-display');
    expect(page.items[0]).toMatchObject({ amount: '12.340000', currency: 'USD', underlyingMarket: 'tcgplayer',
      sourceUpdatedAt: '2026-10-28T09:15:00.000Z', retrievedAt: '2026-10-28T09:15:00.000Z', permittedUses: ['member-display'] });
    expect(page.items[0]!.attribution).toMatch(/TCGplayer/);
  });
  it.each([{ source_updated_at: '2026-10-27T00:00:00Z' }, { amount: '0.000000' }, { currency: 'JPY' }, { granularity: 'source-product' },
    { source_updated_at: '2026-10-27T09:15:00Z', retrieved_at: '2026-10-27T09:15:00Z' }])(
    'withholds an inconsistent TCGplayer page instead of emitting it %j', async invalid => {
      database.mockResolvedValue({ rows: [{ watermark: '1', total: '1', items: [{ ...tcgplayer, ...invalid }] }] });
      const log = vi.spyOn(console, 'error').mockImplementation(() => {});
      try {
        expect(await readMemberPrices({ userId: 'test' }, parse('limit=50&q=1234'), 'member-display')).toMatchObject({ status: 'unavailable', items: [] });
      } finally { log.mockRestore(); }
    },
  );
  it.each([
    { granularity: 'source-product' },
    { currency: 'USD', underlying_market: 'cardmarket' },
    { currency: 'EUR', underlying_market: 'tcgplayer' },
    { currency: 'JPY', underlying_market: 'cardrush', amount: '1500' },
  ])('withholds inconsistent Scryfall display rows without returning a partial page %j', async invalid => {
    const scryfall = { ...row, source: 'scryfall', game: 'magic', granularity: 'printing',
      currency: 'USD', underlying_market: 'tcgplayer', language: 'en', metric: 'usd',
      permitted_uses: ['member-display'] };
    database.mockResolvedValue({ rows: [{ watermark: '1', total: '2', items: [scryfall, { ...scryfall, id: '2', ...invalid }] }] });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(await readMemberPrices({ userId: 'test' }, parse('source=scryfall'), 'member-display'))
        .toMatchObject({ status: 'unavailable', items: [], complete: false });
    } finally { log.mockRestore(); }
  });
});
