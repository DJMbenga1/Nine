import { describe, expect, it } from 'vitest';
import { rarityMark } from '../src/art';
import type { Rarity } from '../src/game/types';

describe('the labels in the Workshop case', () => {
  it('each rarity draws its own bezel on the label', () => {
    const rarities: Rarity[] = ['common', 'uncommon', 'rare', 'legendary'];
    const marks = rarities.map((rarity) => rarityMark(rarity));
    for (const mark of marks) expect(mark).toContain('class="rarity-mark"');
    expect(new Set(marks).size).toBe(rarities.length);
  });
});
