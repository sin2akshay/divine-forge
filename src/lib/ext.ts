import { normalize, type State } from './model';

// Firefox exposes `browser`, Chrome exposes `chrome`. Both support promises in MV3.
const api: typeof chrome = (globalThis as unknown as { browser?: typeof chrome }).browser ?? chrome;
export default api;

const KEY = 'divine-forge-state-v1';

export async function loadState(): Promise<State> {
  const got = (await api.storage.local.get(KEY)) as Record<string, Partial<State> | undefined>;
  return normalize(got[KEY]);
}

export async function saveState(s: State): Promise<void> {
  await api.storage.local.set({ [KEY]: s });
}

export function onStateChanged(cb: (s: State) => void): void {
  api.storage.onChanged.addListener((changes, area) => {
    const c = changes[KEY];
    if (area === 'local' && c) cb(normalize(c.newValue as Partial<State>));
  });
}
