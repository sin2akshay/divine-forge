import { loadState, onStateChanged, saveState } from '../lib/ext';
import { emptyState, type State } from '../lib/model';

/** In-memory copy of the stored state. Every change is written back; other tabs are synced through storage events. */
export class Store {
  state: State = emptyState();
  private listeners = new Set<() => void>();

  async init(): Promise<void> {
    this.state = await loadState();
    onStateChanged((s) => {
      this.state = s;
      this.emit();
    });
  }

  update(fn: (s: State) => State): void {
    this.state = fn(this.state);
    void saveState(this.state);
    this.emit();
  }

  subscribe(cb: () => void): void {
    this.listeners.add(cb);
  }

  private emit(): void {
    this.listeners.forEach((cb) => cb());
  }
}
