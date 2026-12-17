import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds } from '../src/game/board';
import { RELIC_DEFS } from '../src/game/defs';
import { activeRelics, createRun, editMeasure, grantEngraving, moveStone, placeStone } from '../src/game/game';
import { RELIC_TAGS } from '../src/game/tags';
import type { Color, GameState, RelicId, Stone } from '../src/game/types';
import { auspiceStanding } from '../src/view';
import { asOrdinary, stone } from './helpers';

/** A plain Attempt on the classic board: no keepsake, no Omens, ordinary stones, a target out of reach. */
function run(...relics: RelicId[]): GameState {
  const state = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
  // No instrument, so each figure is the relic's own.
  return { ...state, instrumentId: null as unknown as GameState['instrumentId'], relics, relicsAcquired: relics, auspices: [], target: 99999, targetExact: '99999', actions: 20 };
}

/** Lay stones on the board by point, and the hand by color. Every stone keeps its own identity. */
function lay(state: GameState, board: Record<number, Color | Stone>, hand: Color[] = []): GameState {
  const next = { ...state, board: state.board.slice(), hand: state.hand.slice() };
  for (const [pos, entry] of Object.entries(board)) {
    next.board[Number(pos)] = typeof entry === 'string' ? stone({ id: `b${pos}`, color: entry }) : entry;
  }
  hand.forEach((color, index) => { next.hand[index] = { ...next.hand[index], color }; });
  return { ...next, completedMills: completeMillIds(next.board, next.engravings, boardOf(next.boardId)) };
}

const red = (state: GameState) => state.hand.findIndex((entry) => entry.color === 'red');

describe('Brotherhood asks for a shared inscription, as its text says', () => {
  it('promises nothing for three uninscribed stones, and the Workshop does not weigh it so', () => {
    const effect = RELIC_DEFS.brotherhood.effect;
    expect(effect).toMatch(/share an inscription/);
    expect(effect).not.toMatch(/none of|uninscribed|no inscription/i);
    expect(RELIC_TAGS.brotherhood).not.toHaveProperty('uninscribed');
    expect(RELIC_TAGS.brotherhood).toHaveProperty('inscribed');
  });

  it('leaves a plain mill alone and triples one whose stones share a cut', () => {
    const plain = placeStone(lay(run('brotherhood'), { 0: 'red', 1: 'red' }, ['red']), 0, 2);
    expect(plain.score?.points).toBe(30);
    expect(plain.score?.relics).not.toContain('brotherhood');
    const base = lay(run('brotherhood'), {
      0: stone({ id: 'r0', type: 'ruby' }),
      1: stone({ id: 'r1', type: 'ruby' }),
      4: stone({ id: 'r4', type: 'ruby' }),
    });
    const cut = moveStone(moveStone(base, 4, 3).state, 3, 2);
    expect(cut.score?.points).toBe((30 + 30) * 3);
    expect(cut.score?.relics).toContain('brotherhood');
  });
});

describe('The Pilgrim counts a line\'s first score in the whole Attempt', () => {
  it('pays nothing for a line that scored before The Pilgrim was bought', () => {
    const start = lay(run(), { 0: 'red', 1: 'red', 6: 'red' }, ['red', 'red']);
    const first = placeStone(start, 0, 2); // [0,1,2], with no relic
    expect(first.score?.mills.map((mill) => mill.millId)).toEqual([0]);
    // The Pilgrim comes later, as from the Workshop.
    let state: GameState = { ...first.state, relics: ['pilgrim'], relicsAcquired: ['pilgrim'] };
    state = moveStone(state, 2, 3).state;
    const again = moveStone(state, 3, 2);
    expect(again.score?.mills.map((mill) => mill.millId)).toEqual([0]);
    expect(again.state.relicGrowth?.pilgrim ?? 0).toBe(0);
    // A line new to the Attempt still counts.
    const fresh = placeStone(again.state, red(again.state), 7); // [6,7,0]
    expect(fresh.score?.mills.map((mill) => mill.millId)).toEqual([3]);
    expect(fresh.state.relicGrowth?.pilgrim).toBe(6);
  });

  it('remembers a line that first scored during The Hollow', () => {
    const base = lay(run('pilgrim'), { 0: 'red', 1: 'red', 6: 'red' }, ['red', 'red']);
    const hollow = editMeasure(base, (measure) => ({ ...measure, omens: ['hollow'] }));
    expect(activeRelics(hollow)).toEqual([]);
    const first = placeStone(hollow, 0, 2);
    expect(first.score?.mills.map((mill) => mill.millId)).toEqual([0]);
    expect(first.state.relicGrowth?.pilgrim ?? 0).toBe(0);
    // The Omen lifts: The Pilgrim answers again, but line 0 has scored before.
    let state = editMeasure(first.state, (measure) => ({ ...measure, omens: [] }));
    expect(activeRelics(state)).toEqual(['pilgrim']);
    state = moveStone(state, 2, 3).state;
    const again = moveStone(state, 3, 2);
    expect(again.state.relicGrowth?.pilgrim ?? 0).toBe(0);
    const fresh = placeStone(again.state, red(again.state), 7);
    expect(fresh.state.relicGrowth?.pilgrim).toBe(6);
  });

  it('still pays +6 for each new line when held from the start', () => {
    const state = lay(run('pilgrim'), { 0: 'red', 2: 'red', 9: 'red', 17: 'red' }, ['red']);
    const both = placeStone(state, 0, 1); // [0,1,2] and [1,9,17]
    expect(both.score?.mills).toHaveLength(2);
    expect(both.state.relicGrowth?.pilgrim).toBe(12);
  });
});

describe('The Worn Sandal adds its points to the mill, not to the stone', () => {
  it('is not doubled by a Royal point under the stone that carried it', () => {
    let state = grantEngraving(lay(run('the-worn-sandal'), { 0: 'red', 1: 'red', 4: 'red' }), 2, 'royal');
    state = moveStone(state, 4, 3).state; // quiet
    expect(state.memory.sandal?.b4).toBe(40);
    const scored = moveStone(state, 3, 2);
    const mill = scored.score!.mills[0];
    const part = mill.parts.find((entry) => entry.stoneId === 'b4')!;
    // Base 10, Royal ×2: the stone's own points.
    expect(part.amount).toBe(20);
    expect(part.notes.join(' ')).not.toMatch(/Sandal/);
    expect(mill.flats).toContainEqual({ label: RELIC_DEFS['the-worn-sandal'].name, amount: 40, relic: 'the-worn-sandal' });
    expect(mill.total).toBe(10 + 10 + 20 + 40);
    expect(scored.score?.relics).toContain('the-worn-sandal');
    expect(scored.state.memory.sandal?.b4).toBeUndefined();
  });

  it('adds a full +120 once', () => {
    let state = grantEngraving(lay(run('the-worn-sandal'), { 0: 'red', 1: 'red', 4: 'red' }), 2, 'royal');
    for (const [from, to] of [[4, 3], [3, 4], [4, 3]]) state = moveStone(state, from, to).state;
    expect(state.memory.sandal?.b4).toBe(120);
    const scored = moveStone(state, 3, 2);
    expect(scored.score?.points).toBe(10 + 10 + 20 + 120);
  });

  it('is spent once by an Ember, never by its scores again', () => {
    let state = lay(run('the-worn-sandal'), { 0: 'red', 1: 'red', 4: stone({ id: 'b4', intrinsic: 'ember' }) });
    state = moveStone(state, 4, 3).state;
    const scored = moveStone(state, 3, 2);
    const mill = scored.score!.mills[0];
    expect(mill.parts.every((entry) => !entry.notes.join(' ').includes('Sandal'))).toBe(true);
    expect(mill.flats.filter((flat) => flat.relic === 'the-worn-sandal')).toEqual([{ label: RELIC_DEFS['the-worn-sandal'].name, amount: 40, relic: 'the-worn-sandal' }]);
    // The Ember's three scores, the other two stones, and +40 once.
    expect(mill.total).toBe(3 * 10 + 10 + 10 + 40);
  });
});

describe('The Tallow Candle reads The Second Sun', () => {
  /** A Lamp at 5, woken once by [4,5,6]; the stone that woke it has slid away to 13. */
  function woken(...relics: RelicId[]): GameState {
    const base = { ...lay(run(...relics), { 4: 'red', 6: 'red', 12: 'blue', 14: 'blue' }, ['red', 'green']), auspices: [{ pos: 5, kind: 'lamp' as const }] };
    const first = placeStone(base, 0, 5);
    expect(first.score?.mills.map((mill) => mill.millId)).toEqual([2]);
    expect(first.state.auspices?.[0].spent).toBe(true);
    const quiet = moveStone(first.state, 5, 13);
    expect(quiet.score?.mills).toHaveLength(0);
    return quiet.state;
  }
  const green = (state: GameState) => state.hand.findIndex((entry) => entry.color === 'green');

  it('gives the action back on an Auspice that can still act a second time', () => {
    const state = woken('the-tallow-candle', 'the-second-sun');
    expect(state.auspices?.[0].again).toBeFalsy();
    const placed = placeStone(state, green(state), 5);
    expect(placed.score?.mills).toHaveLength(0);
    expect(placed.extraActions).toContainEqual({ relic: 'the-tallow-candle', count: 1 });
    expect(placed.state.actions).toBe(state.actions);
  });

  it('gives nothing on an Auspice that is used up', () => {
    // Without The Second Sun, one use is all an Auspice has.
    const alone = woken('the-tallow-candle');
    const plain = placeStone(alone, green(alone), 5);
    expect(plain.extraActions ?? []).not.toContainEqual({ relic: 'the-tallow-candle', count: 1 });
    expect(plain.state.actions).toBe(alone.actions - 1);
    // With it, an Auspice that has acted twice is done for good.
    const state = woken('the-tallow-candle', 'the-second-sun');
    const twice = { ...state, auspices: state.auspices!.map((auspice) => ({ ...auspice, again: true })) };
    const placed = placeStone(twice, green(twice), 5);
    expect(placed.extraActions ?? []).not.toContainEqual({ relic: 'the-tallow-candle', count: 1 });
    expect(placed.state.actions).toBe(twice.actions - 1);
  });

  it('does not call that Auspice used up on the board', () => {
    const once = woken('the-tallow-candle', 'the-second-sun').auspices![0];
    expect(auspiceStanding(once, true)).toBe('Auspice, may act once more this Measure');
    expect(auspiceStanding(once, false)).toBe('Auspice, used up this Measure');
    expect(auspiceStanding({ ...once, again: true }, true)).toBe('Auspice, used up this Measure');
    expect(auspiceStanding({ pos: 5, kind: 'lamp' }, true)).toBe('Auspice, this Measure');
  });
});
