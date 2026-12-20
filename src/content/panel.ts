import { h } from './dom';
import type { Store } from './app';
import {
  addBookmark, addFolder, clearHistory, defaultTitle, moveBookmark, recordHistory,
  removeBookmark, removeFolder, setBookmarkSound, DEFAULT_FOLDER,
} from '../lib/model';
import { canonicalUrl, parseTradeUrl } from '../lib/url';
import { ratesStatus } from './price-rows';
import { MAX_LIVE, type LiveManager } from './live';
import { SOUNDS, unlockAudio, playSound } from './live-alert';

type Tab = 'bookmarks' | 'live' | 'history' | 'settings';
const WIDTH = 300;

export class Panel {
  readonly el: HTMLElement;
  private tab: Tab = 'bookmarks';
  private notice = '';

  constructor(private store: Store, private live: LiveManager) {
    this.el = h('aside', { class: 'panel', 'aria-label': 'Divine Forge' });
    store.subscribe(() => this.render());
    this.render();
    this.applyOpen();
  }

  toggle(): void {
    this.store.update((s) => ({ ...s, settings: { ...s.settings, panelOpen: !s.settings.panelOpen } }));
    this.applyOpen();
  }

  /** Squeezes the page instead of covering it, so the trade site keeps its full layout. */
  private applyOpen(): void {
    const open = this.store.state.settings.panelOpen;
    this.el.hidden = !open;
    document.documentElement.style.marginRight = open ? `${WIDTH}px` : '';
  }

  private render(): void {
    const s = this.store.state;
    this.applyOpen();
    const tabs: Array<[Tab, string]> = [['bookmarks', 'Bookmarks'], ['live', 'Live'], ['history', 'History'], ['settings', 'Settings']];
    const nav = h('nav', { role: 'tablist' }, ...tabs.map(([id, label]) =>
      h('button', { role: 'tab', 'aria-selected': this.tab === id ? 'true' : 'false', onClick: () => { this.tab = id; this.render(); } }, label)));
    const body = h('main', {}, this.notice ? h('div', { role: 'status', style: 'color:#f2d58f' }, this.notice) : null, this.tab === 'bookmarks' ? this.bookmarks() : this.tab === 'live' ? this.liveTab() : this.tab === 'history' ? this.history() : this.settings());
    const head = h('header', {}, h('h1', {}, 'Divine Forge'),
      h('span', { class: 'kbd' }, 'Ctrl+K'),
      h('button', { class: 'icon', 'aria-label': 'Close panel', onClick: () => this.toggle() }, '\u00d7'));
    this.el.replaceChildren(head, nav, body);
    void s;
  }

  private bookmarks(): HTMLElement {
    const s = this.store.state;
    const here = location.href;
    const canBookmark = !!parseTradeUrl(here);
    const title = h('input', { type: 'text', placeholder: defaultTitle(here), 'aria-label': 'Bookmark title' });
    const save = h('button', {
      class: 'btn', disabled: !canBookmark,
      onClick: () => this.store.update((st) => addBookmark(st, here, title.value)),
    }, 'Save');
    const wrap = h('div', { style: 'display:flex;flex-direction:column;gap:10px' },
      h('div', { class: 'row' }, title, save));
    if (!canBookmark) wrap.append(h('div', { class: 'muted' }, 'Open a trade search to save it.'));
    for (const f of s.folders) {
      const items = s.bookmarks.filter((b) => b.folderId === f.id);
      wrap.append(h('h2', {}, f.name,
        f.id !== DEFAULT_FOLDER ? h('button', { class: 'icon', 'aria-label': `Delete folder ${f.name}`, onClick: () => this.store.update((st) => removeFolder(st, f.id)) }, '\u00d7') : null));
      if (!items.length) wrap.append(h('div', { class: 'muted' }, 'Empty'));
      for (const b of items) {
        const active = canonicalUrl(b.url) === canonicalUrl(here);
        const move = h('select', { 'aria-label': `Move ${b.title}`, onChange: (e: Event) => this.store.update((st) => moveBookmark(st, b.id, (e.target as HTMLSelectElement).value)) },
          ...s.folders.map((o) => h('option', { value: o.id, selected: o.id === b.folderId }, o.name)));
        wrap.append(h('div', { class: 'item' },
          h('a', { href: b.url, title: b.title, 'aria-current': active ? 'page' : undefined }, b.title),
          s.folders.length > 1 ? move : null,
          h('button', { class: 'icon', 'aria-label': `Delete ${b.title}`, onClick: () => this.store.update((st) => removeBookmark(st, b.id)) }, '\u00d7')));
      }
    }
    const folderName = h('input', { type: 'text', placeholder: 'New folder', 'aria-label': 'New folder name' });
    wrap.append(h('div', { class: 'row' }, folderName,
      h('button', { class: 'btn', onClick: () => this.store.update((st) => addFolder(st, folderName.value)) }, 'Add')));
    return wrap;
  }

  /** Re-render when a live search changes state, but only if the Live tab is showing. */
  refreshLive(): void {
    if (this.tab === 'live') this.render();
  }

  private liveTab(): HTMLElement {
    const s = this.store.state;
    const wrap = h('div', { style: 'display:flex;flex-direction:column;gap:8px' },
      h('div', { class: 'muted' }, `Run up to ${MAX_LIVE} live searches at once from your bookmarks. Keep this tab open: alerts stop when it closes.`));
    const searchable = s.bookmarks.filter((b) => /\/search\//.test(b.url));
    if (!searchable.length) wrap.append(h('div', { class: 'muted' }, 'Bookmark a search first, then start it here.'));
    for (const b of searchable) {
      const st = this.live.get(b.id);
      const label = st ? (st.status === 'live' ? 'Live' : st.status === 'connecting' ? 'Connecting' : 'Reconnecting') : 'Stopped';
      const sound = h('select', { 'aria-label': `Alert sound for ${b.title}`, onChange: (e: Event) => {
        const v = (e.target as HTMLSelectElement).value;
        this.store.update((x) => setBookmarkSound(x, b.id, v));
        unlockAudio();
        playSound(v);
      } }, ...Object.keys(SOUNDS).map((k) => h('option', { value: k, selected: k === (b.sound ?? 'bell') }, k)));
      wrap.append(h('div', { class: 'item', style: 'flex-direction:column;align-items:stretch;gap:6px' },
        h('div', { class: 'row' }, h('span', { style: 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#f2d58f' }, b.title),
          h('small', {}, st ? `${label}, ${st.hits} new` : label)),
        h('div', { class: 'row' }, sound,
          h('button', { class: 'btn', onClick: () => this.toggleLive(b.id, b.url) }, st ? 'Stop' : 'Start'))));
    }
    if (this.live.list().length) wrap.append(h('button', { class: 'btn', onClick: () => this.live.stopAll() }, 'Stop all'));
    return wrap;
  }

  private toggleLive(id: string, url: string): void {
    unlockAudio(); // sound needs a click first
    if (this.live.get(id)) { this.live.stop(id); return; }
    const r = this.live.start(id, url);
    if (r === 'limit') this.flash(`You can run ${MAX_LIVE} live searches at once.`);
    else if (r === 'unsupported') this.flash('This bookmark is not a live-capable search.');
  }

  private flash(msg: string): void {
    this.notice = msg;
    this.render();
    window.setTimeout(() => { this.notice = ''; this.render(); }, 4000);
  }

  private history(): HTMLElement {
    const s = this.store.state;
    const wrap = h('div', { style: 'display:flex;flex-direction:column;gap:6px' });
    if (!s.history.length) wrap.append(h('div', { class: 'muted' }, 'Searches you open show up here.'));
    for (const e of s.history) {
      wrap.append(h('div', { class: 'item' },
        h('a', { href: e.url, title: e.title }, e.title),
        h('button', { class: 'icon', 'aria-label': `Bookmark ${e.title}`, onClick: () => this.store.update((st) => addBookmark(st, e.url, e.title)) }, '\u2606')));
    }
    if (s.history.length) wrap.append(h('button', { class: 'btn', onClick: () => this.store.update(clearHistory) }, 'Clear history'));
    return wrap;
  }

  private settings(): HTMLElement {
    const s = this.store.state.settings;
    const hints = h('input', { type: 'checkbox', checked: s.showPriceHints });
    hints.addEventListener('change', () => this.store.update((st) => ({ ...st, settings: { ...st.settings, showPriceHints: hints.checked } })));
    const toggle = (label: string, key: 'highlightMods' | 'tierPicker' | 'muteAlerts', note?: string) => {
      const box = h('input', { type: 'checkbox', checked: s[key] });
      box.addEventListener('change', () => this.store.update((st) => ({ ...st, settings: { ...st.settings, [key]: box.checked } })));
      return h('label', { class: 'row' }, box, label, note ? h('small', { class: 'muted' }, note) : null);
    };
    const t = ratesStatus.table;
    const mins = t ? Math.max(0, Math.round((Date.now() - t.fetchedAt) / 60000)) : 0;
    return h('div', { style: 'display:flex;flex-direction:column;gap:12px' },
      h('label', { class: 'row' }, hints, 'Show price hints on results'),
      toggle('Highlight searched mods', 'highlightMods'),
      toggle('Tier picker on stat filters', 'tierPicker', '(reload to apply)'),
      toggle('Mute live search sounds', 'muteAlerts'),
      h('div', { class: 'muted' }, t
        ? `Rates for ${t.league} from poe.ninja, fetched ${mins} min ago. They refresh automatically every hour.`
        : 'Rates load automatically from poe.ninja when you open a PoE 2 search.'),
      h('div', { class: 'muted' }, `Divine Forge v${__VERSION__}`));
  }

  /** Called on every URL change so the history stays current. */
  recordVisit(): void {
    if (!parseTradeUrl(location.href)) return;
    this.store.update((s) => recordHistory(s, location.href, defaultTitle(location.href)));
  }
}

declare const __VERSION__: string;
