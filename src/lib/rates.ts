/** Currency rates from poe.ninja's PoE 2 exchange overview, as "divine orbs per one unit". */
export interface RatesTable {
  league: string;
  fetchedAt: number;
  /** normalizeName(currency name) -> value of one unit, in divine orbs. */
  divine: Record<string, number>;
}

export const RATES_TTL_MS = 60 * 60 * 1000; // poe.ninja refreshes PoE 2 data about hourly
export const NINJA_BASE = 'https://poe.ninja/poe2/api/economy/exchange/current/overview';

export const normalizeName = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]+/g, '');

interface OverviewPayload {
  lines?: Array<{ id: string; primaryValue: number }>;
  items?: Array<{ id: string; name: string }>;
  core?: { primary?: string; items?: Array<{ id: string; name: string }> };
}

/**
 * poe.ninja quotes each line's primaryValue in the "primary" currency of the overview (divine orbs for PoE 2).
 * Returns null when the payload is not in that shape, so a format change fails closed instead of showing wrong prices.
 */
export function parseOverview(payload: unknown, league: string, now = Date.now()): RatesTable | null {
  const p = payload as OverviewPayload | null;
  if (!p || !Array.isArray(p.lines) || p.core?.primary !== 'divine') return null;
  const names = new Map<string, string>();
  for (const i of [...(p.items ?? []), ...(p.core?.items ?? [])]) names.set(i.id, i.name);
  const divine: Record<string, number> = {};
  for (const l of p.lines) {
    const name = names.get(l.id);
    if (name && typeof l.primaryValue === 'number' && l.primaryValue > 0) divine[normalizeName(name)] = l.primaryValue;
  }
  divine[normalizeName('Divine Orb')] = 1;
  if (!divine[normalizeName('Exalted Orb')]) return null;
  return { league, fetchedAt: now, divine };
}

export const isFresh = (t: RatesTable | undefined, now = Date.now()): boolean => !!t && now - t.fetchedAt < RATES_TTL_MS;

export const overviewUrl = (league: string): string => `${NINJA_BASE}?league=${encodeURIComponent(league)}&type=Currency`;
