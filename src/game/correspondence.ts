import { boardOf } from './board';
import { RELIC_DEFS, STONE_DEFS } from './defs';
import { createRun, discardStone, hasLegalAction, moveStone, moveTargets, placeStone, placementTargets } from './game';
import { emptyInstrument, roundInstrument } from './instruments';
import { chimeraNature, intrinsicOf } from './intrinsic';
import { nextInt, shuffle } from './rng';
import type { ActionResult, BoardId, Color, FormationId, GameState, InstrumentId, RelicId, Rng, Stone, StoneType } from './types';

/**
 * Correspondence: Ninefold for two, on one board. Each side has its own bag, hand, device and relics. They
 * act in turn toward one target, and a mill counts whoever its stones belong to. Scoring is the game's own:
 * whoever is acting is seated at an ordinary Measure with the shared board in front of them.
 */

export type PartnerId = 'pencil' | 'geometer' | 'alchemist' | 'keeper';
export type Who = 'you' | 'them';
export type Act = { place: number; to: number } | { from: number; to: number } | { discard: number };

export interface Partner {
  id: PartnerId;
  name: string;
  device: InstrumentId;
  /** How they play, for the player to read. */
  habit: string;
  /** Relics they take, in the order they want them. */
  wants: readonly RelicId[];
  likes: readonly FormationId[];
  /** How much weight they give to what you could do next. */
  heed: number;
}

export const PARTNERS: Record<PartnerId, Partner> = {
  pencil: {
    id: 'pencil', name: 'The Blue Pencil', device: 'astrolabe', heed: 1,
    habit: 'Watches what you are about to do and makes room for it. Fond of blue, of Exchanges and of Restorations. Leaves the corners open when it can.',
    wants: ['ouroboros', 'the-opposition', 'the-second-draft', 'the-pendulum', 'threefold-pact', 'the-junction', 'perpetuity', 'harmonic-crown'],
    likes: ['exchange', 'restoration'],
  },
  geometer: {
    id: 'geometer', name: 'The Geometer', device: 'carillon', heed: 0.6,
    habit: 'Plans where lines cross. Will wait for a Bridge or a Double Mill, and likes a ring finished properly.',
    wants: ['twin-crown', 'the-keystone', 'the-junction', 'crown-of-rings', 'architects-seal', 'perpetuity', 'ancient-foundation', 'amplifier'],
    likes: ['bridge', 'double', 'linked'],
  },
  alchemist: {
    id: 'alchemist', name: 'The Alchemist', device: 'balance', heed: 0.6,
    habit: 'Keeps a few good stones and has them inscribed. Takes an inscription where the others would take a relic.',
    wants: ['the-prodigy', 'the-single-cut', 'master-mason', 'sympathetic-cut', 'equilibrium'],
    likes: ['simple'],
  },
  keeper: {
    id: 'keeper', name: 'The Shopkeeper', device: 'reckoner', heed: 0.8,
    habit: 'Takes nothing between Measures and gives you his choice as well as your own. Says he has enough things already.',
    wants: [], likes: [],
  },
};
export const PARTNER_IDS = Object.keys(PARTNERS) as PartnerId[];

/** Devices that work at a shared board. The Scribe has nobody to circle its strip, since there is no Workshop. */
export const PAIR_DEVICES: readonly InstrumentId[] = ['astrolabe', 'carillon', 'balance', 'automaton', 'prism', 'reckoner'];

/** Relics that do all their work on the board by themselves. */
export const PAIR_RELICS: readonly RelicId[] = [
  'ouroboros', 'twin-crown', 'architects-seal', 'opening-move', 'brotherhood', 'communion', 'alchemists-eye', 'master-mason', 'perpetuity',
  'amplifier', 'isolation', 'the-second-draft', 'crown-of-rings', 'the-philosophers-stone', 'the-opposition', 'three-principles',
  'threefold-pact', 'the-changeling', 'the-keystone', 'the-tripod', 'equilibrium', 'the-unremarkable', 'the-unadorned', 'the-single-cut',
  'the-prodigy', 'sympathetic-cut', 'chromatic-bridge', 'ancient-foundation', 'the-junction', 'harmonic-crown', 'monochrome',
  'the-wild-court', 'the-pendulum', 'the-accompanist',
];
/** Inscriptions that need no purse, no choice and no Workshop. */
export const PAIR_CUTS: readonly StoneType[] = ['ruby', 'mercury', 'crown', 'sapphire', 'amethyst', 'onyx', 'quartz', 'opal', 'amber', 'lapis'];

export const MEASURES = 9;
/** Actions in a Measure, taken in turn. */
export const PAIR_ACTIONS = 14;
export const PAIR_TARGETS: readonly number[] = [100, 250, 450, 800, 1200, 1700, 2400, 3200, 4200];

interface Side {
  hand: Stone[];
  bag: Stone[];
  discard: Stone[];
  ashes: Stone[];
  relics: RelicId[];
  instrumentId: InstrumentId;
  instrument: GameState['instrument'];
}

export type Gift = { kind: 'relic'; relic: RelicId } | { kind: 'cut'; cut: StoneType; stone: string; color: Color };

export interface PairTable {
  v: 1;
  partner: PartnerId;
  seed: number;
  rng: Rng;
  /** What the player had found when the table was laid. Absent when everything is. */
  pool?: { relics: readonly RelicId[]; inscriptions: readonly StoneType[] };
  round: number;
  turn: Who;
  phase: 'play' | 'gifts' | 'lost' | 'won';
  /** What both share: the board, the score, the actions and what the Measure remembers. */
  state: GameState;
  you: Side;
  them: Side;
  /** After a Measure: what the player may take, how many more, and what the partner took. */
  gifts: Gift[];
  picks: number;
  took: Gift | null;
}

export interface PairStep {
  who: Who;
  act: Act;
  before: GameState;
  result: ActionResult;
  points: bigint;
  names: FormationId[];
  lines: number[];
}

const THEIRS = 'o-';
export const ownerOf = (stone: Pick<Stone, 'id'>): Who => (stone.id.startsWith(THEIRS) ? 'them' : 'you');
export const targetOf = (round: number): number => PAIR_TARGETS[Math.min(MEASURES, Math.max(1, round)) - 1];
export const pairScore = (table: PairTable): bigint => BigInt(table.state.scoreExact || '0');
const other = (who: Who): Who => (who === 'you' ? 'them' : 'you');

/** The Measure as one side sees it: the shared board with that side's own things. */
export function seat(table: PairTable, who: Who = table.turn): GameState {
  return { ...table.state, ...table[who], phase: 'playing' };
}

function lay(table: Omit<PairTable, 'state'> & { state?: GameState }, board: BoardId, round: number): PairTable {
  const base = createRun((table.seed + round * 7919) >>> 0, { board, instrument: 'astrolabe', challenges: false, keepsakes: false });
  const old = table.state;
  const owned = (who: Who): Stone[] => {
    const side = table[who];
    const standing = (old?.board ?? []).filter((stone): stone is Stone => !!stone && !stone.spectral && !stone.ink && !stone.chalk && ownerOf(stone) === who);
    return [...side.hand, ...side.bag, ...side.discard, ...side.ashes, ...standing];
  };
  // A Chimera takes its next nature. The two bags begin alike, so a stone and its copy take the same one.
  const disguised = (stone: Stone): Stone => (stone.chimera || intrinsicOf(stone) === 'chimera'
    ? { ...stone, chimera: true, intrinsic: chimeraNature(table.seed, stone.id.replace(THEIRS, ''), round) } : stone);
  let rng = table.rng;
  const sides = {} as Record<Who, Side>;
  for (const who of ['you', 'them'] as const) {
    const mixed = shuffle(rng, owned(who).map(disguised));
    rng = mixed.rng;
    sides[who] = { ...table[who], hand: mixed.items.slice(0, 4), bag: mixed.items.slice(4), discard: [], ashes: [], instrument: roundInstrument(table[who].instrument) };
  }
  const { hand: _h, bag: _b, ...shared } = base;
  const actions = PAIR_ACTIONS;
  const state: GameState = {
    ...shared, hand: [], bag: [], discard: [], ashes: [], relics: [], auspices: [], round, actions, openingActions: actions,
    // The goal is kept here, not by the Measure, so nothing in the ordinary game ends it.
    target: Number.MAX_SAFE_INTEGER, targetExact: '9'.repeat(60),
    ...(old ? { mastery: old.mastery, progress: old.progress, formationCounts: old.formationCounts } : {}),
  };
  return { ...table, ...sides, rng, round, turn: 'you', phase: 'play', state, gifts: [], picks: 0, took: null };
}

export function openTable(seed: number, partner: PartnerId, board: BoardId, device: InstrumentId, pool?: PairTable['pool']): PairTable {
  const start = createRun(seed, { board, instrument: 'astrolabe', challenges: false, keepsakes: false });
  const stones = [...start.hand, ...start.bag];
  const side = (instrumentId: InstrumentId, bag: Stone[]): Side => ({ hand: [], bag, discard: [], ashes: [], relics: [], instrumentId, instrument: emptyInstrument() });
  return lay({
    v: 1, partner, ...(pool ? { pool: { relics: pool.relics, inscriptions: pool.inscriptions } } : {}), seed: seed >>> 0, rng: { state: (seed ^ 0x9e3779b9) >>> 0 }, round: 1, turn: 'you', phase: 'play', gifts: [], picks: 0, took: null,
    you: side(device, stones), them: side(PARTNERS[partner].device, stones.map((stone) => ({ ...stone, id: THEIRS + stone.id }))),
  }, board, 1);
}

/** Where a stone may go. A side slides only its own. */
export function pairReach(table: PairTable, from: { hand: number } | { at: number }, who: Who = table.turn): number[] {
  const state = seat(table, who);
  if (state.actions <= 0) return [];
  if ('hand' in from) return placementTargets(state, from.hand);
  const stone = state.board[from.at];
  return stone && ownerOf(stone) === who ? moveTargets(state, from.at) : [];
}

/** Try an action without taking it. */
export function tryAct(state: GameState, act: Act): ActionResult | null {
  const result = 'place' in act ? placeStone(state, act.place, act.to) : 'from' in act ? moveStone(state, act.from, act.to) : discardStone(state, act.discard);
  return result.ok ? result : null;
}

/** A stone that comes back to the hand of whoever was acting goes to the bag of whoever it belongs to. */
function settle(table: PairTable, who: Who, after: GameState): PairTable {
  const sides: Record<Who, Side> = { you: { ...table.you }, them: { ...table.them } };
  sides[who] = { ...sides[who], relics: after.relics, instrument: after.instrument, hand: [], bag: [], discard: [], ashes: [] };
  for (const pile of ['hand', 'bag', 'discard', 'ashes'] as const) for (const stone of after[pile]) {
    const owner = ownerOf(stone);
    const at = owner === who ? pile : pile === 'ashes' ? 'ashes' : 'bag';
    sides[owner][at] = [...sides[owner][at], stone];
  }
  return { ...table, ...sides, state: { ...after, phase: 'playing', hand: [], bag: [], discard: [], ashes: [], relics: [] } };
}

const able = (table: PairTable, who: Who): boolean => {
  const state = seat(table, who);
  return state.actions > 0 && (state.hand.some((_, i) => placementTargets(state, i).length > 0) || (state.hand.length > 0 && state.bag.length > 0)
    || state.board.some((stone, at) => !!stone && ownerOf(stone) === who && hasLegalAction(state) && moveTargets(state, at).length > 0));
};

/** Take an action for whoever's turn it is. */
export function takeAct(table: PairTable, act: Act): { table: PairTable; step: PairStep } | null {
  if (table.phase !== 'play') return null;
  const who = table.turn;
  const before = seat(table, who);
  if ('from' in act && (!before.board[act.from] || ownerOf(before.board[act.from]!) !== who)) return null;
  const result = tryAct(before, act);
  if (!result) return null;
  let next = settle(table, who, result.state);
  const mills = result.score?.mills ?? [];
  const step: PairStep = {
    who, act, before, result, points: BigInt(result.score?.exact ?? '0'), lines: mills.map((mill) => mill.millId),
    names: [...new Set([...mills.map((mill) => mill.formation), ...(result.score?.achievements ?? []).map((award) => award.id as FormationId)])],
  };
  if (pairScore(next) >= BigInt(targetOf(next.round))) next = next.round >= MEASURES ? { ...next, phase: 'won' } : offer(next);
  else if (able(next, other(who))) next = { ...next, turn: other(who) };
  // Somebody with nothing they can do lets the other go on.
  else if (!able(next, who)) next = { ...next, phase: 'lost' };
  return { table: next, step };
}

/* ───────────── between Measures ───────────── */

/** Everything a side owns, wherever it is. */
export function stonesOf(table: PairTable, who: Who): Stone[] {
  const side = table[who];
  return [...side.hand, ...side.bag, ...side.discard, ...side.ashes, ...table.state.board.filter((stone): stone is Stone => !!stone && !stone.spectral && ownerOf(stone) === who)];
}

const RACK = 5;

function offer(table: PairTable): PairTable {
  let rng = table.rng;
  const held = [...table.you.relics, ...table.them.relics];
  const partner = PARTNERS[table.partner];
  const roll = (max: number) => { const next = nextInt(rng, max); rng = next.rng; return next.value; };
  const cut = (who: Who, color?: Color): Gift | null => {
    const plain = stonesOf(table, who).filter((stone) => stone.type === 'ordinary' && (!color || stone.color === color));
    if (!plain.length) return null;
    const stone = plain[roll(plain.length)];
    const known = who === 'you' && table.pool ? PAIR_CUTS.filter((id) => table.pool!.inscriptions.includes(id)) : PAIR_CUTS;
    if (!known.length) return null;
    return { kind: 'cut', cut: known[roll(known.length)], stone: stone.id, color: stone.color };
  };
  // The partner chooses first, so nothing you are shown is already spoken for.
  const wanted = table.them.relics.length < RACK ? partner.wants.find((id) => !held.includes(id)) : undefined;
  const took: Gift | null = table.partner === 'keeper' ? null
    : table.partner === 'alchemist' && table.round % 3 ? cut('them')
    : wanted ? { kind: 'relic', relic: wanted } : cut('them');
  if (took?.kind === 'relic') held.push(took.relic);
  const gifts: Gift[] = [];
  const pool = table.you.relics.length < RACK ? PAIR_RELICS.filter((id) => !held.includes(id) && (table.pool?.relics.includes(id) ?? true)) : [];
  for (let i = 0; i < 2 && pool.length; i++) gifts.push({ kind: 'relic', relic: pool.splice(roll(pool.length), 1)[0] });
  for (let tries = 0; gifts.length < 3 && tries < 12; tries++) {
    const gift = cut('you');
    if (gift?.kind === 'cut' && !gifts.some((entry) => entry.kind === 'cut' && (entry.stone === gift.stone || entry.cut === gift.cut))) gifts.push(gift);
  }
  return { ...(took ? give(table, 'them', took) : table), rng, phase: 'gifts', gifts, picks: table.partner === 'keeper' ? 2 : 1, took };
}

function give(table: PairTable, who: Who, gift: Gift): PairTable {
  const side = table[who];
  if (gift.kind === 'relic') return { ...table, [who]: { ...side, relics: [...side.relics, gift.relic] } };
  const cut = (stone: Stone): Stone => (stone.id === gift.stone ? { ...stone, type: gift.cut } : stone);
  return {
    ...table,
    state: { ...table.state, board: table.state.board.map((stone) => stone && cut(stone)) },
    [who]: { ...side, hand: side.hand.map(cut), bag: side.bag.map(cut), discard: side.discard.map(cut), ashes: side.ashes.map(cut) },
  };
}

/** Take a gift. The last one lays the next Measure. */
export function takeGift(table: PairTable, index: number): PairTable | null {
  const gift = table.gifts[index];
  if (table.phase !== 'gifts' || !gift) return null;
  const next = give(table, 'you', gift);
  const gifts = next.gifts.filter((_, i) => i !== index);
  if (next.picks > 1 && gifts.length) return { ...next, gifts, picks: next.picks - 1 };
  return lay(next, next.state.boardId, next.round + 1);
}

export const giftWords = (gift: Gift): { name: string; rule: string } => gift.kind === 'relic'
  ? { name: RELIC_DEFS[gift.relic].name, rule: RELIC_DEFS[gift.relic].effect }
  : { name: STONE_DEFS[gift.cut].name, rule: `${STONE_DEFS[gift.cut].ability} Cut into a ${gift.color} stone.` };

/* ───────────── what the other one does ───────────── */

const suits = (a: Color, b: Color) => a === b || a === 'prismatic' || b === 'prismatic';

/**
 * What the board is worth to the actions still to come, in points: lines wanting one stone that somebody
 * holds, the best of them counted first and never more of them than there are actions left to fill them.
 */
function promise(state: GameState, mine: readonly Stone[], yours: readonly Stone[], partner: Partner, typical: number): number {
  const { mills } = boardOf(state.boardId, state.turns);
  const gaps = new Map<number, number>();
  // Lines with one stone on them, in a color that is held to finish them.
  let started = 0;
  const held = (color: Color) => [...mine, ...yours].filter((stone) => suits(stone.color, color)).length;
  mills.forEach((line, id) => {
    if (state.completedMills.includes(id)) return;
    const stones = line.map((point) => state.board[point]).filter((stone): stone is Stone => !!stone);
    const color = stones.find((stone) => stone.color !== 'prismatic')?.color ?? 'prismatic';
    if (!stones.length || !stones.every((stone) => suits(stone.color, color))) return;
    if (stones.length === 1 && held(color) > 1) started++;
    if (stones.length !== 2) return;
    const gap = line.find((point) => !state.board[point])!;
    const yes = (hand: readonly Stone[]) => hand.some((stone) => suits(stone.color, color));
    const worth = yes(yours) ? 0.3 + 0.25 * partner.heed : yes(mine) ? 0.4 : 0.03;
    // Two lines through one gap are worth more than two lines.
    gaps.set(gap, gaps.has(gap) ? gaps.get(gap)! + worth + (partner.id === 'geometer' ? 0.6 : 0.35) : worth);
  });
  const best = [...gaps.values()].sort((a, b) => b - a).slice(0, Math.min(3, state.actions));
  return typical * (best.reduce((sum, worth, i) => sum + worth / (i + 1), 0) + (state.actions > 2 ? Math.min(6, started) * 0.05 : 0));
}

/** Empty points that would fill a line. No other placement can score. */
const gapsOf = (state: GameState): Set<number> => new Set(boardOf(state.boardId, state.turns).mills.flatMap((line) => {
  const empty = line.filter((point) => !state.board[point]);
  return empty.length === 1 ? empty : [];
}));

/** The action the partner would take now. The same table always gets the same answer. */
export function choose(table: PairTable, who: Who = 'them'): Act | null {
  const partner = PARTNERS[table.partner];
  const state = seat(table, who);
  if (state.actions <= 0) return null;
  const corner = (point: number) => point % 2 === 0 && point < 24;
  const acts: { act: Act; stone: Stone }[] = [];
  const seen = new Set<string>();
  state.hand.forEach((stone, place) => {
    const kind = `${stone.color}/${stone.type}/${stone.intrinsic}/${stone.baseValue}`;
    if (seen.has(kind)) return;
    seen.add(kind);
    for (const to of placementTargets(state, place)) acts.push({ act: { place, to }, stone });
  });
  state.board.forEach((stone, from) => {
    if (stone && ownerOf(stone) === who) for (const to of moveTargets(state, from)) acts.push({ act: { from, to }, stone });
  });
  const need = Math.max(1, Number(BigInt(targetOf(table.round)) - pairScore(table)));
  const yours = table[other(who)].hand;
  // What a mill has lately been worth here.
  const typical = Math.max(45, Number(state.roundBestExact ?? '0') * 0.6);
  const ranked = acts.flatMap(({ act, stone }) => {
    const result = tryAct(state, act);
    if (!result) return [];
    const mills = result.score?.mills ?? [];
    const points = Number(result.score?.exact ?? '0');
    let value = points;
    if (mills.some((mill) => partner.likes.includes(mill.formation))) value *= 1.2;
    value += promise(result.state, result.state.hand, yours, partner, typical);
    const small = typical * 0.04;
    if (partner.id === 'pencil') value += (stone.color === 'blue' ? small : 0) - (!mills.length && 'to' in act && corner(act.to) ? small : 0);
    if (partner.id === 'alchemist' && stone.type !== 'ordinary') value += small * 2;
    if (partner.id === 'keeper' && 'to' in act && act.to >= 16) value += small;
    // Moving about for its own sake uses up the Measure.
    if ('from' in act && !mills.length) value -= typical * 0.12;
    // Nothing beats finishing.
    if (points >= need) value += 1e12;
    return [{ act, value, after: result.state, points }];
  }).sort((a, b) => b.value - a.value);
  // For the likeliest few, look at the best the other could then do with it.
  const seated = ranked.slice(0, 7).map((entry) => {
    if (entry.points >= need || state.actions < 2) return entry;
    const next = seat(settle(table, who, entry.after), other(who));
    let best = 0;
    const gaps = gapsOf(next);
    next.hand.forEach((_, place) => { for (const to of placementTargets(next, place)) if (gaps.has(to)) best = Math.max(best, Number(tryAct(next, { place, to })?.score?.exact ?? '0')); });
    return { ...entry, value: entry.value + best * 0.45 * partner.heed };
  }).sort((a, b) => b.value - a.value);
  if (seated.length) return seated[0].act;
  return state.hand.length && state.bag.length ? { discard: 0 } : null;
}

/** What they mean to do, shown while you think. It is only their mind now: your action may change it. */
export const intent = (table: PairTable): Act | null => (table.phase === 'play' && table.turn === 'you' ? choose({ ...table, turn: 'them' }) : null);
