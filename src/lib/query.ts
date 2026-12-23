/**
 * The new trade site puts the whole search in the address instead of a short id:
 *   /trade/search/<league>/H4sIAAAAAAAA...   (base64url of a gzip-compressed JSON query)
 * These helpers decode it and turn it into a readable label.
 */

export const isEncodedSearchId = (id: string): boolean => id.startsWith('H4sI'); // base64 of the gzip magic bytes

function base64UrlToBytes(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=');
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/** The reverse of decodeSearchId, the way the new site builds its own addresses from a query. */
export async function encodeSearchState(query: unknown): Promise<string> {
  const stream = new Blob([JSON.stringify(query)]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

/** Returns the decoded JSON, or null if the id is not an encoded search. */
export async function decodeSearchId(id: string): Promise<unknown | null> {
  if (!isEncodedSearchId(id)) return null;
  try {
    const stream = new Blob([base64UrlToBytes(id) as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'));
    return JSON.parse(await new Response(stream).text());
  } catch {
    return null;
  }
}

interface Obj { [k: string]: unknown }
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

/** Accepts both {query: {...}} (the API request shape) and a bare query object. */
export function queryOf(payload: unknown): Obj | null {
  if (!isObj(payload)) return null;
  return isObj(payload.query) ? payload.query : payload;
}

/** "weapon.bow" -> "Bow", "armour.helmet" -> "Helmet", "accessory.ring" -> "Ring". */
export function categoryLabel(option: string): string {
  const last = option.split('.').pop() ?? option;
  const words = last.replace(/[_-]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Ids of the stat filters in a query, in order, skipping disabled ones. */
export function statIds(payload: unknown): string[] {
  const q = queryOf(payload);
  const groups = q && Array.isArray(q.stats) ? q.stats : [];
  const ids: string[] = [];
  for (const g of groups) {
    if (!isObj(g) || !Array.isArray(g.filters)) continue;
    for (const f of g.filters) {
      if (isObj(f) && typeof f.id === 'string' && !f.disabled) ids.push(f.id);
    }
  }
  return ids;
}

const shorten = (s: string, n = 34) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}\u2026` : s);

/**
 * A readable label for a saved search, taken the way Better Trading does: the item name or type that was searched for,
 * otherwise the category with its rarity ("Ring (Rare)"). Stat filters are never part of the name. Null when there is
 * nothing to name it by, so the caller can ask the person.
 */
export function describeQuery(payload: unknown): string | null {
  const q = queryOf(payload);
  if (!q) return null;
  const nameOf = (v: unknown) => str(v) ?? (isObj(v) ? str(v.option) : undefined);
  const name = nameOf(q.name);
  const type = nameOf(q.type);
  const term = str(q.term);
  const filters = isObj(q.filters) ? q.filters : {};
  const typeFilters = isObj(filters.type_filters) && isObj(filters.type_filters.filters) ? filters.type_filters.filters : {};
  const category = isObj(typeFilters.category) ? str(typeFilters.category.option) : undefined;
  const rarity = isObj(typeFilters.rarity) ? str(typeFilters.rarity.option) : undefined;

  const subject = [name, type].filter(Boolean).join(' ') || term;
  if (subject) return subject;
  if (!category) return null;
  return rarity ? `${categoryLabel(category)} (${categoryLabel(rarity)})` : categoryLabel(category);
}
