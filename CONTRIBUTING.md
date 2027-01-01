# Contributing

Thanks for helping. Divine Forge is a small TypeScript project with no framework.

## Set up

You need Node.js 22.22.2 or newer on the 22 line, 24.15 or newer on the 24 line, or 26+.

```
npm install
npm run dev        # rebuilds dist/chrome and dist/firefox on change
npm test
npm run typecheck
```

Load `dist/chrome` as an unpacked extension in Chrome, or `dist/firefox/manifest.json` as a temporary add-on in Firefox, then open a trade search.

## Where things live

| Path | What it does |
| --- | --- |
| `src/lib/` | Pure logic with unit tests: URLs, bookmarks and history, rates, price text, live search addresses |
| `src/content/` | What runs on the trade page: panel, command palette, price rows, highlighting, live search |
| `src/background.ts` | Rates fetching and desktop notifications |
| `src/vendor/tierfill/` | Vendored tier picker (MIT), see `THIRD_PARTY.md` |
| `build.mjs` | Builds both browsers; only the manifest differs |

## Rules of thumb

- The trade site's markup is not a public API. Keep selectors in one place per feature and say where they came from.
- Put logic you can test in `src/lib/`. Add a test with every change there.
- Build page elements with `h()` from `src/content/dom.ts`, never `innerHTML` with page text.
- Update the README when you add or change a feature.
- To release, bump `version` in `package.json`. CI creates the GitHub Release.

## Pull requests

Describe what changed and how you checked it, ideally in a real browser. Small PRs get reviewed faster.
