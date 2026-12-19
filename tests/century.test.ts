import { describe, expect, it } from 'vitest';
import { RELIC_DEFS } from '../src/game/defs';
import {
  allStones, buyService, createRun, discardStone, drawKeepsake, editMeasure, grantRelic, leaveShop,
  moveStone, moveTargets, placeStone, previewMove, previewPlace, restockShop, setTarget,
} from '../src/game/game';
import type { Color, GameState, RelicId } from '../src/game/types';
import { reckon } from '../src/reckoning';
import { relicMarks } from '../src/discardview';
import { asOrdinary, stone } from './helpers';

function run(...relics: RelicId[]): GameState {
  const state = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
  return { ...state, relics, auspices: [], target: 99999, targetExact: '99999' };
}

function setup(color: Color, ...relics: RelicId[]) {
  const state = run(...relics);
  for (const pos of [0, 1]) state.board[pos] = stone({ id: 'p' + pos, color });
  state.hand[0] = { ...state.hand[0], color };
  return state;
}

it('banks Vault growth for each full $10 before Measure rewards', () => {
  for (const money of [9, 10, 19, 20, 29, 30]) {
    const cleared = setTarget({ ...run('vault'), money }, 0);
    expect(cleared.relicGrowth?.vault ?? 0).toBe(8 * Math.floor(money / 10));
  }
});

describe('starting relics', () => {
  it('uses the separate seeded 65/30/5 stream and avoids incompatible starts', () => {
    const counts = { uncommon: 0, rare: 0, legendary: 0, common: 0 };
    const seen = new Set<RelicId>();
    for (let seed = 0; seed < 10000; seed++) {
      const id = drawKeepsake(seed);
      seen.add(id);
      counts[RELIC_DEFS[id].rarity]++;
    }
    expect(counts.common).toBe(0);
    expect(Math.abs(counts.legendary - 500)).toBeLessThan(100);
    expect(Math.abs(counts.rare - 3000)).toBeLessThan(150);
    expect(Math.abs(counts.uncommon - 6500)).toBeLessThan(150);
    for (const id of ['small-fortune', 'the-chisel', 'brotherhood', 'the-wild-court'] as const) expect(seen.has(id)).toBe(false);
  });

  it('turns plain stones into support without changing bag size', () => {
    const gifts = [
      ['gilded-lineage', 'gold'], ['redoubled', 'ruby'], ['second-life', 'ember'],
      ['event-horizon', 'void'], ['kings-decree', 'crown'], ['looking-glass', 'mirror'],
      ['understudy', 'trickster'], ['haunted-ground', 'phantom'],
    ] as const;
    for (const [id, nature] of gifts) {
      const bag = allStones(grantRelic(run(), id));
      expect(bag).toHaveLength(12);
      expect(bag.some(stone => stone.intrinsic === nature)).toBe(true);
    }
    expect(allStones(grantRelic(run(), 'royal-blood')).filter(s => s.intrinsic === 'ruby')).toHaveLength(2);
  });
});

describe('growing relics and colors', () => {
  it('grows only after scoring, survives the Workshop and sleeps under the Hollow', () => {
    const state = setup('red', 'apprentice', 'historian', 'crimson-harvest', 'glass-house');
    const first = placeStone(state, 0, 2);
    expect(first.score).toEqual(previewPlace(state, 0, 2));
    expect(first.score?.points).toBe(90);
    expect(first.state.board[0]?.baseValue).toBe(13);
    expect(first.state.relicGrowth).toEqual({ apprentice: 8, historian: 8 });
    expect(relicMarks(first.state).historian?.figure).toBe('+8');
    const quiet = discardStone(first.state, 0).state;
    expect(quiet.memory.shattered).toBe(true);
    const next = leaveShop(setTarget(quiet, 0));
    expect(next.relicGrowth).toEqual(first.state.relicGrowth);
    expect(next.memory.shattered).toBeFalsy();
    state.relicGrowth = next.relicGrowth;
    expect(previewPlace(state, 0, 2)?.points).toBe(138);
    const hollow = editMeasure(state, m => ({ ...m, omens: ['hollow'] }));
    expect(previewPlace(hollow, 0, 2)?.points).toBe(30);
  });

  it('counts only direct mills for color payouts', () => {
    const blue = setup('blue', 'blue-moon');
    blue.memory.colorsScored = { blue: 2 };
    const third = placeStone(blue, 0, 2);
    expect(third.state.actions).toBe(blue.actions);
    expect(reckon(third).some(beat => beat.kind === 'action' && beat.relics.includes('blue-moon'))).toBe(true);
    const green = setup('green', 'emerald-ledger');
    expect(placeStone(green, 0, 2).state.money).toBe(green.money + 1);
    green.memory.colorsScored = { green: 2 };
    expect(placeStone(green, 0, 2).state.money).toBe(green.money + 1);
  });

  it('awards permanent growth once for crossing the target on the final action', () => {
    const state = setup('red', 'survivor');
    state.actions = 1;
    const result = placeStone(setTarget(state, 30), 0, 2);
    expect(result.state.relicGrowth?.survivor).toBe(50);
    expect(result.state.phase).toBe('shop');
  });

  it('tracks discard earnings, growth and the interest remainder', () => {
    const state = run('scavenger', 'fools-gold', 'compound-interest');
    state.interestRemainder = 9;
    state.hand[0].intrinsic = 'gold';
    const next = discardStone(state, 0).state;
    expect(next.money).toBe(state.money + 3);
    expect(next.interestRemainder).toBe(2);
    expect(next.relicGrowth).toEqual({ scavenger: 5, 'compound-interest': 5 });
  });
});

describe('movement and innate synergies', () => {
  it('uses a free passage before spending a crossing, while respecting binding', () => {
    const state = run('secret-passage', 'ferryman');
    state.board[0] = stone({ id: 'a' });
    const bound = editMeasure(state, m => ({ ...m, bound: [0] }));
    expect(moveTargets(bound, 0)).toEqual([]);
    const through = moveStone(state, 0, 4).state;
    expect(through.memory.crossingSpent).toBeFalsy();
    const across = moveStone(through, 4, 19);
    expect(across.score).toEqual(previewMove(through, 4, 19));
    expect(across.state.memory.crossingSpent).toBe(true);
    expect(moveTargets(across.state, 19)).not.toContain(4);
    expect(moveStone(across.state, 19, 4).ok).toBe(false);
  });

  it('teaches the swap partner and expires a ghost after three further actions', () => {
    const state = run('understudy', 'haunted-ground');
    state.board[0] = stone({ id: 'a', intrinsic: 'trickster' });
    state.board[1] = stone({ id: 'b' });
    state.board[4] = stone({ id: 'c', intrinsic: 'phantom' });
    const swapped = moveStone(state, 0, 1).state;
    expect(swapped.actions).toBe(state.actions - 1);
    expect(swapped.memory.understudies).toEqual(['b']);
    const back = moveStone(swapped, 0, 1).state;
    expect(back.actions).toBe(state.actions - 2);
    let next = moveStone(back, 4, 5).state;
    for (let n = 3; n > 0; n--) {
      expect(next.board[4]?.ghostActions).toBe(n);
      next = discardStone(next, 0).state;
    }
    expect(next.board[4]).toBeNull();
  });

  it('lets a Mirror borrow value and a Pearl share growth off the board', () => {
    const state = setup('red', 'looking-glass', 'royal-blood');
    state.board[0] = stone({ id: 'ruby', intrinsic: 'ruby', baseValue: 40 });
    state.board[1] = stone({ id: 'mirror', intrinsic: 'mirror' });
    state.bag[2].intrinsic = 'ruby';
    const sibling = state.bag[2].id;
    const result = placeStone(state, 0, 2);
    expect(result.score?.points).toBe(130);
    expect(allStones(result.state).find(s => s.id === sibling)?.baseValue).toBe(15);
    const growth = reckon(result).find(beat => beat.kind === 'growth');
    expect(growth?.stones.find(s => s.stoneId === sibling)).toMatchObject({ before: 10, after: 15 });
  });

  it('shares only a spent Ember and respects The Rekindling', () => {
    const state = setup('red', 'furnace');
    state.board[1]!.intrinsic = 'ember';
    expect(placeStone(state, 0, 2).state.board[0]?.baseValue).toBe(15);
    state.relics.push('second-life');
    expect(placeStone(state, 0, 2).state.board[0]?.baseValue).toBe(10);
  });

  it('recognizes a neighboring mill without requiring the Crown to stand in both', () => {
    const state = setup('red', 'kings-decree');
    state.board[1]!.intrinsic = 'crown';
    for (const pos of [8, 9, 10]) state.board[pos] = stone({ id: 'b' + pos, color: 'blue' });
    state.completedMills = [4];
    expect(previewPlace(state, 0, 2)?.mills[0].factor).toBe(2);
  });

  it('awards Bridge mastery after the qualifying mill', () => {
    const state = run('the-keystone');
    for (const pos of [6, 7, 0, 22, 23, 16]) state.board[pos] = stone({ id: 's' + pos });
    state.completedMills = [3, 11];
    state.hand[0].color = 'red';
    const result = placeStone(state, 0, 15);
    expect(result.state.mastery.bridge).toBe(state.mastery.bridge + 1);
    expect(result.score?.mills[0].factor).toBe(4);
  });
});

describe('Workshop and recovery', () => {
  it('credits a cull once and shares every point without losing the remainder', () => {
    const state = setTarget(run('ransom', 'event-horizon', 'butcher', 'ashes-to-ashes', 'miser'), 0);
    state.bag[0].baseValue = 17;
    state.bag[1].intrinsic = 'void';
    const index = state.shop!.services.findIndex(offer => offer.id === 'cull');
    const result = buyService(state, index, state.bag[0].id, null);
    expect(result.ok).toBe(true);
    expect(result.state.money).toBe(state.money + 3);
    expect(result.state.bag.reduce((sum, s) => sum + s.baseValue, 0)).toBe(110 + 17 + 17);
    expect(leaveShop(result.state).relicGrowth).toEqual({ 'ashes-to-ashes': 15 });
  });

  it('gives one additional free restock and counts plain stones on the next deal', () => {
    const state = setTarget(run('shopkeepers-favor', 'miser', 'common-man'), 0);
    const free = restockShop(state).state;
    expect(free.money).toBe(state.money);
    const extra = restockShop(free).state;
    expect(extra.money).toBe(free.money);
    const paid = restockShop(extra).state;
    expect(paid.money).toBe(free.money - 2);
    const next = leaveShop(paid);
    expect(next.relicGrowth?.miser).toBe(20);
    expect(next.actions).toBe(leaveShop(setTarget(run(), 0)).actions + 2);
  });

  it('gives only one replay per Attempt', () => {
    const state = run('last-rites');
    const first = discardStone({ ...state, actions: 1 }, 0);
    expect(first.replayed).toBe(true);
    expect(first.state.actions).toBe(state.openingActions + 5);
    expect(discardStone({ ...first.state, actions: 1 }, 0).state.phase).toBe('defeat');
  });
});

describe('relic audit adjustments', () => {
  it('pays Sleight on a Trickster placement without needing a swap', () => {
    const state = setup('red', 'sleight-of-hand');
    state.hand[0].intrinsic = 'trickster';
    const result = placeStone(state, 0, 2);
    expect(result.score).toEqual(previewPlace(state, 0, 2));
    expect(result.score?.points).toBe(60);
  });

  it('borrows both plain neighbors’ inscriptions and the stronger base without altering the Mirror', () => {
    const state = setup('red', 'hall-of-mirrors', 'looking-glass');
    state.board[0]!.type = 'golden';
    state.board[1]!.intrinsic = 'mirror';
    state.hand[0].type = 'emerald';
    state.hand[0].baseValue = 45;
    const result = placeStone(state, 0, 2);
    const mirror = result.score?.mills[0].parts.find(part => part.stoneId === 'p1');
    expect(mirror?.notes).toContain('Base 90 (Dee\'s Black Mirror)');
    expect(mirror?.notes.some(note => note.includes('Open sides'))).toBe(true);
    expect(result.score?.money.filter(gain => gain.source === 'Gilded')).toHaveLength(2);
    expect(result.state.board[1]).toMatchObject({ baseValue: 10, type: 'ordinary' });
    expect(result.score?.mills[0].flats).toContainEqual({ relic: 'hall-of-mirrors', label: 'Hall of Mirrors', amount: 20 });
  });

  it('only doubles a borrowed base and respects the Hollow', () => {
    const state = setup('red', 'looking-glass');
    state.board[1]!.intrinsic = 'mirror';
    expect(previewPlace(state, 0, 2)?.points).toBe(30);
    state.hand[0].baseValue = 40;
    expect(previewPlace(state, 0, 2)?.points).toBe(130);
    const hollow = editMeasure(state, m => ({ ...m, omens: ['hollow'] }));
    expect(previewPlace(hollow, 0, 2)?.points).toBe(90);
  });

  it('rewards a second color without resonance and refunds Spectrum separately', () => {
    const state = setup('red', 'threefold-pact', 'chromatic-bridge');
    for (const pos of [8, 9, 10]) state.board[pos] = stone({ id: 'b' + pos, color: 'blue' });
    state.completedMills = [4];
    state.memory.colorsScored = { blue: 1 };
    const second = placeStone(state, 0, 2);
    expect(second.state.actions).toBe(state.actions);
    expect(second.score?.resonance).toHaveLength(0);
    expect(second.score?.bonuses).toContainEqual({ relic: 'chromatic-bridge', amount: 60, label: 'The Painted Span' });
    expect(second.score?.points).toBe(90);
    const next = second.state;
    for (const pos of [16, 17]) next.board[pos] = stone({ id: 'g' + pos, color: 'green' });
    next.hand[0].color = 'green';
    const third = placeStone(next, 0, 18);
    expect(third.state.actions).toBe(next.actions);
    expect(third.state.spectrumAwarded).toBe(true);
    expect(third.score?.bonuses).toContainEqual({ relic: 'chromatic-bridge', amount: 90, label: 'The Painted Span' });
    expect(third.state.mastery.simple).toBe(next.mastery.simple + 1);
    expect(third.extraActions).toEqual([{ relic: 'threefold-pact', count: 1 }]);
  });
});

describe('starting relic fairness', () => {
  it('leaves Workshop dependencies out and deals any transformed stone immediately', () => {
    const seen = new Set<RelicId>();
    let transformed = 0;
    for (let seed = 1; seed <= 10000; seed++) {
      const id = drawKeepsake(seed);
      if (seen.has(id)) continue;
      seen.add(id);
      const state = createRun(seed);
      const bare = createRun(seed, { keepsakes: false });
      expect(state.startingRelic).toBe(id);
      expect(bare.startingRelic).toBeUndefined();
      expect(state.challenge.measure).toEqual(bare.challenge.measure);
      expect(state.auspices).toEqual(bare.auspices);
      expect(state.rng).toEqual(bare.rng);
      for (const stone of allStones(state)) {
        const original = allStones(bare).find(s => s.id === stone.id)!;
        if (stone.intrinsic === original.intrinsic && stone.color === original.color) continue;
        transformed++;
        expect(state.hand).toContainEqual(stone);
        if (stone.color !== 'prismatic') expect(allStones(state).filter(s => s.color === stone.color).length).toBeGreaterThanOrEqual(3);
      }
      expect(leaveShop(setTarget(state, 0)).startingRelic).toBe(id);
    }
    expect(transformed).toBeGreaterThan(10);
    for (const id of ['counterweight', 'vault', 'smuggler', 'appraiser', 'the-lapidary', 'the-single-cut', 'the-inheritance', 'cabinet'] as const) {
      expect(seen.has(id)).toBe(false);
    }
  });
});
