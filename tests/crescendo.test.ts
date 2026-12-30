import { describe, expect, it } from 'vitest';
import { LADDER_TOP, MILESTONES, NO_CHAIN, advance, gradeOf, heldLine, slackLine, hitStop, ladderStep, linkGap, milestoneAt, milestoneIndex, resonanceTiming, stepChain } from '../src/crescendo';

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

  it('holds through one quiet action, takes up again on a scoring one, and breaks on a second quiet one', () => {
    let step = stepChain(NO_CHAIN, 3);
    expect(step).toEqual({ chain: { length: 3, held: false }, event: 'grow' });
    step = stepChain(step.chain, 0);
    expect(step).toEqual({ chain: { length: 3, held: true }, event: 'hold' });
    step = stepChain(step.chain, 2);
    expect(step).toEqual({ chain: { length: 5, held: false }, event: 'resume' });
    step = stepChain(step.chain, 0);
    expect(step.event).toBe('hold');
    step = stepChain(step.chain, 0);
    expect(step).toEqual({ chain: NO_CHAIN, event: 'break' });
    expect(stepChain(NO_CHAIN, 0).event).toBe('still');
  });

  it('keeps the earlier rule when holding is turned off', () => {
    expect(stepChain({ length: 4, held: false }, 0, false)).toEqual({ chain: NO_CHAIN, event: 'break' });
  });

  it('agrees with the plain count whenever an action scores', () => {
    let held = NO_CHAIN;
    let plain = 0;
    for (const hits of [1, 2, 1, 3, 1, 1]) {
      held = stepChain(held, hits).chain;
      plain = advance(plain, hits);
      expect(held.length).toBe(plain);
    }
  });

  it('quickens the gaps between links as a chain runs on, never below a floor', () => {
    expect(linkGap(1)).toBe(0);
    for (let chain = 3; chain < 60; chain++) expect(linkGap(chain)).toBeLessThanOrEqual(linkGap(chain - 1));
    expect(linkGap(60)).toBeGreaterThanOrEqual(10);
    // A milestone's freeze is longer than the gap it replaces.
    for (const milestone of MILESTONES) expect(hitStop(milestone.at)).toBeGreaterThan(linkGap(milestone.at));
  });

  it('differentiates its milestones in order', () => {
    MILESTONES.forEach((milestone, index) => expect(milestoneIndex(milestone.at)).toBe(index));
    expect(milestoneIndex(4)).toBe(-1);
  });

  it('explains how to continue a chain and when it ends', () => {
    expect(heldLine(8)).toBe('8 notes · Score next to continue');
    expect(slackLine(8)).toBe('Crescendo ended at 8 notes');
  });
});

describe('resonance timing', () => {
  it('accelerates between accents while keeping later totals readable', () => {
    const times = [0, 1, 2, 3].map(i => resonanceTiming(22 + i, 28, i));
    expect(times.map(t => t.breath)).toEqual([0, 0, 0, 0]);
    expect(times.map(t => t.read)).toEqual([820, 735, 650, 565]);
    expect(resonanceTiming(48, 50, 20).read).toBeGreaterThanOrEqual(460);
  });

  it('makes room for milestones and the final hop even beyond Grand Crescendo', () => {
    expect(resonanceTiming(9, 9, 1).breath).toBe(0);
    expect(resonanceTiming(16, 21, 1).breath).toBeGreaterThan(0);
    expect(resonanceTiming(21, 22, 3).breath).toBe(0);
    expect(resonanceTiming(21, 23, 3).breath).toBe(0);
    expect(resonanceTiming(21, 24, 3).breath).toBeGreaterThan(0);
    const grand = resonanceTiming(21, 21, 6);
    expect(grand.breath).toBeGreaterThan(resonanceTiming(16, 21, 1).breath);
    expect(resonanceTiming(28, 28, 5)).toEqual(grand);
    expect(grand.read).toBeGreaterThan(resonanceTiming(20, 21, 4).read);
  });
});
