import { tellMystery } from './achievements';
import { boardOf } from './game/board';
import { isBoardAvailable } from './game/boards';
import { INK_STROKES } from './game/instruments';
import type { ActionResult, BoardId, Color, GameState, InkMark } from './game/types';
import { changedElsewhere, keepStored, storage } from './storage';

/**
 * The Sleeping Automaton, fourth of the Great Mysteries (docs/great-mysteries.md). The brass head has been
 * writing down where stones are placed, but only while nobody is looking. Close the eyes of the portrait
 * in the study and it writes three placements on a strip. Answer them with the second, fourth and sixth
 * placement or slide, which is how The Scribe works, and it hands over a slip that says what opens it.
 *
 * A strip stays until it is answered, and a tick stays with it. The Black Key can be borrowed at any
 * Workshop. Nothing here can be missed.
 */

export interface AutomatonFinds {
  /** Measures finished with the Automaton. */
  looks: number;
  /** The three placements its eyes rested on last, and the board they were made on. */
  last: { board: BoardId; marks: InkMark[] } | null;
  /** The portrait's eyes are closed. */
  asleep: boolean;
  strip: { board: BoardId; marks: InkMark[]; ticks: boolean[] } | null;
  /** The strip was answered: a slip fell out. */
  slip: boolean;
  /** The Black Key was turned in the mark under the plinth. */
  turned: boolean;
  /** It was asked to read back what it had written. */
  heard: boolean;
  /** The brass key was taken from behind the portrait. */
  key: boolean;
  /** The head is open: The Scribe is found. */
  opened: boolean;
}

/** What it reads back: the first mill of the First Lesson, blue along the top edge, the middle stone last. */
export const FIRST_THREE: readonly InkMark[] = [0, 2, 1].map((pos) => ({ pos, color: 'blue' }));
export const STROKE_NAMES = ['second', 'fourth', 'sixth'] as const;

const KEY = 'ninefold-sleeping-automaton-v1';
const fresh = (): AutomatonFinds => ({ looks: 0, last: null, asleep: false, strip: null, slip: false, turned: false, heard: false, key: false, opened: false });
let finds: AutomatonFinds | null = null;

const COLORS: readonly Color[] = ['red', 'blue', 'green', 'prismatic'];
/** Three placements on a board there is, or nothing. */
function sheet(saved: unknown): { board: BoardId; marks: InkMark[] } | null {
  const { board, marks } = (saved ?? {}) as { board?: BoardId; marks?: InkMark[] };
  const points = board && isBoardAvailable(board, true) ? boardOf(board).points.length : 0;
  return points && Array.isArray(marks) && marks.length === 3
    && marks.every((mark) => Number.isInteger(mark?.pos) && mark.pos >= 0 && mark.pos < points && COLORS.includes(mark.color))
    ? { board: board!, marks: marks.map(({ pos, color }) => ({ pos, color })) } : null;
}

export function automatonFinds(): Readonly<AutomatonFinds> {
  if (!changedElsewhere(KEY) && finds) return finds;
  finds = fresh();
  try {
    const saved = JSON.parse(storage().getItem(KEY) ?? 'null');
    if (saved && typeof saved === 'object') {
      const opened = saved.opened === true;
      const key = opened || saved.key === true;
      const heard = key || saved.heard === true;
      const turned = heard || saved.turned === true;
      const slip = turned || saved.slip === true;
      const strip = sheet(saved.strip);
      finds = {
        looks: Number.isInteger(saved.looks) && saved.looks > 0 ? saved.looks : slip || strip ? 1 : 0,
        last: sheet(saved.last),
        asleep: saved.asleep === true,
        strip: strip && { ...strip, ticks: INK_STROKES.map((_, i) => slip || saved.strip.ticks?.[i] === true) },
        slip, turned, heard, key, opened,
      };
    }
  } catch { /* Without storage the finds last while the game is open. */ }
  return finds;
}

function keep(change: Partial<AutomatonFinds>): void {
  finds = { ...automatonFinds(), ...change };
  try {
    keepStored(KEY, JSON.stringify(finds));
  } catch { /* As above. */ }
}

/** The first three placements made on different points. Fewer than three, and it has nothing to rest on. */
export function threeOf(written: readonly InkMark[] = []): InkMark[] | null {
  const three = written.filter((mark, i) => written.findIndex(({ pos }) => pos === mark.pos) === i).slice(0, 3);
  return three.length === 3 ? three.map(({ pos, color }) => ({ pos, color })) : null;
}

/** A Measure is finished with the Automaton: its eyes rest on three points and, asleep, it writes them down. */
export function closeMeasure(board: BoardId, written?: readonly InkMark[]): 'looked' | 'wrote' | null {
  const { opened, slip, asleep, strip, looks } = automatonFinds();
  const marks = threeOf(written);
  if (opened || !marks) return null;
  // A strip for another board cannot be answered on this one, so a new one is written.
  const writes = asleep && !slip && strip?.board !== board;
  keep({ looks: looks + 1, last: { board, marks }, ...(writes ? { strip: { board, marks, ticks: [false, false, false] } } : {}) });
  return writes ? 'wrote' : 'looked';
}

/** The marks of the strip not yet answered on this board, each with the placements and slides until its turn. Null once past. */
export function stripAhead(board: BoardId, strokes = 0): (InkMark & { index: number; in: number | null })[] {
  const { strip, slip } = automatonFinds();
  if (!strip || slip || strip.board !== board) return [];
  return strip.marks.flatMap((mark, index) => (strip.ticks[index] ? [] : [{ ...mark, index, in: INK_STROKES[index] > strokes ? INK_STROKES[index] - strokes : null }]));
}

/** A placement or slide was made, the `stroke`th of its Measure. Returns the mark it answers, if any. */
export function answerStrip(board: BoardId, stroke: number, pos: number, color: Color): number | null {
  const mark = stripAhead(board, stroke - 1).find((entry) => entry.in === 1);
  if (!mark || mark.pos !== pos || (mark.color !== color && mark.color !== 'prismatic' && color !== 'prismatic')) return null;
  const strip = automatonFinds().strip!;
  const ticks = strip.ticks.map((tick, i) => tick || i === mark.index);
  keep({ strip: { ...strip, ticks }, slip: ticks.every(Boolean) });
  return mark.index;
}

/** Everything the Automaton notices about one action. */
/** True when it ticked something on the strip. */
export function watchAction(prior: GameState | null, result: ActionResult): boolean {
  const { state, motion, replayed, outcome } = result;
  if (!prior || !motion || replayed || state.lesson || state.instrumentId !== 'automaton') return false;
  let ticked = false;
  const stroke = state.instrument.strokes ?? 0;
  if (motion.to != null && stroke === (prior.instrument.strokes ?? 0) + 1) {
    const stone = [...prior.hand, ...prior.board].find((entry) => entry?.id === motion.stoneId);
    ticked = !!stone && answerStrip(state.boardId, stroke, motion.to, stone.color) !== null;
  }
  if (outcome === 'win') closeMeasure(state.boardId, state.instrument.written);
  return ticked;
}

export type PortraitAnswer = 'key' | 'asleep' | 'awake';
/** Touch the portrait. It only answers once the Automaton has been seen looking. */
export function touchPortrait(): PortraitAnswer | null {
  const { looks, heard, key, asleep } = automatonFinds();
  if (!looks) return null;
  if (heard && !key) {
    keep({ key: true });
    return 'key';
  }
  keep({ asleep: !asleep });
  return asleep ? 'awake' : 'asleep';
}

/** How the portrait hangs in the study. */
export const portraitState = (): string => {
  const { looks, asleep, heard, key } = automatonFinds();
  return looks ? `${asleep ? 'asleep' : 'awake'}${heard && !key ? ' key' : ''}` : '';
};

export function turnBlackKey(): boolean {
  if (!automatonFinds().slip) return false;
  if (!automatonFinds().turned) keep({ turned: true });
  return true;
}

export function readBack(): boolean {
  if (!automatonFinds().turned) return false;
  if (!automatonFinds().heard) keep({ heard: true });
  return true;
}

export function fitBrassKey(): boolean {
  if (!automatonFinds().key) return false;
  if (!automatonFinds().opened) keep({ opened: true });
  tellMystery('SLEEPING_AUTOMATON');
  return true;
}

/** Read storage again, or forget everything (for tests). */
export function resetAutomaton(erase = false): void {
  finds = null;
  if (erase) try { storage().removeItem(KEY); } catch { /* nothing to erase */ }
}
