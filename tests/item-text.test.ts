import { decodeSearchId } from '../src/lib/query';
import { describe, expect, it } from 'vitest';
import { baseCount, findBase, parseItemText, searchQueryFor, searchUrlFor } from '../src/lib/item-text';

const rare = `Item Class: Bows
Rarity: Rare
Gale Strike
Crude Bow
--------
Item Level: 80
`;

describe('item text', () => {
  it('ships a base list', () => {
    expect(baseCount).toBeGreaterThan(500);
    expect(findBase('crude bow')?.itemClass).toBe('Bow');
  });
  it('parses a rare', () => {
    const p = parseItemText(rare)!;
    expect(p.base.name).toBe('Crude Bow');
    expect(p.name).toBe('Gale Strike');
    expect(p.itemLevel).toBe(80);
  });
  it('finds the base inside a magic name', () => {
    expect(parseItemText('Rarity: Magic\nSturdy Crude Bow of Haste\n')?.base.name).toBe('Crude Bow');
  });
  it('rejects ordinary text', () => {
    expect(parseItemText('hello world')).toBeNull();
    expect(parseItemText('Rarity: Rare\nNo Such Thing\nNot A Base\n')).toBeNull();
  });
  it('builds a same-league search url', async () => {
    const p = parseItemText(rare)!;
    expect(searchQueryFor(p)).toMatchObject({ query: { type: 'Crude Bow' } });
    const old = (await searchUrlFor(p, { href: 'https://www.pathofexile.com/trade2/search/poe2/Standard/abc' }))!;
    expect(old.startsWith('https://www.pathofexile.com/trade2/search/poe2/Standard?q=')).toBe(true);
    const url = (await searchUrlFor(p, { href: 'https://pathofexile2.com/trade/search/poe2/Standard' }))!;
    const [prefix, state] = [url.slice(0, url.lastIndexOf('/')), url.slice(url.lastIndexOf('/') + 1)];
    expect(prefix).toBe('https://pathofexile2.com/trade/search/poe2/Standard');
    expect(await decodeSearchId(state)).toEqual(searchQueryFor(p).query);
  });
});
