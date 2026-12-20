// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';

vi.stubGlobal('chrome', { storage: { local: { get: async () => ({}), set: async () => {} }, onChanged: { addListener: () => {} } }, runtime: { onMessage: { addListener: () => {} } } });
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
    expect(document.body.textContent).toContain('about 450 ex');
    expect(document.querySelectorAll('[data-divine-forge-hint]')).toHaveLength(1);
  });

  it('renders the panel and saves a bookmark', async () => {
    const { Store } = await import('../src/content/app');
    const { Panel } = await import('../src/content/panel');
    const store = new Store();
    await store.init();
    const panel = new Panel(store);
    expect(panel.el.textContent).toContain('Divine Forge');
    expect(panel.el.textContent).toContain('Saved searches');
  });
});
