import { balanceSlot, storage } from './storage';
import { validDegree } from './game/degrees';
import { BOARD_IDS, boardOf } from './game/board';
import { DEFAULT_BALANCE, balanceId, targetExactForRound, targetForRound } from './game/defs';
import { INSTRUMENT_IDS } from './game/instruments';
import type { GameState } from './game/types';
import type { Playlog } from './playlog';
import type { Reckoned } from './reckoning';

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
}

// Both editions share a slot. Keep experimental balance presets separate.
function key() {
  return `ninefold-attempt-${balanceSlot(balanceId, DEFAULT_BALANCE)}`;
}

export function resumable(game: GameState) {
  return game.phase === 'playing' || game.phase === 'shop';
}

export function saveAttempt(attempt: Attempt | null): boolean {
  try {
    if (attempt && resumable(attempt.game)) {
      // Reckoning beats contain exact bigint amounts. Keep ordinary numbers and strings unchanged.
      const data = JSON.stringify({ version: 2, attempt }, (_, value) =>
        typeof value === 'bigint' ? { $points: value.toString() } : value);
      storage().setItem(key(), data);
    } else {
      storage().removeItem(key());
    }
    return true;
  } catch {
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

export function loadAttempt(): Attempt | null {
  try {
    const data = JSON.parse(storage().getItem(key()) ?? 'null', (_, value) =>
      typeof value?.$points === 'string' ? BigInt(value.$points) : value);
    if (data?.version === 1) migrateFormations(data.attempt);
    else if (data?.version !== 2) return null;
    const saved: Attempt = data.attempt;
    const { game, playlog } = saved;
    if (game.degree !== undefined && !validDegree(game.degree)) return null;
    if (!resumable(game) || !BOARD_IDS.includes(game.boardId) || !INSTRUMENT_IDS.includes(game.instrumentId)
      || !Number.isInteger(game.seed) || !Number.isInteger(game.rng.state) || !Number.isInteger(game.round)
      || ![saved.chain, saved.bestChain, saved.actionCount, saved.purchases].every(Number.isInteger)
      || typeof saved.chainHeld !== 'boolean' || !Array.isArray(game.challenge.schedule)
      || !game.challenge.measure || !game.memory || !game.instrument || !game.mastery
      || ![game.scoreExact, game.targetExact, game.runExact].every(value => /^\d+$/.test(value))
      || ![game.board, game.hand, game.bag, game.ashes, game.discard, game.engravings, game.relics,
        game.completedMills, game.scoredLines, playlog.measures].every(Array.isArray)
      || game.board.length !== boardOf(game.boardId).points.length
      || (game.phase === 'shop' && (!game.shop || !Array.isArray(game.shop.stock)))) return null;
    if (saved.bestActions && (!Array.isArray(saved.bestActions) || !saved.bestActions.every(record =>
      record && Array.isArray(record.beats) && Array.isArray(record.board) && record.motion && /^\d+$/.test(record.total)
    ))) delete saved.bestActions;
    // Older saves could have a discounted target while playing The Hollow on the Ninth.
    if (game.phase === 'playing' && game.round === 9 && game.challenge.measure.omens.includes('hollow')
      && game.target < targetForRound(9)) {
      game.target = targetForRound(9);
      game.targetExact = targetExactForRound(9);
    }
    return saved;
  } catch {
    return null;
  }
}
