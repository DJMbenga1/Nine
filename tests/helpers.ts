import { onTestFinished } from 'vitest';
import { balanceId, useBalance } from '../src/game/defs';
import { boardOf, completeMillIds, emptyBoard } from '../src/game/board';
import { allStones } from '../src/game/game';
import type { Color, GameState, RelicId, Stone, StoneType } from '../src/game/types';

export function legacyPool() {
  const previous = balanceId;
  useBalance('playtest-8');
  onTestFinished(() => { useBalance(previous); });
}

export function asOrdinary(state: GameState): GameState {
  const map = (stone: Stone): Stone => ({ ...stone, intrinsic: 'stone', rarity: 'common' });
  return {
    ...state,
    bag: state.bag.map(map),
    hand: state.hand.map(map),
    discard: state.discard.map(map),
    ashes: state.ashes.map(map),
    board: state.board.map((entry) => (entry ? map(entry) : null)),
  };
}

export function stone(partial: Partial<Stone> & Pick<Stone, 'id'>): Stone {
  return {
    color: 'red',
    type: 'ordinary',
    baseValue: 10,
    ...partial,
  };
}

export function idsWhere(state: GameState, color: Color, type?: StoneType): string[] {
  return allStones(state)
    .filter((entry) => entry.color === color && (type == null || entry.type === type))
    .map((entry) => entry.id);
}

/** Colors from the largest group to the smallest. Ties break by color name. */
export function colorsBySize(state: GameState): { color: Color; ids: string[] }[] {
  const colors: Color[] = ['red', 'blue', 'green'];
  return colors
    .map((color) => ({ color, ids: idsWhere(state, color) }))
    .sort((a, b) => b.ids.length - a.ids.length || a.color.localeCompare(b.color));
}

/** Move specific stones into the hand and onto the board. Every stone stays in exactly one zone. */
export function arrange(
  state: GameState,
  opts: {
    hand?: string[];
    board?: Record<number, string>;
    relics?: RelicId[];
    millUpgrade?: number;
    actions?: number;
    target?: number;
    money?: number;
    scoredLines?: number[];
    firstMillScored?: boolean;
    /** The Measure's Auspices. An arranged board has none unless the test lays them. */
    auspices?: GameState['auspices'];
  },
): GameState {
  const byId = new Map(allStones(state).map((entry) => [entry.id, entry]));
  const used = new Set<string>();
  const take = (id: string): Stone => {
    if (used.has(id)) throw new Error(`Stone ${id} was arranged twice.`);
    const found = byId.get(id);
    if (!found) throw new Error(`Stone ${id} is not in the run.`);
    used.add(id);
    return found;
  };
  const hand = (opts.hand ?? []).map(take);
  const geometry = boardOf(state.boardId);
  const board = emptyBoard(geometry);
  for (const [pos, id] of Object.entries(opts.board ?? {})) {
    board[Number(pos)] = take(id);
  }
  return {
    ...state,
    hand,
    board,
    bag: allStones(state).filter((entry) => !used.has(entry.id)),
    discard: [],
    ashes: [],
    completedMills: completeMillIds(board, state.engravings, geometry),
    relics: opts.relics ?? state.relics,
    relicsAcquired: opts.relics ?? state.relicsAcquired,
    millUpgrade: opts.millUpgrade ?? state.millUpgrade,
    actions: opts.actions ?? state.actions,
    target: opts.target ?? state.target,
    targetExact: opts.target != null ? String(opts.target) : state.targetExact,
    money: opts.money ?? state.money,
    scoredLines: opts.scoredLines ?? state.scoredLines,
    firstMillScored: opts.firstMillScored ?? state.firstMillScored,
    auspices: opts.auspices ?? [],
  };
}
