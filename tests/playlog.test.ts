import { afterEach, describe, expect, it } from 'vitest';
import { BALANCE, DEFAULT_BALANCE, relicPrice, useBalance } from '../src/game/defs';
import { buyRelic, createRun, declineWhirlpool, grantEngraving, moveStone, leaveShop, placeStone, setTarget } from '../src/game/game';
import { createPlaylog, notePurchase, observe, playlogText, wareLabel } from '../src/playlog';

afterEach(() => {
  useBalance(DEFAULT_BALANCE);
});

describe('playtest notes', () => {
  it('records each Measure, what it asked, what was used and what was bought after it', () => {
    const log = createPlaylog();
    let state = createRun(7, { challenges: false });
    observe(log, state);
    const given = state.actions;
    // Keep the Measure at once: a target of nothing is reached before any action.
    state = setTarget(state, 0);
    observe(log, state);
    expect(state.phase).toBe('shop');
    expect(log.measures).toHaveLength(1);
    expect(log.measures[0]).toMatchObject({ round: 1, given, left: given, kept: true, challenge: 'clear' });

    state = { ...state, money: 20 };
    observe(log, state);
    // Relics are priced by rarity.
    const price = relicPrice(state.shop!.relics[0].id);
    const bought = buyRelic(state, 0);
    expect(bought.ok).toBe(true);
    state = bought.state;
    notePurchase(log, wareLabel(state, 'relic', 0));
    observe(log, state);
    state = leaveShop(state);
    observe(log, state);
    expect(log.measures[0].spent).toBe(price);
    expect(log.measures[0].bought).toHaveLength(1);

    const text = playlogText(log, { board: 'Classic', instrument: 'the Astrolabe' });
    expect(text).toContain(`seed 7`);
    expect(text).toContain('| Measure | Challenge | Target | Score | Actions used | Discards | Spent after | Bought |');
    expect(text).toContain(`| I | clear | 0 | 0 | 0 of ${given} | 0 | $${price} |`);
  });

  it('counts the extra opening actions after declining a final Whirlpool pull triggers Last Rites', () => {
    const log = createPlaylog();
    const state = grantEngraving(createRun(7, { challenges: false, keepsakes: false }), 1, 'whirlpool');
    state.relics = ['last-rites'];
    observe(log, state);
    state.actions = 1;
    state.board[1] = { ...state.hand.pop()!, color: 'blue' };
    state.board[18] = state.hand.pop()!;
    const last = moveStone(state, 1, 2).state;
    expect(last.actions).toBe(0);
    observe(log, last);
    const restarted = declineWhirlpool(last);
    expect(restarted.ritesSpentUses).toBe(1);
    expect(restarted.actions).toBe(state.openingActions + 5);
    observe(log, restarted);
    observe(log, setTarget(restarted, 0));
    expect(log.measures).toMatchObject([{ given: restarted.actions, used: 0 }]);
  });

  it('counts the action that the Automaton refunds', () => {
    const log = createPlaylog();
    let state = createRun(7, { challenges: false, keepsakes: false, instrument: 'automaton' });
    observe(log, state);
    const given = state.actions;
    for (const pos of [0, 2, 4, 6]) state = placeStone(state, 0, pos).state;
    expect(state.actions).toBe(given - 3);
    observe(log, setTarget(state, 0));
    expect(playlogText(log, { board: 'Classic', instrument: 'Automaton' })).toContain(`4 of ${given} (+1 bonus)`);
  });

  it('starts over with a new Attempt', () => {
    const log = createPlaylog();
    let state = setTarget(createRun(7, { challenges: false }), 0);
    observe(log, createRun(7, { challenges: false }));
    observe(log, state);
    state = leaveShop(state);
    observe(log, state);
    expect(log.measures).toHaveLength(1);
    observe(log, createRun(8, { challenges: false }));
    expect(log.measures).toHaveLength(0);
    expect(log.seed).toBe(8);
  });

  it('names the balance it was played under', () => {
    useBalance('original');
    const log = createPlaylog();
    observe(log, createRun(3));
    expect(playlogText(log, { board: 'Classic', instrument: 'the Astrolabe' })).toContain(`${BALANCE.label} balance (original)`);
  });
});
