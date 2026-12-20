import { describe, expect, it } from 'vitest';
import { parseTradeUrl, canonicalUrl } from '../src/lib/url';
import { parsePrice, describeEquivalent, toDivine } from '../src/lib/price';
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
  const rates = { exaltedPerDivine: 150, chaosPerDivine: 50 };
  it('parses trade site price text', () => {
    expect(parsePrice('~price 3 Divine Orb')).toEqual({ amount: 3, currency: 'divine' });
    expect(parsePrice('40 Exalted Orb')).toEqual({ amount: 40, currency: 'exalted' });
    expect(parsePrice('1.5 divine')).toEqual({ amount: 1.5, currency: 'divine' });
    expect(parsePrice('no price')).toBeNull();
    expect(parsePrice('5 Mirror Shard')).toBeNull();
  });
  it('converts and describes', () => {
    expect(toDivine({ amount: 75, currency: 'exalted' }, rates)).toBe(0.5);
    expect(describeEquivalent({ amount: 3, currency: 'divine' }, rates)).toBe('about 450 ex');
    expect(describeEquivalent({ amount: 300, currency: 'exalted' }, rates)).toBe('about 2 div');
    expect(describeEquivalent({ amount: 30, currency: 'exalted' }, rates)).toBe('about 30 ex');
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
