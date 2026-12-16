import { describe, expect, it } from 'vitest';
import { egStudyScene, EG_STUDY_STONES } from '../src/art/engraved/plates/study';

describe('the engraved study', () => {
  const scene = egStudyScene(EG_STUDY_STONES);

  it('prints the two menu shortcuts and keeps the movable stones separate', () => {
    expect(scene).toContain('data-act="settings"');
    expect(scene).toContain('data-act="codex"');
    for (const [point, color] of EG_STUDY_STONES) {
      expect(scene).toContain(`data-toy="stone" data-at="${point}" data-color="${color}"`);
    }
    expect(scene).not.toMatch(/NaN|undefined|Infinity|§/);
  });

  it('gives each curiosity its own target and keeps the eight book tricks', () => {
    const toys = [...scene.matchAll(/data-toy="([^"]+)"/g)].map(m => m[1]);
    expect(toys.filter(name => name === 'book')).toHaveLength(8);
    for (const name of ['jar', 'armillary', 'hourglass', 'window', 'candle', 'board',
      'portrait', 'vine', 'bird', 'stack', 'skull', 'quill', 'moth', 'compass', 'coins', 'purse']) {
      expect(toys.filter(toy => toy === name), name).toHaveLength(1);
    }
  });
});
