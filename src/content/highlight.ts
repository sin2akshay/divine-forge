import type { Store } from './app';
import { matchesAny, statNeedle } from '../lib/highlight';

/**
 * Highlights the mods on each result that you searched for.
 * Selectors follow the live PoE 2 page (see src/vendor/tierfill notes): stat rows are `.filter.full-span`
 * inside the group that holds the "+ Add Stat Filter" box; result mods are `.item-mod--*`.
 */
const MOD_SELECTOR = '.item-mod, .explicitMod, .implicitMod';
/** A mod line also carries tier labels and affix names; this is the mod text alone. */
const TEXT_SELECTOR = ':scope > .lc:not(.l):not(.r)';
const ROW_SELECTOR = '.results .row, .resultset .row';
const CLASS = 'df-hit';
const STYLE = `.${CLASS}{background:rgba(217,164,65,.28);border-radius:2px;box-shadow:inset 3px 0 0 #d9a441}`;

function searchedNeedles(): RegExp[] {
  const groups = new Set<Element>();
  document.querySelectorAll<HTMLInputElement>('input.multiselect__input').forEach((a) => {
    if (a.placeholder.trim().toLowerCase() !== '+ add stat filter') return;
    const g = a.closest('.filter-group');
    if (g) groups.add(g);
  });
  const needles: RegExp[] = [];
  groups.forEach((g) =>
    g.querySelectorAll('.filter.full-span:not(.disabled) .filter-title').forEach((t) => {
      const n = statNeedle(t.textContent ?? '');
      if (n) needles.push(n);
    }));
  return needles;
}

export function startHighlight(store: Store): void {
  const style = document.createElement('style');
  style.textContent = STYLE;
  document.head.append(style);

  const apply = () => {
    const on = store.state.settings.highlightMods;
    const needles = on ? searchedNeedles() : [];
    document.querySelectorAll(`${ROW_SELECTOR}`).forEach((row) =>
      row.querySelectorAll(MOD_SELECTOR).forEach((mod) => {
        const hit = needles.length > 0 && matchesAny(needles, (mod.querySelector(TEXT_SELECTOR) ?? mod).textContent ?? '');
        if (hit !== mod.classList.contains(CLASS)) mod.classList.toggle(CLASS, hit);
      }));
  };

  let timer: number | undefined;
  const schedule = () => { window.clearTimeout(timer); timer = window.setTimeout(apply, 200); };
  // Class and value changes cover disabling a stat row; class toggles by this function are no-ops once applied.
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  store.subscribe(schedule);
  schedule();
}
