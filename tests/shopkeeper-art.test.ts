import { describe, expect, it } from 'vitest';
import { INK } from '../src/art/palette';
import { shopkeeper } from '../src/art/shopkeeper';
import { LINES, MOODS, MOOD_LINES, TOUCH_LINES, moodFor } from '../src/shopkeeper';

describe('the Shopkeeper\'s moods', () => {
  const said = [...Object.values(LINES).flat(), ...Object.values(TOUCH_LINES).flat()];

  it('names only lines he can actually say', () => {
    for (const line of MOOD_LINES) expect(said).toContain(line);
  });

  it('has a face for every line, and every face is worn by some line', () => {
    for (const line of said) expect(MOODS).toContain(moodFor(line));
    const worn = new Set(said.map(moodFor));
    for (const mood of MOODS) expect(worn.has(mood)).toBe(true);
  });

  it('is never offended or suspicious when the practitioner arrives, buys, comes back or leaves', () => {
    for (const occasion of ['first', 'greet', 'bought', 'back', 'leave', 'overcome', 'short'] as const) {
      for (const line of LINES[occasion]) expect(['offended', 'suspicious']).not.toContain(moodFor(line));
    }
  });

  it('says a room\'s welcome, or anything else not in his lines, proudly', () => {
    expect(moodFor('Something nobody wrote down.')).toBe('proud');
  });
});

describe('the new look\'s drawing of him', () => {
  const svg = shopkeeper();

  it('keeps every part the game moves, where the game looks for it', () => {
    expect(svg).toContain('class="trader-art');
    expect(svg).toContain('viewBox="0 -20 320 380"');
    expect(svg).toContain('class="eye left" data-cx="126" data-cy="140" data-reach="10"');
    expect(svg).toContain('class="eye right" data-cx="196" data-cy="136" data-reach="7"');
    const parts = ['trader-body', 'trader-head', 'mien', 'pupil', 'iris', 'glint', 'lid', 'lid-low', 'brow left', 'brow right', 'mouth', 'grin', 'hat', 'chain', 'arm-point', 'needle', 'keys', 'ancient', 'm-grin', 'm-smirk', 'm-flat', 'm-o', 'trader-hands'];
    for (const part of parts) expect(svg).toContain(`class="${part}`);
    // Two eyes, each with one pupil and one upper lid.
    expect(svg.match(/class="pupil"/g)).toHaveLength(2);
    expect(svg.match(/class="lid"/g)).toHaveLength(2);
  });

  it('is drawn the same way every time', () => {
    expect(shopkeeper(8)).toBe(svg);
    expect(shopkeeper(3)).toBe(shopkeeper(3));
  });

  it('keeps to the nine inks, and leaves ash to the unaccountable', () => {
    const allowed = new Set(Object.values(INK).filter((color) => color !== INK.ash));
    for (const color of svg.match(/#[0-9a-f]{6}/gi) ?? []) expect(allowed.has(color.toLowerCase() as never)).toBe(true);
  });
});
