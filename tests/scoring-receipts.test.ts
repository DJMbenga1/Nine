import { describe, expect, it } from 'vitest';
import { MILLS } from '../src/game/board';
import { createRun, discardPockets, discardStone, editMeasure, grantEngraving, leaveShop, placeStone, previewDiscard, previewPlace, retortStone, setTarget } from '../src/game/game';
import type { ActionResult, RelicId } from '../src/game/types';
import { forecastMultipliers, reckon, totalOf, winReceipt } from '../src/reckoning';
import { discardSlip } from '../src/discardview';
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
  it('previews and prints one Crown factor for the shared stone in a Linked Mill', () => {
    const game = line();
    game.board[2]!.intrinsic = 'crown';
    for (const p of [3, 4]) game.board[p] = stone({ id: 'p' + p, color: 'green' });
    game.completedMills = [1];
    game.scoredLines = [1];
    const preview = previewPlace(game, 0, 1);
    const result = placeStone(game, 0, 1);
    expect(result.score).toEqual(preview);
    expect(preview!.mills).toMatchObject([{ formation: 'linked', factor: 2 }]);
    expect(forecastMultipliers(preview!.mills)).toEqual(['×2']);
    const receipt = sheet(result);
    expect(receipt).toContain('Crown');
    expect(receipt).not.toContain('Crown ×2 ×2');
  });

  it('lists two Restorations when a Crown returns from The Retort to the same pair of lines', () => {
    const game = line();
    game.relics = ['the-retort'];
    game.hand[0].intrinsic = 'crown';
    for (const pos of [0, 9, 17]) game.board[pos] = stone({ id: 'p' + pos, color: 'green' });
    const first = placeStone(game, 0, 1);
    expect(sheet(first)).not.toContain('· Restored');
    const back = retortStone(first.state, 1).state;
    const again = placeStone(back, back.hand.length - 1, 1);
    expect(again.score!.mills.map(m => m.formation)).toEqual(['restoration', 'restoration']);
    const receipt = sheet(again);
    expect(receipt).toContain(`Restoration ${again.score!.exact}`);
    expect(receipt.match(/Restoration a green line, formed again/g)).toHaveLength(2);
    expect(receipt).not.toContain('Double Mill');
  });

  it('marks only the previously scored line and leaves a single Restoration unchanged', () => {
    const game = line();
    game.scoredLines = [0];
    expect(sheet(placeStone(game, 0, 1))).toContain('Restoration a green line, formed again');
    for (const pos of [9, 17]) game.board[pos] = stone({ id: 'p' + pos, color: 'green' });
    const result = placeStone(game, 0, 1);
    const receipt = sheet(result);
    const [restored, fresh] = result.score!.mills;
    expect(receipt).toContain(`Double Mill · Restored ${restored.total} + Double Mill ${fresh.total}`);
    expect(receipt).toContain('Double Mill · Restored a green line');
    expect(receipt).toContain('Double Mill a green line');
  });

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

  it.each(['single', 'Three Pockets'])('awards The Survivor once on a winning final Sundial discard (%s)', kind => {
    const game = line();
    game.relics = ['sundial', 'survivor', 'survivor', 'three-pockets', 'scavenger'];
    game.hand[1].color = 'red';
    game.hand[2].color = 'blue';
    game.actions = 1;
    game.memory = { ...game.memory, actionNumber: 3, sundial: { start: 1, exact: '60' } };
    const ready = setTarget(game, 60);
    const result = kind === 'single' ? discardStone(ready, 0) : discardPockets(ready, [0, 1, 2]);
    expect(result.outcome).toBe('win');
    expect(result.state.relicGrowth?.survivor).toBe(100);
    expect(result.state.relicGrowth?.scavenger).toBe(kind === 'single' ? 5 : 15);
    expect(result.snapshot?.score).toBe(60);
    expect(result.score?.exact).toBe('60');
    const gains = reckon(result).flatMap(beat => beat.kind === 'growth' ? beat.relicGains ?? [] : []);
    expect(gains.filter(g => g.relic === 'survivor')).toEqual([{ relic: 'survivor', amount: 100, total: 100 }]);
    expect(leaveShop(result.state).relicGrowth?.survivor).toBe(100);
    expect(ready.relicGrowth?.survivor).toBeUndefined();
    if (kind === 'single') {
      expect(previewDiscard(ready, 0)?.relicGrowth).toEqual(result.relicGrowth);
      expect(discardSlip(ready, 0)?.lines.find(l => l.relic === 'survivor')?.text).toContain('+100');
    }
  });

  it('keeps the original final-action rules for an early payout or a silenced Survivor', () => {
    const game = line();
    game.relics = ['sundial', 'survivor'];
    game.memory = { ...game.memory, actionNumber: 3, sundial: { start: 1, exact: '60' } };
    const ready = setTarget(game, 60);
    const early = discardStone({ ...ready, actions: 2 }, 0);
    expect(early.outcome).toBe('win');
    expect(early.state.relicGrowth?.survivor).toBeUndefined();
    const eye = editMeasure({ ...ready, actions: 1 }, m => ({ ...m, omens: ['closed-eye'] }));
    eye.memory.relicsSpent = ['survivor'];
    const spent = discardStone(eye, 0);
    expect(spent.outcome).toBe('win');
    expect(spent.state.relicGrowth?.survivor).toBeUndefined();
  });

  it('distinguishes a Pelican return from the replacement grown by The Inkwell', () => {
    const game = line();
    game.relics = ['the-pelican', 'the-pelican', 'the-inkwell'];
    game.hand[0].baseValue = 17;
    game.bag[0].baseValue = 10;
    const receipt = sheet(discardStone(game, 0));
    expect(receipt).toContain('The drawn stone: base 10 → 15');
    expect(receipt).toContain('The returned stone: base 17 → 68');
  });

  it.each([1, 2])('credits %i Pressed Flowers to the discarded stone, not the drawn one', count => {
    const game = line();
    const grown = 17 + 15 * count;
    const flowers: RelicId[] = Array(count).fill('pressed-flower');
    game.hand[0].baseValue = 17;
    game.bag[0].baseValue = 10;
    const play = (...relics: RelicId[]) => {
      const held = { ...game, relics: [...flowers, ...relics] };
      const slip = discardSlip(held, 0)!.lines;
      expect(slip).toContainEqual({ text: `The Pressed Flower: the discarded stone +${15 * count} base value`, tone: 'growth', relic: 'pressed-flower' });
      const result = discardStone(held, 0);
      return { result, slip, receipt: sheet(result), growth: reckon(result).filter(beat => beat.kind === 'growth') };
    };

    const alone = play();
    expect(alone.receipt).toContain(`The discarded stone: base 17 → ${grown}`);
    expect(alone.receipt).not.toContain('The drawn stone');
    expect(alone.growth).toMatchObject([{ relics: ['pressed-flower'], stones: [{ stoneId: 'p1', before: 17, after: grown }] }]);

    const inked = play('the-inkwell', 'foundling');
    expect(inked.receipt).toContain(`The discarded stone: base 17 → ${grown}`);
    expect(inked.receipt).toContain('The drawn stone: base 10 → 27');
    expect(inked.slip.filter(row => row.text.includes('the drawn stone')).map(row => row.relic)).toEqual(['foundling', 'the-inkwell']);

    const returned = play('the-pelican');
    expect(returned.receipt).toContain(`The returned stone: base 17 → ${2 * grown}`);
    expect(returned.growth).toMatchObject([{ relics: ['pressed-flower', 'the-pelican'], stones: [{ before: 17, after: 2 * grown, sources: [
      { label: 'The Pressed Flower', amount: 15 * count }, { label: 'The Pelican', amount: grown },
    ] }] }]);

    // The Phoenix raises the same stone again, in its own beat.
    game.bag.length = 1;
    const risen = play('the-phoenix');
    expect(risen.result.phoenix?.returned).toEqual(['p1']);
    expect(risen.receipt).toContain(`The discarded stone: base 17 → ${grown}`);
  });

  it('identifies the stone Bloodline grew in hand before drawing', () => {
    const game = line();
    game.relics = ['bloodline'];
    game.hand[0].color = game.board[0]!.color = game.board[2]!.color = 'red';
    game.hand[1] = stone({ id: 'held', color: 'red', baseValue: 10 });
    const receipt = sheet(placeStone(game, 0, 1));
    expect(receipt).toContain('Hand slot 2: base 10 → 15');
    expect(receipt).not.toContain('The drawn stone');
  });

  it('forecasts permanent growth from discard income at the Patient Purse threshold', () => {
    const game = line();
    game.relics = ['fools-gold', 'compound-interest', 'compound-interest'];
    game.hand[0].intrinsic = 'gold';
    game.interestRemainder = 9;
    const forecast = () => discardSlip(game, 0)?.lines.find(l => l.relic === 'compound-interest');
    expect(forecast()?.text).toContain('+10 permanently per mill');
    expect(discardStone(game, 0).state.relicGrowth?.['compound-interest']).toBe(10);
    game.interestRemainder = 0;
    expect(forecast()).toBeUndefined();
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
    for (const choice of [result, paid]) {
      const beats = reckon(choice);
      const income = beats.find(beat => beat.kind === 'money')!;
      expect(income.shownInOffer).toBe(true);
      expect(winReceipt(beats).folded.has(income)).toBe(false);
    }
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

  it('keeps every source visible when seventeen plays collapse into three rows', () => {
    const game = grantEngraving(line(), 0, 'echo');
    game.relics = ['the-last-word'];
    for (const piece of [game.board[0]!, game.board[2]!, game.hand[0]]) piece.intrinsic = 'eternal';
    const result = placeStone(game, 0, 1);
    const text = sheet(result);
    expect(text).toContain('Point I · green Eternal · 7 plays');
    expect(text).toContain('Echo');
    expect(text.match(/Eternal at point II · The Last Word/g)).toHaveLength(4);
    expect(text).toContain('+280');
    expect(result.score!.exact).toBe('380');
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
    expect(sheet(result)).toContain('Spectrum award Mastery V · 2,175 ×2 breakthrough +4350');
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
