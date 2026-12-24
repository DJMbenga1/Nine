import { boardOf, completeMillIds } from './board';
import { createRun, moveStone, moveTargets, placeStone, placementTargets } from './game';
import { INTRINSIC_DEFS, INTRINSIC_IDS } from './intrinsic';
import { STONE_DEFS, STONE_TYPES } from './defs';
import type { ActionResult, BoardId, Color, EngravingId, FormationId, GameState, Stone } from './types';

/**
 * The table a dispute is played on: a fixed position, a hand and a few actions, scored by the game's own
 * rules. There is no Attempt under it, no purse and no device. The hand is not refilled.
 */

export interface Setting {
  board?: BoardId;
  /**
   * The stones on the board by point, and in the hand. A stone is written as its color, then what else it
   * is by name, in any order: `blue`, `red pearl 25`, `green onyx`.
   */
  at: Readonly<Record<number, string>>;
  hand?: readonly string[];
  actions: number;
  engravings?: Readonly<Record<number, EngravingId>>;
  /** Points of standing lines that have already scored this Measure, by their three points. */
  scored?: readonly (readonly number[])[];
}

export type Play = { place: number; to: number } | { from: number; to: number };

/** One action as it was played. */
export interface Step {
  play: Play;
  before: GameState;
  result: ActionResult;
  /** What each new line was called, and any board formation with it. */
  names: FormationId[];
  /** The new lines, by id. */
  lines: number[];
  points: bigint;
}

function stoneOf(words: string, id: string): Stone {
  const stone: Stone = { id, color: 'red', type: 'ordinary', intrinsic: 'stone', baseValue: 10 };
  for (const word of words.split(' ')) {
    if (/^\d+$/.test(word)) stone.baseValue = Number(word);
    else if (['red', 'blue', 'green', 'prismatic'].includes(word)) stone.color = word as Color;
    else {
      const nature = INTRINSIC_IDS.find((id) => INTRINSIC_DEFS[id].name.toLowerCase() === word);
      const inscription = STONE_TYPES.find((id) => STONE_DEFS[id].name.toLowerCase() === word);
      if (nature) {
        stone.intrinsic = nature;
        stone.rarity = INTRINSIC_DEFS[nature].rarity;
      } else if (inscription) stone.type = inscription;
      else throw new Error(`Not a stone: ${words}`);
    }
  }
  return stone;
}

/** The position as it is first set out. */
export function setOut(setting: Setting): GameState {
  const base = createRun(1, { board: setting.board ?? 'classic', instrument: 'scribe', challenges: false, keepsakes: false });
  const geometry = boardOf(base.boardId);
  const board = geometry.points.map((_, i) => (setting.at[i] ? stoneOf(setting.at[i], `at-${i}`) : null));
  const engravings = geometry.points.map((_, i) => (setting.engravings?.[i] ? [setting.engravings[i]] : []));
  const scoredLines = (setting.scored ?? []).map((line) => {
    const id = geometry.mills.findIndex((mill) => line.every((point) => mill.includes(point)));
    if (id < 0) throw new Error(`Not a line: ${line.join(' ')}`);
    return id;
  });
  return {
    ...base,
    // The device is one that does nothing without a strip, and it has none.
    strip: { marks: [], chosen: [] },
    board,
    engravings,
    hand: (setting.hand ?? []).map((words, i) => stoneOf(words, `hand-${i}`)),
    bag: [],
    discard: [],
    auspices: [],
    actions: setting.actions,
    openingActions: setting.actions,
    target: Number.MAX_SAFE_INTEGER,
    targetExact: '9'.repeat(60),
    completedMills: completeMillIds(board, engravings, geometry),
    scoredLines,
    firstMillScored: scoredLines.length > 0,
  };
}

export function playStep(state: GameState, play: Play): Step | null {
  // The game ends a Measure once nothing can reach the target. A dispute ends only with its actions.
  const before: GameState = state.phase === 'playing' ? state : { ...state, phase: 'playing' };
  if (before.actions <= 0) return null;
  const result = 'place' in play ? placeStone(before, play.place, play.to) : moveStone(before, play.from, play.to);
  if (!result.ok) return null;
  const mills = result.score?.mills ?? [];
  const names = [...new Set([...mills.map((mill) => mill.formation), ...(result.score?.achievements ?? []).map((award) => award.id as FormationId)])];
  return { play, before, result, names, lines: mills.map((mill) => mill.millId), points: BigInt(result.score?.exact ?? '0') };
}

/** Where a stone in the hand or on the board may go now. */
export function reach(state: GameState, from: { hand: number } | { at: number }): number[] {
  const now: GameState = state.phase === 'playing' ? state : { ...state, phase: 'playing' };
  if (now.actions <= 0) return [];
  return 'hand' in from ? placementTargets(now, from.hand) : moveTargets(now, from.at);
}

/** Play a whole line from the start. Null when some action in it is not allowed. */
export function playOut(setting: Setting, plays: readonly Play[]): { start: GameState; steps: Step[] } | null {
  const start = setOut(setting);
  const steps: Step[] = [];
  for (const play of plays) {
    const step = playStep(steps.length ? steps[steps.length - 1].result.state : start, play);
    if (!step) return null;
    steps.push(step);
  }
  return { start, steps };
}
