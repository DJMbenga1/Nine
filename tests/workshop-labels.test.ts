import { describe, expect, it } from 'vitest';
import { rarityMark } from '../src/art';
import { ENGRAVING_IDS, FORMATION_IDS, SERVICE_IDS, STONE_TYPES } from '../src/game/defs';
import { INTRINSIC_IDS } from '../src/game/intrinsic';
import { ENGRAVING_FLAVOR, INSCRIPTION_FLAVOR, NATURE_FLAVOR, SERVICE_FLAVOR, STUDY_FLAVOR } from '../src/lore';
import type { Rarity } from '../src/game/types';

/** Every line of flavor a label in the case can carry, by what it belongs to. */
function lines(): [string, string | undefined][] {
  return [
    ...STONE_TYPES.filter((type) => type !== 'ordinary').map((type): [string, string | undefined] => [`inscription ${type}`, INSCRIPTION_FLAVOR[type]]),
    ...ENGRAVING_IDS.map((id): [string, string | undefined] => [`engraving ${id}`, ENGRAVING_FLAVOR[id]]),
    ...SERVICE_IDS.map((id): [string, string | undefined] => [`service ${id}`, SERVICE_FLAVOR[id]]),
    ...FORMATION_IDS.map((id): [string, string | undefined] => [`study ${id}`, STUDY_FLAVOR[id]]),
    ...INTRINSIC_IDS.map((id): [string, string | undefined] => [`nature ${id}`, NATURE_FLAVOR[id]]),
  ];
}

describe('the labels in the Workshop case', () => {
  it('every ware the case can offer has a line of flavor of its own', () => {
    const all = lines();
    for (const [what, line] of all) expect(line, what).toBeTruthy();
    expect(new Set(all.map(([, line]) => line)).size).toBe(all.length);
  });

  it('a line of flavor is one or two sentences and never states a figure', () => {
    for (const [what, line] of lines()) {
      const sentences = (line ?? '').split(/(?<=[.!?])\s+/).filter(Boolean);
      expect(sentences.length, what).toBeGreaterThanOrEqual(1);
      expect(sentences.length, what).toBeLessThanOrEqual(2);
      // Flavor never carries a rule: no numbers, prices or percentages.
      expect(line, what).not.toMatch(/[0-9$%+×]/);
      // Short enough to sit under the rule on a label.
      expect((line ?? '').length, what).toBeLessThanOrEqual(110);
    }
  });

  it('each rarity draws its own bezel on the label', () => {
    const rarities: Rarity[] = ['common', 'uncommon', 'rare', 'legendary'];
    const marks = rarities.map((rarity) => rarityMark(rarity));
    for (const mark of marks) expect(mark).toContain('class="rarity-mark"');
    expect(new Set(marks).size).toBe(rarities.length);
  });
});
