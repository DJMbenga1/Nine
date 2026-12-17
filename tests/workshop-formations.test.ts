import { describe, expect, it } from 'vitest';
import { BOARD_IDS, boardOf, emptyBoard, oppositeMill } from '../src/game/board';
import { RELIC_DEFS } from '../src/game/defs';
import { createRun, leaveShop, placeStone, previewPlace, restartRound, restockShop, setTarget } from '../src/game/game';
import { lockOmen } from '../src/game/omen-draw';
import { suppressionOf } from '../src/game/omens';
import { developingFormations, standingLines, type ScoreQuery } from '../src/game/scoring';
import type { BoardAchievementId, Color, GameState, Shop } from '../src/game/types';
import { inventoryReport, rollBays } from '../src/game/workshop';
import { asOrdinary, stone } from './helpers';

function query(red: number[], blue: number[] = [], green: number[] = []): ScoreQuery {
  const board = emptyBoard();
  for (const [color, positions] of Object.entries({ red, blue, green })) {
    for (const pos of positions) board[pos] = stone({ id: 's' + pos, color: color as Color });
  }
  return { board, previousCompleted: [], scoredLines: [], relics: [], millUpgrade: 0,
    firstMillScored: false, action: 'place', movedStoneId: null };
}

function hints(q: ScoreQuery) {
  return developingFormations(q, standingLines(q));
}

function workshop(...workshopHints: BoardAchievementId[]) {
  const s = setTarget(asOrdinary(createRun(51, { keepsakes: false, challenges: false })), 0);
  const shop: Shop = { ...s.shop!, relics: [{ id: 'hourglass', sold: false }], mastery: [], bonus: [] };
  return { ...s, money: 100, shop, memory: { ...s.memory, workshopHints } };
}

function multipliers(s: GameState) {
  const { mastery, relic } = inventoryReport(s).pools;
  return Object.fromEntries([...mastery, ...relic].map(row => [row.id, row.multiplier]));
}

describe('developing board formations', () => {
  it('recognizes an unfinished opposite line on each board, requiring a matching color', () => {
    for (const id of BOARD_IDS) {
      const geometry = boardOf(id);
      const board = emptyBoard(geometry);
      const opposite = oppositeMill(geometry, 0)!;
      for (const p of [...geometry.mills[0], ...geometry.mills[opposite].slice(0, 2)]) board[p] = stone({ id: 'p' + p });
      const q = { ...query([]), board, geometry };
      expect(hints(q)).toEqual(['reflection']);
      board[geometry.mills[opposite][0]]!.color = 'blue';
      expect(hints(q)).toEqual([]);
    }
  });

  it('needs a pair in the missing Spectrum color, respecting wildness and Dormancy', () => {
    const q = query([0, 1, 2], [4, 5, 6, 8], [10]);
    expect(hints(q)).toEqual([]);
    q.board[8]!.type = 'prism';
    expect(hints(q)).toEqual(['spectrum']);
    expect(hints({ ...q, challenge: { suppression: suppressionOf([]), dormant: [8] } })).toEqual([]);
    q.board[10]!.color = 'prismatic';
    expect(hints(q)).toEqual([]);
  });

  it('distinguishes opposite sides from six stones with adjacent sides and seven compatible stones', () => {
    expect(hints(query([0, 1, 2, 4, 5, 6]))).toEqual([]);
    expect(hints(query([0, 1, 2, 3, 4]))).not.toContain('perfect-ring');
    expect(hints(query([0, 1, 2, 3, 4, 5]))).toContain('perfect-ring');
    expect(hints(query([0, 1, 2, 3, 4, 5, 6]))).toContain('perfect-ring');
    expect(hints(query([0, 1, 2, 3, 4, 5], [6]))).not.toContain('perfect-ring');
    expect(hints({ ...query([0, 2, 4, 5, 6]), relics: ['the-empty-seat'] })).toEqual([]);
  });

  it('records a quiet placement only when committed and clears the hint in a fresh Measure', () => {
    const g = setTarget(asOrdinary(createRun(15, { keepsakes: false, challenges: false })), 99999);
    g.auspices = [];
    g.board = query([0, 1, 2, 4]).board.slice();
    g.completedMills = [0];
    g.hand[0].color = 'red';
    expect(previewPlace(g, 0, 5)?.mills).toHaveLength(0);
    expect(g.memory.workshopHints).toBeUndefined();
    const game = placeStone(g, 0, 5).state;
    expect(game.memory.workshopHints).toEqual(['reflection']);
    expect(restartRound(game).memory.workshopHints).toBeUndefined();
    const paid = setTarget(game, 0);
    expect(paid.memory.workshopHints).toEqual(['reflection']);
    expect(leaveShop(paid).memory.workshopHints).toBeUndefined();
  });
});

describe('formation support on the first free restock', () => {
  it('raises only the dedicated relics and matching studies within their tiers', () => {
    const base = multipliers(workshop());
    const choices = {
      'perfect-ring': ['the-circlet', 'crown-of-rings'],
      reflection: ['the-tripod'],
      spectrum: ['three-principles', 'threefold-pact', 'rainbow'],
    };
    for (const tag of Object.keys(choices) as BoardAchievementId[]) {
      const s = workshop(tag);
      s.mastery[tag] = 3;
      const plain = multipliers({ ...s, memory: { ...s.memory, workshopHints: [] } });
      const weights = multipliers(s);
      for (const key of [...choices[tag], 'study ' + tag, 'advanced ' + tag, 'breakthrough ' + tag]) {
        expect(weights[key]).toBe(Math.max(plain[key], 2.25));
        delete weights[key];
        delete plain[key];
      }
      expect(weights).toEqual(plain);
    }
    expect(multipliers(workshop('spectrum', 'reflection'))).toEqual(base);
  });

  it('skips a completed formation, opening matches, purchased offers and bonus relics', () => {
    const s = workshop('reflection');
    const plain = workshop();
    const skip = (state: GameState) => {
      expect(multipliers(state)).toEqual(multipliers({ ...state, memory: plain.memory }));
    };
    skip({ ...s, roundFormationCounts: { ...s.roundFormationCounts, reflection: 1 } });
    skip({ ...s, shop: { ...s.shop, mastery: [{ id: 'reflection', sold: false }] } });
    skip({ ...s, shop: { ...s.shop, relics: [{ id: 'the-tripod', sold: true }] } });
    skip({ ...s, shop: { ...s.shop, bonus: [{ id: 'the-tripod', sold: false }] } });
    const free = restockShop(s).state;
    expect(free.money).toBe(s.money);
    skip(free);
    for (const relics of [free.relics, ['shopkeepers-favor'] as const]) {
      const second = { ...free, relics: [...relics] };
      const actual = restockShop(second).state;
      const expected = restockShop({ ...second, memory: { ...free.memory, workshopHints: [] } }).state;
      expect(actual.shop).toEqual(expected.shop);
      expect(actual.rng).toEqual(expected.rng);
      expect(actual.money === free.money).toBe(relics.length > 0);
    }
  });

  it('resolves competing hints only when the Measure completes one of the formations', () => {
    const mixed = workshop('reflection', 'perfect-ring');
    expect(multipliers(mixed)).toEqual(multipliers(workshop()));
    mixed.roundFormationCounts.reflection = 1;
    expect(multipliers(mixed)).toEqual(multipliers(workshop('perfect-ring')));
  });

  it('leaves initial displays and Omen selection alone', () => {
    const base = createRun(52, { keepsakes: false });
    const hinted: GameState = { ...base, memory: { ...base.memory, workshopHints: ['spectrum'] } };
    expect(rollBays(hinted, hinted.rng, null)).toEqual(rollBays(base, base.rng, null));
    for (const round of [3, 6, 9]) expect(lockOmen(hinted, round).challenge).toEqual(lockOmen(base, round).challenge);
  });

  it('increases actual matches without forcing them or changing categories, rarity, stock or the seeded stream', () => {
    const s = workshop('perfect-ring');
    const plain = { ...s, memory: { ...s.memory, workshopHints: [] } };
    const hits = [0, 0];
    for (let seed = 1; seed <= 500; seed++) {
      const rng = { state: Math.imul(2654435761, seed) >>> 0 };
      const shapes = [plain, s].map((state, i) => {
        const { shop, rng: next } = rollBays(state, rng, state.shop);
        if (shop.relics.some(x => ['the-circlet', 'crown-of-rings'].includes(x.id))
          || shop.mastery.some(x => x.id === 'perfect-ring')) hits[i]++;
        return [next, shop.stock, shop.bays, shop.mastery.map(x => x.type), shop.relics.map(x => RELIC_DEFS[x.id].rarity)];
      });
      expect(shapes[1]).toEqual(shapes[0]);
    }
    expect(hits[1]).toBeGreaterThan(hits[0]);
    expect(hits[1]).toBeLessThan(500);
  });
});
