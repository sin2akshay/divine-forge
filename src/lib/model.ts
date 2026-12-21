import { canonicalUrl, parseTradeUrl } from './url';
import { isEncodedSearchId } from './query';
import { isFolderIcon } from './icons';

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  folderId: string;
  createdAt: number;
  /** Alert sound for live search: a key of SOUNDS in live-alert.ts. */
  sound?: string;
  /** Hidden from the main list, Live and the palette until restored. */
  archived?: boolean;
}
export interface Folder {
  id: string;
  name: string;
  /** A key of ALL_ICONS in icons.ts; none means no icon. */
  icon?: string;
  collapsed?: boolean;
  archived?: boolean;
}
export interface HistoryEntry {
  url: string;
  title: string;
  visitedAt: number;
}
export interface Settings {
  panelOpen: boolean;
  showPriceHints: boolean;
  highlightMods: boolean;
  tierPicker: boolean;
  fuzzyStats: boolean;
  muteAlerts: boolean;
}
export interface State {
  folders: Folder[];
  bookmarks: Bookmark[];
  history: HistoryEntry[];
  settings: Settings;
}

export const HISTORY_LIMIT = 50;
export const DEFAULT_FOLDER = 'default';

export const emptyState = (): State => ({
  folders: [{ id: DEFAULT_FOLDER, name: 'Saved searches' }],
  bookmarks: [],
  history: [],
  settings: { panelOpen: true, showPriceHints: true, highlightMods: true, tierPicker: true, fuzzyStats: true, muteAlerts: false },
});

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function defaultTitle(url: string): string {
  const loc = parseTradeUrl(url);
  if (!loc) return url;
  const kind = url.includes('/exchange/') ? 'Bulk' : 'Search';
  // Encoded ids are long unreadable text; a placeholder is shown until the real label is worked out.
  const id = loc.id && !isEncodedSearchId(loc.id) ? loc.id : undefined;
  return id ? `${kind} ${id}` : kind; // the league is not part of the name: it is already in the URL
}

export function addBookmark(s: State, url: string, title: string, folderId = DEFAULT_FOLDER, now = Date.now()): State {
  const canon = canonicalUrl(url);
  if (s.bookmarks.some((b) => canonicalUrl(b.url) === canon && b.folderId === folderId)) return s;
  const fid = s.folders.some((f) => f.id === folderId) ? folderId : DEFAULT_FOLDER;
  const bookmark: Bookmark = { id: uid(), title: title.trim() || defaultTitle(url), url, folderId: fid, createdAt: now };
  return { ...s, bookmarks: [...s.bookmarks, bookmark] };
}

export function removeBookmark(s: State, id: string): State {
  return { ...s, bookmarks: s.bookmarks.filter((b) => b.id !== id) };
}

export function renameBookmark(s: State, id: string, title: string): State {
  return { ...s, bookmarks: s.bookmarks.map((b) => (b.id === id ? { ...b, title: title.trim() || b.title } : b)) };
}

export function setBookmarkSound(s: State, id: string, sound: string): State {
  return { ...s, bookmarks: s.bookmarks.map((b) => (b.id === id ? { ...b, sound } : b)) };
}

export function moveBookmark(s: State, id: string, folderId: string): State {
  if (!s.folders.some((f) => f.id === folderId)) return s;
  return { ...s, bookmarks: s.bookmarks.map((b) => (b.id === id ? { ...b, folderId } : b)) };
}

export function setFolderIcon(s: State, id: string, icon: string | undefined): State {
  if (icon !== undefined && !isFolderIcon(icon)) return s;
  return { ...s, folders: s.folders.map((f) => (f.id === id ? { ...f, icon } : f)) };
}

/**
 * Moves a bookmark into `folderId`, placed before `beforeId`, or last in that folder when beforeId is null.
 * Display order inside a folder is the order of the bookmarks array.
 */
export function reorderBookmark(s: State, id: string, folderId: string, beforeId: string | null): State {
  const item = s.bookmarks.find((b) => b.id === id);
  if (!item || !s.folders.some((f) => f.id === folderId) || beforeId === id) return s;
  const moved: Bookmark = { ...item, folderId };
  const rest = s.bookmarks.filter((b) => b.id !== id);
  let at = beforeId ? rest.findIndex((b) => b.id === beforeId) : -1;
  if (at < 0) {
    // Last in the folder: right after its current last item, or at the end of the list.
    let last = -1;
    rest.forEach((b, i) => { if (b.folderId === folderId) last = i; });
    at = last + 1 || rest.length;
  }
  rest.splice(at, 0, moved);
  return { ...s, bookmarks: rest };
}

/** Moves a bookmark one place up (-1) or down (1) among the bookmarks of its own folder. */
export function shiftBookmark(s: State, id: string, delta: -1 | 1): State {
  const item = s.bookmarks.find((b) => b.id === id);
  if (!item) return s;
  const sibs = s.bookmarks.filter((b) => b.folderId === item.folderId);
  const i = sibs.findIndex((b) => b.id === id);
  const j = i + delta;
  if (j < 0 || j >= sibs.length) return s;
  return reorderBookmark(s, id, item.folderId, delta < 0 ? sibs[j]!.id : (sibs[j + 1]?.id ?? null));
}

/** Moves a folder before `beforeId` (or last). The default folder is the root list and never moves. */
export function reorderFolder(s: State, id: string, beforeId: string | null): State {
  if (id === DEFAULT_FOLDER || beforeId === DEFAULT_FOLDER || beforeId === id) return s;
  const folder = s.folders.find((f) => f.id === id);
  if (!folder) return s;
  const rest = s.folders.filter((f) => f.id !== id);
  const at = beforeId ? rest.findIndex((f) => f.id === beforeId) : -1;
  rest.splice(at < 0 ? rest.length : at, 0, folder);
  return { ...s, folders: rest };
}

export function shiftFolder(s: State, id: string, delta: -1 | 1): State {
  const named = s.folders.filter((f) => f.id !== DEFAULT_FOLDER);
  const i = named.findIndex((f) => f.id === id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= named.length) return s;
  return reorderFolder(s, id, delta < 0 ? named[j]!.id : (named[j + 1]?.id ?? null));
}

/** Points a saved search at a new address, optionally renaming it. */
export function updateBookmarkUrl(s: State, id: string, url: string, title?: string): State {
  return { ...s, bookmarks: s.bookmarks.map((b) => (b.id === id ? { ...b, url, title: title?.trim() || b.title } : b)) };
}

export function renameFolder(s: State, id: string, name: string): State {
  const n = name.trim();
  if (!n || id === DEFAULT_FOLDER) return s;
  return { ...s, folders: s.folders.map((f) => (f.id === id ? { ...f, name: n } : f)) };
}

export function setFolderCollapsed(s: State, id: string, collapsed: boolean): State {
  return { ...s, folders: s.folders.map((f) => (f.id === id ? { ...f, collapsed } : f)) };
}

export function addFolder(s: State, name: string): State {
  const n = name.trim();
  if (!n) return s;
  return { ...s, folders: [...s.folders, { id: uid(), name: n }] };
}

/** Deleting a folder moves its bookmarks to the default folder. */
/** Archives or restores a saved search. A search restored into an archived or missing folder goes to the top level. */
export function setBookmarkArchived(s: State, id: string, archived: boolean): State {
  return {
    ...s,
    bookmarks: s.bookmarks.map((b) => {
      if (b.id !== id) return b;
      if (archived) return { ...b, archived: true };
      const { archived: _a, ...rest } = b;
      const home = s.folders.find((f) => f.id === b.folderId);
      return !home || home.archived ? { ...rest, folderId: DEFAULT_FOLDER } : rest;
    }),
  };
}

/** Archives or restores a folder together with everything in it. The default list cannot be archived. */
export function setFolderArchived(s: State, id: string, archived: boolean): State {
  if (id === DEFAULT_FOLDER) return s;
  return {
    ...s,
    folders: s.folders.map((f) => {
      if (f.id !== id) return f;
      if (archived) return { ...f, archived: true };
      const { archived: _a, ...rest } = f;
      return rest;
    }),
  };
}

export function removeFolder(s: State, id: string): State {
  if (id === DEFAULT_FOLDER) return s;
  return {
    ...s,
    folders: s.folders.filter((f) => f.id !== id),
    bookmarks: s.bookmarks.map((b) => (b.folderId === id ? { ...b, folderId: DEFAULT_FOLDER } : b)),
  };
}

export function recordHistory(s: State, url: string, title: string, now = Date.now()): State {
  if (!parseTradeUrl(url)) return s;
  const canon = canonicalUrl(url);
  const rest = s.history.filter((h) => canonicalUrl(h.url) !== canon);
  const entry: HistoryEntry = { url, title: title || defaultTitle(url), visitedAt: now };
  return { ...s, history: [entry, ...rest].slice(0, HISTORY_LIMIT) };
}

export function clearHistory(s: State): State {
  return { ...s, history: [] };
}

/** Fills gaps in stored data so older versions keep loading. */
export function normalize(raw: Partial<State> | undefined): State {
  const e = emptyState();
  if (!raw) return e;
  const folders = raw.folders?.length ? raw.folders : e.folders;
  return {
    folders: folders.some((f) => f.id === DEFAULT_FOLDER) ? folders : [...e.folders, ...folders],
    bookmarks: raw.bookmarks ?? [],
    history: raw.history ?? [],
    settings: { ...e.settings, ...raw.settings },
  };
}
