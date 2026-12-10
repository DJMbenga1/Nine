import { describe, expect, it } from 'vitest';
import { LADDER_TOP, MILESTONES, advance, gradeOf, hitStop, ladderStep, milestoneAt } from '../src/crescendo';

describe('crescendo chain', () => {
  it('grows by every mill that connects and breaks on an action that scores nothing', () => {
    let chain = 0;
    chain = advance(chain, 1);
    chain = advance(chain, 2);
    expect(chain).toBe(3);
    expect(advance(chain, 0)).toBe(0);
  });

  it('climbs the pentatonic ladder one step per link, then holds at the top', () => {
    const steps = Array.from({ length: LADDER_TOP + 1 }, (_, i) => ladderStep(i + 1));
    expect(steps.slice(0, 6)).toEqual([0, 2, 4, 7, 9, 12]);
    for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeGreaterThan(steps[i - 1]);
    expect(ladderStep(LADDER_TOP + 1)).toBe(36);
    expect(ladderStep(LADDER_TOP + 9)).toBe(36);
  });

  it('names each milestone once and grades the celebration', () => {
    for (const milestone of MILESTONES) expect(milestoneAt(milestone.at)).toBe(milestone.name);
    expect(milestoneAt(4)).toBeNull();
    expect(gradeOf(1)).toBe(0);
    expect(gradeOf(2)).toBe(1);
    expect(gradeOf(5)).toBe(2);
    expect(gradeOf(12)).toBe(4);
    expect(gradeOf(40)).toBe(5);
  });

  it('only freezes the frame for chains worth freezing for', () => {
    expect(hitStop(2)).toBe(0);
    expect(hitStop(3)).toBeGreaterThan(0);
    expect(hitStop(50)).toBeLessThanOrEqual(130);
  });
});
