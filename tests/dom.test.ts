// @vitest-environment jsdom
// @vitest-environment-options {"url": "https://www.pathofexile.com/trade2/search/poe2/Standard/abc"}
import { describe, expect, it, vi } from 'vitest';

const table = { league: 'Standard', fetchedAt: Date.now(), divine: { divineorb: 1, exaltedorb: 0.0034 } };
vi.stubGlobal('chrome', { storage: { local: { get: async () => ({}), set: async () => {} }, onChanged: { addListener: () => {} } }, runtime: { onMessage: { addListener: () => {} }, sendMessage: async () => table, getURL: (p: string) => `ext://${p}` } });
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

  it('shows folders and searches differently, and supports menus and drag and drop', async () => {
    const { Store } = await import('../src/content/app');
    const { Panel } = await import('../src/content/panel');
    const { LiveManager } = await import('../src/content/live');
    const { addBookmark, addFolder } = await import('../src/lib/model');
    const store = new Store();
    await store.init();
    const u = (n: number) => `https://www.pathofexile.com/trade2/search/poe2/Standard/id${n}`;
    store.update((s) => addBookmark(addBookmark(addFolder(s, 'Flips'), u(1), 'first'), u(2), 'second'));
    const panel = new Panel(store, new LiveManager({ WebSocketCtor: WebSocket, fetchJson: async () => ({}), onAlert: () => {}, onChange: () => {} }));
    document.body.append(panel.el);
    const q = <T extends Element>(sel: string) => panel.el.querySelector<T>(sel)!;

    expect(panel.el.querySelector('img.logo')).not.toBeNull();
    expect(panel.el.querySelectorAll('.srow')).toHaveLength(2);
    expect(panel.el.querySelectorAll('.fhead')).toHaveLength(1);
    expect(panel.el.querySelector('select')).toBeNull(); // no folder dropdown any more

    // three-dot menu opens and offers the folder as a destination
    q<HTMLButtonElement>('.srow .kebab').click();
    const items = [...panel.el.querySelectorAll('.menu .mitem')].map((n) => n.textContent);
    expect(items).toContain('Rename');
    expect(items).toContain('Flips');
    expect(items.some((t) => t?.startsWith('Delete'))).toBe(true);
    [...panel.el.querySelectorAll<HTMLButtonElement>('.menu .mitem')].find((n) => n.textContent === 'Flips')!.click();
    await new Promise((r) => setTimeout(r, 20));
    expect(store.state.bookmarks.find((b) => b.title === 'first')!.folderId).toBe(store.state.folders[1]!.id);

    // drag the remaining top-level search onto the folder header
    const row = q<HTMLElement>('.list > .srow');
    const head = q<HTMLElement>('.fhead');
    const fire = (el: Element, type: string) => el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientY: 0 }));
    fire(row, 'dragstart'); fire(head, 'dragover'); fire(head, 'drop');
    expect(store.state.bookmarks.every((b) => b.folderId === store.state.folders[1]!.id)).toBe(true);
    expect(panel.el.querySelector('.count')!.textContent).toBe('2');

    // delete from the menu
    q<HTMLButtonElement>('.srow .kebab').click();
    [...panel.el.querySelectorAll<HTMLButtonElement>('.menu .mitem')].find((n) => n.textContent === 'Delete')!.click();
    await new Promise((r) => setTimeout(r, 20));
    expect(store.state.bookmarks).toHaveLength(1);
  });
});
