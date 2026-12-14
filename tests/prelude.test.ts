import { describe, expect, it } from 'vitest';
import { preludeFilms, preludeVolume, wantsPrelude } from '../src/prelude';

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
