import { afterEach, describe, expect, it } from 'vitest';
import {
  BALANCE,
  BALANCE_PRESETS,
  DEFAULT_BALANCE,
  HOURGLASS_ACTIONS,
  RELIC_OFFER_WEIGHTS,
  balanceId,
  useBalance,
  actionsForRound,
  relicOfferWeights,
  relicPrice,
  targetExactForRound,
  targetForRound,
} from '../src/game/defs';
import {
  activeRelics,
  allStones,
  buyRelic,
  continueEndless,
  createRun,
  forceChallenge,
  grantRelic,
  leaveShop,
  placeStone,
  restartRound,
  targetReached,
  setActions,
  setSchedule,
  setTarget,
} from '../src/game/game';
import { INSTRUMENT_DEFS, RECKONER_CARRY_CAP, carriedKnowledge } from '../src/game/instruments';
import { OMEN_DEFS, OMEN_POOLS } from '../src/game/omens';
import type { GameState, InstrumentId, OmenId, RelicId } from '../src/game/types';
import { startingActions } from '../src/strain';
import { arrange, colorsBySize } from './helpers';

/**
 * The balance playtest build: its targets, its base actions, The Hollow on the Ninth, the presets a
 * playtest can choose, and the cap on what the Reckoner carries between Measures.
 */

// Playtest 10 adds one base action after Measure III and another after VI.
const TARGETS = [125, 300, 600, 1250, 2200, 3400, 6500, 9500, 12500];
const ACTIONS = [11, 11, 11, 12, 12, 12, 13, 13, 13];
/** Beyond the Ninth: half again the standard Ninth, rounded half up. */
const TENTH = Math.round(TARGETS[8] * 1.5);

afterEach(() => {
  useBalance(DEFAULT_BALANCE);
});

/** Keep each Measure and leave each Workshop until the given Measure begins. */
function reach(state: GameState, round: number, inShop: (state: GameState) => GameState = (s) => s): GameState {
  let current = state;
  while (current.round < round || current.phase !== 'playing') {
    if (current.phase === 'playing') current = setTarget(current, 0);
    else if (current.phase === 'shop') current = leaveShop(inShop(current));
    else if (current.phase === 'victory') current = continueEndless(current);
    else throw new Error(`Stopped in ${current.phase} at Measure ${current.round}.`);
  }
  return current;
}

/** Each Measure as it begins, I to IX, with the given Omens and anything granted in the first Workshop. */
function nine(instrument: InstrumentId, schedule: OmenId[], relics: RelicId[] = []): GameState[] {
  let state = setSchedule(createRun(5, { instrument, keepsakes: false }), schedule);
  const seen: GameState[] = [state];
  const grant = (shop: GameState) => relics.reduce((s, id) => grantRelic(s, id), shop);
  for (let round = 2; round <= 9; round++) {
    state = reach(state, round, round === 2 ? grant : undefined);
    seen.push(state);
  }
  return seen;
}

describe('the playtest targets and base actions', () => {
  it('changes only the third and sixth targets from Playtest 10', () => {
    const previous = BALANCE_PRESETS['playtest-10'];
    expect(previous.targets).toEqual([125, 300, 650, 1250, 2200, 3800, 6500, 9500, 12500]);
    expect(BALANCE_PRESETS['playtest-11']).toEqual({
      ...previous, label: 'Playtest 11', note: expect.any(String), targets: TARGETS,
    });
  });

  it('are the tables the build was asked for', () => {
    expect(BALANCE.targets).toEqual(TARGETS);
    expect(BALANCE.actions).toEqual(ACTIONS);
    expect(balanceId).toBe('playtest-11');
    for (let round = 1; round <= 9; round++) {
      expect(targetForRound(round)).toBe(TARGETS[round - 1]);
      expect(actionsForRound(round)).toBe(ACTIONS[round - 1]);
    }
    // Beyond the Ninth: the last base, and half again the standard Ninth each Measure.
    expect(actionsForRound(10)).toBe(13);
    expect(actionsForRound(30)).toBe(13);
    expect(targetForRound(10)).toBe(TENTH);
  });

  it('begin each of the nine Measures with its own target and actions', () => {
    const measures = nine('astrolabe', ['fading', 'unison', 'black-sun']);
    measures.forEach((state, index) => {
      expect(state.round).toBe(index + 1);
      expect(state.phase).toBe('playing');
      expect(state.target, `Measure ${index + 1}`).toBe(TARGETS[index]);
      expect(state.targetExact).toBe(String(TARGETS[index]));
      expect(state.actions, `Measure ${index + 1}`).toBe(ACTIONS[index]);
      // The pegboard counts the same actions the rules give.
      expect(startingActions(state)).toBe(state.actions);
    });
  });

  it('keep the opening hand at four and the bag at twelve', () => {
    const state = createRun(9);
    expect(BALANCE.handSize).toBe(4);
    expect(state.hand).toHaveLength(4);
    expect(allStones(state)).toHaveLength(12);
  });

  it('keep Flamel\'s Hourglass and the Automaton on top of each Measure\'s base', () => {
    const hourglass = nine('astrolabe', ['fading', 'unison', 'black-sun'], ['hourglass']);
    const automaton = nine('automaton', ['fading', 'unison', 'black-sun']);
    for (let index = 0; index < 9; index++) {
      // Flamel's Hourglass is bought after Measure I, so it adds from Measure II on.
      expect(hourglass[index].actions).toBe(ACTIONS[index] + (index > 0 ? HOURGLASS_ACTIONS : 0));
      expect(startingActions(hourglass[index])).toBe(hourglass[index].actions);
      expect(automaton[index].actions).toBe(ACTIONS[index] - 1);
      expect(startingActions(automaton[index])).toBe(automaton[index].actions);
    }
  });

  it('keep the Omens\' adjustments: The Short Night, The Closed Eye and The Hollow', () => {
    const measures = nine('automaton', ['short-measure', 'closed-eye', 'hollow'], ['hourglass']);
    // III: the base, Flamel's Hourglass +2, the Automaton −1, The Short Night −3.
    expect(measures[2].actions).toBe(ACTIONS[2] + 2 - 1 - 3);
    // VI: the passive Hourglass and Automaton still apply under The Closed Eye.
    expect(measures[5].actions).toBe(ACTIONS[5] + 2 - 1);
    // IX: The Hollow silences Flamel's Hourglass; the Automaton still costs one.
    expect(measures[8].actions).toBe(ACTIONS[8] - 1);
    for (const state of measures) expect(startingActions(state)).toBe(state.actions);
  });

  it('keep The Piece of Eight\'s actions for money spent in the Workshop', () => {
    let state = setTarget(createRun(5), 0);
    state = grantRelic(state, 'the-dividend');
    state = { ...state, memory: { ...state.memory, spent: 10 } };
    const next = leaveShop(state);
    expect(next.round).toBe(2);
    expect(next.actions).toBe(ACTIONS[1] + 1);
    expect(startingActions(next)).toBe(next.actions);
    expect(restartRound(next).actions).toBe(next.actions);
    expect(startingActions(setActions(next, next.actions - 1))).toBe(next.actions);
  });

  it('requires the exact target when both public scores have reached the display limit', () => {
    const cap = Number.MAX_SAFE_INTEGER;
    const state = { ...createRun(1), score: cap, target: cap, scoreExact: '9007199254740992', targetExact: '9007199254740993' };
    expect(targetReached(state)).toBe(false);
    expect(targetReached({ ...state, scoreExact: state.targetExact })).toBe(true);
  });
});

describe('The Hollow on the Ninth', () => {
  it('keeps the full target and silences every relic', () => {
    const relics: RelicId[] = ['hourglass', 'master-mason', 'twin-crown'];
    const ninth = nine('astrolabe', ['fading', 'unison', 'hollow'], relics)[8];
    expect(ninth.round).toBe(9);
    expect(ninth.challenge.measure.omens).toEqual(['hollow']);
    expect(ninth.target).toBe(TARGETS[8]);
    expect(ninth.targetExact).toBe(String(TARGETS[8]));
    // The relics are all still owned, and none of them answers: not even Flamel's Hourglass's actions.
    expect(ninth.relics).toEqual(relics);
    expect(activeRelics(ninth)).toEqual([]);
    expect(ninth.actions).toBe(ACTIONS[8]);
  });

  it('requires the last point even with every relic silent', () => {
    const ninth = nine('astrolabe', ['fading', 'unison', 'hollow'])[8];
    const oldClear = setActions({ ...ninth, score: 2050, scoreExact: '2050' }, 0);
    expect(oldClear.phase).toBe('defeat');
    const short = setActions({ ...ninth, score: TARGETS[8] - 1, scoreExact: String(TARGETS[8] - 1) }, 5);
    expect(short.phase).toBe('playing');
    const kept = setActions({ ...ninth, score: TARGETS[8], scoreExact: String(TARGETS[8]) }, 5);
    expect(kept.phase).toBe('victory');
  });

  it('keeps each Omen at its Measure’s full target, including beyond the Ninth', () => {
    const measures = nine('astrolabe', ['fading', 'unison', 'hollow']);
    for (const [tier, round] of [['lesser', 3], ['greater', 6], ['final', 9]] as const) {
      for (const omen of OMEN_POOLS[tier]) {
        const state = forceChallenge(measures[round - 1], { omens: [omen] });
        expect(state.challenge.measure.omens).toContain(omen);
        expect(state.target, omen).toBe(TARGETS[round - 1]);
        expect(state.targetExact, omen).toBe(targetExactForRound(round));
      }
    }
    const ninth = measures[8];
    const tenth = reach(ninth, 10);
    expect(tenth.target).toBe(TENTH);
    // The Hollow Beyond the Ninth keeps the usual target.
    const twelfth = forceChallenge(reach(ninth, 12), { omens: ['hollow'] });
    expect(twelfth.target).toBe(targetForRound(12));
  });

  it('follows the debug panel when it forces an Omen on the Ninth', () => {
    const ninth = nine('astrolabe', ['fading', 'unison', 'black-sun'])[8];
    expect(ninth.target).toBe(TARGETS[8]);
    const hollow = forceChallenge(ninth, { omens: ['hollow'] });
    expect(hollow.target).toBe(TARGETS[8]);
    expect(forceChallenge(hollow, { omens: ['eclipse'] }).target).toBe(TARGETS[8]);
  });

  it('describes the suppression without promising a lower target', () => {
    expect(OMEN_DEFS.hollow.effect).toContain('Every relic is inactive');
    expect(OMEN_DEFS.hollow.effect).not.toContain('target');
  });
});

describe('balance presets', () => {
  it.each(['playtest-8', 'playtest-9'])('keeps the earlier action curve in %s', preset => {
    useBalance(preset);
    expect(BALANCE.actions).toEqual([11, 11, 11, 11, 11, 11, 11, 10, 10]);
  });

  it('keeps Playtest 1 and the original numbers to compare against', () => {
    expect(BALANCE_PRESETS['playtest-1'].targets).toEqual([70, 100, 125, 150, 210, 275, 375, 450, 660]);
    expect(BALANCE_PRESETS.original.targets).toEqual([60, 90, 120, 150, 200, 260, 340, 440, 600]);
    expect(BALANCE_PRESETS.original.actions).toEqual(Array(9).fill(14));
    expect(BALANCE_PRESETS['playtest-2-steep'].targets).toEqual([100, 150, 240, 360, 540, 800, 1200, 2000, 3300]);
  });

  it('offers Playtest 3: a harder middle and relics at $6', () => {
    expect(BALANCE_PRESETS['playtest-3'].targets).toEqual([100, 160, 260, 420, 650, 975, 1440, 2000, 2500]);
    expect(BALANCE_PRESETS['playtest-3'].relicPrices).toEqual({ common: 6, uncommon: 6, rare: 6, legendary: 6 });
    expect(BALANCE_PRESETS['playtest-2'].relicPrices).toEqual({ common: 5, uncommon: 5, rare: 5, legendary: 5 });
    expect(BALANCE_PRESETS[DEFAULT_BALANCE].relicPrices).toEqual({ common: 5, uncommon: 7, rare: 10, legendary: 15 });
    expect(useBalance('playtest-3')).toBe(true);
    try {
      expect(createRun(5).target).toBe(100);
      expect(nine('astrolabe', ['fading', 'unison', 'hollow'])[8].targetExact).toBe('2500');
      // A relic costs $6: a purse of $5 cannot buy one.
      const shop = setTarget(createRun(5), 0);
      expect(shop.phase).toBe('shop');
      const offered = shop.shop!.relics.findIndex((offer) => !shop.relics.includes(offer.id));
      expect(buyRelic({ ...shop, money: 5 }, offered).ok).toBe(false);
      const bought = buyRelic({ ...shop, money: 6 }, offered);
      expect(bought.ok).toBe(true);
      expect(bought.state.money).toBe(0);
    } finally {
      useBalance(DEFAULT_BALANCE);
    }
  });

  it('prices relics by rarity under Playtest 4, above stones of the same rarity', () => {
    expect(useBalance('playtest-4')).toBe(true);
    try {
      expect(relicPrice('the-mint')).toBe(5);
      expect(relicPrice('brotherhood')).toBe(7);
      expect(relicPrice('hourglass')).toBe(10);
      expect(relicPrice('trinity')).toBe(15);
      const shop = setTarget(createRun(5), 0);
      const offer = shop.shop!.relics.findIndex((item) => !item.sold && !shop.relics.includes(item.id));
      const price = relicPrice(shop.shop!.relics[offer].id);
      expect(buyRelic({ ...shop, money: price - 1 }, offer).ok).toBe(false);
      const bought = buyRelic({ ...shop, money: price }, offer);
      expect(bought.ok).toBe(true);
      expect(bought.state.money).toBe(0);
    } finally {
      useBalance(DEFAULT_BALANCE);
    }
  });

  it('offers rarer relics as Playtest 4 goes on, and the original odds elsewhere', () => {
    expect(BALANCE_PRESETS['playtest-4'].relicOdds).toEqual({
      first: { common: 50, uncommon: 30, rare: 15, legendary: 5 },
      ninth: { common: 35, uncommon: 30, rare: 25, legendary: 10 },
    });
    const odds = (round: number) => Object.fromEntries(relicOfferWeights(round).map((row) => [row.rarity, row.weight]));
    expect(useBalance('playtest-4')).toBe(true);
    try {
      expect(odds(1)).toEqual({ common: 50, uncommon: 30, rare: 15, legendary: 5 });
      // Halfway, after the Fifth: halfway between.
      expect(odds(5)).toEqual({ common: 42.5, uncommon: 30, rare: 20, legendary: 7.5 });
      expect(odds(9)).toEqual({ common: 35, uncommon: 30, rare: 25, legendary: 10 });
      expect(odds(12)).toEqual(odds(9));
      // Common stays the likeliest and legendary the rarest at every Measure.
      for (let round = 1; round <= 9; round++) {
        const at = odds(round);
        expect(at.common).toBeGreaterThan(at.uncommon);
        expect(at.uncommon).toBeGreaterThan(at.rare);
        expect(at.rare).toBeGreaterThan(at.legendary);
      }
      expect(useBalance('playtest-3')).toBe(true);
      expect(relicOfferWeights(1)).toEqual(RELIC_OFFER_WEIGHTS);
      expect(relicOfferWeights(9)).toEqual(RELIC_OFFER_WEIGHTS);
    } finally {
      useBalance(DEFAULT_BALANCE);
    }
  });

  it('puts a chosen preset in play for the next Attempt, its Ninth, its Hollow and its rule text', () => {
    expect(useBalance('playtest-1')).toBe(true);
    expect(balanceId).toBe('playtest-1');
    const first = createRun(5);
    expect(first.target).toBe(70);
    expect(first.actions).toBe(12);
    expect(nine('astrolabe', ['fading', 'unison', 'hollow'])[8].targetExact).toBe('660');

    expect(useBalance('original')).toBe(true);
    expect(createRun(5).target).toBe(60);
    expect(createRun(5).actions).toBe(14);
    expect(nine('astrolabe', ['fading', 'unison', 'hollow'])[8].targetExact).toBe('600');
    expect(OMEN_DEFS.hollow.effect).not.toContain('When it falls on the Ninth');
  });

  it('refuses an unknown preset and leaves the balance in play alone', () => {
    useBalance('playtest-1');
    expect(useBalance('no-such-preset')).toBe(false);
    expect(balanceId).toBe('playtest-1');
    expect(BALANCE.targets[0]).toBe(70);
  });

  it('lays a partial balance over the default and calls it custom', () => {
    useBalance({ targets: [1, 2, 3, 4, 5, 6, 7, 8, 9], handSize: 3 });
    expect(balanceId).toBe('custom');
    const state = createRun(5);
    expect(state.target).toBe(1);
    expect(state.hand).toHaveLength(3);
    expect(BALANCE.actions).toEqual(ACTIONS);
    // Changing the live balance never changes a preset.
    expect(BALANCE_PRESETS[DEFAULT_BALANCE].targets).toEqual(TARGETS);
  });
});

describe('the Reckoner\'s carry cap', () => {
  it('says so in its rule', () => {
    expect(INSTRUMENT_DEFS.reckoner.ability).toBe('The first time each formation scores in a Measure, every later mill gains +5 points. Up to +20 of that carries into the next Measure.');
  });

  it('is 20, and can be switched off', () => {
    expect(RECKONER_CARRY_CAP).toBe(20);
    expect(carriedKnowledge(35)).toBe(20);
    expect(carriedKnowledge(15)).toBe(15);
    expect(carriedKnowledge(35, null)).toBe(35);
  });

  it('learns in full within a Measure and carries at most 20 into the next', () => {
    const opened = createRun(21, { instrument: 'reckoner', challenges: false });
    // Twenty already carried in from earlier Measures.
    let state = restartRound({ ...opened, instrument: { ...opened.instrument, knowledge: 20, roundKnowledge: 0 } });
    expect(state.instrument.knowledge).toBe(20);
    const ids = colorsBySize(state)[0].ids;
    state = arrange(state, { hand: [ids[2], ids[3]], board: { 0: ids[0], 1: ids[1] }, actions: 6, target: 5000 });
    const first = placeStone(state, 0, 2);
    // It scores with the twenty it carried, then learns the Simple Mill on top of them.
    expect(first.score?.mills[0]?.flats).toContainEqual({ label: 'Reckoner', amount: 20 });
    expect(first.state.instrument.knowledge).toBe(25);
    state = arrange(first.state, { hand: [ids[5]], board: { 0: ids[0], 1: ids[1], 2: ids[2], 8: ids[3], 9: ids[4] }, actions: 6, target: 5000 });
    const second = placeStone(state, 0, 10);
    expect(second.score?.mills[0]?.flats).toContainEqual({ label: 'Reckoner', amount: 25 });
    // A Measure begun again goes back to what it carried in.
    expect(restartRound(second.state).instrument.knowledge).toBe(20);
    // Kept: the Workshop still shows all of it; the next Measure begins with twenty.
    const shop = setTarget(second.state, 0);
    expect(shop.phase).toBe('shop');
    expect(shop.instrument.knowledge).toBe(25);
    const next = leaveShop(shop);
    expect(next.round).toBe(2);
    expect(next.instrument.knowledge).toBe(20);
    expect(next.instrument.roundKnowledge).toBe(0);
    expect(next.instrument.known).toEqual([]);
  });

  it('carries everything below the cap, and caps a large total the same way', () => {
    const opened = createRun(3, { instrument: 'reckoner' });
    const under = leaveShop(setTarget({ ...opened, instrument: { ...opened.instrument, knowledge: 15, roundKnowledge: 15 } }, 0));
    expect(under.instrument.knowledge).toBe(15);
    const over = leaveShop(setTarget({ ...opened, instrument: { ...opened.instrument, knowledge: 45, roundKnowledge: 30 } }, 0));
    expect(over.instrument.knowledge).toBe(20);
  });
});
