import { describe, expect, it } from 'vitest';
import { HIDDEN_INSTRUMENT_IDS, INSTRUMENT_IDS } from '../src/game/instruments';
import { PRINT } from '../src/art/engraved/kit';
import { egDevice } from '../src/art/engraved/devices';
import { deviceArt, hasDevice } from '../src/art/devices';
import { pathBox, trimTo } from '../src/art/devices/kit';
import { ENAMEL, INK } from '../src/art/palette';

/** The parts the stylesheet sets moving, by device: each must still be drawn with its class. */
const MOVING: Record<string, string[]> = {
  astrolabe: ['rete', 'alidade'],
  carillon: ['bell b1', 'bell b2', 'bell b3'],
  balance: ['beam', 'pan'],
  automaton: ['gear heart', 'wind-key'],
  prism: ['ray r1', 'ray r2', 'ray r3'],
  reckoner: ['bead'],
  scribe: ['quill'],
};

describe('hand-colored devices in the Engraved edition', () => {
  it('uses the plate inks, keeps each working part and scopes every field to its own copy', () => {
    const washes = {
      astrolabe: ['blue', 'brass'],
      carillon: ['green', 'wood', 'brass'],
      balance: ['blue', 'umber', 'brass'],
      automaton: ['wood', 'brass'],
      prism: ['glass', 'red', 'green', 'blue'],
      reckoner: ['wood', 'brass'],
      scribe: ['wood', 'brass', 'red', 'blue', 'green'],
    };
    for (const id of [...INSTRUMENT_IDS, ...HIDDEN_INSTRUMENT_IDS]) {
      const svg = egDevice(id);
      expect(svg).toContain('data-engraved');
      expect(svg).not.toMatch(/NaN|undefined|Infinity|§/);
      expect(svg).toContain(PRINT);
      expect(svg).not.toMatch(/<filter|gradient|<image/i);
      for (const color of Object.values(ENAMEL)) expect(svg, id).not.toContain(color);
      for (const field of washes[id]) expect(svg, id).toContain(`finish-${field})`);
      const copy = egDevice(id);
      for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) {
        expect(svg).toContain(`id="${ref}"`);
        expect(copy).not.toContain(`id="${ref}"`);
      }
      const parts = id === 'automaton' ? ['gear', 'wind-key'] : MOVING[id];
      for (const part of parts) expect(svg, id).toContain(`class="${part}"`);
    }
  });

  it('gives the three beams the same cuts as the stones on the Study board', () => {
    const svg = egDevice('prism');
    for (const [color, angle] of [['red', 90], ['blue', 0], ['green', 45]]) {
      expect(svg).toMatch(new RegExp(`finish-${color}"[^>]+patternTransform="rotate\\(${angle}\\)`));
    }
  });
});

describe('the devices, engraved as instruments', () => {
  it('draws every device the table can be fitted with', () => {
    for (const id of INSTRUMENT_IDS) {
      expect(hasDevice(id), id).toBe(true);
      const svg = deviceArt(id);
      expect(svg, id).toContain(`inst-${id} device-object`);
      expect(svg, id).not.toMatch(/NaN|undefined|Infinity|§/);
    }
  });

  it('is drawn the same way every time, but never shares a clip with another copy on the page', () => {
    for (const id of INSTRUMENT_IDS) {
      const a = deviceArt(id);
      const b = deviceArt(id);
      const plain = (svg: string) => svg.replace(/\b(id="|url\(#)[^")]+/g, '$1');
      expect(plain(a)).toBe(plain(b));
      const ids = (svg: string) => [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
      for (const one of ids(a)) expect(ids(b)).not.toContain(one);
    }
  });

  it('keeps the parts the stylesheet moves, one peculiarity each, and detail that can be let go when small', () => {
    for (const id of INSTRUMENT_IDS) {
      const svg = deviceArt(id);
      for (const part of MOVING[id]) expect(svg, `${id} ${part}`).toMatch(new RegExp(`class="${part}[" ]`));
      expect(svg.match(/class="odd"/g), id).toHaveLength(1);
      expect(svg, id).toContain('class="fine"');
    }
  });

  it('is cut in the nine inks and the enamels, and leaves ash to the unaccountable', () => {
    const allowed = new Set<string>([...Object.values(INK), ...Object.values(ENAMEL)].filter((color) => color !== INK.ash));
    for (const id of INSTRUMENT_IDS) for (const color of deviceArt(id).match(/#[0-9a-f]{6}/gi) ?? []) expect(allowed.has(color.toLowerCase()), `${id} ${color}`).toBe(true);
  });

  it('stays light enough to draw on every screen that shows it', () => {
    for (const id of INSTRUMENT_IDS) expect(deviceArt(id).length, id).toBeLessThan(36_000);
  });
});

describe('hatching trimmed to the shape it shades', () => {
  it('finds the box round a path, curves and arcs included', () => {
    expect(pathBox('M10 20L30 40Z')).toEqual([10, 20, 30, 40]);
    expect(pathBox('M10 10h20v5l-5 5z')).toEqual([10, 10, 30, 20]);
    const [x0, y0, x1, y1] = pathBox('M10 50C10 20 90 20 90 50');
    expect([x0, x1]).toEqual([10, 90]);
    expect(y0).toBeLessThanOrEqual(28);
    expect(y1).toBe(50);
    const arc = pathBox('M40 50A10 10 0 0 1 60 50');
    expect(arc[1]).toBeLessThanOrEqual(40);
  });

  it('keeps only the part of each stroke that can show, and drops strokes that cannot', () => {
    const lines = 'M0 50L100 50M0 5L100 5';
    const kept = trimTo(lines, [40, 40, 60, 60]);
    expect(kept).toMatch(/^M38(\.0)? 50L62(\.0)? 50$/);
  });
});
