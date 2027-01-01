import { boardOf, oppositeMill } from './board';
import type { BoardGeometry } from './board';
import { openingTarget } from './degrees';
import type { DepthId } from './depths';
import { toBig } from './points';
import type { BoardId, FormationLevels, GameState, MeasureChallenge, OmenId, RelicId } from './types';

/**
 * The three Omens the Codex does not count (The Tenth Ink). They never come unasked: one may be invited to
 * the Ninth. What each needs is worked out here from the Attempt itself, so a save holds very little of it.
 */

export const SECRET_OMENS = ['afterimage', 'borrowed-shelf', 'unfinished-figure'] as const satisfies readonly OmenId[];
export type SecretOmen = typeof SECRET_OMENS[number];
export const isSecretOmen = (id: unknown): id is SecretOmen => (SECRET_OMENS as readonly unknown[]).includes(id);

type Omened = Pick<GameState, 'challenge'>;
const under = (state: Omened, id: OmenId): boolean => !!state.challenge?.measure?.omens.includes(id);

/* ───────────── The Afterimage ───────────── */

/** What is written on each line and not yet collected, or undefined when the Omen is not here. */
export const afterimageOf = (state: Pick<GameState, 'challenge' | 'memory'>): Readonly<Record<number, string>> | undefined =>
  under(state, 'afterimage') ? state.memory.afterimage ?? {} : undefined;

/** Collect what these lines hold, then write what they leave behind on the lines opposite. */
export function settleAfterimage(
  held: Readonly<Record<number, string>>, geometry: BoardGeometry, mills: readonly { millId: number; withheld: bigint }[],
): { collected: bigint; next: Record<number, string> } {
  const next = { ...held };
  let collected = 0n;
  for (const { millId } of mills) {
    if (!next[millId]) continue;
    collected += toBig(next[millId]);
    delete next[millId];
  }
  for (const { millId, withheld } of mills) {
    const other = oppositeMill(geometry, millId);
    if (other !== undefined && withheld > 0n) next[other] = String(toBig(next[other] ?? '0') + withheld);
  }
  return { collected, next };
}

/* ───────────── The Borrowed Shelf ───────────── */

export interface Loan {
  /** Relics already returned, in the order they were chosen. */
  back: readonly RelicId[];
  /** The same for the relics of the Deeper Measures. */
  treasures?: readonly DepthId[];
  /** How many may be chosen now. */
  owed: number;
}

const formationsScored = (counts: FormationLevels): number => Object.values(counts).filter((n) => n > 0).length;

export function loanOf(state: Pick<GameState, 'challenge' | 'memory' | 'relics' | 'treasures' | 'roundFormationCounts'>): Loan | undefined {
  if (!under(state, 'borrowed-shelf')) return undefined;
  const back = state.memory.returned ?? [], treasures = state.memory.returnedTreasures;
  const chosen = back.length + (treasures?.length ?? 0);
  const held = new Set(state.relics).size + (state.treasures?.length ?? 0);
  return { back, treasures, owed: Math.max(0, Math.min(held, formationsScored(state.roundFormationCounts)) - chosen) };
}

/* ───────────── The Unfinished Figure ───────────── */

export interface Figure {
  /** Three lines, then the one that crosses all of them. */
  lines: readonly number[];
  done: readonly boolean[];
  /** How many have lowered the target. */
  count: number;
}

const figures = new Map<BoardId, number[][]>();

/** The better figure has a last line that meets more of the others, and others that touch each other less. */
function drawnWell(mills: BoardGeometry['mills'], [x, y, z, last]: readonly number[]): number {
  const touch = (p: number, q: number) => mills[p].some((point) => mills[q].includes(point));
  return [x, y, z].filter((id) => touch(id, last)).length * 10 - [[x, y], [y, z], [x, z]].filter(([p, q]) => touch(p, q)).length;
}

function bestDrawn(boardId: BoardId, all: readonly number[][]): number[][] {
  const { mills } = boardOf(boardId);
  const marks = all.map((lines) => drawnWell(mills, lines));
  const mark = marks.reduce((most, one) => Math.max(most, one), -Infinity);
  return all.filter((_, i) => marks[i] === mark);
}

/** Every figure a board has: three lines that touch as little as they can, and a fourth that meets as many of them as it can. */
function figuresOn(boardId: BoardId): number[][] {
  const known = figures.get(boardId);
  if (known) return known;
  const { mills } = boardOf(boardId);
  const shared = (p: number, q: number) => mills[p].filter((point) => mills[q].includes(point));
  const all: number[][] = [];
  mills.forEach((_, last) => {
    // One line at each point of the fourth, or none where nothing else crosses it.
    const at = mills[last].map((point) => {
      const others = mills.flatMap((joins, id) => (id !== last && joins.includes(point) && shared(id, last).length === 1 ? [id] : []));
      return others.length ? others : mills.flatMap((__, id) => (id !== last && !shared(id, last).length ? [id] : []));
    });
    for (const x of at[0]) for (const y of at[1]) for (const z of at[2]) {
      if (x !== y && y !== z && x !== z) all.push([x, y, z, last]);
    }
  });
  const best = bestDrawn(boardId, all);
  figures.set(boardId, best);
  return best;
}

/** The best figures of these lines alone, for when the marks on the board leave no better one whole. With only three, the last line is lost. */
function figuresOf(boardId: BoardId, ids: readonly number[]): number[][] {
  const lasts = ids.length > 3 ? ids : boardOf(boardId).mills.map((_, id) => id);
  return bestDrawn(boardId, lasts.flatMap((last) => ids.flatMap((x) => ids.flatMap((y) => ids.flatMap((z) => (
    x < y && y < z && ![x, y, z].includes(last) ? [[x, y, z, last]] : []))))));
}

/** The figure the seed draws. With `formable`, it is drawn only along lines the Measure's marks leave possible. */
export function figureLines(boardId: BoardId, seed: number, formable?: (millId: number) => boolean): number[] {
  let all = figuresOn(boardId);
  if (formable) {
    let whole = all.filter((lines) => lines.every(formable));
    if (!whole.length) whole = figuresOf(boardId, boardOf(boardId).mills.flatMap((_, id) => (formable(id) ? [id] : [])));
    if (whole.length) all = whole;
  }
  return all[(Math.imul(seed ^ 0x7e47, 2654435761) >>> 8) % all.length];
}

export function figureOf(state: Pick<GameState, 'challenge' | 'boardId' | 'seed' | 'round'>, scored: readonly number[]): Figure | undefined {
  if (!under(state, 'unfinished-figure')) return undefined;
  // A Measure keeps the figure it was laid with: The Black Key may lift a mark, but the lines stay where they are.
  const lines = state.challenge.measure.figure ?? figureLines(state.boardId, state.seed + state.round);
  const made = lines.map((line) => scored.includes(line));
  const first = made.slice(0, 3).filter(Boolean).length;
  return { lines, done: made, count: first + Number(first === 3 && made[3]) };
}

/** The figure begins with the target half as high again, and every line of it takes a sixth of that off. */
export const figureTarget = (target: string, count: number): string => String((toBig(target) * BigInt(6 - count) + 3n) / 4n);

/** What a coming Measure's target will read under The Unfinished Figure, before any line of the figure is made. */
export const figureOpening = (measure: Pick<MeasureChallenge, 'omens'>, target: string): string =>
  (measure.omens.includes('unfinished-figure') ? figureTarget(target, 0) : target);

/** A Measure's target as it stands: the Degree's own, less its Seal's lines, changed by The Unfinished Figure. */
export function targetNow(state: Pick<GameState, 'challenge' | 'boardId' | 'seed' | 'round' | 'degree'>, scored: readonly number[]): string {
  const target = openingTarget(state.round, state.degree, scored.length);
  const figure = figureOf(state, scored);
  return figure ? figureTarget(target, figure.count) : target;
}
