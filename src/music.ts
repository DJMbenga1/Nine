import type { InstrumentId } from './game/types';

/**
 * Each instrument has a slot for a supplied track at music/<id>.mp3, beside the page.
 * Nothing is generated. A missing file leaves the run silent.
 */
export function createMusic(muted: () => boolean) {
  let playing: HTMLAudioElement | null = null;
  let current = '';
  /** The music volume chosen in Settings, 0 to 1. */
  let level = 1;
  const BASE = 0.18;

  return {
    start(id: InstrumentId) {
      const src = `music/${id}.mp3`;
      if (current === src) {
        if (playing && !muted() && playing.paused) void playing.play().catch(() => undefined);
        return;
      }
      playing?.pause();
      current = src;
      const next = new Audio(src);
      next.loop = true;
      next.volume = BASE * level;
      next.addEventListener('error', () => {
        if (playing === next) playing = null;
      });
      playing = next;
      if (!muted()) void next.play().catch(() => undefined);
    },
    stop() {
      playing?.pause();
      current = '';
      playing = null;
    },
    volume(value: number) {
      level = Math.min(1, Math.max(0, value));
      if (playing) playing.volume = BASE * level;
    },
    /**
     * Whether any instrument has a track supplied. Settings offers a music volume only when one does:
     * a slider for music that does not exist would be an option that does nothing.
     */
    probe(ids: readonly InstrumentId[]): Promise<boolean> {
      const one = (id: InstrumentId) => new Promise<boolean>((done) => {
        const probe = new Audio();
        const timer = window.setTimeout(() => done(false), 6000);
        const finish = (found: boolean) => { window.clearTimeout(timer); probe.removeAttribute('src'); done(found); };
        probe.preload = 'metadata';
        probe.addEventListener('loadedmetadata', () => finish(true), { once: true });
        probe.addEventListener('error', () => finish(false), { once: true });
        probe.src = `music/${id}.mp3`;
      });
      return Promise.all(ids.map(one)).then((found) => found.some(Boolean));
    },
    sync() {
      if (!playing) return;
      if (muted()) playing.pause();
      else if (playing.paused) void playing.play().catch(() => undefined);
    },
  };
}
