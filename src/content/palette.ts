import { h } from './dom';
import type { Store } from './app';
import { filterEntries, type PaletteEntry } from '../lib/palette';
import { parseItemText, searchUrlFor, type ParsedItem } from '../lib/item-text';

export class CommandPalette {
  readonly el: HTMLElement;
  private input: HTMLInputElement;
  private list: HTMLElement;
  private shown: PaletteEntry[] = [];
  private index = 0;
  private pasted: ParsedItem | null = null;

  constructor(private store: Store, private actions: PaletteEntry[]) {
    this.input = h('input', { type: 'text', placeholder: 'Search bookmarks, history and actions', 'aria-label': 'Command palette search' });
    this.list = h('ul', { role: 'listbox' });
    this.el = h('div', { class: 'overlay', hidden: true }, h('div', { class: 'palette', role: 'dialog', 'aria-label': 'Command palette' }, this.input, this.list));
    this.input.addEventListener('input', () => { this.index = 0; this.render(); });
    this.input.addEventListener('keydown', (e) => this.onKey(e));
    this.input.addEventListener('paste', (e) => this.onPaste(e));
    this.el.addEventListener('mousedown', (e) => { if (e.target === this.el) this.close(); });
  }

  open(): void {
    this.el.hidden = false;
    this.input.value = '';
    this.pasted = null;
    this.index = 0;
    this.render();
    this.input.focus();
  }

  close(): void {
    this.el.hidden = true;
  }

  get isOpen(): boolean {
    return !this.el.hidden;
  }

  /** Pasting an item copied in game (Ctrl+C) offers a search for its base type. */
  private onPaste(e: ClipboardEvent): void {
    const item = parseItemText(e.clipboardData?.getData('text') ?? '');
    if (!item) return;
    e.preventDefault();
    this.pasted = item;
    this.input.value = item.name ? `${item.name} (${item.base.name})` : item.base.name;
    this.index = 0;
    this.render();
  }

  private entries(): PaletteEntry[] {
    const s = this.store.state;
    const go = (url: string) => () => { location.href = url; };
    const item = this.pasted;
    const openPasted = () => { if (item) void searchUrlFor(item, location).then((url) => { if (url) location.href = url; }); };
    const pasteEntry: PaletteEntry[] = item && /\/search\/./.test(location.pathname)
      ? [{ kind: 'action', title: `${this.input.value}`, hint: `search ${item.base.itemClass}`, run: openPasted }]
      : [];
    return [
      ...pasteEntry,
      ...s.bookmarks.filter((b) => !b.archived && !s.folders.find((f) => f.id === b.folderId)?.archived).map((b) => ({ kind: 'bookmark' as const, title: b.title, hint: 'bookmark', run: go(b.url) })),
      ...this.actions,
      ...s.history.map((e) => ({ kind: 'history' as const, title: e.title, hint: 'history', run: go(e.url) })),
    ];
  }

  private render(): void {
    this.shown = filterEntries(this.entries(), this.input.value);
    if (!this.shown.length) {
      this.list.replaceChildren(h('li', { class: 'empty' }, 'Nothing matches.'));
      return;
    }
    this.list.replaceChildren(...this.shown.map((e, i) => {
      const li = h('li', { role: 'option', 'aria-selected': i === this.index ? 'true' : 'false' }, h('span', {}, e.title), h('span', {}, e.hint));
      li.addEventListener('mousedown', (ev) => { ev.preventDefault(); this.pick(i); });
      return li;
    }));
  }

  private pick(i: number): void {
    const e = this.shown[i];
    if (!e) return;
    this.close();
    e.run();
  }

  private onKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') { e.preventDefault(); this.close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); this.index = Math.min(this.index + 1, this.shown.length - 1); this.render(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); this.index = Math.max(this.index - 1, 0); this.render(); }
    else if (e.key === 'Enter') { e.preventDefault(); this.pick(this.index); }
  }
}
