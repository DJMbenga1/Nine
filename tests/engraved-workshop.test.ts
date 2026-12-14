import { describe, expect, it, vi } from 'vitest';
import { egKeeper } from '../src/art/engraved/plates/workshop';
import { relicObject } from '../src/art/relics';
import { RELIC_IDS } from '../src/game/defs';

vi.mock('../src/edition', () => ({ ENGRAVED: true }));

describe('the engraved Workshop', () => {
  it('draws the engraved portrait and its hand coloring', () => {
    const portrait = egKeeper();
    expect(portrait).toContain('trader-art eg-keeper');
    expect(portrait).toContain('data-engraved');
    for (const part of ['iris', 'arm-point', 'keys', 'mien', 'pocket-dial']) {
      expect(portrait).toContain(`class="${part}"`);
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
