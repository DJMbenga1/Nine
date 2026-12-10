import type { InstrumentId } from './game/types';

/**
 * Each instrument has a slot for a supplied track at /music/<id>.mp3.
 * Nothing is generated. A missing file leaves the run silent.
 */
export function createMusic(muted: () => boolean) {
  let playing: HTMLAudioElement | null = null;
  let current = '';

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
      next.volume = 0.18;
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
    sync() {
      if (!playing) return;
      if (muted()) playing.pause();
      else if (playing.paused) void playing.play().catch(() => undefined);
    },
  };
}
