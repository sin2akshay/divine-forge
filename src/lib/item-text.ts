import { encodeSearchState } from './query';
/**
 * Reads the text the game copies with Ctrl+C on an item and finds its base type, using the base list
 * generated from RePoE (src/data/bases.json, see scripts/build-gamedata.mjs).
 */
import data from '../data/bases.json';

export interface Base { name: string; itemClass: string; dropLevel: number }

const BASES: Base[] = (data.rows as [string, string, number][]).map(([name, itemClass, dropLevel]) => ({ name, itemClass, dropLevel }));
const BY_NAME = new Map(BASES.map((b) => [b.name.toLowerCase(), b]));
// Longest first, so "Advanced Dualstring Bow" wins over a shorter base it contains.
const LONGEST_FIRST = [...BASES].sort((a, b) => b.name.length - a.name.length);

export const baseCount = BASES.length;
export const findBase = (name: string): Base | undefined => BY_NAME.get(name.trim().toLowerCase());

export interface ParsedItem {
  rarity: string;
  /** The item's own name for rares and uniques, undefined for normal and magic items. */
  name?: string;
  base: Base;
  itemLevel?: number;
}

/** Returns null unless the text looks like a copied item whose base type is known. */
export function parseItemText(text: string): ParsedItem | null {
  const lines = text.replace(/\r/g, '').split('\n').map((l) => l.trim());
  const first = lines.findIndex((l) => l.length > 0);
  if (first < 0) return null;
  const itemClassLine = /^Item Class:/i.test(lines[first] ?? '');
  const rarityAt = lines.findIndex((l) => /^Rarity:/i.test(l));
  if (rarityAt < 0 || (!itemClassLine && rarityAt !== first)) return null;
  const rarity = (lines[rarityAt] ?? '').replace(/^Rarity:\s*/i, '').trim();
  // Name lines run until the first separator.
  const nameLines: string[] = [];
  for (let i = rarityAt + 1; i < lines.length && lines[i] !== '' && !/^-{4,}$/.test(lines[i] ?? ''); i++) nameLines.push(lines[i] ?? '');
  if (!nameLines.length) return null;
  const lvl = /^Item Level:\s*(\d+)/im.exec(text);
  const itemLevel = lvl?.[1] ? Number(lvl[1]) : undefined;

  const lastLine = nameLines[nameLines.length - 1] ?? '';
  let base = findBase(lastLine);
  if (!base) {
    // Magic items carry affix words in the base line ("Sturdy Crude Bow of Haste").
    const lower = lastLine.toLowerCase();
    base = LONGEST_FIRST.find((b) => lower.includes(b.name.toLowerCase()));
  }
  if (!base) return null;
  const name = nameLines.length > 1 ? nameLines[0] : undefined;
  return { rarity, name, base, itemLevel };
}

interface Obj { [k: string]: unknown }

/** A trade search for the pasted item's base type (for uniques, by name). */
export function searchQueryFor(item: ParsedItem): Obj {
  const query: Obj = { status: { option: 'online' }, stats: [{ type: 'and', filters: [] }] };
  if (item.rarity.toLowerCase() === 'unique' && item.name) { query.name = item.name; query.type = item.base.name; }
  else query.type = item.base.name;
  return { query, sort: { price: 'asc' } };
}

/**
 * Same page, new search: keeps the origin, trade root and league of `here`. The new site takes the whole query encoded
 * in the path; the older one takes it in ?q=.
 */
export async function searchUrlFor(item: ParsedItem, here: { href: string }): Promise<string | null> {
  let u: URL;
  try { u = new URL(here.href); } catch { return null; }
  const parts = u.pathname.split('/').filter(Boolean);
  const at = parts.indexOf('search');
  if (at < 0 || !parts[at + 1]) return null;
  const root = parts.slice(0, at + 1);
  if (parts[at + 1] === 'poe2' && parts[at + 2]) root.push('poe2', parts[at + 2] as string);
  else root.push(parts[at + 1] as string);
  const base = `${u.origin}/${root.join('/')}`;
  const search = searchQueryFor(item);
  if (u.hostname.replace(/^www\./, '') === 'pathofexile2.com') return `${base}/${await encodeSearchState(search.query)}`;
  return `${base}?q=${encodeURIComponent(JSON.stringify(search))}`;
}
