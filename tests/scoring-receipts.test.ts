import { describe, expect, it } from 'vitest';
import { MILLS } from '../src/game/board';
import { createRun, discardStone, grantEngraving, placeStone, setTarget } from '../src/game/game';
import type { ActionResult } from '../src/game/types';
import { forecastMultipliers, reckon, totalOf } from '../src/reckoning';
import { reckoningMarkup } from '../src/view';
import { asOrdinary, stone } from './helpers';

function line() {
  const game = setTarget(asOrdinary(createRun(81, { challenges: false, keepsakes: false })), 999999);
  game.auspices = [];
  game.money = 11;
  game.hand[0] = stone({ id: 'p1', color: 'green' });
  game.board[0] = stone({ id: 'p0', color: 'green', baseValue: 40, intrinsic: 'malachite' });
  game.board[2] = stone({ id: 'p2', color: 'green' });
  return game;
}

function sheet(result: ActionResult) {
  const beats = reckon(result);
  expect(totalOf(beats)).toBe(BigInt(result.score!.exact));
  return reckoningMarkup({
    beats, board: result.snapshot!.board, before: '0', after: result.state.scoreExact, total: result.score!.exact,
    round: result.state.round, action: 1, motion: result.motion!, mastery: result.state.mastery,
  }).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
}

describe('scoring previews and receipts', () => {
  it('lists The Circlet draw with the stones, outside permanent growth', () => {
    const game = line();
    game.relics = ['the-circlet'];
    for (const pos of [4, 5, 6]) game.board[pos] = stone({ id: 'p' + pos });
    game.completedMills = [2];
    game.bag = [stone({ id: 'first' }), stone({ id: 'bonus', color: 'green' })];
    expect(sheet(placeStone(game, 0, 1))).toContain('Stones The Circlet · Drew an extra green stone.');
  });

  it('shows the subtotal after all direct scoring and triples it once', () => {
    const game = line();
    game.relics = ['equilibrium'];
    game.memory.equilibriumActive = true;
    expect(sheet(placeStone(game, 0, 1))).toContain('60 ×3 = 180 for the whole action');
  });

  it('triples a Sundial payout on a discard with exact arithmetic', () => {
    const game = line();
    game.relics = ['equilibrium', 'sundial'];
    game.memory = { ...game.memory, equilibriumActive: true, actionNumber: 2, sundial: { start: 0, exact: '9007199254740993' } };
    const result = discardStone(game, 0);
    expect(result.score!.exact).toBe('27021597764222979');
    expect(totalOf(reckon(result))).toBe(27021597764222979n);
  });

  it('multiplies repeated factors within each direct line only', () => {
    const game = line();
    for (const pos of [9, 17]) game.board[pos] = stone({ id: 'p' + pos, color: 'green' });
    game.relics = ['the-ninth-bell', 'twin-crown'];
    game.actions = 1;
    const mills = placeStone(game, 0, 1).score!.mills;
    expect(mills.map(m => m.factor)).toEqual([16, 16]);
    expect(forecastMultipliers(mills)).toEqual(['×16 per line']);
    expect(forecastMultipliers([{ factor: 4 }, { factor: 1 }])).toEqual(['Line 1 ×4', 'Line 2 ×1']);
    expect(forecastMultipliers([{ factor: 1 }])).toEqual([]);
  });

  it('records Forge before Malachite and separates mill income, payment and clear rewards', () => {
    const game = grantEngraving(line(), 0, 'forge');
    game.relics = ['emerald-ledger'];
    const result = placeStone(setTarget(game, 30), 0, 1);
    expect(sheet(result)).not.toContain('Malachite investment');
    const paid = result.investment!.invest(['p0'])!;
    expect(paid.state.phase).toBe('shop');
    const text = sheet(paid);
    expect(text).toContain('base 40 → 58 → 116');
    expect(text).toContain('The Forge +18 · Malachite ×2');
    expect(text).toContain('The Green Ledger +$1');
    expect(text).toContain('Malachite investment −$5 Purse at purchase $12 → $7');
    expect(paid.score!.exact).toBe(result.score!.exact);
  });

  it('charges only once per selected stone when investing in a Double', () => {
    const game = line();
    game.hand[0].intrinsic = 'malachite';
    for (const pos of [9, 17]) game.board[pos] = stone({ id: 'p' + pos, color: 'green' });
    const paid = placeStone(game, 0, 1).investment!.invest(['p0', 'p1'])!;
    expect(sheet(paid)).toContain('Malachite investment · 2 stones at $5 each −$10 Purse at purchase $11 → $1');
  });

  it('keeps every source visible when sixteen plays collapse into three rows', () => {
    const game = grantEngraving(line(), 0, 'echo');
    game.relics = ['the-last-word'];
    for (const piece of [game.board[0]!, game.board[2]!, game.hand[0]]) piece.intrinsic = 'eternal';
    const result = placeStone(game, 0, 1);
    const text = sheet(result);
    expect(text).toContain('Point 1 · green Eternal · 6 plays');
    expect(text).toContain('Echo');
    expect(text.match(/Eternal at point 2 · The Last Word/g)).toHaveLength(4);
    expect(text).toContain('+240');
    expect(result.score!.exact).toBe('340');
  });

  it('keeps the original mastery and breakthrough on a board formation', () => {
    const game = line();
    for (const [i, color] of (['red', 'blue', 'green'] as const).entries()) {
      for (const pos of MILLS[i * 4]) game.board[pos] = stone({ id: 's' + pos, color });
    }
    game.board[18] = null;
    game.completedMills = [0, 4];
    game.mastery.spectrum = 5;
    game.progress!.breakthroughs.spectrum = 1;
    const result = placeStone(game, 0, 18);
    expect(sheet(result)).toContain('Spectrum Mastery V · 2,175 ×2 breakthrough +4350');
  });

  it('applies The Returning Note to the whole replay including Ember, outside The Ninth Bell', () => {
    const game = line();
    game.actions = 1;
    game.relics = ['the-ninth-bell', 'the-returning-note'];
    game.board[0]!.intrinsic = 'ember';
    game.completedMills = game.scoredLines = [0];
    for (const pos of [1, 3]) game.board[pos] = stone({ id: 's' + pos, color: 'green' });
    const result = placeStone(game, 0, 4);
    expect(sheet(result)).toContain('120 ×5 · outside the mill multipliers +600');
  });
});
