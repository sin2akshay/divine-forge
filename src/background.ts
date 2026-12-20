import api from './lib/ext';
import { isFresh, overviewUrl, parseOverview, type RatesTable } from './lib/rates';

api.action.onClicked.addListener((tab) => {
  if (tab.id !== undefined) void api.tabs.sendMessage(tab.id, { type: 'divine-forge:toggle' }).catch(() => {});
});

const CACHE_KEY = 'divine-forge-rates-v1';
const FALLBACK_LEAGUE = 'Standard';
const inflight = new Map<string, Promise<RatesTable | null>>();

async function fetchLeague(league: string): Promise<RatesTable | null> {
  const res = await fetch(overviewUrl(league));
  if (!res.ok) return null; // poe.ninja answers 404 for leagues it does not know
  return parseOverview(await res.json(), league);
}

/** One request per league per hour, shared by every open trade tab. */
async function getRates(league: string): Promise<RatesTable | null> {
  const store = ((await api.storage.local.get(CACHE_KEY)) as Record<string, Record<string, RatesTable> | undefined>)[CACHE_KEY] ?? {};
  const cached = store[league];
  if (isFresh(cached)) return cached!;
  let table: RatesTable | null = null;
  try {
    table = (await fetchLeague(league)) ?? (league === FALLBACK_LEAGUE ? null : await fetchLeague(FALLBACK_LEAGUE));
  } catch {
    table = null;
  }
  if (!table) return cached ?? null; // network failure: keep showing the stale rates
  await api.storage.local.set({ [CACHE_KEY]: { ...store, [league]: table } });
  return table;
}

api.runtime.onMessage.addListener((msg: { type?: string; league?: string }, _sender, sendResponse) => {
  if (msg?.type !== 'divine-forge:rates' || !msg.league) return undefined;
  let p = inflight.get(msg.league);
  if (!p) {
    p = getRates(msg.league).finally(() => inflight.delete(msg.league!));
    inflight.set(msg.league, p);
  }
  void p.then(sendResponse);
  return true; // keep the channel open for the async response
});

// Desktop notifications from live searches. The notification id carries the tab, so a click can bring that tab forward.
api.runtime.onMessage.addListener((msg: { type?: string; title?: string; message?: string }, sender) => {
  if (msg?.type !== 'divine-forge:notify' || sender.tab?.id === undefined) return undefined;
  void api.notifications.create(`df-${sender.tab.id}-${sender.tab.windowId}-${Date.now()}`, {
    type: 'basic',
    iconUrl: api.runtime.getURL('icon-128.png'),
    title: msg.title ?? 'Divine Forge',
    message: msg.message ?? '',
    priority: 2,
  });
  return undefined;
});

api.notifications.onClicked.addListener((id) => {
  const m = /^df-(\d+)-(\d+)-/.exec(id);
  if (!m) return;
  void api.tabs.update(Number(m[1]), { active: true }).then(() => api.windows.update(Number(m[2]), { focused: true })).catch(() => {});
  void api.notifications.clear(id);
});
