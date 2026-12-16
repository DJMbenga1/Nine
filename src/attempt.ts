import { BOARD_IDS, boardOf } from './game/board';
import { balanceId } from './game/defs';
import { INSTRUMENT_IDS } from './game/instruments';
import type { GameState } from './game/types';
import type { Playlog } from './playlog';

export interface Attempt {
  game: GameState;
  playlog: Playlog;
  chain: number;
  chainHeld: boolean;
  bestChain: number;
  actionCount: number;
  purchases: number;
}

// Both editions share a slot. Keep experimental balance presets separate.
function key() {
  return `ninefold-attempt-${balanceId}`;
}

export function resumable(game: GameState) {
  return game.phase === 'playing' || game.phase === 'shop';
}

export function saveAttempt(attempt: Attempt | null): boolean {
  try {
    if (attempt && resumable(attempt.game)) {
      localStorage.setItem(key(), JSON.stringify({ version: 1, attempt }));
    } else {
      localStorage.removeItem(key());
    }
    return true;
  } catch {
    return false;
  }
}

export function loadAttempt(): Attempt | null {
  try {
    const data = JSON.parse(localStorage.getItem(key()) ?? 'null');
    if (data?.version !== 1) return null;
    const saved: Attempt = data.attempt;
    const { game, playlog } = saved;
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
    return saved;
  } catch {
    return null;
  }
}
