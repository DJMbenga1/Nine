/**
 * Intensity: how much an action deserves to be celebrated.
 *
 * One reading per action, taken from what the rules already resolved, and shared by everything that
 * answers it: the pace of the reckoning, the strings, the brass, the floating figures, the counter, the
 * temporary stirring of the apparatus and the forecast. Nothing here scores anything or touches the seed.
 *
 * The six levels (a presentation framework, never a rule):
 *   1 an interaction: a stone set down, slid, drawn or discarded, nothing scored;
 *   2 an ordinary success: a simple mill or a modest action;
 *   3 a meaningful success: a relic or Auspice that matters, a growth, a fair share of the target;
 *   4 an impressive combination: several lines at once, a difficult formation, a real multiplier, resonance;
 *   5 an extraordinary combination: the target met in one action, or a great engine turning over;
 *   6 an exceptional event: far beyond the target, and far beyond what this build usually does.
 *
 * The magnitude is read against the Measure's target and against the practitioner's own recent actions,
 * so a strong action in a modest build wakes the board, and the hundredth large action of a powerful
 * build does not shake it as hard as the first.
 */
import { isDirectFormation } from './game/defs';
import type { ActionScore, BoardAchievementId, DirectFormation } from './game/types';
import type { Tempo } from './settings';
import type { Tier } from './strain';

export type Level = 1 | 2 | 3 | 4 | 5 | 6;

export const LEVEL_NAMES: Record<Level, string> = {
  1: 'interaction',
  2: 'ordinary success',
  3: 'meaningful success',
  4: 'impressive combination',
  5: 'extraordinary combination',
  6: 'exceptional event',
};

/** The shape of one action, read from its score. Everything the classifier looks at, and nothing else. */
export interface ActionShape {
  points: bigint;
  /** Lines that scored directly. */
  mills: number;
  formations: DirectFormation[];
  /** Spectrum, Reflection, Perfect Ring. */
  board: BoardAchievementId[];
  /** The largest multiplier any one line carried, percentages included (×2 then +30% is 2.6). */
  factor: number;
  /** Hops of the longest resonance path. */
  depth: number;
  /** Distinct relics that contributed. */
  relics: number;
  /** Auspices woken. */
  boons: number;
  /** Permanent growth, mastery, actions given back, money: something kept beyond the points. */
  kept: boolean;
}

export interface Context {
  /** The Measure's target. */
  target: bigint;
  /** Shares of the target taken by recent scoring actions, oldest first. */
  recent: readonly number[];
}

export interface Reading {
  level: Level;
  /** The action's points over the target. */
  share: number;
  /** The share against this practitioner's recent scoring actions: 1 is typical, 3 is three times it. */
  relative: number;
  /** Structural ambition: several lines, difficult formations, multipliers, resonance, relics. */
  craft: number;
  /** Continuous 0 to 1, for volumes, sizes and durations. */
  weight: number;
}

const HARD: readonly DirectFormation[] = ['double', 'exchange', 'bridge'];

/** The shape of a resolved or previewed action. */
export function shapeOf(score: ActionScore | null | undefined, extra: { kept?: boolean } = {}): ActionShape {
  if (!score) {
    return { points: 0n, mills: 0, formations: [], board: [], factor: 1, depth: 0, relics: 0, boons: 0, kept: !!extra.kept };
  }
  let factor = 1;
  for (const mill of score.mills) {
    const boost = mill.boost ? (100 + mill.boost.percent) / 100 : 1;
    factor = Math.max(factor, mill.factor * boost);
  }
  const depth = score.resonance.reduce((most, award) => Math.max(most, award.distance), 0);
  const kept = !!extra.kept
    || score.rubyGains.length > 0
    || (score.orchardGains?.length ?? 0) > 0 || score.infusionGains.length > 0
    || score.aftermath.amber.length > 0
    || score.aftermath.jasper.length > 0
    || score.aftermath.crucible.length > 0
    || !!score.aftermath.pact
    || score.money.reduce((sum, gain) => sum + gain.amount, 0) >= 3;
  let points = 0n;
  try { points = BigInt(score.exact || score.points); } catch { points = BigInt(Math.max(0, Math.floor(score.points))); }
  return {
    points,
    mills: score.mills.length,
    formations: score.mills.map((mill) => mill.formation).filter(isDirectFormation),
    board: score.achievements.map((award) => award.id),
    factor,
    depth,
    relics: new Set(score.relics).size,
    boons: score.boons?.length ?? 0,
    kept,
  };
}

/** How much structure went into an action, independent of its size. */
export function craftOf(shape: ActionShape): number {
  let craft = 0;
  craft += Math.max(0, shape.mills - 1);
  craft += shape.formations.filter((formation) => formation === 'exchange' || formation === 'bridge').length;
  for (const id of shape.board) craft += id === 'perfect-ring' ? 3 : 2;
  craft += shape.factor > 1 ? Math.log2(shape.factor) : 0;
  craft += Math.min(3, shape.depth);
  craft += Math.min(2, shape.relics * 0.5);
  craft += shape.boons > 0 ? 0.5 : 0;
  return craft;
}

function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** A ratio of two exact figures, as an ordinary number: fine for comparing, never for scoring. */
export function ratio(points: bigint, target: bigint): number {
  if (target <= 0n) return points > 0n ? Infinity : 0;
  // Scaled division keeps the ratio sensible past the safe integer edge.
  const scaled = (points * 10000n) / target;
  return Number(scaled) / 10000;
}

/** How many recent scoring actions the familiarity check needs before it says anything. */
const FAMILIAR_AFTER = 3;

export function classify(shape: ActionShape, context: Context): Reading {
  const share = ratio(shape.points, context.target);
  const usual = context.recent.length >= FAMILIAR_AFTER ? median(context.recent) : 0;
  const relative = usual > 0 ? share / usual : share > 0 ? 2 : 0;
  const craft = craftOf(shape);
  let level: Level;
  if (shape.points <= 0n && shape.mills === 0) {
    // Nothing scored: a plain interaction, unless the action kept something (an Auspice, a growth, a refund).
    level = shape.kept || shape.boons > 0 ? 3 : 1;
  } else {
    level = 2;
    const hard = shape.formations.some((formation) => HARD.includes(formation)) || shape.board.length > 0;
    if (share >= 0.25 || craft >= 1.5 || shape.kept || shape.boons > 0 || shape.factor >= 2) level = 3;
    if (share >= 0.5 || hard || shape.factor >= 4 || shape.depth >= 2 || craft >= 3) level = 4;
    if (share >= 1 || (craft >= 5 && share >= 0.4) || (shape.factor >= 12 && share >= 0.3)) level = 5;
    if (share >= 2.5 || (share >= 1.5 && craft >= 6)) level = 6;
    // Familiarity: what this build does every action is not an event. It lowers a reading by one step
    // at most, so an action that takes the whole target alone, or a difficult one, stays notable.
    if (usual > 0) {
      if (level === 6 && relative < 1.8) level = 5;
      else if (level === 5 && relative < 1.25) level = 4;
    }
  }
  const weight = Math.min(1, Math.max(0, (level - 1) / 5 + Math.min(0.15, Math.max(0, share - 1) * 0.05)));
  return { level, share, relative, craft, weight };
}

/** The reading of a resolved or previewed action. */
export function readAction(score: ActionScore | null | undefined, context: Context, extra: { kept?: boolean } = {}): Reading {
  return classify(shapeOf(score, extra), context);
}

/** The recent shares kept for the familiarity check: the last few scoring actions of the Attempt. */
export function remember(recent: readonly number[], share: number, keep = 8): number[] {
  if (!(share > 0) || !Number.isFinite(share)) return recent.slice();
  return [...recent, share].slice(-keep);
}

/*
 * How the table answers each level. The persistent strain colours the answer (the music box adds its
 * fifths, its bass, its warble); the level sets how hard the apparatus moves. A late, strained board
 * answering an ordinary mill moves no more than a quiet one does.
 */

/** How hard the board knocks in its frame: 0 is nothing, 1.25 a slam. */
export function joltOf(level: Level, tier: Tier): number {
  const base = [0, 0, 0, 0.14, 0.32, 0.62, 0.95][level];
  return base === 0 ? 0 : Math.min(1.25, base + tier * 0.04);
}

/** The phenomena tier the apparatus briefly behaves as, for an action this large. 0 leaves it as it is. */
export function surgeTier(level: Level): Tier {
  return level >= 6 ? 4 : level >= 5 ? 3 : level >= 4 ? 2 : 0;
}

/** The tier the table shows while the action plays: never below the build's own. */
export function shownTier(persistent: Tier, level: Level | null): Tier {
  if (level == null) return persistent;
  return Math.max(persistent, surgeTier(level)) as Tier;
}

/** Musical notes escaping the grille. */
export function notesOf(level: Level, tier: Tier): number {
  if (level <= 2) return tier >= 2 ? 1 : 0;
  return Math.min(9, level - 1 + Math.floor(tier / 2) + (level >= 5 ? 2 : 0));
}

/** Paces scale: an ordinary action plays briskly; a great one is given room for anticipation. */
export function paceOf(level: Level): number {
  return [1, 0.8, 0.8, 0.95, 1, 1.12, 1.25][level];
}

/**
 * Activations in one action quicken as the run goes on: the nth step's share of its usual pause. A
 * staged action passes a higher floor, so its later beats still come one at a time.
 */
export function quicken(step: number, floor = 0.35): number {
  return Math.max(floor, 0.86 ** Math.max(0, step));
}

/**
 * From this level on an action is staged: each line is worked out on a clear board and its total is
 * held long enough to be read before the next line begins, instead of every figure piling up at once.
 */
export const STAGED: Level = 4;

/**
 * How much of a beat's pause the tempo keeps, by the action's level. Measured keeps all of it and
 * Immediate none. Brisk keeps two fifths of an ordinary action's pauses, so it stays quick, and
 * more of a great one's, so that a large action can still be followed.
 */
export function tempoScale(tempo: Tempo, level: Level): number {
  if (tempo === 'immediate') return 0;
  if (tempo === 'measured') return 1;
  return [0.4, 0.4, 0.4, 0.4, 0.6, 0.75, 0.85][level];
}

/**
 * How long a staged action holds a line once its total is struck, before tempo: the figure stands
 * while it is read, then gives way to the next line. An ordinary action holds nothing.
 */
export function readOf(level: Level): number {
  return [0, 0, 0, 0, 560, 720, 860][level];
}

/**
 * How long the table stays on the action that kept or lost a Measure before its record covers the
 * board. The lines that did it stay lit and the counter shows the final figure, so it is clear what
 * happened. A greater action gets longer, and hurrying cuts it short.
 */
export function verdictOf(tempo: Tempo, level: Level): number {
  if (tempo === 'immediate') return 700;
  const extra = [0, 0, 0, 0, 300, 600, 900][level];
  return (tempo === 'measured' ? 1600 : 1200) + extra;
}

/** How long the counter rolls to the final figure, by level, before tempo. */
export function rollOf(level: Level): number {
  return [0, 160, 200, 260, 320, 460, 680][level];
}

/**
 * Where the counter stands a fraction `t` of the way through a roll, eased out. It never stands short of
 * the figure it set out from nor past the one it is going to: a frame stamped a moment before the roll
 * began would otherwise show less than the score already had.
 */
export function rolled(from: bigint, to: bigint, t: number): bigint {
  const eased = 1 - (1 - Math.max(0, Math.min(1, t))) ** 2;
  return from + ((to - from) * BigInt(Math.round(eased * 1000))) / 1000n;
}

/** A target just crossed: narrow, clear or overwhelming. */
export type Crossing = 'narrow' | 'clear' | 'overwhelming';

export function crossingOf(score: bigint, target: bigint): Crossing {
  const over = ratio(score, target);
  return over >= 2 ? 'overwhelming' : over >= 1.2 ? 'clear' : 'narrow';
}

/** Holds in milliseconds before tempo scaling. Reserve the longest finish
 * for the last line of an exceptional action, even with many replays. */
export function millTiming(level: Level, lastLine: boolean) {
  return {
    stone: [0, 180, 180, 220, 255, 270, 280][level],
    subtotal: [0, 310, 310, 420, 490, 525, 550][level],
    factor: [0, 410, 410, 480, 550, 600, 640][level],
    // Part of the finish, never added to it. Only the last mill draws back.
    windup: lastLine && level >= 5 ? (level === 6 ? 480 : 360) : 0,
    finish: lastLine ? [0, 580, 580, 740, 940, 1140, 1340][level] : 760,
  };
}
