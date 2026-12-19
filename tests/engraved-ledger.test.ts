import { describe, expect, it } from 'vitest';
import { FORMATION_DEFS, FORMATION_IDS, breakthroughFactor } from '../src/game/defs';
import { engravedLedgerDetails } from '../src/view';
import type { FormationId } from '../src/game/types';

type Standing = Parameters<typeof engravedLedgerDetails>[1];
const awards = { spectrum: 0, reflection: 2, rings: [true, false, true] };

function entry(id: FormationId, changes: Partial<Standing> = {}, paid?: typeof awards, dichroscope = false) {
  const def = FORMATION_DEFS[id];
  const now = {
    level: 1, effective: changes.level ?? 1, forgotten: false, suppressed: false,
    tier: 0, factor: breakthroughFactor(changes.tier ?? 0), practice: 0, need: def.practice,
    completions: 0, rosetta: 0, ...changes,
  };
  return engravedLedgerDetails(id, now, paid, dichroscope).replace(/<[^>]+>|&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

describe('Engraved formation ledger', () => {
  it('describes the formation in plain language and leaves scoring exceptions to the Codex', () => {
    for (const id of FORMATION_IDS) {
      expect(entry(id)).not.toMatch(/measure|priority|replaces|already scored/i);
    }
    expect(entry('restoration')).toContain('Break a mill and reform it.');
    expect(entry('perfect-ring')).toContain('Complete all four sides of a ring.');
    expect(entry('reflection')).toContain('same color');
    expect(entry('reflection', {}, awards, true)).toContain('Their colors can differ.');
  });

  it('labels every bonus and shows practice and the gain for each level', () => {
    for (const id of FORMATION_IDS) {
      const text = entry(id);
      expect(text).not.toMatch(/award|not yet scored/i);
      expect(text).toMatch(/^\+[\d,]+ per (mill|line|pair|set|ring) Practice 0\/\d ·?\s*\+[\d,]+ per level/);
    }
    expect(entry('linked')).toContain('+40 per mill Practice 0/3 +55 per level');
    expect(entry('bridge')).toContain('+150 per mill Practice 0/3 +165 per level');
  });

  it('distinguishes a line from the combined bonus and a whole-line multiplier', () => {
    expect(entry('double')).toContain('+55 per line Practice 0/3 +55 per level');
    expect(entry('double')).toContain('Two lines add +110 before multipliers.');
    const mastered = entry('double', { level: 3, tier: 1, practice: 2, completions: 8, rosetta: 1 });
    expect(mastered).toContain('+330 per line ×2 Practice 2/3 +110 per level Scored 8 times');
    expect(mastered).toContain('Two lines add +660 before multipliers.');
  });

  it('reports only board bonuses already scored in this Measure', () => {
    expect(entry('reflection', {}, awards)).toContain('+300 per pair Practice 0/3 +450 per level 2 pairs this Measure');
    expect(entry('spectrum', { completions: 1 }, awards)).toContain('Scored once');
    expect(entry('spectrum', {}, { ...awards, spectrum: 1 })).toContain('+375 per set Practice 0/2 +450 per level 1 set this Measure');
    expect(entry('perfect-ring', {}, awards)).toContain('+1,000 per ring Practice 0/1 +1,000 per level 2 of 3 rings this Measure');
    expect(entry('perfect-ring')).not.toContain('rings this Measure');
  });

  it('distinguishes the effective and owned bonuses under mastery Omens', () => {
    const held = { level: 3, effective: 1, tier: 1, suppressed: true };
    const reset = entry('double', held);
    expect(reset).toContain('+55 per line Practice 0/3 Level I this Measure · +165 ×2');
    expect(reset).toContain('Two lines add +110');
    const forgotten = entry('double', { ...held, forgotten: true });
    expect(forgotten).toContain('+0 per line Practice 0/3 Bonus suspended · +165 ×2');
    expect(forgotten).not.toMatch(/Two lines add|per level/);
  });
});
