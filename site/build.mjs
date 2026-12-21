// Builds the project page into _site/ from CHANGELOG.md and the GitHub Releases. Run in CI: node site/build.mjs
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { parseChangelog, renderPage } from './render.mjs';

const repo = process.env.GITHUB_REPOSITORY ?? 'sin2akshay/divine-forge';
const token = process.env.GITHUB_TOKEN;

async function fetchReleases() {
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=50`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'divine-forge-site', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
    return await res.json();
  } catch (e) {
    console.warn(`Could not load releases (${e.message}); building without download links.`);
    return [];
  }
}

const [releases, md] = await Promise.all([fetchReleases(), readFile('CHANGELOG.md', 'utf8')]);
await mkdir('_site', { recursive: true });
await writeFile('_site/index.html', renderPage({ repo, releases, changelog: parseChangelog(md) }));
await writeFile('_site/.nojekyll', '');
for (const f of ['icon-48.png', 'icon-128.png']) await copyFile(`icons/${f}`, `_site/${f}`);
console.log(`Built _site with ${releases.length} releases.`);
