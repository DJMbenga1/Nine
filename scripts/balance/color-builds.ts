// Offline audit, no player saves. See docs/color-builds.md for settings and reproduction.
import { BOARD_IDS, boardOf } from '../../src/game/boards';
import { createRun, grantEngraving, leaveShop, moveStone, placeStone, reverseStones, setHoldRound, setTarget } from '../../src/game/game';
import { asOrdinary, stone } from '../../tests/helpers';
import { rollBays, standStream } from '../../src/game/workshop';
import { playGreedy, setRecorder } from './bots';
import type { EngravingId, GameState, OrdinaryColor, RelicId, StoneType } from '../../src/game/types';

const colors = ['red', 'blue', 'green'] as const;
const builds: Record<OrdinaryColor, { common: RelicId; wax: RelicId; uncommon: RelicId; legendary: RelicId; cut: EngravingId }> = {
  red: { common: 'crimson-harvest', wax: 'scarlet-seal', uncommon: 'bloodline', legendary: 'the-red-king', cut: 'pyre' },
  blue: { common: 'blue-moon', wax: 'indigo-seal', uncommon: 'the-undertow', legendary: 'the-blue-hour', cut: 'whirlpool' },
  green: { common: 'emerald-ledger', wax: 'jade-seal', uncommon: 'the-golden-bough', legendary: 'the-merchant-king', cut: 'orchard' },
};

function fixture(index: number, color: OrdinaryColor, count: number) {
  const board = BOARD_IDS[index % BOARD_IDS.length];
  const seed = 71001 + index;
  const s = setTarget(createRun(seed, { board, keepsakes: false, challenges: false }), 0);
  if (s.phase !== 'shop' || s.bag.length !== 12) throw Error('Unexpected fixture');
  s.bag = s.bag.map((stone, i) => ({
    ...stone, intrinsic: 'stone', rarity: 'common', baseValue: i === 0 ? 40 : 10,
    color: i < count ? color : colors[(colors.indexOf(color) + 1 + i % 2) % 3],
  }));
  return s;
}

function trials(color: OrdinaryColor, count: number, comparisons: boolean) {
  const { common, wax, uncommon, legendary, cut } = builds[color];
  const alternative = { red: 'royal', blue: 'reversal', green: 'gilded' } as const;
  const partner = { red: 'counterweight', blue: 'ouroboros', green: 'crownless-fortune' } as const;
  const setups: [string, RelicId[], EngravingId?, StoneType?][] = comparisons ? [
    ['yardstick', ['yardstick']], ['mortar', ['mortar']],
    ['emerald', [], undefined, 'emerald'], ['sapphire', [], undefined, 'sapphire'],
    ['obsidian', [], undefined, 'obsidian'], ['mercury', [], undefined, 'mercury'],
  ] : [
    ['skip', []], ['common', [common]], ['uncommon', [uncommon]], ['wax', [wax]], ['cut', [], cut],
    ['alternative', [], alternative[color]], ['partner', [partner[color]]], ['partner+pair', [common, uncommon, partner[color]]],
    ['legendary', [legendary]], ['pair', [common, uncommon]], ['pair+cut', [common, uncommon], cut],
  ];
  for (let i = 0; i < 36; i++) {
    const base = fixture(i, color, count);
    const geometry = boardOf(base.boardId);
    const pos = geometry.millsAt.map((lines, p) => ({ p, n: lines.length, degree: geometry.neighbors[p].length }))
      .sort((a, b) => b.n - a.n || b.degree - a.degree || a.p - b.p)[0].p;
    for (const [name, relics, engraving, inscription] of setups) {
      let state: GameState = { ...base, relics, relicsAcquired: relics };
      if (inscription) state.bag = state.bag.map((stone, i) => i ? stone : { ...stone, type: inscription });
      if (engraving) state = grantEngraving(state, pos, engraving);
      let consecutive = 0, previousSwap = false;
      let points = 0, cash = 0, steps = 0, mills = 0, matching = 0, slide = 0, swaps = 0;
      const fired = new Set<string>();
      const scores: number[] = [];
      setRecorder(result => {
        steps++;
        for (const id of result.score?.relics ?? []) fired.add(id);
        for (const award of result.extraActions ?? []) fired.add(award.relic);
        for (const mill of result.score?.mills ?? []) {
          mills++;
          if (mill.color === color) matching++;
          for (const hit of mill.hits) fired.add(hit.id);
        }
        const swap = !!(result.motion?.kind === 'move' && result.motion.from != null && result.snapshot?.board[result.motion.from]);
        if (swap) {
          if (previousSwap) consecutive++;
          swaps++;
          fired.add(engraving!); // All stones in this experiment are plain.
        }
        previousSwap = swap;
        slide += result.score?.aftermath.undertow?.length ?? 0;
      });
      for (let measure = 2; measure <= 3; measure++) {
        previousSwap = false;
        // Same purse and purchase history in every arm. No induced purchases between rounds.
        const opened = leaveShop({ ...state, money: 7, memory: { ...state.memory, spent: 15 } });
        state = playGreedy(setTarget(setHoldRound({ ...opened, auspices: [] }, true), 0), undefined, true);
        if (state.phase !== 'shop' || state.round !== measure) throw Error('Unfinished trial');
        points += state.score;
        scores.push(state.score);
        cash += state.money - opened.money - state.lastReward;
      }
      setRecorder(null);
      const growth = state.bag.reduce((n, s) => n + s.baseValue, 0) - 150;
      console.log(JSON.stringify({ name, color, count, consecutive, seed: base.seed, board: base.boardId, pos, points, scores, cash,
        growth, steps, mills, matching, slide, swaps, fired: [...fired] }));
    }
  }
}

function exposure(color: OrdinaryColor) {
  const { common, uncommon, legendary, wax, cut } = builds[color];
  for (const count of [4, 6, 8]) {
    const state = { ...fixture(0, color, count), round: 5 };
    const visits = 10000;
    const items = [common, uncommon, legendary, wax, cut];
    const hits = [0, 0, 0, 0, 0];
    let first = 0, either = 0, exclusive = 0;
    for (let i = 1; i <= visits; i++) {
      const visit = { ...state, rng: { state: Math.imul(i, 2654435761) >>> 0 } };
      const a = rollBays(visit, standStream(visit, 0), null);
      const b = rollBays(visit, standStream(visit, 1), a);
      const seen = new Set<string>();
      for (const shop of [a, b]) {
        for (const offer of [...shop.relics, ...shop.engravings]) seen.add(offer.id);
        if (shop === a && items.some(id => seen.has(id))) first++;
      }
      if (items.some(id => seen.has(id))) either++;
      if (items.some(id => id !== wax && seen.has(id))) exclusive++;
      items.forEach((id, j) => { if (seen.has(id)) hits[j]++; });
    }
    console.log(JSON.stringify({ color, count, visits, first, either, exclusive, hits }));
  }
}

// Small, deliberate positions supplement the greedy runs. Print actual results so a
// future bug fix won't turn today's incorrect swap outcome into a test contract.
function cases() {
  function setup(id: EngravingId, occupied: number[]) {
    const start = createRun(14, { challenges: false, keepsakes: false });
    const s = grantEngraving(setTarget(asOrdinary(start), 99999), 1, id);
    s.auspices = [];
    s.hand = s.hand.map(t => stone({ id: t.id }));
    for (const at of occupied) s.board[at] = stone({ id: 'p' + at });
    return s;
  }
  for (const cut of ['reversal', 'whirlpool'] as const) {
    const swap = cut === 'reversal' ? reverseStones : moveStone;
    for (const active of [false, true]) {
      const s = setup(cut, [0, 1, 2, 20]);
      s.board[1]!.color = 'blue';
      if (active) s.relics = ['sleight-of-hand', 'understudy'];
      const r = swap(s, 1, 20);
      console.log({ cut, active, ok: r.ok, points: r.score?.points, cost: s.actions - r.state.actions,
        rewards: r.extraActions, bonus: r.score?.mills[0]?.flats });
    }
    const s = setup(cut, [1, 18, 20]);
    s.board[1]!.color = s.board[18]!.color = 'blue';
    const a = swap(s, 1, 18);
    const b = swap(a.state, 1, 20);
    console.log({ cut, first: a.ok, second: b.ok, cost: s.actions - b.state.actions });
  }
  for (const cut of ['pyre', 'royal'] as const) {
    for (const base of [0, 10, 40]) {
      const s = setup(cut, [0, 2]);
      if (base) s.discard = [stone({ id: 'discard', baseValue: base })];
      console.log({ cut, base, points: placeStone(s, 0, 1).score?.points });
    }
  }
  for (const cut of ['orchard', 'gilded'] as const) {
    const s = setup(cut, [0, 2, 9, 17]);
    s.hand[0].color = 'green';
    for (const i of [0, 2, 9, 17]) s.board[i]!.color = 'green';
    const r = placeStone(s, 0, 1);
    console.log({ cut, income: r.state.money - s.money, points: r.score?.points });
  }
}

const [, , mode, arg] = process.argv;
if (mode === 'cases') cases();
else {
  if (!['play', 'shop', 'compare'].includes(mode)) throw Error('Expected play, compare, shop or cases');
  if (arg && !colors.some(color => color === arg)) throw Error('Unknown color');
  for (const color of colors) {
    if (arg && arg !== color) continue;
    if (mode === 'shop') exposure(color);
    else for (const count of [6, 8]) trials(color, count, mode === 'compare');
  }
}
