import { afterEach, describe, expect, it, vi } from 'vitest';
import { bestMark, keepNinth, loadDegrees, saveDegrees } from '../src/degrees';
import { brokenTarget, openingTarget, sealSize, targetRise } from '../src/game/degrees';
import { riseNote } from '../src/degreeView';
import { boardOf } from '../src/game/boards';
import { RELIC_IDS, clearReward, relicPrice, targetExactForRound } from '../src/game/defs';
import { omenReward, severityAt } from '../src/game/challenge';
import { buyRelic, challengeFor, continueEndless, createRun, debugLayout, forceChallenge, leaveShop, placeStone, reserveWare, restartRound, restockShop, setTarget } from '../src/game/game';
import { loadAttempt, saveAttempt } from '../src/attempt';
import { createPlaylog } from '../src/playlog';

function at(round: number, degree: number) {
  let state = createRun(37, { degree, keepsakes: false, challenges: false });
  while (state.round < round) state = leaveShop(setTarget(state, 0));
  return state;
}

function memory() {
  const values = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
}
afterEach(() => vi.unstubAllGlobals());

describe('the Degrees', () => {
  it('advances globally, keeps ordinary wins and never downgrades a pair', () => {
    memory();
    const book = loadDegrees(false);
    expect(book.unlocked).toBe(0);
    expect(keepNinth(book, 'classic', 'balance', 2)).toBe(false);
    expect(keepNinth(book, 'classic', 'balance', 0)).toBe(true);
    expect(keepNinth(book, 'classic', 'balance', 0)).toBe(false);
    for (let n = 1; n <= 18; n++) expect(keepNinth(book, 'nexus', 'prism', n)).toBe(n < 18);
    keepNinth(book, 'nexus', 'prism', 3);
    expect(saveDegrees(book)).toBe(true);
    const saved = loadDegrees(false);
    expect(saved.unlocked).toBe(18);
    expect(bestMark(saved, 'classic', 'balance')).toBe(0);
    expect(bestMark(saved, 'classic', 'prism')).toBe(-1);
    expect(bestMark(saved, 'nexus')).toBe(18);
    expect(bestMark(saved, undefined, 'prism')).toBe(18);
  });

  it('respects earlier victories without inventing pair records', () => {
    memory();
    expect(loadDegrees(true)).toEqual({ unlocked: 1, marks: {} });
    expect(createRun(1, { degree: 19 }).degree).toBe(0);
  });

  it('raises targets by 5 to 10%, never in Measure I, on Ordinary or Beyond', () => {
    for (let round = 1; round <= 12; round++) expect(targetRise(round, 0)).toBe(0);
    for (let degree = 1; degree <= 18; degree++) {
      expect(openingTarget(1, degree)).toBe(targetExactForRound(1));
      expect(openingTarget(10, degree)).toBe(targetExactForRound(10));
      const rise = targetRise(2, degree);
      expect(rise).toBeGreaterThanOrEqual(Math.max(5, targetRise(2, degree - 1)));
      expect(rise).toBeLessThanOrEqual(10);
      for (let round = 2; round <= 9; round++) {
        expect(targetRise(round, degree) - rise).toBe(degree >= 17 && round >= 4 ? 10 : 0);
      }
    }
    expect([1, 4, 7, 10, 13, 16, 18].map(degree => targetRise(2, degree))).toEqual([5, 6, 7, 8, 9, 10, 10]);
    expect(at(1, 18).target).toBe(125);
  });

  it('says what the chosen Degree adds to the targets', () => {
    expect(riseNote(0)).toBe('');
    expect(riseNote(8)).toContain('Raised by 7% in Measures II to IX.');
    expect(riseNote(18)).toContain('Raised by 10% in Measures II and III, and 20% in IV to IX.');
  });

  it('stacks economy, Auspices and action changes at the correct thresholds', () => {
    expect(createRun(1, { degree: 1, board: 'ascetic' }).money).toBe(5);
    expect(at(1, 0).money).toBe(4);
    expect(at(1, 9).money).toBe(3);
    expect(clearReward(4, 6)).toBe(9);
    expect(clearReward(4, 7)).toBe(8);
    expect(at(5, 4).auspices).toHaveLength(3);
    expect(at(5, 5).auspices).toHaveLength(2);
    expect(at(7, 7).actions).toBe(13);
    expect(at(7, 8).actions).toBe(12);
    expect(at(7, 9).auspices).toHaveLength(2);
    expect(at(9, 9).auspices).toHaveLength(3);
    for (const board of ['classic', 'fractured'] as const) {
      const shop = setTarget(createRun(15, { degree: 4, board }), 0);
      const free = restockShop(shop).state;
      expect(free.money).toBe(shop.money);
      expect(restockShop(free).state.money).toBe(shop.money - (board === 'classic' ? 3 : 2));
    }
  });

  it('changes the chance of three kinds only in IV and V at II, while expanding the pool', () => {
    const before = createRun(1, { degree: 1 });
    const after = { ...before, degree: 2 };
    for (const r of [2, 7, 8]) {
      const base = challengeFor(before, r);
      const expanded = challengeFor(after, r);
      expect(expanded.report.budget).toBe(base.report.budget);
      expect(expanded.afflictions).toHaveLength(base.afflictions.length);
    }
    for (const r of [4, 5]) {
      const triples = (degree: number) => Array.from({ length: 100 }, (_, seed) =>
        challengeFor({ ...before, degree, seed }, r)).filter(m => m.afflictions.length === 3).length;
      expect(triples(2)).toBeGreaterThan(triples(1));
    }
  });

  it('rounds each Seal from its base, with no effect Beyond', () => {
    for (const [r, values] of [
      [3, [1260, 1050, 840, 630]],
      [6, [7208, 6307, 5406, 4505, 3604]],
      [9, [26750, 24075, 21400, 18725, 16050, 13375]],
    ] as const) {
      expect(at(r, r - 1).target).toBe(Number(brokenTarget(r, r - 1)));
      expect(at(r, r).target).toBe(values[0]);
      expect(values.map((_, i) => Number(openingTarget(r, r, i)))).toEqual(values);
    }
    const hollow = forceChallenge(at(9, 9), { omens: ['hollow'] });
    expect(hollow.challenge.measure.omens).toContain('hollow');
    expect(hollow.target).toBe(26750);
    expect(sealSize(12, 9)).toBe(0);
    const won = setTarget(at(9, 9), 0);
    expect(won.phase).toBe('victory');
    expect(leaveShop(continueEndless(won)).targetExact).toBe(targetExactForRound(10));
  });

  it('counts two fresh lines, resumes exactly, and restores the Seal on restart', () => {
    memory();
    const ready = debugLayout(at(9, 9), 'double');
    const pos = ready.board.findIndex((stone, i) => !stone && boardOf('classic').millsAt[i].filter(id =>
      boardOf('classic').mills[id].every(p => p === i || ready.board[p])).length >= 2);
    const game = placeStone(ready, 0, pos).state;
    expect(game.targetExact).toBe('21400');
    expect(saveAttempt({ game, playlog: createPlaylog(), chain: 0, chainHeld: false, bestChain: 0, actionCount: 1, purchases: 0 })).toBe(true);
    const resumed = loadAttempt()!.game;
    expect(resumed.degree).toBe(9);
    expect(resumed.target).toBe(21400);
    expect(restartRound(resumed).target).toBe(26750);
  });

  it('can win on the action lowering the target and never credits a repeated line', () => {
    const ready = debugLayout(at(9, 9), 'simple');
    const atPoint = boardOf('classic').mills[0][2];
    const win = placeStone({ ...ready, score: 24074, scoreExact: '24074' }, 0, atPoint).state;
    expect(win.phase).toBe('victory');
    expect(win.lastMeasure?.target).toBe('24075');
    const repeat = placeStone({ ...ready, scoredLines: [0], target: 24075, targetExact: '24075' }, 0, atPoint);
    expect(repeat.ok).toBe(true);
    expect(repeat.state.target).toBe(24075);
  });
});

describe('the second nine', () => {
  const shops = (degree: number) => Array.from({ length: 80 }, (_, seed) =>
    setTarget(createRun(seed, { degree, keepsakes: false }), 0));

  it('carries a mark at IX on to X', () => {
    memory();
    localStorage.setItem('ninefold-profile', '{"version":1,"marks":{"classic/prism":9}}');
    const book = loadDegrees(false);
    expect(book).toMatchObject({ unlocked: 10, marks: { 'classic/prism': 9 } });
  });

  it('sets out one relic from X and prices it higher from XI', () => {
    expect(Math.max(...shops(9).map(state => state.shop!.relics.length))).toBe(2);
    expect(Math.max(...shops(10).map(state => state.shop!.relics.length))).toBe(1);
    for (const state of shops(10)) expect(restockShop(state).state.shop!.relics.length).toBeLessThan(2);
    for (const [degree, extra] of [[10, 0], [11, 1]]) {
      const shop = { ...shops(degree).find(state => state.shop!.relics.length)!, money: 50 };
      expect(buyRelic(shop, 0).state.money).toBe(50 - relicPrice(shop.shop!.relics[0].id) - extra);
    }
  });

  it('does not count a reserved relic as the stand’s one', () => {
    let seen = 0;
    for (let seed = 0; seed < 40; seed++) {
      const shop = setTarget(createRun(seed, { degree: 10, reservation: true }), 0);
      if (!shop.shop!.relics.length) continue;
      const again = restockShop(reserveWare(shop, 'relic', 0).state).state;
      seen += again.shop!.relics.length;
      expect(again.shop!.relics.length).toBeLessThan(2);
    }
    expect(seen).toBeGreaterThan(5);
  });

  it('takes an action from VIII and the starting relic', () => {
    expect(at(8, 12).actions).toBe(at(8, 11).actions - 1);
    expect(at(7, 12).actions).toBe(at(7, 11).actions);
    expect(createRun(5, { degree: 15 }).relics).toHaveLength(1);
    expect(createRun(5, { degree: 16 })).toMatchObject({ phase: 'playing', relics: [] });
  });

  it('brings Afflictions forward a Measure, and never eases II', () => {
    for (let round = 1; round < 9; round++) expect(severityAt(3, round, true, 13)).toBe(severityAt(3, round + 1, true, 12) ?? severityAt(3, round, true, 13));
    const kinds = (degree: number, round: number) => {
      const state = createRun(1, { degree });
      return Array.from({ length: 100 }, (_, seed) => challengeFor({ ...state, seed }, round).afflictions.length).reduce((a, b) => a + b);
    };
    for (const round of [1, 2, 4, 5, 7, 8]) expect(kinds(13, round)).toBeGreaterThanOrEqual(kinds(12, round));
    expect(kinds(13, 7)).toBeGreaterThan(kinds(12, 7));
  });

  it('pays less for an Omen from XIV', () => {
    const { measure } = forceChallenge(at(6, 0), { omens: ['hollow'] }).challenge;
    expect(omenReward(measure, 14)).toEqual({ ...omenReward(measure, 13), money: omenReward(measure).money - 2 });
  });

  it('thickens the Seals at XV and raises the later targets at XVII', () => {
    expect([3, 6, 9].map(round => sealSize(round, 15))).toEqual([4, 5, 6]);
    for (const degree of [15, 17]) for (const round of [3, 6, 9]) {
      const broken = Number(brokenTarget(round, degree));
      expect(Number(openingTarget(round, degree))).toBe(2 * broken);
      expect(broken).toBe(Math.round(Number(targetExactForRound(round)) * (degree === 15 ? 1.09 : round > 3 ? 1.2 : 1.1)));
    }
    expect(openingTarget(3, 17)).toBe(openingTarget(3, 16));
    expect([at(4, 16).target, at(4, 17).target]).toEqual([1375, 1500]);
    expect([2, 3, 4, 5, 6, 7, 8, 9].map(round => Number(brokenTarget(round, 18)))).toEqual([330, 660, 1500, 2640, 4080, 7800, 11400, 15000]);
    expect(openingTarget(10, 18)).toBe(targetExactForRound(10));
  });

  it('brings two Omens to the Ninth at XVIII, foretold and saved', () => {
    memory();
    for (let seed = 1; seed <= 25; seed++) {
      let state = createRun(seed, { degree: 18 });
      while (state.round < 8 || state.phase !== 'shop') state = state.phase === 'shop' ? leaveShop({ ...state, pendingNatures: undefined }) : setTarget(state, 0);
      const foretold = state.challenge.upcoming!.omens;
      expect(new Set(foretold).size).toBe(2);
      state = leaveShop({ ...state, pendingNatures: undefined });
      expect(state.challenge.measure.omens).toEqual(foretold);
      expect(restartRound(state).challenge.measure.omens).toEqual(foretold);
      expect(saveAttempt({ game: state, playlog: createPlaylog(), chain: 0, chainHeld: false, bestChain: 0, actionCount: 1, purchases: 0 })).toBe(true);
      expect(loadAttempt()!.game.challenge.second).toBe(foretold[1]);
      const ninth = setTarget(createRun(seed, { degree: 17 }), 0);
      expect(ninth.challenge.second).toBeUndefined();
    }
  });

  it('knows every relic’s price at every Degree', () => {
    for (const id of RELIC_IDS) expect(relicPrice(id, 18)).toBe(relicPrice(id) + 1);
  });
});
