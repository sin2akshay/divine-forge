import { normalizeName, type RatesTable } from './rates';

export interface Price {
  amount: number;
  /** Currency name as shown on the trade site, e.g. "Divine Orb". */
  currency: string;
}

/** Reads "Asking Price: 1×Orb of Augmentation" (the site's markup), "40 Exalted Orb" and similar text from a result row. */
export function parsePrice(text: string): Price | null {
  const m = text.replace(/\s+/g, ' ').match(/(\d+(?:[.,]\d+)?)\s*(?:[x\u00d7]\s*)?([A-Za-z][A-Za-z' -]{1,40}?)\s*$/);
  if (!m || !m[1] || !m[2]) return null;
  const amount = Number(m[1].replace(',', '.'));
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return { amount, currency: m[2].trim() };
}

const DIVINE = normalizeName('Divine Orb');
const EXALTED = normalizeName('Exalted Orb');

export function toDivine(p: Price, t: RatesTable): number | null {
  const unit = t.divine[normalizeName(p.currency)];
  return unit === undefined ? null : p.amount * unit;
}

const trim = (n: number) => (n >= 100 ? Math.round(n) : Math.round(n * 100) / 100).toString();

/** "about 1.2 div" for valuable items, "about 540 ex" for cheaper ones. Null when the currency has no known rate. */
export function describeEquivalent(p: Price, t: RatesTable): string | null {
  const div = toDivine(p, t);
  const exUnit = t.divine[EXALTED];
  if (div === null || !exUnit) return null;
  const key = normalizeName(p.currency);
  if (key === DIVINE) return `about ${trim(div / exUnit)} ex`;
  if (key === EXALTED && div < 0.5) return null; // already the smallest useful unit
  return div >= 0.5 ? `about ${trim(div)} div` : `about ${trim(div / exUnit)} ex`;
}
