// Pure helpers for the project page: a small markdown renderer for CHANGELOG.md and the page template.

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Inline markdown: `code`, **bold**, [text](https-or-relative-url). Everything else is escaped. */
export function inline(text) {
  const codes = [];
  let s = esc(text).replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(`<code>${c}</code>`) - 1}\u0000`);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, url) => {
    const raw = url.replace(/&amp;/g, '&');
    return /^(https:\/\/|\.{0,2}\/|#)/.test(raw) ? `<a href="${esc(raw)}">${label}</a>` : label;
  });
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)]);
}

/** Splits CHANGELOG.md into [{ version, date, items: [html] }], newest first as written. */
export function parseChangelog(md) {
  const out = [];
  let cur = null;
  for (const line of md.split(/\r?\n/)) {
    const h = /^##\s+(\d+\.\d+\.\d+)\s*(?:\(([^)]+)\))?/.exec(line);
    if (h) { cur = { version: h[1], date: h[2] ?? '', items: [] }; out.push(cur); continue; }
    const li = /^[-*]\s+(.*)$/.exec(line);
    if (cur && li) cur.items.push(inline(li[1]));
    else if (cur && cur.items.length && /^\s{2,}\S/.test(line)) cur.items[cur.items.length - 1] += ' ' + inline(line.trim());
  }
  return out;
}

const fmtDate = (iso) => (iso ? new Date(iso).toISOString().slice(0, 10) : '');
const sizeKb = (n) => `${Math.round(n / 1024)} KB`;

/** Picks the Chrome and Firefox zips of a GitHub release object. */
export function assetsOf(release) {
  const list = release?.assets ?? [];
  return {
    chrome: list.find((a) => /chrome.*\.zip$/i.test(a.name)),
    firefox: list.find((a) => /firefox.*\.zip$/i.test(a.name)),
  };
}

export function renderPage({ repo, releases, changelog }) {
  const published = releases.filter((r) => !r.draft && !r.prerelease);
  const latest = published[0];
  const byTag = new Map(published.map((r) => [r.tag_name.replace(/^v/, ''), r]));
  const base = `https://github.com/${repo}`;
  const { chrome, firefox } = assetsOf(latest);
  const dl = (label, asset, cls) =>
    asset
      ? `<a class="btn ${cls}" href="${esc(asset.browser_download_url)}"><span>${label}</span><small>${esc(latest.tag_name)} \u00b7 ${sizeKb(asset.size)}</small></a>`
      : `<a class="btn ${cls}" href="${base}/releases"><span>${label}</span><small>see releases</small></a>`;

  const entries = changelog.map((c) => {
    const rel = byTag.get(c.version);
    const a = assetsOf(rel);
    const links = rel
      ? `<p class="dl-row"><a href="${esc(rel.html_url)}">Release notes</a>${a.chrome ? ` \u00b7 <a href="${esc(a.chrome.browser_download_url)}">Chrome zip</a>` : ''}${a.firefox ? ` \u00b7 <a href="${esc(a.firefox.browser_download_url)}">Firefox zip</a>` : ''}</p>`
      : '';
    return `<article class="entry" id="v${esc(c.version)}"><header><h3>${esc(c.version)}</h3><time>${esc(c.date)}</time></header><ul>${c.items.map((i) => `<li>${i}</li>`).join('')}</ul>${links}</article>`;
  }).join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Divine Forge</title>
<meta name="description" content="A Path of Exile 2 trade-site companion for Chrome and Firefox: bookmarks and history panel, Ctrl+K command palette, price hints, mod highlighting, multi live search alerts and a tier picker.">
<link rel="icon" href="icon-48.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:wght@600&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@500&display=swap">
<style>
:root{--bg:#14100d;--panel:#1d1710;--edge:#4a3a26;--gold:#d9a441;--gold-hi:#f2d58f;--text:#e9e1d0;--muted:#b3a995;--serif:'Fraunces',Georgia,serif;--sans:'IBM Plex Sans',system-ui,sans-serif;--mono:'IBM Plex Mono',ui-monospace,monospace}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.6 var(--sans)}
a{color:var(--gold-hi)}a:hover{color:#fff}
a:focus-visible,button:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
.wrap{max-width:960px;margin:0 auto;padding:0 20px}
nav{border-bottom:1px solid var(--edge);background:#100c09}
nav .wrap{display:flex;gap:20px;align-items:center;flex-wrap:wrap;padding-top:12px;padding-bottom:12px}
nav .brand{display:flex;gap:10px;align-items:center;font:600 18px var(--serif);color:var(--gold);text-decoration:none;margin-right:auto}
nav img{width:28px;height:28px}
nav a.l{color:var(--muted);text-decoration:none;font-size:14px}nav a.l:hover{color:var(--gold-hi)}
.hero{padding:56px 0 40px;display:flex;flex-direction:column;gap:18px}
h1{margin:0;font:600 clamp(34px,6vw,56px)/1.05 var(--serif);color:var(--gold-hi)}
.lead{margin:0;max-width:60ch;color:var(--muted);font-size:18px}
.btns{display:flex;gap:12px;flex-wrap:wrap;margin-top:6px}
.btn{display:flex;flex-direction:column;gap:2px;padding:12px 20px;border-radius:4px;text-decoration:none;border:1px solid var(--edge);min-width:210px}
.btn span{font-weight:600}.btn small{font:500 12px var(--mono);opacity:.85}
.btn.primary{background:var(--gold);color:#1a1204;border-color:var(--gold)}.btn.primary:hover{background:var(--gold-hi);color:#1a1204}
.btn.second{background:var(--panel);color:var(--gold-hi)}.btn.second:hover{border-color:var(--gold)}
section{padding:36px 0;border-top:1px solid var(--edge)}
h2{margin:0 0 18px;font:600 28px var(--serif);color:var(--gold)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}
.card{background:var(--panel);border:1px solid var(--edge);border-radius:4px;padding:16px}
.card h3{margin:0 0 6px;font:600 16px var(--sans);color:var(--gold-hi)}.card p{margin:0;color:var(--muted);font-size:15px}
ol.steps{margin:0;padding-left:22px;display:flex;flex-direction:column;gap:10px}
code{font:500 .9em var(--mono);background:#241c12;border:1px solid var(--edge);border-radius:3px;padding:1px 5px}
.entry{background:var(--panel);border:1px solid var(--edge);border-left:3px solid var(--gold);border-radius:4px;padding:14px 18px;margin-bottom:14px}
.entry header{display:flex;gap:12px;align-items:baseline}.entry h3{margin:0;font:600 20px var(--serif);color:var(--gold-hi)}
.entry time{font:500 13px var(--mono);color:var(--muted)}
.entry ul{margin:10px 0 0;padding-left:20px}.entry li{margin:4px 0}
.dl-row{margin:10px 0 0;font-size:14px;color:var(--muted)}
footer{border-top:1px solid var(--edge);padding:28px 0 48px;color:var(--muted);font-size:14px}
</style>
</head>
<body>
<nav><div class="wrap"><a class="brand" href="#"><img src="icon-128.png" alt="">Divine Forge</a>
<a class="l" href="#install">Install</a><a class="l" href="#changelog">Changelog</a><a class="l" href="${base}">GitHub</a></div></nav>
<main class="wrap">
<div class="hero">
<h1>A better Path of Exile 2 trade site.</h1>
<p class="lead">Divine Forge adds a docked panel with your bookmarks and history, a Ctrl+K command palette, price hints, mod highlighting, several live searches at once, and a tier picker. For Chrome and Firefox.</p>
<div class="btns">${dl('Download for Chrome', chrome, 'primary')}${dl('Download for Firefox', firefox, 'second')}</div>
<p class="dl-row">${latest ? `Latest: <a href="${esc(latest.html_url)}">${esc(latest.tag_name)}</a>${latest.published_at ? ` \u00b7 ${fmtDate(latest.published_at)}` : ''} \u00b7 ` : ''}<a href="${base}/releases">All releases</a> \u00b7 <a href="${base}/actions/workflows/ci.yml">Build artifacts</a></p>
</div>
<section id="features"><h2>What it does</h2><div class="grid">
<div class="card"><h3>Docked side panel</h3><p>Bookmarks with folders and icons, and search history named after the item you searched. The page resizes instead of being covered.</p></div>
<div class="card"><h3>Command palette</h3><p>Press Ctrl+K to jump to any bookmark, history entry or action from the keyboard.</p></div>
<div class="card"><h3>Price hints</h3><p>See prices in exalted or divine orbs, with rates from poe.ninja refreshed automatically every hour.</p></div>
<div class="card"><h3>Mod highlighting</h3><p>The mods you searched for are marked on every result.</p></div>
<div class="card"><h3>Multi live search</h3><p>Run up to five live searches with their own alert sounds, desktop notifications and click-to-focus.</p></div>
<div class="card"><h3>Tier picker and fuzzy search</h3><p>Pick a mod tier to fill the minimum value. Stat searches start with ~ so matching is loose.</p></div>
</div></section>
<section id="install"><h2>Install</h2><ol class="steps">
<li>Download the zip for your browser from the buttons above, or from the <a href="${base}/releases/latest">latest release</a>.</li>
<li><strong>Chrome and Edge:</strong> unzip it, open <code>chrome://extensions</code>, turn on Developer mode, choose Load unpacked and pick the folder.</li>
<li><strong>Firefox:</strong> open <code>about:debugging</code>, choose This Firefox, then Load Temporary Add-on and pick the zip. Firefox removes temporary add-ons when it closes until the extension is signed.</li>
<li>Open a Path of Exile 2 trade search. The panel appears on the right, and <code>Ctrl+K</code> opens the palette.</li>
</ol></section>
<section id="changelog"><h2>Changelog</h2>
${entries || '<p>No changelog entries yet.</p>'}
</section>
</main>
<footer><div class="wrap">MIT licensed, open source on <a href="${base}">GitHub</a>. Divine Forge is a fan project and is not affiliated with Grinding Gear Games. Path of Exile is a trademark of Grinding Gear Games. Rates by <a href="https://poe.ninja/">poe.ninja</a>; tier picker by <a href="https://github.com/Sknoww/tierfill">TierFill</a>.</div></footer>
</body>
</html>
`;
}
