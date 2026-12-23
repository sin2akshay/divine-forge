import { describe, expect, it } from 'vitest';
import { parseTradeUrl, canonicalUrl } from '../src/lib/url';
import { parsePrice, describeEquivalent } from '../src/lib/price';
import { parseOverview, normalizeName, isFresh, RATES_TTL_MS } from '../src/lib/rates';
import { filterEntries } from '../src/lib/palette';
import {
  addBookmark, addFolder, emptyState, moveBookmark, normalize, recordHistory, removeFolder, HISTORY_LIMIT, DEFAULT_FOLDER,
} from '../src/lib/model';

const U = 'https://www.pathofexile.com/trade2/search/poe2/Standard/abc123';

describe('parseTradeUrl', () => {
  it('reads PoE2 search urls', () => {
    expect(parseTradeUrl(U)).toEqual({ game: 'poe2', league: 'Standard', id: 'abc123', live: false });
  });
  it('reads PoE1 live urls', () => {
    expect(parseTradeUrl('https://www.pathofexile.com/trade/search/Standard/xyz/live')).toEqual({ game: 'poe1', league: 'Standard', id: 'xyz', live: true });
  });
  it('reads the bare league page and exchange urls', () => {
    expect(parseTradeUrl('https://www.pathofexile.com/trade2/search/poe2/Standard')?.id).toBeUndefined();
    expect(parseTradeUrl('https://www.pathofexile.com/trade2/exchange/poe2/Standard/q1')?.id).toBe('q1');
  });
  it('reads the new pathofexile2.com trade site', () => {
    expect(parseTradeUrl('https://pathofexile2.com/trade/search/Standard/abc')).toEqual({ game: 'poe2', league: 'Standard', id: 'abc', live: false });
    expect(parseTradeUrl('https://www.pathofexile2.com/trade/search/poe2/Standard/abc/live')?.live).toBe(true);
    expect(parseTradeUrl('https://pathofexile2.com/trade/exchange/Standard/q')?.id).toBe('q');
    expect(parseTradeUrl('https://pathofexile2.com/trade2/search/Standard/abc')).toBeNull();
  });
  it('rejects other sites and pages', () => {
    expect(parseTradeUrl('https://example.com/trade2/search/poe2/Standard/a')).toBeNull();
    expect(parseTradeUrl('https://www.pathofexile.com/forum')).toBeNull();
    expect(parseTradeUrl('nonsense')).toBeNull();
  });
  it('canonicalises', () => {
    expect(canonicalUrl(U + '/?x=1#y')).toBe(U);
  });
});

describe('price', () => {
  // Shape taken from a live poe.ninja PoE 2 response (values are divine orbs per unit).
  const payload = {
    core: { primary: 'divine', items: [{ id: 'divine', name: 'Divine Orb' }, { id: 'exalted', name: 'Exalted Orb' }, { id: 'chaos', name: 'Chaos Orb' }] },
    items: [{ id: 'exalted', name: 'Exalted Orb' }, { id: 'chaos', name: 'Chaos Orb' }, { id: 'annul', name: 'Orb of Annulment' }],
    lines: [{ id: 'exalted', primaryValue: 0.003382 }, { id: 'chaos', primaryValue: 0.04486 }, { id: 'annul', primaryValue: 0.2814 }, { id: 'divine', primaryValue: 1 }],
  };
  const table = parseOverview(payload, 'Standard', 1000)!;
  it('parses trade site price text', () => {
    expect(parsePrice('~price 3 Divine Orb')).toEqual({ amount: 3, currency: 'Divine Orb' });
    expect(parsePrice('40 Exalted Orb')).toEqual({ amount: 40, currency: 'Exalted Orb' });
    expect(parsePrice('1.5 Orb of Annulment')).toEqual({ amount: 1.5, currency: 'Orb of Annulment' });
    expect(parsePrice('no price')).toBeNull();
  });
  it('builds a rates table and rejects unexpected payloads', () => {
    expect(table.divine[normalizeName('Chaos Orb')]).toBe(0.04486);
    expect(parseOverview({ lines: [], core: { primary: 'chaos' } }, 'x')).toBeNull();
    expect(parseOverview(null, 'x')).toBeNull();
    expect(parseOverview({ lines: [{ id: 'chaos', primaryValue: 1 }], items: [{ id: 'chaos', name: 'Chaos Orb' }], core: { primary: 'divine' } }, 'x')).toBeNull();
  });
  it('describes equivalents', () => {
    expect(describeEquivalent({ amount: 3, currency: 'Divine Orb' }, table)).toBe('about 887 ex');
    expect(describeEquivalent({ amount: 15, currency: 'Chaos Orb' }, table)).toBe('about 0.67 div');
    expect(describeEquivalent({ amount: 5, currency: 'Chaos Orb' }, table)).toBe('about 66.32 ex');
    expect(describeEquivalent({ amount: 20, currency: 'Orb of Annulment' }, table)).toBe('about 5.63 div');
    expect(describeEquivalent({ amount: 40, currency: 'Exalted Orb' }, table)).toBeNull();
    expect(describeEquivalent({ amount: 2, currency: 'Mystery Orb' }, table)).toBeNull();
  });
  it('knows when the cache is stale', () => {
    expect(isFresh(table, 1000 + RATES_TTL_MS - 1)).toBe(true);
    expect(isFresh(table, 1000 + RATES_TTL_MS)).toBe(false);
    expect(isFresh(undefined)).toBe(false);
  });
});

describe('palette filter', () => {
  const e = [
    { kind: 'history', title: 'Lightning bow' },
    { kind: 'bookmark', title: 'Bow upgrades' },
    { kind: 'action', title: 'Toggle side panel' },
  ];
  it('matches every word and ranks bookmarks first', () => {
    expect(filterEntries(e, 'bow').map((x) => x.title)).toEqual(['Bow upgrades', 'Lightning bow']);
    expect(filterEntries(e, 'bow light').map((x) => x.title)).toEqual(['Lightning bow']);
    expect(filterEntries(e, 'zzz')).toEqual([]);
  });
});

describe('model', () => {
  it('does not duplicate bookmarks in a folder', () => {
    let s = addBookmark(emptyState(), U, 'a');
    s = addBookmark(s, U + '/', 'b');
    expect(s.bookmarks).toHaveLength(1);
  });
  it('moves bookmarks and falls back when a folder is deleted', () => {
    let s = addFolder(emptyState(), 'Flips');
    const folder = s.folders[1]!;
    s = addBookmark(s, U, 'a', folder.id);
    expect(s.bookmarks[0]!.folderId).toBe(folder.id);
    s = removeFolder(s, folder.id);
    expect(s.bookmarks[0]!.folderId).toBe(DEFAULT_FOLDER);
    expect(moveBookmark(s, s.bookmarks[0]!.id, 'missing')).toBe(s);
  });
  it('keeps history unique, newest first, capped', () => {
    let s = emptyState();
    for (let i = 0; i < HISTORY_LIMIT + 10; i++) s = recordHistory(s, `https://www.pathofexile.com/trade2/search/poe2/Standard/id${i}`, 't', i);
    expect(s.history).toHaveLength(HISTORY_LIMIT);
    s = recordHistory(s, 'https://www.pathofexile.com/trade2/search/poe2/Standard/id30', 't', 999);
    expect(s.history[0]!.url.endsWith('id30')).toBe(true);
    expect(s.history).toHaveLength(HISTORY_LIMIT);
    expect(recordHistory(s, 'https://example.com', 't')).toBe(s);
  });
  it('normalizes missing data', () => {
    expect(normalize(undefined).folders[0]!.id).toBe(DEFAULT_FOLDER);
    expect(normalize({ bookmarks: [] }).settings.showPriceHints).toBe(true);
  });
});

describe('archiving', () => {
  it('archives and restores, sending a search to the top level when its folder is archived', async () => {
    const m = await import('../src/lib/model');
    let st = m.addBookmark(m.addFolder(m.emptyState(), 'F'), 'https://www.pathofexile.com/trade2/search/poe2/Standard/a', 't');
    const fid = st.folders[1]!.id;
    const bid = st.bookmarks[0]!.id;
    st = m.reorderBookmark(st, bid, fid, null);
    st = m.setBookmarkArchived(st, bid, true);
    expect(st.bookmarks[0]!.archived).toBe(true);
    st = m.setFolderArchived(st, fid, true);
    st = m.setBookmarkArchived(st, bid, false);
    expect(st.bookmarks[0]!.archived).toBeUndefined();
    expect(st.bookmarks[0]!.folderId).toBe(m.DEFAULT_FOLDER);
    expect(m.setFolderArchived(st, m.DEFAULT_FOLDER, true)).toBe(st);
    expect(m.setFolderArchived(m.setFolderArchived(st, fid, true), fid, false).folders[1]!.archived).toBeUndefined();
  });
});

describe('markup of the live site', () => {
  it('reads a price written with a multiplication sign, and a tagged multi-line stat', async () => {
    const { parsePrice } = await import('../src/lib/price');
    const { statNeedle, matchesAny } = await import('../src/lib/highlight');
    expect(parsePrice('Asking Price: 1\u00d7Orb of Augmentation')).toEqual({ amount: 1, currency: 'Orb of Augmentation' });
    expect(parsePrice('Exact Price: 2.5\u00d7Divine Orb')).toEqual({ amount: 2.5, currency: 'Divine Orb' });
    expect(matchesAny([statNeedle('explicit #% to Cold Resistance')!], '+36% to Cold Resistance')).toBe(true);
    expect(matchesAny([statNeedle('explicit Adds # to # Fire Damage \u21b5 Burns')!], 'Adds 1 to 2 Fire DamageBurns')).toBe(true);
  });
});
