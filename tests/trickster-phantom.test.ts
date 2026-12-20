import { describe, expect, it } from 'vitest';
import {
  allStones, createRun, discardStone, editMeasure, grantRelic, moveStone, moveTargets,
  placeStone, previewMove, previewPlace, restartRound, setTarget,
} from '../src/game/game';
import { arrange, asOrdinary, stone } from './helpers';

function table() {
  const run = asOrdinary(createRun(17, { keepsakes: false, challenges: false }));
  const [a, b] = run.hand;
  return arrange(run, { hand: [a.id, b.id], target: 10000 });
}

function swap() {
  const state = table();
  state.board[1] = stone({ id: 't', intrinsic: 'trickster', rarity: 'uncommon' });
  for (const pos of [0, 2, 9]) state.board[pos] = stone({ id: 'b' + pos, color: 'blue' });
  for (const pos of [8, 10]) state.board[pos] = stone({ id: 'r' + pos });
  return state;
}

function haunt() {
  const state = table();
  state.board[0] = stone({ id: 'a' });
  state.board[1] = stone({ id: 'p', intrinsic: 'phantom', rarity: 'legendary', baseValue: 24, type: 'ruby' });
  state.hand[0] = stone({ id: state.hand[0].id });
  return state;
}

describe('Trickster', () => {
  it('swaps in one action and scores both ends in the preview and on the board', () => {
    const start = swap();
    start.relics = ['sleight-of-hand'];
    expect(moveTargets(start, 9)).not.toContain(1);
    expect(moveTargets(start, 1)).toContain(9);
    const result = moveStone(start, 1, 9);
    expect(result.ok).toBe(true);
    expect(result.state.actions).toBe(start.actions - 1);
    expect(result.state.board[1]).toEqual(start.board[9]);
    expect(result.state.board[9]).toEqual(start.board[1]);
    expect(result.score).toEqual(previewMove(start, 1, 9));
    expect(result.score?.mills).toHaveLength(2);
    expect(result.score?.relics).toContain('sleight-of-hand');
    for (const mill of result.score!.mills) {
      expect(mill.flats.filter(flat => flat.relic === 'sleight-of-hand').map(flat => flat.amount)).toEqual([60]);
    }
  });

  it('respects bindings and color locks on the returning stone', () => {
    const start = swap();
    for (const blocked of [
      editMeasure(start, m => ({ ...m, bound: [9] })),
      editMeasure(start, m => ({ ...m, locked: [{ pos: 1, color: 'red' }] })),
    ]) {
      expect(previewMove(blocked, 1, 9)).toBeNull();
      expect(moveStone(blocked, 1, 9).ok).toBe(false);
    }
  });
});

describe('Phantom', () => {
  it('scores the original and ghost independently with stacked inscriptions', () => {
    const start = haunt();
    const phantom = start.board[1]!;
    phantom.type = 'sapphire';
    phantom.enhancements = ['golden', 'golden', 'onyx'];
    const result = moveStone(start, 1, 2);
    expect(result.score).toEqual(previewMove(start, 1, 2));
    const ghost = result.state.board[1]!;
    expect(ghost).toMatchObject({ type: 'sapphire', enhancements: phantom.enhancements, ghostActions: 1 });
    expect(ghost.enhancements).not.toBe(phantom.enhancements);
    expect(ghost.intrinsic).toBeUndefined();
    for (const position of [1, 2]) {
      const part = result.score!.mills[0].parts.find(p => p.position === position)!;
      expect(part.amount).toBe((24 + 25) * 3);
      expect(result.score!.money.filter(m => m.stoneId === part.stoneId).reduce((n, m) => n + m.amount, 0)).toBe(2);
    }
  });

  it('keeps Growth, Amber and Jasper gains local to the ghost until it fades', () => {
    const start = haunt();
    start.board[1]!.enhancements = ['amber', 'jasper'];
    start.relics = ['haunted-ground'];
    const next = moveStone(start, 1, 9).state;
    const scored = placeStone(next, 0, 2).state;
    expect(scored.board[1]?.baseValue).toBe(24 + 4 + 10 + 15);
    expect(scored.board[9]?.baseValue).toBe(24 + 4);
    expect(scored.memory.jasper).toContain('ghost-p-1:simple');
    const faded = discardStone(discardStone(scored, 0).state, 0).state;
    expect(faded.board[1]).toBeNull();
    expect(faded.memory.jasper).not.toContain('ghost-p-1:simple');
    expect(faded.board[9]?.baseValue).toBe(24 + 8);
  });

  it('allows a Prism ghost to complete a mill with Haunted Ground’s usual duration', () => {
    const start = haunt();
    Object.assign(start.board[1]!, { type: 'prism', color: 'blue' });
    start.relics = ['haunted-ground'];
    const next = moveStone(start, 1, 9).state;
    expect(next.board[1]?.ghostActions).toBe(3);
    const result = placeStone(next, 0, 2);
    expect(result.score?.mills).toHaveLength(1);
    expect(result.state.board[1]?.ghostActions).toBe(2);
  });

  it('shatters an Unstable ghost without losing the original or sending the ghost to the ashes', () => {
    const start = haunt();
    start.board[1]!.type = 'unstable';
    start.relics = ['black-testament', 'haunted-ground'];
    const next = moveStone(start, 1, 9).state;
    const result = placeStone(next, 0, 2);
    expect(result.score).toEqual(previewPlace(next, 0, 2));
    expect(result.score?.mills[0].parts.find(p => p.position === 1)?.amount).toBe(24 * 7);
    expect(result.score?.relics).not.toContain('black-testament');
    expect(result.state.board[1]).toBeNull();
    expect(result.state.board[9]?.id).toBe('p');
    expect(result.state.ashes).toEqual([]);
    const both = moveStone(start, 1, 2);
    expect(both.state.ashes.map(s => s.id)).toEqual(['p']);
    expect(both.score?.shattered).toEqual(['p']);
  });

  it('keeps a stationary ghost through scoring, then removes the line', () => {
    const start = haunt();
    start.relics = ['spirit-lantern'];
    const next = moveStone(start, 1, 9).state;
    expect(next.board[1]).toMatchObject({ color: 'red', baseValue: 24, spectral: true, type: 'ruby' });
    expect(moveTargets(next, 1)).toEqual([]);
    expect(moveStone(next, 1, 2).ok).toBe(false);
    expect(allStones(next)).toHaveLength(allStones(start).length);
    const result = placeStone(next, 0, 2);
    expect(result.score).toEqual(previewPlace(next, 0, 2));
    expect(result.score?.points).toBe(124);
    expect(result.score?.relics).toContain('spirit-lantern');
    expect(result.state.board[1]).toBeNull();
    expect(result.state.completedMills).toEqual([]);
    expect(result.state.scoredLines).toContain(0);
  });

  it('replaces the ghost on another slide and clears it on discard, restart or payment', () => {
    const state = moveStone(haunt(), 1, 9).state;
    const again = moveStone(state, 9, 8).state;
    expect(again.board[1]).toBeNull();
    expect(again.board[9]?.spectral).toBe(true);
    for (const next of [discardStone(state, 0).state, restartRound(state), setTarget(state, 0)]) {
      expect(next.board.some(s => s?.spectral)).toBe(false);
      expect(allStones(next)).toHaveLength(allStones(state).length);
    }
  });
});

it('both relics bring their nature to a plain collection', () => {
  const state = table();
  expect(allStones(grantRelic(state, 'sleight-of-hand')).filter(s => s.intrinsic === 'trickster')).toHaveLength(1);
  expect(allStones(grantRelic(state, 'spirit-lantern')).filter(s => s.intrinsic === 'phantom')).toHaveLength(1);
});

it('The Pale Stone suppresses the matching movement ability', () => {
  const silenced = editMeasure(swap(), m => ({ ...m, omens: ['pale-stone'], pale: 'trickster' }));
  expect(moveTargets(silenced, 1)).not.toContain(9);
  const quiet = editMeasure(haunt(), m => ({ ...m, omens: ['pale-stone'], pale: 'phantom' }));
  const slide = moveStone(quiet, 1, 9);
  expect(slide.ok).toBe(true);
  expect(slide.state.board[1]).toBeNull();
});

it('awards Exchange and Mercury to the stone moved back by a Trickster', () => {
  const start = swap();
  start.board[8] = stone({ id: 'left', color: 'blue' });
  start.board[10] = stone({ id: 'right', color: 'blue' });
  start.completedMills = [4];
  const plain = previewMove(start, 1, 9)!;
  expect(plain.mills[0].formation).toBe('exchange');
  start.board[9] = stone({ id: 'b9', color: 'blue', type: 'mercury' });
  expect(previewMove(start, 1, 9)!.points).toBe(plain.points + 40);
});
