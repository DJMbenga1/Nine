import { describe, expect, it } from 'vitest';
import { emptyBoard, emptyEngravings, MILLS } from '../src/game/board';
import { createRun, grantEngraving, placeStone, previewPlace, setTarget } from '../src/game/game';
import { suppressionOf } from '../src/game/omens';
import { evaluateTransition, type ScoreQuery } from '../src/game/scoring';
import { reckon, totalOf } from '../src/reckoning';
import { asOrdinary, stone } from './helpers';

function spectrum(): ScoreQuery {
  const board = emptyBoard();
  for (const [i, color] of (['red', 'blue', 'green'] as const).entries()) {
    for (const pos of MILLS[i * 4]) board[pos] = stone({ id: 'p' + pos, color });
  }
  return {
    board, previousCompleted: [0, 4], scoredLines: [], reflectionAwarded: true,
    firstMillScored: true, action: 'place', placedStoneId: 'p18', movedStoneId: null,
    relics: ['three-principles'], millUpgrade: 0,
  };
}

describe('Paracelsus’s Three Principles', () => {
  it('replays one mill per color after Spectrum without adding fresh formations or resonance', () => {
    const q = spectrum();
    const score = evaluateTransition(q);
    expect(score.achievements).toEqual([{ id: 'spectrum', mills: [0, 4, 8], points: 375 }]);
    expect(score.principles?.map(m => m.color)).toEqual(['red', 'blue', 'green']);
    expect(score.points).toBe(90 + 375 + 90);
    expect(score.mills).toHaveLength(1);
    expect(score.double).toBe(false);
    expect(score.resonance).toEqual([]);
    expect(evaluateTransition({ ...q, spectrumAwarded: true }).points).toBe(30);
    expect(evaluateTransition({ ...q, previousCompleted: [0, 4, 8] }).principles).toBeUndefined();
  });

  it('ranks the last direct scores exactly and breaks ties by line id', () => {
    const q = spectrum();
    const board = q.board.slice();
    for (const pos of MILLS[2]) board[pos] = stone({ id: 'p' + pos, color: 'red' });
    const choose = (lastDirect: string[]) => evaluateTransition({
      ...q, board, previousCompleted: [0, 2, 4], lastDirect,
    }).principles?.map(m => m.millId);
    expect(choose(['9007199254740992', '', '9007199254740993'])).toEqual([2, 4, 8]);
    expect(choose(['400', '', '400'])).toEqual([0, 4, 8]);
    expect(evaluateTransition({ ...q, previousCompleted: [4, 8] }).aftermath.lastDirect?.[0]).toBe('90');
  });

  it('respects silenced relics, blocked Spectrum, direct-score limits and retrigger bans', () => {
    for (const id of ['hollow', 'unison', 'broken-serpent', 'extinguished'] as const) {
      const score = evaluateTransition({ ...spectrum(), challenge: { suppression: suppressionOf([id]) } });
      expect(score.principles, id).toBeUndefined();
      expect(score.relics).not.toContain('three-principles');
      expect(score.achievements.some(a => a.id === 'spectrum')).toBe(id !== 'unison');
    }
  });

  it('keeps spent Moonstone charges out of the replay and burns each Ember only once', () => {
    const q = spectrum();
    const board = q.board.slice();
    board[16]!.intrinsic = 'moonstone';
    board[18]!.intrinsic = 'ember';
    const score = evaluateTransition({ ...q, board, moon: { p16: 2 } });
    expect(score.mills[0].total).toBe(440);
    expect(score.principles?.[2].total).toBe(50);
    expect(score.aftermath.moonSpent).toEqual(['p16']);
    expect(score.removed).toEqual(['p18']);
  });

  it('leaves the charges of an older Spectrum stone intact through the replay', () => {
    const q = spectrum();
    q.board[0]!.intrinsic = 'moonstone';
    const result = evaluateTransition({ ...q, moon: { p0: 2 } });
    expect(result.mills[0].total).toBe(90);
    expect(result.principles?.[0].total).toBe(30);
    expect(result.aftermath.moonSpent).toBeUndefined();
  });

  it('replays a new line without paying for its discovery again', () => {
    const game = setTarget(asOrdinary(createRun(31, { challenges: false, keepsakes: false })), 999999);
    game.auspices = [];
    game.relics = ['three-principles', 'three-principles', 'compound-interest'];
    game.board = spectrum().board.slice();
    game.board[18] = null;
    game.hand[0] = stone({ id: 'p18', color: 'green', type: 'sapphire', enhancements: ['sapphire'], intrinsic: 'gold' });
    game.engravings[18] = ['discovery', 'discovery'];
    game.firstMillScored = true;
    game.completedMills = game.scoredLines = [0, 4];

    const preview = previewPlace(game, 0, 18);
    const result = placeStone(game, 0, 18);
    const score = result.score!;
    expect(score).toEqual(preview);
    // Three lines at +20 twice. Only the original mill also earns two +25s.
    const host = (mill: typeof score.mills[number]) => mill.parts.find(p => p.position === 18)?.amount;
    expect(host(score.mills[0])).toBe(180);
    expect(score.principles?.filter(m => m.color === 'green').map(host)).toEqual([130, 130]);
    expect(score.money.filter(g => g.source === 'Discovery').map(g => g.amount)).toEqual([4]);
    expect(score.money.filter(g => g.source === 'Gold').map(g => g.amount)).toEqual([3, 1, 1]);
    expect(result.state.money - game.money).toBe(9);
    expect(result.state.relicGrowth?.['compound-interest']).toBeUndefined();
    expect(result.state.scoredLines).toEqual([0, 4, 8]);
    expect(totalOf(reckon(result))).toBe(BigInt(score.exact));
  });

  it('pays The Orchard on the direct green mill while Coffer pays on every replay', () => {
    const marks = emptyEngravings();
    marks[17] = ['orchard', 'orchard', 'gilded'];
    const score = evaluateTransition({ ...spectrum(), engravings: marks, relics: ['three-principles', 'three-principles'] });
    expect(score.money.filter(g => g.source === 'Coffer').map(g => g.amount)).toEqual([2, 2, 2]);
    expect(score.money.filter(g => g.source === 'The Orchard').map(g => g.amount)).toEqual([6]);
    expect(score.orchardGains?.map(g => g.amount)).toEqual([30, 30, 30]);
  });

  it('does not retroactively pay Discovery on the first scoring action', () => {
    const q = spectrum();
    const marks = emptyEngravings();
    marks[18].push('discovery');
    const score = evaluateTransition({ ...q, firstMillScored: false, engravings: marks });
    expect(score.principles).toHaveLength(3);
    expect(score.money.filter(g => g.source === 'Discovery')).toEqual([]);
  });

  it('uses mill colors, including wilds, and excludes a multicolored Trinity', () => {
    const q = spectrum();
    const board = q.board.slice();
    board[17] = stone({ id: 'wild', color: 'prismatic' });
    expect(evaluateTransition({ ...q, board }).principles).toHaveLength(3);
    board[17] = stone({ id: 'red', color: 'red' });
    board[18] = stone({ id: 'blue', color: 'blue' });
    const mixed = evaluateTransition({ ...q, board, relics: ['trinity', 'three-principles'] });
    expect(mixed.mills[0].color).toBe('trinity');
    expect(mixed.principles).toBeUndefined();
  });

  it('replays Gold and Pearl, spends Echo and the Censer once, and shows exactly the forecast points', () => {
    const s = grantEngraving(setTarget(asOrdinary(createRun(31, { challenges: false, keepsakes: false })), 999999), 18, 'echo');
    s.auspices = [];
    s.relics = ['three-principles', 'threefold-pact', 'the-censer'];
    s.memory.censer = 50;
    s.board = spectrum().board.slice();
    s.board[0]!.intrinsic = 'ruby';
    s.board[8]!.intrinsic = 'malachite';
    s.board[18] = null;
    s.hand[0] = stone({ id: 'p18', color: 'green', intrinsic: 'gold' });
    s.completedMills = [0, 4];
    s.money = 4;
    const preview = previewPlace(s, 0, 18);
    const result = placeStone(s, 0, 18);
    expect(result.score).toEqual(preview);
    expect(result.score!.principles?.every(m => m.parts.length === 3)).toBe(true);
    expect(result.score!.principles?.some(m => m.flats.some(f => f.relic === 'the-censer'))).toBe(false);
    expect(result.state.money).toBe(4 + 3 + 2 + 1);
    expect(result.state.board[0]?.baseValue).toBe(30);
    expect(result.state.spectrumAwarded).toBe(true);
    expect(result.practice?.map(x => x.id)).toEqual(['spectrum']);
    expect(result.investment!.invest(['p8'])!.state.board[8]?.baseValue).toBe(20);
    const beats = reckon(result);
    const replays = beats.filter(b => b.kind === 'mill' && b.relics.includes('three-principles'));
    expect(replays).toHaveLength(3);
    expect(beats.indexOf(replays[0])).toBeGreaterThan(beats.findIndex(b => b.kind === 'formation' && b.id === 'spectrum'));
    expect(totalOf(beats)).toBe(BigInt(result.score!.exact!));
  });
});
