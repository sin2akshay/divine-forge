import api from '../lib/ext';
import type { Store } from './app';
import { describeEquivalent, parsePrice } from '../lib/price';
import { isFresh, type RatesTable } from '../lib/rates';
import { parseTradeUrl } from '../lib/url';

/**
 * Adds an "about N div / N ex" hint under each listed price, using hourly poe.ninja rates fetched by the background script.
 * The trade site's markup is not a public API: PRICE_SELECTORS is the one place to adjust if it changes.
 */
const PRICE_SELECTORS = ['[data-field="price"]', '.price'];
const ROW_SELECTORS = '.resultset .row, .results .row';
const MARK = 'data-divine-forge-hint';

export interface RatesStatus {
  table: RatesTable | null;
}
export const ratesStatus: RatesStatus = { table: null };

export function startPriceRows(store: Store): void {
  let table: RatesTable | null = null;
  let loading = false;

  const refreshRates = async () => {
    const loc = parseTradeUrl(location.href);
    if (!loc || loc.game !== 'poe2' || loading) return;
    if (table && table.league === loc.league && isFresh(table)) return;
    loading = true;
    try {
      const got = (await api.runtime.sendMessage({ type: 'divine-forge:rates', league: loc.league })) as RatesTable | null;
      if (got) { table = got; ratesStatus.table = got; }
    } catch {
      /* background not ready; the next mutation retries */
    } finally {
      loading = false;
    }
    schedule();
  };

  const apply = () => {
    document.querySelectorAll<HTMLElement>(`[${MARK}]`).forEach((n) => n.remove());
    if (!store.state.settings.showPriceHints) return;
    if (!table) { void refreshRates(); return; }
    document.querySelectorAll(ROW_SELECTORS).forEach((row) => {
      const priceEl = PRICE_SELECTORS.map((q) => row.querySelector<HTMLElement>(q)).find(Boolean);
      if (!priceEl) return;
      const price = parsePrice(priceEl.textContent ?? '');
      const text = price && describeEquivalent(price, table!);
      if (!text) return;
      const hint = document.createElement('div');
      hint.setAttribute(MARK, '');
      hint.textContent = text;
      hint.style.cssText = 'font:12px system-ui,sans-serif;color:#d9a441;margin-top:2px';
      priceEl.after(hint);
    });
  };

  let timer: number | undefined;
  function schedule() { window.clearTimeout(timer); timer = window.setTimeout(apply, 150); }
  // Ignore our own hint nodes, otherwise inserting them would retrigger the observer forever.
  new MutationObserver((muts) => {
    if (muts.every((m) => [...m.addedNodes, ...m.removedNodes].every((n) => n instanceof HTMLElement && n.hasAttribute(MARK)))) return;
    void refreshRates();
    schedule();
  }).observe(document.body, { childList: true, subtree: true });
  store.subscribe(schedule);
  void refreshRates();
  schedule();
}
