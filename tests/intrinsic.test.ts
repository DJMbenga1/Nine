import { describe, expect, it } from 'vitest';
import { CLASSIC, emptyBoard } from '../src/game/board';
import { BALANCE } from '../src/game/defs';
import { balanceAmount } from '../src/game/instruments';
import {
  allStones,
  buyService,
  buyStock,
  createRun,
  moveStone,
  placeStone,
  previewPlace,
  restartRound,
  setTarget,
} from '../src/game/game';
import { INTRINSIC_IDS, rarityOf, readingOrder, rollStockStone } from '../src/game/intrinsic';
import { evaluateTransition } from '../src/game/scoring';
import type { Color, EngravingId, IntrinsicId, Rarity, Stone } from '../src/game/types';
import { arrange, asOrdinary, colorsBySize, stone } from './helpers';

function line(
  entries: [number, Stone][],
  patch: Partial<Parameters<typeof evaluateTransition>[0]> = {},
) {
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
    ...patch,
  });
}

/** Stones in a starting bag under the balance in play: every makeup holds the same number. */
const BAG_SIZE = BALANCE.startingBags[0].counts.reduce((sum, count) => sum + count, 0);

function red(id: string, intrinsic?: IntrinsicId, baseValue = 10): Stone {
  return stone({ id, color: 'red', intrinsic, rarity: intrinsic ? rarityOf(intrinsic) : 'common', baseValue });
}

describe('intrinsic stones', () => {
  it('reads a horizontal mill from left to right', () => {
    expect(readingOrder([4, 5, 6], CLASSIC.points)).toEqual([6, 5, 4]);
    expect(readingOrder([0, 1, 2], CLASSIC.points)).toEqual([0, 1, 2]);
  });

  it('pays gold when the stone scores and not when resonance reaches it', () => {
    const scored = line([
      [0, red('g', 'gold')],
      [1, red('a')],
      [2, red('b')],
    ]);
    expect(scored.points).toBe(30);
    expect(scored.money).toEqual([{ source: 'Gold', amount: 1, stoneId: 'g', position: 0 }]);
    expect(scored.removed).toEqual([]);

    const echoed = line([
      [0, red('g', 'gold')],
      [1, red('a')],
      [2, red('b')],
      [3, red('c')],
      [4, red('d')],
    ], { previousCompleted: [0] });
    expect(echoed.resonance.length).toBeGreaterThan(0);
    expect(echoed.money).toEqual([{ source: 'Gold', amount: 1, stoneId: 'g', position: 0 }]);
  });

  it('grows a Pearl by 10 once at a shared corner after the action', () => {
    const scored = line([
      [0, red('gem', 'ruby', 10)],
      [1, red('a')],
      [2, red('b')],
      [6, red('c')],
      [7, red('d')],
    ]);
    expect(scored.mills).toHaveLength(2);
    // The shared Pearl scores once and both lines earn Double Mill.
    expect(scored.mills.map(m => m.total)).toEqual([85, 75]);
    expect(scored.rubyGains).toEqual([{ stoneId: 'gem', amount: 10, label: 'Pearl' }]);

    const restored = line([
      [0, red('gem', 'ruby', 10)],
      [1, red('a')],
      [2, red('b')],
    ], { scoredLines: [0] });
    expect(restored.mills[0]?.formation).toBe('restoration');
    expect(restored.rubyGains).toEqual([{ stoneId: 'gem', amount: 10, label: 'Pearl' }]);
  });

  it('grows by 10 on the Simple Mill and each return to the same line', () => {
    const run = asOrdinary(createRun(42, { keepsakes: false, challenges: false }));
    const [gem, left, right] = colorsBySize(run)[0].ids;
    const start = arrange(run, { hand: [gem], board: { 0: left, 2: right }, target: 1000 });
    start.hand[0].intrinsic = 'ruby';
    const first = placeStone(start, 0, 1);
    expect(first.score?.mills[0].formation).toBe('simple');
    expect(first.state.board[1]?.baseValue).toBe(20);
    let state = first.state;
    for (const base of [20, 30]) {
      const out = moveStone(state, 1, 9);
      const back = moveStone(out.state, 9, 1);
      expect(back.score?.mills[0].formation).toBe('restoration');
      expect(back.score?.mills[0].parts.find(part => part.stoneId === gem)?.amount).toBe(base);
      expect(back.state.board[1]?.baseValue).toBe(base + 10);
      state = back.state;
    }
  });

  it('scores ember three times and names it for removal without mutating the preview', () => {
    const scored = line([
      [0, red('e', 'ember')],
      [1, red('a')],
      [2, red('b')],
    ]);
    // 10 three times for the Ember, 10 each for the others.
    expect(scored.points).toBe(50);
    expect(scored.removed).toEqual(['e']);
    const parts = scored.mills[0]?.parts.filter((part) => part.stoneId === 'e') ?? [];
    expect(parts).toHaveLength(3);
    expect(parts[1]?.notes[0]).toBe('Ember again');
    expect(parts[2]?.notes[0]).toBe('Ember again');
  });

  it('doubles each whole line a crown completes while it stands in another mill, and only once', () => {
    const joined = line([
      [0, red('a')],
      [1, red('crown', 'crown')],
      [2, red('b')],
      [9, red('c')],
      [17, red('d')],
    ]);
    expect(joined.mills).toHaveLength(2);
    expect(joined.mills.flatMap(m => m.parts).filter(p => p.stoneId === 'crown').map(p => p.amount)).toEqual([10]);
    for (const mill of joined.mills) {
      // Both newly formed lines pass through the Crown.
      expect(mill.multipliers.filter((mult) => mult.label === 'Crown ×2')).toEqual([{ label: 'Crown ×2', factor: 2 }]);
    }
    expect(joined.mills.map(m => m.total)).toEqual([170, 150]);
    const aside = line([
      [0, red('crown', 'crown')],
      [1, red('a')],
      [2, red('b')],
      [9, red('c')],
      [17, red('d')],
    ]);
    expect(aside.mills.flatMap((mill) => mill.parts).find((part) => part.stoneId === 'crown')?.amount).toBe(10);
    // At point 0 the Crown stands in only one completed line: nothing is doubled.
    expect(aside.mills.flatMap((mill) => mill.multipliers).some((mult) => mult.label === 'Crown ×2')).toBe(false);
    expect(aside.mills.map(m => m.total)).toEqual([85, 75]);
  });

  it('triples a lone void and withholds the multiplier when a second void joins', () => {
    const alone = line([
      [0, red('v', 'void')],
      [1, red('a')],
      [2, red('b')],
    ]);
    expect(alone.mills[0]?.parts.find((part) => part.stoneId === 'v')?.amount).toBe(30);

    const pair = line([
      [0, red('v', 'void')],
      [1, red('w', 'void')],
      [2, red('b')],
    ]);
    expect(pair.mills[0]?.parts.every((part) => part.amount === 10)).toBe(true);
  });

  it('copies the preceding innate ability, else the following one', () => {
    const first = line([
      [0, red('m', 'mirror')],
      [1, red('g', 'gold')],
      [2, red('a')],
    ]);
    // Nothing precedes the Mirror, so it copies the Gold after it.
    expect(first.money.map((gain) => gain.stoneId).sort()).toEqual(['g', 'm']);
    expect(first.mills[0]?.parts.find((part) => part.stoneId === 'm')?.notes).toContain('Mirrors Gold');

    const between = line([
      [0, red('g', 'gold')],
      [1, red('m', 'mirror')],
      [2, red('e', 'ember')],
    ]);
    // The preceding stone wins: the Mirror pays as Gold and does not burn as the Ember after it.
    expect(between.money.map((gain) => gain.stoneId).sort()).toEqual(['g', 'm']);
    expect(between.removed).toEqual(['e']);

    const copied = line([
      [0, red('g', 'gold')],
      [1, red('m', 'mirror')],
      [2, red('a')],
    ]);
    expect(copied.money.map((gain) => gain.stoneId).sort()).toEqual(['g', 'm']);
    expect(copied.mills[0]?.parts.find((part) => part.stoneId === 'm')?.notes).toContain('Mirrors Gold');

    const mirrors = line([
      [0, red('a', 'mirror')],
      [1, red('b', 'mirror')],
      [2, red('c')],
    ]);
    expect(mirrors.points).toBe(30);
    expect(mirrors.money).toEqual([]);

    const burned = line([
      [0, red('e', 'ember')],
      [1, red('m', 'mirror')],
      [2, red('a')],
    ]);
    expect(burned.removed.sort()).toEqual(['e', 'm']);
    // The Ember and the Mirror copying it score three times each: 30 + 30 + 10.
    expect(burned.points).toBe(70);

    const beside = line([
      [0, red('v', 'void')],
      [1, red('m', 'mirror')],
      [2, red('a')],
    ]);
    expect(beside.mills[0]?.parts.find((part) => part.stoneId === 'm')?.amount).toBe(10);
    expect(beside.mills[0]?.parts.find((part) => part.stoneId === 'v')?.amount).toBe(30);

    const empty = line([
      [0, red('a')],
      [1, red('m', 'mirror')],
      [2, red('b')],
    ]);
    const mirror = empty.mills[0]?.parts.find((part) => part.stoneId === 'm');
    expect(mirror?.amount).toBe(10);
    expect(mirror?.notes.join(' ')).not.toContain('Void');
  });

  it('lets eternal retrigger the other stones once, including a copied ember, and then stops', () => {
    const scored = line([
      [0, red('e', 'eternal')],
      [1, red('gem', 'ruby')],
      [2, red('a')],
    ]);
    expect(scored.points).toBe(50);
    expect(scored.rubyGains).toEqual([{ stoneId: 'gem', amount: 20, label: 'Pearl' }]);
    expect(scored.mills[0]?.parts.filter((part) => part.notes.includes('Scores again'))).toHaveLength(2);

    const marked: EngravingId[][] = Array.from({ length: 24 }, () => []);
    marked[1] = ['empowered'];
    const engraved = line([
      [0, red('e', 'eternal')],
      [1, red('gem', 'ruby')],
      [2, red('a')],
    ], { engravings: marked });
    const rubyParts = engraved.mills[0]?.parts.filter((part) => part.stoneId === 'gem') ?? [];
    // The retrigger scores no engraving; the direct score has Empowered +30.
    expect(rubyParts.map((part) => part.amount).sort()).toEqual([10, 40]);

    const crowd = line([
      [0, red('a', 'eternal')],
      [1, red('b', 'eternal')],
      [2, red('c', 'eternal')],
    ]);
    expect(crowd.mills[0]?.parts).toHaveLength(9);
    expect(crowd.points).toBe(90);

    const reflected = line([
      [0, red('e', 'eternal')],
      [1, red('m', 'mirror')],
      [2, red('a')],
    ]);
    expect(reflected.points).toBe(70);
    expect(reflected.mills[0]?.parts.length).toBeLessThan(12);
  });

  it('keeps a gilded inscription beside innate gold', () => {
    const scored = line([
      [0, stone({ id: 'g', color: 'red', intrinsic: 'gold', type: 'golden' })],
      [1, red('a')],
      [2, red('b')],
    ]);
    expect(scored.money.filter((gain) => gain.stoneId === 'g')).toHaveLength(2);
    expect(scored.points).toBe(30);
  });

  it('treats a naturally prismatic stone as wild and ignores it for the balance', () => {
    const mixed = line([
      [0, stone({ id: 'p', color: 'prismatic', intrinsic: 'stone' })],
      [1, red('a')],
      [2, red('b')],
    ]);
    expect(mixed.mills).toHaveLength(1);
    expect(mixed.mills[0]?.color).toBe('red');
    const blank = line([
      [0, stone({ id: 'a', color: 'prismatic' })],
      [1, stone({ id: 'b', color: 'prismatic' })],
      [2, stone({ id: 'c', color: 'prismatic' })],
    ]);
    expect(blank.mills).toHaveLength(0);
    const board = [
      stone({ id: 'r', color: 'red' }),
      stone({ id: 'b', color: 'blue' }),
      stone({ id: 'g', color: 'green' }),
      stone({ id: 'p', color: 'prismatic', intrinsic: 'eternal' }),
    ];
    expect(balanceAmount(board)).toBe(15);
    expect(balanceAmount([...board, stone({ id: 'r2', color: 'red' })])).toBe(15);
  });

  it('returns a destroyed ember next round and does not let the preview change the run', () => {
    const opened = createRun(8, { challenges: false, keepsakes: false });
    const group = colorsBySize(opened)[0].ids;
    const emberId = group[0];
    const tuned = {
      ...opened,
      bag: opened.bag.map((entry) => entry.id === emberId ? { ...entry, intrinsic: 'ember' as const, rarity: 'uncommon' as const } : entry),
      hand: opened.hand.map((entry) => entry.id === emberId ? { ...entry, intrinsic: 'ember' as const, rarity: 'uncommon' as const } : entry),
    };
    const ready = arrange(tuned, {
      hand: [emberId, group[3]],
      board: { 0: group[1], 1: group[2] },
      actions: 4,
      target: 500,
    });
    const index = ready.hand.findIndex((entry) => entry.id === emberId);
    const before = ready.rng.state;
    const preview = previewPlace(ready, index, 2);
    expect(ready.rng.state).toBe(before);
    expect(ready.ashes).toEqual([]);
    expect(preview?.removed).toContain(emberId);
    // The Ember scores three times: 30 + 10 + 10.
    expect(preview?.points).toBe(50);
    const placed = placeStone(ready, index, 2);
    expect(placed.state.ashes.map((entry) => entry.id)).toEqual([emberId]);
    expect(placed.state.board[2]).toBeNull();
    expect(allStones(placed.state)).toHaveLength(BAG_SIZE);
    expect(placed.state.completedMills).not.toContain(0);
    const again = restartRound(placed.state);
    expect(again.ashes).toEqual([]);
    expect(allStones(again).some((entry) => entry.id === emberId && entry.intrinsic === 'ember')).toBe(true);
  });

  it('sells a stone, copies its innate type, and refuses to dye a stone prismatic', () => {
    let state = setTarget(createRun(5), 0);
    state = { ...state, money: 40 };
    const offer = state.shop!.stock[0];
    const before = new Set(allStones(state).map((entry) => entry.id));
    const bought = buyStock(state, 0);
    expect(bought.ok).toBe(true);
    expect(bought.state.money).toBe(40 - offer.price);
    const added = allStones(bought.state).find((entry) => !before.has(entry.id));
    expect(added).toMatchObject({
      color: offer.stone.color,
      intrinsic: offer.stone.intrinsic,
      rarity: offer.stone.rarity,
      baseValue: 10,
      type: 'ordinary',
    });
    expect(allStones(bought.state)).toHaveLength(BAG_SIZE + 1);

    state = {
      ...bought.state,
      money: 30,
      shop: { ...bought.state.shop!, services: [{ id: 'replicate', sold: false }] },
    };
    const owned = new Set(allStones(state).map((entry) => entry.id));
    const copied = buyService(state, 0, added!.id, null);
    const duplicate = allStones(copied.state).find((entry) => !owned.has(entry.id));
    expect(duplicate).toMatchObject({
      color: added!.color,
      intrinsic: added!.intrinsic,
      rarity: added!.rarity,
      baseValue: 10,
    });
    expect(duplicate?.id).not.toBe(added!.id);

    const prism = allStones(copied.state)[0];
    const dyedBag = copied.state.bag.map((entry) => entry.id === prism.id ? { ...entry, color: 'prismatic' as const } : entry);
    const shop = { ...copied.state.shop!, services: [{ id: 'dye' as const, sold: false }] };
    const blocked = buyService({ ...copied.state, bag: dyedBag, shop, money: 20 }, 0, prism.id, 'prismatic');
    expect(blocked.ok).toBe(false);
    const dyed = buyService({ ...copied.state, bag: dyedBag, shop, money: 20 }, 0, prism.id, 'red');
    const found = allStones(dyed.state).find((entry) => entry.id === prism.id);
    expect(found?.color).toBe('red');
    expect(found?.intrinsic).toBe(prism.intrinsic);
  });

  it('can field a full starting bag of every innate type', () => {
    for (const intrinsic of INTRINSIC_IDS) {
      const run = createRun(2);
      const map = (entry: Stone): Stone => ({ ...entry, intrinsic, rarity: rarityOf(intrinsic) });
      const tuned = {
        ...run,
        bag: run.bag.map(map),
        hand: run.hand.map(map),
        discard: run.discard.map(map),
        ashes: [],
        board: run.board.map((entry) => (entry ? map(entry) : null)),
      };
      const ids = colorsBySize(tuned)[0].ids;
      const state = arrange(tuned, {
        hand: [ids[2], ids[3], ids[4], ids[5]],
        board: { 0: ids[0], 1: ids[1] },
        actions: 3,
        target: 100000,
        // No keepsake: the seed's own would change what a plain mill scores.
        relics: [],
      });
      const placed = placeStone(state, state.hand.findIndex((entry) => entry.id === ids[2]), 2);
      expect(placed.ok).toBe(true);
      expect(Number.isFinite(placed.score?.points)).toBe(true);
      expect(allStones(placed.state)).toHaveLength(BAG_SIZE);
      if (intrinsic === 'eternal') expect(placed.score?.points).toBe(90);
      if (intrinsic === 'ember') expect(placed.state.ashes).toHaveLength(3);
      if (intrinsic === 'gold') {
        expect(placed.score?.money).toHaveLength(3);
        // The Gold placed from the hand to complete the line pays $3; the two standing pay $1.
        expect(placed.score?.money.find((gain) => gain.stoneId === ids[2])?.amount).toBe(3);
        expect(placed.score?.money.reduce((sum, gain) => sum + gain.amount, 0)).toBe(5);
      }
      if (intrinsic === 'stone') expect(placed.score?.points).toBe(30);
    }
  });

  it('rolls every starting stone on its own and repeats a seed exactly', () => {
    const sample = 4000;
    const rarity: Record<Rarity, number> = { common: 0, uncommon: 0, rare: 0, legendary: 0 };
    const types = new Map<string, number>();
    const colors = new Map<string, Set<Color>>();
    let legendaryBags = 0;
    let plainBags = 0;
    let mostLegendary = 0;
    for (let seed = 0; seed < sample; seed += 1) {
      const run = createRun(seed, { keepsakes: false });
      const stones = allStones(run);
      expect(stones).toHaveLength(BAG_SIZE);
      expect(stones.every((entry) => entry.type === 'ordinary' && entry.baseValue === 10)).toBe(true);
      let legendary = 0;
      for (const entry of stones) {
        // A Chimera already wears its first nature when the Attempt begins.
        const kind = entry.chimera ? 'chimera' : entry.intrinsic ?? 'stone';
        rarity[entry.rarity ?? 'common'] += 1;
        types.set(kind, (types.get(kind) ?? 0) + 1);
        const seen = colors.get(kind) ?? new Set<Color>();
        seen.add(entry.color);
        colors.set(kind, seen);
        if (entry.rarity === 'legendary') legendary += 1;
      }
      if (legendary === 0) plainBags += 1;
      legendaryBags += legendary > 0 ? 1 : 0;
      mostLegendary = Math.max(mostLegendary, legendary);
      const again = createRun(seed, { keepsakes: false });
      expect(again.hand.map((entry) => entry.id)).toEqual(run.hand.map((entry) => entry.id));
      expect(allStones(again).map((entry) => `${entry.id}:${entry.color}:${entry.intrinsic}`)).toEqual(
        stones.map((entry) => `${entry.id}:${entry.color}:${entry.intrinsic}`),
      );
    }
    const total = sample * BAG_SIZE;
    const share = (count: number) => count / total;
    expect(share(rarity.common)).toBeGreaterThan(0.73);
    expect(share(rarity.common)).toBeLessThan(0.77);
    expect(share(rarity.uncommon)).toBeGreaterThan(0.17);
    expect(share(rarity.uncommon)).toBeLessThan(0.21);
    expect(share(rarity.rare)).toBeGreaterThan(0.04);
    expect(share(rarity.rare)).toBeLessThan(0.07);
    expect(share(rarity.legendary)).toBeGreaterThan(0.003);
    expect(share(rarity.legendary)).toBeLessThan(0.008);
    expect(types.get("stone")).toBe(rarity.common);
    expect(rarityOf("gold")).toBe("uncommon");
    for (const id of INTRINSIC_IDS) {
      expect(types.get(id) ?? 0).toBeGreaterThan(0);
      expect(colors.get(id)?.has('red')).toBe(true);
      expect(colors.get(id)?.has('blue')).toBe(true);
      expect(colors.get(id)?.has('green')).toBe(true);
    }
    expect(mostLegendary).toBeGreaterThanOrEqual(2);
    expect(plainBags).toBeGreaterThan(0);
    expect(legendaryBags).toBeGreaterThan(0);
  }, 30_000);

  it('stocks the shop from the offer table', () => {
    let rng = { state: 11 };
    const rarity: Record<Rarity, number> = { common: 0, uncommon: 0, rare: 0, legendary: 0 };
    const rare = new Map<IntrinsicId, number>();
    let prismatic = 0;
    const sample = 6000;
    for (let i = 0; i < sample; i += 1) {
      const rolled = rollStockStone(rng, `offer-${i}`);
      rng = rolled.rng;
      rarity[rolled.stone.rarity ?? 'common'] += 1;
      if ((rolled.stone.rarity ?? 'common') === 'rare') {
        const kind = rolled.stone.intrinsic ?? 'stone';
        rare.set(kind, (rare.get(kind) ?? 0) + 1);
      }
      if (rolled.stone.color === 'prismatic') prismatic += 1;
      const price = { common: 3, uncommon: 5, rare: 8, legendary: 12 }[rolled.stone.rarity ?? 'common'];
      expect(rolled.price).toBe(price);
      expect(rolled.stone.baseValue).toBe(10);
      expect(rolled.stone.type).toBe('ordinary');
    }
    expect(rarity.common / sample).toBeGreaterThan(0.42);
    expect(rarity.common / sample).toBeLessThan(0.48);
    expect(rarity.uncommon / sample).toBeGreaterThan(0.32);
    expect(rarity.uncommon / sample).toBeLessThan(0.38);
    expect(rarity.rare / sample).toBeGreaterThan(0.14);
    expect(rarity.rare / sample).toBeLessThan(0.2);
    expect(rarity.legendary / sample).toBeGreaterThan(0.02);
    expect(rarity.legendary / sample).toBeLessThan(0.045);
    expect(prismatic / sample).toBeGreaterThan(0.035);
    expect(prismatic / sample).toBeLessThan(0.07);
    const rareTypes = INTRINSIC_IDS.filter(id => rarityOf(id) === 'rare');
    for (const id of rareTypes) {
      expect((rare.get(id) ?? 0) / rarity.rare).toBeCloseTo(1 / rareTypes.length, 1);
    }
  });
});
