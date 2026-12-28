import { describe, expect, it } from 'vitest';
import { completeMillIds } from '../src/game/board';
import {
  altarTargets,
  createRun,
  editMeasure,
  invertWorld,
  moveStone,
  placeStone,
  previewAltar,
  previewInvert,
  previewPlace,
  sacrificeStone,
} from '../src/game/game';
import { completionsOf, emptyProgress, studyBonuses } from '../src/game/mastery';
import { reckon, totalOf } from '../src/reckoning';
import type { ActionResult, ActionScore, GameState, RelicId } from '../src/game/types';
import { stone } from './helpers';

function table(points: number[], ...relics: RelicId[]): GameState {
  const state = createRun(17, { challenges: false, keepsakes: false, instrument: 'automaton' });
  for (const pos of points)
    state.board[pos] = stone({
      id: 'b' + pos,
      color: pos < 8 ? 'red' : pos < 16 ? 'blue' : 'green',
      intrinsic: 'stone',
    });
  const completedMills = completeMillIds(state.board, state.engravings);
  return {
    ...state,
    completedMills,
    scoredLines: completedMills.slice(),
    firstMillScored: completedMills.length > 0,
    hand: [stone({ id: 'hand', intrinsic: 'stone' })],
    auspices: [],
    actions: 10,
    target: 1000000,
    targetExact: '1000000',
    relics,
    relicsAcquired: relics,
    progress: emptyProgress(),
  };
}

function check(state: GameState, preview: ActionScore | null, result: ActionResult, points: bigint) {
  expect(result.ok).toBe(true);
  expect(result.score).toEqual(preview);
  expect(result.score!.exact).toBe(String(points));
  expect(totalOf(reckon(result))).toBe(points);
  expect(BigInt(result.state.scoreExact) - BigInt(state.scoreExact)).toBe(points);
}

describe('Scoring events and formation priority', () => {
  it('awards only Spectrum when the Tablet reuses two standing sides and turns two new ones into place', () => {
    const s = table(
      [0, 1, 2, 4, 5, 6, 8, 9, 10, 16, 17, 18],
      'the-inverted-world',
      'twin-crown',
      'the-twin-cupels',
    );
    s.spectrumAwarded = true;
    s.spectrumMills = [0, 4, 8];
    s.mastery.double = 3;
    s.progress!.breakthroughs.double = 1;
    const r = invertWorld(s);
    check(s, previewInvert(s).score, r, 495n);
    expect(r.score!.achievements).toEqual([{ id: 'spectrum', mills: [2, 6, 10], points: 375 }]);
    expect(r.score!.mills.map((m) => [m.formation, m.total])).toEqual(Array(4).fill(['spectrum', 30]));
    expect(r.score!.double).toBe(false);
    expect(r.state.actions).toBe(s.actions);
    expect(r.state.formationCounts).toMatchObject({ double: 0, spectrum: 1 });
    expect(r.practice?.map((g) => g.id)).toEqual(['spectrum']);
  });

  it('keeps normal Double Mill multipliers on a Tablet turn with no board award', () => {
    const s = table([0, 1, 2, 8, 9, 10], 'the-inverted-world', 'twin-crown');
    const r = invertWorld(s);
    check(s, previewInvert(s).score, r, 680n);
    expect(r.score!.mills.map((m) => m.factor)).toEqual([4, 4]);
    expect(r.practice?.map((g) => g.id)).toEqual(['double']);
  });

  it('replays the Altar line without Restoration, practice, first figure, or direct mill history', () => {
    const s = table(
      [0, 1, 2],
      'the-sacrificial-altar',
      'ouroboros',
      'first-figure',
      'the-ninth-lamp',
      'the-living-board',
    );
    s.mastery.restoration = 3;
    s.progress!.breakthroughs.restoration = 1;
    s.engravings[0] = ['palimpsest'];
    s.lampMills = 8;
    s.memory.lastDirect = ['90'];
    const r = sacrificeStone(s, 0, 0);
    check(s, previewAltar(s, 0, 0), r, 30n);
    expect(r.score!.mills[0]).toMatchObject({ formation: 'simple', reformed: false, factor: 1 });
    expect(completionsOf(r.score)).toEqual([]);
    expect(r.practice).toBeUndefined();
    expect(r.state.memory.firstFigure).toBeUndefined();
    expect(r.state.memory.lastDirect).toEqual(['90']);
    expect(r.state.memory.seen).toEqual(s.memory.seen);
    expect(r.state.memory.replayedLines).toEqual([0]);
    expect(r.state.formationCounts).toEqual(s.formationCounts);
    expect(r.state.totalMills).toBe(s.totalMills);
    expect(r.state.lampMills).toBe(8);
  });

  it('keeps line bonuses on a replay without sending resonance or earning Linked practice', () => {
    const s = table([0, 1, 2, 3, 4], 'the-sacrificial-altar', 'the-golden-chain', 'ouroboric-echo');
    s.mastery.linked = 3;
    s.progress!.breakthroughs.linked = 1;
    const r = sacrificeStone(s, 0, 0);
    check(s, previewAltar(s, 0, 0), r, 1080n);
    expect(r.score!.mills[0]).toMatchObject({ formation: 'linked', reformed: false, raw: 180, factor: 6 });
    expect(r.score!.resonance).toEqual([]);
    expect(r.practice).toBeUndefined();
  });

  it('respects the once-per-line Omen after replaying a previously unpaid mill', () => {
    const s = editMeasure(table([0, 1, 2], 'the-sacrificial-altar', 'the-sacrificial-altar'), (measure) => ({
      ...measure,
      omens: ['broken-serpent'],
    }));
    s.scoredLines = [];
    s.hand.push(stone({ id: 'gift' }));
    const r = sacrificeStone(s, 0, 0);
    check(s, previewAltar(s, 0, 0), r, 30n);
    expect(altarTargets(r.state, 1)).toEqual([]);
    const next = moveStone(moveStone(r.state, 1, 9).state, 9, 1);
    expect(next.score!.suppressed).toEqual([0]);
    expect(next.score!.mills).toEqual([]);
  });

  it('remembers a first Altar replay for inscriptions without turning a later completion into Restoration', () => {
    const s = table([0, 1, 2], 'the-sacrificial-altar');
    s.scoredLines = [];
    s.board[0]!.type = 'sapphire';
    s.board[2]!.type = 'ruby';
    const r = sacrificeStone(s, 0, 0);
    check(s, previewAltar(s, 0, 0), r, 55n);
    expect(r.state.scoredLines).toEqual([]);
    expect(r.state.board[2]!.baseValue).toBe(20);
    const next = moveStone(moveStone(r.state, 1, 9).state, 9, 1);
    expect(next.score!.mills[0]).toMatchObject({ formation: 'simple', total: 40 });
  });
});

describe('The Ninth Bell on the last action', () => {
  it('does not multiply an earlier score even when the final action scores nothing', () => {
    const s = table([0, 1], 'the-ninth-bell');
    s.actions = 2;
    s.mastery.simple = 2;
    const r = placeStone(s, 0, 2);
    check(s, previewPlace(s, 0, 2), r, 60n);
    const last = moveStone(r.state, 1, 9);
    expect(last.ok).toBe(true);
    expect(last.state.scoreExact).toBe('60');
    expect(last.state.memory.bell).toBe(false);
  });

  it('multiplies the whole subtotal of each Double Mill arm with its breakthrough once', () => {
    const s = table([0, 1, 3, 4], 'the-ninth-bell');
    s.mastery.double = 3;
    s.progress!.breakthroughs.double = 1;
    s.actions = 1;
    const r = placeStone(s, 0, 2);
    check(s, previewPlace(s, 0, 2), r, 3040n);
    expect(r.score!.mills.map((m) => [m.raw, m.factor, m.total])).toEqual([
      [195, 8, 1560],
      [185, 8, 1480],
    ]);
  });

  it('multiplies the stone score and leaves the Reflection award to its own breakthrough', () => {
    const s = table([0, 1, 2, 4, 5], 'the-ninth-bell');
    s.mastery.reflection = 3;
    s.progress!.breakthroughs.reflection = 1;
    s.actions = 1;
    const r = placeStone(s, 0, 6);
    check(s, previewPlace(s, 0, 6), r, 2640n);
    expect(r.score!.mills[0].total).toBe(240);
    expect(r.score!.achievements[0].points).toBe(2400);
  });
});

it('shows the exact study gain even when both Perfect Ring awards exceed the safe integer limit', () => {
  const bonus = studyBonuses('perfect-ring', 3, 4, 1, 42);
  const awards = [3, 4].map((level) => {
    const s = table([0, 1, 2, 3, 4, 5, 6], ...Array(42).fill('the-rosetta-stone'));
    s.mastery['perfect-ring'] = level;
    s.progress!.breakthroughs['perfect-ring'] = 1;
    const r = placeStone(s, 0, 7);
    const award = BigInt(level * 2000) << 42n;
    const resonance = r.score!.resonance.reduce((sum, pulse) => sum + BigInt(pulse.points), 0n);
    check(s, previewPlace(s, 0, 7), r, award + 80n + resonance);
    return BigInt(r.score!.achievements[0].exact!);
  });
  expect([bonus.from, bonus.to]).toEqual(awards);
  expect(bonus.to - bonus.from).toBe(8796093022208000n);
});
