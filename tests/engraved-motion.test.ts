import { expect, it } from 'vitest';
import { handleWare } from '../src/art/engraved/handling';
import { choreography, motions, type MotionId } from '../src/art/engraved/motions';
import { ENGRAVING_DEFS, FORMATION_IDS, RELIC_IDS, SERVICE_IDS, SAVED_STONE_TYPES } from '../src/game/defs';
import { INTRINSIC_IDS } from '../src/game/intrinsic';

it('reveals Study ink with opacity alone while dealing and inspecting the moving leaf', () => {
  for (const variant of ['study', 'advanced', 'breakthrough']) {
    const diagram = variant === 'breakthrough' ? '.sun-diagram' : '.sketch';
    const animations: Keyframe[][] = [];
    const ink = { getAnimations: () => [], animate: (frames: Keyframe[]) => animations.push(frames) };
    const art = { querySelectorAll: (selector: string) => selector.includes(diagram) ? [ink] : [] };
    const card = {
      dataset: { motionId: 'mastery:spectrum', motionVariant: variant },
      querySelector: () => art,
    } as unknown as HTMLElement;
    const voice = variant === 'breakthrough' ? 'brass' : 'paper';
    handleWare(card, voice, 430, variant === 'breakthrough' ? 'rare' : 'common');
    handleWare(card, voice);
    expect(animations, variant).toHaveLength(2);
    for (const frames of animations) {
      expect(frames[0].opacity).toBeLessThan(1);
      expect(frames.at(-1)?.opacity).toBe(1);
      for (const frame of frames) expect(Object.keys(frame)).toEqual(['opacity']);
    }
  }
});

it('assigns each Workshop illustration a distinct movement, even without timing and hand variation', () => {
  const catalogue = {
    relic: RELIC_IDS, stock: INTRINSIC_IDS, stone: SAVED_STONE_TYPES,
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

it('keeps relic ink steady through a deal or inspection, including glass and the fluttering lamp', () => {
  for (const [id, voice] of [['hourglass', 'crystal'], ['perpetuity', 'lamp'], ['the-open-book', 'paper'], ['the-phoenix', 'brass']] as const) {
    const frames: Keyframe[] = [];
    const part = { getAnimations: () => [], animate: (beat: Keyframe[]) => frames.push(...beat) };
    const card = {
      dataset: { motionId: `relic:${id}` },
      querySelector: () => ({ querySelectorAll: () => [part] }),
    } as unknown as HTMLElement;
    handleWare(card, voice, 430, 'rare');
    handleWare(card, voice);
    expect(frames.length, id).toBeGreaterThan(0);
    for (const frame of frames) expect(frame.filter ?? 'none', id).toBe('none');
  }
});
