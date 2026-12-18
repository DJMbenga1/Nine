import { describe, expect, it } from 'vitest';
import { emptyBoard } from '../src/game/board';
import {
  createRun,
  moveStone,
  placeStone,
  previewMove,
  previewPlace,
  upgradeStone,
} from '../src/game/game';
import { evaluateTransition } from '../src/game/scoring';
import type { RelicId, Stone } from '../src/game/types';
import { arrange, asOrdinary, colorsBySize, stone } from './helpers';

function line(entries: [number, Stone][], patch: Partial<Parameters<typeof evaluateTransition>[0]> = {}) {
  const board = emptyBoard();
  for (const [pos, entry] of entries) board[pos] = entry;
  return evaluateTransition({
    board,
    previousCompleted: [],
    scoredLines: [],
    relics: [],
    millUpgrade: 0,
    firstMillScored: false,
    action: 'place',
    movedStoneId: null,
    ...patch,
  });
}

describe('scoring', () => {
  it('scores an ordinary mill as 30 and ignores a mixed line', () => {
    const red = (id: string): Stone => stone({ id, color: 'red' });
    const scored = line([
      [0, red('a')],
      [1, red('b')],
      [2, red('c')],
    ]);
    expect(scored.points).toBe(30);
    expect(scored.mills).toHaveLength(1);
    expect(scored.double).toBe(false);

    const mixed = line([
      [0, red('a')],
      [1, stone({ id: 'b', color: 'blue' })],
      [2, red('c')],
    ]);
    expect(mixed.points).toBe(0);
    expect(mixed.mills).toHaveLength(0);
  });

  it('lets one wild finish a color and refuses three wilds', () => {
    const scored = line([
      [0, stone({ id: 'w', type: 'prism', color: 'blue' })],
      [1, stone({ id: 'a', color: 'green' })],
      [2, stone({ id: 'b', color: 'green' })],
    ]);
    expect(scored.mills[0]?.color).toBe('green');
    expect(scored.points).toBe(30);

    const wilds = line([
      [0, stone({ id: 'w1', type: 'prism' })],
      [1, stone({ id: 'w2', type: 'prism' })],
      [2, stone({ id: 'w3', type: 'prism' })],
    ]);
    expect(wilds.points).toBe(0);
  });

  it('scores both mills of a corner, counting the shared stone twice', () => {
    const red = (id: string, type: Stone['type'] = 'ordinary'): Stone =>
      stone({ id, color: 'red', type });
    const scored = line([
      [0, red('shared', 'crown')],
      [1, red('a')],
      [2, red('b')],
      [6, red('c')],
      [7, red('d')],
    ]);
    expect(scored.double).toBe(true);
    // Each line: the Sovereign 10 ×4 = 40, plus 10 + 10, plus the level-1 Double Mill 68 = 128.
    expect(scored.mills.map((mill) => mill.total).sort()).toEqual([128, 128]);
    expect(scored.points).toBe(256);
    const crownParts = scored.mills.flatMap((mill) => mill.parts.filter((part) => part.stoneId === 'shared'));
    expect(crownParts).toHaveLength(2);
    expect(crownParts.every((part) => part.amount === 40)).toBe(true);
  });

  it('quadruples a Sovereign stone that sits in only one of the two mills', () => {
    const red = (id: string, type: Stone['type'] = 'ordinary'): Stone =>
      stone({ id, color: 'red', type });
    const scored = line([
      [0, red('corner')],
      [1, red('crown', 'crown')],
      [2, red('b')],
      [6, red('c')],
      [7, red('d')],
    ]);
    // Its own line: 10 + 40 (Sovereign ×4) + 10 + Double 68 = 128; the other: 30 + Double 68 = 98.
    expect(scored.mills.find((mill) => mill.millId === 0)?.total).toBe(128);
    expect(scored.mills.find((mill) => mill.millId === 3)?.total).toBe(98);
    expect(scored.points).toBe(226);
  });

  it('pays mercury only when that stone moved into the mill', () => {
    const moved = line(
      [
        [0, stone({ id: 'm', type: 'mercury' })],
        [1, stone({ id: 'a' })],
        [2, stone({ id: 'b' })],
      ],
      { action: 'move', movedStoneId: 'm' },
    );
    expect(moved.points).toBe(70);
    expect(moved.mills[0]?.flats).toEqual([]);
    expect(moved.mills[0]?.parts.find((part) => part.stoneId === 'm')?.amount).toBe(50);

    const placed = line(
      [
        [0, stone({ id: 'm', type: 'mercury' })],
        [1, stone({ id: 'a' })],
        [2, stone({ id: 'b' })],
      ],
      { action: 'place', movedStoneId: null },
    );
    expect(placed.points).toBe(30);

    const otherMoved = line(
      [
        [0, stone({ id: 'm', type: 'mercury' })],
        [1, stone({ id: 'a' })],
        [2, stone({ id: 'b' })],
      ],
      { action: 'move', movedStoneId: 'a' },
    );
    expect(otherMoved.points).toBe(30);
    expect(otherMoved.mills[0]?.parts.find((part) => part.stoneId === 'm')?.amount).toBe(10);
  });

  it('stacks movement, mercury, traveler, and relic multipliers', () => {
    const stacked = line(
      [
        [0, stone({ id: 'm', type: 'mercury' })],
        [1, stone({ id: 'a' })],
        [2, stone({ id: 'b' })],
      ],
      { action: 'move', movedStoneId: 'm', relics: ['traveler', 'ouroboros'], scoredLines: [0] },
    );
    // (10 + 80) + 10 + 10, plus The Wanderer's Staff 30 and the level-1 Restoration 15 = 155, then Ouroboros ×2.
    expect(stacked.mills[0]?.raw).toBe(155);
    expect(stacked.mills[0]?.factor).toBe(2);
    expect(stacked.points).toBe(310);
    expect(stacked.mills[0]?.multipliers.map((mult) => mult.label)).toEqual(['Ouroboros']);

    // Brotherhood needs a shared inscription: all three stones carry Ruby, which adds nothing here.
    const engine = line(
      [
        [0, stone({ id: 'a', type: 'ruby' })],
        [1, stone({ id: 'b', type: 'ruby' })],
        [2, stone({ id: 'c', type: 'ruby' })],
      ],
      {
        action: 'move',
        movedStoneId: 'a',
        relics: ['brotherhood', 'empty-throne', 'ouroboros', 'master-mason'],
        scoredLines: [0],
      },
    );
    // 30 + restoration 15 = 45, then Ouroboros ×2, Brotherhood ×3, and Empty Throne ×3.
    expect(engine.mills[0]?.raw).toBe(45);
    expect(engine.mills[0]?.factor).toBe(18);
    expect(engine.points).toBe(810);
    expect(engine.mills[0]?.multipliers.map((mult) => mult.factor)).toEqual([2, 3, 3]);
  });

  it('pays emerald for each empty neighbor after the action', () => {
    const scored = line([
      [8, stone({ id: 'a' })],
      [9, stone({ id: 'e', type: 'emerald' })],
      [10, stone({ id: 'b' })],
    ]);
    // Middle north midpoint touches two mill-mates plus the outer and inner files: 10 + 12 + 2 × 12.
    expect(scored.mills[0]?.parts.find((part) => part.stoneId === 'e')?.amount).toBe(46);
    expect(scored.points).toBe(66);
  });

  it('pays sapphire only the first time a line scores', () => {
    const stones: [number, Stone][] = [
      [0, stone({ id: 'a', type: 'sapphire' })],
      [1, stone({ id: 'b', type: 'sapphire' })],
      [2, stone({ id: 'c', type: 'sapphire' })],
    ];
    // Each Sapphire 10 + 25 on the line's first score.
    expect(line(stones).points).toBe(105);
    // Again: no Sapphire, 30 plus the level-1 Restoration 15.
    const again = line(stones, { scoredLines: [0] });
    expect(again.points).toBe(45);
    expect(again.mills[0]?.reformed).toBe(true);
  });

  it('caps Sapphire per copy and reads the mastery of the formation just scored', () => {
    const stones: [number, Stone][] = [
      [0, stone({ id: 'a', type: 'sapphire', enhancements: ['sapphire'] })],
      [1, stone({ id: 'b' })], [2, stone({ id: 'c' })],
    ];
    const host = (simple: number) => line(stones, { mastery: { simple, linked: 12 } }).mills[0].parts[0];
    expect(host(1).amount).toBe(60);
    expect(host(3).amount).toBe(100);
    expect(host(6).amount).toBe(160);
    expect(host(12).amount).toBe(160);
  });

  it('pays Mercury at the restored rate only on the reformed arm of a Double', () => {
    const score = line([
      [0, stone({ id: 'm', type: 'mercury' })],
      ...[1, 2, 6, 7].map((p): [number, Stone] => [p, stone({ id: String(p) })]),
    ], { action: 'move', movedStoneId: 'm', scoredLines: [0] });
    expect(score.double).toBe(true);
    expect(score.mills.map(m => m.parts.find(p => p.stoneId === 'm')?.amount)).toEqual([90, 50]);
  });

  it('applies relic flats and the formation bonus before multipliers', () => {
    const stones: [number, Stone][] = [
      [0, stone({ id: 'a' })],
      [1, stone({ id: 'b' })],
      [2, stone({ id: 'c' })],
    ];
    // The Mason's Mark grows the middle stone after the mill scores.
    const mason = line(stones, { relics: ['master-mason'], millUpgrade: 20 });
    expect(mason.points).toBe(50);

    const odd = line(stones, {
      relics: ['ouroboros', 'architects-seal'],
      scoredLines: [0],
    });
    // Reformed 30, plus 45 for the one distinct line already scored, plus restoration 15, times 2.
    expect(odd.points).toBe(180);
    expect(odd.mills[0]?.raw).toBe(90);
  });

  it('stacks mill multipliers and lets opening move triple the first mill', () => {
    const stones: [number, Stone][] = [
      [0, stone({ id: 'shared', type: 'crown' })],
      [1, stone({ id: 'a' })],
      [2, stone({ id: 'b' })],
      [6, stone({ id: 'c' })],
      [7, stone({ id: 'd' })],
    ];
    // Each line 128 (see the corner above), Twin Crown ×4 and Empty Throne ×3.
    const stacked = line(stones, { relics: ['twin-crown', 'empty-throne'] });
    expect(stacked.mills.every((mill) => mill.factor === 12)).toBe(true);
    expect(stacked.points).toBe(3072);

    const first = line(
      [
        [0, stone({ id: 'a' })],
        [1, stone({ id: 'b' })],
        [2, stone({ id: 'c' })],
      ],
      { relics: ['opening-move', 'twin-crown'] },
    );
    expect(first.mills[0]?.multipliers.map((mult) => mult.label)).toEqual(['The First Ember']);
    expect(first.mills[0]?.factor).toBe(3);
    expect(first.points).toBe(90);
    expect(first.relics).toContain('opening-move');

    const later = line(
      [
        [0, stone({ id: 'a' })],
        [1, stone({ id: 'b' })],
        [2, stone({ id: 'c' })],
      ],
      { relics: ['opening-move'], firstMillScored: true },
    );
    expect(later.mills[0]?.multipliers).toEqual([]);
    expect(later.relics).not.toContain('opening-move');
    expect(later.points).toBe(30);
  });

  it('scores brotherhood, communion, traveler, and alchemist on their own terms', () => {
    const same = line(
      [
        [0, stone({ id: 'a', type: 'ruby' })],
        [1, stone({ id: 'b', type: 'ruby' })],
        [2, stone({ id: 'c', type: 'ruby' })],
      ],
      { relics: ['brotherhood'] },
    );
    expect(same.mills[0]?.multipliers).toEqual([{ label: 'Brotherhood', factor: 3, relic: 'brotherhood' }]);
    expect(same.points).toBe(90);

    // Three uncut stones share no inscription.
    const uncut = line(
      [
        [0, stone({ id: 'a' })],
        [1, stone({ id: 'b' })],
        [2, stone({ id: 'c' })],
      ],
      { relics: ['brotherhood'] },
    );
    expect(uncut.points).toBe(30);
    expect(uncut.relics).not.toContain('brotherhood');

    // A cut the third stone lacks breaks the bond, even when the other two share it.
    const partial = line(
      [
        [0, stone({ id: 'a', type: 'ruby' })],
        [1, stone({ id: 'b', type: 'ruby' })],
        [2, stone({ id: 'c', type: 'golden' })],
      ],
      { relics: ['brotherhood'] },
    );
    expect(partial.relics).not.toContain('brotherhood');

    const mixedTypes = line(
      [
        [0, stone({ id: 'a', type: 'ruby' })],
        [1, stone({ id: 'b', type: 'golden' })],
        [2, stone({ id: 'c', type: 'ordinary' })],
      ],
      { relics: ['brotherhood', 'communion'] },
    );
    expect(mixedTypes.points).toBe(60);
    expect(mixedTypes.relics).toContain('communion');
    expect(mixedTypes.relics).not.toContain('brotherhood');

    const walked = line(
      [
        [0, stone({ id: 'a' })],
        [1, stone({ id: 'b' })],
        [2, stone({ id: 'c' })],
      ],
      { relics: ['traveler'], action: 'move', movedStoneId: 'a' },
    );
    expect(walked.points).toBe(60);
    expect(walked.mills[0]?.flats.map((flat) => flat.amount)).toEqual([30]);
    const placed = line(
      [
        [0, stone({ id: 'a' })],
        [1, stone({ id: 'b' })],
        [2, stone({ id: 'c' })],
      ],
      { relics: ['traveler'], action: 'place' },
    );
    expect(placed.points).toBe(30);

    const eyed = line(
      [
        [0, stone({ id: 'w', type: 'prism' })],
        [1, stone({ id: 'a', color: 'blue' })],
        [2, stone({ id: 'b', color: 'blue' })],
      ],
      { relics: ['alchemists-eye'] },
    );
    // A line with a wild stone in it scores ×2 whole.
    expect(eyed.mills[0]?.multipliers).toEqual([{ label: "Alchemist's Eye", factor: 2, relic: 'alchemists-eye' }]);
    expect(eyed.points).toBe(60);
    const tame = line(
      [
        [0, stone({ id: 'a', color: 'blue' })],
        [1, stone({ id: 'b', color: 'blue' })],
        [2, stone({ id: 'c', color: 'blue' })],
      ],
      { relics: ['alchemists-eye'] },
    );
    expect(tame.points).toBe(30);
    expect(tame.relics).not.toContain('alchemists-eye');
  });

  it('awards golden coins without adding them to the score, and pays merchant coins only as interest', () => {
    const scored = line(
      [
        [0, stone({ id: 'g', type: 'golden' })],
        [1, stone({ id: 'a' })],
        [2, stone({ id: 'b' })],
        [6, stone({ id: 'c' })],
        [7, stone({ id: 'd' })],
      ],
      { relics: ['merchants-coin'] },
    );
    // Each line 30 + Double Mill 68; the coins stay out of it.
    expect(scored.points).toBe(196);
    expect(scored.money.filter((gain) => gain.stoneId === 'g')).toHaveLength(2);
    // The Faithful Obol no longer pays for a line, not even the Measure's first.
    expect(scored.money.filter((gain) => gain.relic === 'merchants-coin')).toEqual([]);
    expect(scored.relics).not.toContain('merchants-coin');

    // Nor for a new line after another has scored this Measure.
    const second = line(
      [
        [0, stone({ id: 'a' })],
        [1, stone({ id: 'b' })],
        [2, stone({ id: 'c' })],
      ],
      { relics: ['merchants-coin'], scoredLines: [5] },
    );
    expect(second.mills[0]?.reformed).toBe(false);
    expect(second.money).toEqual([]);
    expect(second.relics).not.toContain('merchants-coin');

    const reformed = line(
      [
        [0, stone({ id: 'g', type: 'golden' })],
        [1, stone({ id: 'a' })],
        [2, stone({ id: 'b' })],
      ],
      { relics: ['merchants-coin'], scoredLines: [0] },
    );
    expect(reformed.money.filter((gain) => gain.relic === 'merchants-coin')).toHaveLength(0);
    expect(reformed.money.filter((gain) => gain.stoneId === 'g')).toHaveLength(1);

    // It pays when the Measure is kept: $1 for every $5 held, up to $4.
    const keep = (money: number, relics: RelicId[]) => {
      let state = asOrdinary(createRun(3));
      const reds = colorsBySize(state)[0].ids;
      state = arrange(state, { hand: [reds[2]], board: { 0: reds[0], 1: reds[1] }, target: 20, money, relics });
      const kept = placeStone(state, 0, 2).state;
      expect(kept.phase).toBe('shop');
      return kept;
    };
    const interest = (money: number) => keep(money, ['merchants-coin']).money - keep(money, []).money;
    expect(interest(4)).toBe(0);
    expect(interest(13)).toBe(2);
    expect(interest(40)).toBe(4);
    expect(keep(13, ['merchants-coin']).lastMeasure?.interest).toBe(2);
    expect(keep(13, []).lastMeasure?.interest).toBeUndefined();
  });

  it('raises ruby after both mills have used the previous base value', () => {
    const scored = line([
      [0, stone({ id: 'gem', type: 'ruby', baseValue: 14 })],
      [1, stone({ id: 'a' })],
      [2, stone({ id: 'b' })],
      [6, stone({ id: 'c' })],
      [7, stone({ id: 'd' })],
    ]);
    // Both lines read the base 14: 14 + 10 + 10 + Double 68. Growth then adds 6 for each line.
    expect(scored.mills.every((mill) => mill.total === 102)).toBe(true);
    expect(scored.rubyGains).toEqual([{ stoneId: 'gem', amount: 12 }]);
  });

  it('gives simultaneous mills the same architect bonus and withholds empty throne past five stones', () => {
    const red = (id: string, type: Stone['type'] = 'ordinary'): Stone =>
      stone({ id, color: 'red', type });
    const both = line(
      [
        [0, red('shared', 'crown')],
        [1, red('a')],
        [2, red('b')],
        [6, red('c')],
        [7, red('d')],
      ],
      { relics: ['architects-seal'], scoredLines: [4] },
    );
    // Each line: 128 (see the corner above) + The Natal Chart 45 for the one line already scored.
    expect(both.mills.every((mill) => mill.flats.some((flat) => flat.relic === 'architects-seal' && flat.amount === 45))).toBe(true);
    expect(both.points).toBe(346);

    const crowded = line(
      [
        [0, red('shared', 'crown')],
        [1, red('a')],
        [2, red('b')],
        [4, red('extra')],
        [6, red('c')],
        [7, red('d')],
      ],
      { relics: ['empty-throne'] },
    );
    expect(crowded.points).toBe(256);

    const sparse = line(
      [
        [0, red('shared', 'crown')],
        [1, red('a')],
        [2, red('b')],
        [6, red('c')],
        [7, red('d')],
      ],
      { relics: ['empty-throne'] },
    );
    // Empty Throne ×3 on each line of 128.
    expect(sparse.points).toBe(768);
  });

  it('matches previews to the action, including a reform', () => {
    let state = asOrdinary(createRun(7));
    const reds = colorsBySize(state)[0].ids;
    state = upgradeStone(state, reds[0], 'ruby');
    state = arrange(state, {
      hand: [reds[0], reds[1], reds[2], reds[3]],
      target: 500,
      relics: ['ouroboros'],
    });

    const preview = previewPlace(state, 0, 0);
    const placed = placeStone(state, 0, 0);
    expect(preview?.points).toBe(0);
    expect(placed.score?.points).toBe(0);
    expect(placed.state.actions).toBe(state.actions - 1);

    const second = placeStone(placed.state, placed.state.hand.findIndex((entry) => entry.id === reds[1]), 1);
    const thirdIndex = second.state.hand.findIndex((entry) => entry.id === reds[2]);
    const thirdPreview = previewPlace(second.state, thirdIndex, 2);
    const third = placeStone(second.state, thirdIndex, 2);
    expect(thirdPreview?.points).toBe(third.score?.points);
    expect(third.state.score).toBe(30);
    expect(third.state.board.find((entry) => entry?.id === reds[0])?.baseValue).toBe(16);

    const away = previewMove(third.state, 2, 3);
    const moved = moveStone(third.state, 2, 3);
    expect(away?.points ?? 0).toBe(0);
    expect(moved.score?.points).toBe(0);
    expect(moved.state.completedMills).not.toContain(0);

    const backPreview = previewMove(moved.state, 3, 2);
    const back = moveStone(moved.state, 3, 2);
    // 16 + 10 + 10 + Restoration 15 = 51, then Ouroboros ×2.
    expect(backPreview?.points).toBe(102);
    expect(back.score?.points).toBe(102);
    expect(back.state.score).toBe(132);
    expect(back.state.board.find((entry) => entry?.id === reds[0])?.baseValue).toBe(22);
    expect(back.score?.mills[0]?.reformed).toBe(true);
  });

  it('does not score a mill that is already standing', () => {
    let state = createRun(3);
    const reds = colorsBySize(state)[0].ids;
    state = arrange(state, {
      hand: [reds[3]],
      board: { 0: reds[0], 1: reds[1], 2: reds[2] },
      target: 500,
    });
    expect(state.completedMills).toContain(0);
    const placed = placeStone(state, 0, 4);
    expect(placed.score?.points).toBe(0);
    expect(placed.state.score).toBe(0);
    expect(placed.state.actions).toBe(state.actions - 1);
  });
});
