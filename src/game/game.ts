import { areAdjacent, boardOf, completeMillIds, emptyBoard, emptyEngravings } from './board';
import {
  BASE_VALUE,
  ENGRAVING_DEFS,
  ENGRAVING_IDS,
  FORMATION_IDS,
  HAND_SIZE,
  HOURGLASS_ACTIONS,
  MIN_BAG,
  PRICES,
  STARTING_BAGS,
  RELIC_IDS,
  SERVICE_IDS,
  SPECIAL_TYPES,
  STARTING_ACTIONS,
  STARTING_MONEY,
  clearReward,
  emptyFormationLevels,
  hasEnhancement,
  hasRelic,
  targetForRound,
} from './defs';
import { emptyInstrument, emptyPulse, formationsScored, roundInstrument } from './instruments';
import { rollIntrinsic, rollStockStone } from './intrinsic';
import { nextInt, shuffle } from './rng';
import { evaluateTransition } from './scoring';
import type {
  ActionResult,
  ActionScore,
  BoardId,
  Color,
  GameState,
  OrdinaryColor,
  InstrumentId,
  EngravingId,
  FormationId,
  Motion,
  RelicId,
  ServiceId,
  Rng,
  Shop,
  Snapshot,
  Stone,
  StoneType,
} from './types';

const COLORS: readonly OrdinaryColor[] = ['red', 'blue', 'green'];

export interface RunOptions {
  board?: BoardId;
  instrument?: InstrumentId;
}

export function createRun(seed: number, options: RunOptions = {}): GameState {
  const normalized = seed >>> 0;
  const boardId = options.board ?? 'classic';
  const instrumentId = options.instrument ?? 'astrolabe';
  const geometry = boardOf(boardId);
  const opened = startingStones({ state: normalized });
  const state: GameState = {
    seed: normalized,
    rng: opened.rng,
    round: 1,
    endless: false,
    score: 0,
    runScore: 0,
    target: targetForRound(1),
    actions: allowance(instrumentId, []),
    money: STARTING_MONEY,
    millUpgrade: 0,
    boardId,
    instrumentId,
    instrument: emptyInstrument(),
    engravings: emptyEngravings(geometry),
    mastery: emptyFormationLevels(1),
    formationCounts: emptyFormationLevels(0),
    roundFormationCounts: emptyFormationLevels(0),
    spectrumAwarded: false,
    ringsAwarded: geometry.rings.map(() => false),
    holdRound: false,
    relics: [],
    relicsAcquired: [],
    nextStoneId: 16,
    bag: opened.stones,
    hand: [],
    discard: [],
    ashes: [],
    board: emptyBoard(geometry),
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
    ...state.ashes,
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
  return boardOf(state.boardId).neighbors[from].filter((pos) => !state.board[pos]);
}

export function previewPlace(state: GameState, handIndex: number, pos: number): ActionScore | null {
  if (!canPlace(state, handIndex, pos)) return null;
  const board = state.board.slice();
  const stone = state.hand[handIndex];
  board[pos] = stone;
  return evaluateTransition(scoreQuery(state, board, 'place', stone.id));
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
  if (!areAdjacent(from, to, boardOf(state.boardId))) return fail(state, 'not-adjacent');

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
    instrument: {
      ...state.instrument,
      wilds: state.instrument.wilds.filter((id) => id !== discarded.id),
    },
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

export function buyStock(state: GameState, offerIndex: number): ActionResult {
  if (state.phase !== 'shop' || !state.shop) return fail(state, 'bad-shop');
  const offer = state.shop.stock[offerIndex];
  if (!offer) return fail(state, 'bad-shop');
  if (offer.sold) return fail(state, 'sold');
  if (state.money < offer.price) return fail(state, 'funds');
  const minted = mintStone(state);
  const shop = cloneShop(state.shop);
  shop.stock[offerIndex] = { ...offer, sold: true };
  const stone = { ...offer.stone, id: minted.id, enhancements: offer.stone.enhancements ? [...offer.stone.enhancements] : undefined };
  return {
    ok: true,
    state: {
      ...minted.state,
      money: state.money - offer.price,
      shop,
      bag: [...minted.state.bag, stone],
    },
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
  if (hasEnhancement(target, offer.type)) return fail(state, 'already');

  const shop = cloneShop(state.shop);
  shop.stones[offerIndex] = { ...offer, sold: true };
  return {
    ok: true,
    state: remap(
      state,
      (stone) => (stone.id === stoneId ? inscribe(stone, offer.type) : stone),
      { money: state.money - PRICES.stone, shop },
    ),
  };
}

export function buyEngraving(state: GameState, offerIndex: number, pos: number): ActionResult {
  if (state.phase !== 'shop' || !state.shop) return fail(state, 'bad-shop');
  const offer = state.shop.engravings[offerIndex];
  if (!offer) return fail(state, 'bad-shop');
  if (offer.sold) return fail(state, 'sold');
  const price = ENGRAVING_DEFS[offer.id].price;
  if (state.money < price) return fail(state, 'funds');
  if (pos < 0 || pos >= state.engravings.length) return fail(state, 'bad-pos');
  if (state.engravings[pos].includes(offer.id)) return fail(state, 'engraved');

  const shop = cloneShop(state.shop);
  shop.engravings[offerIndex] = { ...offer, sold: true };
  const engravings = state.engravings.map((marks) => marks.slice());
  engravings[pos] = [...engravings[pos], offer.id];
  return {
    ok: true,
    state: { ...state, money: state.money - price, engravings, shop },
  };
}

export function buyRelic(state: GameState, offerIndex: number): ActionResult {
  if (state.phase !== 'shop' || !state.shop) return fail(state, 'bad-shop');
  const offer = state.shop.relics[offerIndex];
  if (!offer) return fail(state, 'bad-shop');
  if (offer.sold) return fail(state, 'sold');
  if (state.money < PRICES.relic) return fail(state, 'funds');
  if (state.relics.includes(offer.id)) return fail(state, 'relic-owned');

  const relics = [...state.relics, offer.id];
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

export function buyService(state: GameState, stoneId: string | null, color: Color | null): ActionResult {
  if (state.phase !== 'shop' || !state.shop?.service) return fail(state, 'bad-shop');
  const offer = state.shop.service;
  if (offer.sold) return fail(state, 'sold');
  const price = PRICES[offer.id];
  if (state.money < price) return fail(state, 'funds');
  const target = stoneId ? allStones(state).find((stone) => stone.id === stoneId) ?? null : null;
  if (offer.id !== 'carve' && !target) return fail(state, 'bad-hand');
  if (offer.id === 'cull' && allStones(state).length <= MIN_BAG) return fail(state, 'bag-minimum');
  if ((offer.id === 'dye' || offer.id === 'carve') && color === 'prismatic') return fail(state, 'bad-hand');
  if (offer.id === 'dye' && (!color || color === target?.color)) return fail(state, 'same-color');
  if (offer.id === 'carve' && !color) return fail(state, 'bad-hand');

  const shop = cloneShop(state.shop);
  shop.service = { ...offer, sold: true };
  let next: GameState = { ...state, money: state.money - price, shop };
  if (offer.id === 'carve' && color) {
    const minted = mintStone(next);
    next = { ...minted.state, bag: [...minted.state.bag, ordinaryStone(minted.id, color)] };
  } else if (offer.id === 'cull' && target) {
    next = dropStone(next, target.id);
  } else if (offer.id === 'dye' && target && color) {
    next = replaceStone(next, { ...target, color });
  } else if (offer.id === 'replicate' && target) {
    const minted = mintStone(next);
    next = { ...minted.state, bag: [...minted.state.bag, copyStone(target, minted.id)] };
  } else if (offer.id === 'polish' && target) {
    next = replaceStone(next, { ...target, baseValue: target.baseValue + 10 });
  }
  return { ok: true, state: next };
}

export function buyMastery(state: GameState, offerIndex: number): ActionResult {
  if (state.phase !== 'shop' || !state.shop) return fail(state, 'bad-shop');
  const offer = state.shop.mastery[offerIndex];
  if (!offer) return fail(state, 'bad-shop');
  if (offer.sold || state.shop.mastery.some((entry) => entry.sold)) return fail(state, 'sold');
  if (state.money < PRICES.mastery) return fail(state, 'funds');
  const shop = cloneShop(state.shop);
  shop.mastery[offerIndex] = { ...offer, sold: true };
  return {
    ok: true,
    state: {
      ...state,
      money: state.money - PRICES.mastery,
      mastery: { ...state.mastery, [offer.id]: state.mastery[offer.id] + 1 },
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
  const formationCounts = emptyFormationLevels(0);
  for (const id of FORMATION_IDS) {
    formationCounts[id] = state.formationCounts[id] - state.roundFormationCounts[id];
  }
  const restored: GameState = {
    ...bankStones(state),
    runScore: state.runScore - state.score,
    totalMills: state.totalMills - state.roundMills,
    totalDoubles: state.totalDoubles - state.roundDoubles,
    highestAction: state.bestAtRoundStart,
    formationCounts,
    score: 0,
    shop: null,
    instrument: {
      ...state.instrument,
      knowledge: state.instrument.knowledge - state.instrument.roundKnowledge,
      roundKnowledge: 0,
    },
  };
  return beginRound(restored);
}

export function setHoldRound(state: GameState, hold: boolean): GameState {
  const next = { ...state, holdRound: hold };
  if (next.phase !== 'playing') return next;
  return conclude(next).state;
}

export function endRound(state: GameState): GameState {
  if (state.phase !== 'playing' || state.score < state.target) return state;
  return payRound(state).state;
}

export function grantMoney(state: GameState, amount: number): GameState {
  return { ...state, money: state.money + Math.trunc(amount) };
}

export function grantRelic(state: GameState, id: RelicId): GameState {
  if (!RELIC_IDS.includes(id)) return state;
  if (state.relics.includes(id)) return state;
  return {
    ...state,
    relics: [...state.relics, id],
    relicsAcquired: acquire(state.relicsAcquired, id),
  };
}

export function upgradeStone(state: GameState, stoneId: string, type: StoneType): GameState {
  if (!allStones(state).some((stone) => stone.id === stoneId)) return state;
  return remap(state, (stone) => (stone.id === stoneId ? inscribe(stone, type) : stone));
}

export function grantEngraving(state: GameState, pos: number, id: EngravingId): GameState {
  if (!ENGRAVING_IDS.includes(id) || pos < 0 || pos >= state.engravings.length) return state;
  if (state.engravings[pos].includes(id)) return state;
  const engravings = state.engravings.map((marks) => marks.slice());
  engravings[pos] = [...engravings[pos], id];
  return { ...state, engravings };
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

function startingStones(rng: Rng): { rng: Rng; stones: Stone[] } {
  const picked = weightedIndex(rng, STARTING_BAGS.map((row) => row.weight));
  const row = STARTING_BAGS[picked.index];
  const colors = shuffle(picked.rng, [...COLORS]);
  const countOf: Record<OrdinaryColor, number> = { red: 0, blue: 0, green: 0 };
  colors.items.forEach((color, index) => {
    countOf[color] = row.counts[index];
  });
  const stones: Stone[] = [];
  let n = 1;
  let cursor = colors.rng;
  for (const color of COLORS) {
    for (let i = 0; i < countOf[color]; i++) {
      const rolled = rollIntrinsic(cursor);
      cursor = rolled.rng;
      stones.push({
        id: `s${String(n).padStart(2, '0')}`,
        color,
        intrinsic: rolled.intrinsic,
        rarity: rolled.rarity,
        type: 'ordinary',
        baseValue: BASE_VALUE,
      });
      n += 1;
    }
  }
  const ordered = shuffle(cursor, stones);
  return { rng: ordered.rng, stones: ordered.items };
}

function weightedIndex(rng: Rng, weights: readonly number[]): { rng: Rng; index: number } {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const drawn = nextInt(rng, total);
  let cursor = 0;
  for (let index = 0; index < weights.length; index++) {
    cursor += weights[index];
    if (drawn.value < cursor) return { rng: drawn.rng, index };
  }
  return { rng: drawn.rng, index: weights.length - 1 };
}

function beginRound(state: GameState): GameState {
  const geometry = boardOf(state.boardId);
  const pool = allStones(state);
  const shuffled = shuffle(state.rng, pool);
  return {
    ...state,
    rng: shuffled.rng,
    bag: shuffled.items.slice(HAND_SIZE),
    hand: shuffled.items.slice(0, HAND_SIZE),
    discard: [],
    ashes: [],
    board: emptyBoard(geometry),
    score: 0,
    actions: allowance(state.instrumentId, state.relics),
    instrument: roundInstrument(state.instrument),
    completedMills: [],
    scoredLines: [],
    firstMillScored: false,
    spectrumAwarded: false,
    ringsAwarded: geometry.rings.map(() => false),
    roundFormationCounts: emptyFormationLevels(0),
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
      motion.kind === 'discard' ? null : motion.stoneId,
    ),
  );
  const settled = settleInstrument(state, score, motion, hand);
  let next: GameState = {
    ...state,
    rng: settled.rng,
    board,
    hand,
    bag,
    discard,
    actions: settled.actions,
    instrument: settled.instrument,
    completedMills: completeMillIds(board, state.engravings, boardOf(state.boardId)),
  };
  const boardBeforeUpgrades = next.board.map((entry) => (entry ? { ...entry } : null));
  next = applyScore(next, score);
  const snapshot = capture(next);
  snapshot.board = boardBeforeUpgrades;
  next = bury(next, score.removed);
  const finished = conclude(next);
  return {
    ok: true,
    state: finished.state,
    outcome: finished.outcome,
    score,
    snapshot,
    motion,
    refunded: settled.refunded,
  };
}

function applyScore(state: GameState, score: ActionScore): GameState {
  if (score.mills.length === 0) return state;
  const gains = new Map<string, number>();
  for (const gain of [...score.rubyGains, ...score.infusionGains]) {
    gains.set(gain.stoneId, (gains.get(gain.stoneId) ?? 0) + gain.amount);
  }
  const next = remap(state, (stone) => {
    const gain = gains.get(stone.id);
    return gain ? { ...stone, baseValue: stone.baseValue + gain } : stone;
  });
  const lines = new Set(state.scoredLines);
  for (const mill of score.mills) lines.add(mill.millId);
  const gained = score.money.reduce((sum, entry) => sum + entry.amount, 0);
  const formationCounts = { ...state.formationCounts };
  const roundFormationCounts = { ...state.roundFormationCounts };
  const counted = new Set<FormationId>();
  for (const mill of score.mills) {
    const id = mill.formation;
    if (id === 'double' && counted.has(id)) continue;
    counted.add(id);
    formationCounts[id] += 1;
    roundFormationCounts[id] += 1;
  }
  const ringsAwarded = state.ringsAwarded.slice() as GameState['ringsAwarded'];
  let spectrumAwarded = state.spectrumAwarded;
  for (const award of score.achievements) {
    if (award.id === 'spectrum') {
      spectrumAwarded = true;
      formationCounts.spectrum += 1;
      roundFormationCounts.spectrum += 1;
    }
    if (award.id === 'perfect-ring' && award.ring != null) {
      ringsAwarded[award.ring] = true;
      formationCounts['perfect-ring'] += 1;
      roundFormationCounts['perfect-ring'] += 1;
    }
  }
  return {
    ...next,
    score: state.score + score.points,
    runScore: state.runScore + score.points,
    money: state.money + gained,
    scoredLines: [...lines].sort((a, b) => a - b),
    firstMillScored: true,
    spectrumAwarded,
    ringsAwarded,
    formationCounts,
    roundFormationCounts,
    totalMills: state.totalMills + score.mills.length,
    roundMills: state.roundMills + score.mills.length,
    totalDoubles: state.totalDoubles + (score.double ? 1 : 0),
    roundDoubles: state.roundDoubles + (score.double ? 1 : 0),
    highestAction: Math.max(state.highestAction, score.points),
  };
}

function conclude(state: GameState): { state: GameState; outcome?: 'win' | 'lose' } {
  const reached = state.score >= state.target;
  if (reached && (!state.holdRound || state.actions <= 0)) return payRound(state);
  if (state.actions <= 0) {
    return { state: { ...state, phase: 'defeat' }, outcome: 'lose' };
  }
  return { state };
}

function payRound(state: GameState): { state: GameState; outcome: 'win' } {
  const reward = clearReward(state.actions);
  const paid: GameState = { ...state, money: state.money + reward, lastReward: reward };
  const banked = bankStones(paid);
  if (paid.round === 9 && !paid.endless) {
    return { state: { ...banked, phase: 'victory', shop: null }, outcome: 'win' };
  }
  return { state: openShop(banked), outcome: 'win' };
}

function bankStones(state: GameState): GameState {
  return {
    ...state,
    bag: allStones(state),
    hand: [],
    discard: [],
    ashes: [],
    board: emptyBoard(boardOf(state.boardId)),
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
  const openEngravings = ENGRAVING_IDS.filter((id) =>
    state.engravings.some((marks) => !marks.includes(id)),
  );
  const engraved = shuffle(relics.rng, openEngravings);
  const studies = shuffle(engraved.rng, FORMATION_IDS);
  const openServices = SERVICE_IDS.filter((id) => serviceHasTarget(state, id));
  const services = shuffle(studies.rng, openServices);
  let rng = services.rng;
  const stock = [0, 1].map((index) => {
    const rolled = rollStockStone(rng, `offer-${index}`);
    rng = rolled.rng;
    return { stone: rolled.stone, price: rolled.price, sold: false };
  });
  return {
    rng,
    shop: {
      stones: types.items.slice(0, 3).map((type) => ({ type, sold: false })),
      stock,
      relics: relics.items.slice(0, 2).map((id) => ({ id, sold: false })),
      engravings: engraved.items.slice(0, 2).map((id) => ({ id, sold: false })),
      mastery: studies.items.slice(0, 2).map((id) => ({ id, sold: false })),
      service: services.items[0] ? { id: services.items[0], sold: false } : null,
    },
  };
}

function serviceHasTarget(state: GameState, id: ServiceId): boolean {
  const stones = allStones(state);
  if (id === 'carve') return true;
  if (stones.length === 0) return false;
  if (id === 'cull') return stones.length > MIN_BAG;
  return true;
}

function mintStone(state: GameState): { state: GameState; id: string } {
  const id = `s${String(state.nextStoneId).padStart(2, '0')}`;
  return { state: { ...state, nextStoneId: state.nextStoneId + 1 }, id };
}

function ordinaryStone(id: string, color: Color): Stone {
  return { id, color, intrinsic: 'stone', rarity: 'common', type: 'ordinary', baseValue: BASE_VALUE };
}

function copyStone(stone: Stone, id: string): Stone {
  return {
    id,
    color: stone.color,
    intrinsic: stone.intrinsic ?? 'stone',
    rarity: stone.rarity ?? 'common',
    type: stone.type,
    baseValue: stone.baseValue,
    enhancements: stone.enhancements ? [...stone.enhancements] : undefined,
  };
}

function replaceStone(state: GameState, stone: Stone): GameState {
  return remap(state, (current) => (current.id === stone.id ? stone : current));
}

function dropStone(state: GameState, id: string): GameState {
  return {
    ...state,
    bag: state.bag.filter((stone) => stone.id !== id),
    hand: state.hand.filter((stone) => stone.id !== id),
    discard: state.discard.filter((stone) => stone.id !== id),
    ashes: state.ashes.filter((stone) => stone.id !== id),
    board: state.board.map((stone) => (stone?.id === id ? null : stone)),
  };
}

function bury(state: GameState, ids: readonly string[]): GameState {
  const doomed = new Set(ids);
  const taken: Stone[] = [];
  const board = doomed.size
    ? state.board.map((stone) => {
      if (stone && doomed.has(stone.id)) {
        taken.push(stone);
        return null;
      }
      return stone;
    })
    : state.board;
  return {
    ...state,
    board,
    ashes: [...state.ashes, ...taken],
    completedMills: completeMillIds(board, state.engravings, boardOf(state.boardId), state.instrument.wilds),
  };
}

function scoreQuery(
  state: GameState,
  board: readonly (Stone | null)[],
  action: 'place' | 'move',
  actorId: string | null,
) {
  return {
    board,
    previousCompleted: state.completedMills,
    scoredLines: state.scoredLines,
    relics: state.relics,
    millUpgrade: state.millUpgrade,
    firstMillScored: state.firstMillScored,
    action,
    movedStoneId: action === 'move' ? actorId : null,
    placedStoneId: action === 'place' ? actorId : null,
    engravings: state.engravings,
    mastery: state.mastery,
    spectrumAwarded: state.spectrumAwarded,
    ringsAwarded: state.ringsAwarded,
    geometry: boardOf(state.boardId),
    instrument: {
      id: state.instrumentId,
      discovery: state.instrument.discovery,
      chimes: state.instrument.chimes,
      knowledge: state.instrument.knowledge,
      wildIds: state.instrument.wilds,
    },
  };
}

function allowance(instrumentId: InstrumentId, relics: readonly RelicId[]): number {
  const bonus = hasRelic(relics, 'hourglass') ? HOURGLASS_ACTIONS : 0;
  return STARTING_ACTIONS + bonus - (instrumentId === 'automaton' ? 2 : 0);
}

function settleInstrument(
  state: GameState,
  score: ActionScore,
  motion: Motion,
  hand: readonly Stone[],
): { rng: Rng; instrument: GameState['instrument']; actions: number; refunded: boolean } {
  const instrument: GameState['instrument'] = {
    ...state.instrument,
    wilds: [...state.instrument.wilds],
    known: [...state.instrument.known],
  };
  let rng = state.rng;
  let actions = state.actions - 1;
  let refunded = false;
  if (motion.kind === 'place' && state.instrumentId === 'automaton') {
    instrument.placements += 1;
    if (instrument.placements >= 4) {
      instrument.placements = 0;
      actions += 1;
      refunded = true;
    }
  }
  if (motion.kind === 'place' || motion.kind === 'discard') {
    instrument.wilds = instrument.wilds.filter((id) => id !== motion.stoneId);
  }
  if (state.instrumentId === 'astrolabe') instrument.discovery = score.instrument.discovery;
  if (state.instrumentId === 'carillon' && score.mills.length > 0) instrument.chimes = score.instrument.chimes;
  if (state.instrumentId === 'prism' && score.mills.length > 0) {
    const granted = grantWilds(rng, hand, instrument.wilds, score.mills.length);
    rng = granted.rng;
    instrument.wilds = granted.wilds;
  }
  if (state.instrumentId === 'reckoner' && score.mills.length > 0) {
    for (const id of formationsScored(score.mills, score.achievements)) {
      if (instrument.known.includes(id)) continue;
      instrument.known.push(id);
      instrument.knowledge += 5;
      instrument.roundKnowledge += 5;
    }
  }
  return { rng, instrument, actions, refunded };
}

function grantWilds(rng: Rng, hand: readonly Stone[], wilds: readonly string[], attempts: number) {
  let current = rng;
  const held = [...wilds];
  for (let attempt = 0; attempt < attempts; attempt++) {
    const eligible = hand.filter((stone) => (
      stone.color !== 'prismatic'
      && !hasEnhancement(stone, 'prism')
      && !held.includes(stone.id)
    ));
    if (eligible.length === 0) break;
    const drawn = nextInt(current, eligible.length);
    current = drawn.rng;
    held.push(eligible[drawn.value].id);
  }
  return { rng: current, wilds: held };
}

function inscribe(stone: Stone, type: StoneType): Stone {
  if (type === 'ordinary') return { ...stone, type: 'ordinary', enhancements: [] };
  if (hasEnhancement(stone, type)) return stone;
  if (stone.type === 'ordinary') return { ...stone, type };
  return { ...stone, enhancements: [...(stone.enhancements ?? []), type] };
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
    ashes: state.ashes.map(fn),
    board: state.board.map((stone) => (stone ? fn(stone) : null)),
  };
}

function cloneShop(shop: Shop): Shop {
  return {
    stones: shop.stones.map((offer) => ({ ...offer })),
    stock: (shop.stock ?? []).map((offer) => ({
      ...offer,
      stone: { ...offer.stone, enhancements: offer.stone.enhancements ? [...offer.stone.enhancements] : undefined },
    })),
    relics: shop.relics.map((offer) => ({ ...offer })),
    engravings: shop.engravings.map((offer) => ({ ...offer })),
    mastery: shop.mastery.map((offer) => ({ ...offer })),
    service: shop.service ? { ...shop.service } : null,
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
    areAdjacent(from, to, boardOf(state.boardId))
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
    infusionGains: [],
    relics: [],
    double: false,
    achievements: [],
    highlight: [],
    resonance: [],
    aftershock: 0,
    instrument: emptyPulse(),
    removed: [],
  };
}
