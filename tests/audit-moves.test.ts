import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds } from '../src/game/board';
import {
  createRun, discardStone, editMeasure, grantEngraving, leaveShop, setTarget, measureOf, moveEntryBlock, moveStone, moveTargets,
  placeStone, previewMove, previewProcession, processionMove, processionSteps, unlockAffliction, wormholeOf,
} from '../src/game/game';
import type { GameState, RelicId, Stone } from '../src/game/types';
import { relicTray } from '../src/relictray';
import { asOrdinary, stone } from './helpers';

/** A plain Attempt on the classic board: no keepsake, no Omens, ordinary stones, a target out of reach. */
function run(relics: RelicId[] = []): GameState {
  const state = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
  return { ...state, instrumentId: null as unknown as GameState['instrumentId'], relics, relicsAcquired: relics, auspices: [], target: 99999, targetExact: '99999', actions: 20 };
}

/** Lay these stones on an empty board. */
function lay(state: GameState, stones: Record<number, Stone>): GameState {
  const board = state.board.map(() => null as Stone | null);
  for (const [pos, entry] of Object.entries(stones)) board[Number(pos)] = entry;
  return { ...state, board, completedMills: completeMillIds(board, state.engravings, boardOf(state.boardId)) };
}

/** Let the stones stand: each discard is an action, and every stone on the board stays one more. */
function wait(state: GameState, actions: number): GameState {
  for (let i = 0; i < actions; i++) {
    const result = discardStone(state, 0);
    expect(result.ok).toBe(true);
    state = result.state;
  }
  return state;
}

describe('The Procession and tenure', () => {
  const step = { lead: 5, follow: 4, to: 6 };

  /** Follower red at 4, leader blue at 5, red at 13 and 21: the follower closes [5, 13, 21]. */
  function line(relics: RelicId[], follower: Partial<Stone> = {}, leader: Partial<Stone> = { color: 'blue' }): GameState {
    return wait(lay(run(['the-procession', ...relics]), {
      4: stone({ id: 'f', ...follower }), 5: stone({ id: 'l', ...leader }),
      13: stone({ id: 'r13' }), 21: stone({ id: 'r21' }),
    }), 4);
  }

  function parts(state: GameState, through = 13) {
    expect(processionSteps(state)).toContainEqual(step);
    const preview = previewProcession(state, step);
    const result = processionMove(state, step);
    expect(result.ok).toBe(true);
    expect(result.score).toEqual(preview);
    expect(result.state.memory.tenure[5]).toBe(1);
    const mill = result.score!.mills.find((entry) => boardOf('classic').mills[entry.millId].includes(through))!;
    return { result, part: (id: string) => mill.parts.find((entry) => entry.stoneId === id)! };
  }

  it('gives the follower no Temple Step for the leader\'s stay on the point it just entered', () => {
    const state = line(['ancient-foundation']);
    expect(state.memory.tenure[5]).toBe(4);
    const { part } = parts(state);
    expect(part('f').position).toBe(5);
    expect(part('f').notes.join('|')).not.toContain('Temple Step');
    expect(part('r13').notes).toContain('The Temple Step +24');
    expect(part('r21').notes).toContain('The Temple Step +24');
  });

  it('gives the follower no Anchor for the leader\'s stay', () => {
    const state = line([]);
    const anchored = grantEngraving(state, 5, 'anchor');
    const { part } = parts(anchored);
    expect(part('f').notes.join('|')).not.toContain('Anchor');
  });

  it('grows an Amber follower once regardless of the leader\'s stay', () => {
    const state = line([], { type: 'amber' });
    const { result } = parts(state);
    expect(result.score!.aftermath.amber).toEqual([{ stoneId: 'f', amount: 2, label: 'Amber' }]);
  });

  it('starts a Phantom follower\'s new ghost on its point as a plain slide would', () => {
    // A red leader: the ghost at 4, the follower at 5 and the leader at 6 close [4, 5, 6] as well.
    const state = line(['ancient-foundation'], { intrinsic: 'phantom', rarity: 'legendary', type: 'sapphire', enhancements: ['golden'] }, {});
    const { result, part } = parts(state, 4);
    expect(result.state.board[4]).toMatchObject({ spectral: true, type: 'sapphire', enhancements: ['golden'] });
    expect(part('ghost-f-4').notes.join('|')).not.toContain('Temple Step');
    expect(part('f').notes.join('|')).not.toContain('Temple Step');
    expect(result.state.memory.tenure[4]).toBe(1);
    const slide = moveStone(state, 4, 3);
    expect(slide.ok).toBe(true);
    expect(slide.state.memory.tenure[4]).toBe(1);
  });
});

describe('Dormancy and movement', () => {
  function sleeping(nature: Stone['intrinsic']) {
    const state = lay(run(), { 0: stone({ id: 'sleeper', intrinsic: nature }) });
    return editMeasure(state, m => ({ ...m, dormant: [0] }));
  }

  it('silences a Trickster swap and a Phantom ghost while still allowing an ordinary slide', () => {
    const trickster = sleeping('trickster');
    trickster.board[1] = stone({ id: 'other' });
    expect(moveTargets(trickster, 0)).not.toContain(1);
    expect(previewMove(trickster, 0, 1)).toBeNull();
    expect(moveStone(trickster, 0, 1).ok).toBe(false);
    const phantom = sleeping('phantom');
    const slide = moveStone(phantom, 0, 1);
    expect(slide.ok).toBe(true);
    expect(slide.state.board[0]).toBeNull();
    expect(slide.score).toEqual(previewMove(phantom, 0, 1));
    expect(moveStone(slide.state, 1, 2).state.board[1]?.spectral).toBe(true);
  });

  it('silences the Void glide without disabling a separate glide from the Staff', () => {
    const s = sleeping('void');
    expect(moveTargets(s, 0)).not.toContain(2);
    expect(moveTargets({ ...s, relics: ['traveler'] }, 0)).toContain(2);
  });
});

describe('A Trickster beside its Wormhole partner', () => {
  function table(pair: number, stones: Record<number, Stone>): GameState {
    const state = lay(run(), stones);
    return { ...grantEngraving(grantEngraving(state, 1, 'wormhole'), pair, 'wormhole'), wormholes: [[1, pair]] };
  }
  const trickster = () => stone({ id: 't', intrinsic: 'trickster', rarity: 'uncommon' });

  it('shares one free slide across both directions and resets it after the Workshop', () => {
    const s = table(22, { 22: stone({ id: 'traveler' }), 0: stone({ id: 'a' }), 2: stone({ id: 'b' }) });
    const preview = previewMove(s, 22, 1);
    expect(preview?.mills).toHaveLength(1);
    expect(s.memory.usedWormholes).toBeUndefined();
    const first = moveStone(s, 22, 1);
    expect(first.score).toEqual(preview);
    expect(first.state.actions).toBe(s.actions);
    expect(first.state.memory.actionNumber).toBe(s.memory.actionNumber);
    const back = moveStone(first.state, 1, 22);
    expect(back.state.actions).toBe(s.actions - 1);
    expect(leaveShop(setTarget(back.state, 0)).memory.usedWormholes).toBeUndefined();
  });

  it('keeps the free slide separate for each pair and preserves Undertow', () => {
    const s = table(22, { 1: stone({ id: 'a' }), 2: stone({ id: 'b' }) });
    s.engravings[2] = ['wormhole'];
    s.engravings[18] = ['wormhole'];
    s.wormholes!.push([2, 18]);
    s.memory.freeSlides = 1;
    const first = moveStone(s, 1, 22).state;
    const second = moveStone(first, 2, 18).state;
    expect(second.memory.usedWormholes).toEqual([1, 2]);
    expect(second.memory.freeSlides).toBe(1);
    const third = moveStone(second, 22, 1).state;
    expect(third.memory.freeSlides).toBe(0);
    expect(third.actions).toBe(s.actions);
  });

  it('allows only the unused tunnel after the last paid action', () => {
    const s = table(22, { 0: stone({ id: 'traveler' }) });
    s.actions = 1;
    const last = moveStone(s, 0, 1).state;
    expect(last.actions).toBe(0);
    expect(last.phase).toBe('playing');
    expect(moveTargets(last, 1)).toEqual([22]);
    expect(relicTray(last, null, null)?.prompt).toContain('Wormhole');
    expect(moveStone(last, 1, 0).ok).toBe(false);
    const free = moveStone(last, 1, 22);
    expect(free.ok).toBe(true);
    expect(free.state.actions).toBe(0);
    expect(free.state.phase).toBe('defeat');
  });

  it.each([1, 22])('needs both Wormhole ends awake and reopens after unlocking point %i', pos => {
    const s = table(22, { 1: stone({ id: 'traveler' }) });
    s.relics = ['the-black-key'];
    const dormant = editMeasure(s, m => ({ ...m, kind: 'affliction', afflictions: ['dormant'], dormant: [pos] }));
    expect(wormholeOf(dormant, 1)).toBeNull();
    expect(wormholeOf(dormant, 22)).toBeNull();
    expect(moveTargets(dormant, 1)).not.toContain(22);
    expect(moveStone(dormant, 1, 22).ok).toBe(false);
    const opened = unlockAffliction(dormant, { affliction: 'dormant', pos });
    expect(opened.ok).toBe(true);
    expect(moveTargets(opened.state, 1)).toContain(22);
  });

  it('swaps with the stone on the neighboring end, as offered and previewed', () => {
    const state = table(9, { 1: trickster(), 9: stone({ id: 'b', color: 'blue' }) });
    expect(moveTargets(state, 1)).toContain(9);
    const preview = previewMove(state, 1, 9);
    const result = moveStone(state, 1, 9);
    expect(result.ok).toBe(true);
    expect(result.state.actions).toBe(state.actions - 1);
    expect(result.state.memory.usedWormholes).toBeUndefined();
    expect(result.state.board[9]?.id).toBe('t');
    expect(result.state.board[1]?.id).toBe('b');
    expect(result.score).toEqual(preview);
  });

  it('still takes no stone through a Wormhole to a far end, and still slides to an empty one', () => {
    const far = table(22, { 1: trickster(), 22: stone({ id: 'b', color: 'blue' }) });
    expect(moveTargets(far, 1)).not.toContain(22);
    expect(moveStone(far, 1, 22).ok).toBe(false);
    const open = table(22, { 1: trickster() });
    expect(moveTargets(open, 1)).toContain(22);
    const slide = moveStone(open, 1, 22);
    expect(slide.ok).toBe(true);
    expect(slide.state.board[22]?.id).toBe('t');
  });
});

describe('A Phantom leaving a colored point', () => {
  const phantom = (color: Stone['color'] = 'red') => stone({ id: 'p', color, intrinsic: 'phantom', rarity: 'legendary' });

  it('may slide off an Alternation point whatever the dial shows', () => {
    let state = editMeasure(lay(run(), {}), (m) => ({ ...m, alternating: [1], steps: 0 }));
    state = { ...state, hand: [phantom(), ...state.hand.slice(1)] };
    const placed = placeStone(state, 0, 1);
    expect(placed.ok).toBe(true);
    for (const next of [placed.state, wait(placed.state, 1)]) {
      expect(measureOf(next)!.steps % 3).not.toBe(0);
      expect(moveEntryBlock(next, 1, 2)).toBeNull();
      expect(moveTargets(next, 1)).toEqual(expect.arrayContaining([0, 2, 9]));
      const slide = moveStone(next, 1, 2);
      expect(slide.ok).toBe(true);
      expect(slide.state.board[1]?.spectral).toBe(true);
    }
  });

  it('may slide off a Color Lock of another color', () => {
    const state = editMeasure(lay(run(), { 1: phantom() }), (m) => ({ ...m, locked: [{ pos: 1, color: 'blue' }] }));
    expect(moveEntryBlock(state, 1, 2)).toBeNull();
    expect(moveTargets(state, 1)).toEqual(expect.arrayContaining([0, 2, 9]));
    expect(moveStone(state, 1, 2).ok).toBe(true);
  });

  it('still cannot slide along a Discord groove onto a point across from its own ghost', () => {
    const state = editMeasure(lay(run(), { 1: phantom() }), (m) => ({ ...m, discord: [[1, 2]] }));
    expect(moveEntryBlock(state, 1, 2)?.kind).toBe('discord');
    expect(moveTargets(state, 1)).toEqual([0, 9]);
  });

  it('leaves the Trickster bound by the lock on the point its partner returns to', () => {
    const state = editMeasure(lay(run(), {
      1: stone({ id: 't', intrinsic: 'trickster', rarity: 'uncommon', color: 'blue' }), 9: stone({ id: 'r' }),
    }), (m) => ({ ...m, locked: [{ pos: 1, color: 'blue' }] }));
    expect(moveEntryBlock(state, 1, 9)?.kind).toBe('locked');
    expect(moveTargets(state, 1)).not.toContain(9);
    expect(moveStone(state, 1, 9).ok).toBe(false);
  });
});
