import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRun, endRound, leaveShop, placeStone, reserveCase, restockShop } from '../src/game/game';
import { OMEN_DEFS } from '../src/game/omens';
import type { GameState } from '../src/game/types';
import { advice, closeBook, contributions, emptyBook, encounter, greeting, inscribe, leaves, lessonFromLoss, oddities, parting, readBook, saveBook, sealAdvice } from '../src/keeperBook';
import { firstLesson } from '../src/lesson';
import { createPlaylog, observe } from '../src/playlog';
import { reckon, type Reckoned } from '../src/reckoning';
import { loadAttempt, saveAttempt } from '../src/attempt';

function visit(round: number) {
  let game = createRun(427, { degree: 3 });
  for (let i = 1; i <= round; i++) {
    game = endRound({ ...game, score: game.target, scoreExact: game.targetExact });
    if (i < round) game = leaveShop(game);
  }
  return game;
}

function action() {
  let game = firstLesson();
  for (let i = 0; i < 2; i++) game = placeStone(game, i, i).state;
  const result = placeStone(game, 2, 2);
  const record: Reckoned = {
    beats: reckon(result), board: result.snapshot!.board, motion: result.motion!, mastery: game.mastery,
    action: 3, before: '0', after: result.state.scoreExact, total: result.score!.exact, round: 1,
  };
  return { game, record };
}

function storage() {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => data.set(k, v),
    removeItem: (k: string) => data.delete(k),
  });
  return data;
}

afterEach(() => vi.unstubAllGlobals());

describe('The Shopkeeper’s ledger', () => {
  it('accounts for each part of a real score, then adds a separate exact bonus only once', () => {
    const { record } = action();
    const sum = () => contributions(record).reduce((n,[,v]) => n + v, 0n);
    expect(sum()).toBe(BigInt(record.total));
    const extra = 2n ** 90n;
    record.beats.push({kind:'bonus', label:'Bonus', points:extra, position:null, count:1, relics:[]});
    expect(sum()).toBe(BigInt(record.total) + extra);
  });

  it('retains the highest qualifying action per board and Measure beyond the safe integer range', () => {
    const data = storage();
    const book = emptyBook();
    const { game, record } = action();
    const target = 2n ** 76n;
    game.targetExact = String(target);
    const write = (amount: bigint) => inscribe(book, game, { ...record, total:String(amount) });
    expect(write(target * 2n - 1n)).toBe(false);
    expect(write(target * 2n)).toBe(true);
    expect(write(target * 2n)).toBe(false);
    expect(write(target * 2n + 1n)).toBe(true);
    game.boardId = 'weaver';
    expect(write(target * 2n)).toBe(true);
    expect(book.marks).toHaveLength(2);
    expect(saveBook(book)).toBe(true);
    expect(readBook()).toEqual(book);
    const [key] = data.keys();
    data.set(key, JSON.stringify({ ...book, marks:[null, {}, book.marks[0]] }));
    expect(readBook().marks).toEqual([book.marks[0]]);
  });

  it('remembers repeated losses, reveals the drawer one victory at a time and ignores Beyond', () => {
    const book = emptyBook();
    const game = createRun(42);
    const loss: GameState = { ...game, phase:'defeat', round:6 };
    closeBook(book, loss);
    const once = parting(book, loss);
    closeBook(book, loss);
    expect(parting(book, loss)).not.toBe(once);
    expect(greeting(book, game, null, [])).toContain('VI');
    const win = visit(9);
    for (const page of leaves) {
      closeBook(book, win);
      expect(parting(book, win)).toBe(page);
      expect(book.losses).toBe(0);
    }
    closeBook(book, { ...loss, endless:true });
    expect(book.losses).toBe(0);
    expect(book.wins).toBe(leaves.length);
  });

  it('reacts to a large action before a new relic pairing, remembers the pairing, then notices the Degree', () => {
    const game = createRun(9, {degree:6});
    game.relics = ['ouroboros','master-mason'];
    const seen: string[] = [];
    const book = emptyBook();
    expect(greeting(book, game, '800', seen)).toContain('800');
    expect(greeting(book, game, null, seen)).toMatch(/mason/);
    expect(greeting(book, game, null, seen)).toMatch(/seal/);
    expect(seen).toHaveLength(1);
  });

  it('draws rare encounters independently of game RNG and gates later ones by victories', () => {
    const book = emptyBook();
    const game = createRun(1);
    const rng = structuredClone(game.rng);
    for (let i=0; i<200 && !book.encounters.length; i++) encounter(book, {...game, seed:i});
    expect(book.encounters).toEqual([oddities[0]]);
    for (let i=0; i<200; i++) encounter(book, {...game, seed:i});
    expect(book.encounters).toHaveLength(1);
    expect(game.rng).toEqual(rng);
  });
});

describe('Before and after a difficult Measure', () => {
  it('previews the replacement without spending, and preserves the shop limits, earned offers and Omens', () => {
    expect(reserveCase(visit(2))).toBeNull();
    const shop = visit(6);
    const before = structuredClone(shop);
    const next = reserveCase(shop)!;
    expect(next).toBeTruthy();
    expect(shop).toEqual(before);
    expect(reserveCase(shop)).toEqual(next);
    expect(next.shop!.bonus).toEqual(shop.shop!.bonus);
    expect(next.shop!.visit).toEqual(shop.shop!.visit);
    expect(next.money).toBe(shop.money);
    expect(next.challenge).toEqual(shop.challenge);
    expect(next.rng).not.toEqual(shop.rng);
    expect(reserveCase(next)).toBeNull();
    expect(restockShop(next).ok).toBe(true);
  });
  it('cannot repeat the free swap after saving and continuing or returning a Measure later', () => {
    storage();
    const game = reserveCase(visit(4))!;
    const playlog = createPlaylog();
    playlog.keeperLine = { round:4, text:'A visitor' };
    saveAttempt({ game, playlog, chain:1, chainHeld:false, bestChain:1, actionCount:12, purchases:0 });
    const saved = loadAttempt()!;
    expect(saved.playlog.keeperLine).toEqual(playlog.keeperLine);
    expect(reserveCase(saved.game)).toBeNull();
    const next = leaveShop(saved.game);
    expect(reserveCase(endRound({...next, score:next.target, scoreExact:next.targetExact}))).toBeNull();
  });
  it('records the failed Measure once, gives its Omen a specific counterplay and explains Degree seals', () => {
    expect(Object.keys(advice).sort()).toEqual(Object.keys(OMEN_DEFS).sort());
    const game = leaveShop(visit(5));
    const log = createPlaylog();
    observe(log,game);
    const loss: GameState = {...game, phase:'defeat', actions:0, roundBestExact:'765'};
    observe(log,loss);
    observe(log,loss);
    expect(log.measures).toHaveLength(1);
    expect(log.measures[0].best).toBe('765');
    expect(lessonFromLoss(loss,log)).toContain(advice[game.challenge.measure.omens[0]]);
    expect(sealAdvice(6,5)).toBe('');
    expect(sealAdvice(6,6)).toContain('4 distinct');
  });
});
