import { describe, expect, it } from 'vitest';
import { gzipSync } from 'node:zlib';
import { categoryLabel, decodeSearchId, describeQuery, isEncodedSearchId, statIds } from '../src/lib/query';
import { defaultTitle } from '../src/lib/model';
import { parseTradeUrl } from '../src/lib/url';

const encode = (o: unknown) => gzipSync(Buffer.from(JSON.stringify(o))).toString('base64url');

const SEARCH = {
  query: {
    status: { option: 'online' },
    name: 'Gale Strike',
    type: 'Longbow',
    stats: [{ type: 'and', filters: [{ id: 'explicit.stat_1', value: { min: 10 } }, { id: 'explicit.stat_2' }, { id: 'explicit.stat_3', disabled: true }] }],
    filters: { type_filters: { filters: { category: { option: 'weapon.bow' } } } },
  },
  sort: { price: 'asc' },
};

describe('encoded searches', () => {
  it('recognises and decodes them', async () => {
    const id = encode(SEARCH);
    expect(id.startsWith('H4sI')).toBe(true);
    expect(isEncodedSearchId(id)).toBe(true);
    expect(await decodeSearchId(id)).toEqual(SEARCH);
    expect(await decodeSearchId('abc123')).toBeNull();
    expect(await decodeSearchId('H4sIbroken')).toBeNull();
  });
  it('lists enabled stat ids', () => {
    expect(statIds(SEARCH)).toEqual(['explicit.stat_1', 'explicit.stat_2']);
    expect(statIds({})).toEqual([]);
  });
  it('names a search by item name or type, never by its stat filters', () => {
    expect(describeQuery(SEARCH)).toBe('Gale Strike Longbow');
    expect(describeQuery({ type: { option: 'Heavy Belt' } })).toBe('Heavy Belt');
    expect(describeQuery({ query: { term: 'Tabula' } })).toBe('Tabula');
  });
  it('falls back to category and rarity, and to nothing for a search with only stat filters', () => {
    const cat = (option: string, rarity?: string) => ({ query: { filters: { type_filters: { filters: { category: { option }, ...(rarity ? { rarity: { option: rarity } } : {}) } } } } });
    expect(describeQuery(cat('accessory.ring'))).toBe('Ring');
    expect(describeQuery(cat('accessory.ring', 'rare'))).toBe('Ring (Rare)');
    expect(describeQuery({ query: { stats: [{ filters: [{ id: 'a' }, { id: 'b' }] }] } })).toBeNull();
    expect(describeQuery({ query: {} })).toBeNull();
    expect(describeQuery('nope')).toBeNull();
    expect(categoryLabel('weapon.two_hand_mace')).toBe('Two hand mace');
  });
  it('shows a short placeholder title instead of the encoded text', () => {
    const url = `https://pathofexile2.com/trade/search/Standard/${encode(SEARCH)}`;
    expect(parseTradeUrl(url)?.id).toBe(encode(SEARCH));
    expect(defaultTitle(url)).toBe('Search');
    expect(defaultTitle('https://www.pathofexile.com/trade2/search/poe2/Standard/abc123')).toBe('Search abc123');
  });
});
