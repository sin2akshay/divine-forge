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
        <div class="item-mod item-mod--explicit" id="a"><span class="lc s" data-field="stat.explicit.stat_1"><span>Adds 12 to 30 Physical Damage to Attacks</span></span><span class="lc l pr">P2 [8—12 to 24—30]</span><span class="lc r pr">Flaring</span></div>
        <div class="item-mod item-mod--explicit" id="b"><span class="lc s" data-field="stat.explicit.stat_2"><span>+30% to Fire Resistance</span></span></div>
        <div class="item-mod item-mod--explicit" id="c"><span class="lc s" data-field="stat.explicit.stat_3"><span>+5 to Strength</span></span></div></div></div>`;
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
    expect(items).not.toContain('No folder');
    expect(items).not.toContain('Remove from folder'); // not in a folder yet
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

    // inside a folder the menu offers Remove from folder, which moves it to the top level
    q<HTMLButtonElement>('.srow .kebab').click();
    [...panel.el.querySelectorAll<HTMLButtonElement>('.menu .mitem')].find((n) => n.textContent === 'Remove from folder')!.click();
    await new Promise((r) => setTimeout(r, 20));
    expect(store.state.bookmarks.filter((b) => b.folderId === 'default')).toHaveLength(1);
    expect(panel.el.querySelector('.count')!.textContent).toBe('1');

    // delete from the menu
    q<HTMLButtonElement>('.srow .kebab').click();
    [...panel.el.querySelectorAll<HTMLButtonElement>('.menu .mitem')].find((n) => n.textContent === 'Delete')!.click();
    await new Promise((r) => setTimeout(r, 20));
    expect(store.state.bookmarks).toHaveLength(1);
  });

  it('archives and restores searches and folders, and only lists running live searches', async () => {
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
    const click = async (el: Element | undefined) => { (el as HTMLButtonElement).click(); await new Promise((r) => setTimeout(r, 20)); };
    const tab = (name: string) => [...panel.el.querySelectorAll<HTMLButtonElement>('nav button')].find((b) => b.textContent === name)!;
    const menuItem = (name: string) => [...panel.el.querySelectorAll<HTMLButtonElement>('.menu .mitem')].find((n) => n.textContent?.startsWith(name));

    // Live tab: nothing is listed until a live search is started
    await click(tab('Live'));
    expect(panel.el.textContent).toContain('No live searches running');
    expect(panel.el.querySelectorAll('.item')).toHaveLength(1); // only the "Add live search" box
    expect(panel.el.textContent).not.toContain('Stopped');
    expect(panel.el.querySelectorAll('select option')).toHaveLength(2); // both saved searches can be added
    await click(tab('Bookmarks'));

    // archive a search from its menu
    await click(panel.el.querySelector('.srow .kebab')!);
    await click(menuItem('Archive'));
    expect(panel.el.querySelectorAll('.srow')).toHaveLength(1);
    expect(store.state.bookmarks.filter((b) => b.archived)).toHaveLength(1);
    const head = panel.el.querySelector<HTMLButtonElement>('.ahead')!;
    expect(head.textContent).toContain('Archived');
    expect(panel.el.querySelector('.arow')).toBeNull(); // collapsed
    await click(head);
    expect(panel.el.querySelectorAll('.arow')).toHaveLength(1);

    // archived searches are not offered in Live
    await click(tab('Live'));
    expect(panel.el.querySelectorAll('select option')).toHaveLength(1);
    await click(tab('Bookmarks'));

    // restore
    await click([...panel.el.querySelectorAll<HTMLButtonElement>('.arow button')].find((b) => b.textContent === 'Restore'));
    expect(store.state.bookmarks.some((b) => b.archived)).toBe(false);
    expect(panel.el.querySelector('.ahead')).toBeNull();

    // archive a folder with its searches, then restore it
    store.update((s) => ({ ...s, bookmarks: s.bookmarks.map((b) => ({ ...b, folderId: s.folders[1]!.id })) }));
    await click(panel.el.querySelector('.fhead .kebab')!);
    await click(menuItem('Archive folder'));
    expect(panel.el.querySelector('.fhead')).toBeNull();
    expect(panel.el.querySelectorAll('.srow')).toHaveLength(0);
    if (!panel.el.querySelector('.arow')) await click(panel.el.querySelector('.ahead')!); // the section stays open once opened
    await click([...panel.el.querySelectorAll<HTMLButtonElement>('.arow button')].find((b) => b.textContent === 'Restore'));
    expect(panel.el.querySelector('.fhead')).not.toBeNull();
    expect(panel.el.querySelectorAll('.srow')).toHaveLength(2);

    // settings: one aligned option list
    await click(tab('Settings'));
    expect(panel.el.querySelectorAll('.opts label.opt input[type=checkbox]')).toHaveLength(5);
  });

  it('asks for a name instead of saving a generic one', async () => {
    const { Store } = await import('../src/content/app');
    const { Panel } = await import('../src/content/panel');
    const { LiveManager } = await import('../src/content/live');
    const store = new Store();
    await store.init();
    window.history.pushState({}, '', '/trade2/search/poe2/Standard');
    const panel = new Panel(store, new LiveManager({ WebSocketCtor: WebSocket, fetchJson: async () => ({}), onAlert: () => {}, onChange: () => {} }));
    document.body.append(panel.el);
    const input = () => panel.el.querySelector<HTMLInputElement>('header ~ main input[type=text]')!;
    const saveBtn = () => [...panel.el.querySelectorAll<HTMLButtonElement>('button.btn')].find((b) => b.textContent === 'Save')!;
    expect(input().placeholder).toBe('Name this search');
    saveBtn().click();
    await new Promise((r) => setTimeout(r, 30));
    expect(store.state.bookmarks).toHaveLength(0); // nothing saved
    expect(panel.el.querySelector('.need-msg')!.hasAttribute('hidden')).toBe(false);
    input().value = 'Cheap bows';
    saveBtn().click();
    await new Promise((r) => setTimeout(r, 30));
    expect(store.state.bookmarks.map((b) => b.title)).toEqual(['Cheap bows']);
  });
});
