import { describe, expect, it } from 'vitest';
import { emptyBoard } from '../src/game/board';
import { boardOf } from '../src/game/boards';
import { AUSPICE_CONFIG, awake, drawAuspices, spend } from '../src/game/auspices';
import { affectedPoints, clearMeasure, closedPoints } from '../src/game/challenge';
import { AUSPICE_VALUES, BALANCE, BALANCE_PRESETS, DEFAULT_BALANCE, PRICES, balanceId, useBalance } from '../src/game/defs';
import {
  buyService,
  buyStock,
  challengeFor,
  KEEPSAKES,
  allStones,
  createRun,
  drawKeepsake,
  meagreHand,
  leaveShop,
  moveStone,
  moveTargets,
  placeStone,
  placementTargets,
  previewMove,
  previewPlace,
  setTarget,
} from '../src/game/game';
import { INTEREST, RELIC_DEFS } from '../src/game/relics';
import { evaluateTransition } from '../src/game/scoring';
import type { Auspice, AuspiceKind, EngravingId, GameState, Stone } from '../src/game/types';
import { arrange, asOrdinary, colorsBySize, stone } from './helpers';

const classic = boardOf('classic');

function scoreLine(entries: [number, Stone][], auspices: Auspice[], patch: Partial<Parameters<typeof evaluateTransition>[0]> = {}) {
  const board = emptyBoard();
  for (const [pos, entry] of entries) board[pos] = entry;
  return evaluateTransition({
    board,
    previousCompleted: [],
    scoredLines: [],
    relics: [],
    millUpgrade: 0,
    firstMillScored: false,
    action: 'place',
    movedStoneId: null,
    auspices,
    ...patch,
  });
}

const red = (id: string): Stone => stone({ id, color: 'red' });

/** A run whose first Measure is set out by hand: three of one color, two already on a line. */
function nearlyMill(seed: number, auspices: Auspice[], extra: Partial<Parameters<typeof arrange>[1]> = {}) {
  const base = asOrdinary(createRun(seed, { challenges: false, keepsakes: false }));
  const ids = colorsBySize(base)[0].ids;
  return {
    ids,
    state: arrange(base, { hand: [ids[2]], board: { 0: ids[0], 1: ids[1] }, auspices, target: 100000, ...extra }),
  };
}

describe('auspices: where they fall', () => {
  it('are drawn from the seed and the Measure alone', () => {
    const a = createRun(4242);
    const b = createRun(4242);
    expect(a.auspices).toEqual(b.auspices);
    expect(a.auspices?.length).toBe(AUSPICE_CONFIG.counts[0]);
    const input = { seed: 4242, round: 3, geometry: classic, measure: null, engravings: classic.points.map(() => []) };
    expect(drawAuspices(input)).toEqual(drawAuspices(input));
  });

  it('keep their count, never share a line, and the First Measure shows a Lamp and no Current', () => {
    for (let seed = 1; seed <= 120; seed++) {
      for (let round = 1; round <= 11; round++) {
        const drawn = drawAuspices({ seed, round, geometry: classic, measure: null, engravings: classic.points.map(() => []) });
        expect(drawn).toHaveLength(round > 9 ? AUSPICE_CONFIG.endless : AUSPICE_CONFIG.counts[round - 1]);
        for (const line of classic.mills) {
          expect(drawn.filter((auspice) => line.includes(auspice.pos)).length).toBeLessThanOrEqual(1);
        }
        const plain = new Set(drawn.map((auspice) => auspice.kind).filter((kind) => kind !== 'confluence'));
        // Two kinds a Measure; a Confluence that found no crossing becomes a Lamp.
        if (plain.size > 2) expect(plain.has('lamp')).toBe(true);
        if (round === 1) {
          expect(drawn.some((auspice) => auspice.kind === 'lamp')).toBe(true);
          expect(drawn.some((auspice) => auspice.kind === 'current' || auspice.kind === 'confluence')).toBe(false);
        }
        for (const confluence of drawn.filter((auspice) => auspice.kind === 'confluence')) {
          expect(classic.millsAt[confluence.pos].length).toBeGreaterThanOrEqual(2);
        }
      }
    }
  });

  it('show a Confluence now and then from the Second Measure', () => {
    let rare = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const drawn = drawAuspices({ seed, round: 4, geometry: classic, measure: null, engravings: classic.points.map(() => []) });
      if (drawn.some((auspice) => auspice.kind === 'confluence')) rare++;
    }
    expect(rare).toBeGreaterThan(20);
    expect(rare).toBeLessThan(90);
  });

  it('keep off every point an Affliction touches or closes', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const run = createRun(seed);
      for (let round = 1; round <= 9; round++) {
        const measure = challengeFor(run, round);
        const drawn = drawAuspices({ seed, round, geometry: classic, measure, engravings: classic.points.map(() => []) });
        const touched = new Set(affectedPoints(measure));
        const closed = closedPoints(measure, emptyBoard());
        for (const auspice of drawn) {
          expect(touched.has(auspice.pos)).toBe(false);
          expect(closed.has(auspice.pos)).toBe(false);
        }
      }
    }
  });

  it('offer no Current while stones cannot move', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const drawn = drawAuspices({ seed, round: 5, geometry: classic, measure: null, engravings: classic.points.map(() => []), fixed: true });
      expect(drawn.some((auspice) => auspice.kind === 'current')).toBe(false);
    }
  });

  it('prefer unengraved points', () => {
    const engravings: EngravingId[][] = classic.points.map((_, pos) => (pos < 12 ? ['empowered'] : []));
    for (let seed = 1; seed <= 60; seed++) {
      const drawn = drawAuspices({ seed, round: 2, geometry: classic, measure: null, engravings });
      for (const auspice of drawn) expect(auspice.pos).toBeGreaterThanOrEqual(12);
    }
  });

  it('lay the first of them on a line through an engraved point, never on the point', () => {
    const engravings: EngravingId[][] = classic.points.map((_, pos) => (pos === 9 ? ['empowered'] : []));
    const near = new Set(classic.millsAt[9].flatMap((id) => classic.mills[id]).filter((pos) => pos !== 9));
    for (let seed = 1; seed <= 60; seed++) {
      const drawn = drawAuspices({ seed, round: 3, geometry: classic, measure: null, engravings });
      expect(drawn.some((auspice) => near.has(auspice.pos))).toBe(true);
      expect(drawn.some((auspice) => auspice.pos === 9)).toBe(false);
    }
  });

  it('fall on every board', () => {
    for (const id of ['classic', 'weaver', 'nexus', 'labyrinth', 'ascetic', 'fractured'] as const) {
      const geometry = boardOf(id);
      for (let seed = 1; seed <= 20; seed++) {
        const drawn = drawAuspices({ seed, round: 5, geometry, measure: null, engravings: geometry.points.map(() => []) });
        expect(drawn.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('are spent one by one', () => {
    const laid: Auspice[] = [{ pos: 1, kind: 'lamp' }, { pos: 9, kind: 'tide' }];
    const spent = spend(laid, [1]);
    expect(spent).toEqual([{ pos: 1, kind: 'lamp', spent: true }, { pos: 9, kind: 'tide' }]);
    expect(awake(spent)).toEqual([{ pos: 9, kind: 'tide' }]);
  });
});

describe('auspices: what they give', () => {
  const mill: [number, Stone][] = [[0, red('a')], [1, red('b')], [2, red('c')]];

  it('a Lamp doubles each line through it, once', () => {
    const plain = scoreLine(mill, []);
    const lit = scoreLine(mill, [{ pos: 1, kind: 'lamp' }]);
    expect(lit.points).toBe(plain.points * AUSPICE_VALUES.lamp);
    expect(lit.boons).toMatchObject([{ pos: 1, kind: 'lamp', mills: [0], factor: 2 }]);
    expect(lit.mills[0].multipliers.some((mult) => mult.auspice === 'lamp')).toBe(true);
    expect(scoreLine(mill, [{ pos: 1, kind: 'lamp', spent: true }]).points).toBe(plain.points);
    // A Lamp off the line sleeps on.
    expect(scoreLine(mill, [{ pos: 9, kind: 'lamp' }]).boons).toEqual([]);
  });

  it('a Current answers only a stone slid onto it', () => {
    const current: Auspice[] = [{ pos: 2, kind: 'current' }];
    expect(scoreLine(mill, current).boons).toEqual([]);
    const slid = scoreLine(mill, current, { action: 'move', movedStoneId: 'c' });
    expect(slid.boons).toMatchObject([{ kind: 'current', factor: AUSPICE_VALUES.current }]);
    const elsewhere = scoreLine(mill, current, { action: 'move', movedStoneId: 'a' });
    expect(elsewhere.boons).toEqual([]);
  });

  it('a Confluence needs both of its lines at once', () => {
    const one = scoreLine(mill, [{ pos: 0, kind: 'confluence' }]);
    expect(one.boons).toEqual([]);
    const both = scoreLine([...mill, [7, red('d')], [6, red('e')]], [{ pos: 0, kind: 'confluence' }]);
    expect(both.mills).toHaveLength(2);
    expect(both.boons).toMatchObject([{ kind: 'confluence', factor: AUSPICE_VALUES.confluence }]);
    for (const scored of both.mills) expect(scored.multipliers.some((mult) => mult.auspice === 'confluence')).toBe(true);
  });

  it('a Tide returns the action and is spent', () => {
    const { state } = nearlyMill(11, [{ pos: 1, kind: 'tide' }], { actions: 5 });
    const placed = placeStone(state, 0, 2);
    expect(placed.ok).toBe(true);
    expect(placed.state.actions).toBe(5);
    expect(placed.score?.boons).toMatchObject([{ kind: 'tide', actions: 1 }]);
    expect(placed.state.auspices).toEqual([{ pos: 1, kind: 'tide', spent: true }]);
  });

  it('a Purse pays into the purse', () => {
    const { state } = nearlyMill(12, [{ pos: 0, kind: 'purse' }], { money: 2 });
    const placed = placeStone(state, 0, 2);
    expect(placed.state.money).toBe(2 + AUSPICE_VALUES.purse);
  });

  it('a Seed grows the stone standing on it, for good', () => {
    const { state, ids } = nearlyMill(13, [{ pos: 1, kind: 'seed' }]);
    const before = state.board[1]!.baseValue;
    const placed = placeStone(state, 0, 2);
    expect(placed.state.board[1]!.id).toBe(ids[1]);
    expect(placed.state.board[1]!.baseValue).toBe(before + AUSPICE_VALUES.seed);
  });

  it('a spent Auspice gives nothing more', () => {
    const { state } = nearlyMill(14, [{ pos: 1, kind: 'purse', spent: true }], { money: 0 });
    expect(placeStone(state, 0, 2).state.money).toBe(0);
  });
});

describe('keepsakes', () => {
  it("grants one seeded Uncommon or better relic at opening", () => {
    const tiers = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const run = createRun(seed);
      expect(run.relics).toEqual([drawKeepsake(seed)]);
      expect(run.relicsAcquired).toEqual(run.relics);
      tiers.add(RELIC_DEFS[run.relics[0]].rarity);
    }
    expect(tiers).toEqual(new Set(["uncommon", "rare", "legendary"]));
    expect(createRun(99, { keepsakes: false }).relics).toEqual([]);
  });

  it('leaves the quiet keepsakes out of the pool since Playtest 6, and keeps every tier varied', () => {
    const quiet = BALANCE_PRESETS['playtest-6'].quietKeepsakes ?? [];
    expect(quiet.length).toBeGreaterThan(0);
    for (const id of quiet) expect(KEEPSAKES).toContain(id);
    const drawn = new Set<string>();
    for (let seed = 1; seed <= 600; seed++) drawn.add(drawKeepsake(seed));
    for (const id of quiet) expect(drawn.has(id)).toBe(false);
    for (const rarity of ['uncommon', 'rare', 'legendary'] as const) {
      const left = KEEPSAKES.filter((id) => RELIC_DEFS[id].rarity === rarity && !quiet.includes(id));
      expect(left.length).toBeGreaterThanOrEqual(5);
    }
    // Playtest 5 still draws from the whole pool, and the rarity roll is the same under both.
    useBalance('playtest-5');
    try {
      const old = new Set<string>();
      for (let seed = 1; seed <= 600; seed++) old.add(drawKeepsake(seed));
      expect(quiet.some((id) => old.has(id))).toBe(true);
    } finally {
      useBalance(DEFAULT_BALANCE);
    }
  });
});

describe('the opening redraw', () => {
  const hand = (...colors: Stone['color'][]) => colors.map((color, index) => stone({ id: `h${index}`, color }));
  const bag = (red: number, blue: number, green: number) => [
    ...Array.from({ length: red }, (_, i) => stone({ id: `r${i}`, color: 'red' })),
    ...Array.from({ length: blue }, (_, i) => stone({ id: `b${i}`, color: 'blue' })),
    ...Array.from({ length: green }, (_, i) => stone({ id: `g${i}`, color: 'green' })),
  ];

  it('calls a hand meagre only when no two of its stones could share a mill', () => {
    // A 7/3/2 bag: the two greens can never make a mill of their own.
    expect(meagreHand(hand('green', 'green', 'red', 'blue'), bag(7, 3, 2))).toBe(true);
    expect(meagreHand(hand('red', 'red', 'blue', 'green'), bag(7, 3, 2))).toBe(false);
    expect(meagreHand(hand('green', 'green', 'red', 'prismatic'), bag(7, 3, 2))).toBe(false);
    // Four stones in three colors always share one: in a 4/4/4 bag no hand is meagre.
    expect(meagreHand(hand('red', 'blue', 'green', 'red'), bag(4, 4, 4))).toBe(false);
  });

  it('deals a meagre first hand once more, from the seed alone, since Playtest 6', () => {
    let redrawn = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const run = createRun(seed, { keepsakes: false });
      const again = createRun(seed, { keepsakes: false });
      expect(again.hand.map((s) => s.id)).toEqual(run.hand.map((s) => s.id));
      useBalance('playtest-5');
      let first: GameState;
      try {
        first = createRun(seed, { keepsakes: false });
      } finally {
        useBalance(DEFAULT_BALANCE);
      }
      const pool = allStones(first);
      if (meagreHand(first.hand, pool)) {
        redrawn += 1;
        expect(run.hand.map((s) => s.id)).not.toEqual(first.hand.map((s) => s.id));
      } else {
        expect(run.hand.map((s) => s.id)).toEqual(first.hand.map((s) => s.id));
        expect(run.bag.map((s) => s.id)).toEqual(first.bag.map((s) => s.id));
      }
      // The deal never touches the Attempt's own stream: every later shuffle is as it was.
      expect(run.rng).toEqual(first.rng);
    }
    // Rare by design: about one Attempt in fifty-four with no keepsake, one in sixty with one.
    expect(redrawn).toBeGreaterThan(0);
    expect(redrawn).toBeLessThan(40);
  });
});

describe('gliding', () => {
  function laid(relics: GameState['relics'], intrinsic?: Stone['intrinsic']) {
    const base = asOrdinary(createRun(21, { challenges: false, keepsakes: false }));
    const ids = colorsBySize(base)[0].ids;
    const state = arrange(base, { board: { 0: ids[0] }, relics, actions: 5 });
    if (intrinsic) state.board[0] = { ...state.board[0]!, intrinsic };
    return state;
  }

  it('lets The Wanderer\'s Staff slide a stone straight along a line over empty points', () => {
    const plain = laid([]);
    expect(moveTargets(plain, 0).sort()).toEqual([1, 7]);
    const traveler = laid(['traveler']);
    expect(moveTargets(traveler, 0).sort((a, b) => a - b)).toEqual([1, 2, 6, 7]);
    const moved = moveStone(traveler, 0, 2);
    expect(moved.ok).toBe(true);
    expect(moved.state.board[2]?.id).toBe(traveler.board[0]!.id);
  });

  it('lets a Void glide, and stops at a stone in the way', () => {
    const voided = laid([], 'void');
    expect(moveTargets(voided, 0)).toContain(2);
    voided.board[1] = { ...voided.board[0]!, id: 'blocker' };
    expect(moveTargets(voided, 0)).not.toContain(2);
    expect(moveTargets(voided, 0)).toContain(6);
  });
});

describe('the Workshop sets the new stone aside', () => {
  it('opens the next Measure with the stone last bought in hand', () => {
    let found = false;
    for (let seed = 1; seed <= 30 && !found; seed++) {
      const opened = { ...setTarget(createRun(seed), 0), money: 40 };
      const index = opened.shop!.stock.findIndex((offer) => !offer.sold);
      if (index < 0) continue;
      const bought = buyStock(opened, index);
      expect(bought.ok).toBe(true);
      const id = bought.state.reserved![0];
      const next = leaveShop(bought.state);
      expect(next.hand.map((entry) => entry.id)).toContain(id);
      expect(next.reserved).toEqual([]);
      found = true;
    }
    expect(found).toBe(true);
  });

  it('a carved stone is set aside too', () => {
    const opened = setTarget(createRun(3), 0);
    const shop = { ...opened, money: 40, shop: { ...opened.shop!, services: [{ id: 'carve' as const, sold: false }] } };
    const carved = buyService(shop, 0, null, 'blue');
    expect(carved.ok).toBe(true);
    const id = carved.state.reserved![0];
    expect(leaveShop(carved.state).hand.map((entry) => entry.id)).toContain(id);
  });

  it('prices an inscription and a dye at their new cost', () => {
    expect(PRICES.stone).toBe(4);
    expect(PRICES.dye).toBe(5);
  });
});

describe("The Faithful Obol pays interest", () => {
  function kept(money: number, relics: GameState['relics']) {
    const { state } = nearlyMill(31, [], { money, relics, target: 1, actions: 4 });
    return placeStone(state, 0, 2);
  }

  it('pays $1 for every $5 held, up to its cap', () => {
    const plain = kept(12, []);
    expect(plain.state.phase).toBe('shop');
    const coin = kept(12, ['merchants-coin']);
    expect(coin.state.money - plain.state.money).toBe(2);
    expect(coin.state.lastMeasure?.interest).toBe(2);
    const rich = kept(100, ['merchants-coin']);
    expect(rich.state.lastMeasure?.interest).toBe(INTEREST.cap);
  });
});

describe('the Automaton', () => {
  it('gives one action fewer and returns one every third placement', () => {
    const astrolabe = createRun(5, { keepsakes: false, challenges: false });
    const automaton = createRun(5, { instrument: 'automaton', keepsakes: false, challenges: false });
    expect(automaton.actions).toBe(astrolabe.actions - 1);
    let state = automaton;
    const open = () => state.board.findIndex((entry) => !entry);
    for (let i = 0; i < 3; i++) {
      const result = placeStone(state, 0, open());
      expect(result.ok).toBe(true);
      state = result.state;
      if (state.phase !== 'playing') return;
    }
    // Three placements, three actions spent, one returned (and perhaps a Tide's).
    expect(state.actions).toBeGreaterThanOrEqual(automaton.actions - 2);
  });
});

describe('the default balance', () => {
  it('is the one in play once the tests above have tried others', () => {
    expect(balanceId).toBe(DEFAULT_BALANCE);
    expect(BALANCE.targets).toEqual(BALANCE_PRESETS[DEFAULT_BALANCE].targets);
    expect(BALANCE.hollowNinthTarget).toBe(BALANCE_PRESETS[DEFAULT_BALANCE].hollowNinthTarget);
  });

  it('opens with a twelve-stone bag and a small purse', () => {
    const run = createRun(1);
    const stones = run.bag.length + run.hand.length;
    expect(stones).toBe(12);
    expect(run.money).toBe(BALANCE.startingMoney);
  });

  it('kinds stay within the Auspice table', () => {
    const kinds = new Set<AuspiceKind>();
    for (let seed = 1; seed <= 80; seed++) {
      for (let round = 1; round <= 9; round++) {
        for (const auspice of drawAuspices({ seed, round, geometry: classic, measure: null, engravings: classic.points.map(() => []) })) {
          kinds.add(auspice.kind);
        }
      }
    }
    expect([...kinds].sort()).toEqual(['confluence', 'current', 'lamp', 'purse', 'seed', 'tide']);
  });
});

describe('determinism and termination', () => {
  /** Plays an Attempt by the best previewed placement or slide, the same way every time. */
  function playOut(seed: number, board: 'classic' | 'weaver' | 'nexus' | 'labyrinth' | 'ascetic' | 'fractured') {
    let state = createRun(seed, { board });
    const trail: number[] = [];
    for (let step = 0; step < 400 && state.phase === 'playing'; step++) {
      let best: { kind: 'place' | 'move'; a: number; b: number; points: number } | null = null;
      for (let hand = 0; hand < state.hand.length; hand++) {
        for (const pos of placementTargets(state, hand)) {
          const points = previewPlace(state, hand, pos)?.points ?? 0;
          if (!best || points > best.points) best = { kind: 'place', a: hand, b: pos, points };
        }
      }
      for (let from = 0; from < state.board.length; from++) {
        if (!state.board[from]) continue;
        for (const to of moveTargets(state, from)) {
          const points = previewMove(state, from, to)?.points ?? 0;
          if (!best || points > best.points) best = { kind: 'move', a: from, b: to, points };
        }
      }
      if (!best) break;
      const result = best.kind === 'place' ? placeStone(state, best.a, best.b) : moveStone(state, best.a, best.b);
      expect(result.ok).toBe(true);
      state = result.state;
      trail.push(state.score);
    }
    return { state, trail };
  }

  it('the same seed and the same choices give the same Measure, on every board, and every Measure ends', () => {
    for (const board of ['classic', 'weaver', 'nexus', 'labyrinth', 'ascetic', 'fractured'] as const) {
      for (const seed of [3, 17]) {
        const a = playOut(seed, board);
        const b = playOut(seed, board);
        expect(a.trail).toEqual(b.trail);
        expect(a.state.auspices).toEqual(b.state.auspices);
        expect(a.state.phase).not.toBe('playing');
      }
    }
  });
});

it('puts the opening Lamp on a playable route through a mark when one exists', () => {
  const geometry = boardOf('classic');
  const engravings = geometry.points.map(() => []);
  const measure = { ...clearMeasure(1), dormant: [1], locked: [{ pos: 8, color: 'blue' as const }, { pos: 9, color: 'red' as const }] };
  for (let seed = 1; seed <= 50; seed++) {
    const lamp = drawAuspices({ seed, round: 1, geometry, measure, engravings }).find(a => a.kind === 'lamp')!;
    expect(affectedPoints(measure)).not.toContain(lamp.pos);
    const routes = geometry.millsAt[lamp.pos].map(id => geometry.mills[id]);
    expect(routes.some(line => line.some(pos => affectedPoints(measure).includes(pos))
      && !(line.includes(8) && line.includes(9)))).toBe(true);
  }
});
