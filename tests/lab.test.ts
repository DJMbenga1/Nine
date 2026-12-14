import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/game/defs';
import { grantRelic, restartRound } from '../src/game/game';
import { POLICIES, runAttempt, runCeiling, runChallengeTrial } from '../scripts/balance/simulate';

// The balance lab (npm run balance) plays through the real rules. These keep its practitioners working as the rules change.
describe('balance lab practitioners', () => {
  it('make a whole Attempt under the balance in play', () => {
    const record = runAttempt(5, { board: 'classic', instrument: 'astrolabe' }, POLICIES['casual-hoarder']);
    expect(record.measures.length).toBeGreaterThan(0);
    expect(record.measures[0].target).toBe(BALANCE.targets[0]);
    for (const measure of record.measures) {
      expect(measure.kept).toBe(measure.score >= measure.target);
      expect(measure.bought).toEqual([]);
    }
    expect(record.kept).toBe(record.won ? 9 : record.measures.length - 1);
  });

  it('play every action of every Measure, and shop between them', () => {
    const record = runCeiling(5, { board: 'classic', instrument: 'astrolabe' }, POLICIES.newcomer);
    expect(record.scores).toHaveLength(9);
    expect(record.targets).toEqual(BALANCE.targets.slice(0, 8).concat(record.targets[8]));
    expect(record.spent.reduce((sum, n) => sum + n, 0)).toBeGreaterThan(0);
    expect(record.scores.every((score) => score > 0)).toBe(true);
  });

  it('grant a relic before Measure I for a relic trial', () => {
    const options = { board: 'classic', instrument: 'astrolabe' } as const;
    const plain = runCeiling(5, options, POLICIES['casual-hoarder'], { arm: 'none', apply: restartRound });
    const timed = runCeiling(5, options, POLICIES['casual-hoarder'], { arm: 'hourglass', apply: (state) => restartRound(grantRelic(state, 'hourglass')) });
    expect(timed.arm).toBe('hourglass');
    expect(plain.scores).toHaveLength(9);
    // Two more actions (HOURGLASS_ACTIONS) from the first Measure on.
    expect(timed.scores[0]).toBeGreaterThan(plain.scores[0]);
  });

  it('branch one Measure under each forced challenge, from the same build and draw', () => {
    const record = runChallengeTrial(5, { board: 'classic', instrument: 'astrolabe' }, POLICIES['casual-hoarder'], {
      3: [
        { arm: 'clear', force: { omens: [], severity: null } },
        { arm: 'short-measure', force: { omens: ['short-measure'] } },
      ],
      9: [
        { arm: 'clear', force: { omens: [], severity: null } },
        { arm: 'hollow', force: { omens: ['hollow'] } },
      ],
    });
    const at = (round: number, arm: string) => record.arms.find((entry) => entry.round === round && entry.arm === arm)!;
    expect(at(3, 'short-measure').given).toBe(at(3, 'clear').given - 3);
    expect(at(9, 'clear').target).toBe(BALANCE.targets[8]);
    expect(at(9, 'hollow').target).toBe(BALANCE.hollowNinthTarget);
  });
});
