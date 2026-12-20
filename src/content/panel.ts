import { h } from './dom';
import type { Store } from './app';
import {
  addBookmark, addFolder, clearHistory, defaultTitle, moveBookmark, recordHistory,
  removeBookmark, removeFolder, DEFAULT_FOLDER,
} from '../lib/model';
import { canonicalUrl, parseTradeUrl } from '../lib/url';

type Tab = 'bookmarks' | 'history' | 'settings';
const WIDTH = 300;

export class Panel {
  readonly el: HTMLElement;
  private tab: Tab = 'bookmarks';

  constructor(private store: Store) {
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
    const tabs: Array<[Tab, string]> = [['bookmarks', 'Bookmarks'], ['history', 'History'], ['settings', 'Settings']];
    const nav = h('nav', { role: 'tablist' }, ...tabs.map(([id, label]) =>
      h('button', { role: 'tab', 'aria-selected': this.tab === id ? 'true' : 'false', onClick: () => { this.tab = id; this.render(); } }, label)));
    const body = h('main', {}, this.tab === 'bookmarks' ? this.bookmarks() : this.tab === 'history' ? this.history() : this.settings());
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
    const num = (label: string, value: number, apply: (n: number) => void) => {
      const input = h('input', { type: 'number', min: 1, step: 'any', value });
      input.addEventListener('change', () => { const n = Number(input.value); if (n > 0) apply(n); });
      return h('label', { class: 'field' }, label, input);
    };
    const hints = h('input', { type: 'checkbox', checked: s.showPriceHints });
    hints.addEventListener('change', () => this.store.update((st) => ({ ...st, settings: { ...st.settings, showPriceHints: hints.checked } })));
    return h('div', { style: 'display:flex;flex-direction:column;gap:12px' },
      h('div', { class: 'muted' }, 'Set today\u2019s rates by hand. They only drive the price hints on results.'),
      num('Exalted orbs per divine', s.exaltedPerDivine, (n) => this.store.update((st) => ({ ...st, settings: { ...st.settings, exaltedPerDivine: n } }))),
      num('Chaos orbs per divine', s.chaosPerDivine, (n) => this.store.update((st) => ({ ...st, settings: { ...st.settings, chaosPerDivine: n } }))),
      h('label', { class: 'row' }, hints, 'Show price hints on results'),
      h('div', { class: 'muted' }, `Divine Forge v${__VERSION__}`));
  }

  /** Called on every URL change so the history stays current. */
  recordVisit(): void {
    if (!parseTradeUrl(location.href)) return;
    this.store.update((s) => recordHistory(s, location.href, defaultTitle(location.href)));
  }
}

declare const __VERSION__: string;
