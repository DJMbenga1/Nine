import { describe, expect, it } from 'vitest';
import { denScene } from '../src/art/den';
import { denWear } from '../src/art/wear';
import { TOUCH_OF } from '../src/lab-toys';
import { TOUCH_LINES, createVoice, type Touch } from '../src/shopkeeper';

const kindsIn = (svg: string) => new Set([...svg.matchAll(/data-toy="([a-z]+)"/g)].map((m) => m[1]));

describe('the laboratory answers the hand', () => {
  it('marks the things of the room as things that can be pressed', () => {
    const svg = denScene();
    const kinds = kindsIn(svg);
    for (const kind of ['book', 'lamp', 'crocodile', 'drawer', 'alembic', 'lectern', 'candle', 'herbs', 'bat', 'eyejar', 'skull', 'hourglass', 'clock', 'idol', 'mandrake', 'globe', 'armillary']) {
      expect(kinds, kind).toContain(kind);
    }
    expect(svg.match(/data-toy="lamp"/g)).toHaveLength(2);
    expect(svg).toContain('class="lab-fx"');
    expect(svg).not.toMatch(/NaN|undefined/);
  });

  it('has a remark ready for everything he can see you take up, the wear included', () => {
    const kinds = new Set([...kindsIn(denScene()), ...kindsIn(denWear(9, 12))]);
    expect(kindsIn(denWear(9, 3))).toContain('note');
    // The little morris board is the one thing he lets you play with in silence.
    for (const kind of kinds) if (kind !== 'morris') expect(TOUCH_OF[kind], kind).toBeDefined();
    for (const thing of new Set(Object.values(TOUCH_OF))) expect(TOUCH_LINES[thing].length).toBeGreaterThanOrEqual(3);
  });

  it('never says the same thing twice running about the same thing', () => {
    const voice = createVoice(() => 0.5);
    for (const thing of Object.keys(TOUCH_LINES) as Touch[]) {
      const said = [voice.about(thing), voice.about(thing), voice.about(thing)];
      for (const line of said) expect(TOUCH_LINES[thing]).toContain(line);
      expect(new Set(said).size).toBe(3);
    }
  });
});
