import { describe, expect, it } from 'vitest';
import { needsBetterTitle, stripLeague } from '../src/content/titles';
import { defaultTitle } from '../src/lib/model';

const URL2 = 'https://www.pathofexile.com/trade2/search/poe2/Conquerors%20of%20Wraeclast/abc123';

describe('saved search names', () => {
  it('leaves the league out of the default name', () => {
    expect(defaultTitle(URL2)).toBe('Search abc123');
    expect(defaultTitle('https://www.pathofexile.com/trade2/search/poe2/Standard')).toBe('Search');
  });
  it('strips the league suffix older versions added', () => {
    const url = 'https://www.pathofexile.com/trade2/search/poe2/Standard/abc123';
    expect(stripLeague('Gale Strike Longbow, 2 stats (Standard)', url)).toBe('Gale Strike Longbow, 2 stats');
    expect(stripLeague('Search (Standard)', url)).toBe('Search');
    expect(stripLeague('My bow (Hardcore)', url)).toBe('My bow (Hardcore)');
    expect(stripLeague('(Standard)', url)).toBe('(Standard)');
  });
  it('still treats bare and old placeholder names as unreadable', () => {
    for (const t of ['Search', 'Bulk', 'Search (Standard)', 'Bulk (Standard)', 'Search H4sIAAAA']) expect(needsBetterTitle(t), t).toBe(true);
    expect(needsBetterTitle('Search abc123')).toBe(false);
    expect(needsBetterTitle('Gale Strike Longbow')).toBe(false);
  });
});
