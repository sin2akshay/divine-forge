export type Currency = 'divine' | 'exalted' | 'chaos';
export interface Price {
  amount: number;
  currency: Currency;
}
export interface Rates {
  exaltedPerDivine: number;
  chaosPerDivine: number;
}

const NAMES: Array<[RegExp, Currency]> = [
  [/divine/i, 'divine'],
  [/exalted|\bex\b/i, 'exalted'],
  [/chaos/i, 'chaos'],
];

/** Reads "~price 3 Divine Orb", "40 Exalted Orb" and similar text from a result row. */
export function parsePrice(text: string): Price | null {
  const m = text.replace(/\s+/g, ' ').match(/(\d+(?:[.,]\d+)?)\s*(?:x\s*)?([A-Za-z][A-Za-z ]{1,24})/);
  if (!m || !m[1] || !m[2]) return null;
  const amount = Number(m[1].replace(',', '.'));
  const cur = NAMES.find(([re]) => re.test(m[2]!));
  if (!cur || !Number.isFinite(amount) || amount <= 0) return null;
  return { amount, currency: cur[1] };
}

export function toDivine(p: Price, r: Rates): number {
  if (p.currency === 'divine') return p.amount;
  if (p.currency === 'exalted') return p.amount / r.exaltedPerDivine;
  return p.amount / r.chaosPerDivine;
}

export function toExalted(p: Price, r: Rates): number {
  return toDivine(p, r) * r.exaltedPerDivine;
}

const trim = (n: number) => (n >= 100 ? Math.round(n) : Math.round(n * 100) / 100).toString();

/** "about 1.2 div" for cheap items, "about 540 ex" for expensive ones. */
export function describeEquivalent(p: Price, r: Rates): string {
  if (p.currency === 'divine') return `about ${trim(toExalted(p, r))} ex`;
  const div = toDivine(p, r);
  return div >= 0.5 ? `about ${trim(div)} div` : `about ${trim(toExalted(p, r))} ex`;
}
