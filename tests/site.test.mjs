import { describe, expect, it } from 'vitest';
import { assetsOf, inline, parseChangelog, renderPage } from '../site/render.mjs';

const MD = `# Changelog

## 0.4.0 (2026-12-20)

- Folder icons: pick **one** of 35 icons. \`npm run icons\` regenerates.
- Second item with a [link](https://example.com/a?b=1&c=2).

## 0.3.0 (2026-12-20)

- Fuzzy search
  continues here.
`;

describe('changelog', () => {
  it('parses versions, dates and items', () => {
    const c = parseChangelog(MD);
    expect(c.map((x) => x.version)).toEqual(['0.4.0', '0.3.0']);
    expect(c[0].date).toBe('2026-12-20');
    expect(c[0].items[0]).toContain('<strong>one</strong>');
    expect(c[0].items[0]).toContain('<code>npm run icons</code>');
    expect(c[1].items[0]).toBe('Fuzzy search continues here.');
  });
  it('escapes html and drops unsafe links', () => {
    expect(inline('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(inline('[x](javascript:alert)')).toBe('x');
    expect(inline('[ok](https://example.com/?a=1&b=2)')).toContain('href="https://example.com/?a=1&amp;b=2"');
  });
});

describe('page', () => {
  const release = {
    tag_name: 'v0.4.0', html_url: 'https://github.com/o/r/releases/tag/v0.4.0', published_at: '2026-12-20T11:00:00Z', draft: false, prerelease: false,
    assets: [
      { name: 'divine-forge-chrome-0.4.0.zip', browser_download_url: 'https://github.com/o/r/releases/download/v0.4.0/divine-forge-chrome-0.4.0.zip', size: 70000 },
      { name: 'divine-forge-firefox-0.4.0.zip', browser_download_url: 'https://github.com/o/r/releases/download/v0.4.0/divine-forge-firefox-0.4.0.zip', size: 71000 },
    ],
  };
  it('picks the two zips', () => {
    const a = assetsOf(release);
    expect(a.chrome.name).toContain('chrome');
    expect(a.firefox.name).toContain('firefox');
  });
  it('renders download links and every changelog version', () => {
    const html = renderPage({ repo: 'o/r', releases: [release], changelog: parseChangelog(MD) });
    expect(html).toContain('download/v0.4.0/divine-forge-chrome-0.4.0.zip');
    expect(html).toContain('download/v0.4.0/divine-forge-firefox-0.4.0.zip');
    expect(html).toContain('id="v0.4.0"');
    expect(html).toContain('id="v0.3.0"');
    expect(html).toContain('Release notes');
  });
  it('still renders without releases', () => {
    const html = renderPage({ repo: 'o/r', releases: [], changelog: [] });
    expect(html).toContain('see releases');
    expect(html).toContain('No changelog entries yet.');
  });
});
