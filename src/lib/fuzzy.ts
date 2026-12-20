/**
 * Prefixes a stat search with "~" so the trade site matches loosely (word parts, any order).
 * Returns the new value and caret position, or null when nothing should change.
 */
export function withFuzzyPrefix(value: string, caret: number | null, inputType: string): { value: string; caret: number } | null {
  if (!value || value.startsWith('~')) return null;
  if (inputType.startsWith('delete')) return null; // let people remove the tilde if they want an exact search
  return { value: `~${value}`, caret: (caret ?? value.length) + 1 };
}
