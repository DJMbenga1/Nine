import { describe, expect, it } from 'vitest';
import { readingSketch } from '../src/art/reading';
import { INK } from '../src/art/palette';

const allowed = new Set(Object.entries(INK).filter(([name]) => name !== 'ash').map(([, hex]) => hex.toLowerCase()));

describe('the reading sketched in the margin of a Measure record', () => {
  const sketches = {
    exact: readingSketch('narrow', true, 3),
    narrow: readingSketch('narrow', false, 3),
    clear: readingSketch('clear', false, 3),
    overwhelming: readingSketch('overwhelming', false, 3),
  };

  it('draws a different reading for each way of making the Measure', () => {
    const marks = Object.values(sketches).map((svg) => svg.replace(/rdg[0-9a-z]+/g, 'rdg'));
    expect(new Set(marks).size).toBe(4);
  });

  it('lays the glass over the flag only when the needle is on it or just past it', () => {
    expect(sketches.exact).toContain('clip-path=');
    expect(sketches.narrow).toContain('clip-path=');
    expect(sketches.clear).not.toContain('clip-path=');
    expect(sketches.overwhelming).not.toContain('clip-path=');
    // The tick is green pencil, and only for a Measure cleared well.
    expect(sketches.clear).toContain(INK.verdigris);
    expect(sketches.narrow).not.toContain(INK.verdigris);
  });

  it('draws the same Measure the same way every time', () => {
    const strip = (svg: string) => svg.replace(/rdg[0-9a-z]+/g, 'rdg');
    expect(strip(readingSketch('clear', false, 5))).toBe(strip(readingSketch('clear', false, 5)));
    expect(strip(readingSketch('clear', false, 5))).not.toBe(strip(readingSketch('clear', false, 6)));
  });

  it('is decoration only, in the nine inks, with sound numbers and a small size', () => {
    for (const svg of Object.values(sketches)) {
      expect(svg).toContain('aria-hidden="true"');
      expect(svg).not.toMatch(/NaN|undefined|Infinity/);
      for (const hex of svg.match(/#[0-9a-fA-F]{6}/g) ?? []) expect(allowed.has(hex.toLowerCase())).toBe(true);
      expect(svg.length).toBeLessThan(14000);
    }
  });
});
