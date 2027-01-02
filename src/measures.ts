import { automatonFinds } from './automaton';
import { boardOf } from './game/board';
import { FORMATION_IDS } from './game/defs';
import { isBoardAvailable, withCrooked } from './game/boards';
import { isInstrumentAvailable } from './game/instruments';
import type { ActionResult, BoardId, FormationId, GameState, InstrumentId, Motion, Stone } from './game/types';
import { changedElsewhere, keepStored, storage } from './storage';

/**
 * Measures on paper. Once The Scribe has been found it writes down every Measure as it is played, whatever
 * device is carried, so a whole one can be read back. The latest nine are there, and up to nine more kept.
 */

export interface Written {
  board: (Stone | null)[];
  turns?: readonly number[];
  kind: Motion['kind'];
  /** The stone that was placed, moved or discarded. */
  stone: Stone | null;
  from?: number;
  to?: number;
  points: string;
  names: FormationId[];
  /** The lines that scored. */
  lines: number[];
  /** Actions left afterward. */
  left: number;
}

export interface MeasureSheet {
  seed: number;
  round: number;
  board: BoardId;
  device: InstrumentId;
  target: string;
  score: string;
  kept: boolean;
  steps: Written[];
}

export const LATEST = 9;
export const KEPT = 9;
const NOW = 'ninefold-measure-now-v1';
const DONE = 'ninefold-measures-v1';
let now: MeasureSheet | null | undefined;
let done: MeasureSheet[] | null = null;

const plain = (stone: Stone): Stone => ({
  id: '', color: stone.color, type: stone.type, baseValue: stone.baseValue, intrinsic: stone.intrinsic,
  ...(stone.spectral ? { spectral: true } : {}), ...(stone.ink ? { ink: true } : {}),
});

const figures = (value: unknown): value is string => typeof value === 'string' && /^\d+$/.test(value);
function valid(sheet: MeasureSheet): boolean {
  if (!sheet || !isBoardAvailable(sheet.board, true) || !isInstrumentAvailable(sheet.device, true) || !Number.isInteger(sheet.round)
    || !figures(sheet.score) || !figures(sheet.target) || !Array.isArray(sheet.steps) || !sheet.steps.length) return false;
  // The Crooked Rule's lines are numbered after the board's own.
  const { points, mills } = withCrooked(boardOf(sheet.board));
  return sheet.steps.every((step) => step && Array.isArray(step.board) && step.board.length === points.length && figures(step.points)
    && step.board.every((stone) => stone === null || (typeof stone?.color === 'string' && typeof stone.type === 'string'))
    && Array.isArray(step.names) && step.names.every((id) => FORMATION_IDS.includes(id))
    && Array.isArray(step.lines) && step.lines.every((line) => !!mills[line]));
}

function read<T>(key: string): T | null {
  try { return JSON.parse(storage().getItem(key) ?? 'null') as T | null; } catch { return null; }
}
function write(key: string, value: unknown): void {
  try { keepStored(key, JSON.stringify(value)); } catch { /* Without storage they last while the game is open. */ }
}

export function measureSheets(): readonly MeasureSheet[] {
  if (changedElsewhere(DONE) || !done) {
    const saved = read<MeasureSheet[]>(DONE);
    done = Array.isArray(saved) ? saved.filter(valid) : [];
  }
  return done;
}

function current(): MeasureSheet | null {
  if (now === undefined) {
    const saved = read<MeasureSheet>(NOW);
    now = saved && valid(saved) ? saved : null;
  }
  return now;
}

function put(sheet: MeasureSheet | null): void {
  now = sheet;
  write(NOW, sheet);
}

/** The newest first. The kept ones stay where they are; the rest make room. */
function file(sheet: MeasureSheet): void {
  let loose = 0;
  done = [sheet, ...measureSheets()].filter((entry) => entry.kept || ++loose <= LATEST);
  write(DONE, done);
}

export function noteMeasure(prior: GameState | null, result: ActionResult): void {
  const { state, motion, snapshot, score, outcome } = result;
  if (!automatonFinds().opened || !prior || !motion || !snapshot || state.lesson) return;
  // Last Rites begins the Measure again, so what was written of it is thrown away.
  if (result.replayed) return put(null);
  let sheet = current();
  const last = sheet?.steps[sheet.steps.length - 1];
  // More actions at no points means the Measure was begun again, unless The Silver Purse bought them.
  const same = !!sheet && sheet.seed === prior.seed && sheet.round === prior.round && sheet.board === prior.boardId
    && !(BigInt(prior.scoreExact || '0') === 0n && last && prior.actions - (prior.memory.bought ?? 0) > last.left);
  if (!same) {
    // A Measure can also be kept without an action, by a relic. Its sheet is still whole.
    if (sheet && BigInt(sheet.score) >= BigInt(sheet.target) && BigInt(sheet.target) > 0n) file(sheet);
    sheet = null;
  }
  const mills = score?.mills ?? [];
  const names = [...new Set([...mills.map((mill) => mill.formation), ...(score?.achievements ?? []).map((award) => award.id as FormationId)])];
  const moved = [...prior.hand, ...prior.board].find((stone) => stone?.id === motion.stoneId) ?? null;
  const exact = score?.exact ?? '0';
  const step: Written = {
    board: snapshot.board.map((stone) => (stone ? plain(stone) : null)),
    ...(snapshot.turns ? { turns: [...snapshot.turns] } : {}),
    kind: motion.kind, stone: moved && plain(moved), from: motion.from, to: motion.to,
    points: exact, names, lines: mills.map((mill) => mill.millId), left: state.actions,
  };
  const before = BigInt(sheet?.score ?? prior.scoreExact ?? '0');
  const next: MeasureSheet = {
    seed: prior.seed, round: prior.round, board: prior.boardId, device: prior.instrumentId, kept: false,
    // The action itself may have broken a Seal and lowered the target.
    target: state.targetExact || String(state.target), score: String(before + BigInt(exact)), steps: [...(sheet?.steps ?? []), step],
  };
  if (outcome) {
    file(next);
    put(null);
  } else put(next);
}

/** Keep a sheet, or let it go again. False when nine are kept already. */
export function keepSheet(index: number): boolean {
  const sheet = measureSheets()[index];
  if (!sheet || (!sheet.kept && measureSheets().filter(({ kept }) => kept).length >= KEPT)) return false;
  done = measureSheets().map((entry, i) => (i === index ? { ...entry, kept: !entry.kept } : entry));
  write(DONE, done);
  return true;
}

/** For tests: read storage again. */
export function resetMeasures(): void {
  now = undefined;
  done = null;
}
