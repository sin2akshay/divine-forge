# Divine Forge

A browser extension for the Path of Exile 2 trade sites: the new `pathofexile2.com/trade` and the older `pathofexile.com/trade2`, plus basic PoE 1 support. Builds for **Chrome and Firefox** from one codebase.

## Features (v0.2)

- **Docked side panel** that resizes the page instead of covering it. Bookmarks with folders, search history, live searches, settings. Stash tab look.
- **Command palette** (`Ctrl+K` / `Cmd+K`): search bookmarks, history and actions from the keyboard.
- **Price hints** on results: "about 882 ex" under a 3 divine listing. Rates come from poe.ninja automatically, cached for an hour, no setup.
- **Searched mod highlighting**: mods that match your stat filters are marked on every result.
- **Several live searches at once** (up to 5) from your bookmarks, each with its own alert sound, a desktop notification, and a flashing tab title. Clicking the notification brings the tab forward. Keep the tab open.
- **Tier picker** on stat filters: pick a tier and the minimum value is filled in. Also adds tier badges to results. This is TierFill's code and data (MIT), see `THIRD_PARTY.md`.
- Settings and bookmarks stay in your browser (`storage.local`). The only network calls are the hourly rates request to poe.ninja and the live searches you start.

## Not yet verified

The extension is built and unit tested, but **not yet run in a real browser on the live trade site**. Price rows use selectors from the original Better Trading. The live search addresses (`src/lib/live.ts`) follow the site's API shape but are undocumented, so live search on `pathofexile2.com` especially needs a real test. The tier picker and its selectors come from TierFill, which targets the live site. Please report anything that looks off.

## Develop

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

## Builds and releases (GitHub Actions)

- Every push and pull request runs typecheck, tests and the build, then uploads the Chrome and Firefox zips as run artifacts (Actions tab, open a run, Artifacts).
- When `version` in `package.json` changes on `main`, the workflow also creates a GitHub Release `v<version>` with both zips and generated notes. To ship a new version, bump `version` and merge.
- This repository uses git's SHA-256 object format, so the workflow checks out the code with plain git instead of `actions/checkout`. If the repository is ever recreated in the normal SHA-1 format, switch back to `actions/checkout@v4`.
- Store publishing (Chrome Web Store, Firefox Add-ons) is manual for now.
- Install a release zip: Chrome needs it unzipped and loaded as unpacked. Firefox loads it as a temporary add-on until it is signed through Firefox Add-ons.

## Roadmap

Paste-an-item search, build-based upgrade check, cloud sync, keeping live searches running across tabs, more languages.

## Licence

MIT. Divine Forge is not affiliated with Grinding Gear Games.
