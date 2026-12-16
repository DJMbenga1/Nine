import { expect, it } from 'vitest';
import { choreography, motions, type MotionId } from '../src/art/engraved/motions';
import { ENGRAVING_DEFS, FORMATION_IDS, RELIC_IDS, SERVICE_IDS, STONE_TYPES } from '../src/game/defs';
import { INTRINSIC_IDS } from '../src/game/intrinsic';

it('assigns each Workshop illustration a distinct movement, even without timing and hand variation', () => {
  const catalogue = {
    relic: RELIC_IDS, stock: INTRINSIC_IDS, stone: STONE_TYPES,
    engraving: Object.keys(ENGRAVING_DEFS), service: SERVICE_IDS, mastery: FORMATION_IDS,
  };
  const keys = Object.entries(catalogue).flatMap(([kind, ids]) => ids.map(id => `${kind}:${id}`));
  expect(Object.keys(motions).sort()).toEqual(keys.sort());
  const seen = new Map<string, string>();
  for (const key of keys as MotionId[]) {
    const variants = key.startsWith('stock:') ? ['red', 'green', 'blue', 'prismatic'] as const
      : key.startsWith('mastery:') ? ['study', 'advanced', 'breakthrough'] as const : [undefined];
    for (const variant of variants) {
      const { beats, ms } = choreography(key, variant);
      const signature = JSON.stringify(beats);
      const name = key + '/' + variant;
      expect(seen.get(signature), name).toBeUndefined();
      seen.set(signature, name);
      expect(beats.at(-1)).toEqual(beats[0]);
      expect(ms).toBeLessThanOrEqual(1150);
      for (const beat of beats) {
        expect(Math.abs(beat.x)).toBeLessThanOrEqual(6);
        expect(Math.abs(beat.y)).toBeLessThanOrEqual(7);
        expect(beat.width).toBeGreaterThan(.4);
      }
    }
  }
});
