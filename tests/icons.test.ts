import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { ALL_ICONS, iconLabel, isFolderIcon } from '../src/lib/icons';
import { emptyState, setFolderIcon, DEFAULT_FOLDER } from '../src/lib/model';

describe('folder icons', () => {
  it('has a bundled image for every icon', () => {
    for (const id of ALL_ICONS) expect(existsSync(`assets/folder-icons/${id}.png`), id).toBe(true);
    expect(ALL_ICONS).toHaveLength(58);
    expect(new Set(ALL_ICONS).size).toBe(58);
  });
  it('covers the 1.0 ascendancies', () => {
    for (const id of ['knight', 'master-at-arms', 'assassin', 'infiltrator', 'oracle', 'shaman', 'martial-artist', 'abyssal-lich']) expect(isFolderIcon(id), id).toBe(true);
  });
  it('labels icons', () => {
    expect(iconLabel('master-at-arms')).toBe('Master at Arms');
    expect(iconLabel('smith-of-kitava')).toBe('Smith of Kitava');
    expect(iconLabel('divine')).toBe('Divine');
  });
  it('sets and clears a folder icon, ignoring unknown ones', () => {
    let s = setFolderIcon(emptyState(), DEFAULT_FOLDER, 'divine');
    expect(s.folders[0]!.icon).toBe('divine');
    expect(setFolderIcon(s, DEFAULT_FOLDER, '../evil')).toBe(s);
    s = setFolderIcon(s, DEFAULT_FOLDER, undefined);
    expect(s.folders[0]!.icon).toBeUndefined();
    expect(isFolderIcon('lich')).toBe(true);
    expect(isFolderIcon('nope')).toBe(false);
  });
});
