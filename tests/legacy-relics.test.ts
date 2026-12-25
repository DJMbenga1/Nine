import { expect, it } from 'vitest';
import { asOrdinary, stone } from './helpers';
import { relicPrice } from '../src/game/defs';
import type { RelicId } from '../src/game/types';
import { relicTray } from '../src/relictray';
import * as g from '../src/game/game';

function line(...relics: RelicId[]) {
  const s = g.setTarget(asOrdinary(g.createRun(14, { challenges: false, keepsakes: false })), 999999);
  s.auspices = [];
  s.relics = relics;
  s.hand = s.hand.map(x => stone({ id: x.id }));
  s.board[0] = stone({ id: 'a' });
  s.board[2] = stone({ id: 'b' });
  return s;
}

it.each(['red', 'green', 'blue'] as const)('old Pyre counts only matching %s discards and leaves them intact', color => {
  const s = line('the-pyre');
  expect(relicPrice('the-pyre')).toBe(5);
  s.board[0]!.color = s.board[2]!.color = s.hand[0].color = color;
  s.discard = [stone({ id: 'c', color, baseValue: 35 }), stone({ id: 'd', color }),
    stone({ id: 'e', color: color === 'red' ? 'blue' : 'red' })];
  expect(g.previewPlace(s, 0, 1)?.points).toBe(75);
  const result = g.placeStone(s, 0, 1);
  expect(result.score?.points).toBe(75);
  expect(result.state.discard).toEqual(s.discard);
});

it('Amber rewards only the longest uninterrupted stay, breaking ties by point', () => {
  const s = line('amber-resin');
  expect(relicPrice('amber-resin')).toBe(5);
  s.memory.tenure[2] = 5;
  s.memory.tenure[0] = 4;
  const banked = g.setTarget(s, 0);
  expect(banked.bag.find(x => x.id === 'b')?.baseValue).toBe(20);
  expect(banked.bag.find(x => x.id === 'a')?.baseValue).toBe(10);
  s.memory.tenure[0] = 5;
  expect(g.setTarget(s, 0).bag.find(x => x.id === 'a')?.baseValue).toBe(20);
});

it('the Cistern counts earlier mills by point and caps the award at 30 per stone', () => {
  const s = line('the-reservoir');
  const first = g.placeStone(s, 0, 1);
  expect(first.score?.points).toBe(30);
  const away = g.moveStone(first.state, 2, 3).state;
  expect(g.moveStone(away, 3, 2).score?.points).toBe(75);
  s.memory.reservoir.fill(6);
  expect(g.previewPlace(s, 0, 1)?.points).toBe(120);
});

it('the Polymath grows each participant once for the new direct formation', () => {
  const first = g.placeStone(line('the-polymath'), 0, 1).state;
  const restore = (s: typeof first) => g.moveStone(g.moveStone(s, 2, 3).state, 3, 2).state;
  const second = restore(first);
  for (const s of [second, restore(second)]) expect(s.board.slice(0, 3).map(x => x?.baseValue)).toEqual([15, 15, 15]);
});

it('the Turning Key scores a free swap only once, including after another paid move', () => {
  const s = line('the-reversal');
  s.board[1] = stone({ id: 'c', color: 'blue' });
  s.board[20] = stone({ id: 'd' });
  expect(relicTray(s, null, null)?.keys.filter(key => key.arg === 'swap-source')).toHaveLength(1);
  expect(relicTray(s, { kind: 'swap-source' }, null)?.choices.some(choice => choice.arg === 'reverse:1')).toBe(true);
  expect(relicTray(s, { kind: 'reverse', from: 1 }, null)?.choices.some(choice => choice.arg === 'swap:1:20')).toBe(true);
  const result = g.reverseStones(s, 1, 20);
  expect(result.state.actions).toBe(s.actions);
  expect(result.score?.points).toBeGreaterThan(0);
  expect(g.reversalSteps(g.moveStone(result.state, 2, 3).state)).toEqual([]);
});

it('Kircher’s Mask copies a chosen face for one placement and unmasks it on departure', () => {
  const s = line('the-doppelganger');
  s.hand[0].color = 'blue';
  s.board[20] = stone({ id: 'model', type: 'quartz', baseValue: 60 });
  const selected = g.chooseCopy(s, 20);
  const placed = g.placeStone(selected, 0, 1);
  expect(placed.score?.points).toBeGreaterThan(0);
  expect(g.previewPlace(selected, 0, 1)?.points).toBe(placed.score?.points);
  expect(placed.state.board[1]).toMatchObject({ id: s.hand[0].id, color: 'red', type: 'quartz', baseValue: 60 });
  expect(g.copySources(placed.state)).toEqual([]);
  expect(g.moveStone(placed.state, 1, 9).state.board[9]).toMatchObject(s.hand[0]);
});

it('the Wake allows a final free pull or a decline, and never a third pull', () => {
  const s = line('the-wake');
  s.board[0] = s.board[2] = null;
  for (const pos of [1, 8, 10, 9]) s.board[pos] = stone({ id: 'p' + pos, color: pos === 9 ? 'blue' : 'red' });
  s.actions = 1;
  const offered = g.moveStone(s, 9, 17).state;
  expect(g.pullTargets(offered)).toContain(1);
  expect(g.declineWhirlpool(offered).phase).toBe('defeat');
  const pulled = g.pullStone(offered, 1);
  expect(pulled.score?.points).toBeGreaterThan(0);
  expect(pulled.state.actions).toBe(0);
  expect(pulled.state.memory.wakeUses).toBe(1);
  s.memory.wakeUses = 2;
  expect(g.moveStone(s, 9, 17).state.phase).toBe('defeat');
});

it('tracks the chosen model through a slide without using the Mask on the slide itself', () => {
  const s = line('the-doppelganger');
  s.hand[0].color = 'blue';
  s.board[20] = stone({ id: 'model', type: 'quartz', baseValue: 60 });
  const moved = g.moveStone(g.chooseCopy(s, 20), 20, 21).state;
  expect(moved.memory.copyFrom).toBe(21);
  expect(g.placeStone(moved, 0, 1).score?.points).toBe(180);
});

it('can use the Wake when a retired Magnetic inscription is dormant', () => {
  const s = line('the-wake');
  s.board[1] = stone({ id: 'slider', color: 'blue', type: 'magnetic' });
  s.actions = 1;
  const dormant = g.editMeasure(s, m => ({ ...m, dormant: [9] }));
  const slide = g.moveStone(dormant, 1, 9);
  expect(slide.state.memory.magnet?.wake).toBe(true);
  expect(g.pullTargets(slide.state)).toEqual([0, 2]);
});

it('credits a Compass placement with its first stay without aging other stones', () => {
  const s = line('amber-resin', 'the-compass');
  s.memory.compassStone = s.hand[0].id;
  s.memory.tenure[0] = 3;
  const result = g.placeStone(s, 0, 1);
  expect(result.state.memory.tenure.slice(0, 2)).toEqual([3, 1]);
});

it('reports the free swap as spent under the Closed Eye, even on a quiet swap', () => {
  const s = g.editMeasure(line('the-reversal'), m => ({ ...m, omens: ['closed-eye'] }));
  const next = g.reverseStones(s, 0, 2).state;
  expect(g.activeRelics(next)).not.toContain('the-reversal');
});

it('spends Wake uses only on accepted pulls and honors the Closed Eye cap', () => {
  const s = line('the-wake');
  s.board[1] = stone({ id: 'slider', color: 'blue' });
  const closed = g.editMeasure(s, m => ({ ...m, omens: ['closed-eye'] }));
  const offered = g.moveStone(closed, 1, 9).state;
  expect(g.relicUsesLeft(g.declineWhirlpool(offered), 'the-wake')).toBe(1);
  expect(g.relicUsesLeft(g.pullStone(offered, 0).state, 'the-wake')).toBe(0);
  const normal = g.moveStone(s, 1, 9).state;
  expect(g.relicUsesLeft(g.pullStone(normal, 0).state, 'the-wake')).toBe(1);
});

it.each(['choose', 'clear'] as const)('lets you %s a Mask model to save a final Compass placement', change => {
  const s = line('the-doppelganger', 'the-compass');
  s.memory.compassStone = s.hand[0].id;
  s.hand[0].color = change === 'choose' ? 'blue' : 'red';
  s.board[20] = stone({ id: 'model', color: 'blue' });
  const ready = change === 'choose' ? s : g.chooseCopy(s, 20);
  const locked = g.editMeasure(ready, m => ({
    ...m, sealed: ready.board.flatMap((x, i) => !x && i !== 1 ? [i] : []),
    locked: [{ pos: 1, color: 'red' }],
  }));
  const last = g.setActions(g.setTarget(locked, 30), 0);
  expect(g.placementTargets(last, 0)).toEqual([]);
  expect(last.phase).toBe('playing');
  const changed = g.chooseCopy(last, change === 'choose' ? 0 : undefined);
  expect(g.placeStone(changed, 0, 1).outcome).toBe('win');
});

it('does not prolong a lost Measure just because the Mask is available', () => {
  const s = line('the-doppelganger', 'the-compass');
  s.memory.compassStone = s.hand[0].id;
  const locked = g.editMeasure(s, m => ({ ...m, locked: s.board.map((_, pos) => ({ pos, color: 'blue' })) }));
  expect(g.setActions(locked, 0).phase).toBe('defeat');
});

it('awards Fossil Resin consistently when the Tablet clears a Nexus Measure', () => {
  const s = asOrdinary(g.createRun(14, { board: 'nexus', challenges: false, keepsakes: false }));
  s.relics = ['amber-resin', 'the-inverted-world'];
  s.auspices = [];
  for (const pos of [0, 1, 2, 24]) {
    s.board[pos] = stone({ id: 'p' + pos });
    s.memory.tenure[pos] = 1;
  }
  const ready = g.setTarget(s, 1);
  const auto = g.invertWorld(ready).state;
  const manual = g.endRound(g.invertWorld(g.setHoldRound(ready, true)).state);
  expect(auto.phase).toBe('shop');
  expect(manual.phase).toBe('shop');
  expect(auto.bag).toEqual(manual.bag);
});

it('keeps Turning Key previews and execution in sync for restricted and invalid points', () => {
  const s = line('the-reversal');
  s.board[4] = stone({ id: 'blue', color: 'blue' });
  s.board[6] = stone({ id: 'bound' });
  s.board[9] = stone({ id: 'ghost', spectral: true });
  const ready = g.editMeasure(s, m => ({ ...m, bound: [6], locked: [{ pos: 0, color: 'red' }] }));
  const steps = g.reversalSteps(ready);
  expect(steps).toEqual([{ from: 0, to: 2 }, { from: 2, to: 0 }, { from: 2, to: 4 }, { from: 4, to: 2 }]);
  const points = [-1, 0, 1, 2, 4, 6, 9, 100, NaN];
  for (const from of points) for (const to of points) {
    expect(g.reverseStones(ready, from, to).ok).toBe(steps.some(step => step.from === from && step.to === to));
  }
});
