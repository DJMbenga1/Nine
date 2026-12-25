import { describe, expect, it, vi } from 'vitest';
import { TRACKS } from '../src/music';
import { dealGap, dealPrint, gildedDoors } from '../src/art/engraved/deal';
import { rarityBookmark, shelfBookmark } from '../src/art/engraved/finishes';
import { egKeeper, egWorkshopPlate, egWorkshopWindow } from '../src/art/engraved/plates/workshop';
import { relicObject } from '../src/art/relics';
import { stoneSvg } from '../src/art/stones';
import { RELIC_DEFS } from '../src/game/relics';
import { INTRINSIC_DEFS, INTRINSIC_IDS } from '../src/game/intrinsic';
import { breakthroughArt } from '../src/art/engraved/breakthrough';
import { BREAKTHROUGHS, FORMATION_IDS, RELIC_IDS } from '../src/game/defs';

vi.mock('../src/edition', () => ({ ENGRAVED: true }));

describe('the engraved Workshop', () => {
  it('shows the replacement factor, tier stars and formation on each Breakthrough', () => {
    for (const tier of BREAKTHROUGHS) {
      const diagrams = new Set<string>();
      for (const id of FORMATION_IDS) {
        const svg = breakthroughArt(id, tier, 17);
        expect(svg).toContain(`>×${tier.factor}</text>`);
        expect(svg.match(/class="proof-star"/g)).toHaveLength(tier.tier);
        expect(svg).not.toMatch(/undefined|NaN/);
        diagrams.add(svg.split('class="sun-diagram">')[1]);
      }
      expect(diagrams.size).toBe(FORMATION_IDS.length);
    }
  });

  it('uses the string arrangement with the original room loop length', () => {
    expect(TRACKS.workshop?.layers[0].src).toBe('music/workshop-engraved.mp3');
    expect(TRACKS.workshop?.loopEnd).toBe(180);
  });

  it('keeps moving parts separately addressable in the Workshop', () => {
    expect(relicObject('pocket-watch')).toContain('class="watch-hands"');
    expect(relicObject('the-open-book')).toContain('class="book-leaf"');
    const pair = relicObject('twin-crown');
    for (const side of ['left', 'right']) expect(pair).toContain(`class="${side}-crown"`);
    expect(relicObject('perpetuity')).toContain('class="moves"');
    expect(relicObject('merchants-coin')).toContain('data-material="silver"');
  });

  it('splits the temporary Legendary cover into two independently hinged leaves', () => {
    const doors = gildedDoors();
    expect(doors.match(/<svg /g)).toHaveLength(2);
    expect(doors).toContain('aria-hidden="true"');
    expect(doors).not.toMatch(/NaN|undefined| id=/);
    const cover = gildedDoors(true);
    expect(cover.match(/<svg /g)).toHaveLength(2);
    expect(cover).not.toMatch(/white|#ff|NaN|undefined/);
  });

  it('leaves room for each illuminated margin before the next arrival', () => {
    expect(dealGap('common')).toBeGreaterThanOrEqual(400);
    expect(dealGap('rare')).toBeGreaterThan(dealGap('uncommon'));
    expect(dealGap('legendary')).toBeGreaterThan(dealGap('rare'));
    expect(dealPrint(null)).toBe('');
    expect(dealPrint('rare')).not.toContain('deal-sheen');
    expect(dealPrint('legendary')).toContain('deal-sheen');
    expect(dealPrint('common')).toContain('#af5932');
    expect(dealPrint('uncommon')).toContain('#17664f');
    for (const rank of ['common', 'uncommon', 'rare', 'legendary'] as const) {
      expect(dealPrint(rank)).toContain('aria-hidden="true"');
      expect(dealPrint(rank)).toContain('deal-rule');
      expect(dealPrint(rank)).not.toMatch(/<circle|deal-rays|deal-sparks|NaN|undefined/);
    }
    expect(dealPrint('rare')).not.toBe(dealPrint('legendary'));
  });

  it('keeps the leaded window clipped to its own arch in each Workshop view', () => {
    const ids = [egWorkshopPlate(), egWorkshopWindow(), egWorkshopWindow()].map(art => {
      const id = art.match(/<clipPath id="([^"]*arch)"/)?.[1];
      expect(id).toBeTruthy();
      expect(art).toContain(`clip-path="url(#${id})"`);
      expect(art).not.toMatch(/undefined|NaN|§/);
      return id;
    });
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('draws the engraved portrait and its hand coloring', () => {
    const portrait = egKeeper();
    expect(portrait).toContain('trader-art eg-keeper');
    expect(portrait).toContain('data-engraved');
    for (const part of ['iris', 'arm-point', 'keys', 'mien', 'pocket-dial', 'pocket-hand']) {
      expect(portrait).toContain(`class="${part}"`);
    }
  });

  it('keeps engraved stones in color with original inlays and marks of rarity', () => {
    const art = stoneSvg({ color: 'blue', type: 'ordinary', intrinsic: 'mirror', enhancements: ['ruby'], rarity: 'legendary' });
    for (const detail of ['data-engraved', 'innate-mirror', 'class="hallmark"', 'legend-rays']) {
      expect(art).toContain(detail);
    }
  });

  it('gives every shelf mark the same bounds and leaves unranked and common wares plain', () => {
    expect(shelfBookmark(null)).toBe('');
    expect(shelfBookmark('common')).toBe('');
    for (const rank of ['uncommon', 'rare', 'legendary'] as const) {
      const mark = shelfBookmark(rank);
      expect(mark).toContain('viewBox="0 0 14 18"');
      expect(mark).toContain(rarityBookmark(rank));
    }
  });

  it('uses the same corner bookmark for stones and relics without surrounding the art', () => {
    const tab = (svg: string) => svg.match(/<g class="rarity-bookmark".*?<\/g>/s)?.[0];
    const samples = new Map<string, string>();
    for (const intrinsic of INTRINSIC_IDS) {
      const rarity = INTRINSIC_DEFS[intrinsic].rarity;
      const mark = tab(stoneSvg({ color: 'green', type: 'ordinary', intrinsic }));
      if (rarity === 'common') expect(mark).toBeUndefined();
      else {
        expect(mark).toContain(`data-rank="${rarity}"`);
        expect(mark).not.toContain('<circle');
        samples.set(rarity, mark!);
      }
    }
    expect(samples.size).toBe(3);
    for (const id of RELIC_IDS) {
      const art = relicObject(id);
      expect(art).not.toContain('class="illumination"');
      expect(tab(art), id).toBe(samples.get(RELIC_DEFS[id].rarity));
    }
  });

  it('separates materials even on the same relic, with fresh pattern ids for each impression', () => {
    const glass = relicObject('hourglass');
    for (const material of ['wood', 'glass', 'brass']) expect(glass).toContain(`data-material="${material}"`);
    expect(relicObject('merchants-coin')).toContain('data-material="silver"');
    expect(relicObject('redoubled')).toContain('data-material="ruby"');
    const copy = relicObject('hourglass');
    for (const [, id] of glass.matchAll(/<pattern id="([^"]+)"/g)) {
      expect(glass).toContain(`url(#${id})`);
      expect(copy).not.toContain(`id="${id}"`);
    }
  });

  it('prints every relic with a cut shadow, a single pin and a bounded wash', () => {
    for (const id of RELIC_IDS) {
      const art = relicObject(id);
      expect(art, id).toMatch(/class="relic-shadow"[^>]+fill="url\(#[^)]+finish-shadow\)"/);
      expect(art.match(/class="relic-pin"/g), id).toHaveLength(1);
      expect(art.match(/class="odd"/g), id).toHaveLength(1);
      // JavaScript prints invalid coordinates as NaN. Lowercase "nan" also occurs in resonant-wire.
      expect(art, id).not.toContain('NaN');
      expect(art, id).not.toMatch(/<filter|gradient|data-odd=|undefined|§/i);
      const ids = [...art.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
      expect(new Set(ids).size, id).toBe(ids.length);
      for (const [, ref] of art.matchAll(/url\(#([^)]+)\)/g)) expect(ids, id).toContain(ref);
      for (const [, sat, light] of art.matchAll(/hsl\([\d.]+ (\d+)% (\d+)%\)/g)) {
        expect(Number(sat), id).toBeLessThanOrEqual(45);
        expect(Number(light), id).toBeLessThanOrEqual(84);
      }
    }
  });

  it('gives every relic a stable wash independent of its tilt', () => {
    const hues = new Set<string>();
    for (const id of RELIC_IDS) {
      const art = relicObject(id);
      expect(art).toContain('data-engraved');
      const pigment = art.match(/hsl\([\d.]+ /)?.[0];
      expect(pigment, id).toBeDefined();
      expect(relicObject(id, 4)).toContain(pigment);
      hues.add(pigment!);
    }
    expect(hues.size).toBe(RELIC_IDS.length);
  });
});
