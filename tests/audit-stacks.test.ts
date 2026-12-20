import { describe, expect, it } from 'vitest';
import { activeRelics, arrangeBag, createRun, discardStone, drawChalk, editMeasure, grantRelic, handSize, leaveShop, moveStone, openingReserved,
  engraveCopy, placeStone, previewPlace, relocateEngraving, setTarget } from '../src/game/game';
import type { GameState, RelicId } from '../src/game/types';
import { forecastMultipliers, reckon, totalOf } from '../src/reckoning';
import { formatPoints } from '../src/game/points';
import { denTray, relicTray, thirtyMarks } from '../src/relictray';
import { asOrdinary, stone } from './helpers';

function table(...relics: RelicId[]) {
  const s = setTarget(asOrdinary(createRun(137, { challenges: false, keepsakes: false })), 999999);
  s.auspices = [];
  s.relics = relics;
  s.hand = s.hand.map(({ id }) => stone({ id }));
  for (const pos of [0, 2]) s.board[pos] = stone({ id: 'p' + pos });
  return s;
}

function play(state: GameState) {
  const preview = previewPlace(state, 0, 1);
  const result = placeStone(state, 0, 1);
  expect(result.ok).toBe(true);
  expect(result.score).toEqual(preview);
  return result;
}

describe('stacked scoring across the preview and table', () => {
  it('pays every Painted Span for two standing colors even without a resonance path', () => {
    const s = table('chromatic-bridge', 'chromatic-bridge');
    for (const pos of [8, 9, 10]) s.board[pos] = stone({ id: 'p' + pos, color: 'blue' });
    s.completedMills = [4];
    const score = play(s).score!;
    expect(score.mills).toHaveLength(1);
    expect(score.bonuses.find(b => b.relic === 'chromatic-bridge')?.amount).toBe(120);
  });

  it('Treasury copies the Red King without overshooting its target or creating value at the Forge', () => {
    const s = grantRelic(table('the-red-king'), 'philosophers-cabinet');
    s.board[0]!.baseValue = 40;
    expect(play(s).state.board.slice(0, 3).map(x => x?.baseValue)).toEqual([40, 40, 40]);
    s.engravings[1] = ['forge'];
    expect(play(s).state.board.slice(0, 3).map(x => x?.baseValue)).toEqual([1, 118, 1]);
  });

  it('shares the strongest stack at the Wedding without recutting a matching stone', () => {
    const s = table('the-alchemical-marriage');
    Object.assign(s.board[0]!, { type: 'sapphire', enhancements: ['sapphire'] });
    Object.assign(s.board[2]!, { intrinsic: 'gold', type: 'sapphire' });
    s.hand[0].intrinsic = 'trickster';
    s.engravings[1] = ['echo'];
    const result = play(s);
    expect(result.score!.mills[0].parts.map(p => p.amount)).toEqual([60, 60, 60, 60, 60]);
    expect(result.state.board[1]?.type).toBe('ordinary');
  });

  it('keeps a dormant receipt while paying an awake stone just once across repeats', () => {
    const s = editMeasure(table('tax-rebate', 'tax-rebate'), m => ({ ...m, dormant: [0] }));
    s.tithes = { p0: 8, p2: 3 };
    s.engravings[2] = ['echo', 'echo'];
    const result = play(s);
    expect(result.state.tithes).toEqual({ p0: 8 });
    expect(result.state.money - s.money).toBe(6);
  });
});

describe('The Closed Eye spends a stack on one action', () => {
  const eye = (...ids: RelicId[]) => editMeasure(table(...ids), m => ({ ...m, omens: ['closed-eye'] }));

  it('limits active uses while keeping the passive bag preview', () => {
    const s = eye('the-open-book', 'the-open-book');
    expect(thirtyMarks(s)['the-open-book']?.note).not.toContain('2 uses');
    const first = arrangeBag(s, [2, 1, 0]);
    expect(first.ok).toBe(true);
    expect(activeRelics(first.state)).toContain('the-open-book');
    expect(arrangeBag(first.state, [2, 1, 0]).reason).toBe('spent');
    expect(thirtyMarks(first.state)['the-open-book']?.state).toBe('spent');
  });

  it('spends a crossing only on a move that requires it', () => {
    const s = eye('ferryman', 'ferryman');
    const first = moveStone(s, 0, 7);
    expect(first.ok).toBe(true);
    const crossing = moveStone(first.state, 7, 12);
    expect(crossing.ok).toBe(true);
    expect(moveStone(crossing.state, 12, 7).ok).toBe(false);
  });

  it('spends The Last Word only when an Eternal can repeat a neighbor', () => {
    const s = eye('the-last-word', 'the-last-word');
    s.board[0]!.intrinsic = 'eternal';
    const result = play(s);
    expect(result.score!.mills[0].parts).toHaveLength(9);
    expect(activeRelics(result.state)).not.toContain('the-last-word');
    const asleep = editMeasure(s, m => ({ ...m, dormant: [1, 2] }));
    expect(activeRelics(play(asleep).state)).toContain('the-last-word');
  });

  it('scoring an existing bonus leaves its growth trigger available', () => {
    const s = eye('scavenger', 'scavenger');
    s.relicGrowth = { scavenger: 20 };
    const first = play(s);
    expect(first.score!.points).toBe(50);
    const discarded = discardStone(first.state, 0).state;
    expect(discarded.relicGrowth?.scavenger).toBe(30);
    expect(discardStone(discarded, 0).state.relicGrowth?.scavenger).toBe(30);
  });
});

describe('large stacks', () => {
  it('keeps the exact multiplier in the forecast', () => {
    const result = play(table(...Array(40).fill('opening-move')));
    expect(forecastMultipliers(result.score!.mills)).toEqual(['×' + formatPoints(String(3n ** 40n))]);
  });

  it('keeps a third-power ring stack exact through a breakthrough and the receipt', () => {
    const s = table(...Array(40).fill('crown-of-rings'));
    for (const pos of [3, 4, 5, 6, 7]) s.board[pos] = stone({ id: 'p' + pos });
    s.memory.rings = [1];
    s.ringsAwarded = [false, true, false];
    s.progress!.breakthroughs['perfect-ring'] = 1;
    const result = play(s);
    const ring = result.score!.achievements.find(a => a.id === 'perfect-ring')!;
    const base = 1000n * 3n ** 40n;
    expect(ring.baseExact).toBe(String(base));
    expect(ring.exact).toBe(String(base * BigInt(ring.breakthrough!)));
    expect(totalOf(reckon(result))).toBe(BigInt(result.score!.exact));
  });

  it('scores formation bonuses even beyond floating point range', () => {
    const s = table(...Array(1024).fill('the-rosetta-stone'));
    s.mastery.simple = 2;
    const result = play(s);
    const total = 30n + 30n * 2n ** 1024n;
    expect(result.score!.exact).toBe(String(total));
    expect(totalOf(reckon(result))).toBe(total);
  });
});

it('rejects invalid destinations without consuming a stone, engraving or use', () => {
  const s = table('ferryman', 'the-wandering-sigil');
  s.engravings[0] = ['royal', 'royal'];
  const shop = setTarget(s, 0);
  for (const to of [NaN, 1.5]) {
    expect(moveStone(s, 0, to).ok).toBe(false);
    expect(relocateEngraving(shop, 0, to).ok).toBe(false);
  }
  const valid = relocateEngraving(shop, 0, 3);
  expect(valid.state.engravings[0]).toEqual(['royal']);
  expect(valid.state.engravings[3]).toEqual(['royal']);
});

it('removes only the Chalk that scored, keeping the other drawing for its own mill', () => {
  const s = table('chalk', 'chalk');
  s.board[2] = null;
  const first = drawChalk(s, 1).state;
  const both = drawChalk(first, 9).state;
  expect(both.board[1]?.id).not.toBe(both.board[9]?.id);
  const scored = placeStone(both, 0, 2).state;
  expect(scored.board[1]).toBeNull();
  expect(scored.board[9]?.chalk).toBe(true);
  expect(scored.actions).toBe(s.actions - 1);
  const next = placeStone(scored, 1, 8).state;
  const end = placeStone(next, 2, 10);
  expect(end.score?.mills).toHaveLength(1);
  expect(end.state.board[9]).toBeNull();
});

it('previews anchored draws and refills both Satchels after temporary slots are spent', () => {
  const shop = setTarget(table('satchel', 'satchel', 'the-wax-seal'), 0);
  const capacity = handSize(table()) + 2;
  shop.anchored = shop.bag.slice(0, capacity + 3).map(s => s.id);
  const preview = openingReserved(shop);
  let s = leaveShop(shop);
  expect(handSize(s)).toBe(capacity);
  expect(preview).toEqual(s.hand);
  expect(s.hand).toHaveLength(capacity + 2);
  for (const pos of [0, 4, 8]) s = placeStone(s, 0, pos).state;
  expect(s.hand).toHaveLength(capacity);
});

describe('Choosing one engraving from a stack', () => {
  it('offers both lines of a Double, without duplicate choices or cross-line copies', () => {
    const s = table('the-self-cutting-burin');
    s.board[9] = stone({ id: 'p9' });
    s.board[17] = stone({ id: 'p17' });
    s.engravings[0] = ['royal', 'royal'];
    s.engravings[9] = ['gilded', 'gilded'];
    const result = play(s);
    expect(result.score?.double).toBe(true);
    const formed = result.state;
    const options = relicTray(formed, null, null)!.choices.filter(c => c.relic === 'the-self-cutting-burin');
    expect(options.map(c => c.arg).sort()).toEqual(['0:1:royal', '0:2:royal', '9:17:gilded', '9:1:gilded']);
    expect(engraveCopy(formed, 0, 17, 'royal').ok).toBe(false);
    const copied = engraveCopy(formed, 9, 17, 'gilded');
    expect(copied.ok).toBe(true);
    expect(copied.state.engravings[17]).toEqual(['gilded']);
    expect(copied.state.engravings[9]).toEqual(['gilded', 'gilded']);
    expect(engraveCopy(copied.state, 0, 2, 'royal').ok).toBe(false);
  });

  it('merges identical copy outcomes but keeps distinct origins when moving an engraving', () => {
    const s = table('the-self-cutting-burin', 'the-wandering-sigil');
    s.engravings[0] = ['royal', 'royal', 'echo'];
    s.engravings[2] = ['royal'];
    const formed = play(s).state;
    const options = relicTray(formed, null, null)!.choices.filter(c => c.relic === 'the-self-cutting-burin');
    expect(options.map(c => c.arg)).toEqual(['0:1:royal', '0:1:echo']);
    const shop = setTarget(formed, 0);
    const entries = denTray(shop, null, true)!.sigil!.options;
    expect(entries.map(e => e.arg)).toEqual(['from:0:royal', 'from:0:echo', 'from:2:royal', 'back']);
  });
});

describe('inscriptions on three real stones', () => {
  it('requires three stones for Brotherhood even with matched stacks at both ends', () => {
    const game = table('the-empty-seat', 'brotherhood', 'brotherhood');
    game.board[2] = null;
    game.board[0]!.type = game.hand[0].type = 'amber';
    game.board[0]!.enhancements = game.hand[0].enhancements = ['amber'];
    const result = placeStone(game, 0, 2);
    expect(result.score).toEqual(previewPlace(game, 0, 2));
    expect(result.score?.mills[0]).toMatchObject({ seat: 1, total: 10, factor: 1 });
    expect(result.score?.relics).not.toContain('brotherhood');
  });

  it('compares inscription types for Communion and keeps copy counts for scoring', () => {
    const game = table('communion', 'communion', 'brotherhood', 'brotherhood');
    for (const piece of [game.board[0]!, game.hand[0], game.board[2]!]) piece.type = 'sapphire';
    game.hand[0].enhancements = ['sapphire'];
    game.board[2]!.enhancements = ['sapphire', 'sapphire'];
    const same = play(game).score!.mills[0];
    expect(same.parts.map(p => p.amount)).toEqual([35, 60, 85]);
    expect(same.factor).toBe(9);
    game.hand[0].enhancements.push('amber');
    game.board[2]!.enhancements.push('jasper');
    expect(play(game).score!.mills[0].factor).toBe(36);
  });
});
