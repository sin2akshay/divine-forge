import { h, folderGlyph } from './dom';
import type { Store } from './app';
import {
  addBookmark, addFolder, clearHistory, defaultTitle, recordHistory, removeBookmark, removeFolder, renameFolder,
  reorderBookmark, reorderFolder, setBookmarkArchived, setBookmarkSound, setFolderArchived, setFolderCollapsed, setFolderIcon, shiftBookmark, shiftFolder,
  updateBookmarkUrl, DEFAULT_FOLDER, type Bookmark, type Folder,
} from '../lib/model';
import { canonicalUrl, parseTradeUrl } from '../lib/url';
import { needsBetterTitle, stripLeague, titleFor } from './titles';
import { ratesStatus } from './price-rows';
import { ASCENDANCY_ICONS, CLASS_ICONS, ITEM_ICONS, iconLabel } from '../lib/icons';
import api from '../lib/ext';
import { MAX_LIVE, type LiveManager } from './live';
import { SOUNDS, unlockAudio, playSound } from './live-alert';

type Tab = 'bookmarks' | 'live' | 'history' | 'settings';
const WIDTH = 300;

type MenuItem =
  | { heading: string }
  | { label: string; run: () => void | Promise<void>; danger?: boolean; disabled?: boolean; indent?: boolean; note?: string };

export class Panel {
  readonly el: HTMLElement;
  private tab: Tab = 'bookmarks';
  private notice = '';
  private pickerFor: string | null = null;
  private menuFor: string | null = null;
  private editing: string | null = null;
  private showArchived = false;
  private needName = false;
  private dragging: { kind: 'bookmark' | 'folder'; id: string } | null = null;

  constructor(private store: Store, private live: LiveManager) {
    this.el = h('aside', { class: 'panel', 'aria-label': 'Divine Forge' });
    store.subscribe(() => this.render());
    // Close an open options menu when clicking elsewhere or pressing Escape.
    this.el.addEventListener('click', (e) => {
      if (this.menuFor && !(e.target as Element).closest('.menu, .kebab')) { this.menuFor = null; this.render(); }
    });
    this.el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && (this.menuFor || this.editing)) { this.menuFor = null; this.editing = null; this.render(); }
    });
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
      h('button', { role: 'tab', 'aria-selected': this.tab === id ? 'true' : 'false', onClick: () => { this.tab = id; this.needName = false; this.render(); } }, label)));
    const body = h('main', {}, this.notice ? h('div', { role: 'status', style: 'color:#f2d58f' }, this.notice) : null, this.tab === 'bookmarks' ? this.bookmarks() : this.tab === 'live' ? this.liveTab() : this.tab === 'history' ? this.history() : this.settings());
    const head = h('header', {}, h('h1', {}, h('img', { class: 'logo', src: api.runtime.getURL('icon-48.png'), alt: '' }), 'Divine Forge'),
      h('span', { class: 'kbd' }, 'Ctrl+K'),
      h('button', { class: 'icon', 'aria-label': 'Close panel', onClick: () => this.toggle() }, '\u00d7'));
    this.el.replaceChildren(head, nav, body);
    void s;
  }

  private bookmarks(): HTMLElement {
    const s = this.store.state;
    const here = location.href;
    const canBookmark = !!parseTradeUrl(here);
    const title = h('input', { type: 'text', placeholder: 'Name this search', 'aria-label': 'Bookmark title', class: this.needName ? 'need' : '' });
    const generic = (t: string) => needsBetterTitle(t) || t === defaultTitle(here);
    // A real label (item name or type) is suggested; a generic one never is.
    if (canBookmark) void titleFor(here).then((t) => { if (!generic(t)) title.placeholder = t; });
    const save = h('button', {
      class: 'btn', disabled: !canBookmark,
      onClick: async () => {
        const typed = title.value.trim();
        const t = typed || (await titleFor(here));
        if (!typed && generic(t)) { this.needName = true; this.render(); return; } // ask instead of saving "Search"
        this.needName = false;
        this.store.update((st) => addBookmark(st, here, t));
      },
    }, 'Save');
    if (this.needName) queueMicrotask(() => title.focus());
    title.addEventListener('input', () => { if (this.needName && title.value.trim()) { this.needName = false; title.classList.remove('need'); prompt.hidden = true; } });
    const prompt = h('div', { class: 'need-msg', role: 'alert', hidden: !this.needName }, 'This search has no item name. What should it be called?');
    const wrap = h('div', { style: 'display:flex;flex-direction:column;gap:8px' }, h('div', { class: 'row' }, title, save), prompt);
    if (!canBookmark) wrap.append(h('div', { class: 'muted' }, 'Open a trade search to save it.'));

    // Searches that are not in a folder sit at the top level as plain rows.
    const rootItems = s.bookmarks.filter((b) => b.folderId === DEFAULT_FOLDER && !b.archived);
    const root = h('div', { class: 'list' }, ...rootItems.map((b) => this.searchRow(b, here, canBookmark)));
    this.dropOnList(root, DEFAULT_FOLDER);
    if (!rootItems.length) root.append(h('div', { class: 'hint' }, 'Saved searches appear here. Drag them into a folder.'));
    wrap.append(root);

    for (const f of s.folders.filter((x) => x.id !== DEFAULT_FOLDER && !x.archived)) wrap.append(this.folderBlock(f, here, canBookmark));

    const folderName = h('input', { type: 'text', placeholder: 'New folder', 'aria-label': 'New folder name' });
    wrap.append(h('div', { class: 'row' }, folderName,
      h('button', { class: 'btn', onClick: () => this.store.update((st) => addFolder(st, folderName.value)) }, 'Add folder')));
    const archived = this.archivedSection();
    if (archived) wrap.append(archived);
    return wrap;
  }

  /** Collapsed list at the bottom of Bookmarks: archived folders and searches, each restorable or deletable. */
  private archivedSection(): HTMLElement | null {
    const s = this.store.state;
    const folders = s.folders.filter((f) => f.archived && f.id !== DEFAULT_FOLDER);
    const hidden = new Set(folders.map((f) => f.id));
    const searches = s.bookmarks.filter((b) => b.archived && !hidden.has(b.folderId));
    const count = folders.length + searches.length;
    if (!count) return null;
    const open = this.showArchived;
    const head = h('button', { class: 'ahead', 'aria-expanded': open ? 'true' : 'false', onClick: () => { this.showArchived = !open; this.render(); } },
      h('span', { class: open ? 'chev open' : 'chev', 'aria-hidden': 'true' }, '\u203a'), 'Archived', h('span', { class: 'count' }, String(count)));
    const box = h('div', { class: 'archived' }, head);
    if (!open) return box;
    const rows = h('div', { class: 'list' });
    for (const f of folders) {
      const n = s.bookmarks.filter((b) => b.folderId === f.id).length;
      rows.append(h('div', { class: 'arow' }, f.icon ? this.iconImg(f.icon) : folderGlyph(),
        h('span', { class: 'stitle', title: f.name }, `${f.name} (${n})`),
        h('button', { class: 'btn small', onClick: () => this.store.update((st) => setFolderArchived(st, f.id, false)) }, 'Restore'),
        h('button', { class: 'btn small danger', onClick: () => this.store.update((st) => removeFolder(st, f.id)) }, 'Delete')));
    }
    for (const b of searches) {
      rows.append(h('div', { class: 'arow' },
        h('a', { class: 'stitle', href: b.url, title: b.title, draggable: false }, stripLeague(b.title, b.url)),
        h('button', { class: 'btn small', onClick: () => this.store.update((st) => setBookmarkArchived(st, b.id, false)) }, 'Restore'),
        h('button', { class: 'btn small danger', onClick: () => this.store.update((st) => removeBookmark(st, b.id)) }, 'Delete')));
    }
    box.append(rows);
    return box;
  }

  /** Archiving stops any live search of the archived searches. */
  private archiveBookmark(id: string): void {
    this.live.stop(id);
    this.store.update((st) => setBookmarkArchived(st, id, true));
  }

  private archiveFolder(id: string): void {
    for (const b of this.store.state.bookmarks) if (b.folderId === id) this.live.stop(b.id);
    this.store.update((st) => setFolderArchived(st, id, true));
  }

  // ---- folders -----------------------------------------------------------------------------------------------

  private folderBlock(f: Folder, here: string, canBookmark: boolean): HTMLElement {
    const s = this.store.state;
    const items = s.bookmarks.filter((b) => b.folderId === f.id && !b.archived);
    const open = !f.collapsed;
    const label = this.editing === f.id
      ? this.renameInput(f.name, (v) => this.store.update((st) => renameFolder(st, f.id, v)))
      : h('span', { class: 'fname' }, f.name);
    const header = h('div', { class: 'fhead', draggable: this.editing !== f.id },
      h('button', {
        class: 'ftoggle', 'aria-expanded': open ? 'true' : 'false', 'aria-label': `${open ? 'Collapse' : 'Expand'} folder ${f.name}`,
        onClick: () => this.store.update((st) => setFolderCollapsed(st, f.id, open)),
      }, h('span', { class: open ? 'chev open' : 'chev', 'aria-hidden': 'true' }, '\u203a')),
      f.icon ? this.iconImg(f.icon) : folderGlyph(),
      label,
      h('span', { class: 'count' }, String(items.length)),
      this.kebab(f.id, `Options for folder ${f.name}`, [
        { label: 'Rename', run: () => { this.editing = f.id; } },
        { label: 'Change icon', run: () => { this.pickerFor = f.id; } },
        { label: 'Move up', run: () => this.store.update((st) => shiftFolder(st, f.id, -1)) },
        { label: 'Move down', run: () => this.store.update((st) => shiftFolder(st, f.id, 1)) },
        { label: 'Archive folder', note: 'Hides it and its searches', run: () => this.archiveFolder(f.id) },
        { label: 'Delete folder', danger: true, note: 'Searches inside move out', run: () => this.store.update((st) => removeFolder(st, f.id)) },
      ]));
    this.dragSource(header, 'folder', f.id);
    this.dropOnFolderHeader(header, f.id);
    const block = h('div', { class: 'folder' }, header);
    if (this.pickerFor === f.id) block.append(this.iconPicker(f.id, f.icon));
    if (open) {
      const list = h('div', { class: 'list nested' }, ...items.map((b) => this.searchRow(b, here, canBookmark)));
      if (!items.length) list.append(h('div', { class: 'hint' }, 'Empty. Drag searches here.'));
      this.dropOnList(list, f.id);
      block.append(list);
    }
    return block;
  }

  // ---- saved searches ------------------------------------------------------------------------------------------

  private searchRow(b: Bookmark, here: string, canBookmark: boolean): HTMLElement {
    const s = this.store.state;
    const active = canonicalUrl(b.url) === canonicalUrl(here);
    const label = this.editing === b.id
      ? this.renameInput(b.title, (v) => this.store.update((st) => ({ ...st, bookmarks: st.bookmarks.map((x) => (x.id === b.id && v.trim() ? { ...x, title: v.trim() } : x)) })))
      : h('a', { class: 'stitle', href: b.url, title: b.title, draggable: false, 'aria-current': active ? 'page' : undefined }, b.title);
    const moves = s.folders.filter((f) => f.id !== DEFAULT_FOLDER && f.id !== b.folderId && !f.archived).map((f) => ({ id: f.id, name: f.name }));
    const inFolder = b.folderId !== DEFAULT_FOLDER;
    const row = h('div', { class: 'srow', draggable: this.editing !== b.id, 'data-id': b.id },
      h('span', { class: 'grip', 'aria-hidden': 'true', title: 'Drag to reorder' }, '\u22ee\u22ee'),
      label,
      this.kebab(b.id, `Options for ${b.title}`, [
        { label: 'Update to current search', disabled: !canBookmark || canonicalUrl(b.url) === canonicalUrl(here),
          run: async () => { const t = await titleFor(here); this.store.update((st) => updateBookmarkUrl(st, b.id, here, needsBetterTitle(b.title) ? t : undefined)); } },
        { label: 'Rename', run: () => { this.editing = b.id; } },
        { label: 'Move up', run: () => this.store.update((st) => shiftBookmark(st, b.id, -1)) },
        { label: 'Move down', run: () => this.store.update((st) => shiftBookmark(st, b.id, 1)) },
        ...(moves.length ? [{ heading: 'Move to folder' } as MenuItem] : []),
        ...moves.map((m): MenuItem => ({ label: m.name, indent: true, run: () => this.store.update((st) => reorderBookmark(st, b.id, m.id, null)) })),
        ...(inFolder ? [{ label: 'Remove from folder', run: () => this.store.update((st) => reorderBookmark(st, b.id, DEFAULT_FOLDER, null)) } as MenuItem] : []),
        { label: 'Archive', run: () => this.archiveBookmark(b.id) },
        { label: 'Delete', danger: true, run: () => this.store.update((st) => removeBookmark(st, b.id)) },
      ]));
    this.dragSource(row, 'bookmark', b.id);
    this.dropOnRow(row, b);
    return row;
  }

  private renameInput(value: string, commit: (v: string) => void): HTMLInputElement {
    const input = h('input', { class: 'rename', type: 'text', value, 'aria-label': 'New name' });
    let done = false;
    const finish = (save: boolean) => { if (done) return; done = true; this.editing = null; if (save) commit(input.value); else this.render(); };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); finish(true); }
      else if (e.key === 'Escape') { e.stopPropagation(); finish(false); }
    });
    input.addEventListener('blur', () => { if (input.isConnected) finish(true); }); // ignore the blur caused by a re-render
    queueMicrotask(() => { input.focus(); input.select(); });
    return input;
  }

  // ---- three-dot menu ------------------------------------------------------------------------------------------

  private kebab(id: string, label: string, items: MenuItem[]): HTMLElement {
    const open = this.menuFor === id;
    const button = h('button', {
      class: 'icon kebab', 'aria-label': label, 'aria-haspopup': 'menu', 'aria-expanded': open ? 'true' : 'false',
      onClick: () => { this.menuFor = open ? null : id; this.render(); },
    }, '\u22ef');
    const wrap = h('span', { class: 'kwrap' }, button);
    if (!open) return wrap;
    const menu = h('div', { class: 'menu', role: 'menu' }, ...items.map((it) => {
      if ('heading' in it) return h('div', { class: 'mhead' }, it.heading);
      return h('button', {
        role: 'menuitem', class: `mitem${it.danger ? ' danger' : ''}${it.indent ? ' indent' : ''}`, disabled: it.disabled,
        onClick: () => { this.menuFor = null; void Promise.resolve(it.run()).then(() => this.render()); },
      }, it.label, it.note ? h('small', {}, it.note) : null);
    }));
    wrap.append(menu);
    queueMicrotask(() => menu.querySelector<HTMLButtonElement>('button:not([disabled])')?.focus());
    return wrap;
  }

  // ---- drag and drop -------------------------------------------------------------------------------------------

  private dragSource(el: HTMLElement, kind: 'bookmark' | 'folder', id: string): void {
    el.addEventListener('dragstart', (e) => {
      e.stopPropagation();
      this.dragging = { kind, id };
      e.dataTransfer?.setData('text/plain', id);
      if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
      el.classList.add('dragging');
    });
    el.addEventListener('dragend', () => { this.dragging = null; this.clearDropMarks(); el.classList.remove('dragging'); });
  }

  private clearDropMarks(): void {
    this.el.querySelectorAll('.drop-before, .drop-after, .drop-into').forEach((n) => n.classList.remove('drop-before', 'drop-after', 'drop-into'));
  }

  private after(e: DragEvent, el: HTMLElement): boolean {
    const r = el.getBoundingClientRect();
    return e.clientY > r.top + r.height / 2;
  }

  /** Dropping on a search row places the dragged search before or after it, in that row's folder. */
  private dropOnRow(row: HTMLElement, target: Bookmark): void {
    row.addEventListener('dragover', (e) => {
      if (this.dragging?.kind !== 'bookmark') return;
      e.preventDefault(); e.stopPropagation();
      this.clearDropMarks();
      row.classList.add(this.after(e, row) ? 'drop-after' : 'drop-before');
    });
    row.addEventListener('drop', (e) => {
      if (this.dragging?.kind !== 'bookmark') return;
      e.preventDefault(); e.stopPropagation();
      const dragged = this.dragging.id;
      const after = this.after(e, row);
      this.clearDropMarks();
      this.dragging = null;
      this.store.update((st) => {
        const sibs = st.bookmarks.filter((b) => b.folderId === target.folderId && b.id !== dragged);
        const i = sibs.findIndex((b) => b.id === target.id);
        const before = after ? (sibs[i + 1]?.id ?? null) : target.id;
        return reorderBookmark(st, dragged, target.folderId, before);
      });
    });
  }

  /** Dropping on empty space in a list moves the search to the end of that folder. */
  private dropOnList(list: HTMLElement, folderId: string): void {
    list.addEventListener('dragover', (e) => {
      if (this.dragging?.kind !== 'bookmark') return;
      e.preventDefault();
      this.clearDropMarks();
      list.classList.add('drop-into');
    });
    list.addEventListener('drop', (e) => {
      if (this.dragging?.kind !== 'bookmark') return;
      e.preventDefault();
      const dragged = this.dragging.id;
      this.clearDropMarks();
      this.dragging = null;
      this.store.update((st) => reorderBookmark(st, dragged, folderId, null));
    });
  }

  /** A search dropped on a folder goes into it; a folder dropped on a folder is placed before or after it. */
  private dropOnFolderHeader(header: HTMLElement, folderId: string): void {
    header.addEventListener('dragover', (e) => {
      if (!this.dragging) return;
      e.preventDefault(); e.stopPropagation();
      this.clearDropMarks();
      if (this.dragging.kind === 'bookmark') header.classList.add('drop-into');
      else header.classList.add(this.after(e, header) ? 'drop-after' : 'drop-before');
    });
    header.addEventListener('drop', (e) => {
      if (!this.dragging) return;
      e.preventDefault(); e.stopPropagation();
      const { kind, id } = this.dragging;
      const after = this.after(e, header);
      this.clearDropMarks();
      this.dragging = null;
      if (kind === 'bookmark') this.store.update((st) => reorderBookmark(st, id, folderId, null));
      else this.store.update((st) => {
        const named = st.folders.filter((f) => f.id !== DEFAULT_FOLDER && f.id !== id);
        const i = named.findIndex((f) => f.id === folderId);
        return reorderFolder(st, id, after ? (named[i + 1]?.id ?? null) : folderId);
      });
    });
  }

  /** Re-render when a live search changes state, but only if the Live tab is showing. */
  refreshLive(): void {
    if (this.tab === 'live') this.render();
  }

  private liveTab(): HTMLElement {
    const s = this.store.state;
    const wrap = h('div', { style: 'display:flex;flex-direction:column;gap:8px' },
      h('div', { class: 'muted' }, `Get an alert when a new item is listed. Up to ${MAX_LIVE} at once. Keep this tab open: alerts stop when it closes.`));
    const running = this.live.list();
    if (!running.length) wrap.append(h('div', { class: 'empty' }, 'No live searches running. Add one below.'));
    for (const r of running) {
      const b = s.bookmarks.find((x) => x.id === r.id);
      if (!b) continue;
      const label = r.status === 'live' ? 'Live' : r.status === 'connecting' ? 'Connecting' : r.status === 'error' ? 'Reconnecting' : 'Disconnected';
      const sound = h('select', { 'aria-label': `Alert sound for ${b.title}`, onChange: (e: Event) => {
        const v = (e.target as HTMLSelectElement).value;
        this.store.update((x) => setBookmarkSound(x, b.id, v));
        unlockAudio();
        playSound(v);
      } }, ...Object.keys(SOUNDS).map((k) => h('option', { value: k, selected: k === (b.sound ?? 'bell') }, k)));
      wrap.append(h('div', { class: 'item', style: 'flex-direction:column;align-items:stretch;gap:6px' },
        h('div', { class: 'row' }, h('span', { style: 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#f2d58f', title: b.title }, stripLeague(b.title, b.url)),
          h('small', {}, `${label}, ${r.hits} new`)),
        h('div', { class: 'row' }, sound,
          h('button', { class: 'btn', onClick: () => this.toggleLive(b.id, b.url) }, 'Stop'))));
    }
    if (running.length) wrap.append(h('button', { class: 'btn', onClick: () => this.live.stopAll() }, 'Stop all'));

    // Adding: pick one of your saved searches, or use the search open in this tab.
    const runningIds = new Set(running.map((r) => r.id));
    const choices = s.bookmarks.filter((b) => !b.archived && !s.folders.find((f) => f.id === b.folderId)?.archived && /\/search\//.test(b.url) && !runningIds.has(b.id));
    const here = location.href;
    const canUseHere = /\/search\//.test(here) && !!parseTradeUrl(here);
    const add = h('div', { class: 'item', style: 'flex-direction:column;align-items:stretch;gap:6px' }, h('strong', {}, 'Add live search'));
    if (choices.length) {
      const pick = h('select', { 'aria-label': 'Saved search to run live' },
        ...choices.map((b) => h('option', { value: b.id }, stripLeague(b.title, b.url))));
      add.append(h('div', { class: 'row' }, pick,
        h('button', { class: 'btn', onClick: () => { const b = choices.find((x) => x.id === (pick as HTMLSelectElement).value); if (b) void this.toggleLive(b.id, b.url); } }, 'Start')));
    } else if (!s.bookmarks.some((b) => !b.archived && /\/search\//.test(b.url))) {
      add.append(h('div', { class: 'muted' }, 'You have no saved searches yet. Use the current search, or save one in the Bookmarks tab.'));
    } else {
      add.append(h('div', { class: 'muted' }, 'All your saved searches are already running.'));
    }
    if (canUseHere) {
      add.append(h('button', { class: 'btn', onClick: () => void this.liveCurrent() }, 'Run the search open in this tab'));
    }
    wrap.append(add);
    return wrap;
  }

  /** Saves the search open in this tab (if it is not saved yet) and starts it live. */
  private async liveCurrent(): Promise<void> {
    const url = location.href;
    let b = this.store.state.bookmarks.find((x) => x.url === url);
    if (!b) {
      const title = await titleFor(url);
      this.store.update((st) => addBookmark(st, url, title));
      b = this.store.state.bookmarks.find((x) => x.url === url);
    }
    if (b) await this.toggleLive(b.id, b.url);
  }

  private async toggleLive(id: string, url: string): Promise<void> {
    unlockAudio(); // sound needs a click first
    if (this.live.get(id)) { this.live.stop(id); return; }
    const r = await this.live.start(id, url);
    if (r === 'failed') this.flash('Could not start this live search. Open it once in the trade site and try again.');
    if (r === 'limit') this.flash(`You can run ${MAX_LIVE} live searches at once.`);
    else if (r === 'unsupported') this.flash('This bookmark is not a live-capable search.');
  }

  private flash(msg: string): void {
    this.notice = msg;
    this.render();
    window.setTimeout(() => { this.notice = ''; this.render(); }, 4000);
  }

  private iconImg(icon: string): HTMLElement {
    return h('img', { class: 'ficon', src: api.runtime.getURL(`folder-icons/${icon}.png`), alt: iconLabel(icon), loading: 'lazy' });
  }

  private iconPicker(folderId: string, current: string | undefined): HTMLElement {
    const pick = (icon: string | undefined) => { this.pickerFor = null; this.store.update((st) => setFolderIcon(st, folderId, icon)); };
    const group = (ids: readonly string[]) => ids.map((id) =>
      h('button', { title: iconLabel(id), 'aria-label': iconLabel(id), 'aria-pressed': current === id ? 'true' : 'false', onClick: () => pick(id) }, this.iconImg(id)));
    return h('div', { class: 'picker', role: 'group', 'aria-label': 'Folder icons' },
      h('button', { class: 'none', onClick: () => pick(undefined) }, 'No icon'),
      ...group(ITEM_ICONS), ...group(CLASS_ICONS), ...group(ASCENDANCY_ICONS));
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
    type Key = 'showPriceHints' | 'highlightMods' | 'tierPicker' | 'fuzzyStats' | 'muteAlerts';
    const option = (label: string, key: Key, note?: string) => {
      const box = h('input', { type: 'checkbox', checked: s[key] });
      box.addEventListener('change', () => this.store.update((st) => ({ ...st, settings: { ...st.settings, [key]: box.checked } })));
      return h('label', { class: 'opt' }, box, h('span', {}, label, note ? h('small', { class: 'muted' }, note) : null));
    };
    const t = ratesStatus.table;
    const mins = t ? Math.max(0, Math.round((Date.now() - t.fetchedAt) / 60000)) : 0;
    return h('div', { style: 'display:flex;flex-direction:column;gap:12px' },
      h('div', { class: 'opts' },
        option('Show price hints on results', 'showPriceHints'),
        option('Highlight searched mods', 'highlightMods'),
        option('Tier picker on stat filters', 'tierPicker', 'Reload the page to apply'),
        option('Fuzzy stat search', 'fuzzyStats', 'Adds ~ in front of what you type'),
        option('Mute live search sounds', 'muteAlerts')),
      h('div', { class: 'muted' }, t
        ? `Rates for ${t.league} from poe.ninja, fetched ${mins} min ago. They refresh automatically every hour.`
        : 'Rates load automatically from poe.ninja when you open a PoE 2 search.'),
      h('div', { class: 'muted' }, `Divine Forge v${__VERSION__}`));
  }

  /** Called on every URL change so the history stays current. */
  async recordVisit(): Promise<void> {
    const url = location.href;
    if (!parseTradeUrl(url)) return;
    const title = await titleFor(url);
    this.store.update((s) => recordHistory(s, url, title));
  }

  /** Gives entries saved with an unreadable label (an encoded search) a proper one. */
  async relabel(): Promise<void> {
    const s = this.store.state;
    const urls = [...new Set([...s.history.map((h) => h.url), ...s.bookmarks.map((b) => b.url)])];
    const titles = new Map<string, string>();
    for (const url of urls) {
      const raw = [...s.history, ...s.bookmarks].find((x) => x.url === url)!.title;
      if (needsBetterTitle(raw)) titles.set(url, await titleFor(url));
    }
    const fix = <T extends { url: string; title: string }>(x: T): T => {
      const title = stripLeague(needsBetterTitle(x.title) && titles.has(x.url) ? titles.get(x.url)! : x.title, x.url);
      return title === x.title ? x : { ...x, title };
    };
    const next = { ...s, history: s.history.map(fix), bookmarks: s.bookmarks.map(fix) };
    const changed = next.history.some((x, i) => x !== s.history[i]) || next.bookmarks.some((x, i) => x !== s.bookmarks[i]);
    if (changed) this.store.update((st) => ({ ...st, history: st.history.map(fix), bookmarks: st.bookmarks.map(fix) }));
  }
}

declare const __VERSION__: string;
