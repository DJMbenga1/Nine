import { describe, expect, it } from 'vitest';
import {
  HOLLOW_NINTH_TARGET,
  HOURGLASS_ACTIONS,
  ROUND_ACTIONS,
  ROUND_TARGETS,
  HAND_SIZE,
  actionsForRound,
  measureTargetExact,
  targetExactForRound,
  targetForRound,
} from '../src/game/defs';
import {
  activeRelics,
  allStones,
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
 * The balance playtest build: its targets, its base actions, The Hollow on the Ninth, and the cap on
 * what the Reckoner carries between Measures.
 */

const TARGETS = [70, 100, 125, 150, 210, 275, 375, 450, 660];
const ACTIONS = [12, 12, 13, 13, 13, 14, 14, 14, 14];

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
    expect(ROUND_TARGETS).toEqual(TARGETS);
    expect(ROUND_ACTIONS).toEqual(ACTIONS);
    expect(HOLLOW_NINTH_TARGET).toBe(400);
    for (let round = 1; round <= 9; round++) {
      expect(targetForRound(round)).toBe(TARGETS[round - 1]);
      expect(actionsForRound(round)).toBe(ACTIONS[round - 1]);
    }
    // Beyond the Ninth: the last base, and half again the standard Ninth each Measure.
    expect(actionsForRound(10)).toBe(14);
    expect(actionsForRound(30)).toBe(14);
    expect(targetForRound(10)).toBe(990);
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
    expect(HAND_SIZE).toBe(4);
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
  it('lowers the Ninth\'s target to 400 and still silences every relic', () => {
    const relics: RelicId[] = ['hourglass', 'master-mason', 'twin-crown'];
    const ninth = nine('astrolabe', ['fading', 'unison', 'hollow'], relics)[8];
    expect(ninth.round).toBe(9);
    expect(ninth.challenge.measure.omens).toEqual(['hollow']);
    expect(ninth.target).toBe(400);
    expect(ninth.targetExact).toBe('400');
    // The relics are all still owned, and none of them answers: not even the Hourglass's actions.
    expect(ninth.relics).toEqual(relics);
    expect(activeRelics(ninth)).toEqual([]);
    expect(ninth.actions).toBe(ACTIONS[8]);
  });

  it('keeps the Ninth at 400, not 660', () => {
    const ninth = nine('astrolabe', ['fading', 'unison', 'hollow'])[8];
    const short = setActions({ ...ninth, score: 399, scoreExact: '399' }, 5);
    expect(short.phase).toBe('playing');
    const kept = setActions({ ...ninth, score: 400, scoreExact: '400' }, 5);
    expect(kept.phase).toBe('victory');
  });

  it('leaves every other Final Omen at 660, and the Measures beyond at their usual targets', () => {
    for (const final of ['black-sun', 'unwritten', 'ninth-seal', 'eclipse'] as const) {
      expect(nine('astrolabe', ['fading', 'unison', final])[8].target).toBe(660);
    }
    const ninth = nine('astrolabe', ['fading', 'unison', 'hollow'])[8];
    const tenth = reach(ninth, 10);
    expect(tenth.target).toBe(990);
    // The Hollow Beyond the Ninth keeps the usual target.
    const twelfth = forceChallenge(reach(ninth, 12), { omens: ['hollow'] });
    expect(twelfth.target).toBe(targetForRound(12));
    expect(measureTargetExact(9, ['hollow'])).toBe('400');
    expect(measureTargetExact(9, ['black-sun'])).toBe('660');
    expect(measureTargetExact(12, ['hollow'])).toBe(targetExactForRound(12));
  });

  it('follows the debug panel when it forces an Omen on the Ninth', () => {
    const ninth = nine('astrolabe', ['fading', 'unison', 'black-sun'])[8];
    expect(ninth.target).toBe(660);
    const hollow = forceChallenge(ninth, { omens: ['hollow'] });
    expect(hollow.target).toBe(400);
    expect(forceChallenge(hollow, { omens: ['eclipse'] }).target).toBe(660);
  });

  it('says so in its rule', () => {
    expect(OMEN_DEFS.hollow.effect).toContain('Every relic is inactive');
    expect(OMEN_DEFS.hollow.effect).toContain('When it falls on the Ninth, that Measure\'s target is 400 instead of 660.');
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
