import { parseTradeUrl } from './url';

export interface LiveTarget {
  /** WebSocket address of the live feed. */
  socketUrl: string;
  /** Address that turns listing ids into item details. */
  fetchBase: string;
  searchId: string;
}

/**
 * Builds the live search addresses from a saved search URL, on the same host the search lives on.
 * Shapes follow the trade site's API: /api/trade2/live/poe2/<league>/<id> and /api/trade2/fetch/<ids>?query=<id>.
 * These are not documented by GGG, so they are kept in this one function.
 */
export function liveTarget(searchUrl: string): LiveTarget | null {
  const loc = parseTradeUrl(searchUrl);
  if (!loc?.id || searchUrl.includes('/exchange/')) return null;
  const u = new URL(searchUrl);
  const league = encodeURIComponent(loc.league);
  const api = loc.game === 'poe2' ? 'trade2' : 'trade';
  const realm = loc.game === 'poe2' ? 'poe2/' : '';
  return {
    socketUrl: `wss://${u.host}/api/${api}/live/${realm}${league}/${loc.id}`,
    fetchBase: `${u.origin}/api/${api}/fetch/`,
    searchId: loc.id,
  };
}

/** Live messages look like {"new":["id1","id2"]}, plus {"auth":true} on connect. Anything else is ignored. */
export function parseLiveMessage(data: unknown): string[] {
  if (typeof data !== 'string') return [];
  try {
    const m = JSON.parse(data) as { new?: unknown };
    return Array.isArray(m.new) ? m.new.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

interface FetchResult {
  result?: Array<{
    listing?: { price?: { amount?: number; currency?: string }; account?: { name?: string } };
    item?: { name?: string; typeLine?: string; baseType?: string };
  } | null>;
}

/** "Gale Strike Longbow, 3 divine" for the first listing of a fetch response. */
export function describeFetch(payload: unknown): string | null {
  const first = (payload as FetchResult | null)?.result?.find(Boolean);
  if (!first?.item) return null;
  const name = [first.item.name, first.item.typeLine ?? first.item.baseType].filter(Boolean).join(' ').trim();
  const p = first.listing?.price;
  const price = p?.amount !== undefined && p.currency ? `, ${p.amount} ${p.currency}` : '';
  return `${name || 'New item'}${price}`;
}
