import { areAdjacent, completeMillIds, emptyBoard, NEIGHBORS } from './board';
import {
  BASE_VALUE,
  HAND_SIZE,
  PRICES,
  RELIC_IDS,
  RELIC_LIMIT,
  SPECIAL_TYPES,
  STARTING_ACTIONS,
  STARTING_MONEY,
  clearReward,
  hasRelic,
  targetForRound,
} from './defs';
import { shuffle } from './rng';
import { evaluateTransition } from './scoring';
import type {
  ActionResult,
  ActionScore,
  Color,
  GameState,
  Motion,
  RelicId,
  Shop,
  Snapshot,
  Stone,
  StoneType,
} from './types';

const COLORS: readonly Color[] = ['red', 'blue', 'green'];

export function createRun(seed: number): GameState {
  const normalized = seed >>> 0;
  const bag = startingStones();
  const state: GameState = {
    seed: normalized,
    rng: { state: normalized },
    round: 1,
    endless: false,
    score: 0,
    runScore: 0,
    target: targetForRound(1),
    actions: STARTING_ACTIONS,
    money: STARTING_MONEY,
    millUpgrade: 0,
    relics: [],
    relicsAcquired: [],
    bag,
    hand: [],
    discard: [],
    board: emptyBoard(),
    completedMills: [],
    scoredLines: [],
    firstMillScored: false,
    totalMills: 0,
    roundMills: 0,
    totalDoubles: 0,
    roundDoubles: 0,
    highestAction: 0,
    bestAtRoundStart: 0,
    lastReward: 0,
    phase: 'playing',
    shop: null,
  };
  return beginRound(state);
}

export function allStones(state: GameState): Stone[] {
  return [
    ...state.bag,
    ...state.hand,
    ...state.discard,
    ...state.board.filter((stone): stone is Stone => stone != null),
  ];
}

export function placementTargets(state: GameState): number[] {
  if (state.phase !== 'playing' || state.actions <= 0) return [];
  const open: number[] = [];
  for (let i = 0; i < state.board.length; i++) {
    if (!state.board[i]) open.push(i);
  }
  return open;
}

export function moveTargets(state: GameState, from: number): number[] {
  if (state.phase !== 'playing' || state.actions <= 0) return [];
  if (from < 0 || from >= state.board.length || !state.board[from]) return [];
  return NEIGHBORS[from].filter((pos) => !state.board[pos]);
}

export function previewPlace(state: GameState, handIndex: number, pos: number): ActionScore | null {
  if (!canPlace(state, handIndex, pos)) return null;
  const board = state.board.slice();
  board[pos] = state.hand[handIndex];
  return evaluateTransition(scoreQuery(state, board, 'place', null));
}

export function previewMove(state: GameState, from: number, to: number): ActionScore | null {
  if (!canMove(state, from, to)) return null;
  const stone = state.board[from];
  if (!stone) return null;
  const board = state.board.slice();
  board[from] = null;
  board[to] = stone;
  return evaluateTransition(scoreQuery(state, board, 'move', stone.id));
}

export function placeStone(state: GameState, handIndex: number, pos: number): ActionResult {
  if (state.phase !== 'playing') return fail(state, 'not-playing');
  if (state.actions <= 0) return fail(state, 'no-actions');
  if (handIndex < 0 || handIndex >= state.hand.length) return fail(state, 'bad-hand');
  if (pos < 0 || pos >= state.board.length || state.board[pos]) return fail(state, 'occupied');

  const stone = state.hand[handIndex];
  const board = state.board.slice();
  board[pos] = stone;
  const hand = state.hand.slice();
  let bag = state.bag;
  if (bag.length > 0) {
    hand[handIndex] = bag[0];
    bag = bag.slice(1);
  } else {
    hand.splice(handIndex, 1);
  }
  return commit(state, board, hand, bag, state.discard, {
    kind: 'place',
    stoneId: stone.id,
    to: pos,
  });
}

export function moveStone(state: GameState, from: number, to: number): ActionResult {
  if (state.phase !== 'playing') return fail(state, 'not-playing');
  if (state.actions <= 0) return fail(state, 'no-actions');
  if (from < 0 || from >= state.board.length || to < 0 || to >= state.board.length) {
    return fail(state, 'not-adjacent');
  }
  const stone = state.board[from];
  if (!stone) return fail(state, 'empty-origin');
  if (state.board[to]) return fail(state, 'occupied');
  if (!areAdjacent(from, to)) return fail(state, 'not-adjacent');

  const board = state.board.slice();
  board[from] = null;
  board[to] = stone;
  return commit(state, board, state.hand, state.bag, state.discard, {
    kind: 'move',
    stoneId: stone.id,
    from,
    to,
  });
}

export function discardStone(state: GameState, handIndex: number): ActionResult {
  if (state.phase !== 'playing') return fail(state, 'not-playing');
  if (state.actions <= 0) return fail(state, 'no-actions');
  if (handIndex < 0 || handIndex >= state.hand.length) return fail(state, 'bad-hand');
  if (state.bag.length === 0) return fail(state, 'bag-empty');

  const discarded = state.hand[handIndex];
  const hand = state.hand.slice();
  hand[handIndex] = state.bag[0];
  const next: GameState = {
    ...state,
    hand,
    bag: state.bag.slice(1),
    discard: [...state.discard, discarded],
    actions: state.actions - 1,
  };
  const finished = conclude(next);
  return {
    ok: true,
    state: finished.state,
    outcome: finished.outcome,
    snapshot: capture(next),
    motion: { kind: 'discard', stoneId: discarded.id },
    score: emptyScore(),
  };
}

export function buyStone(state: GameState, offerIndex: number, stoneId: string): ActionResult {
  if (state.phase !== 'shop' || !state.shop) return fail(state, 'bad-shop');
  const offer = state.shop.stones[offerIndex];
  if (!offer) return fail(state, 'bad-shop');
  if (offer.sold) return fail(state, 'sold');
  if (state.money < PRICES.stone) return fail(state, 'funds');
  const target = state.bag.find((stone) => stone.id === stoneId);
  if (!target) return fail(state, 'bad-hand');
  if (target.type !== 'ordinary') return fail(state, 'not-ordinary');

  const shop = cloneShop(state.shop);
  shop.stones[offerIndex] = { ...offer, sold: true };
  return {
    ok: true,
    state: remap(
      state,
      (stone) => (stone.id === stoneId ? { ...stone, type: offer.type } : stone),
      { money: state.money - PRICES.stone, shop },
    ),
  };
}

export function buyRelic(
  state: GameState,
  offerIndex: number,
  replace?: RelicId,
): ActionResult {
  if (state.phase !== 'shop' || !state.shop) return fail(state, 'bad-shop');
  const offer = state.shop.relics[offerIndex];
  if (!offer) return fail(state, 'bad-shop');
  if (offer.sold) return fail(state, 'sold');
  if (state.money < PRICES.relic) return fail(state, 'funds');
  if (state.relics.includes(offer.id)) return fail(state, 'relic-owned');

  let relics = state.relics.slice();
  if (relics.length >= RELIC_LIMIT) {
    if (!replace || !relics.includes(replace) || replace === offer.id) {
      return fail(state, 'relic-full');
    }
    relics = relics.filter((id) => id !== replace);
  }
  relics = [...relics, offer.id];
  const shop = cloneShop(state.shop);
  shop.relics[offerIndex] = { ...offer, sold: true };
  return {
    ok: true,
    state: {
      ...state,
      money: state.money - PRICES.relic,
      relics,
      relicsAcquired: acquire(state.relicsAcquired, offer.id),
      shop,
    },
  };
}

export function buyMill(state: GameState): ActionResult {
  if (state.phase !== 'shop' || !state.shop) return fail(state, 'bad-shop');
  if (state.shop.millSold) return fail(state, 'sold');
  if (state.money < PRICES.mill) return fail(state, 'funds');
  const shop = cloneShop(state.shop);
  shop.millSold = true;
  return {
    ok: true,
    state: {
      ...state,
      money: state.money - PRICES.mill,
      millUpgrade: state.millUpgrade + 10,
      shop,
    },
  };
}

export function leaveShop(state: GameState): GameState {
  if (state.phase !== 'shop') return state;
  const round = state.round + 1;
  return beginRound({
    ...state,
    round,
    target: targetForRound(round),
    endless: state.endless || round > 9,
    shop: null,
  });
}

export function continueEndless(state: GameState): GameState {
  if (state.phase !== 'victory') return state;
  return openShop({ ...state, endless: true });
}

export function restartRound(state: GameState): GameState {
  const restored: GameState = {
    ...bankStones(state),
    runScore: state.runScore - state.score,
    totalMills: state.totalMills - state.roundMills,
    totalDoubles: state.totalDoubles - state.roundDoubles,
    highestAction: state.bestAtRoundStart,
    score: 0,
    shop: null,
  };
  return beginRound(restored);
}

export function grantMoney(state: GameState, amount: number): GameState {
  return { ...state, money: state.money + Math.trunc(amount) };
}

export function grantRelic(state: GameState, id: RelicId): GameState {
  if (!RELIC_IDS.includes(id)) return state;
  if (state.relics.includes(id)) return state;
  if (state.relics.length >= RELIC_LIMIT) return state;
  return {
    ...state,
    relics: [...state.relics, id],
    relicsAcquired: acquire(state.relicsAcquired, id),
  };
}

export function upgradeStone(state: GameState, stoneId: string, type: StoneType): GameState {
  if (!allStones(state).some((stone) => stone.id === stoneId)) return state;
  return remap(state, (stone) => (stone.id === stoneId ? { ...stone, type } : stone));
}

export function setTarget(state: GameState, target: number): GameState {
  const next = { ...state, target: Math.max(0, Math.floor(target)) };
  if (next.phase !== 'playing') return next;
  return conclude(next).state;
}

export function setActions(state: GameState, actions: number): GameState {
  const next = { ...state, actions: Math.max(0, Math.floor(actions)) };
  if (next.phase !== 'playing') return next;
  return conclude(next).state;
}

function startingStones(): Stone[] {
  const stones: Stone[] = [];
  let n = 1;
  for (const color of COLORS) {
    for (let i = 0; i < 5; i++) {
      stones.push({
        id: `s${String(n).padStart(2, '0')}`,
        color,
        type: 'ordinary',
        baseValue: BASE_VALUE,
      });
      n += 1;
    }
  }
  return stones;
}

function beginRound(state: GameState): GameState {
  const pool = allStones(state);
  const shuffled = shuffle(state.rng, pool);
  return {
    ...state,
    rng: shuffled.rng,
    bag: shuffled.items.slice(HAND_SIZE),
    hand: shuffled.items.slice(0, HAND_SIZE),
    discard: [],
    board: emptyBoard(),
    score: 0,
    actions: STARTING_ACTIONS + (hasRelic(state.relics, 'hourglass') ? 2 : 0),
    completedMills: [],
    scoredLines: [],
    firstMillScored: false,
    roundMills: 0,
    roundDoubles: 0,
    bestAtRoundStart: state.highestAction,
    lastReward: 0,
    phase: 'playing',
    shop: null,
  };
}

function commit(
  state: GameState,
  board: (Stone | null)[],
  hand: Stone[],
  bag: Stone[],
  discard: Stone[],
  motion: Motion,
): ActionResult {
  const score = evaluateTransition(
    scoreQuery(
      state,
      board,
      motion.kind === 'move' ? 'move' : 'place',
      motion.kind === 'move' ? motion.stoneId : null,
    ),
  );
  let next: GameState = {
    ...state,
    board,
    hand,
    bag,
    discard,
    actions: state.actions - 1,
    completedMills: completeMillIds(board),
  };
  const boardBeforeUpgrades = next.board.map((entry) => (entry ? { ...entry } : null));
  next = applyScore(next, score);
  const snapshot = capture(next);
  snapshot.board = boardBeforeUpgrades;
  const finished = conclude(next);
  return {
    ok: true,
    state: finished.state,
    outcome: finished.outcome,
    score,
    snapshot,
    motion,
  };
}

function applyScore(state: GameState, score: ActionScore): GameState {
  if (score.mills.length === 0) return state;
  const gains = new Map(score.rubyGains.map((gain) => [gain.stoneId, gain.amount]));
  const next = remap(state, (stone) => {
    const gain = gains.get(stone.id);
    return gain ? { ...stone, baseValue: stone.baseValue + gain } : stone;
  });
  const lines = new Set(state.scoredLines);
  for (const mill of score.mills) lines.add(mill.millId);
  const gained = score.money.reduce((sum, entry) => sum + entry.amount, 0);
  return {
    ...next,
    score: state.score + score.points,
    runScore: state.runScore + score.points,
    money: state.money + gained,
    scoredLines: [...lines].sort((a, b) => a - b),
    firstMillScored: true,
    totalMills: state.totalMills + score.mills.length,
    roundMills: state.roundMills + score.mills.length,
    totalDoubles: state.totalDoubles + (score.double ? 1 : 0),
    roundDoubles: state.roundDoubles + (score.double ? 1 : 0),
    highestAction: Math.max(state.highestAction, score.points),
  };
}

function conclude(state: GameState): { state: GameState; outcome?: 'win' | 'lose' } {
  if (state.score >= state.target) {
    const reward = clearReward(state.actions);
    const paid: GameState = { ...state, money: state.money + reward, lastReward: reward };
    const banked = bankStones(paid);
    if (paid.round === 9 && !paid.endless) {
      return { state: { ...banked, phase: 'victory', shop: null }, outcome: 'win' };
    }
    return { state: openShop(banked), outcome: 'win' };
  }
  if (state.actions <= 0) {
    return { state: { ...state, phase: 'defeat' }, outcome: 'lose' };
  }
  return { state };
}

function bankStones(state: GameState): GameState {
  return {
    ...state,
    bag: allStones(state),
    hand: [],
    discard: [],
    board: emptyBoard(),
    completedMills: [],
  };
}

function openShop(state: GameState): GameState {
  const rolled = rollShop(state);
  return { ...state, rng: rolled.rng, shop: rolled.shop, phase: 'shop' };
}

function rollShop(state: GameState): { rng: GameState['rng']; shop: Shop } {
  const types = shuffle(state.rng, SPECIAL_TYPES);
  const pool = RELIC_IDS.filter((id) => !state.relics.includes(id));
  const relics = shuffle(types.rng, pool);
  return {
    rng: relics.rng,
    shop: {
      stones: [
        { type: types.items[0], sold: false },
        { type: types.items[1], sold: false },
      ],
      relics: relics.items.slice(0, 2).map((id) => ({ id, sold: false })),
      millSold: false,
    },
  };
}

function scoreQuery(
  state: GameState,
  board: readonly (Stone | null)[],
  action: 'place' | 'move',
  movedStoneId: string | null,
) {
  return {
    board,
    previousCompleted: state.completedMills,
    scoredLines: state.scoredLines,
    relics: state.relics,
    millUpgrade: state.millUpgrade,
    firstMillScored: state.firstMillScored,
    action,
    movedStoneId,
  };
}

function capture(state: GameState): Snapshot {
  return {
    board: state.board.map((stone) => (stone ? { ...stone } : null)),
    hand: state.hand.map((stone) => ({ ...stone })),
    bagCount: state.bag.length,
    discardCount: state.discard.length,
    score: state.score,
    actions: state.actions,
    money: state.money,
  };
}

function remap(
  state: GameState,
  fn: (stone: Stone) => Stone,
  patch: Partial<GameState> = {},
): GameState {
  return {
    ...state,
    ...patch,
    bag: state.bag.map(fn),
    hand: state.hand.map(fn),
    discard: state.discard.map(fn),
    board: state.board.map((stone) => (stone ? fn(stone) : null)),
  };
}

function cloneShop(shop: Shop): Shop {
  return {
    stones: [{ ...shop.stones[0] }, { ...shop.stones[1] }],
    relics: shop.relics.map((offer) => ({ ...offer })),
    millSold: shop.millSold,
  };
}

function acquire(current: RelicId[], id: RelicId): RelicId[] {
  return current.includes(id) ? current : [...current, id];
}

function canPlace(state: GameState, handIndex: number, pos: number): boolean {
  return (
    state.phase === 'playing' &&
    state.actions > 0 &&
    handIndex >= 0 &&
    handIndex < state.hand.length &&
    pos >= 0 &&
    pos < state.board.length &&
    !state.board[pos]
  );
}

function canMove(state: GameState, from: number, to: number): boolean {
  return (
    state.phase === 'playing' &&
    state.actions > 0 &&
    !!state.board[from] &&
    !state.board[to] &&
    areAdjacent(from, to)
  );
}

function fail(state: GameState, reason: string): ActionResult {
  return { ok: false, state, reason };
}

function emptyScore(): ActionScore {
  return {
    mills: [],
    openingMove: 0,
    points: 0,
    money: [],
    rubyGains: [],
    relics: [],
    double: false,
  };
}
