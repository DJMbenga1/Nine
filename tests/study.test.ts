import { describe, expect, it } from 'vitest';
import { wordmark } from '../src/art/lettering';
import { plateArt, plateJewel, studyScene } from '../src/art/study';
import { INSTRUMENT_IDS } from '../src/game/instruments';

describe('the study and its title', () => {
  it('sets the chosen device on the table, with every coordinate a number', () => {
    for (const id of INSTRUMENT_IDS) {
      const svg = studyScene(id);
      expect(svg).toContain(`inst-${id}`);
      expect(svg).not.toMatch(/NaN|undefined|Infinity/);
    }
  });

  it('gives each plate a jewel told by its shape, not its color alone', () => {
    const outline = (svg: string) => svg.match(/<path d="([^"]+)" fill="#(?:8e2c22|24466f|2f6b57)"/)?.[1];
    const shapes = (['red', 'blue', 'green'] as const).map((color) => outline(plateJewel(color, 1)));
    expect(shapes.every(Boolean)).toBe(true);
    expect(new Set(shapes).size).toBe(3);
  });

  it('draws the plates and the title lettering cleanly', () => {
    for (const tone of ['night', 'garnet', 'forest'] as const) expect(plateArt(180, 62, tone, 3, true)).not.toMatch(/NaN|undefined/);
    const title = wordmark('NINEFOLD', 9, 'wordmark', true);
    expect(title).toContain('aria-label="Ninefold"');
    expect(title.match(/class="letter"/g)).toHaveLength(8);
    expect(title).not.toMatch(/NaN|undefined/);
  });
});
