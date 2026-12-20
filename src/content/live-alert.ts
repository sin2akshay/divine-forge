import api from '../lib/ext';

/** Alert tones: [frequency Hz, duration ms] steps. Distinct so you can tell searches apart by ear. */
export const SOUNDS: Record<string, Array<[number, number]>> = {
  bell: [[880, 140], [1320, 220]],
  chime: [[660, 120], [880, 120], [1100, 200]],
  ping: [[1500, 120]],
  low: [[330, 200], [260, 260]],
  none: [],
};

let ctx: AudioContext | null = null;

/** Call from a click so the browser allows sound later. */
export function unlockAudio(): void {
  ctx ??= new AudioContext();
  void ctx.resume();
}

export function playSound(name: string): void {
  const steps = SOUNDS[name] ?? SOUNDS.bell!;
  if (!ctx || !steps.length) return;
  let t = ctx.currentTime;
  for (const [freq, ms] of steps) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + ms / 1000 + 0.02);
    t += ms / 1000;
  }
}

/** Desktop notification. Clicking it brings this tab and its window to the front (handled in the background script). */
export function notifyDesktop(title: string, message: string): void {
  void api.runtime.sendMessage({ type: 'divine-forge:notify', title, message }).catch(() => {});
}

const baseTitle = document.title;
let flashTimer: number | undefined;
/** Flashes the tab title while the tab is in the background. */
export function flashTitle(text: string): void {
  if (!document.hidden) return;
  window.clearInterval(flashTimer);
  let on = false;
  flashTimer = window.setInterval(() => {
    document.title = (on = !on) ? `\u25cf ${text}` : baseTitle;
  }, 900);
  const stop = () => {
    window.clearInterval(flashTimer);
    document.title = baseTitle;
    document.removeEventListener('visibilitychange', stop);
  };
  document.addEventListener('visibilitychange', stop);
}
