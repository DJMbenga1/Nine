import { describe, expect, it } from 'vitest';
import { RELIC_DEFS, RELIC_IDS } from '../src/game/defs';
import { INTRINSIC_DEFS } from '../src/game/intrinsic';
import type { RelicId, Stone } from '../src/game/types';
import { kinOf } from '../src/view';

const stoneOf = (id: string, intrinsic: Stone['intrinsic']): Stone => ({ id, color: 'red', type: 'ordinary', baseValue: 10, intrinsic } as Stone);

describe('kinship in the Workshop case', () => {
  it('ties an offered stone only to relics whose own words name its nature', () => {
    const owned: RelicId[] = ['sleight-of-hand' as RelicId, 'bellows' as RelicId].filter((id) => RELIC_IDS.includes(id));
    const kin = kinOf({ relics: owned, stones: [] }, [INTRINSIC_DEFS.trickster.name]);
    expect(owned).toHaveLength(2);
    expect(kin?.relics).toEqual(['sleight-of-hand']);
    // Nothing is said where nothing is shared.
    expect(kinOf({ relics: [], stones: [] }, [INTRINSIC_DEFS.trickster.name])).toBeUndefined();
    expect(kinOf({ relics: owned, stones: [] }, [])).toBeUndefined();
  });

  it('counts the stones in the bag a relic on offer names, and never the relic itself', () => {
    const relic = RELIC_IDS.find((id) => /\bEmber/.test(RELIC_DEFS[id].effect));
    expect(relic).toBeDefined();
    const stones = [stoneOf('a', 'ember'), stoneOf('b', 'ember'), stoneOf('c', 'ruby')];
    const kin = kinOf({ relics: [relic!], stones }, [INTRINSIC_DEFS.ember.name], relic);
    expect(kin?.bag).toBe(2);
    expect(kin?.relics).not.toContain(relic);
  });

  it('is a function of what is carried and offered alone: the same question, the same answer', () => {
    const model = { relics: RELIC_IDS.slice(0, 40), stones: [stoneOf('a', 'mirror')] };
    const first = kinOf(model, [INTRINSIC_DEFS.mirror.name]);
    expect(kinOf(model, [INTRINSIC_DEFS.mirror.name])).toEqual(first);
  });
});
