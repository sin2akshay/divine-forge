import type { Store } from './app';
import { describeEquivalent, parsePrice } from '../lib/price';

/**
 * Adds an "about N div / N ex" hint under each listed price.
 * The trade site's markup is not a public API: PRICE_SELECTORS is the one place to adjust if it changes.
 */
const PRICE_SELECTORS = ['[data-field="price"]', '.price'];
const ROW_SELECTORS = '.resultset .row, .results .row';
const MARK = 'data-divine-forge-hint';

export function startPriceRows(store: Store): void {
  const apply = () => {
    const { showPriceHints, exaltedPerDivine, chaosPerDivine } = store.state.settings;
    document.querySelectorAll<HTMLElement>(`[${MARK}]`).forEach((n) => n.remove());
    if (!showPriceHints) return;
    document.querySelectorAll(ROW_SELECTORS).forEach((row) => {
      const priceEl = PRICE_SELECTORS.map((q) => row.querySelector<HTMLElement>(q)).find(Boolean);
      if (!priceEl) return;
      const price = parsePrice(priceEl.textContent ?? '');
      if (!price) return;
      const hint = document.createElement('div');
      hint.setAttribute(MARK, '');
      hint.textContent = describeEquivalent(price, { exaltedPerDivine, chaosPerDivine });
      hint.style.cssText = 'font:12px system-ui,sans-serif;color:#d9a441;margin-top:2px';
      priceEl.after(hint);
    });
  };

  let timer: number | undefined;
  const schedule = () => { window.clearTimeout(timer); timer = window.setTimeout(apply, 150); };
  // Ignore our own hint nodes, otherwise inserting them would retrigger the observer forever.
  new MutationObserver((muts) => {
    if (muts.every((m) => [...m.addedNodes, ...m.removedNodes].every((n) => n instanceof HTMLElement && n.hasAttribute(MARK)))) return;
    schedule();
  }).observe(document.body, { childList: true, subtree: true });
  store.subscribe(schedule);
  schedule();
}
