# Third-party code and data

- **TierFill** (MIT, Copyright (c) 2026 Sknoww), https://github.com/Sknoww/tierfill.
  `src/vendor/tierfill/` holds its tier picker, result tier badges and mod tier snapshot (`data-snapshot.json`).
  The snapshot is derived from PoE2DB and GGG's trade stat list. Licence text: `src/vendor/tierfill/LICENSE`.
  Local changes are noted at the top of `src/vendor/tierfill/content/index.mjs`.

- **Folder icons** (`assets/folder-icons/`): 18 currency and item icons and 17 ascendancy emblems from Path of Exile 2, the same artwork the original Better Trading (MIT, exile-center) and other fan sites use. The art is the property of Grinding Gear Games. Path of Exile is a trademark of Grinding Gear Games, and Divine Forge is a fan project that is not affiliated with or endorsed by them. Check GGG's current fan content terms before redistributing or publishing to a store; the icons are only used for folder labels and can be removed without affecting anything else.
- **App icon** (`icons/icon.svg`): original artwork made for this project (an anvil with a divine orb), not taken from the game. Regenerate the PNGs with `node scripts/make-icons.mjs`.
