// @vitest-environment jsdom
// @vitest-environment-options {"url": "https://www.pathofexile.com/trade2/search/poe2/Standard/abc"}
import { describe, expect, it, vi } from 'vitest';

const table = { league: 'Standard', fetchedAt: Date.now(), divine: { divineorb: 1, exaltedorb: 0.0034 } };
vi.stubGlobal('chrome', { storage: { local: { get: async () => ({}), set: async () => {} }, onChanged: { addListener: () => {} } }, runtime: { onMessage: { addListener: () => {} }, sendMessage: async () => table } });
vi.stubGlobal('__VERSION__', 'test');

describe('content script pieces', () => {
  it('adds price hints to result rows', async () => {
    const { Store } = await import('../src/content/app');
    const { startPriceRows } = await import('../src/content/price-rows');
    document.body.innerHTML = '<div class="resultset"><div class="row"><div data-field="price"><span>~price</span> <span>3</span> <span>Divine Orb</span></div></div></div>';
    const store = new Store();
    await store.init();
    startPriceRows(store);
    await new Promise((r) => setTimeout(r, 400));
    expect(document.body.textContent).toContain('about 882 ex');
    expect(document.querySelectorAll('[data-divine-forge-hint]')).toHaveLength(1);
  });

  it('renders the panel and saves a bookmark', async () => {
    const { Store } = await import('../src/content/app');
    const { Panel } = await import('../src/content/panel');
    const { LiveManager } = await import('../src/content/live');
    const store = new Store();
    await store.init();
    const panel = new Panel(store, new LiveManager({ WebSocketCtor: WebSocket, fetchJson: async () => ({}), onAlert: () => {}, onChange: () => {} }));
    expect(panel.el.textContent).toContain('Divine Forge');
    expect(panel.el.textContent).toContain('Saved searches');
  });

  it('highlights the mods you searched for', async () => {
    const { Store } = await import('../src/content/app');
    const { startHighlight } = await import('../src/content/highlight');
    document.body.innerHTML = `
      <div class="filter-group"><input class="multiselect__input" placeholder="+ Add Stat Filter">
        <div class="filter full-span"><div class="filter-title">explicit Adds # to # Physical Damage to Attacks</div></div>
        <div class="filter full-span disabled"><div class="filter-title">explicit +#% to Fire Resistance</div></div></div>
      <div class="results"><div class="row">
        <div class="item-mod--explicit" id="a">Adds 12 to 30 Physical Damage to Attacks</div>
        <div class="item-mod--explicit" id="b">+30% to Fire Resistance</div>
        <div class="item-mod--explicit" id="c">+5 to Strength</div></div></div>`;
    const store = new Store();
    await store.init();
    startHighlight(store);
    await new Promise((r) => setTimeout(r, 400));
    expect(document.getElementById('a')!.classList.contains('df-hit')).toBe(true);
    expect(document.getElementById('b')!.classList.contains('df-hit')).toBe(false); // filter is disabled
    expect(document.getElementById('c')!.classList.contains('df-hit')).toBe(false);
  });

  it('adds ~ to stat filter searches', async () => {
    const { Store } = await import('../src/content/app');
    const { startFuzzyStats } = await import('../src/content/fuzzy');
    document.body.innerHTML = '<div class="filter-select-mutate"><input class="multiselect__input" placeholder="+ Add Stat Filter"></div><input class="multiselect__input" id="other" placeholder="Search Items...">';
    const store = new Store();
    await store.init();
    startFuzzyStats(store);
    const box = document.querySelector<HTMLInputElement>('.filter-select-mutate input')!;
    const type = (el: HTMLInputElement, value: string, inputType = 'insertText') => {
      el.value = value;
      el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType }));
    };
    type(box, 'c');
    expect(box.value).toBe('~c');
    type(box, '~cold');
    expect(box.value).toBe('~cold'); // no double tilde
    type(box, 'cold', 'deleteContentBackward');
    expect(box.value).toBe('cold'); // deleting the tilde is respected
    const other = document.getElementById('other') as HTMLInputElement;
    type(other, 'bow');
    expect(other.value).toBe('bow'); // only stat boxes
    store.update((s) => ({ ...s, settings: { ...s.settings, fuzzyStats: false } }));
    type(box, 'fire');
    expect(box.value).toBe('fire');
  });
});
