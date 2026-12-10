import { describe, expect, it } from 'vitest';
import { omenSign } from '../src/art/omens';
import { OMENS, OMEN_IDS, OMEN_MEASURES, omenAt } from '../src/omens';
import { BEYOND, DEFEAT, OPENING, TRADITIONS, VICTORY } from '../src/lore';

describe('the Omen framework', () => {
  it('falls on the third, sixth and ninth Measures, and the Ninth is the Final Omen', () => {
    expect(OMEN_MEASURES).toEqual([3, 6, 9]);
    const kinds = Array.from({ length: 14 }, (_, i) => omenAt(i + 1));
    expect(kinds).toEqual([null, null, 'omen', null, null, 'omen', null, null, 'final', null, null, null, null, null]);
  });

  it('carries no mechanics: every Omen is only a name and a sign', () => {
    expect(OMEN_IDS).toHaveLength(8);
    for (const id of OMEN_IDS) expect(Object.keys(OMENS[id]).sort()).toEqual(['id', 'name', 'sign']);
  });

  it('draws every sign as finite geometry', () => {
    for (const id of OMEN_IDS) {
      const svg = omenSign(id);
      expect(svg).toMatch(/^<svg class="omen-sign"/);
      expect(svg).not.toMatch(/NaN|undefined|Infinity/);
      expect(omenSign(id)).toBe(svg);
    }
  });
});

describe('the closing words', () => {
  const all = [...OPENING, ...TRADITIONS.map((t) => t.text), VICTORY.title, ...VICTORY.lines, DEFEAT.title, ...DEFEAT.lines, BEYOND.title, BEYOND.line].join('\n');

  it('use the brief\'s titles', () => {
    expect(VICTORY.title).toBe('The Ninth Is Complete');
    expect(DEFEAT.title).toBe('The Board Falls Quiet');
    expect(BEYOND.line).toBe('The manuscripts end here. Your studies need not.');
  });

  it('never break the fourth wall or fall back on game words', () => {
    expect(all).not.toMatch(/\b(game|player|click|loot|boss|level up|round|run|endless|certificate)\b/i);
  });
});
