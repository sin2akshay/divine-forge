import { describe, expect, it, vi } from 'vitest';
import { describeFetch, liveTarget, parseLiveMessage, reconnectDelay } from '../src/lib/live';
import { statNeedle, matchesAny } from '../src/lib/highlight';
import { LiveManager } from '../src/content/live';

const POE2 = 'https://www.pathofexile.com/trade2/search/poe2/Standard/abc123';

describe('live urls and messages', () => {
  it('builds addresses for both PoE 2 sites', () => {
    expect(liveTarget(POE2)).toEqual({
      socketUrl: 'wss://www.pathofexile.com/api/trade2/live/poe2/Standard/abc123',
      fetchBase: 'https://www.pathofexile.com/api/trade2/fetch/',
      searchId: 'abc123',
      realmQuery: '&realm=poe2',
    });
    expect(liveTarget('https://pathofexile2.com/trade/search/poe2/Standard/zzz')?.socketUrl).toBe('wss://pathofexile2.com/api/trade/live/poe2/Standard/zzz');
    expect(liveTarget('https://www.pathofexile.com/trade/search/Standard/p1')?.socketUrl).toBe('wss://www.pathofexile.com/api/trade/live/Standard/p1');
  });
  it('rejects searches without an id and exchanges', () => {
    expect(liveTarget('https://www.pathofexile.com/trade2/search/poe2/Standard')).toBeNull();
    expect(liveTarget('https://www.pathofexile.com/trade2/exchange/poe2/Standard/x')).toBeNull();
  });
  it('parses live messages', () => {
    expect(parseLiveMessage('{"count":3,"result":"tok"}')).toEqual({ ids: ['tok'], count: 3 });
    expect(parseLiveMessage('{"new":["a","b"]}')).toEqual({ ids: ['a', 'b'], count: 2 });
    expect(parseLiveMessage('{"auth":true}')).toBeNull();
    expect(parseLiveMessage('nope')).toBeNull();
    expect(parseLiveMessage(5)).toBeNull();
  });
  it('describes a fetched listing', () => {
    expect(describeFetch({ result: [{ item: { name: 'Gale Strike', typeLine: 'Longbow' }, listing: { price: { amount: 3, currency: 'divine' } } }] })).toBe('Gale Strike Longbow, 3 divine');
    expect(describeFetch({ result: [] })).toBeNull();
    expect(describeFetch(null)).toBeNull();
  });
});

describe('stat needles', () => {
  it('matches result mod lines', () => {
    const n = statNeedle('explicit Adds # to # Physical Damage to Attacks')!;
    expect(matchesAny([n], 'Adds 12 to 30 Physical Damage to Attacks')).toBe(true);
    expect(matchesAny([n], 'Adds 12 to 30 Physical Damage')).toBe(false);
    const p = statNeedle('explicit +#% to Fire Resistance')!;
    expect(matchesAny([p], '+30% to Fire Resistance')).toBe(true);
    expect(matchesAny([p], '+30% to Fire Resistance and more')).toBe(false);
  });
  it('skips pseudo stats and empty titles', () => {
    expect(statNeedle('pseudo +#% total Elemental Resistance')).toBeNull();
    expect(statNeedle('explicit')).toBeNull();
  });
});

class FakeSocket {
  static all: FakeSocket[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  onclose: ((e?: { code: number }) => void) | null = null;
  closed = false;
  constructor(public url: string) { FakeSocket.all.push(this); }
  close() { this.closed = true; }
}

describe('LiveManager', () => {
  const setup = () => {
    FakeSocket.all = [];
    const alerts: Array<{ bookmarkId: string; text: string }> = [];
    const timers: Array<() => void> = [];
    const m = new LiveManager({
      WebSocketCtor: FakeSocket as unknown as typeof WebSocket,
      fetchJson: async () => ({ result: [{ item: { name: 'Bow' }, listing: { price: { amount: 1, currency: 'divine' } } }] }),
      onAlert: (e) => alerts.push(e),
      onChange: () => {},
      setTimer: (fn) => { timers.push(fn); return timers.length; },
      clearTimer: () => {},
    });
    return { m, alerts, timers };
  };

  it('runs several searches and alerts with item details', async () => {
    const { m, alerts } = setup();
    expect(await m.start('a', POE2)).toBe('started');
    expect(await m.start('b', POE2.replace('abc123', 'def456'))).toBe('started');
    expect(await m.start('a', POE2)).toBe('running');
    expect(FakeSocket.all).toHaveLength(2);
    FakeSocket.all[0]!.onopen!();
    expect(m.get('a')!.status).toBe('live');
    FakeSocket.all[0]!.onmessage!({ data: '{"new":["x"]}' });
    await vi.waitFor(() => expect(alerts).toHaveLength(1));
    expect(alerts[0]).toMatchObject({ bookmarkId: 'a', text: 'Bow, 1 divine' });
    expect(m.get('a')!.hits).toBe(1);
  });
  it('limits concurrent searches and rejects unsupported urls', async () => {
    const { m } = setup();
    for (let i = 0; i < 5; i++) await m.start(`s${i}`, POE2.replace('abc123', `id${i}`));
    expect(await m.start('extra', POE2.replace('abc123', 'idx'))).toBe('limit');
    expect(await m.start('ex', 'https://www.pathofexile.com/trade2/exchange/poe2/Standard/x')).toBe('unsupported');
  });
  it('creates a stored search for encoded urls before going live', async () => {
    const { m } = setup();
    const encoded = 'https://pathofexile2.com/trade/search/Standard/H4sIAAAAAAAAA6tWSs1NzMwBAAAA';
    const m2 = new LiveManager({
      WebSocketCtor: FakeSocket as unknown as typeof WebSocket, fetchJson: async () => ({}), onAlert: () => {}, onChange: () => {},
      resolveSearchId: async () => 'short99',
    });
    expect(await m2.start('e', encoded)).toBe('started');
    expect(FakeSocket.all.at(-1)!.url).toBe('wss://pathofexile2.com/api/trade/live/poe2/Standard/short99');
    const m3 = new LiveManager({ WebSocketCtor: FakeSocket as unknown as typeof WebSocket, fetchJson: async () => ({}), onAlert: () => {}, onChange: () => {}, resolveSearchId: async () => null });
    expect(await m3.start('f', encoded)).toBe('failed');
    expect(m3.get('f')).toBeNull();
    expect(await m.start('g', encoded)).toBe('unsupported');
  });
  it('reconnects after a drop and stops cleanly', async () => {
    const { m, timers } = setup();
    await m.start('a', POE2);
    FakeSocket.all[0]!.onclose!();
    expect(m.get('a')!.status).toBe('error');
    timers.shift()!();
    expect(FakeSocket.all).toHaveLength(2);
    m.stop('a');
    expect(FakeSocket.all[1]!.closed).toBe(true);
    expect(m.get('a')).toBeNull();
    FakeSocket.all[1]!.onclose?.();
    expect(timers).toHaveLength(0);
  });
  it('fetches the result token the new site sends, and counts its listings', async () => {
    FakeSocket.all = [];
    const asked: string[] = [];
    const m = new LiveManager({
      WebSocketCtor: FakeSocket as unknown as typeof WebSocket,
      fetchJson: async (u) => { asked.push(u); return {}; },
      onAlert: () => {}, onChange: () => {}, setTimer: () => 1, clearTimer: () => {},
    });
    await m.start('a', 'https://pathofexile2.com/trade/search/poe2/Standard/abc');
    FakeSocket.all[0]!.onmessage!({ data: '{"auth":true}' });
    FakeSocket.all[0]!.onmessage!({ data: '{"count":2,"result":"tok"}' });
    await vi.waitFor(() => expect(asked).toEqual(['https://pathofexile2.com/api/trade/fetch/tok?query=abc&realm=poe2']));
    expect(m.get('a')!.hits).toBe(2);
  });
  it('stops reconnecting when rate limited or after five tries', () => {
    expect(reconnectDelay(1013, 0)).toBeNull();
    expect(reconnectDelay(1012, 0)).toBe(30);
    expect([0, 1, 2, 3, 4, 5].map((n) => reconnectDelay(1006, n))).toEqual([10, 15, 20, 25, 30, null]);
  });
});
