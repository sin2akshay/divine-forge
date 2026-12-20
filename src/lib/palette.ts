export interface PaletteEntry {
  kind: 'bookmark' | 'history' | 'action';
  title: string;
  hint: string;
  run: () => void;
}

/** Every word of the query must appear in the title, in any order. Earlier matches rank higher. */
export function filterEntries<T extends { title: string; kind: string }>(entries: T[], query: string, limit = 8): T[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return entries.slice(0, limit);
  const kindRank: Record<string, number> = { bookmark: 0, action: 1, history: 2 };
  return entries
    .map((e) => {
      const t = e.title.toLowerCase();
      if (!words.every((w) => t.includes(w))) return null;
      const pos = Math.min(...words.map((w) => t.indexOf(w)));
      return { e, score: pos + (kindRank[e.kind] ?? 3) * 100 };
    })
    .filter((x): x is { e: T; score: number } => x !== null)
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map((x) => x.e);
}
