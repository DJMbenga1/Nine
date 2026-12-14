import { describe, expect, it } from 'vitest';
import { caseProps, tableProps } from '../src/art/props';
import { OMEN_IDS } from '../src/game/omens';

// Under each Omen the table answers it in some small way (style.css). These are the guards: every
// Omen has its answer, and the things the answers reach for are there to be reached.
// The stylesheet as written: Vitest hands a stylesheet import over empty, and the project carries no Node types.
const { readFileSync } = await import('node:fs' as string);
const css: string = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');

describe('the table under an Omen', () => {
  it('answers every Omen by name', () => {
    const missing = OMEN_IDS.filter((id) => !css.includes(`[data-omens~="${id}"]`));
    expect(missing).toEqual([]);
  });

  it('answers only Omens that exist', () => {
    const named = [...css.matchAll(/data-omens~="([a-z-]+)"/g)].map((m) => m[1]);
    expect(named.filter((id) => !(OMEN_IDS as string[]).includes(id))).toEqual([]);
  });

  it('never reaches for a stone, a number or a mark', () => {
    const rules = css.split('\n').filter((line: string) => line.includes('data-omens~='));
    for (const rule of rules) {
      expect(rule).not.toMatch(/\.(stone|aff|score|count|price|hand-slot|legend)\b(?!-shadow)/);
    }
  });

  it('gives the props the parts the answers name', () => {
    const props = tableProps(12) + caseProps(12);
    for (const part of ['dish', 'handle', 'wick', 'flame', 'script', 'diagram', 'collar', 'feather', 'loose red', 'loose green', 'note-figure', 'note-lines']) {
      expect(props, part).toContain(`class="${part}`);
    }
  });
});
