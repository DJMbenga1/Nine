import type { InstrumentId } from './game/types';

/**
 * Each instrument has a slot for a supplied track at /music/<id>.mp3.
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
      const src = `/music/${id}.mp3`;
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
    sync() {
      if (!playing) return;
      if (muted()) playing.pause();
      else if (playing.paused) void playing.play().catch(() => undefined);
    },
  };
}
