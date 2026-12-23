import { apiBase, parseTradeUrl } from './url';
import { isEncodedSearchId } from './query';

export interface LiveTarget {
  /** WebSocket address of the live feed. */
  socketUrl: string;
  /** Address that turns listing ids into item details. */
  fetchBase: string;
  searchId: string;
  /** Appended to fetch requests, as the site does for PoE 2. */
  realmQuery: string;
}

/**
 * Builds the live search addresses from a saved search URL, on the same host the search lives on.
 * Shapes follow the site's own scripts: <api>/live/poe2/<league>/<id> and <api>/fetch/<ids>?query=<id>&realm=poe2.
 * These are not documented by GGG, so they are kept in this one function.
 */
export function liveTarget(searchUrl: string, resolvedId?: string): LiveTarget | null {
  const loc = parseTradeUrl(searchUrl);
  if (!loc?.id || searchUrl.includes('/exchange/')) return null;
  // An encoded search has no live feed of its own: it needs a stored search id first (see needsSearchId).
  const id = resolvedId ?? (isEncodedSearchId(loc.id) ? undefined : loc.id);
  if (!id) return null;
  const base = apiBase(searchUrl);
  const league = encodeURIComponent(loc.league);
  const realm = loc.game === 'poe2' ? 'poe2/' : '';
  return {
    socketUrl: `${base.replace(/^http/, 'ws')}/live/${realm}${league}/${id}`,
    fetchBase: `${base}/fetch/`,
    searchId: id,
    realmQuery: loc.game === 'poe2' ? '&realm=poe2' : '',
  };
}

/** True for urls that carry the whole search (new trade site) instead of a short stored id. */
export function needsSearchId(searchUrl: string): boolean {
  const loc = parseTradeUrl(searchUrl);
  return !!loc?.id && isEncodedSearchId(loc.id) && !searchUrl.includes('/exchange/');
}

export interface LiveMessage {
  /** What to put in the fetch address: listing ids, or the one result token the new site sends. */
  ids: string[];
  /** How many listings are new. */
  count: number;
}

/**
 * The new site sends {"auth":true} on connect and then {"count":2,"result":"<token>"}; the older shape is
 * {"new":["id1","id2"]}. Anything else gives null.
 */
export function parseLiveMessage(data: unknown): LiveMessage | null {
  if (typeof data !== 'string') return null;
  try {
    const m = JSON.parse(data) as { new?: unknown; count?: unknown; result?: unknown };
    if (typeof m.result === 'string' && m.result && typeof m.count === 'number' && m.count > 0) return { ids: [m.result], count: m.count };
    const ids = Array.isArray(m.new) ? m.new.filter((x): x is string => typeof x === 'string') : [];
    return ids.length ? { ids, count: ids.length } : null;
  } catch {
    return null;
  }
}

/** True for the message that says the site accepted the live search. */
export const isLiveAuth = (data: unknown): boolean => typeof data === 'string' && /"auth"\s*:\s*true/.test(data);

/** Seconds to wait before the next reconnect, matching the site's own script; null means give up. */
export function reconnectDelay(closeCode: number | undefined, attempts: number): number | null {
  if (closeCode === 1013 || attempts >= 5) return null; // 1013: the account is rate limited
  return closeCode === 1012 ? 30 : Math.min(10 + attempts * 5, 60); // 1012: server restart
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
