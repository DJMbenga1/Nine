import { afterEach, describe, expect, it } from 'vitest';
import {
  BALANCE,
  BALANCE_PRESETS,
  DEFAULT_BALANCE,
  HOURGLASS_ACTIONS,
  balanceId,
  useBalance,
  actionsForRound,
  measureTargetExact,
  relicPriceFor,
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
  setActions,
  setSchedule,
  setTarget,
} from '../src/game/game';
import { INSTRUMENT_DEFS, RECKONER_CARRY_CAP, carriedKnowledge } from '../src/game/instruments';
import { OMEN_DEFS } from '../src/game/omens';
import type { GameState, InstrumentId, OmenId, RelicId } from '../src/game/types';
import { startingActions } from '../src/strain';
import { arrange, colorsBySize } from './helpers';

/**
 * The balance playtest build: its targets, its base actions, The Hollow on the Ninth, the presets a
 * playtest can choose, and the cap on what the Reckoner carries between Measures.
 */

// The default preset, Playtest 2: each target half again the last, from 100.
const TARGETS = [100, 150, 230, 350, 520, 780, 1150, 1700, 2500];
const ACTIONS = [12, 12, 13, 13, 13, 14, 14, 14, 14];
const HOLLOW = 1250;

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
  let state = setSchedule(createRun(5, { instrument }), schedule);
  const seen: GameState[] = [state];
  const grant = (shop: GameState) => relics.reduce((s, id) => grantRelic(s, id), shop);
  for (let round = 2; round <= 9; round++) {
    state = reach(state, round, grant);
    seen.push(state);
  }
  return seen;
}

describe('the playtest targets and base actions', () => {
  it('are the tables the build was asked for', () => {
    expect(BALANCE.targets).toEqual(TARGETS);
    expect(BALANCE.actions).toEqual(ACTIONS);
    expect(balanceId).toBe('playtest-2');
    expect(BALANCE.hollowNinthTarget).toBe(HOLLOW);
    for (let round = 1; round <= 9; round++) {
      expect(targetForRound(round)).toBe(TARGETS[round - 1]);
      expect(actionsForRound(round)).toBe(ACTIONS[round - 1]);
    }
    // Beyond the Ninth: the last base, and half again the standard Ninth each Measure.
    expect(actionsForRound(10)).toBe(14);
    expect(actionsForRound(30)).toBe(14);
    expect(targetForRound(10)).toBe(3750);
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

  it('keep the opening hand at four and the bag at fifteen', () => {
    const state = createRun(9);
    expect(BALANCE.handSize).toBe(4);
    expect(state.hand).toHaveLength(4);
    expect(allStones(state)).toHaveLength(15);
  });

  it('keep the Hourglass and the Automaton on top of each Measure\'s base', () => {
    const hourglass = nine('astrolabe', ['fading', 'unison', 'black-sun'], ['hourglass']);
    const automaton = nine('automaton', ['fading', 'unison', 'black-sun']);
    for (let index = 0; index < 9; index++) {
      // The Hourglass is bought after Measure I, so it adds from Measure II on.
      expect(hourglass[index].actions).toBe(ACTIONS[index] + (index > 0 ? HOURGLASS_ACTIONS : 0));
      expect(startingActions(hourglass[index])).toBe(hourglass[index].actions);
      expect(automaton[index].actions).toBe(ACTIONS[index] - 2);
      expect(startingActions(automaton[index])).toBe(automaton[index].actions);
    }
  });

  it('keep the Omens\' adjustments: The Short Measure, The Closed Eye and The Hollow', () => {
    const measures = nine('automaton', ['short-measure', 'closed-eye', 'hollow'], ['hourglass']);
    // III: 13, the Hourglass +3, the Automaton −2, The Short Measure −3.
    expect(measures[2].actions).toBe(13 + 3 - 2 - 3);
    // VI: The Closed Eye silences the Automaton's penalty with the rest of it.
    expect(measures[5].actions).toBe(14 + 3);
    // IX: The Hollow silences the Hourglass; the Automaton still costs two.
    expect(measures[8].actions).toBe(14 - 2);
    for (const state of measures) expect(startingActions(state)).toBe(state.actions);
  });

  it('keep The Dividend\'s actions for money spent in the Workshop', () => {
    let state = setTarget(createRun(5), 0);
    state = grantRelic(state, 'the-dividend');
    state = { ...state, memory: { ...state.memory, spent: 10 } };
    const next = leaveShop(state);
    expect(next.round).toBe(2);
    expect(next.actions).toBe(ACTIONS[1] + 2);
  });
});

describe('The Hollow on the Ninth', () => {
  it('lowers the Ninth\'s target to 1250 and still silences every relic', () => {
    const relics: RelicId[] = ['hourglass', 'master-mason', 'twin-crown'];
    const ninth = nine('astrolabe', ['fading', 'unison', 'hollow'], relics)[8];
    expect(ninth.round).toBe(9);
    expect(ninth.challenge.measure.omens).toEqual(['hollow']);
    expect(ninth.target).toBe(HOLLOW);
    expect(ninth.targetExact).toBe(String(HOLLOW));
    // The relics are all still owned, and none of them answers: not even the Hourglass's actions.
    expect(ninth.relics).toEqual(relics);
    expect(activeRelics(ninth)).toEqual([]);
    expect(ninth.actions).toBe(ACTIONS[8]);
  });

  it('keeps the Ninth at 1250, not 2500', () => {
    const ninth = nine('astrolabe', ['fading', 'unison', 'hollow'])[8];
    const short = setActions({ ...ninth, score: HOLLOW - 1, scoreExact: String(HOLLOW - 1) }, 5);
    expect(short.phase).toBe('playing');
    const kept = setActions({ ...ninth, score: HOLLOW, scoreExact: String(HOLLOW) }, 5);
    expect(kept.phase).toBe('victory');
  });

  it('leaves every other Final Omen at 2500, and the Measures beyond at their usual targets', () => {
    for (const final of ['black-sun', 'unwritten', 'ninth-seal', 'eclipse'] as const) {
      expect(nine('astrolabe', ['fading', 'unison', final])[8].target).toBe(TARGETS[8]);
    }
    const ninth = nine('astrolabe', ['fading', 'unison', 'hollow'])[8];
    const tenth = reach(ninth, 10);
    expect(tenth.target).toBe(3750);
    // The Hollow Beyond the Ninth keeps the usual target.
    const twelfth = forceChallenge(reach(ninth, 12), { omens: ['hollow'] });
    expect(twelfth.target).toBe(targetForRound(12));
    expect(measureTargetExact(9, ['hollow'])).toBe(String(HOLLOW));
    expect(measureTargetExact(9, ['black-sun'])).toBe(String(TARGETS[8]));
    expect(measureTargetExact(12, ['hollow'])).toBe(targetExactForRound(12));
  });

  it('follows the debug panel when it forces an Omen on the Ninth', () => {
    const ninth = nine('astrolabe', ['fading', 'unison', 'black-sun'])[8];
    expect(ninth.target).toBe(TARGETS[8]);
    const hollow = forceChallenge(ninth, { omens: ['hollow'] });
    expect(hollow.target).toBe(HOLLOW);
    expect(forceChallenge(hollow, { omens: ['eclipse'] }).target).toBe(TARGETS[8]);
  });

  it('says so in its rule', () => {
    expect(OMEN_DEFS.hollow.effect).toContain('Every relic is inactive');
    expect(OMEN_DEFS.hollow.effect).toContain('When it falls on the Ninth, that Measure\'s target is 1250 instead of 2500.');
  });
});

describe('balance presets', () => {
  it('keeps Playtest 1 and the original numbers to compare against', () => {
    expect(BALANCE_PRESETS['playtest-1'].targets).toEqual([70, 100, 125, 150, 210, 275, 375, 450, 660]);
    expect(BALANCE_PRESETS['playtest-1'].hollowNinthTarget).toBe(400);
    expect(BALANCE_PRESETS.original.targets).toEqual([60, 90, 120, 150, 200, 260, 340, 440, 600]);
    expect(BALANCE_PRESETS.original.actions).toEqual(Array(9).fill(14));
    expect(BALANCE_PRESETS['playtest-2-steep'].targets).toEqual([100, 150, 240, 360, 540, 800, 1200, 2000, 3300]);
    expect(BALANCE_PRESETS['playtest-2-steep'].hollowNinthTarget).toBe(1650);
  });

  it('offers Playtest 3: a harder middle, relics at $6 and The Hollow\'s Ninth at 1000', () => {
    expect(BALANCE_PRESETS['playtest-3'].targets).toEqual([100, 160, 260, 420, 650, 975, 1440, 2000, 2500]);
    expect(BALANCE_PRESETS['playtest-3'].hollowNinthTarget).toBe(1000);
    expect(BALANCE_PRESETS['playtest-3'].relicPrice).toBe(6);
    expect(BALANCE_PRESETS[DEFAULT_BALANCE].relicPrice).toBe(5);
    expect(useBalance('playtest-3')).toBe(true);
    try {
      expect(createRun(5).target).toBe(100);
      expect(measureTargetExact(9, ['hollow'])).toBe('1000');
      expect(OMEN_DEFS.hollow.effect).toContain('target is 1000 instead of 2500.');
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

  it('can make each relic dearer for every relic held, with no limit on how many', () => {
    expect(BALANCE_PRESETS[DEFAULT_BALANCE].relicPriceStep).toBe(0);
    useBalance({ relicPrice: 4, relicPriceStep: 2 });
    try {
      const shop = setTarget(createRun(5), 0);
      const offers = shop.shop!.relics.map((offer, index) => index).filter((index) => !shop.relics.includes(shop.shop!.relics[index].id));
      expect(offers.length).toBeGreaterThanOrEqual(2);
      const start = { ...shop, relics: [], money: 20 };
      expect(relicPriceFor(start)).toBe(4);
      const first = buyRelic(start, offers[0]);
      expect(first.ok).toBe(true);
      expect(first.state.money).toBe(16);
      expect(relicPriceFor(first.state)).toBe(6);
      expect(buyRelic({ ...first.state, money: 5 }, offers[1]).ok).toBe(false);
      const second = buyRelic(first.state, offers[1]);
      expect(second.ok).toBe(true);
      expect(second.state.money).toBe(10);
      expect(second.state.relics).toHaveLength(2);
    } finally {
      useBalance(DEFAULT_BALANCE);
    }
  });

  it('can make relics dearer at each Workshop visit', () => {
    expect(BALANCE_PRESETS[DEFAULT_BALANCE].relicPriceRise).toBe(0);
    useBalance({ relicPrice: 5, relicPriceRise: 2 });
    try {
      const shop = setTarget(createRun(5), 0);
      expect(shop.round).toBe(1);
      expect(relicPriceFor(shop)).toBe(5);
      const later = { ...shop, round: 4, relics: [], money: 10 };
      expect(relicPriceFor(later)).toBe(11);
      const offer = later.shop!.relics.findIndex((item) => !item.sold);
      expect(buyRelic(later, offer).ok).toBe(false);
      const bought = buyRelic({ ...later, money: 11 }, offer);
      expect(bought.ok).toBe(true);
      expect(bought.state.money).toBe(0);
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
    expect(measureTargetExact(9, ['hollow'])).toBe('400');
    expect(OMEN_DEFS.hollow.effect).toContain('target is 400 instead of 660.');

    expect(useBalance('original')).toBe(true);
    expect(createRun(5).target).toBe(60);
    expect(createRun(5).actions).toBe(14);
    expect(measureTargetExact(9, ['hollow'])).toBe('600');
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
    expect(INSTRUMENT_DEFS.reckoner.ability).toBe('The first time each formation scores in a Measure adds 5 points to every later mill. At most 20 of those points carry into the next Measure.');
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
