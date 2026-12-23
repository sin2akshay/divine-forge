import api from '../lib/ext';
import { Store } from './app';
import { Panel } from './panel';
import { CommandPalette } from './palette';
import { startPriceRows } from './price-rows';
import { startHighlight } from './highlight';
import { startFuzzyStats } from './fuzzy';
import { LiveManager } from './live';
import { flashTitle, notifyDesktop, playSound } from './live-alert';
import { startTierFill } from '../vendor/tierfill/content/index.mjs';
import { THEME } from './theme';
import { addBookmark } from '../lib/model';
import { titleFor } from './titles';
import { decodeSearchId } from '../lib/query';
import { h } from './dom';
import { apiBase, parseTradeUrl } from '../lib/url';

/** Creates a stored search from an encoded one, the same way the trade site does, and returns its short id. */
// The site's own scripts send this header with their API calls.
const XHR = { 'X-Requested-With': 'XMLHttpRequest' };

async function resolveSearchId(url: string): Promise<string | null> {
  const loc = parseTradeUrl(url);
  if (!loc?.id) return null;
  const payload = (await decodeSearchId(loc.id)) as Record<string, unknown> | null;
  if (!payload) return null;
  const body = 'query' in payload ? payload : { query: payload, sort: { price: 'asc' } };
  const realm = loc.game === 'poe2' ? 'poe2/' : '';
  const res = await fetch(`${apiBase(url)}/search/${realm}${encodeURIComponent(loc.league)}`, {
    method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', ...XHR }, body: JSON.stringify(body),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { id?: string };
  return typeof json.id === 'string' ? json.id : null;
}

async function main(): Promise<void> {
  if (!parseTradeUrl(location.href) && !/^\/trade2?(\/|$)/.test(location.pathname)) return;
  const store = new Store();
  await store.init();

  const live = new LiveManager({
    WebSocketCtor: WebSocket,
    fetchJson: async (url) => (await fetch(url, { credentials: 'include', headers: XHR })).json(),
    resolveSearchId,
    onChange: () => panel.refreshLive(),
    onAlert: ({ bookmarkId, text }) => {
      const b = store.state.bookmarks.find((x) => x.id === bookmarkId);
      const title = b?.title ?? 'Live search';
      if (!store.state.settings.muteAlerts) playSound(b?.sound ?? 'bell');
      notifyDesktop(title, text);
      flashTitle(`${title}: ${text}`);
    },
  });
  const panel: Panel = new Panel(store, live);
  const palette = new CommandPalette(store, [
    { kind: 'action', title: 'Toggle side panel', hint: 'action', run: () => panel.toggle() },
    {
      kind: 'action', title: 'Bookmark this search', hint: 'action',
      run: async () => { const url = location.href; if (parseTradeUrl(url)) { const t = await titleFor(url); store.update((s) => addBookmark(s, url, t)); } },
    },
  ]);

  const host = h('div', { id: 'divine-forge-root' });
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.append(h('style', {}, THEME), panel.el, palette.el);
  document.body.append(host);

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      e.stopPropagation();
      palette.isOpen ? palette.close() : palette.open();
    }
  }, true);

  api.runtime.onMessage.addListener((msg: { type?: string }) => {
    if (msg?.type === 'divine-forge:toggle') panel.toggle();
  });

  // The trade site is a single-page app, so watch for URL changes instead of page loads.
  let last = '';
  const check = () => {
    if (location.href === last) return;
    last = location.href;
    void panel.recordVisit();
  };
  window.setInterval(check, 700);
  check();

  void panel.relabel();
  startPriceRows(store);
  startHighlight(store);
  startFuzzyStats(store);
  if (store.state.settings.tierPicker) startTierFill();
}

void main();
