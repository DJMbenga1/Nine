import { describe, expect, it } from 'vitest';
import { INK } from '../src/art/palette';
import { ODDITIES, oddityArt, odditiesCase } from '../src/art/oddities';
import { TOUCH_LINES, moodFor } from '../src/shopkeeper';

describe('the case of things he will not explain', () => {
  const shelf = odditiesCase(3);

  it('shows every oddity once, behind glass, out of the way of the hand that buys', () => {
    for (const id of ODDITIES) expect(shelf.match(new RegExp(`data-oddity="${id}"`, 'g')), id).toHaveLength(1);
    expect(shelf).toContain('class="oddities-glass"');
    expect(shelf.startsWith('<div class="oddities" aria-hidden="true">')).toBe(true);
    expect(shelf).not.toMatch(/NaN|undefined|Infinity/);
  });

  it('is drawn the same way every time it is drawn for the same visit', () => {
    expect(odditiesCase(3)).toBe(shelf);
    for (const id of ODDITIES) expect(oddityArt(id, 7)).toBe(oddityArt(id, 7));
  });

  it('keeps to the nine inks, and gives ash only to what nobody can account for', () => {
    const allowed = new Set<string>(Object.values(INK));
    for (const color of shelf.match(/#[0-9a-f]{6}/gi) ?? []) expect(allowed.has(color.toLowerCase()), color).toBe(true);
    // The key that fits itself and the weather in the jar are the only things drawn in ash.
    for (const id of ODDITIES) if (id !== 'key' && id !== 'cloud') expect(oddityArt(id, 3), id).not.toContain(INK.ash);
  });

  it('uses no ids, so a dozen copies can sit in one page without clashing', () => {
    expect(shelf).not.toMatch(/\sid="/);
    expect(shelf).not.toMatch(/url\(#/);
  });

  it('has something to say, and a face to say it with, about each one', () => {
    for (const id of ODDITIES) {
      expect(TOUCH_LINES[id].length, id).toBeGreaterThanOrEqual(3);
      for (const line of TOUCH_LINES[id]) expect(moodFor(line), line).toBeTruthy();
    }
    expect(moodFor(TOUCH_LINES.door[0])).toBe('concerned');
    expect(moodFor(TOUCH_LINES.watch[0])).toBe('amused');
  });
});
