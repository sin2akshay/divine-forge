export type Game = 'poe1' | 'poe2';

export interface TradeLocation {
  game: Game;
  league: string;
  /** Search id; absent on the bare league page. */
  id?: string;
  /** "live" when the URL ends in /live. */
  live: boolean;
}

/**
 * Parses trade site URLs of both PoE 2 trade sites and the PoE 1 one:
 *   https://pathofexile2.com/trade/search/...        (new PoE 2 site)
 *   https://www.pathofexile.com/trade2/search/...    (old PoE 2 site)
 * For example
 *   https://www.pathofexile.com/trade2/search/poe2/Standard/abc123
 *   https://www.pathofexile.com/trade/search/Standard/abc123/live
 *   https://www.pathofexile.com/trade2/exchange/poe2/Standard/xyz
 */
export function parseTradeUrl(raw: string): TradeLocation | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\./, '');
  const parts = u.pathname.split('/').filter(Boolean).map(decodeURIComponent);
  const root = parts[0];
  let game: Game;
  if (host === 'pathofexile.com' && root === 'trade2') game = 'poe2'; // old PoE 2 trade site
  else if (host === 'pathofexile.com' && root === 'trade') game = 'poe1';
  else if (host === 'pathofexile2.com' && root === 'trade') game = 'poe2'; // new PoE 2 trade site
  else return null;
  const kind = parts[1];
  if (kind !== 'search' && kind !== 'exchange') return null;
  // PoE 2 urls may carry a realm segment ("poe2") before the league.
  const rest = parts.slice(2);
  if (game === 'poe2' && rest[0] === 'poe2') rest.shift();
  const league = rest[0];
  if (!league) return null;
  const id = (rest[1] && rest[1] !== 'live' ? rest[1] : undefined) ?? u.searchParams.get('q') ?? undefined;
  return { game, league, id, live: rest[rest.length - 1] === 'live' };
}

/** Same search regardless of query string, hash or trailing slash. */
export function canonicalUrl(raw: string): string {
  const u = new URL(raw);
  return `${u.origin}${u.pathname.replace(/\/+$/, '')}`;
}

/**
 * API root of the site a search lives on. The new site (pathofexile2.com) serves PoE 2 under /api/trade, the older one
 * (pathofexile.com/trade2) under /api/trade2: both match the first segment of the page address.
 */
export function apiBase(raw: string): string {
  const u = new URL(raw);
  return `${u.origin}/api/${u.pathname.split('/').filter(Boolean)[0]}`;
}
