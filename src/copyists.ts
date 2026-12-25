import { tellMystery } from './achievements';
import { MILLS } from './game/board';
import { DISPUTES, type Author, type Dispute } from './game/disputeList';
import { playOut, setOut, type Play, type Setting, type Step } from './game/disputes';
import type { Color, FormationId, GameState } from './game/types';
import { changedElsewhere, keepStored, storage } from './storage';

/**
 * The Three Copyists, second of the Great Mysteries (docs/great-mysteries.md). Three hands wrote in the
 * Codex's margins: brown, red and blue pencil. Each left a small mark of its own beside what it cared
 * for. Match two of them and the quill in the study takes that ink; read each hand alone, lay their
 * pages over one another, and the position they fell out over can be played.
 *
 * What has been found is kept for good, apart from any Attempt. Nothing here waits or can be missed.
 */

export const HANDS: readonly Author[] = ['a', 'b', 'c'];
export type Ink = Author | 'all';
export const HAND: Record<Author, { name: string; ink: string; mark: string; cares: string }> = {
  a: { name: 'The Geometer', ink: 'brown', mark: 'square', cares: 'Where each stone stands.' },
  b: { name: 'The Alchemist', ink: 'red', mark: 'circle', cares: 'What each stone is.' },
  c: { name: 'The Blue Pencil', ink: 'blue', mark: 'arrow', cares: 'What happened just before.' },
};

/* ───────────── the marks in the Codex ───────────── */

/** Where the marks are, as `chapter/entry`. Brown's are beside places, red's beside natures, blue's beside things that happen. */
export const MARKS: Record<Author, readonly string[]> = {
  a: ['terms/Point', 'terms/Line', 'terms/Ring', 'terms/Groove', 'terms/Neighboring points', 'terms/Mill', 'formations/Bridge', 'formations/Reflection', 'afflictions/Sealed Point'],
  b: ['stones/Crown', 'stones/Ember', 'stones/Eternal', 'stones/Gold', 'stones/Mirror', 'stones/Moonstone', 'stones/Void', 'formations/Spectrum', 'terms/Color'],
  c: ['terms/Slide', 'terms/Place', 'terms/Break', 'terms/Form again', 'terms/Score again', 'formations/Exchange', 'formations/Restoration', 'stones/Phantom', 'auspices/Tide'],
};

const markAt = new Map(HANDS.flatMap((hand) => MARKS[hand].map((at) => [at, hand] as const)));
export const markOn = (at: string): Author | undefined => markAt.get(at);

/* ───────────── the nine propositions ───────────── */

export interface Proposition {
  /** Its number in the Geometer's order, which is the book's. */
  n: number;
  stones: Readonly<Record<number, Color>>;
  /** The stone that has just arrived, and the point it came from: null when it came from the hand. */
  from: number | null;
  to: number;
  name: FormationId;
  said: readonly { hand: Author; text: string }[];
}

const points = (color: Color, ...at: number[]) => Object.fromEntries(at.map((point) => [point, color]));

export const PROPOSITIONS: readonly Proposition[] = [
  { n: 1, stones: { ...points('green', 0, 6, 7), ...points('blue', 10), ...points('red', 13) }, from: 5, to: 6, name: 'simple',
    said: [{ hand: 'a', text: 'Three stones on one line.' }, { hand: 'b', text: 'Everybody starts somewhere.' }] },
  { n: 2, stones: { ...points('red', 7, 15, 16, 22, 23), ...points('blue', 19) }, from: 0, to: 7, name: 'linked',
    said: [{ hand: 'a', text: 'They share one stone.' }, { hand: 'b', text: 'After that they share everything.' }] },
  { n: 3, stones: points('blue', 0, 1, 2, 9, 16, 17, 18), from: 10, to: 9, name: 'bridge',
    said: [{ hand: 'a', text: 'It is right. I drew it upside down.' }, { hand: 'c', text: 'Thank you.' }] },
  { n: 4, stones: { ...points('green', 18, 19, 20, 21, 22), ...points('red', 8) }, from: null, to: 20, name: 'double',
    said: [{ hand: 'a', text: 'One stone, two lines.' }, { hand: 'c', text: 'Put down, not pushed. There was no road left into that corner.' }] },
  { n: 5, stones: { ...points('green', 12, 13, 14, 20, 22), ...points('blue', 2) }, from: 21, to: 13, name: 'exchange',
    said: [{ hand: 'a', text: 'An Exchange.' }, { hand: 'b', text: 'Agreed.' }, { hand: 'c', text: 'Neither of you asked what came before it.' }] },
  { n: 6, stones: points('blue', 0, 2, 8, 9, 10), from: 1, to: 9, name: 'exchange',
    said: [{ hand: 'a', text: 'An Exchange.' }, { hand: 'b', text: 'A Restoration.' }] },
  { n: 7, stones: { ...points('blue', 0, 6, 7), ...points('red', 10, 11, 12), ...points('green', 16, 22, 23) }, from: 9, to: 10, name: 'spectrum',
    said: [{ hand: 'b', text: 'All three colors, and nobody arguing.' }, { hand: 'a', text: 'I noticed that too.' }] },
  { n: 8, stones: { ...points('red', 16, 17, 18, 20, 21, 22), ...points('green', 11) }, from: 9, to: 17, name: 'reflection',
    said: [{ hand: 'a', text: 'It is the same on both sides.' }, { hand: 'b', text: 'Ask the stones. They know which side they are on.' }] },
  { n: 9, stones: points('blue', 0, 1, 2, 3, 4, 5, 6, 7), from: 9, to: 1, name: 'perfect-ring',
    said: [{ hand: 'c', text: 'The last one came up from the middle.' }, { hand: 'a', text: 'Eight stones. I could find nothing to correct.' }] },
];

/** The order each copyist left their nine pages in. Only the Geometer numbered them. */
export const PAGES: Record<Author, readonly number[]> = {
  a: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  b: [4, 7, 1, 6, 9, 2, 8, 3, 5],
  c: [6, 3, 9, 5, 1, 8, 2, 7, 4],
};

/** The Geometer's third page was drawn upside down. */
export const DRAWN_TURNED = 3;
/** A point after the page is turned half round. */
export const halfTurn = (point: number) => (point & ~7) + ((point + 4) & 7);

export interface Laid { a: number; b: number; c: number; turned: boolean }

/** Where the Geometer's rings fall on the table. */
export function rings(n: number, turned: boolean): number[] {
  const at = Object.keys(PROPOSITIONS[n - 1].stones).map(Number);
  return (n === DRAWN_TURNED) !== turned ? at.map(halfTurn) : at;
}

/** Whether the three pages make one position: a color in every ring, and an arrow that ends in a new mill. */
export function agree({ a, b, c, turned }: Laid): Proposition | null {
  const { stones } = PROPOSITIONS[b - 1];
  const where = new Set(rings(a, turned));
  if (where.size !== Object.keys(stones).length || !Object.keys(stones).every((point) => where.has(Number(point)))) return null;
  const { from, to, stones: theirs } = PROPOSITIONS[c - 1];
  if (stones[to] !== theirs[to] || (from !== null && stones[from])) return null;
  if (!MILLS.some((mill) => mill.includes(to) && mill.every((point) => stones[point] === stones[to]))) return null;
  return PROPOSITIONS[b - 1];
}

/* ───────────── Prop. VI ───────────── */

export const QUARREL: Setting = { at: { 0: 'blue', 1: 'blue', 8: 'blue', 10: 'blue' }, hand: ['blue'], actions: 99 };
const PICTURE = Object.keys(PROPOSITIONS[5].stones).map(Number).join();
const occupied = (state: GameState) => state.board.flatMap((stone, i) => (stone ? [i] : [])).join();

/** Which of the two words this line of play has earned for the position on the slip. */
export function wordsEarned(steps: readonly Step[]): { exchange: boolean; restoration: boolean } {
  const names = new Set(steps.filter((step) => 'from' in step.play && step.play.from === 1 && step.play.to === 9 && occupied(step.result.state) === PICTURE).flatMap((step) => step.names));
  return { exchange: names.has('exchange'), restoration: names.has('restoration') };
}

export const DEFAULT_LINE = 'You were both right. Look at what came before.';

/* ───────────── what has been found ───────────── */

export interface CopyFinds {
  /** Two marks of one hand were matched, and the quill has taken their ink. */
  matched: boolean;
  /** The quill has been touched since. */
  dipped: boolean;
  ink: Ink;
  /** Hands read alone. */
  read: Author[];
  /** Propositions laid together, by number. */
  laid: number[];
  /** Both words of Prop. VI are ticked. */
  settled: boolean;
  /** The line written under the quarrel, in black. */
  line: string;
  /** The pages have their cover. */
  bound: boolean;
  /** The fourth name on the title page. */
  name: string;
  /** Notes in the fourth hand, by `chapter/entry`. */
  notes: Record<string, string>;
  /** Settled disputes, each with the actions that settled it. */
  disputes: Record<string, Play[]>;
  /** What was written on the twenty-eighth page. */
  last: string;
}

const KEY = 'ninefold-three-copyists-v1';
const fresh = (): CopyFinds => ({ matched: false, dipped: false, ink: 'all', read: [], laid: [], settled: false, line: '', bound: false, name: '', notes: {}, disputes: {}, last: '' });
export const LIMITS = { line: 120, name: 32, note: 140, last: 600 };

let finds: CopyFinds | null = null;
/** The mark pressed first, waiting for its match. Only while the game is open. */
let first: string | null = null;

const text = (value: unknown, limit: number) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, limit) : '');
const page = (value: unknown, limit: number) => (typeof value === 'string' ? value.trim().slice(0, limit) : '');

function answers(saved: unknown): Record<string, Play[]> {
  const out: Record<string, Play[]> = {};
  if (!saved || typeof saved !== 'object') return out;
  for (const dispute of DISPUTES) {
    const plays = (saved as Record<string, unknown>)[dispute.id];
    // An answer is kept only while the rules still agree with it.
    if (Array.isArray(plays) && plays.every((play) => play && typeof play === 'object') && settles(dispute, plays as Play[])) out[dispute.id] = plays as Play[];
  }
  return out;
}

export function settles(dispute: Dispute, plays: readonly Play[]): boolean {
  if (!plays.length || plays.length > dispute.set.actions) return false;
  const line = playOut(dispute.set, plays);
  return !!line && dispute.done(line.steps, line.start);
}

export function copyFinds(): Readonly<CopyFinds> {
  if (!changedElsewhere(KEY) && finds) return finds;
  finds = fresh();
  try {
    const saved = JSON.parse(storage().getItem(KEY) ?? 'null');
    if (saved && typeof saved === 'object') {
      const bound = saved.bound === true;
      const settled = bound || saved.settled === true;
      const matched = settled || saved.matched === true;
      finds = {
        matched,
        dipped: matched && saved.dipped === true,
        ink: matched && HANDS.includes(saved.ink) ? saved.ink : 'all',
        read: settled ? [...HANDS] : HANDS.filter((hand) => Array.isArray(saved.read) && saved.read.includes(hand)),
        laid: PROPOSITIONS.map(({ n }) => n).filter((n) => (Array.isArray(saved.laid) && saved.laid.includes(n)) || (settled && n === 6)),
        settled,
        line: text(saved.line, LIMITS.line) || (bound ? DEFAULT_LINE : ''),
        bound,
        name: text(saved.name, LIMITS.name),
        notes: Object.fromEntries(Object.entries(saved.notes && typeof saved.notes === 'object' ? saved.notes : {})
          .map(([at, note]) => [at, text(note, LIMITS.note)]).filter(([, note]) => note)),
        disputes: bound ? answers(saved.disputes) : {},
        last: page(saved.last, LIMITS.last),
      };
    }
  } catch { /* Without storage the finds last while the game is open. */ }
  return finds;
}

function keep(change: Partial<CopyFinds>): void {
  finds = { ...copyFinds(), ...change };
  try {
    keepStored(KEY, JSON.stringify(finds));
  } catch { /* As above. */ }
}

/** Press a mark in the Codex. */
export function pressMark(at: string): 'first' | 'same' | 'other' | 'match' {
  const hand = markOn(at);
  const before = first;
  first = at;
  if (!before || !hand) return 'first';
  if (before === at) return 'same';
  if (markOn(before) !== hand) return 'other';
  first = null;
  if (!copyFinds().matched) keep({ matched: true });
  return 'match';
}
export const pressed = () => first;

/** Touch the quill: brown, red, blue, and black, in which every hand can be read. */
export function dipQuill(): Ink | null {
  const { matched, dipped, ink } = copyFinds();
  if (!matched) return null;
  const order: Ink[] = ['a', 'b', 'c', 'all'];
  const next = dipped ? order[(order.indexOf(ink) + 1) % order.length] : 'a';
  keep({ dipped: true, ink: next });
  return next;
}

export function readHand(hand: Author): void {
  if (!copyFinds().read.includes(hand)) keep({ read: HANDS.filter((id) => id === hand || copyFinds().read.includes(id)) });
}
export const canLay = () => copyFinds().read.length === HANDS.length;

export function layPages(laid: Laid): Proposition | null {
  const found = canLay() ? agree(laid) : null;
  if (found && !copyFinds().laid.includes(found.n)) keep({ laid: [...copyFinds().laid, found.n].sort((a, b) => a - b) });
  return found;
}

/** `words` are those already ticked on the page, which stay ticked when the position is set out again. */
export function settleQuarrel(steps: readonly Step[], words = wordsEarned(steps)): boolean {
  const { exchange, restoration } = words;
  if (!exchange || !restoration || !copyFinds().laid.includes(6)) return false;
  if (!copyFinds().settled) keep({ settled: true, ink: 'all' });
  return true;
}

export function writeLine(words: string): void {
  if (copyFinds().settled) keep({ line: text(words, LIMITS.line) || DEFAULT_LINE });
}
export function bindPages(name: string): void {
  if (copyFinds().line) keep({ bound: true, name: text(name, LIMITS.name), ink: 'all' });
  tellMystery('THREE_COPYISTS', copyFinds().bound);
}
export function writeNote(at: string, words: string): void {
  if (!copyFinds().line) return;
  const { [at]: _, ...rest } = copyFinds().notes;
  const note = text(words, LIMITS.note);
  keep({ notes: note ? { ...rest, [at]: note } : rest });
}
export function settleDispute(dispute: Dispute, plays: readonly Play[]): boolean {
  if (!copyFinds().bound || !settles(dispute, plays)) return false;
  keep({ disputes: { ...copyFinds().disputes, [dispute.id]: plays.map((play) => ({ ...play })) } });
  tellMystery('DISPUTES', allSettled());
  return true;
}
export const allSettled = () => DISPUTES.every((dispute) => copyFinds().disputes[dispute.id]);
export function writeLast(words: string): void {
  if (allSettled()) keep({ last: page(words, LIMITS.last) });
}

/** For tests: read storage again. */
export function resetCopyists(): void {
  finds = null;
  first = null;
}

export const quarrelStart = () => setOut(QUARREL);
