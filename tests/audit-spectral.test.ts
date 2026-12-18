import { describe, expect, it } from 'vitest';
import { boardOf, emptyBoard } from '../src/game/board';
import {
  allStones,
  createRun,
  grantEngraving,
  moveStone,
  placeStone,
  reflectionsOn,
  standingLineColors,
} from '../src/game/game';
import { balanceAmount } from '../src/game/instruments';
import type { ActionResult, Color, GameState, InstrumentId, MillBreakdown, RelicId, Stone } from '../src/game/types';
import { reckon } from '../src/reckoning';
import { instrumentStatus, reckoningMarkup } from '../src/view';

/**
 * A plain Attempt on the classic board with no Omens: every stone a plain, uninscribed 10, laid out
 * in the colors given. The bag is all green. On the classic board 1 is opposite 5, 3 opposite 7, and
 * 9 opposite 13, so a Looking Glass on one shows the stone on the other.
 */
function lay(opts: { board: Record<number, Color>; hand: Color[]; relics?: RelicId[]; instrument?: InstrumentId }): GameState {
  const run = createRun(7, { challenges: false, keepsakes: false, instrument: opts.instrument });
  const plain = allStones(run).map((entry): Stone => ({
    ...entry, intrinsic: 'stone', rarity: 'common', type: 'ordinary', enhancements: undefined, baseValue: 10,
  }));
  let next = 0;
  const take = (color: Color): Stone => ({ ...plain[next++], color });
  const board = emptyBoard(boardOf('classic'));
  for (const [pos, color] of Object.entries(opts.board)) board[Number(pos)] = take(color);
  const hand = opts.hand.map(take);
  const bag = plain.slice(next).map((entry) => ({ ...entry, color: 'green' as Color }));
  const relics = opts.relics ?? [];
  const state: GameState = {
    ...run, board, hand, bag, discard: [], ashes: [], actions: 20, target: 100000, targetExact: '100000',
    relics, relicsAcquired: relics, auspices: [], completedMills: [],
  };
  return { ...state, completedMills: standingLineColors(state).map((line) => line.millId) };
}

function onBoard(state: GameState, pos: number, patch: Partial<Stone>): GameState {
  const board = state.board.slice();
  board[pos] = { ...board[pos]!, ...patch };
  return { ...state, board };
}

function inHand(state: GameState, patch: Partial<Stone>): GameState {
  return { ...state, hand: [{ ...state.hand[0], ...patch }, ...state.hand.slice(1)] };
}

function place(state: GameState, pos: number): ActionResult {
  const result = placeStone(state, 0, pos);
  expect(result.ok).toBe(true);
  return result;
}

function slide(state: GameState, from: number, to: number): ActionResult {
  const result = moveStone(state, from, to);
  expect(result.ok).toBe(true);
  return result;
}

/** A Phantom on `from` slides to `to`, leaving its ghost behind. */
function haunt(state: GameState, from: number, to: number): GameState {
  const moved = slide(onBoard(state, from, { intrinsic: 'phantom', rarity: 'legendary' }), from, to).state;
  expect(moved.board[from]?.spectral).toBe(true);
  return moved;
}

const only = (result: ActionResult): MillBreakdown => {
  expect(result.score?.mills).toHaveLength(1);
  return result.score!.mills[0];
};
const notesAt = (mill: MillBreakdown, position: number) => mill.parts.find((part) => part.position === position)?.notes ?? [];
const flat = (mill: MillBreakdown, label: string) => mill.flats.find((entry) => entry.label === label)?.amount ?? 0;
const factors = (mill: MillBreakdown) => mill.multipliers.map((entry) => entry.label);

describe('a ghost or a reflection is no plain Stone to The Unremarkable (K58)', () => {
  it('pays nothing again for a reflection', () => {
    const state = grantEngraving(lay({ board: { 0: 'red', 5: 'red' }, hand: ['red'], relics: ['the-unremarkable'] }), 1, 'looking-glass');
    const mill = only(place(state, 2));
    expect(notesAt(mill, 1).join('|')).not.toContain('The Unremarkable');
    expect(notesAt(mill, 0)).toContain('The Unremarkable +10');
    expect(notesAt(mill, 2)).toContain('The Unremarkable +10');
    // Two plain Stones at 20 each and the reflection at its base 10.
    expect(mill.total).toBe(50);
  });

  it('pays nothing again for a Phantom\'s ghost', () => {
    // The Phantom on 1 slides to 2; its ghost on 1 completes [0, 1, 2].
    const state = lay({ board: { 0: 'red', 1: 'red', 9: 'red' }, hand: [], relics: ['the-unremarkable'] });
    const mill = only(slide(onBoard(state, 1, { intrinsic: 'phantom', rarity: 'legendary' }), 1, 2));
    expect(mill.parts.find((part) => part.position === 1)?.stoneId).toMatch(/^ghost-/);
    expect(notesAt(mill, 1).join('|')).not.toContain('The Unremarkable');
    expect(notesAt(mill, 0)).toContain('The Unremarkable +10');
    expect(mill.total).toBe(40);
  });
});

describe('a ghost or a reflection is no stone on the board to Empty Throne and The Hermit (K59)', () => {
  it('Empty Throne counts five stones and a reflection as five', () => {
    // After the placement: stones on 0, 2, 5, 12 and 20, and the reflection of 5 on 1.
    const state = grantEngraving(lay({ board: { 0: 'red', 5: 'red', 12: 'blue', 20: 'blue' }, hand: ['red'], relics: ['empty-throne'] }), 1, 'looking-glass');
    const mill = only(place(state, 2));
    expect(factors(mill)).toContain('Empty Throne');
    expect(mill.total).toBe(90);
  });

  it('Empty Throne counts five stones and a ghost as five', () => {
    // The Phantom on 3 slides to 2 and completes [0, 1, 2]; its ghost stays on 3.
    const state = lay({ board: { 0: 'red', 1: 'red', 3: 'red', 12: 'blue', 20: 'blue' }, hand: [], relics: ['empty-throne'] });
    const moved = slide(onBoard(state, 3, { intrinsic: 'phantom', rarity: 'legendary' }), 3, 2);
    expect(moved.state.board[3]?.spectral).toBe(true);
    expect(factors(only(moved))).toContain('Empty Throne');
  });

  it('Empty Throne still counts six real stones as six', () => {
    const state = lay({ board: { 0: 'red', 1: 'red', 5: 'red', 12: 'blue', 20: 'blue' }, hand: ['red'], relics: ['empty-throne'] });
    expect(factors(only(place(state, 2)))).not.toContain('Empty Throne');
  });

  it('The Hermit counts a reflecting glass point as empty, and a ghost\'s point as taken', () => {
    const glass = grantEngraving(lay({ board: { 0: 'red', 5: 'red', 12: 'blue', 20: 'blue' }, hand: ['red'], relics: ['the-hermit'] }), 1, 'looking-glass');
    // 24 points, five stones: 19 empty, the glass point among them.
    expect(flat(only(place(glass, 2)), 'The Hermit')).toBe(38);
    const state = lay({ board: { 0: 'red', 1: 'red', 3: 'red', 12: 'blue', 20: 'blue' }, hand: [], relics: ['the-hermit'] });
    // Five stones and a ghost, which blocks its point: 18 empty.
    expect(flat(only(slide(onBoard(state, 3, { intrinsic: 'phantom', rarity: 'legendary' }), 3, 2)), 'The Hermit')).toBe(36);
  });
});

describe('the Balance weighs no ghost or reflection (K60)', () => {
  // Reds on 0 and 5, blues on 8, 10 and 12, greens on 16, 18 and 20; the red placed on 2 makes 3 · 3 · 3.
  const even = { 0: 'red', 5: 'red', 8: 'blue', 10: 'blue', 12: 'blue', 16: 'green', 18: 'green', 20: 'green' } as Record<number, Color>;

  it('pays an even board with a reflection standing on it', () => {
    const state = grantEngraving(lay({ board: even, hand: ['red'], instrument: 'balance' }), 1, 'looking-glass');
    expect(reflectionsOn(state, state.board).map((entry) => entry.pos)).toEqual([1]);
    const mill = only(place(state, 2));
    expect(flat(mill, 'Balance')).toBe(45);
    expect(mill.total).toBe(150);
  });

  it('pays an even board with a ghost standing on it, and the device reads what the scorer pays', () => {
    // Reds on 0, 1 and 4: the Phantom on 1 slides to 2, and its ghost completes [0, 1, 2].
    const state = lay({
      board: { 0: 'red', 1: 'red', 4: 'red', 8: 'blue', 10: 'blue', 12: 'blue', 16: 'green', 18: 'green', 20: 'green' },
      hand: [],
      instrument: 'balance',
    });
    const moved = slide(onBoard(state, 1, { intrinsic: 'phantom', rarity: 'legendary' }), 1, 2);
    expect(moved.state.board[1]?.spectral).toBe(true);
    expect(flat(only(moved), 'Balance')).toBe(45);
    expect(balanceAmount(moved.state.board)).toBe(45);
    const model = { instrumentId: 'balance', instrument: moved.state.instrument, board: moved.state.board, challenge: { measure: null } };
    expect(instrumentStatus(model as unknown as Parameters<typeof instrumentStatus>[0])).toBe('3 · 3 · 3, +45 then ×2');
  });
});

describe('a ghost or a reflection is no stone beside a point (K195, K196)', () => {
  it('The Gathering pays for real stones beside it only', () => {
    const base = () => grantEngraving(lay({ board: { 1: 'red', 2: 'red', 3: 'blue' }, hand: ['red'] }), 0, 'keystone');
    const plain = only(place(base(), 0));
    expect(notesAt(plain, 0)).toContain('Gathering +20');
    expect(plain.total).toBe(50);
    // The Looking Glass on 7 shows the blue on 3.
    const glass = only(place(grantEngraving(base(), 7, 'looking-glass'), 0));
    expect(notesAt(glass, 0)).toContain('Gathering +20');
    expect(glass.total).toBe(50);
    // A Phantom on 7 slid to 6 the action before: its ghost stands on 7.
    const ghost = haunt(grantEngraving(lay({ board: { 1: 'red', 2: 'red', 7: 'blue' }, hand: ['red'] }), 0, 'keystone'), 7, 6);
    expect(notesAt(only(place(ghost, 0)), 0)).toContain('Gathering +20');
    // A real stone on 7 is paid.
    const real = grantEngraving(lay({ board: { 1: 'red', 2: 'red', 7: 'blue' }, hand: ['red'] }), 0, 'keystone');
    expect(notesAt(only(place(real, 0)), 0)).toContain('Gathering +40');
  });

  it('Mortar pays for real stones beside the middle point only', () => {
    // Line [0, 1, 2]: its middle point 1 neighbors 0, 2 and 9.
    const base = () => lay({ board: { 0: 'red', 1: 'red', 13: 'blue' }, hand: ['red'], relics: ['mortar'] });
    expect(flat(only(place(base(), 2)), 'Mortar')).toBe(40);
    // The Looking Glass on 9 shows the blue on 13.
    expect(flat(only(place(grantEngraving(base(), 9, 'looking-glass'), 2)), 'Mortar')).toBe(40);
    const ghost = haunt(lay({ board: { 0: 'red', 1: 'red', 9: 'blue' }, hand: ['red'], relics: ['mortar'] }), 9, 10);
    expect(flat(only(place(ghost, 2)), 'Mortar')).toBe(40);
    expect(flat(only(place(lay({ board: { 0: 'red', 1: 'red', 9: 'blue' }, hand: ['red'], relics: ['mortar'] }), 2)), 'Mortar')).toBe(60);
  });
});

describe('an Emerald counts a reflecting glass point as open (K197)', () => {
  // An Emerald red placed on 0, beside 1 and 7.
  const emerald = (board: Record<number, Color>) => inHand(lay({ board, hand: ['red'] }), { type: 'emerald' });

  it('keeps Open sides beside a Looking Glass that shows a reflection', () => {
    const plain = only(place(emerald({ 1: 'red', 2: 'red', 3: 'blue' }), 0));
    expect(notesAt(plain, 0)).toContain('Open sides +24');
    const glass = only(place(grantEngraving(emerald({ 1: 'red', 2: 'red', 3: 'blue' }), 7, 'looking-glass'), 0));
    expect(notesAt(glass, 0)).toContain('Open sides +24');
    expect(glass.total).toBe(plain.total);
  });

  it('still reads a ghost\'s point or a stone\'s point as taken', () => {
    const ghost = haunt(emerald({ 1: 'red', 2: 'red', 7: 'blue' }), 7, 6);
    expect(notesAt(only(place(ghost, 0)), 0).join('|')).toContain('Open sides +12');
    expect(notesAt(only(place(emerald({ 1: 'red', 2: 'red', 7: 'blue' }), 0)), 0).join('|')).toContain('Open sides +12');
  });
});

describe('The Chymical Wedding reads no nature in a ghost or a reflection (K198)', () => {
  // A Gold Onyx red on 0 and a Ruby red placed on 2: two natures, whatever stands on 1.
  const wedding = (board: Record<number, Color>) => inHand(
    onBoard(lay({ board, hand: ['red'], relics: ['the-alchemical-marriage'] }), 0, { intrinsic: 'gold', type: 'onyx' }),
    { intrinsic: 'ruby' },
  );
  const wedded = (mill: MillBreakdown) => mill.parts.some((part) => part.notes.some((note) => note.includes('The Chymical Wedding')));

  it('is no wedding through a reflection', () => {
    const state = grantEngraving(onBoard(wedding({ 0: 'red', 5: 'red' }), 5, { intrinsic: 'ruby' }), 1, 'looking-glass');
    const mill = only(place(state, 2));
    expect(wedded(mill)).toBe(false);
    expect(mill.total).toBe(50);
  });

  it('is no wedding through a ghost', () => {
    const state = haunt(wedding({ 0: 'red', 1: 'red' }), 1, 9);
    const mill = only(place(state, 2));
    expect(wedded(mill)).toBe(false);
    expect(mill.total).toBe(50);
  });

  it('still weds a standing Phantom as a nature of its own', () => {
    const state = onBoard(wedding({ 0: 'red', 1: 'red' }), 1, { intrinsic: 'phantom', rarity: 'legendary' });
    expect(wedded(only(place(state, 2)))).toBe(true);
  });
});

describe('the reckoning sheet names a Phantom\'s ghost (K208)', () => {
  it('as the ghost it is, not as a plain Stone', () => {
    // The Phantom on 1 slides to 2; its ghost on 1 completes [0, 1, 2].
    const state = lay({ board: { 0: 'red', 1: 'red', 9: 'red' }, hand: [] });
    const result = slide(onBoard(state, 1, { intrinsic: 'phantom', rarity: 'legendary' }), 1, 2);
    const markup = reckoningMarkup({
      beats: reckon(result),
      board: result.snapshot!.board,
      before: '0',
      after: String(result.score?.points ?? 0),
      total: result.score?.exact ?? '0',
      round: result.state.round,
      action: 1,
      motion: result.motion!,
      mastery: { ...result.state.mastery },
    });
    const who = [...markup.matchAll(/<td class="who">([^<]*)/g)].map((match) => match[1]);
    expect(who).toEqual(['red Stone', 'red Phantom’s ghost', 'red Phantom']);
  });
});

describe('three-stone and individual bonuses on spectral lines', () => {
  it('does not use a reflected center as a third inscription set or a different nature', () => {
    const game = grantEngraving(lay({
      board: { 0: 'red', 5: 'red' }, hand: ['red'], relics: ['bookends', 'bookends', 'communion', 'communion'],
    }), 1, 'looking-glass');
    Object.assign(game.board[0]!, { intrinsic: 'gold', type: 'amber' });
    Object.assign(game.hand[0], { intrinsic: 'gold', type: 'jasper' });
    const mill = only(place(game, 2));
    expect(mill.flats.filter(f => f.relic === 'bookends')).toEqual([]);
    expect(mill.factor).toBe(1);
  });

  it('pays stacked Census and Temple Step bonuses only to the stones around a ghost', () => {
    const game = haunt(lay({ board: { 1: 'red' }, hand: ['red'],
      relics: ['the-grand-census', 'the-grand-census', 'ancient-foundation', 'ancient-foundation'] }), 1, 2);
    const census = 4 * (allStones(game).length - 1);
    const mill = only(place(game, 0));
    expect(mill.parts.map(p => p.amount)).toEqual([10 + census, 10, 10 + census + 12]);
  });

  it('keeps ghosts out of the Ledger and duplicated Notch and Unadorned bonuses', () => {
    const game = lay({ board: { 0: 'red', 1: 'red' }, hand: ['blue'],
      relics: ['shopkeepers-ledger', 'ninth-notch', 'ninth-notch', 'the-unadorned', 'the-unadorned'] });
    const result = slide(onBoard(game, 1, { intrinsic: 'phantom' }), 1, 2);
    const mill = only(result);
    expect(mill.parts.map(p => p.amount)).toEqual([74, 10, 74]);
    const ids = [game.board[0]!.id, game.board[1]!.id];
    expect(result.state.ledger?.map(entry => entry.stoneId)).toEqual(ids);
    expect(result.state.memory.notched).toEqual(ids);
  });
});
