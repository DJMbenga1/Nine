import { describe, expect, it } from 'vitest';
import { allStones, createRun, editMeasure, leaveShop, placeStone, previewPlace, setTarget } from '../src/game/game';
import { forecastReturningNote, reckon, totalOf } from '../src/reckoning';
import { arrange, asOrdinary } from './helpers';

// 0–1–2 stands before 2–3–4 sends resonance back to it. The stone at 0
// is replayed without standing in the new direct mill. Neighbors 1 and 7 stay.
function setup() {
  const start = asOrdinary(createRun(137, { challenges: false, keepsakes: false }));
  const [host, near, joint, side, played, other] = allStones(start);
  for (const s of [host, near, joint, side, played]) s.color = 'red';
  other.color = 'blue';
  host.baseValue = 40;
  host.type = 'unstable';
  return arrange(start, {
    board: { 0: host.id, 1: near.id, 2: joint.id, 3: side.id, 7: other.id },
    hand: [played.id], relics: ['the-returning-note'], target: 999999,
    firstMillScored: true, scoredLines: [0],
  });
}

describe('The Returning Note and Unstable', () => {
  it('replays all three Ember scores per Note but burns and shatters only once', () => {
    const game = setup();
    const host = game.board[0]!;
    host.intrinsic = 'ember';
    host.enhancements = ['unstable'];
    game.relics.push('the-returning-note', 'bellows');
    game.engravings[0] = ['crucible'];
    const result = placeStone(game, 0, 4);
    const score = result.score!;
    expect(score.bonuses.filter(b => b.relic === 'the-returning-note').map(b => b.amount)).toEqual([29400, 29400]);
    expect(forecastReturningNote(score)).toBe('The Returning Note · 5880 ×5 ×2 = 58800');
    expect(score.burnt).toEqual([host.id]);
    expect(result.state.relicGrowth?.bellows).toBe(12);
    expect(score.shattered).toEqual([host.id]);
    expect(allStones(result.state).some(s => s.id === host.id)).toBe(false);
    expect(totalOf(reckon(result))).toBe(BigInt(score.exact));
  });

  it('scores each copy, then permanently destroys only the replayed stone', () => {
    const game = setup();
    game.relics.push('the-returning-note');
    game.board[0]!.enhancements = ['unstable'];
    game.engravings[0] = ['crucible'];
    const result = placeStone(game, 0, 4);
    const score = result.score!;
    expect(previewPlace(game, 0, 4)).toEqual(score);
    expect(score.bonuses.filter(b => b.relic === 'the-returning-note').map(b => b.amount)).toEqual([9800, 9800]);
    expect(totalOf(reckon(result))).toBe(BigInt(score.exact));
    const gone = [game.board[0]!.id];
    expect(score.shattered?.slice().sort()).toEqual(gone);
    expect(result.state.ashes).toEqual([]);
    expect(result.state.completedMills).toEqual([1]);
    const fate = reckon(result).find(b => b.kind === 'fate');
    expect(fate?.shattered.map(s => s.stoneId).sort()).toEqual(gone);
    const dealt = leaveShop(setTarget(result.state, 0));
    expect(allStones(dealt).map(s => s.id).sort()).toEqual(allStones(game).map(s => s.id).filter(id => !gone.includes(id)).sort());
  });

  it('bypasses Sanctuary on the replayed stone and leaves its neighbors alone', () => {
    const game = setup();
    game.engravings[0] = game.engravings[7] = ['sanctuary'];
    const result = placeStone(game, 0, 4);
    expect(result.score?.spared).toEqual([]);
    expect(result.score?.removed).toEqual([game.board[0]!.id]);
    expect(result.state.board[0]).toBeNull();
    for (const pos of [1, 7]) expect(result.state.board[pos]).toEqual(game.board[pos]);
  });

  it('uses the inscriptions a Mirror borrowed from Hall of Mirrors', () => {
    const game = setup();
    game.relics.push('hall-of-mirrors');
    game.board[0]!.intrinsic = 'mirror';
    game.board[0]!.type = 'ordinary';
    game.board[1]!.type = 'unstable';
    const result = placeStone(game, 0, 4);
    expect(result.score?.returning?.amount).toBe(280);
    expect(result.score?.shattered).toContain(game.board[0]!.id);
    expect(allStones(result.state).some(s => s.id === game.board[0]!.id)).toBe(false);
    expect(result.state.board[1]).toBeNull();
  });

  it('suppresses Unstable with Erasure and only the replay with Guttering Fire', () => {
    for (const omen of ['erasure', 'extinguished'] as const) {
      const game = editMeasure(setup(), m => ({ ...m, omens: [omen] }));
      const result = placeStone(game, 0, 4);
      expect(result.score?.returning?.amount).toBe(omen === 'erasure' ? 40 : undefined);
      expect(result.score?.removed).toEqual(omen === 'erasure' ? [] : [game.board[0]!.id]);
      expect(result.state.ashes).toEqual([]);
    }
  });
});

describe('The Returning Note on formation partners', () => {
  it('keeps Linked Mill bonuses for a supporting stone and each Ember burn', () => {
    const game = setup();
    Object.assign(game.board[0]!, { intrinsic: 'ember', type: 'lapis', enhancements: ['quartz'] });
    game.mastery = { ...game.mastery, linked: 3 };
    const preview = previewPlace(game, 0, 4);
    const result = placeStone(game, 0, 4);
    const score = result.score!;
    expect(score).toEqual(preview);
    expect(score.mills[0].formation).toBe('linked');
    // Base 40 plus Quartz 45, doubled by Quartz, tripled by Lapis, three burns.
    expect(score.returning?.amount).toBe(1530);
    expect(forecastReturningNote(score)).toBe('The Returning Note · 1530 ×5 = 7650');
    expect(score.bonuses.find(b => b.relic === 'the-returning-note')?.amount).toBe(7650);
    expect(totalOf(reckon(result))).toBe(BigInt(score.exact));
  });

  it('reads Perfect Ring mastery on the receiving side without adding another formation', () => {
    const start = asOrdinary(createRun(137, { challenges: false, keepsakes: false }));
    const stones = allStones(start);
    for (const stone of stones) stone.color = 'red';
    Object.assign(stones[1], { type: 'quartz', baseValue: 40 });
    const game = arrange(start, {
      board: Object.fromEntries(stones.slice(0, 7).map((stone, p) => [p, stone.id])),
      hand: [stones[7].id], relics: ['the-returning-note'], scoredLines: [0, 1, 2],
      firstMillScored: true, target: 999999,
    });
    game.mastery = { ...game.mastery, 'perfect-ring': 4 };
    const result = placeStone(game, 0, 7);
    expect(result.score?.mills.map(m => m.formation)).toEqual(['perfect-ring']);
    expect(result.score?.returning).toMatchObject({ position: 1, amount: 100 });
    expect(result.practice?.map(g => g.id)).toEqual(['perfect-ring']);
  });

  it('leaves direct-only Sympathetic Cut off a supporting stone and its Note', () => {
    const game = setup();
    game.board[0]!.type = game.board[1]!.type = 'amber';
    game.relics.push('sympathetic-cut');
    const score = placeStone(game, 0, 4).score!;
    expect(score.mills[0].parts.find(p => p.position === 0)?.amount).toBe(40);
    expect(score.returning?.amount).toBe(40);
    expect(score.relics).not.toContain('sympathetic-cut');
  });

  it('checks Onyx isolation on the receiving line when the Bell reaches across the board', () => {
    const start = asOrdinary(createRun(137, { challenges: false, keepsakes: false }));
    const [a, b, c, d, e, f] = allStones(start);
    for (const stone of [a, b, c]) stone.color = 'red';
    for (const stone of [d, e, f]) stone.color = 'blue';
    Object.assign(a, { baseValue: 40, type: 'onyx', intrinsic: 'ember' });
    const game = arrange(start, {
      board: { 0: a.id, 1: b.id, 2: c.id, 8: d.id, 9: e.id },
      hand: [f.id], relics: ['the-returning-note'], scoredLines: [0], firstMillScored: true,
    });
    game.engravings[10] = ['bell'];
    const score = placeStone(game, 0, 10).score!;
    expect(score.resonance[0]).toMatchObject({ millId: 0, bell: true });
    expect(score.returning?.amount).toBe(360);
    expect(score.returning?.notes.filter(note => note === 'Onyx ×3')).toHaveLength(3);
  });
});
