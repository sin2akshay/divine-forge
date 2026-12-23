const TYPE_TOKENS = ['explicit', 'implicit', 'pseudo', 'rune', 'crafted', 'enchant', 'fractured', 'scourge', 'veiled', 'desecrated', 'sanctum', 'corrupted'];

/**
 * Turns a stat filter title such as "explicit Adds # to # Physical Damage to Attacks"
 * into a regex that matches the same mod as printed on a result ("Adds 12 to 30 Physical Damage to Attacks").
 * Returns null for pseudo stats: they are sums of several mods and never appear as one line.
 */
export function statNeedle(title: string): RegExp | null {
  const squished = title.replace(/\s+/g, ' ').trim();
  const [first = '', ...rest] = squished.split(' ');
  const hasToken = TYPE_TOKENS.includes(first.toLowerCase());
  if (hasToken && first.toLowerCase() === 'pseudo') return null;
  const template = hasToken ? rest.join(' ') : squished;
  if (!template) return null;
  const escaped = template.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = escaped.replace(/#/g, '[+\\-]?\\d+(?:\\.\\d+)?').replace(/\s*↵\s*/g, '\\s*').replace(/\s+/g, '\\s+');
  return new RegExp(`^\\s*${pattern}\\s*$`, 'i');
}

export function matchesAny(needles: RegExp[], modText: string): boolean {
  const text = modText.replace(/\s+/g, ' ').trim();
  return needles.some((n) => n.test(text));
}
