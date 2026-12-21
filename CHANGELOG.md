# Changelog

## 0.6.0 (2026-12-21)

- The Divine Forge logo now sits before the name in the panel header.
- Bookmarks redesigned: folders look like folders (folder icon, count, collapse arrow) and saved searches look like plain rows. Searches that are not in a folder sit at the top level.
- Drag saved searches to reorder them, or drop them on a folder to move them in. Drag folders to reorder them.
- The folder dropdown on each search is gone. A three-dot menu on every search offers Update to current search, Rename, Move up, Move down, Move to folder and Delete. Folders have Rename, Change icon, Move up, Move down and Delete folder.

## 0.5.0 (2026-12-21)

- Paste an item copied in game into the Ctrl+K palette to search for its base type (uniques by name) in the current league.
- Base type list (1,805 bases) generated from RePoE game data. `npm run data` refreshes it after a patch.

## 0.4.0 (2026-12-20)

- Folder icons: pick one of 35 PoE 2 currency, item and ascendancy icons for each bookmark folder.
- New app icon (an anvil with a divine orb), original artwork. `npm run icons` regenerates the PNGs.

## 0.3.0 (2026-12-20)

- Fuzzy stat search: typing in a stat filter search box adds `~` at the start for you, so the trade site matches loosely. Deleting the `~` keeps it off for that search. On by default, switch off in Settings.

## 0.2.1 (2026-12-20)

- History and bookmarks now show readable names such as "Gale Strike Longbow, +# to Level of all Skills (Standard)" instead of the long encoded text the new trade site puts in the address. Entries saved earlier are renamed automatically.
- Live search works for these encoded searches: Divine Forge creates a stored search first, the way the site does.

## 0.2.0 (2026-12-20)

- Searched mod highlighting on results.
- Several live searches at once (up to 5) with per-search alert sounds, desktop notifications, flashing tab title and click-to-focus.
- Tier picker and result tier badges, using TierFill's code and data (MIT).
- Extension icons.
- CI builds Chrome and Firefox zips and creates GitHub Releases.

## 0.1.0 (2026-12-20)

- First version: docked side panel with bookmarks, folders and history in a stash tab theme.
- Ctrl+K command palette.
- Price hints on results with hourly rates from poe.ninja, no manual setup.
- Works on pathofexile2.com/trade, pathofexile.com/trade2 and basic PoE 1 pages.
