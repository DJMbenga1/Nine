import { tellMystery } from './achievements';
import { copyFinds } from './copyists';
import { bellFinds } from './fourthBell';
import { boardOf, oppositeMill } from './game/board';
import { isBoardAvailable } from './game/boards';
import { playOut, playStep, reach, setOut, type Play, type Setting, type Step } from './game/disputes';
import { challengeFor, markedBy } from './game/game';
import type { BoardId, GameState } from './game/types';
import { changedElsewhere, keepStored, storage } from './storage';

/**
 * The Other Practitioner, the fifth of the Great Mysteries. Small white strokes turn up beside the
 * Afflictions, one groove farther on each Measure. On the back of the closing record they are somebody
 * else's stones, seen from the far side of the board. Then the letters start to come up the stair, each a
 * position with an action to leave for the writer. Nothing here changes how an Attempt plays.
 */

const KEY = 'ninefold-other-practitioner-v1';

/* ───────────── the strokes ───────────── */

/** They wait for the room downstairs and for the copyists' ink: without those the letters could not be answered or known. */
export const strokesShow = (): boolean => bellFinds().open && copyFinds().matched;

export const STROKES = 9;
let walked: { key: string; points: number[] } | null = null;

/**
 * Where the strokes fall in an Attempt, one to a Measure: along a line from end to end, then along another
 * that starts where it stopped. Every step is one groove, and the third, fifth, seventh and ninth close a
 * line. The first is beside one of Measure I's own marks wherever such a line ends on one.
 */
export function strokeWalk(state: Pick<GameState, 'seed' | 'boardId'> & GameState): readonly number[] {
  const key = `${state.seed}/${state.boardId}`;
  if (walked?.key === key) return walked.points;
  const { mills } = boardOf(state.boardId);
  const marked = markedBy(challengeFor(state, 1)).points;
  let both = mills.flatMap(([a, b, c]) => [[a, b, c], [c, b, a]]);
  // Only lines that lead on to another without turning back, however far the walk goes.
  const leads = (line: readonly number[]) => both.some((next) => next[0] === line[2] && next[1] !== line[1]);
  while (!both.every(leads)) both = both.filter(leads);
  const onMark = both.filter(([a]) => marked.includes(a));
  const starts = onMark.length ? onMark : both;
  let at = state.seed >>> 0;
  const pick = <T>(from: readonly T[]): T => from[(at = (Math.imul(at, 1664525) + 1013904223) >>> 0) % from.length];
  let points = [...pick(starts)];
  while (points.length < STROKES) {
    const end = points[points.length - 1];
    const used = (line: readonly number[]) => line.slice(1).filter((point) => points.includes(point)).length;
    const on = both.filter(([a, b]) => a === end && b !== points[points.length - 2]);
    const best = Math.min(...on.map(used));
    points = [...points, ...pick(on.filter((line) => used(line) === best)).slice(1)];
  }
  walked = { key, points };
  return points;
}

/** The strokes seen so far in this Attempt, the latest last. */
export function strokesOf(state: GameState | null): number[] {
  if (!state || state.lesson || !strokesShow() || !state.challenge?.enabled) return [];
  return strokeWalk(state).slice(0, Math.max(1, Math.min(STROKES, state.round)));
}

/** How many it takes before they say anything. */
export const ENOUGH = 3;

/* ───────────── the letters ───────────── */

export interface Letter {
  /** What it asks, in blue pencil. `~~so~~` is struck out. */
  ask: string;
  /** Underneath. */
  under: string;
  set: Setting;
  /** What the writer holds. */
  theirs: readonly string[];
  /** Whether this answer, given to what the player left, is the one that was asked for. */
  good: (steps: readonly Step[], reply: Step) => boolean;
  /** Said when the page comes back. */
  thanks: string;
  /** Said when nothing could be done with it. */
  sorry: string;
}

const made = (steps: readonly Step[]) => steps.some((step) => step.lines.length > 0);
/** The writer put back a line that had already been standing. */
const mends = (set: Setting, reply: Step) => {
  const { mills } = boardOf(set.board ?? 'classic');
  return reply.lines.some((id) => (set.scored ?? []).some((line) => line.every((point) => mills[id].includes(point))));
};

const middle: Setting = {
  board: 'labyrinth', at: { 9: 'blue', 17: 'blue', 25: 'blue', 26: 'red', 27: 'red', 3: 'green', 13: 'green' }, hand: ['red'], actions: 1,
  scored: [[9, 17, 25]],
};
const mended: Setting = {
  board: 'ascetic', at: { 2: 'blue', 3: 'blue', 4: 'blue', 8: 'red', 9: 'red', 6: 'green' }, hand: ['green'], actions: 3, scored: [[2, 3, 4]],
};

export const LETTERS: readonly Letter[] = [
  {
    ask: 'One mill apiece, if you please.',
    under: 'I have one blue stone left. You have one red.',
    set: { board: 'weaver', at: { 0: 'red', 1: 'red', 10: 'red', 18: 'red', 20: 'red', 22: 'red', 3: 'blue', 4: 'blue' }, hand: ['red'], actions: 1 },
    theirs: ['blue'],
    good: (steps, reply) => made(steps) && reply.lines.length > 0,
    thanks: 'Thank you.',
    sorry: 'You had yours. There was nowhere left for mine.',
  },
  {
    ask: 'Leave me a Restoration.',
    under: 'My hand is empty, so it will have to be a slide. You need not use everything you are given.',
    set: mended,
    theirs: [],
    good: (_, reply) => mends(mended, reply),
    thanks: 'There. It is always nicer the second time. ~~I had~~ We had a teacher who said so.',
    sorry: 'Everything was in its place when it reached me, or too far from it. I need something to put back.',
  },
  {
    ask: 'Two at once, I think. You have the place for it.',
    under: 'I have one blue stone. I should like it to finish two lines.',
    set: { board: 'nexus', at: { 17: 'blue', 19: 'blue', 23: 'blue', 20: 'red', 3: 'green', 7: 'green' }, hand: ['blue'], actions: 1 },
    theirs: ['blue'],
    good: (_, reply) => reply.lines.length > 1,
    thanks: 'Did you hear it? ~~You must have~~ I heard it from here.',
    sorry: 'I looked for the second line and could only find one.',
  },
  {
    ask: 'Finish one, and I will finish the one across from it.',
    under: 'I have a blue stone. I would like them to face each other.',
    set: { board: 'fractured', at: { 0: 'red', 1: 'red', 8: 'red 30', 9: 'red 30', 4: 'blue', 5: 'blue' }, hand: ['red 30'], actions: 1 },
    theirs: ['blue'],
    good: (_, reply) => {
      const board = boardOf('fractured');
      return reply.lines.some((id) => {
        const across = oppositeMill(board, id);
        return across !== undefined && reply.before.completedMills.includes(across);
      });
    },
    thanks: 'It is the same from both sides. ~~Nobody~~ I had not seen one from this side for some time.',
    sorry: 'I looked straight across and there was nothing opposite.',
  },
  {
    ask: 'Leave me the middle one. I am fond of it.',
    under: 'You will see something else you could do. I would rather you did not, just this once.',
    set: middle,
    theirs: [],
    good: (_, reply) => mends(middle, reply) && reply.play.to === 17,
    thanks: 'Thank you. I know that was not the best move on the board.',
    sorry: 'It was the middle one I asked for. I am sorry to be particular.',
  },
];

/** The writer's answer to a page: the one that was asked for, or whatever they can do with it, or nothing. */
export function answerTo(index: number, plays: readonly Play[]): { steps: Step[]; reply: Step | null; good: boolean } {
  const letter = LETTERS[index];
  const line = playOut(letter.set, plays);
  const steps = line?.steps ?? [];
  const end = steps.length ? steps[steps.length - 1].result.state : setOut(letter.set);
  const theirs = setOut({ ...letter.set, at: {}, scored: [], hand: letter.theirs }).hand.map((stone, i) => ({ ...stone, id: `theirs-${i}` }));
  const state: GameState = { ...end, phase: 'playing', hand: theirs, actions: 1 };
  const tries: Step[] = [];
  const attempt = (play: Play) => {
    const step = playStep(state, play);
    if (step) tries.push(step);
  };
  theirs.forEach((_, place) => reach(state, { hand: place }).forEach((to) => attempt({ place, to })));
  state.board.forEach((stone, from) => { if (stone) reach(state, { at: from }).forEach((to) => attempt({ from, to })); });
  const good = line ? tries.find((step) => letter.good(steps, step)) : undefined;
  // Without that, a mill if there is one to be had.
  const reply = good ?? tries.filter((step) => step.lines.length).sort((a, b) => (b.points > a.points ? 1 : b.points < a.points ? -1 : 0))[0] ?? null;
  return { steps, reply, good: !!good };
}

/* ───────────── what has passed between them ───────────── */

export interface PractitionerFinds {
  /** The closing record has been turned over with enough strokes on it, and this is what was there. */
  record: { board: BoardId; points: number[] } | null;
  /** The letters that were answered as asked, each with the actions left on it. */
  answered: Play[][];
  /** A page on its way, and the visit it went on. */
  sent: { visit: number; plays: Play[] } | null;
  /** The last page came back with nothing done as asked. */
  missed: Play[] | null;
  /** The chair has been taken. */
  open: boolean;
}

let finds: PractitionerFinds | null = null;
const fresh = (): PractitionerFinds => ({ record: null, answered: [], sent: null, missed: null, open: false });

const whole = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;
function plays(value: unknown): Play[] | null {
  if (!Array.isArray(value) || value.length > 9) return null;
  const out: Play[] = [];
  for (const play of value) {
    if (play && whole(play.place) && whole(play.to)) out.push({ place: play.place, to: play.to });
    else if (play && whole(play.from) && whole(play.to)) out.push({ from: play.from, to: play.to });
    else return null;
  }
  return out;
}

export function practitionerFinds(): Readonly<PractitionerFinds> {
  if (!changedElsewhere(KEY) && finds) return finds;
  finds = fresh();
  try {
    const saved = JSON.parse(storage().getItem(KEY) ?? 'null');
    if (saved && typeof saved === 'object') {
      const answered: Play[][] = [];
      for (const [i, page] of (Array.isArray(saved.answered) ? saved.answered.slice(0, LETTERS.length) : []).entries()) {
        const kept = plays(page);
        if (!kept || !answerTo(i, kept).good) break;
        answered.push(kept);
      }
      const { record, sent } = saved;
      const seen = record && isBoardAvailable(record.board, true) && Array.isArray(record.points) && record.points.length >= ENOUGH
        && record.points.length <= STROKES && record.points.every((point: unknown) => whole(point) && point < boardOf(record.board).points.length);
      const away = sent && whole(sent.visit) ? plays(sent.plays) : null;
      const done = answered.length === LETTERS.length;
      finds = {
        record: seen ? { board: record.board, points: [...record.points] } : answered.length ? { board: 'classic', points: [0, 1, 2] } : null,
        answered,
        sent: away && !done ? { visit: sent.visit, plays: away } : null,
        missed: done ? null : plays(saved.missed),
        open: done && saved.open === true,
      };
    }
  } catch { /* Without storage it lasts while the game is open. */ }
  return finds;
}

function keep(change: Partial<PractitionerFinds>): void {
  finds = { ...practitionerFinds(), ...change };
  try { keepStored(KEY, JSON.stringify(finds)); } catch { /* As above. */ }
}

/** The closing record has been turned over. Three strokes make the first line; fewer say nothing yet. */
export function turnRecord(board: BoardId, points: readonly number[]): void {
  if (points.length < ENOUGH || practitionerFinds().record) return;
  keep({ record: { board, points: [...points] } });
}

export type Counter = 'bare' | 'letter' | 'away' | 'back' | 'chair' | 'open';

/** What is on the other counter. A page is answered by the next time the player comes down, never later. */
export function counterState(visit = bellFinds().visits): Counter {
  const { record, answered, sent, open } = practitionerFinds();
  if (open) return 'open';
  if (!record) return 'bare';
  if (sent) return visit > sent.visit ? 'back' : 'away';
  return answered.length === LETTERS.length ? 'chair' : 'letter';
}

/** Push the page across the counter. */
export function sendPage(played: readonly Play[], visit = bellFinds().visits): boolean {
  if (counterState(visit) !== 'letter') return false;
  keep({ sent: { visit, plays: [...played] }, missed: null });
  return true;
}

/** Take up what has come back. True when it was answered as asked. */
export function takeReply(visit = bellFinds().visits): boolean {
  const { sent, answered } = practitionerFinds();
  if (!sent || counterState(visit) !== 'back') return false;
  const { good } = answerTo(answered.length, sent.plays);
  keep(good ? { sent: null, missed: null, answered: [...answered, sent.plays] } : { sent: null, missed: sent.plays });
  return good;
}

/** Sit down. */
export function takeChair(): boolean {
  if (counterState() !== 'chair') return false;
  keep({ open: true });
  tellMystery('OTHER_PRACTITIONER');
  return true;
}

/** For tests: read storage again, or forget everything. */
export function resetPractitioner(all = false): void {
  finds = null;
  walked = null;
  if (all) try { storage().removeItem(KEY); } catch { /* Nothing was kept. */ }
}
