import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ActionResult, Color, GameState, RelicId, Stone } from '../src/game/types';

const kept = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => kept.set(key, value),
  removeItem: (key: string) => kept.delete(key),
});

const F = await import('../src/firstGame');
const G = await import('../src/game/game');
const { HIS_RELICS, RECEIPT_RELICS } = await import('../src/game/relics');
const { RELIC_IDS } = await import('../src/game/defs');
const { catalog } = await import('../src/folios');
const { downstairsMarkup } = await import('../src/bellView');
const { coldFloorMarkup, concessionButton } = await import('../src/coldFloorView');
const { LAST_PLACE, LEFT_STANDING } = await import('../src/art/coldfloor');
const { CLASSIC, completeMillIds } = await import('../src/game/board');

const stone = (id: string, color: Color, baseValue = 10): Stone => ({ id, color, type: 'ordinary', baseValue } as Stone);
function table(at: Record<number, Color>, hand: Color[], relics: RelicId[], patch: Partial<GameState> = {}): GameState {
  const base = G.createRun(1, { keepsakes: false });
  const board = base.board.map((_, pos) => (at[pos] ? stone(`b${pos}`, at[pos]) : null));
  const state = { ...base, board, relics, auspices: [], hand: hand.map((color, i) => stone(`h${i}`, color)), actions: 30, challenge: { ...base.challenge, measure: null }, ...patch } as GameState;
  return G.setTarget({ ...state, completedMills: completeMillIds(board) }, 99999999);
}
const factor = (result: ActionResult, relic: RelicId, mill = 0) => result.score?.mills[mill]?.multipliers.find((m) => m.relic === relic)?.factor;

beforeEach(() => { kept.clear(); F.resetFirstGame(); });
const win = (n: number) => { for (let i = 0; i < n; i++) F.countGame(0); };

describe('his lamp', () => {
  it('is given after five wins in a row, once he has been heard', () => {
    win(4);
    expect(concessionButton()).toBe('');
    F.takeLamp();
    expect(F.hasLamp()).toBe(false);
    win(1);
    expect(F.concessionDue()).toBe(true);
    expect(concessionButton()).toContain('concession');
    F.takeLamp();
    F.resetFirstGame();
    expect(F.hasLamp()).toBe(true);
    expect(F.concessionDue()).toBe(false);
    expect(concessionButton()).toBe('');
    // A loss afterward takes nothing back.
    F.countGame(1);
    expect(F.hasLamp()).toBe(true);
  });

  it('waits for a player who had already won five', () => {
    kept.set('ninefold-first-game-v1', JSON.stringify({ played: true, won: 7, streak: 0, secret: true }));
    F.resetFirstGame();
    expect(F.concessionDue()).toBe(true);
  });

  it('puts his relics in every later pool and in the Codex, and never before', () => {
    const named = () => catalog([]).relics.entries.map((entry) => entry.name);
    expect(F.withHis(undefined)).toBeUndefined();
    expect(named()).not.toContain('The Running Mill');
    win(5); F.takeLamp();
    expect(new Set(F.withHis(undefined)!.relics)).toEqual(new Set(RELIC_IDS.filter(id => !RECEIPT_RELICS.includes(id))));
    const small = { relics: ['chalk'] as RelicId[], inscriptions: [], engravings: [] };
    expect(F.withHis(small)!.relics).toEqual(['chalk', ...HIS_RELICS]);
    expect(named()).toContain('The Running Mill');
  });
});

describe('the Cold Floor', () => {
  it('is reached from the Downstairs Workshop with the lamp', () => {
    expect(downstairsMarkup(2)).not.toContain('cold-floor');
    win(5); F.takeLamp();
    expect(downstairsMarkup(2)).toContain('data-act="cold-floor"');
    expect(coldFloorMarkup()).toContain('data-act="last-stone"');
    F.layLast(); F.resetFirstGame();
    expect(F.firstGame().laid).toBe(true);
    expect(coldFloorMarkup()).toContain('data-act="first-game"');
    expect(coldFloorMarkup()).not.toContain('last-stone');
  });

  it('has nine stones, and only the last one makes a line', () => {
    const board = CLASSIC.points.map((_, pos) => { const found = LEFT_STANDING.find(([at]) => at === pos); return found ? stone(`s${pos}`, found[1]) : null; });
    expect(LEFT_STANDING).toHaveLength(8);
    expect(completeMillIds(board)).toEqual([]);
    board[LAST_PLACE] = stone('last', 'blue');
    expect(completeMillIds(board)).toHaveLength(1);
  });
});

describe('Lamplight', () => {
  const shop = (options = {}) => G.setTarget(G.createRun(3, { keepsakes: false, ...options }), 0);
  const pool = { relics: RELIC_IDS, inscriptions: [], engravings: [] };

  it('is offered only with the lamp, and deals nothing of his without a pool that names it', () => {
    expect(G.lamplit(shop())).toEqual([]);
    expect(G.holdLamp(shop(), 'the-running-mill').ok).toBe(false);
    expect(G.lamplit(shop({ lamplight: true }))).toEqual([]);
  });

  it('stands one relic beside the others, once an Attempt, through a restock', () => {
    const open = { ...shop({ lamplight: true, pool: { ...pool, relics: ['chalk', ...HIS_RELICS] } }), money: 99 };
    const found = G.lamplit(open);
    expect(found.length).toBeGreaterThan(0);
    const { ok, state } = G.holdLamp(open, found[0]);
    expect(ok).toBe(true);
    expect(state.money).toBe(99);
    expect(G.lamplit(state)).toEqual([]);
    const offer = state.shop!.bonus!.findIndex(({ id }) => id === found[0]);
    const later = G.restockShop(state).state;
    expect(later.shop!.bonus![offer]).toMatchObject({ id: found[0], sold: false });
    const bought = G.buyRelic(later, offer, true).state;
    expect(bought.relics).toContain(found[0]);
    expect(bought.money).toBeLessThan(99);
  });
});

describe('his relics', () => {
  it('The Shopkeeper’s Lamp scores each ninth direct mill ×9', () => {
    const game = (lampMills: number) => table({ 0: 'red', 1: 'red' }, ['red'], ['the-ninth-lamp'], { lampMills });
    expect(factor(G.placeStone(game(7), 0, 2), 'the-ninth-lamp')).toBeUndefined();
    const ninth = G.placeStone(game(8), 0, 2);
    expect(factor(ninth, 'the-ninth-lamp')).toBe(9);
    expect(ninth.state.lampMills).toBe(9);
    expect(G.restartRound(ninth.state).lampMills).toBe(8);
    expect(factor(G.placeStone(game(17), 0, 2), 'the-ninth-lamp')).toBe(9);
  });

  it('counts two mills formed together one after the other', () => {
    const both = G.placeStone(table({ 0: 'red', 1: 'red', 3: 'red', 4: 'red' }, ['red'], ['the-ninth-lamp'], { lampMills: 7 }), 0, 2);
    expect(both.score!.mills).toHaveLength(2);
    expect([0, 1].map((mill) => factor(both, 'the-ninth-lamp', mill))).toEqual([undefined, 9]);
    expect(both.state.lampMills).toBe(9);
  });

  it('The Running Mill rises while one stone goes back and forth, and starts again when it stops', () => {
    // The oldest trick in the game: 1 and 9 on one spoke, a mill waiting at each end.
    let state = table({ 0: 'red', 1: 'red', 2: 'red', 8: 'red', 10: 'red' }, ['blue', 'blue'], ['the-running-mill']);
    const seen: (number | undefined)[] = [];
    for (let i = 0; i < 6; i++) {
      const result = i % 2 ? G.moveStone(state, 9, 1) : G.moveStone(state, 1, 9);
      expect(result.ok, `${i} ${result.reason}`).toBe(true);
      seen.push(factor(result, 'the-running-mill'));
      state = result.state;
    }
    expect(seen).toEqual([2, 3, 4, 5, 5, 5]);
    state = G.placeStone(state, 0, 20).state;
    expect(state.memory.running).toBe(0);
    expect(factor(G.moveStone(state, 1, 9), 'the-running-mill')).toBe(2);
  });

  it('The Taken Men add the stones outside every mill, twice over', () => {
    const idle = { 0: 'red', 1: 'red', 20: 'blue', 12: 'green' } as const;
    const flat = (relics: RelicId[]) => G.placeStone(table(idle, ['red'], relics), 0, 2).score!.mills[0].flats.find((f) => f.relic === 'the-taken-men')?.amount;
    expect(flat(['the-taken-men'])).toBe(40);
    expect(flat([])).toBeUndefined();
  });
});
