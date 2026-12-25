// npx vite-node scripts/check-sequences.ts [--stacked | --mixed]
import { deepStrictEqual, equal, ok } from 'node:assert/strict';
import { loadAttempt, saveAttempt } from '../src/attempt';
import { createPlaylog } from '../src/playlog';
import { baysOf } from '../src/game/workshop';
import * as g from '../src/game/game';
import { OMEN_IDS } from '../src/game/omens';
import { BOARD_IDS } from '../src/game/boards';
import { INSTRUMENT_IDS } from '../src/game/instruments';
import { INTRINSIC_IDS } from '../src/game/intrinsic';
import { SPECIAL_TYPES, ENGRAVING_IDS, repeatCut, repeatMark } from '../src/game/defs';
import { reckon, totalOf } from '../src/reckoning';
import type { ActionResult, ActionScore, GameState } from '../src/game/types';

// Use the same serializer and loader as Continue, including exact scoring receipts.
let slot: string | null = null;
Object.defineProperty(globalThis, 'localStorage', { value: {
  setItem(_key: string, value: string) { slot = value; },
  getItem() { return slot; },
  removeItem() { slot = null; },
} });

// Saved data omits undefined fields, and action results can carry callbacks.
function serialized(value: unknown) {
  return JSON.parse(JSON.stringify(value, (_, x) => typeof x === 'bigint' ? { $points: String(x) } : x));
}

function resume(game: GameState, result?: ActionResult) {
  const bestActions = result?.score && result.snapshot && result.motion ? [{
    beats: reckon(result), board: result.snapshot.board, motion: result.motion, total: result.score.exact,
    before: game.scoreExact, after: result.state.scoreExact, round: game.round, action: 1, mastery: game.mastery,
  }] : [];
  ok(saveAttempt({ game, playlog: createPlaylog(), chain: 0, chainHeld: false, bestChain: 0, actionCount: 0, purchases: 0, bestActions }));
  const loaded = loadAttempt();
  ok(loaded);
  deepStrictEqual(serialized(loaded.bestActions), serialized(bestActions));
  return loaded.game;
}

const counts: Record<string, number> = {};
const mixed = process.argv.includes('--mixed');
const stacked = mixed || process.argv.includes('--stacked');
const start = mixed ? 481 : stacked ? 241 : 1;
for (let seed = start; seed < start + 240; seed++) {
  let word = seed;
  const random = (n: number) => (word = (Math.imul(word, 1664525) + 1013904223) >>> 0) % n;
  const pick = <T>(items: readonly T[]) => items[random(items.length)];
  let s = g.createRun(seed, {
    board: BOARD_IDS[(seed - 1) % BOARD_IDS.length],
    instrument: INSTRUMENT_IDS[Math.floor((seed - 1) / BOARD_IDS.length) % INSTRUMENT_IDS.length],
    keepsakes: false,
  });
  s.relics = ['the-lodestone', 'the-inverted-world', 'the-sacrificial-altar', 'the-procession', 'revolving-door',
    'the-retort', 'the-black-key', 'chalk', 'chalk', 'the-undertow', 'the-empty-seat', 'the-crooked-rule',
    'the-great-transmutation', 'the-limners-brush', 'the-self-cutting-burin', 'the-phoenix', 'the-circlet',
    'second-life', 'the-pelican', 'the-collectors-eye', 'trinity', 'the-last-word', 'the-unclosed-door'];

  if (stacked) {
    s.relics.push('the-opposition', 'three-principles', 'ninth-notch', 'the-conjunction', 'the-alchemical-marriage',
      'the-returning-note', 'communion', 'brotherhood', 'shopkeepers-ledger', 'multiplication', 'master-engraver',
      'the-last-word', 'the-phoenix', 'the-censer', 'hall-of-mirrors', 'the-pawnbroker', 'wells-due', 'tax-rebate',
      'accord', 'redoubled', 'the-chisel', 'unwound-watch', 'the-collectors-eye', 'opening-move', 'blue-moon');
    const before = s.relics.length;
    s = g.grantRelic(s, 'philosophers-cabinet');
    equal(s.relics.length, 2 * before + 1);
  }
  for (const stone of g.allStones(s)) {
    stone.intrinsic = pick(INTRINSIC_IDS);
    stone.type = pick(SPECIAL_TYPES);
    if (mixed) {
      const cuts = [stone.type];
      for (let i = 0; i < 2; i++) {
        const next = pick(SPECIAL_TYPES.filter(t => repeatCut(t) || !cuts.includes(t)));
        cuts.push(next);
      }
      stone.enhancements = cuts.slice(1);
    } else if (stacked && repeatCut(stone.type)) stone.enhancements = [stone.type, stone.type];
  }
  for (const marks of s.engravings) {
    const mark = pick(ENGRAVING_IDS);
    marks.push(mark);
    if (stacked && repeatMark(mark)) marks.push(mark);
  }
  s = g.forceChallenge(s, seed % 3 ? { omens: [OMEN_IDS[Math.floor(seed / 3) % OMEN_IDS.length]] } : { severity: 'severe' });
  s.actions = s.openingActions = 32;
  const ids = (state: GameState) => g.allStones(state).map(x => x.id).sort();
  // Only an unprotected Unstable shatter permanently removes a real stone.
  // Optional branches must each be checked against the same pre-action collection.
  function checkCollection(before: GameState, result: ActionResult) {
    const lost = result.score?.relics.includes('black-testament') ? [] : result.score?.shattered ?? [];
    const expected = ids(before);
    for (const id of lost) ok(expected.includes(id), 'only collection stones can shatter permanently');
    deepStrictEqual(ids(result.state), expected.filter(id => !lost.includes(id)));
  }
  for (let i = 0; i < 42 && s.phase === 'playing'; i++) {
    const choices: [string, () => ActionResult, (() => ActionScore | null | undefined)?][] = [];
    const option = <T>(name: string, list: readonly T[], act: (x: T) => ActionResult, preview?: (x: T) => ActionScore | null | undefined) => {
      if (!list.length) return;
      const x = pick(list);
      choices.push([name, () => act(x), preview && (() => preview(x))]);
    };
    const occupied = s.board.filter(Boolean).length;
    for (let h = 0; h < s.hand.length; h++) {
      option('place', g.placementTargets(s, h), p => g.placeStone(s, h, p), p => g.previewPlace(s, h, p));
      option('altar', g.altarTargets(s, h), p => g.sacrificeStone(s, h, p), p => g.previewAltar(s, h, p));
      if (occupied > 3) option('exchange', g.exchangeTargets(s, h), p => g.exchangeStone(s, h, p), p => g.previewExchange(s, h, p));
    }
    if (s.actions && s.bag.length && s.hand.length) choices.push(['discard', () => g.discardStone(s, 0)]);
    if (occupied > 4 || !choices.length) {
      for (let p = 0; p < s.board.length; p++) option('move', g.moveTargets(s, p), t => g.moveStone(s, p, t), t => g.previewMove(s, p, t));
      if (g.previewInvert(s).score) choices.push(['invert', () => g.invertWorld(s), () => g.previewInvert(s).score]);
      option('wheel', g.wheelTurns(s), t => g.turnWheel(s, t), t => g.previewWheel(s, t)?.score);
      option('procession', g.processionSteps(s), t => g.processionMove(s, t), t => g.previewProcession(s, t));
      option('retort', g.retortTargets(s), t => g.retortStone(s, t));
    }
    option('key', g.keyTargets(s), t => g.unlockAffliction(s, t));
    for (const [index, offer] of (s.memory.transmute ?? []).entries()) {
      option('transmute', offer.targets.filter(t => !!g.previewTransmute(s, index, t)), t => g.transmuteStone(s, index, t), t => g.previewTransmute(s, index, t));
    }
    option('chalk', g.chalkTargets(s), t => g.drawChalk(s, t));
    option('reverse', g.reversalSteps(s), t => g.reverseStones(s, t.from, t.to));
    option('pull', g.pullTargets(s), t => g.pullStone(s, t), t => g.previewPull(s, t));
    option('spring', g.springTargets(s), t => g.springStone(s, t));
    if (!choices.length) break;
    const [name, act, preview] = pick(choices);
    try {
      const before = JSON.stringify(s);
      const expected = preview?.();
      const result = act();
      ok(result.ok);
      equal(JSON.stringify(s), before);
      s = resume(s, result);
      deepStrictEqual(serialized(act()), serialized(result));
      equal(JSON.stringify(s), before);
      if (preview) deepStrictEqual(result.score, expected);
      equal(totalOf(reckon(result)), BigInt(result.score?.exact ?? 0));
      checkCollection(s, result);
      // Exercise optional choices on branches without changing the seeded main path.
      const pyre = result.pyre;
      const branches = [result];
      if (pyre) {
        const paid = pyre.sacrifice(pyre.lines[0].millId, pyre.stones[0].id);
        ok(paid.ok);
        checkCollection(s, paid);
        equal(totalOf(reckon(paid)), BigInt(paid.score!.exact));
        branches.push(paid);
        counts.pyre = (counts.pyre ?? 0) + 1;
      }
      for (const { investment } of branches) {
        if (!investment) continue;
        const paid = investment.invest([investment.stones[0].stone.id]);
        ok(paid?.ok);
        checkCollection(s, paid);
        equal(totalOf(reckon(paid)), BigInt(paid.score!.exact));
        counts.investment = (counts.investment ?? 0) + 1;
      }
      s = result.state;
      if (s.phase === 'playing') deepStrictEqual(s.completedMills, g.standingLineColors(s).map(x => x.millId));
      counts[name] = (counts[name] ?? 0) + 1;
    } catch (err) {
      console.error({ seed, i, name, board: s.boardId, instrument: s.instrumentId });
      throw err;
    }
  }

  if (s.phase === 'playing') s = g.endRound({ ...s, score: s.target, scoreExact: s.targetExact });
  if (s.phase !== 'shop') continue;
  s.money = 1000;
  for (let roll = 0; roll < 3; roll++) {
    const shop = s.shop!;
    const wares = [...baysOf(shop), { kind: 'service' as const, offer: 0 }];
    for (const { kind, offer } of wares) {
      const buy = (state: GameState): ActionResult => {
        switch (kind) {
          case 'stock': return g.buyStock(state, offer);
          case 'stone': return g.buyStone(state, offer, state.bag[0].id);
          case 'relic': return g.buyRelic(state, offer);
          case 'engraving': return g.buyEngraving(state, offer, 0, 1);
          case 'mastery': return g.buyMastery(state, offer);
          case 'service': return g.buyService(state, offer, state.bag[0].id, state.bag[0].color === 'red' ? 'green' : 'red');
        }
      };
      const before = JSON.stringify(s);
      const result = buy(s);
      equal(JSON.stringify(s), before);
      if (!result.ok) continue;
      s = result.state;
      equal(buy(s).ok, false);
      equal(new Set(ids(s)).size, ids(s).length);
      counts[kind] = (counts[kind] ?? 0) + 1;
    }
    deepStrictEqual(serialized(g.leaveShop(resume(s))), serialized(g.leaveShop(s)));
    if (roll < 2) {
      const restock = g.restockShop(s);
      ok(restock.ok);
      s = restock.state;
    }
  }
}
console.log(counts);
