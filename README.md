# Divine Forge

A browser extension for the Path of Exile 2 trade sites: the new `pathofexile2.com/trade` and the older `pathofexile.com/trade2`, plus basic PoE 1 support. Builds for **Chrome and Firefox** from one codebase.

## Features (v0.1)

- **Docked side panel** that resizes the page instead of covering it. Bookmarks with folders, search history, settings. Stash tab look.
- **Command palette** (`Ctrl+K` / `Cmd+K`): search bookmarks, history and actions from the keyboard.
- **Price hints** on results: "about 882 ex" under a 3 divine listing. Rates come from poe.ninja automatically, cached for an hour, no setup.
- Settings and bookmarks stay in your browser (`storage.local`). The only network call is the hourly rates request to poe.ninja.

## Not yet verified

The extension has been built and unit tested, but **not yet run against the live trade site**. The result-row selectors in `src/content/price-rows.ts` are best guesses and may need adjusting. Please report anything that looks off.

## Develop

```
npm install
npm run build        # dist/chrome and dist/firefox
npm run dev          # rebuild on change
npm test             # unit tests
npm run typecheck
npm run package      # zip files for the stores
```

Load it:

- **Chrome:** `chrome://extensions`, turn on Developer mode, Load unpacked, pick `dist/chrome`.
- **Firefox:** `about:debugging`, This Firefox, Load Temporary Add-on, pick `dist/firefox/manifest.json`.

## Roadmap

Multi live search with alerts, paste-an-item search, tier selector, build-based upgrade check, cloud sync, live poe.ninja rates, more languages.

## Licence

MIT. Divine Forge is not affiliated with Grinding Gear Games.
