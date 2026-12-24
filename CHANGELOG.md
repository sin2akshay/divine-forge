# Changelog

## 0.7.4 (2026-12-24)

Game data for Path of Exile 2 patch 1.0.1:

- Tier picker: new ranges for the raised fire, cold, lightning and chaos damage tiers on rings and the spell damage tiers on amulets.
- Paste an item to search: knows the new base types, including the Enriched Crimson and Enriched Bloodstone Amulets.

## 0.7.3 (2026-12-23)

Fixes found by reading the live site's own scripts (the search page itself needs a signed-in browser):

- Price hints did not appear: the site writes prices as "1×Orb of Augmentation" and the extension only understood "1x".
- Searched-mod highlighting missed lines that carry a tier label or affix name. Only the mod text is compared now.
- Live search on `pathofexile2.com` used the wrong API address (`/api/trade2` instead of `/api/trade`), expected the wrong new-listing message, and reconnected much faster than the site does. It now stops after five tries or when the account is rate limited, and shows "Disconnected".
- Paste an item to search did nothing useful on `pathofexile2.com`: the new site reads the search from the address, not from `?q=`.

## 0.7.2 (2026-12-21)

- Saved search names now work like Better Trading: the item name or type from the search bar, otherwise the category with its rarity (for example "Ring (Rare)"). Stat filters are never used as a name any more. With none of these, the name box stays empty and Save asks you for a name. History entries are named the same way. The extension no longer downloads the trade site's stat list just to build names.

## 0.7.1 (2026-12-21)

- Saving a search with no item name no longer saves a generic "Search" name. The name box starts empty ("Name this search"), suggests the item name only when there is one, and pressing Save with no name asks for one inline.

## 0.7.0 (2026-12-21)

- Archive: saved searches and folders have an Archive item in their three-dot menu. Archived items are hidden from the list, the Live tab and Ctrl+K, and sit in a collapsed Archived section at the bottom of Bookmarks, where you can Restore or Delete them. Archiving a search stops its live search. A search restored from an archived folder goes to the top level.
- Live tab: it now lists only live searches you have started, with an empty message. Add one from a dropdown of your saved searches, or run the search open in this tab (it is saved first). Nothing is logged until you start one.
- Saved searches are no longer named with the league. The league is already in the link. Existing names are cleaned up automatically.
- Move to folder no longer offers "No folder". Use Remove from folder (shown only inside a folder) or drag the search out.
- Folder icons: 58 now (was 35). Added the PoE2 1.0 ascendancies (Master at Arms, Knight, Assassin, Infiltrator, Oracle, Shaman, Martial Artist, Spirit Walker, Disciple of Varashta, Abyssal Lich), 8 class portraits and 5 more currency and crafting items.
- Settings tab: the options are one left-aligned list, each checkbox beside its label, with short explanations underneath.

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
