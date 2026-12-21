import { decodeSearchId, describeQuery, statIds } from '../lib/query';
import { defaultTitle } from '../lib/model';
import { parseTradeUrl } from '../lib/url';

const cache = new Map<string, string>();
let statTexts: Map<string, string> | null = null;
let statsLoading: Promise<void> | null = null;

/** Loads the trade site's stat id to text list once per page load (same site, so no extra permission). */
async function loadStatTexts(): Promise<void> {
  const base = `${location.origin}/api/${location.pathname.startsWith('/trade2') || location.hostname.includes('pathofexile2') ? 'trade2' : 'trade'}/data/stats`;
  try {
    const res = await fetch(base, { credentials: 'include' });
    const json = (await res.json()) as { result?: Array<{ entries?: Array<{ id: string; text: string }> }> };
    statTexts = new Map();
    for (const g of json.result ?? []) for (const e of g.entries ?? []) statTexts.set(e.id, e.text);
  } catch {
    statTexts = new Map(); // fall back to "N stats"
  }
}

/** Readable title for a search URL: item name or type, category and key stats. Falls back to a plain label. */
export async function titleFor(url: string): Promise<string> {
  const hit = cache.get(url);
  if (hit) return hit;
  const loc = parseTradeUrl(url);
  let title = defaultTitle(url);
  if (loc?.id) {
    const payload = await decodeSearchId(loc.id);
    if (payload) {
      if (statIds(payload).length && !statTexts) await (statsLoading ??= loadStatTexts());
      const label = describeQuery(payload, (id) => statTexts?.get(id));
      if (label) title = label;
    }
  }
  cache.set(url, title);
  return title;
}

const LOOKS_RAW = /^(Search|Bulk)(?: in)?(?: \([^)]*\))?$|H4sI/;
export const needsBetterTitle = (title: string): boolean => LOOKS_RAW.test(title);

/** Drops a trailing " (League)" that older versions added, when it is the league of the entry's own URL. */
export function stripLeague(title: string, url: string): string {
  const league = parseTradeUrl(url)?.league;
  if (!league) return title;
  const suffix = ` (${league})`;
  return title.endsWith(suffix) && title.length > suffix.length ? title.slice(0, -suffix.length) : title;
}
