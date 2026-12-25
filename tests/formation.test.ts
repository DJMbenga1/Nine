import { describe, expect, it } from 'vitest';
import { emptyBoard } from '../src/game/board';
import { clearReward, formationBonus } from '../src/game/defs';
import {
  buyMastery,
  createRun,
  endRound,
  leaveShop,
  placeStone,
  previewPlace,
  restockShop,
  setActions,
  setHoldRound,
  setTarget,
} from '../src/game/game';
import { evaluateTransition } from '../src/game/scoring';
import type { Stone } from '../src/game/types';
import { arrange, colorsBySize, stone } from './helpers';

function line(entries: [number, Stone][], patch: Partial<Parameters<typeof evaluateTransition>[0]> = {}) {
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

const red = (id: string, type: Stone['type'] = 'ordinary'): Stone => stone({ id, color: 'red', type });

describe('formations', () => {
  it('classifies a lone new mill as simple and leaves its score at 30', () => {
    const scored = line([
      [0, red('a')],
      [1, red('b')],
      [2, red('c')],
    ]);
    expect(scored.mills[0]?.formation).toBe('simple');
    expect(scored.points).toBe(30);
    expect(scored.achievements).toEqual([]);
  });

  it('classifies both lines of a double mill as double, and still lets Ouroboros see a reform', () => {
    const scored = line(
      [
        [0, red('shared')],
        [1, red('a')],
        [2, red('b')],
        [6, red('c')],
        [7, red('d')],
      ],
      { relics: ['ouroboros'], scoredLines: [0] },
    );
    expect(scored.mills.every((mill) => mill.formation === 'double')).toBe(true);
    expect(scored.mills.find((mill) => mill.millId === 0)?.reformed).toBe(true);
    expect(scored.mills.find((mill) => mill.millId === 0)?.multipliers.map((mult) => mult.label)).toEqual(['Ouroboros']);
    expect(scored.mills.find((mill) => mill.millId === 3)?.multipliers).toEqual([]);
    // The first line has three stones and Ouroboros. The second adds two stones and its own bonus.
    expect(scored.mills.find((mill) => mill.millId === 0)?.total).toBe(170);
    expect(scored.mills.find((mill) => mill.millId === 3)?.total).toBe(75);
    expect(scored.points).toBe(245);
  });

  it('links only when a new mill shares a stone with a mill that is still standing', () => {
    const linked = line(
      [
        [0, red('a')],
        [1, red('b')],
        [2, red('c')],
        [6, red('d')],
        [7, red('e')],
      ],
      { previousCompleted: [0] },
    );
    expect(linked.mills).toHaveLength(1);
    expect(linked.mills[0]?.formation).toBe('linked');
    expect(linked.points).toBe(135);

    const apart = line(
      [
        [0, red('a')],
        [1, red('b')],
        [2, red('c')],
        [10, red('d')],
        [11, red('e')],
        [12, red('f')],
      ],
      { previousCompleted: [0] },
    );
    expect(apart.mills[0]?.formation).toBe('simple');
    expect(apart.points).toBe(30);
  });

  it('scores a restoration only when a scored line is broken and formed again', () => {
    const restored = line(
      [
        [0, red('a')],
        [1, red('b')],
        [2, red('c')],
      ],
      { scoredLines: [0] },
    );
    expect(restored.mills[0]?.formation).toBe('restoration');
    // 30 + the level-1 Restoration bonus 15.
    expect(restored.points).toBe(45);

    const standing = line(
      [
        [0, red('a')],
        [1, red('b')],
        [2, red('c')],
      ],
      { previousCompleted: [0], scoredLines: [0] },
    );
    expect(standing.mills).toHaveLength(0);
    expect(standing.points).toBe(0);
  });

  it('awards spectrum once for three standing colors and lets a wild fill one of them', () => {
    const board: [number, Stone][] = [
      [0, red('a')],
      [1, red('b')],
      [2, red('c')],
      [8, stone({ id: 'd', color: 'blue' })],
      [9, stone({ id: 'e', color: 'blue' })],
      [10, stone({ id: 'f', color: 'blue' })],
      [16, stone({ id: 'g', color: 'green' })],
      [17, stone({ id: 'wild', type: 'prism', color: 'red' })],
      [18, stone({ id: 'h', color: 'green' })],
    ];
    // Even a mastered Simple Mill with a breakthrough gives way to Spectrum.
    const first = line(board, { previousCompleted: [0, 4], mastery: { simple: 5 }, breakthroughs: { simple: 2 } });
    expect(first.mills[0]?.color).toBe('green');
    expect(first.mills[0]?.formation).toBe('spectrum');
    expect(first.achievements).toEqual([{ id: 'spectrum', mills: [0, 4, 8], points: 375 }]);
    expect(first.mills[0]?.total).toBe(90);
    expect(first.points).toBe(465);

    const again = line(board, { previousCompleted: [0, 4], spectrumAwarded: true, reflectionAwarded: true });
    expect(again.achievements).toEqual([]);
    expect(again.points).toBe(30);
  });

  it('awards each perfect ring once, and only when all four sides are valid', () => {
    const outer: [number, Stone][] = [
      [0, red('a')], [1, red('b')], [2, red('c')],
      [3, red('d')], [4, red('e')],
      [5, red('f')], [6, red('g')],
      [7, red('h')],
    ];
    const first = line(outer, { reflectionAwarded: true, previousCompleted: [0, 1, 2] });
    expect(first.achievements).toEqual([{ id: 'perfect-ring', ring: 0, points: 1000 }]);
    expect(first.mills[0]?.formation).toBe('perfect-ring');
    expect(first.points).toBe(1180);
    // Only the line resonates. Retention follows Perfect Ring mastery.
    const trained = line(outer, { previousCompleted: [0, 1, 2], mastery: { linked: 4, 'perfect-ring': 2 } });
    expect(trained.mills[0]?.total).toBe(80);
    expect(trained.resonance.map(r => r.points).sort((a, b) => a - b)).toEqual([24, 44, 44]);
    expect(trained.points).toBe(2192);

    const repeat = line(outer, { reflectionAwarded: true, previousCompleted: [0, 1, 2], ringsAwarded: [true, false, false] });
    expect(repeat.achievements).toEqual([]);
    expect(repeat.points).toBe(202);

    const broken = line(
      [
        [0, red('a')], [1, red('b')], [2, red('c')],
        [3, stone({ id: 'd', color: 'blue' })], [4, red('e')],
        [5, red('f')], [6, red('g')],
        [7, red('h')],
      ],
      { previousCompleted: [0, 2, 3] },
    );
    expect(broken.achievements).toEqual([]);
  });

  it('adds mastery before mill multipliers and keeps spectrum outside them', () => {
    const linked = line(
      [
        [0, red('a')],
        [1, red('b')],
        [2, red('c')],
        [6, red('d')],
        [7, red('e')],
      ],
      { previousCompleted: [0], mastery: { linked: 5 } },
    );
    // Linked pays 40 + 4 × 55 = 260. The mill scores 310 and retains 70%.
    // The pulse adds 217.
    expect(formationBonus('linked', 5)).toBe(260);
    expect(linked.points).toBe(527);

    const restored = line(
      [
        [0, red('a')],
        [1, red('b')],
        [2, red('c')],
      ],
      { scoredLines: [0], relics: ['ouroboros'], mastery: { restoration: 3 } },
    );
    // Restoration 15 + 2 levels × 40 = 95, added to 30 before Ouroboros ×2.
    expect(formationBonus('restoration', 3)).toBe(95);
    expect(restored.mills[0]?.raw).toBe(125);
    expect(restored.points).toBe(250);

    const spectrum = line(
      [
        [0, red('a', 'ruby')],
        [1, red('b', 'ruby')],
        [2, red('c', 'ruby')],
        [8, stone({ id: 'd', color: 'blue' })],
        [9, stone({ id: 'e', color: 'blue' })],
        [10, stone({ id: 'f', color: 'blue' })],
        [16, stone({ id: 'g', color: 'green' })],
        [17, stone({ id: 'h', color: 'green' })],
        [18, stone({ id: 'i', color: 'green' })],
      ],
      { previousCompleted: [4, 8], relics: ['brotherhood'], reflectionAwarded: true },
    );
    // The three Ruby stones share a cut: Brotherhood ×3 on the mill, and Spectrum’s 375 stays outside it.
    expect(spectrum.mills[0]?.total).toBe(270);
    expect(spectrum.points).toBe(645);
  });

  it('sells one formation study per visit and keeps the level for the run', () => {
    let state = setTarget(createRun(4), 0);
    // The fourth bay holds a study or an engraving; this works a study either way.
    state = { ...state, money: 10, shop: { ...state.shop!, mastery: [{ id: 'double', sold: false }, { id: 'linked', sold: false }] } };
    const offer = state.shop!.mastery[0].id;
    const bought = buyMastery(state, 0);
    expect(bought.ok).toBe(true);
    expect(bought.state.mastery[offer]).toBe(2);
    expect(bought.state.money).toBe(6);
    expect(bought.state.shop?.visit?.studied).toBe(true);
    expect(buyMastery(bought.state, 1).reason).toBe('sold');
    // A restock keeps the rule: no study is offered again this visit, nor sold.
    const restocked = restockShop({ ...bought.state, money: 20 }).state;
    expect(restocked.shop?.mastery).toHaveLength(0);
    expect(buyMastery({ ...restocked, shop: { ...restocked.shop!, mastery: [{ id: 'simple', sold: false }] } }, 0).reason).toBe('sold');
    const next = leaveShop(bought.state);
    expect(next.mastery[offer]).toBe(2);
    expect(next.formationCounts[offer]).toBe(0);
    expect(createRun(4).mastery.simple).toBe(1);
    expect(createRun(4).formationCounts.simple).toBe(0);
  });

  it('matches a linked preview to the placement', () => {
    const [primary, other] = colorsBySize(createRun(3, { challenges: false, keepsakes: false }));
    const reds = primary.ids;
    const blues = other.ids;
    const state = arrange(createRun(3, { challenges: false, keepsakes: false }), {
      hand: [reds[3], blues[0], blues[1], blues[2]],
      board: { 0: reds[0], 1: reds[1], 2: reds[2], 6: reds[4] },
      target: 500,
    });
    const index = state.hand.findIndex((entry) => entry.id === reds[3]);
    const preview = previewPlace(state, index, 7);
    const placed = placeStone(state, index, 7);
    expect(preview?.mills[0]?.formation).toBe('linked');
    expect(preview?.points).toBe(placed.score?.points);
    expect(placed.state.formationCounts.linked).toBe(1);
    expect(placed.state.score).toBe(135);
  });

  it('holds a cleared round until the player ends it, and paying out lowers the clear bonus', () => {
    const script = (hold: boolean) => {
      let state = setHoldRound(createRun(12), hold);
      const reds = colorsBySize(state)[0].ids;
      state = arrange(state, { hand: reds.slice(0, 4), target: 20, actions: 6 });
      state = placeStone(state, state.hand.findIndex((entry) => entry.id === reds[0]), 0).state;
      state = placeStone(state, state.hand.findIndex((entry) => entry.id === reds[1]), 1).state;
      return placeStone(state, state.hand.findIndex((entry) => entry.id === reds[2]), 2).state;
    };
    const stopped = script(false);
    const held = script(true);
    expect(stopped.phase).toBe('shop');
    expect(held.phase).toBe('playing');
    expect(held.score).toBe(30);
    const manual = endRound(held);
    expect(manual.phase).toBe('shop');
    expect(manual.money).toBe(stopped.money);
    expect(manual.lastReward).toBe(clearReward(3));
    const drained = setActions(held, 0);
    expect(drained.phase).toBe('shop');
    expect(drained.lastReward).toBe(clearReward(0));
    expect(clearReward(3)).toBeGreaterThan(clearReward(0));
    expect(drained.money).toBeLessThan(manual.money);
  });
});
