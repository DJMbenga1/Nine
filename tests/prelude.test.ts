import { describe, expect, it } from 'vitest';
import { preludeFilms, preludeVolume, wantsPrelude } from '../src/prelude';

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
});
