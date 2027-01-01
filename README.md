<div align="center">

<img src="docs/screenshots/banner.webp" alt="Divine Forge: a faster, friendlier Path of Exile 2 trade site" width="100%">

<br>

[![Download](https://img.shields.io/badge/Download_latest-d9a441?style=for-the-badge)](https://github.com/sin2akshay/divine-forge/releases/latest)

[![CI](https://github.com/sin2akshay/divine-forge/actions/workflows/ci.yml/badge.svg)](https://github.com/sin2akshay/divine-forge/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/sin2akshay/divine-forge)](https://github.com/sin2akshay/divine-forge/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Chrome](https://img.shields.io/badge/Chrome-supported-brightgreen?logo=googlechrome&logoColor=white)
![Firefox](https://img.shields.io/badge/Firefox-supported-brightgreen?logo=firefoxbrowser&logoColor=white)

[Features](#-features) · [Install](#-install) · [Develop](#%EF%B8%8F-develop) · [Project page](https://sin2akshay.github.io/divine-forge/) · [Report a bug](https://github.com/sin2akshay/divine-forge/issues/new/choose) · [Changelog](CHANGELOG.md)

</div>

---

**Divine Forge** is a browser extension for the Path of Exile 2 trade sites: the new `pathofexile2.com/trade` and the older `pathofexile.com/trade2`, plus basic PoE 1 support. Save searches, jump anywhere with <kbd>Ctrl</kbd> + <kbd>K</kbd>, see prices in the currency that matters, spot the mods you searched for, and watch several live searches at once. One codebase builds for **Chrome and Firefox**.

## ✨ Features

| | Feature | What you get |
| :-: | --- | --- |
| 📌 | **Docked side panel** | Resizes the page instead of covering it. Bookmarks with collapsible folders, drag and drop ordering and a three-dot menu on every search (update to the current search, rename, move, archive, delete), an Archived section for restoring hidden searches and folders, search history, live searches, settings. Stash tab look. Searches are named after the item name or type you searched for (or its category and rarity), as Better Trading does, even on the new site where the address holds the whole search. If there is none, Save asks you for a name. |
| 🗂️ | **Folder icons** | Give each bookmark folder one of 58 Path of Exile 2 currency, item, class or ascendancy icons, including the 1.0 ascendancies. Pick one with Change icon in the folder's three-dot menu. |
| ⌨️ | **Command palette** | `Ctrl+K` / `Cmd+K` to search bookmarks, history and actions from the keyboard. |
| 📋 | **Paste an item to search** | Press `Ctrl+K`, paste an item copied in game (`Ctrl+C` over it), and pick the result to search the same league for its base type (uniques by name). Base types come from [RePoE](https://github.com/repoe-fork/repoe) game data. Mod filters are not added yet. |
| 💰 | **Price hints** | Shows "about 882 ex" under a 3 divine listing. Rates come from poe.ninja automatically, cached for an hour, no setup. |
| 🔦 | **Searched mod highlighting** | Mods that match your stat filters are marked on every result. |
| 🔔 | **Several live searches at once** | Up to 5. Pick a saved search or run the one open in the tab; only started ones are listed. Each has its own alert sound, a desktop notification, and a flashing tab title. Clicking the notification brings the tab forward. Keep the tab open. |
| 🔍 | **Fuzzy stat search** | Typing in a stat filter box adds `~` for you, so "cold res" finds "+#% to Cold Resistance". Toggle in Settings. |
| 🎯 | **Tier picker** | Pick a tier and the minimum value is filled in. Also adds tier badges to results. This is TierFill's code and data (MIT), see `THIRD_PARTY.md`. |

🔒 Settings and bookmarks stay in your browser (`storage.local`). The only network calls are the hourly rates request to poe.ninja and the live searches you start.

<img src="docs/screenshots/folder-icons.webp" alt="The 58 folder icons: currency, items, classes and ascendancies" width="100%">

## ⚙️ How it works

<img src="docs/screenshots/flow.webp" alt="Divine Forge runs in your browser between the trade site, local storage and poe.ninja rates" width="100%">

## 🚀 Install

1. Download `divine-forge-chrome-<version>.zip` or `divine-forge-firefox-<version>.zip` from the [latest release](https://github.com/sin2akshay/divine-forge/releases/latest).
2. **Chrome / Edge:** unzip it, open `chrome://extensions`, turn on Developer mode, choose Load unpacked, and pick the folder.
3. **Firefox:** open `about:debugging`, This Firefox, Load Temporary Add-on, and pick the zip. (A permanent install needs Mozilla signing, which is not set up yet.)
4. Open a PoE 2 trade search. The panel appears on the right; press `Ctrl+K` for the palette.

## 🧪 Not yet verified

Price rows, mod highlighting, live search and paste-to-search were checked on 23 December 2026 against the scripts `pathofexile2.com` sends to the browser, and are covered by unit tests. They have **not been run end to end on a signed-in search page**, so please report anything that looks off. The older `pathofexile.com/trade2` address has not been checked.

## 🛠️ Develop

```
npm install
npm run build        # dist/chrome and dist/firefox
npm run dev          # rebuild on change
npm test             # unit tests
npm run typecheck
npm run package      # dist/divine-forge-chrome-<version>.zip and dist/divine-forge-firefox-<version>.zip
```

Load it:

- **Chrome:** `chrome://extensions`, turn on Developer mode, Load unpacked, pick `dist/chrome`.
- **Firefox:** `about:debugging`, This Firefox, Load Temporary Add-on, pick `dist/firefox/manifest.json`.

## 📦 Builds and releases (GitHub Actions)

- Every push and pull request runs typecheck, tests and the build, then uploads the Chrome and Firefox zips as run artifacts (Actions tab, open a run, Artifacts).
- When `version` in `package.json` changes on `main`, the workflow also creates a GitHub Release `v<version>` with both zips and generated notes. To ship a new version, bump `version` and merge.
- **Project page:** `.github/workflows/pages.yml` builds a GitHub Pages site (`site/`) after every successful CI run on `main`. It shows download buttons for the latest Chrome and Firefox zips, install steps and the full changelog rendered from `CHANGELOG.md`, with links to each release. In the repository settings, Pages must be set to the "GitHub Actions" source once.
- Store publishing (Chrome Web Store, Firefox Add-ons) is manual for now.
- Install a release zip: Chrome needs it unzipped and loaded as unpacked. Firefox loads it as a temporary add-on until it is signed through Firefox Add-ons.

## 🗺️ Roadmap

Paste-an-item search with mod filters (the base-type part shipped in 0.5.0), build-based upgrade check, cloud sync, keeping live searches running across tabs, more languages.

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Privacy details are in [PRIVACY.md](PRIVACY.md) and security reporting in [SECURITY.md](SECURITY.md).

## 🙏 Credits

The tier picker and its data come from [TierFill](https://github.com/Sknoww/tierfill) by Sknoww (MIT). Currency rates are from [poe.ninja](https://poe.ninja/). Folder icons are Path of Exile artwork (c) Grinding Gear Games, see [THIRD_PARTY.md](THIRD_PARTY.md); the app icon is original. Ideas and lessons from [Better Trading](https://github.com/exile-center/better-trading) and other trade extensions.

## ⚖️ Licence

MIT. Divine Forge is not affiliated with Grinding Gear Games.
