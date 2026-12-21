// Builds dist/chrome and dist/firefox from the same sources.
// Only the manifest differs between the two targets.
import { build, context } from 'esbuild';
import { mkdir, writeFile, readFile, copyFile, cp } from 'node:fs/promises';
import { execSync } from 'node:child_process';

const watch = process.argv.includes('--watch');
const zip = process.argv.includes('--zip');
const pkg = JSON.parse(await readFile('package.json', 'utf8'));

const base = {
  manifest_version: 3,
  name: 'Divine Forge',
  version: pkg.version,
  description: 'Bookmarks, history, command palette and price hints for the Path of Exile 2 trade site.',
  permissions: ['storage', 'notifications'],
  host_permissions: ['https://www.pathofexile.com/*', 'https://pathofexile2.com/*', 'https://www.pathofexile2.com/*', 'https://poe.ninja/*'],
  action: { default_title: 'Toggle Divine Forge' },
  icons: { 16: 'icon-16.png', 48: 'icon-48.png', 128: 'icon-128.png' },
  web_accessible_resources: [
    {
      resources: ['folder-icons/*', 'icon-48.png'],
      matches: ['https://www.pathofexile.com/*', 'https://pathofexile2.com/*', 'https://www.pathofexile2.com/*'],
    },
  ],
  content_scripts: [
    {
      matches: [
        'https://www.pathofexile.com/trade/*',
        'https://www.pathofexile.com/trade2/*',
        'https://pathofexile2.com/trade/*',
        'https://www.pathofexile2.com/trade/*',
      ],
      js: ['content.js'],
      run_at: 'document_idle',
    },
  ],
};

const manifests = {
  chrome: { ...base, background: { service_worker: 'background.js', type: 'module' } },
  firefox: {
    ...base,
    background: { scripts: ['background.js'] },
    browser_specific_settings: {
      gecko: { id: 'divine-forge@sin2akshay.github.io', strict_min_version: '115.0' },
    },
  },
};

const common = {
  bundle: true,
  target: 'es2022',
  sourcemap: false,
  logLevel: 'info',
  define: { __VERSION__: JSON.stringify(pkg.version) },
};

for (const target of Object.keys(manifests)) {
  const out = `dist/${target}`;
  await mkdir(out, { recursive: true });
  for (const n of [16, 48, 128]) await copyFile(`icons/icon-${n}.png`, `${out}/icon-${n}.png`);
  await cp('assets/folder-icons', `${out}/folder-icons`, { recursive: true });
  await writeFile(`${out}/manifest.json`, JSON.stringify(manifests[target], null, 2));
  const opts = {
    ...common,
    entryPoints: { content: 'src/content/index.ts', background: 'src/background.ts' },
    outdir: out,
    format: 'iife',
    loader: { '.css': 'text' },
  };
  if (watch) await (await context(opts)).watch();
  else await build(opts);
  if (zip) execSync(`cd ${out} && zip -qr ../divine-forge-${target}-${pkg.version}.zip .`);
}
