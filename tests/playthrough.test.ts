import { describe, expect, it } from 'vitest';
import { MILLS, MILLS_AT } from '../src/game/board';
import { BALANCE, relicPrice, ENGRAVING_DEFS, PRICES } from '../src/game/defs';
import {
  allStones,
  buyEngraving,
  buyRelic,
  buyStone,
  createRun,
  discardStone,
  leaveShop,
  moveStone,
  moveTargets,
  placeStone,
  placementTargets,
  previewMove,
  previewPlace,
} from '../src/game/game';
import type { ActionResult, GameState, RelicId, Stone, StoneType } from '../src/game/types';

const RELIC_PRIORITY: RelicId[] = [
  'empty-throne',
  'master-mason',
  'ouroboros',
  'twin-crown',
  'hourglass',
  'architects-seal',
  'traveler',
  'brotherhood',
  'alchemists-eye',
  'merchants-coin',
  'opening-move',
  'communion',
];

const STONE_PRIORITY: StoneType[] = ['ruby', 'mercury', 'crown', 'prism', 'sapphire', 'golden', 'emerald'];

function compatible(group: Stone[]): boolean {
  const anchors = group.filter((stone) => stone.type !== 'prism');
  if (anchors.length === 0) return false;
  return anchors.every((stone) => stone.color === anchors[0].color);
}

function develop(state: GameState, stone: Stone, pos: number): number {
  let score = 0;
  for (const millId of MILLS_AT[pos]) {
    const others = MILLS[millId].filter((point) => point !== pos).map((point) => state.board[point]).filter((entry): entry is Stone => !!entry);
    if (others.length && !compatible([stone, ...others])) score -= 2;
    else score += others.length === 0 ? 1 : 8;
  }
  return score;
}

function act(state: GameState): ActionResult | null {
  const options: { points: number; play: () => ActionResult }[] = [];
  for (let index = 0; index < state.hand.length; index++) {
    for (const pos of placementTargets(state, index)) {
      options.push({
        points: previewPlace(state, index, pos)?.points ?? -1,
        play: () => placeStone(state, index, pos),
      });
    }
  }
  for (let from = 0; from < 24; from++) {
    if (!state.board[from]) continue;
    for (const to of moveTargets(state, from)) {
      options.push({
        points: previewMove(state, from, to)?.points ?? -1,
        play: () => moveStone(state, from, to),
      });
    }
  }
  options.sort((a, b) => b.points - a.points);
  if (options[0] && options[0].points > 0) return options[0].play();
  if (state.completedMills.length) {
    for (const millId of state.completedMills) {
      for (const pos of MILLS[millId]) {
        const dest = moveTargets(state, pos)[0];
        if (dest != null) return moveStone(state, pos, dest);
      }
    }
  }
  let placement: { score: number; play: () => ActionResult } | null = null;
  for (let index = 0; index < state.hand.length; index++) {
    for (const pos of placementTargets(state, index)) {
      const score = develop(state, state.hand[index], pos);
      if (!placement || score > placement.score) {
        placement = { score, play: () => placeStone(state, index, pos) };
      }
    }
  }
  if (placement && placement.score > 0) return placement.play();
  if (state.bag.length > 0 && state.hand.length > 0) {
    let worst = 0;
    let worstScore = Infinity;
    for (let index = 0; index < state.hand.length; index++) {
      let bestForStone = -Infinity;
      for (const pos of placementTargets(state, index)) {
        bestForStone = Math.max(bestForStone, develop(state, state.hand[index], pos));
      }
      if (bestForStone < worstScore) {
        worstScore = bestForStone;
        worst = index;
      }
    }
    return discardStone(state, worst);
  }
  if (placement) return placement.play();
  return null;
}

function shop(state: GameState): GameState {
  if (state.phase !== 'shop' || !state.shop) return state;
  const offers = state.shop.engravings;
  for (let index = 0; index < offers.length; index++) {
    const offer = offers[index];
    if (!offer || offer.sold || state.money < ENGRAVING_DEFS[offer.id].price) continue;
    const spot = state.engravings.findIndex((marks) => !marks.includes(offer.id));
    if (spot < 0) continue;
    const bought = buyEngraving(state, index, spot);
    if (bought.ok) state = bought.state;
  }
  for (const id of RELIC_PRIORITY) {
    if (!state.shop) break;
    const index = state.shop.relics.findIndex((offer) => offer.id === id && !offer.sold);
    if (index < 0 || state.money < relicPrice(id)) continue;
    const bought = buyRelic(state, index);
    if (bought.ok) state = bought.state;
  }
  for (const type of STONE_PRIORITY) {
    if (!state.shop) break;
    const index = state.shop.stones.findIndex((offer) => offer.type === type && !offer.sold);
    if (index < 0 || state.money < PRICES.stone) continue;
    const ordinary = state.bag.find((stone) => stone.type === 'ordinary');
    if (!ordinary) break;
    const bought = buyStone(state, index, ordinary.id);
    if (bought.ok) state = bought.state;
  }
  return leaveShop(state);
}

function playSeed(seed: number): { round: number; phase: string; score: number; money: number; relics: string[] } {
  let state = createRun(seed);
  // A twelve-stone bag. The greedy Workshop only inscribes stones it already holds, so the count never changes.
  const size = allStones(state).length;
  expect(size).toBe(12);
  let guard = 0;
  while (state.phase !== 'victory' && state.phase !== 'defeat' && guard < 400) {
    if (state.phase === 'shop') state = shop(state);
    else if (state.phase === 'playing') {
      const result = act(state);
      if (!result || !result.ok) break;
      state = result.state;
    } else break;
    const ids = allStones(state).map((stone) => stone.id);
    expect(ids).toHaveLength(size);
    expect(new Set(ids).size).toBe(size);
    guard += 1;
  }
  return {
    round: state.round,
    phase: state.phase,
    score: state.runScore,
    money: state.money,
    relics: state.relics,
  };
}

describe('greedy playthrough', () => {
  it('clears the opening rounds and keeps every stone', () => {
    const results = [1, 2, 3, 4, 8, 15, 21, 42].map((seed) => ({ seed, ...playSeed(seed) }));
    for (const result of results) {
      expect(result.round).toBeGreaterThanOrEqual(2);
      expect(result.phase === 'playing' && result.round < 2).toBe(false);
    }
    const summary = results.map((result) => `${result.seed}:${result.phase}@r${result.round} $${result.money} ${result.relics.join('+') || 'no-relics'}`).join('\n');
    console.log(summary);
    expect(summary.length).toBeGreaterThan(0);
  });
});
