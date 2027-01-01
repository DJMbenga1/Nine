import { describe, expect, it, vi } from 'vitest';
import { playPrelude, preludeFilms, preludeVolume, wantsPrelude } from '../src/prelude';

// The films are served from public/; node's own file reading is reached without its types.
const { existsSync, statSync } = await import('node:fs' as string);
const served = (name: string): URL => new URL(`../public/${name}`, import.meta.url);

describe('the prelude', () => {
  it('plays when the game is opened', () => {
    expect(wantsPrelude(false, '')).toBe(true);
    expect(wantsPrelude(false, '?look=old')).toBe(true);
  });

  it('gives way to reduced motion and to a page opened for checks', () => {
    expect(wantsPrelude(true, '')).toBe(false);
    expect(wantsPrelude(false, '?debug')).toBe(false);
    expect(wantsPrelude(false, '?debug=1&strain=3')).toBe(false);
  });

  it('plays its sound at the effects volume, and none when muted', () => {
    expect(preludeVolume(0.8, false)).toBe(0.8);
    expect(preludeVolume(0, false)).toBe(0);
    expect(preludeVolume(0.8, true)).toBe(0);
    expect(preludeVolume(1.7, false)).toBe(1);
    expect(preludeVolume(-1, false)).toBe(0);
    expect(preludeVolume(Number.NaN, false)).toBe(0);
  });

  it('plays each edition its own film, and the painted edition only the painted one', () => {
    expect(preludeFilms('painted')).toEqual({ webm: 'prelude.webm', mp4: 'prelude.mp4' });
    expect(preludeFilms('engraved')).toEqual({ webm: 'prelude-engraved.webm', mp4: 'prelude-engraved.mp4' });
  });

  it('is put away however early the first frame after a skip is stamped', async () => {
    const part = () => Object.assign(new EventTarget(), { hidden: false, focus() {} });
    let volume = 1;
    const film = Object.assign(part(), { muted: false, play: () => Promise.resolve(), pause: vi.fn() });
    Object.defineProperty(film, 'volume', {
      get: () => volume,
      set(value: number) {
        // As a browser does.
        if (!(value >= 0 && value <= 1)) throw new Error(`The volume provided (${value}) is outside the range [0, 1].`);
        volume = value;
      },
    });
    const layer = Object.assign(part(), {
      setAttribute() {}, classList: { add() {} }, remove: vi.fn(), querySelector: (name: string) => (name === 'video' ? film : part()),
    });
    const frames: ((now: number) => void)[] = [];
    vi.stubGlobal('window', Object.assign(new EventTarget(), { setTimeout, clearTimeout }));
    vi.stubGlobal('document', { createElement: () => layer, body: { appendChild() {} } });
    vi.stubGlobal('requestAnimationFrame', (frame: (now: number) => void) => frames.push(frame));
    vi.stubGlobal('performance', { now: () => 1000 });
    try {
      playPrelude({ app: {} as HTMLElement, muted: false, effects: 1 });
      await Promise.resolve();
      film.dispatchEvent(new Event('ended'));
      // The frame had begun before the press.
      frames.shift()!(988);
      expect(volume).toBe(1);
      frames.shift()!(1225);
      expect(volume).toBeCloseTo(0.5);
      frames.shift()!(1460);
      expect(volume).toBe(0);
      expect(film.pause).toHaveBeenCalled();
      expect(layer.remove).toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("finds both recordings of each edition's film in public/, and neither is empty", () => {
    // A missing file would not fail loudly: the page would go straight to the study without its film.
    for (const edition of ['painted', 'engraved'] as const) {
      for (const name of Object.values(preludeFilms(edition))) {
        expect(existsSync(served(name)), name).toBe(true);
        expect(statSync(served(name)).size, name).toBeGreaterThan(100_000);
      }
    }
  });
});
