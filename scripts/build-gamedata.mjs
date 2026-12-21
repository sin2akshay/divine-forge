// Regenerates src/data/bases.json from RePoE (MIT, https://github.com/repoe-fork/repoe).
// Run with `npm run data` when a new patch adds base items. The result is committed, so normal builds need no network.
// Usage: node scripts/build-gamedata.mjs [path-to-base_items.json]   (defaults to the hosted PoE 2 export)
import { readFile, writeFile } from 'node:fs/promises';

const URL_ = 'https://repoe-fork.github.io/poe2/base_items.min.json';
const SKIP_CLASSES = new Set(['HiddenItem', 'Active Skill Gem', 'Support Skill Gem', 'Meta Skill Gem']);

const src = process.argv[2];
const raw = src ? await readFile(src, 'utf8') : await (await fetch(URL_)).text();
const all = JSON.parse(raw);

// Wearable and wieldable bases only: those are what the trade site's "type" filter takes.
const seen = new Map();
for (const v of Object.values(all)) {
  if (v.domain !== 'item' || v.release_state !== 'released' || SKIP_CLASSES.has(v.item_class) || !v.name) continue;
  if (!seen.has(v.name)) seen.set(v.name, [v.name, v.item_class, v.drop_level ?? 1]);
}
const rows = [...seen.values()].sort((a, b) => a[1].localeCompare(b[1]) || a[2] - b[2] || a[0].localeCompare(b[0]));
await writeFile(new URL('../src/data/bases.json', import.meta.url), JSON.stringify({ source: 'RePoE (repoe-fork), MIT', columns: ['name', 'itemClass', 'dropLevel'], rows }) + '\n');
console.log(`wrote ${rows.length} bases`);
