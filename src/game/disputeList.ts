import type { Setting, Step } from './disputes';
import type { FormationId, GameState, Stone } from './types';

/**
 * The twenty-seven problems of The Book of Disputes, nine to each copyist. Every one has been solved by
 * exhaustive search on the game's own scorer: it can be done in the actions given, and in no fewer
 * (tests/disputes.test.ts keeps the answers).
 */

export type Author = 'a' | 'b' | 'c';

export interface Dispute {
  id: string;
  author: Author;
  name: string;
  /** What has to happen, in the words of the rules. */
  ask: string;
  /** What the copyists had to say about it. */
  note: string;
  set: Setting;
  done: (steps: readonly Step[], start: GameState) => boolean;
}

/* ───────────── what can be asked of a line of play ───────────── */

const last = (steps: readonly Step[]) => steps[steps.length - 1];
const now = (steps: readonly Step[]): GameState => last(steps).result.state;
/** The last action was called this. */
const calls = (name: FormationId) => (steps: readonly Step[]) => last(steps).names.includes(name);
const face = (state: GameState) => state.board.map((stone) => stone?.id ?? '').join();
const total = (steps: readonly Step[]) => steps.reduce((sum, step) => sum + step.points, 0n);
const atLeast = (points: number) => (steps: readonly Step[]) => total(steps) >= BigInt(points);
const stoneOn = (state: GameState, id: string): Stone | undefined => state.board.find((stone) => stone?.id === id) ?? undefined;
const parts = (step: Step) => (step.result.score?.mills ?? []).flatMap((mill) => mill.parts);
/** The names a single line has scored under. */
function namesOf(steps: readonly Step[]): Map<number, Set<FormationId>> {
  const out = new Map<number, Set<FormationId>>();
  for (const step of steps) for (const mill of step.result.score?.mills ?? []) {
    out.set(mill.millId, (out.get(mill.millId) ?? new Set()).add(mill.formation));
  }
  return out;
}

export const DISPUTES: readonly Dispute[] = [
  /* ───────────── the Geometer: where the stones stand ───────────── */
  {
    id: 'a1', author: 'a', name: 'The Loan',
    ask: 'Score an Exchange.',
    note: 'The line above pays for the line below.',
    set: { at: { 0: 'blue', 1: 'blue', 2: 'blue', 8: 'blue', 3: 'red', 15: 'red' }, hand: ['blue'], actions: 2 },
    done: calls('exchange'),
  },
  {
    id: 'a2', author: 'a', name: 'The Keystone Last',
    ask: 'Score a Bridge.',
    note: 'I drew the middle stone first. It was the wrong stone to draw first.',
    set: { at: { 0: 'blue', 1: 'blue', 2: 'blue', 16: 'blue', 17: 'blue' }, hand: ['blue', 'blue'], actions: 2 },
    done: calls('bridge'),
  },
  {
    id: 'a3', author: 'a', name: 'A Corner Has Three Roads',
    ask: 'On The Weaver, score a Double Mill.',
    note: 'On the old board a slide cannot do this. I tried for a winter.',
    set: { board: 'weaver', at: { 1: 'blue', 2: 'blue', 6: 'blue', 7: 'blue', 16: 'blue', 8: 'red', 9: 'red' }, actions: 3 },
    done: calls('double'),
  },
  {
    id: 'a4', author: 'a', name: 'Eight Are Enough',
    ask: 'Score a Perfect Ring. All eight stones are already on the board.',
    note: 'The ring is open at a corner, and the last stone is not near a corner.',
    set: { at: { 1: 'blue', 2: 'blue', 3: 'blue', 4: 'blue', 5: 'blue', 6: 'blue', 7: 'blue', 17: 'blue' }, actions: 3 },
    done: calls('perfect-ring'),
  },
  {
    id: 'a5', author: 'a', name: 'Across the Middle',
    ask: 'Score a Reflection.',
    note: 'The short way is shut. Red was there before me.',
    set: { at: { 0: 'blue', 1: 'blue', 2: 'blue', 4: 'blue', 5: 'blue', 15: 'blue', 7: 'red', 8: 'red' }, actions: 4 },
    done: calls('reflection'),
  },
  {
    id: 'a6', author: 'a', name: 'After You',
    ask: 'Score a Spectrum.',
    note: 'Each of them is standing where the next one needs to be.',
    set: { at: { 0: 'red', 1: 'red', 3: 'red', 11: 'blue', 19: 'blue', 4: 'blue', 5: 'green', 6: 'green' }, hand: ['green'], actions: 3 },
    done: calls('spectrum'),
  },
  {
    id: 'a7', author: 'a', name: 'Everything Put Back',
    ask: 'Score on three different lines. End with every stone on the point where it began.',
    note: 'A tidy table is not a table where nothing happened.',
    set: { at: { 0: 'blue', 1: 'blue', 2: 'blue', 8: 'blue', 10: 'blue', 11: 'blue', 19: 'blue', 7: 'red' }, actions: 4 },
    done: (steps, start) => face(now(steps)) === face(start) && namesOf(steps).size >= 3,
  },
  {
    id: 'a8', author: 'a', name: 'Both Ways Through',
    ask: 'On The Nexus, score both lines through the center.',
    note: 'One stone stands in the middle. The others have to come to it.',
    set: { board: 'nexus', at: { 17: 'blue', 21: 'blue', 23: 'blue', 11: 'blue', 9: 'blue', 20: 'red' }, actions: 3 },
    done: (steps) => [16, 17].every((line) => namesOf(steps).has(line)),
  },
  {
    id: 'a9', author: 'a', name: 'Seven Stones',
    ask: 'Have three mills standing at once.',
    note: 'Nine stones would be easy. I had seven.',
    set: { at: { 0: 'blue', 1: 'blue', 2: 'blue', 8: 'blue', 17: 'blue', 5: 'blue', 15: 'blue' }, actions: 3 },
    done: (steps) => now(steps).completedMills.length >= 3,
  },

  /* ───────────── the Alchemist: what the stones are ───────────── */
  {
    id: 'b1', author: 'b', name: 'Five Times Round',
    ask: 'Make the Pearl score five times in one action.',
    note: 'It takes four friends who never tire.',
    set: { at: { 0: 'blue eternal', 1: 'blue eternal', 9: 'blue eternal', 16: 'blue eternal', 8: 'red' }, hand: ['blue pearl'], actions: 2 },
    done: (steps) => parts(last(steps)).filter((part) => part.stoneId === 'hand-0').length >= 5,
  },
  {
    id: 'b2', author: 'b', name: 'A Crown by Moonlight',
    ask: 'Score a mill ×8.',
    note: 'It wants to be walked before it will shine.',
    set: { at: { 1: 'red crown', 9: 'red', 17: 'red', 0: 'red moonstone', 3: 'red', 4: 'blue', 7: 'blue' }, actions: 3 },
    done: (steps) => (last(steps).result.score?.mills ?? []).some((mill) => mill.factor >= 8),
  },
  {
    id: 'b3', author: 'b', name: 'With Itself',
    ask: 'Form a mill out of one stone.',
    note: 'All three were the same stone. ~~Impossible.~~ I counted again.',
    set: { at: { 10: 'green phantom', 3: 'red', 11: 'red' }, actions: 2 },
    done: (steps) => (last(steps).result.score?.mills ?? []).length > 0,
  },
  {
    id: 'b4', author: 'b', name: 'Two at a Swap',
    ask: 'Score a Double Mill.',
    note: 'It pushed in twice, and everybody was better off.',
    set: { at: { 17: 'red trickster', 9: 'green', 1: 'blue', 8: 'blue', 10: 'blue', 0: 'red', 2: 'red' }, actions: 2 },
    done: calls('double'),
  },
  {
    id: 'b5', author: 'b', name: 'A Good Appetite',
    ask: 'Raise the Eclipse to 70 base value.',
    note: 'Do not let it sit down between courses.',
    set: { at: { 0: 'blue', 1: 'blue', 11: 'blue', 19: 'blue', 5: 'blue', 6: 'blue' }, hand: ['blue eclipse'], actions: 3 },
    done: (steps) => (stoneOn(now(steps), 'hand-0')?.baseValue ?? 0) >= 70,
  },
  {
    id: 'b6', author: 'b', name: 'Where the Crown Sits',
    ask: 'Score 350 points in all.',
    note: 'I put the Crown down last. That was the whole secret.',
    set: { at: { 0: 'red', 9: 'red', 17: 'red', 7: 'red' }, hand: ['red crown', 'red opal'], actions: 3 },
    done: atLeast(350),
  },
  {
    id: 'b7', author: 'b', name: 'Only One Void',
    ask: 'Score 245 points in all.',
    note: 'Two of them on one line sulk. Give each its own.',
    set: { at: { 0: 'red', 7: 'red', 1: 'red void' }, hand: ['red void', 'red'], actions: 2 },
    done: atLeast(245),
  },
  {
    id: 'b8', author: 'b', name: 'What the Mirror Saw',
    ask: 'Score 140 points in all.',
    note: 'It looks at whoever stands before it. Give it somebody worth copying.',
    set: { at: { 0: 'green pearl 40', 5: 'green', 11: 'green void', 12: 'green' }, hand: ['green mirror', 'green'], actions: 3 },
    done: atLeast(140),
  },
  {
    id: 'b9', author: 'b', name: 'Three Letters',
    ask: 'Score 270 points in all.',
    note: 'The Lapis wants room. The Opal wants company. ~~Choose.~~ Do not choose.',
    set: { at: { 0: 'blue 30', 4: 'blue', 9: 'blue' }, hand: ['blue quartz', 'blue opal', 'blue lapis'], actions: 3 },
    done: atLeast(270),
  },

  /* ───────────── the Blue Pencil: what happened just before ───────────── */
  {
    id: 'c1', author: 'c', name: 'Not That One',
    ask: 'Score a Restoration without moving the stone that first completed the line.',
    note: 'He always moves the stone he has just put down. There are two others.',
    set: { at: { 0: 'blue', 1: 'blue', 3: 'red', 7: 'red' }, hand: ['blue'], actions: 3 },
    done: (steps) => calls('restoration')(steps) && steps.length > 2
      && (steps.find((step) => step.names.length)?.result.motion?.stoneId ?? '') !== last(steps).result.motion?.stoneId,
  },
  {
    id: 'c2', author: 'c', name: 'Three Names for One Line',
    ask: 'Score one line under three different names.',
    note: 'They argued about what to call it. I asked them when they had been looking.',
    set: { at: { 0: 'blue', 1: 'blue', 4: 'blue' }, hand: ['blue', 'blue'], actions: 5 },
    done: (steps) => [...namesOf(steps).values()].some((names) => names.size >= 3),
  },
  {
    id: 'c3', author: 'c', name: 'No Idle Hands',
    ask: 'Score with every one of your four actions. No two may be called by the same name.',
    note: 'I could not find a fifth word.',
    set: { at: { 0: 'blue', 1: 'blue', 8: 'blue', 10: 'blue', 17: 'blue' }, hand: ['blue', 'blue'], actions: 4 },
    done: (steps) => steps.length === 4 && steps.every((step) => step.names.length === 1) && new Set(steps.flatMap((step) => step.names)).size === 4,
  },
  {
    id: 'c4', author: 'c', name: 'To the Point',
    ask: 'Score exactly 105 points.',
    note: 'More is not better. More is only more.',
    set: { at: { 0: 'red', 1: 'red', 8: 'red', 10: 'red' }, hand: ['red'], actions: 4 },
    done: (steps) => total(steps) === 105n,
  },
  {
    id: 'c5', author: 'c', name: 'In This Order',
    ask: 'Score a Simple Mill, then a Linked Mill, then a Restoration, then an Exchange.',
    note: 'The words are the instructions.',
    set: { at: { 0: 'green', 1: 'green', 9: 'green', 15: 'green', 23: 'green' }, hand: ['green', 'green'], actions: 5 },
    done: (steps) => steps.flatMap((step) => step.names).join() === 'simple,linked,restoration,exchange',
  },
  {
    id: 'c6', author: 'c', name: 'It Remembers',
    ask: 'Score 235 points in all.',
    note: 'A Pearl is worth more the second time you ask. He never asks twice.',
    set: { at: { 0: 'blue pearl', 2: 'blue pearl', 9: 'blue', 17: 'blue' }, hand: ['blue pearl'], actions: 3 },
    done: atLeast(235),
  },
  {
    id: 'c7', author: 'c', name: 'After It Has Gone',
    ask: 'Form a mill with the ghost, without the Phantom in it.',
    note: 'It was still there for one more action. That is long enough.',
    set: { at: { 9: 'red phantom', 8: 'red', 11: 'red', 17: 'blue', 3: 'blue' }, actions: 2 },
    done: (steps) => (last(steps).result.score?.mills ?? []).some((mill) => mill.parts.some((part) => now(steps).board[part.position]?.spectral || part.stoneId.startsWith('ghost'))
      && !mill.parts.some((part) => part.stoneId === 'at-9')),
  },
  {
    id: 'c8', author: 'c', name: 'The Smaller Word',
    ask: 'Score a Restoration worth more than an Exchange you scored before it.',
    note: 'On paper the Exchange is worth more. Nobody plays on paper.',
    set: { at: { 0: 'blue mercury', 1: 'blue', 2: 'blue', 8: 'blue', 10: 'blue' }, actions: 4, scored: [[0, 1, 2]] },
    done: (steps) => calls('restoration')(steps) && steps.some((step) => step.names.includes('exchange') && step.points < last(steps).points),
  },
  {
    id: 'c9', author: 'c', name: 'The Same Slide',
    ask: 'Make the same slide three times, for three different totals.',
    note: 'You were both right. I have been trying to tell you.',
    set: { at: { 0: 'blue', 1: 'blue', 2: 'blue', 8: 'blue', 10: 'blue', 12: 'blue', 14: 'blue', 5: 'blue' }, actions: 6 },
    done: (steps) => {
      const slides = new Map<string, Set<bigint>>();
      for (const { play, points } of steps) if ('from' in play && points > 0n) {
        const key = `${play.from}-${play.to}`;
        slides.set(key, (slides.get(key) ?? new Set()).add(points));
      }
      return [...slides.values()].some((totals) => totals.size >= 3);
    },
  },
];
