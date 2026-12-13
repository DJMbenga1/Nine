import { describe, expect, it } from 'vitest';
import { MILLS, MILLS_AT } from '../src/game/board';
import { BALANCE, relicPrice, ENGRAVING_DEFS, FORMATION_IDS, PRICES } from '../src/game/defs';
import {
  allStones,
  buyEngraving,
  buyMastery,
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
import type { ActionResult, FormationId, GameState, RelicId, Stone, StoneType } from '../src/game/types';

const SEEDS = [1, 2, 3, 4, 8, 15, 21, 42];

interface Policy {
  name: string;
  relics: RelicId[];
  stones: StoneType[];
  engravings: boolean;
  mastery: FormationId | null;
  choose(state: GameState): ActionResult | null;
}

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

function greedy(state: GameState, placeWhenFull: boolean): ActionResult | null {
  const occupied = state.board.filter(Boolean).length;
  const options: { points: number; doubles: number; play: () => ActionResult }[] = [];
  if (placeWhenFull || occupied < 5) {
    for (let index = 0; index < state.hand.length; index++) {
      for (const pos of placementTargets(state, index)) {
        const preview = previewPlace(state, index, pos);
        options.push({
          points: preview?.points ?? -1,
          doubles: preview?.double ? 1 : 0,
          play: () => placeStone(state, index, pos),
        });
      }
    }
  }
  for (let from = 0; from < state.board.length; from++) {
    if (!state.board[from]) continue;
    for (const to of moveTargets(state, from)) {
      const preview = previewMove(state, from, to);
      options.push({
        points: preview?.points ?? -1,
        doubles: preview?.double ? 1 : 0,
        play: () => moveStone(state, from, to),
      });
    }
  }
  options.sort((a, b) => b.doubles - a.doubles || b.points - a.points);
  if (options[0] && options[0].points > 0) return options[0].play();
  if (state.completedMills.length) {
    for (const millId of state.completedMills) {
      for (const pos of MILLS[millId]) {
        const dest = moveTargets(state, pos)[0];
        if (dest != null) return moveStone(state, pos, dest);
      }
    }
  }
  if (!placeWhenFull && occupied >= 5) {
    for (let from = 0; from < state.board.length; from++) {
      const dest = moveTargets(state, from)[0];
      if (dest != null) return moveStone(state, from, dest);
    }
    if (state.bag.length > 0 && state.hand.length > 0) return discardStone(state, 0);
    // Nothing can move (The Fixed Stars, a bound board): place after all.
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
  if (state.bag.length > 0 && state.hand.length > 0) return discardStone(state, 0);
  if (placement) return placement.play();
  return null;
}

const POLICIES: Policy[] = [
  {
    name: 'greedy',
    mastery: null,
    engravings: true,
    relics: ['empty-throne', 'ouroboros', 'twin-crown', 'master-mason', 'traveler', 'hourglass', 'brotherhood', 'architects-seal', 'alchemists-eye', 'merchants-coin', 'opening-move', 'communion'],
    stones: ['ruby', 'mercury', 'crown', 'prism', 'sapphire', 'golden', 'emerald'],
    choose: (state) => greedy(state, true),
  },
  {
    name: 'plain',
    mastery: null,
    engravings: false,
    relics: [],
    stones: [],
    choose: (state) => greedy(state, true),
  },
  {
    name: 'movement',
    mastery: 'restoration',
    engravings: true,
    relics: ['ouroboros', 'traveler', 'empty-throne', 'hourglass', 'master-mason'],
    stones: ['mercury', 'ruby'],
    choose: (state) => greedy(state, false),
  },
  {
    name: 'double',
    mastery: 'double',
    engravings: false,
    relics: ['twin-crown', 'ouroboros', 'empty-throne'],
    stones: ['crown', 'prism'],
    choose: (state) => greedy(state, true),
  },
  {
    name: 'ruby',
    mastery: null,
    engravings: true,
    relics: ['ouroboros', 'hourglass', 'master-mason'],
    stones: ['ruby'],
    choose: (state) => greedy(state, true),
  },
  {
    name: 'economy',
    mastery: null,
    engravings: false,
    relics: ['merchants-coin', 'opening-move'],
    stones: ['golden'],
    choose: (state) => greedy(state, true),
  },
  {
    name: 'simple',
    mastery: 'simple',
    engravings: false,
    relics: ['master-mason'],
    stones: [],
    choose: (state) => greedy(state, true),
  },
  {
    name: 'linked',
    mastery: 'linked',
    engravings: false,
    relics: [],
    stones: [],
    choose: (state) => greedy(state, true),
  },
];

function shop(state: GameState, policy: Policy): GameState {
  if (state.phase !== 'shop' || !state.shop) return state;
  if (policy.engravings) {
    for (let index = 0; index < (state.shop?.engravings.length ?? 0); index++) {
      const offer = state.shop?.engravings[index];
      if (!offer || offer.sold || state.money < ENGRAVING_DEFS[offer.id].price) continue;
      const spot = state.engravings.findIndex((marks) => !marks.includes(offer.id));
      if (spot < 0) continue;
      const bought = buyEngraving(state, index, spot);
      if (bought.ok) state = bought.state;
    }
  }
  for (const id of policy.relics) {
    if (!state.shop) break;
    const index = state.shop.relics.findIndex((offer) => offer.id === id && !offer.sold);
    if (index < 0 || state.money < relicPrice(id)) continue;
    const bought = buyRelic(state, index);
    if (bought.ok) state = bought.state;
  }
  if (policy.mastery && state.shop) {
    const index = state.shop.mastery.findIndex((offer) => offer.id === policy.mastery && !offer.sold);
    if (index >= 0 && state.money >= PRICES.mastery) {
      const bought = buyMastery(state, index);
      if (bought.ok) state = bought.state;
    }
  }
  for (const type of policy.stones) {
    if (!state.shop) break;
    const index = state.shop.stones.findIndex((offer) => offer.type === type && !offer.sold);
    if (index < 0 || state.money < PRICES.stone) continue;
    const ordinary = [...state.bag, ...state.hand, ...state.discard, ...state.board.filter((entry): entry is Stone => !!entry)]
      .find((stone) => stone.type === 'ordinary');
    if (!ordinary) break;
    const bought = buyStone(state, index, ordinary.id);
    if (bought.ok) state = bought.state;
  }
  return leaveShop(state);
}

function play(seed: number, policy: Policy) {
  let state = createRun(seed);
  let guard = 0;
  while (state.phase !== 'victory' && state.phase !== 'defeat' && guard < 500) {
    if (state.phase === 'shop') state = shop(state, policy);
    else {
      const result = policy.choose(state);
      if (!result?.ok) break;
      state = result.state;
    }
    guard += 1;
  }
  return state;
}

describe('balance survey', () => {
  it('finishes every scripted build without losing a stone', () => {
    const lines: string[] = [];
    for (const policy of POLICIES) {
      const results = SEEDS.map((seed) => {
        const state = play(seed, policy);
        expect(new Set(allStones(state).map((stone) => stone.id)).size).toBe(12);
        expect(state.phase === 'victory' || state.phase === 'defeat').toBe(true);
        return state;
      });
      const wins = results.filter((state) => state.phase === 'victory').length;
      const worst = Math.min(...results.map((state) => state.round));
      const bestScore = Math.max(...results.map((state) => state.highestAction));
      const purse = Math.round(results.reduce((sum, state) => sum + state.money, 0) / results.length);
      const counts = FORMATION_IDS.map((id) => {
        const avg = Math.round(results.reduce((sum, state) => sum + state.formationCounts[id], 0) / results.length);
        return `${id} ${avg}`;
      }).join(', ');
      lines.push(`${policy.name}: ${wins}/8 wins, earliest end r${worst}, best action ${bestScore}, avg purse $${purse} | ${counts}`);
    }
    console.log(lines.join('\n'));
    expect(lines).toHaveLength(POLICIES.length);
  }, 30_000);
});
