import { RELIC_ART } from '../src/art/relic-art';
import { describe, expect, it } from 'vitest';
import { relicMedallion, stoneSvg } from '../src/art';
import { hasRelicObject } from '../src/art/relics';
import { fetchRelicArt } from '../src/art/sigils';
import { RELIC_DEFS, RELIC_IDS } from '../src/game/defs';
import { RELIC_FLAVOR } from '../src/lore';
import type { StoneType } from '../src/game/types';

// The relics' drawings follow the game in a chunk of their own; the game fetches them as it opens.
await fetchRelicArt();

const CUTS: StoneType[] = ['golden', 'ruby', 'sapphire', 'emerald', 'quartz', 'opal'];

describe('0.11 relic artwork', () => {
  it('every relic has its own drawing, and no two drawings are the same', () => {
    // RELIC_ART is the drawing relicMedallion strokes inside a relic's medallion.
    expect(Object.keys(RELIC_ART).sort()).toEqual([...RELIC_IDS].sort());
    const seen = new Map<string, string>();
    for (const id of RELIC_IDS) {
      const art = RELIC_ART[id];
      expect(art, id).toBeDefined();
      const marks = art.match(/<(path d="[Mm][^"]+"|circle [^>]*r="[\d.]+"|rect [^>]*width="[\d.]+"|line [^>]*x2="[\d.-]+")[^>]*\/>/g) ?? [];
      expect(marks.length, id).toBeGreaterThan(0);
      expect(marks.join('').length, `${id} holds something besides its drawing`).toBe(art.replace(/>\s+</g, '><').trim().length);
      expect(seen.get(art), `${id} draws the same as ${seen.get(art)}`).toBeUndefined();
      seen.set(art, id);
    }
  });

  it('every medallion carries its rarity on the rim', () => {
    for (const id of RELIC_IDS) {
      expect(relicMedallion(id)).toContain(`rarity-${RELIC_DEFS[id].rarity}`);
    }
  });

  it('every relic has a line of its own lore, and none is a placeholder', () => {
    for (const id of RELIC_IDS) {
      const line = RELIC_FLAVOR[id];
      expect(line, id).toBeTruthy();
      expect(line, id).not.toMatch(/later hand/);
    }
    expect(new Set(RELIC_IDS.map((id) => RELIC_FLAVOR[id])).size).toBe(RELIC_IDS.length);
  });
});

describe('0.11 inscription overflow', () => {
  const count = (svg: string, needle: string) => svg.split(needle).length - 1;

  it('four inscriptions are all drawn, with no count', () => {
    const plain = stoneSvg({ color: 'red', type: 'golden', intrinsic: 'stone', enhancements: CUTS.slice(0, 4) });
    expect(count(plain, 'class="cut-mark"')).toBe(4);
    expect(plain).not.toContain('cut-more');
    const ruby = stoneSvg({ color: 'red', type: 'golden', intrinsic: 'ruby', enhancements: CUTS.slice(0, 4) });
    expect(count(ruby, 'class="hallmark"')).toBe(4);
    expect(ruby).not.toContain('cut-more');
  });

  it('more than four: three are drawn and the fourth place counts the rest', () => {
    const plain = stoneSvg({ color: 'blue', type: 'golden', intrinsic: 'stone', enhancements: CUTS });
    expect(count(plain, 'class="cut-mark"')).toBe(3);
    expect(plain).toContain('cut-more');
    expect(plain).toContain('>+3<');
    expect(plain).toContain('data-cuts="6"');
    const ember = stoneSvg({ color: 'green', type: 'golden', intrinsic: 'ember', enhancements: CUTS.slice(0, 5) });
    expect(count(ember, 'class="hallmark"')).toBe(3);
    expect(ember).toContain('>+2<');
  });
});

it('renders a distinct illustration inside each of the 180 settings', () => {
  expect(new Set(Object.values(RELIC_ART)).size).toBe(RELIC_IDS.length);
  for (const id of RELIC_IDS) {
    const svg = relicMedallion(id);
    // A relic drawn as an object is that object; one not drawn yet keeps its old setting.
    if (hasRelicObject(id)) expect(svg).toContain(`data-relic-art="${id}"`);
    else expect(svg).toContain(RELIC_ART[id]);
    expect(svg).not.toMatch(/undefined|NaN/);
  }
});
