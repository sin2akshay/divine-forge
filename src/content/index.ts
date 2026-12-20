import api from '../lib/ext';
import { Store } from './app';
import { Panel } from './panel';
import { CommandPalette } from './palette';
import { startPriceRows } from './price-rows';
import { startHighlight } from './highlight';
import { LiveManager } from './live';
import { flashTitle, notifyDesktop, playSound } from './live-alert';
import { startTierFill } from '../vendor/tierfill/content/index.mjs';
import { THEME } from './theme';
import { addBookmark, defaultTitle } from '../lib/model';
import { h } from './dom';
import { parseTradeUrl } from '../lib/url';

async function main(): Promise<void> {
  if (!parseTradeUrl(location.href) && !/^\/trade2?(\/|$)/.test(location.pathname)) return;
  const store = new Store();
  await store.init();

  const live = new LiveManager({
    WebSocketCtor: WebSocket,
    fetchJson: async (url) => (await fetch(url, { credentials: 'include' })).json(),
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
      run: () => { if (parseTradeUrl(location.href)) store.update((s) => addBookmark(s, location.href, defaultTitle(location.href))); },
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
    panel.recordVisit();
  };
  window.setInterval(check, 700);
  check();

  startPriceRows(store);
  startHighlight(store);
  if (store.state.settings.tierPicker) startTierFill();
}

void main();
