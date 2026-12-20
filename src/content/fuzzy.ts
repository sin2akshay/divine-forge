import type { Store } from './app';
import { withFuzzyPrefix } from '../lib/fuzzy';

const isStatBox = (el: EventTarget | null): el is HTMLInputElement =>
  el instanceof HTMLInputElement &&
  el.classList.contains('multiselect__input') &&
  (el.placeholder.trim().toLowerCase() === '+ add stat filter' || !!el.closest('.filter-select-mutate'));

/**
 * Types "~" for you at the start of a stat filter search, which makes the trade site match loosely.
 * Runs in the capture phase, so the site's own input handler already sees the prefixed text.
 */
export function startFuzzyStats(store: Store): void {
  document.addEventListener('input', (e) => {
    if (!store.state.settings.fuzzyStats || !isStatBox(e.target)) return;
    const box = e.target;
    const next = withFuzzyPrefix(box.value, box.selectionStart, (e as InputEvent).inputType ?? '');
    if (!next) return;
    box.value = next.value;
    box.setSelectionRange(next.caret, next.caret);
  }, true);
}
