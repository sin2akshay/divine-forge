// Renders icons/icon.svg to the PNG sizes the browsers need. Run: node scripts/make-icons.mjs
import { Resvg } from '@resvg/resvg-js';
import { readFile, writeFile } from 'node:fs/promises';

const svg = await readFile('icons/icon.svg', 'utf8');
for (const size of [16, 48, 128]) {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
  await writeFile(`icons/icon-${size}.png`, png);
  console.log(`icons/icon-${size}.png`);
}
