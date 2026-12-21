import { describe, expect, it } from 'vitest';
import {
  addBookmark, addFolder, emptyState, renameFolder, reorderBookmark, reorderFolder, setFolderCollapsed, shiftBookmark, shiftFolder,
  updateBookmarkUrl, DEFAULT_FOLDER, type State,
} from '../src/lib/model';

const url = (n: number) => `https://www.pathofexile.com/trade2/search/poe2/Standard/id${n}`;
const build = (): State => {
  let s = addFolder(addFolder(emptyState(), 'Flips'), 'Gear');
  const [flips, gear] = [s.folders[1]!.id, s.folders[2]!.id];
  s = addBookmark(s, url(1), 'a');
  s = addBookmark(s, url(2), 'b');
  s = addBookmark(s, url(3), 'c', flips);
  s = addBookmark(s, url(4), 'd', flips);
  s = addBookmark(s, url(5), 'e', gear);
  return s;
};
const order = (s: State, folder: string) => s.bookmarks.filter((b) => b.folderId === folder).map((b) => b.title).join('');
const id = (s: State, title: string) => s.bookmarks.find((b) => b.title === title)!.id;

describe('reordering bookmarks', () => {
  it('moves within a folder', () => {
    let s = build();
    s = reorderBookmark(s, id(s, 'a'), DEFAULT_FOLDER, null);
    expect(order(s, DEFAULT_FOLDER)).toBe('ba');
    s = reorderBookmark(s, id(s, 'a'), DEFAULT_FOLDER, id(s, 'b'));
    expect(order(s, DEFAULT_FOLDER)).toBe('ab');
  });
  it('moves into a folder before an item or last', () => {
    let s = build();
    const flips = s.folders[1]!.id;
    s = reorderBookmark(s, id(s, 'a'), flips, id(s, 'd'));
    expect(order(s, flips)).toBe('cad');
    expect(order(s, DEFAULT_FOLDER)).toBe('b');
    s = reorderBookmark(s, id(s, 'b'), flips, null);
    expect(order(s, flips)).toBe('cadb');
  });
  it('moves into an empty folder and rejects bad targets', () => {
    let s = build();
    s = addFolder(s, 'Empty');
    const empty = s.folders[3]!.id;
    s = reorderBookmark(s, id(s, 'a'), empty, null);
    expect(order(s, empty)).toBe('a');
    expect(reorderBookmark(s, id(s, 'a'), 'missing', null)).toBe(s);
    expect(reorderBookmark(s, 'missing', empty, null)).toBe(s);
  });
  it('shifts one place up or down and stops at the ends', () => {
    let s = build();
    const flips = s.folders[1]!.id;
    s = shiftBookmark(s, id(s, 'c'), 1);
    expect(order(s, flips)).toBe('dc');
    expect(shiftBookmark(s, id(s, 'c'), 1)).toBe(s);
    s = shiftBookmark(s, id(s, 'c'), -1);
    expect(order(s, flips)).toBe('cd');
    expect(shiftBookmark(s, id(s, 'c'), -1)).toBe(s);
  });
});

describe('folders', () => {
  const names = (s: State) => s.folders.map((f) => f.name).join(',');
  it('reorders folders but never the root', () => {
    let s = build();
    const [flips, gear] = [s.folders[1]!.id, s.folders[2]!.id];
    s = reorderFolder(s, gear, flips);
    expect(names(s)).toBe('Saved searches,Gear,Flips');
    s = shiftFolder(s, gear, 1);
    expect(names(s)).toBe('Saved searches,Flips,Gear');
    expect(shiftFolder(s, gear, 1)).toBe(s);
    expect(reorderFolder(s, DEFAULT_FOLDER, null)).toBe(s);
    expect(reorderFolder(s, gear, DEFAULT_FOLDER)).toBe(s);
  });
  it('renames and collapses', () => {
    let s = build();
    const flips = s.folders[1]!.id;
    s = renameFolder(s, flips, '  Quick flips ');
    expect(s.folders[1]!.name).toBe('Quick flips');
    expect(renameFolder(s, flips, '  ')).toBe(s);
    expect(renameFolder(s, DEFAULT_FOLDER, 'x')).toBe(s);
    s = setFolderCollapsed(s, flips, true);
    expect(s.folders[1]!.collapsed).toBe(true);
  });
  it('updates a saved search address and keeps its name', () => {
    let s = build();
    const b = id(s, 'a');
    s = updateBookmarkUrl(s, b, url(99));
    expect(s.bookmarks.find((x) => x.id === b)).toMatchObject({ url: url(99), title: 'a' });
    s = updateBookmarkUrl(s, b, url(100), 'new name');
    expect(s.bookmarks.find((x) => x.id === b)!.title).toBe('new name');
  });
});
