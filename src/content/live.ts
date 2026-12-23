import { describeFetch, isLiveAuth, liveTarget, needsSearchId, parseLiveMessage, reconnectDelay, type LiveMessage } from '../lib/live';

/** 'stopped' means it gave up reconnecting. */
export type LiveStatus = 'connecting' | 'live' | 'error' | 'stopped';

export interface LiveEvent {
  bookmarkId: string;
  text: string;
  count: number;
}

export interface LiveDeps {
  WebSocketCtor: typeof WebSocket;
  fetchJson: (url: string) => Promise<unknown>;
  /** Turns an encoded search url into a stored search id the live feed accepts. */
  resolveSearchId?: (url: string) => Promise<string | null>;
  onAlert: (e: LiveEvent) => void;
  onChange: () => void;
  setTimer?: (fn: () => void, ms: number) => number;
  clearTimer?: (id: number) => void;
}

interface Session {
  id: string;
  url: string;
  searchId?: string;
  ws: WebSocket | null;
  status: LiveStatus;
  hits: number;
  attempts: number;
  retry?: number;
  stopped: boolean;
}

export const MAX_LIVE = 5; // GGG limits live searches per account; stay well under it
const FETCH_GAP_MS = 1100; // the fetch endpoint is rate limited, so listings are fetched one batch at a time

/** Runs several live searches at once from one tab. Each search is its own WebSocket. */
export class LiveManager {
  private sessions = new Map<string, Session>();
  private queue: Array<{ s: Session } & LiveMessage> = [];
  private draining = false;

  constructor(private deps: LiveDeps) {}

  list(): Array<{ id: string; status: LiveStatus; hits: number }> {
    return [...this.sessions.values()].map(({ id, status, hits }) => ({ id, status, hits }));
  }

  get(id: string) {
    const s = this.sessions.get(id);
    return s ? { status: s.status, hits: s.hits } : null;
  }

  async start(id: string, url: string): Promise<'started' | 'limit' | 'unsupported' | 'running' | 'failed'> {
    if (this.sessions.has(id)) return 'running';
    const encoded = needsSearchId(url);
    if (!encoded && !liveTarget(url)) return 'unsupported';
    if (encoded && !this.deps.resolveSearchId) return 'unsupported';
    if (this.sessions.size >= MAX_LIVE) return 'limit';
    const s: Session = { id, url, ws: null, status: 'connecting', hits: 0, attempts: 0, stopped: false };
    this.sessions.set(id, s); // reserve the slot while the search id is being created
    this.deps.onChange();
    if (encoded) {
      let sid: string | null = null;
      try { sid = (await this.deps.resolveSearchId!(url)) ?? null; } catch { sid = null; }
      if (s.stopped) return 'running';
      if (!sid) { this.sessions.delete(id); this.deps.onChange(); return 'failed'; }
      s.searchId = sid;
    }
    this.connect(s);
    return 'started';
  }

  stop(id: string): void {
    const s = this.sessions.get(id);
    if (!s) return;
    s.stopped = true;
    this.clear(s.retry);
    s.ws?.close();
    this.sessions.delete(id);
    this.queue = this.queue.filter((q) => q.s !== s);
    this.deps.onChange();
  }

  stopAll(): void {
    [...this.sessions.keys()].forEach((id) => this.stop(id));
  }

  private timer(fn: () => void, ms: number): number {
    return (this.deps.setTimer ?? ((f, m) => window.setTimeout(f, m)))(fn, ms);
  }
  private clear(id?: number) {
    if (id !== undefined) (this.deps.clearTimer ?? ((i) => window.clearTimeout(i)))(id);
  }

  private connect(s: Session): void {
    const target = liveTarget(s.url, s.searchId)!;
    const ws = new this.deps.WebSocketCtor(target.socketUrl);
    s.ws = ws;
    s.status = 'connecting';
    this.deps.onChange();
    ws.onopen = () => { s.status = 'live'; this.deps.onChange(); };
    ws.onmessage = (ev) => {
      if (isLiveAuth(ev.data)) { s.attempts = 0; return; }
      const msg = parseLiveMessage(ev.data);
      if (msg) { this.queue.push({ s, ...msg }); void this.drain(); }
    };
    ws.onerror = () => { s.status = 'error'; this.deps.onChange(); };
    ws.onclose = (ev) => {
      if (s.stopped) return;
      const wait = reconnectDelay(ev?.code, s.attempts);
      s.status = wait === null ? 'stopped' : 'error';
      this.deps.onChange();
      if (wait === null) return;
      s.attempts += 1;
      s.retry = this.timer(() => this.connect(s), wait * 1000);
    };
  }

  private async drain(): Promise<void> {
    if (this.draining) return;
    this.draining = true;
    try {
      for (let job = this.queue.shift(); job; job = this.queue.shift()) {
        const { s, ids, count } = job;
        if (s.stopped) continue;
        s.hits += count;
        let text = `${count} new item${count > 1 ? 's' : ''}`;
        try {
          const target = liveTarget(s.url, s.searchId)!;
          const payload = await this.deps.fetchJson(`${target.fetchBase}${ids.slice(0, 10).join(',')}?query=${target.searchId}${target.realmQuery}`);
          text = describeFetch(payload) ?? text;
        } catch {
          /* still alert: knowing something listed matters more than its details */
        }
        this.deps.onAlert({ bookmarkId: s.id, text, count });
        this.deps.onChange();
        await new Promise((r) => this.timer(() => r(null), FETCH_GAP_MS));
      }
    } finally {
      this.draining = false;
    }
  }
}
