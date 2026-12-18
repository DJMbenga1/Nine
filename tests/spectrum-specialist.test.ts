import { describe, expect, it } from 'vitest';
import { BOARD_IDS } from '../src/game/board';
import { createRun, forceChallenge, setTarget, standingLineColors } from '../src/game/game';
import type { BoardId, Color } from '../src/game/types';
import { shop } from '../scripts/balance/solver/shop';
import { spectrumOpening, spectrumPriority } from '../scripts/balance/solver/spectrum';
import { apply, fixed, replayMiss, usedDouble } from '../scripts/balance/solver/replay';
import { solve } from '../scripts/balance/solver/search';
import { stone } from './helpers';

function table(colors: Color[], board: BoardId = 'classic') {
  const game = createRun(1, { board, challenges: false, keepsakes: false });
  const deck = colors.map((color, i) => stone({ id: 's' + i, color, intrinsic: 'stone' }));
  return setTarget({ ...game, auspices: [], hand: deck.slice(0, 4), bag: deck.slice(4) }, 100000);
}
const ordinary: Color[] = ['red', 'red', 'red', 'blue', 'blue', 'blue', 'green', 'green', 'green'];
const deterministic = () => 0;

describe('Spectrum specialist', () => {
  it.each(BOARD_IDS)('scores three different colors on %s without a Double Mill', (board) => {
    const s = table(ordinary, board);
    const opening = spectrumOpening(s, deterministic, 0)!;
    expect(opening.steps).toHaveLength(9);
    let before = s;
    for (const step of opening.steps) {
      const r = apply(before, step);
      expect(r.ok).toBe(true);
      expect(usedDouble(before, r)).toBe(false);
      before = r.state;
    }
    expect(new Set(standingLineColors(before).map((item) => item.color))).toEqual(new Set(ordinary));
    expect(before.roundFormationCounts.spectrum).toBe(1);
  });

  it('shares two wilds between three scoring lines with only seven placements', () => {
    const s = table(['prismatic', 'red', 'red', 'prismatic', 'blue', 'green', 'green']);
    const opening = spectrumOpening(s, deterministic, 0)!;
    expect(opening.steps).toHaveLength(7);
    expect(opening.state.roundFormationCounts).toMatchObject({ spectrum: 1, double: 0 });
  });

  it('uses Chalk to close the last line, never as a permanent junction', () => {
    const s = table(ordinary.slice(0, 8));
    expect(spectrumOpening(s, deterministic, 0)).toBeUndefined();
    s.relics = ['chalk'];
    const opening = spectrumOpening(s, deterministic, 0)!;
    expect(opening.steps.at(-1)?.move[0]).toBe('chalk');
    expect(opening.state.roundFormationCounts.spectrum).toBe(1);
  });

  it('needs a real anchor of every color and respects The Unison', () => {
    const noBlue = table(ordinary.map((c) => (c === 'blue' ? 'prismatic' : c)));
    expect(spectrumOpening(noBlue, deterministic, 0)).toBeUndefined();
    const s = table(ordinary);
    const { challenge } = forceChallenge(s, { omens: ['unison'] });
    expect(spectrumOpening({ ...s, challenge }, deterministic, 0)).toBeUndefined();
  });

  it('dyes a spare stone to recover the missing color in the Workshop', () => {
    const s = setTarget(createRun(3, { keepsakes: false }), 0);
    s.money = 10;
    s.shop = {
      services: [{ id: 'dye', sold: false }],
      visit: { restocks: 10, studied: false, served: [] },
      stones: [],
      stock: [],
      mastery: [],
      relics: [],
      engravings: [],
    };
    s.bag = ordinary.map((color, i) => stone({ id: 's' + i, color: color === 'green' ? 'red' : color }));
    const visit = shop(s, deterministic, 0, spectrumPriority);
    const move = visit.steps[0].move;
    expect(move).toEqual(['service', 0, expect.any(String), 'green']);
    expect(s.bag.find((x) => x.id === move[2])?.color).toBe('red');
  });

  it('preserves the best missed route and does not opt into the paired isolation test', () => {
    const seed = 2;
    const x = solve(seed, 1, fixed, 'spectrum');
    if (x.status !== 'unresolved' || !x.nearMiss) throw new Error('Expected a missed route');
    expect(replayMiss(x.nearMiss, x.furthest, x.closest).totalDoubles).toBe(0);
    expect(() => solve(seed, 1, fixed, 'spectrum', true)).toThrow('Isolation requires');
  });
});
