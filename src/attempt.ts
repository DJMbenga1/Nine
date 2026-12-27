import { balanceSlot, storage } from './storage';
import { validDegree } from './game/degrees';
import { boardOf, isBoardAvailable } from './game/board';
import { isOrdinaryColor } from './game/color';
import { INTRINSIC_IDS } from './game/intrinsic';
import { wareAt } from './game/workshop';
import { OMEN_DEFS } from './game/omens';
import {
  DEFAULT_BALANCE, balanceId, targetExactForRound, targetForRound,
  ENGRAVING_DEFS, FORMATION_DEFS, FORMATION_IDS, RELIC_IDS, SERVICE_IDS, SAVED_STONE_TYPES,
} from './game/defs';
import { isInstrumentAvailable } from './game/instruments';
import { relicNatureGift } from './game/relics';
import type { FormationId, FormationProgress, GameState, InkMark, IntrinsicId, MeasureChallenge, Pool, RelicId, Shop, Stone } from './game/types';
import type { Playlog } from './playlog';
import { totalOf, type Reckoned } from './reckoning';

export interface Attempt {
  game: GameState;
  playlog: Playlog;
  chain: number;
  chainHeld: boolean;
  bestChain: number;
  actionCount: number;
  purchases: number;
  /** The high score and, while Last Rites can undo it, the previous Measure's best. */
  bestActions?: Reckoned[];
  /** The last reckoning still on the table, including a zero-point discard. */
  lastAction?: Reckoned;
}

const SAVE_VERSION = 4;

// Both editions share a slot. Keep experimental balance presets separate.
function key() {
  return `ninefold-attempt-${balanceSlot(balanceId, DEFAULT_BALANCE)}`;
}

export function resumable(game: GameState) {
  return game.phase === 'playing' || game.phase === 'shop';
}

/**
 * A running game owns the exact checkpoint it opened or last wrote. Looking at
 * Continue on the title page must never give a stale game permission to replace
 * a newer checkpoint. A failed write leaves the previous checkpoint in force.
 */
export class AttemptSlot {
  private expected: string | null | undefined;

  open(): Attempt | null {
    try {
      this.expected = storage().getItem(key());
      return decodeAttempt(this.expected);
    } catch {
      this.expected = undefined;
      return null;
    }
  }

  changed(): boolean {
    try {
      return storage().getItem(key()) !== (this.expected ?? null);
    } catch {
      return false;
    }
  }

  /** A game that never made a checkpoint can still be left with storage disabled. */
  abandon(): boolean {
    return this.expected == null || this.changed() || this.save(null);
  }

  save(attempt: Attempt | null): boolean {
    return writeAttempt(attempt, text => {
      // A failed read on opening cannot establish that the slot is empty.
      const current = storage().getItem(key());
      if (current !== (this.expected ?? null)) return false;
      if (text === null) storage().removeItem(key());
      else if (text !== current) storage().setItem(key(), text);
      this.expected = text;
      return true;
    });
  }
}

export function saveAttempt(attempt: Attempt | null): boolean {
  return writeAttempt(attempt, text => {
    if (text === null) storage().removeItem(key());
    else storage().setItem(key(), text);
    return true;
  });
}

function writeAttempt(attempt: Attempt | null, write: (text: string | null) => boolean): boolean {
  try {
    if (attempt && resumable(attempt.game)) {
      // Reckoning beats contain exact bigint amounts. Keep ordinary numbers and strings unchanged.
      // A new high score is also the last action. Store its board and beats only once.
      const saved = attempt.lastAction && attempt.lastAction === attempt.bestActions?.[0]
        ? { ...attempt, lastAction: 'best' } : attempt;
      const data = JSON.stringify({ version: SAVE_VERSION, attempt: saved }, writePoints);
      return write(data);
    }
    return write(null);
  } catch {
    // If an extra receipt exceeds the storage quota, keep the playable save.
    if (!attempt || !resumable(attempt.game)) return false;
    if (attempt.lastAction && attempt.lastAction !== attempt.bestActions?.[0]) {
      return writeAttempt({ ...attempt, lastAction: undefined }, write);
    }
    if (attempt.bestActions?.length) {
      // A record score often is the last action. Drop replays before losing a whole turn.
      return writeAttempt({ ...attempt, lastAction: undefined, bestActions: undefined }, write);
    }
    return false;
  }
}

// Version 1 used equilibrium only as a formation. Keep mastery, shop offers, the
// restart snapshot, discovered formations and the original prices and scores.
// New saves use equilibrium as a relic id, so only migrate version 1.
function migrateFormations(record: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(record)) {
    const updated = key === 'equilibrium' ? 'reflection' : key === 'equilibriumAwarded' ? 'reflectionAwarded' : key;
    if (updated !== key) delete record[key];
    record[updated] = value === 'equilibrium' ? 'reflection' : value;
    if (value && typeof value === 'object') migrateFormations(value as Record<string, unknown>);
  }
}

// Preserve completions in both the current game and the Last Rites snapshot.
// Only practice-earned levels change. Studies and relic grants stay intact.
function migratePractice(game: GameState, id: FormationId, oldNeed: number): void {
  const need = FORMATION_DEFS[id].practice;
  function convert(progress?: FormationProgress): number {
    if (!progress?.practice || !progress.practised) return 0;
    const oldLevels = progress.practised[id] ?? 0;
    const total = oldLevels * oldNeed + (progress.practice[id] ?? 0);
    progress.practice[id] = total % need;
    progress.practised[id] = Math.floor(total / need);
    return progress.practised[id] - oldLevels;
  }
  const delta = convert(game.progress);
  if (delta) game.mastery[id] += delta;
  convert(game.measureStart?.progress);
}

function exact(value: unknown): value is string {
  return typeof value === 'string' && /^\d+$/.test(value);
}

/** Exact amounts in JSON: a bigint is written as `{ $points: "…" }`. */
export const writePoints = (_: string, value: unknown) => (typeof value === 'bigint' ? { $points: value.toString() } : value);
export const readPoints = (_: string, value: any) => (exact(value?.$points) ? BigInt(value.$points) : value);

function validStone(stone: Stone): boolean {
  return !!stone && typeof stone.id === 'string' && Number.isInteger(stone.baseValue)
    && (isOrdinaryColor(stone.color) || stone.color === 'prismatic')
    && (stone.intrinsic === undefined || INTRINSIC_IDS.includes(stone.intrinsic))
    && (stone.cracks === undefined || Number.isInteger(stone.cracks))
    && SAVED_STONE_TYPES.includes(stone.type)
    && (stone.enhancements === undefined || (Array.isArray(stone.enhancements)
      && stone.enhancements.every(type => SAVED_STONE_TYPES.includes(type))))
    && (!stone.borrowed || (Number.isInteger(stone.borrowed.base) && validStone(stone.borrowed.original)));
}

function validReservation({ reservation, phase, shop }: GameState): boolean {
  if (reservation === undefined) return true;
  if (typeof reservation?.used !== 'boolean') return false;
  if (phase === 'shop' && shop?.laid && !wareAt(shop, shop.laid.kind, shop.laid.offer)) return false;
  const held = reservation.held;
  if (!held) return true;
  // The same checks as a ware on the stand: a shop holding nothing else.
  const lists: Shop = { stock: [], relics: [], stones: [], services: [], engravings: [], mastery: [] };
  const list = { stock: lists.stock, relic: lists.relics, stone: lists.stones, service: lists.services, engraving: lists.engravings, mastery: lists.mastery }[held.kind] as unknown[] | undefined;
  if (!list || !held.offer) return false;
  list.push(held.offer);
  return validShop(lists);
}

function validShop(shop: Shop | null): boolean {
  if (!shop) return false;
  const wares = { stock: shop.stock, stone: shop.stones, relic: shop.relics, service: shop.services,
    engraving: shop.engravings, mastery: shop.mastery };
  return Object.values(wares).every(Array.isArray)
    && shop.stock.every(item => validStone(item.stone) && Number.isSafeInteger(item.price) && item.price >= 0)
    && shop.stones.every(item => SAVED_STONE_TYPES.includes(item.type))
    && shop.relics.every(item => RELIC_IDS.includes(item.id))
    && (!shop.bonus || shop.bonus.every(item => RELIC_IDS.includes(item.id)))
    && shop.services.every(item => SERVICE_IDS.includes(item.id))
    && shop.engravings.every(item => Object.hasOwn(ENGRAVING_DEFS, item.id))
    && shop.mastery.every(item => FORMATION_IDS.includes(item.id)
      && (item.type === undefined || ['study', 'advanced', 'breakthrough'].includes(item.type)))
    && (!shop.visit || (Array.isArray(shop.visit.served) && shop.visit.served.every(id => SERVICE_IDS.includes(id))
      && Number.isSafeInteger(shop.visit.restocks) && shop.visit.restocks >= 0))
    && (!shop.bays || shop.bays.every(({ kind, offer }) =>
      Object.hasOwn(wares, kind) && Number.isInteger(offer) && !!wares[kind][offer]));
}

function validPool(pool: Pool): boolean {
  return [pool?.relics, pool?.inscriptions, pool?.engravings].every(Array.isArray)
    && pool.relics.every(id => RELIC_IDS.includes(id))
    && pool.inscriptions.every(id => SAVED_STONE_TYPES.includes(id))
    && pool.engravings.every(id => Object.hasOwn(ENGRAVING_DEFS, id))
    && (pool.natures === undefined || (Array.isArray(pool.natures) && pool.natures.every(id => INTRINSIC_IDS.includes(id))));
}

// A damaged receipt should cost only its replay, even if the other record
// is needed to restore the previous high score after Last Rites.
export function validRecord(record: Reckoned, points: number): boolean {
  try {
    return !!record?.motion && !!record.mastery && [record.before, record.after, record.total].every(exact)
      && Array.isArray(record.board) && record.board.length === points
      && record.board.every(stone => stone === null || validStone(stone))
      && Array.isArray(record.beats) && record.beats.every(beat =>
        Array.isArray(beat.relics) && beat.relics.every(id => RELIC_IDS.includes(id))
        && (beat.kind !== 'mill' || (typeof beat.raw === 'bigint' && Array.isArray(beat.touches)
          && beat.touches.every(touch => typeof touch.amount === 'bigint'))))
      && totalOf(record.beats) === BigInt(record.total);
  } catch {
    return false;
  }
}

function validNatureGift(game: GameState, relic: RelicId, nature: IntrinsicId, count: number): boolean {
  if (!game.relics.includes(relic) || !Number.isSafeInteger(count) || count < 1) return false;
  if (relic === 'undertome') {
    return nature !== 'stone' && INTRINSIC_IDS.includes(nature) && count <= game.relics.filter(id => id === relic).length;
  }
  const gift = relicNatureGift(relic);
  return !!gift && gift.nature === nature && gift.count === count;
}

export function validRings({ boardId, turns, turnRing }: Pick<GameState, 'boardId' | 'turns' | 'turnRing'>): boolean {
  if (boardId !== 'firmament') return turns === undefined;
  return Array.isArray(turns) && turns.length === 3 && turns.every(turn => Number.isInteger(turn) && turn >= 0 && turn < 8)
    && (turnRing === undefined || [0, 1, 2].includes(turnRing));
}

function validScribe({ board, instrument, strip }: GameState): boolean {
  const marks = (list: InkMark[] | undefined) => list === undefined || (Array.isArray(list) && list.every(mark =>
    Number.isInteger(mark?.pos) && mark.pos >= 0 && mark.pos < board.length && (isOrdinaryColor(mark.color) || mark.color === 'prismatic')));
  return marks(instrument.ink) && marks(instrument.written)
    && (instrument.strokes === undefined || Number.isInteger(instrument.strokes))
    && (strip === undefined || (Array.isArray(strip.marks) && marks(strip.marks) && Array.isArray(strip.chosen)
      && strip.chosen.length <= 3 && new Set(strip.chosen).size === strip.chosen.length
      && strip.chosen.every(i => Number.isInteger(i) && !!strip.marks[i])));
}

// The Workshop paints the upcoming Measure on load. Last Rites can bring back
// the opening one, so they must be as readable as the Measure on the table.
function validMeasure(measure: MeasureChallenge, board: GameState['boardId']): boolean {
  return [measure.omens, measure.afflictions, measure.sealed, measure.severed, measure.dormant,
    measure.bound, measure.insulated, measure.fracture, measure.seals, measure.unstable, measure.stained,
    measure.locked, measure.discord, measure.alternating, measure.cracked, measure.vanished].every(Array.isArray)
    && measure.omens.every(id => Object.hasOwn(OMEN_DEFS, id))
    && (measure.figure === undefined || (Array.isArray(measure.figure) && measure.figure.length === 4
      && measure.figure.every(line => Number.isInteger(line) && !!boardOf(board).mills[line])));
}

export function loadAttempt(): Attempt | null {
  try { return decodeAttempt(storage().getItem(key())); } catch { return null; }
}

function decodeAttempt(text: string | null): Attempt | null {
  try {
    const data = JSON.parse(text ?? 'null', readPoints);
    if (!Number.isInteger(data?.version) || data.version < 1 || data.version > SAVE_VERSION) return null;
    if (data.version === 1) migrateFormations(data.attempt);
    const saved: Attempt = data.attempt;
    const { game, playlog } = saved;
    const measure = game.challenge.measure;
    if (game.degree !== undefined && !validDegree(game.degree)) return null;
    if (!resumable(game) || !isBoardAvailable(game.boardId, true) || !isInstrumentAvailable(game.instrumentId, true)
      || !validRings(game) || !validScribe(game) || !validReservation(game)
      || !Number.isInteger(game.seed) || !Number.isInteger(game.rng.state) || !Number.isInteger(game.round)
      || ![saved.chain, saved.bestChain, saved.actionCount, saved.purchases].every(Number.isInteger)
      || typeof saved.chainHeld !== 'boolean' || !Array.isArray(game.challenge.schedule)
      || !measure || !game.memory || !game.instrument || !game.mastery
      || ![game.actions, game.money, game.nextStoneId].every(Number.isInteger)
      || ![game.challenge.revealed, game.challenge.overcome, game.memory.tenure].every(Array.isArray)
      || (playlog.newRooms !== undefined && !Array.isArray(playlog.newRooms))
      || (playlog.finds !== undefined && (!Number.isInteger(playlog.finds) || playlog.finds < 0))
      || (game.challenge.second !== undefined && !Object.hasOwn(OMEN_DEFS, game.challenge.second))
      || !game.challenge.schedule.every(id => id === null || Object.hasOwn(OMEN_DEFS, id))
      || !Object.values(game.challenge.endlessSchedule ?? {}).every(ids =>
        Array.isArray(ids) && ids.every(id => Object.hasOwn(OMEN_DEFS, id)))
      || !validMeasure(measure, game.boardId)
      || (game.challenge.opening != null && !validMeasure(game.challenge.opening, game.boardId))
      || (game.challenge.upcoming != null && !validMeasure(game.challenge.upcoming, game.boardId))
      || ![game.scoreExact, game.targetExact, game.runExact].every(exact)
      || ![game.board, game.hand, game.bag, game.ashes, game.discard, game.engravings, game.relics,
        game.completedMills, game.scoredLines, playlog.measures].every(Array.isArray)
      || game.board.length !== boardOf(game.boardId).points.length
      || !game.relics.every(id => RELIC_IDS.includes(id))
      || (game.pendingNatures !== undefined && (!Array.isArray(game.pendingNatures)
        || !game.pendingNatures.every(({ relic, nature, count }) => validNatureGift(game, relic, nature, count))))
      || game.engravings.length !== game.board.length
      || !game.engravings.every(list => Array.isArray(list) && list.every(id => Object.hasOwn(ENGRAVING_DEFS, id)))
      || (game.pool !== undefined && !validPool(game.pool))
      || (game.phase === 'shop' && !validShop(game.shop))) return null;
    const stones = [...game.board.filter((s): s is Stone => s !== null), ...game.hand, ...game.bag, ...game.discard, ...game.ashes];
    if (!stones.every(validStone)) return null;
    const ids = stones.filter(stone => !stone.spectral).map(stone => stone.id);
    if (new Set(ids).size !== ids.length) return null;
    // Missing optional playtest notes must not break the next purchase or the closing record.
    for (const entry of playlog.measures) {
      if (!Array.isArray(entry.bought)) entry.bought = [];
      if (!Array.isArray(entry.fired)) entry.fired = [];
    }
    if (data.version < 3) migratePractice(game, 'linked', 4);
    if (data.version < 4) {
      migratePractice(game, 'spectrum', 3);
      migratePractice(game, 'bridge', 2);
    }
    // Resolve the reference before filtering so a damaged best receipt
    // cannot turn the previous Measure's best into the latest action.
    if (data.attempt.lastAction === 'best') saved.lastAction = saved.bestActions?.[0];
    const last = saved.lastAction;
    if (!last || !validRecord(last, game.board.length) || last.round !== game.round ||
        last.after !== game.scoreExact || !Number.isInteger(last.action) || last.action > saved.actionCount) {
      delete saved.lastAction;
    }
    if (Array.isArray(saved.bestActions)) {
      saved.bestActions = saved.bestActions.filter(record => validRecord(record, game.board.length));
    } else delete saved.bestActions;
    // Older saves could have a discounted target while playing The Hollow on the Ninth.
    // The Unfinished Figure came later, and its lines do bring the target below that.
    if (game.phase === 'playing' && game.round === 9 && game.challenge.measure.omens.includes('hollow')
      && !game.challenge.measure.omens.includes('unfinished-figure')
      && game.target < targetForRound(9)) {
      game.target = targetForRound(9);
      game.targetExact = targetExactForRound(9);
    }
    return saved;
  } catch {
    return null;
  }
}

/**
 * Services found since the Attempt was set aside. One begun as The First Lesson never has them, played
 * straight through or not, and its log still says so when the lesson itself is over.
 */
export function grantFound({ game, playlog }: Attempt, found: { bell: boolean; lamp: boolean }): void {
  if (playlog.lesson || game.lesson) return;
  if (found.bell) game.reservation ??= { used: false };
  if (found.lamp && game.pool?.relics.includes('the-ninth-lamp')) game.lamplight ??= { used: false };
}
