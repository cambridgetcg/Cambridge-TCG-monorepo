import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { CARDRUSH_EVIDENCE_VERSION, MEMBER_PRICE_POLICIES, MEMBER_PRICE_REVIEW_VERSION, TCGPLAYER_EVIDENCE_VERSION } from '@cambridge-tcg/data-ingest/member-prices';

vi.mock('server-only', () => ({}));
// `rowsRead` stands in for the reader's 100,000-row reading limit, its last
// parameter, so a small store can meet it.
const state = vi.hoisted(() => ({ pool: null as unknown as import('pg').Pool, rowsRead: 100_000 }));
vi.mock('@/lib/db', () => ({
  query: (sql: string, params: unknown[] = []) => state.pool.query(sql, sql.includes('resume_after') ? [...params.slice(0, -1), state.rowsRead] : params),
}));
import { HISTORY_PAGE_PARTIAL, parseMemberPriceQuery, readMemberPrices, type MemberPriceItem, type MemberPriceUse } from '../prices/member-feed';

// Same explicit opt-in as member-prices.integration.test.ts: one disposable
// loopback database, an isolated schema, never DATABASE_URL. Every history
// chain is compared with the answer worked out from the stored rows in plain code.
const localUrl = process.env.MEMBER_PRICE_TEST_DATABASE_URL;
const schema = `member_price_history_test_${randomUUID().replaceAll('-', '')}`;
const migration = (name: string) => readFile(new URL(`../../../drizzle/${name}`, import.meta.url), 'utf8');
let admin: Pool;
const actor = { userId: 'fixture-member' };
type Source = 'cardmarket' | 'scryfall' | 'cardrush' | 'tcgplayer';
const EVIDENCE: Record<Source, string> = { cardmarket: MEMBER_PRICE_REVIEW_VERSION, scryfall: MEMBER_PRICE_REVIEW_VERSION, cardrush: CARDRUSH_EVIDENCE_VERSION, tcgplayer: TCGPLAYER_EVIDENCE_VERSION };
const SHAPE = {
  cardmarket: ['source-product', null, 'trend', 'EUR', 'cardmarket'], scryfall: ['printing', 'en', 'usd', 'USD', 'tcgplayer'],
  cardrush: ['printing', 'ja', 'sell', 'JPY', 'cardrush'], tcgplayer: ['printing', 'en', 'market', 'USD', 'tcgplayer'],
} as const;
let clock = Date.parse('2026-10-29T00:00:00Z');
/** One committed batch of `count` rows. Every third row is mapped when `mapped`. */
async function batch(source: Source, count: number, options: { game?: string; name?: string; mapped?: boolean; evidence?: string } = {}) {
  const [granularity, language, metric, currency, market] = SHAPE[source];
  const at = new Date(clock += 60_000).toISOString();
  const client = await state.pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(137, 1)');
    const id = (await client.query(`INSERT INTO member_price_batches (ingest_key,source,source_rows,missing_prices) VALUES ($1,$2,$3,0) RETURNING id::text`, [randomUUID(), source, count])).rows[0].id;
    // Products repeat, so most rows are superseded ones that only history shows.
    await client.query(`INSERT INTO member_price_observations (batch_id,observation_key,source,source_product_id,sku,mapping_status,game,set_code,product_name,granularity,language,metric,amount,currency,underlying_market,
        source_updated_at,retrieved_at,source_url,parser_version,crosswalk_version,evidence_version,artifact_sha256,quality)
      SELECT $1::bigint, $1::text || ':' || n, $2, 'p-' || (n % 5), CASE WHEN $3::boolean AND n % 3 = 0 THEN 'op-op01-00' || (n % 2 + 1) || '-en' END, CASE WHEN $3::boolean AND n % 3 = 0 THEN 'exact' ELSE 'unmapped' END,
        $4, CASE WHEN $3::boolean AND n % 3 = 0 THEN 'op01' END, $5 || ' ' || (n % 5), $6, $7, $8, 100 + n, $9, $10, $11::timestamptz, $11::timestamptz, 'https://example.test/', 'fixture/1', 'fixture/1', $12, repeat('a', 64), 'accepted'
      FROM generate_series(1, $13::int) n`, [id, source, options.mapped ?? false, options.game ?? 'one-piece', options.name ?? 'Zoro', granularity, language, metric, currency, market, at, options.evidence ?? EVIDENCE[source], count]);
    await client.query('COMMIT');
    return String(id);
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}
/** The ids a history view should list under `watermark`, from the stored rows. */
async function expected(use: MemberPriceUse, params: Record<string, string>, watermark: string) {
  const column = use.replace('-', '_');
  const rows = (await state.pool.query(`SELECT o.id::text, o.batch_id::text, o.source, o.evidence_version, o.game, o.set_code, o.sku, o.metric, o.product_name, o.source_product_id, r.evidence_version AS released, r.revoked_at IS NULL AND r.${column} AS open
    FROM member_price_observations o JOIN member_price_source_releases r USING (source) ORDER BY o.id`)).rows;
  const q = params.q?.toLowerCase();
  // History never offers a display-only source, whatever its release says.
  return rows.filter(row => row.open && ['cardmarket', 'scryfall'].includes(row.source) && MEMBER_PRICE_POLICIES[row.source as Source].uses.includes(use)
    && row.evidence_version === row.released && row.evidence_version === EVIDENCE[row.source as Source] && BigInt(row.batch_id) <= BigInt(watermark)
    && (!params.source || row.source === params.source) && (!params.game || row.game === params.game) && (!params.set || row.set_code === params.set) && (!params.sku || row.sku === params.sku)
    && (!params.metric || row.metric === params.metric) && (!q || row.product_name.toLowerCase().includes(q) || row.source_product_id.toLowerCase().includes(q))).map(row => row.id as string);
}
async function walk(use: MemberPriceUse, params: Record<string, string>, between?: () => Promise<unknown>) {
  const query = parseMemberPriceQuery(new URLSearchParams({ ...params, mode: 'history' }));
  const pages = [];
  let cursor: string | undefined;
  do {
    const page = await readMemberPrices(actor, { ...query, cursor }, use);
    expect(page.status).not.toBe('unavailable');
    expect(page.complete).toBe(page.nextCursor === null);
    pages.push(page);
    cursor = page.nextCursor ?? undefined;
    if (cursor && between) await between();
    if (pages.length > 2000) throw new Error('history chain does not end');
  } while (cursor);
  return pages;
}
const idsOf = (pages: { items: MemberPriceItem[] }[]) => pages.flatMap(page => page.items.map(item => item.id));
const VIEWS: Record<string, string>[] = [{}, { source: 'cardmarket' }, { source: 'scryfall' }, { game: 'one-piece' }, { game: 'magic' }, { game: 'absent' }, { set: 'op01' }, { set: 'op09' }, { game: 'one-piece', set: 'op01' },
  { sku: 'op-op01-001-en' }, { sku: 'op-op01-001-en', game: 'pokemon' }, { sku: 'op-op09-001-en' }, { metric: 'trend' }, { metric: 'sell' }, { q: 'zoro' }, { q: 'rare' }, { q: 'p-3', source: 'cardmarket' }, { q: 'nothing' }];

describe.skipIf(!localUrl)('member price history PostgreSQL integration (explicit loopback DB only)', { timeout: 120_000 }, () => {
  beforeAll(async () => {
    const url = new URL(localUrl!);
    if (!['127.0.0.1', '[::1]'].includes(url.hostname) || !url.pathname.includes('test') || url.search) throw new Error('Explicit disposable local test database required');
    process.env.AUTH_SECRET = 'fixture-only-cursor-secret-not-a-production-key';
    // Cardmarket's API and download uses are paused in its policy; this suite tests the reader as it is with no pause.
    Object.assign(MEMBER_PRICE_POLICIES.cardmarket, { uses: ['member-display', 'member-api', 'member-download'], paused: null });
    admin = new Pool({ connectionString: localUrl });
    await admin.query(`CREATE SCHEMA ${schema}`);
    state.pool = new Pool({ connectionString: localUrl, options: `-c search_path=${schema}` });
    // No 0144: history needs neither its table nor its index.
    for (const name of ['0137_member_price_observations.sql', '0139_widen_price_sources.sql']) await state.pool.query(await migration(name));
    await batch('cardmarket', 13, { mapped: true });
    await batch('tcgplayer', 40);
    await batch('scryfall', 7, { game: 'magic', name: 'Lotus' });
    await batch('cardmarket', 4, { evidence: 'member-prices/2025-01-01.0' });
    await batch('cardrush', 9);
    await batch('cardmarket', 0);
    await batch('cardmarket', 11, { game: 'pokemon' });
    await batch('tcgplayer', 40);
    await batch('cardmarket', 6, { name: 'Rare' });
    await batch('cardmarket', 12, { mapped: true });
    await batch('cardrush', 9);
  }, 60_000);
  afterAll(async () => {
    if (state.pool) await state.pool.end();
    if (admin) { await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`); await admin.end(); }
  });

  it('lists every matching stored row once, in id order, whatever the page size or reading limit', async () => {
    for (const rowsRead of [1, 2, 5, 13, 100_000]) for (const limit of ['1', '4', '100']) for (const use of ['member-display', 'member-api', 'member-download'] as const) for (const view of VIEWS) {
      state.rowsRead = rowsRead;
      const pages = await walk(use, { ...view, limit });
      const ids = await expected(use, view, pages[0]!.watermark ?? '0');
      expect({ rowsRead, limit, use, view, ids: idsOf(pages) }).toEqual({ rowsRead, limit, use, view, ids });
      for (const page of pages) {
        // A total is exact or null, and one SKU's is always counted.
        if (page.total !== null) expect(page.total).toBe(ids.length);
        if (view.sku) expect(page.total).toBe(ids.length);
        // "empty" says nothing matches; a page still reading does not.
        if (page.status === 'empty') expect({ complete: page.complete, matches: idsOf(pages) }).toEqual({ complete: true, matches: [] });
        if (!page.complete && page.count < Number(limit)) expect(page).toMatchObject({ status: 'available', total: null, reason: HISTORY_PAGE_PARTIAL });
      }
      if (pages.length === 1) expect(pages[0]!.total).toBe(ids.length);
    }
    state.rowsRead = 100_000;
  });

  it('keeps the first page\'s snapshot while batches commit between pages, partial pages included', async () => {
    for (const rowsRead of [3, 100_000]) for (const view of [{}, { q: 'rare' }, { sku: 'op-op01-001-en' }] as Record<string, string>[]) {
      state.rowsRead = rowsRead;
      const before = (await state.pool.query('SELECT max(id)::text AS id FROM member_price_batches')).rows[0].id;
      const ids = await expected('member-api', view, before);
      let added = 0;
      const pages = await walk('member-api', { ...view, limit: '3' }, async () => { if (added++ < 2) await batch('cardmarket', 5, { name: 'Rare', mapped: true }); });
      expect(new Set(pages.map(page => page.watermark))).toEqual(new Set([before]));
      expect(idsOf(pages)).toEqual(ids);
    }
    state.rowsRead = 100_000;
  });

  it('narrows a chain under way as soon as its source is revoked, its use closed or its evidence changed', async () => {
    const restore = `UPDATE member_price_source_releases SET revoked_at=NULL, member_api=true, evidence_version='${MEMBER_PRICE_REVIEW_VERSION}' WHERE source='cardmarket'`;
    for (const change of ['revoked_at=now()', 'member_api=false', `evidence_version='unreviewed'`]) for (const view of [{}, { sku: 'op-op01-001-en' }] as Record<string, string>[]) {
      const query = parseMemberPriceQuery(new URLSearchParams({ ...view, mode: 'history', limit: '2' }));
      const first = await readMemberPrices(actor, query, 'member-api');
      expect(first.count).toBe(2);
      await state.pool.query(`UPDATE member_price_source_releases SET ${change} WHERE source='cardmarket'`);
      try { expect(await readMemberPrices(actor, { ...query, cursor: first.nextCursor! }, 'member-api')).toMatchObject({ status: view.sku ? 'empty' : 'available', total: view.sku ? 0 : null, items: [], nextCursor: null, complete: true }); }
      finally { await state.pool.query(restore); }
      expect((await readMemberPrices(actor, { ...query, cursor: first.nextCursor! }, 'member-api')).items).toHaveLength(2);
    }
  });
});
