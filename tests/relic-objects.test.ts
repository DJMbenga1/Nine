import { describe, expect, it } from 'vitest';
import { relicMedallion } from '../src/art';
import { fetchRelicArt } from '../src/art/sigils';
import { RELIC_DRAWINGS, relicObject } from '../src/art/relics';
import { INK } from '../src/art/palette';
import { RELIC_IDS } from '../src/game/defs';
import type { RelicId } from '../src/game/types';

const drawn = RELIC_IDS.filter((id) => RELIC_DRAWINGS[id]) as RelicId[];

describe('the relics\' drawings, which follow the game', () => {
  it('keep a relic\'s place until they arrive, and are then drawn in it', async () => {
    expect(relicMedallion('ouroboros', 4)).toBe('<i data-relic-wait="ouroboros" data-relic-seed="4" hidden></i>');
    await fetchRelicArt();
    expect(relicMedallion('ouroboros', 4)).toContain('data-relic-art="ouroboros"');
  });
});
const inks = new Set(Object.values(INK).map((hex) => hex.toLowerCase()));

describe('relics drawn as objects', () => {
  it('draws every relic as the object it is', () => {
    expect(drawn).toEqual([...RELIC_IDS]);
  });

  it('each is its own drawing, with exactly one peculiarity and one pin', () => {
    const seen = new Map<string, RelicId>();
    for (const id of drawn) {
      const svg = relicObject(id);
      expect(svg, id).toContain('class="medallion relic-object');
      expect(svg, id).not.toMatch(/undefined|NaN|data-odd=/);
      expect(svg.split('class="odd"').length - 1, `${id} peculiarities`).toBe(1);
      expect(svg.split('class="relic-pin"').length - 1, `${id} pins`).toBe(1);
      const body = svg.replace(/k[0-9a-z]+h\d+/g, '');
      const other = seen.get(body);
      expect(other, `${id} is drawn the same as ${other}`).toBeUndefined();
      seen.set(body, id);
    }
  });

  it('uses only the nine inks: no ash, no other color, no gradient or filter', () => {
    for (const id of drawn) {
      const colors = relicObject(id).match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
      for (const color of colors) expect(inks.has(color.toLowerCase()), `${id} uses ${color}`).toBe(true);
      expect(relicObject(id).toLowerCase(), id).not.toContain(INK.ash.toLowerCase());
      expect(relicObject(id), id).not.toMatch(/gradient|<filter|filter=|<image|<foreignObject/i);
    }
  });

  it('is the same object every time, and each copy has its own clip ids', () => {
    for (const id of drawn.slice(0, 12)) {
      const a = relicObject(id);
      const b = relicObject(id);
      expect(a.replace(/k[0-9a-z]+h/g, ''), id).toBe(b.replace(/k[0-9a-z]+h/g, ''));
      const clip = a.match(/id="(k[0-9a-z]+h\d+)"/);
      if (clip) expect(b, id).not.toContain(`id="${clip[1]}"`);
    }
  });

  it('a seed only tilts it', async () => {
    await fetchRelicArt();
    const [id] = drawn;
    expect(relicMedallion(id, 3)).toMatch(/rotate\(-?\d/);
    expect(relicMedallion(id)).toContain('rotate(0 32 32)');
  });
});
