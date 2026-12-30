/**
 * Crescendo: the combo.
 *
 * Every mill, every resonance hop and every formation that connects adds one
 * to the chain, and each one plucks a string a step higher than the last. One action that scores
 * nothing holds the strings; a second lets them go slack and the chain starts over (`stepChain`).
 * The chain is presentation only: it never changes a score.
 */

export interface Milestone {
  at: number;
  name: string;
}

export const MILESTONES: readonly Milestone[] = [
  { at: 3, name: 'In tune' },
  { at: 5, name: 'Ringing' },
  { at: 8, name: 'Sympathetic strings' },
  { at: 12, name: 'Cascade' },
  { at: 16, name: 'Fortissimo' },
  { at: 21, name: 'Grand crescendo' },
];

/** How loud the celebration is: 0 for a lone mill, up to 5 past the last milestone. */
export type Grade = 0 | 1 | 2 | 3 | 4 | 5;

export function gradeOf(chain: number): Grade {
  if (chain < 2) return 0;
  const passed = MILESTONES.filter((milestone) => chain >= milestone.at).length;
  return Math.min(5, Math.max(1, passed)) as Grade;
}

/** The milestone reached exactly at this link of the chain, if any. */
export function milestoneAt(chain: number): string | null {
  return MILESTONES.find((milestone) => milestone.at === chain)?.name ?? null;
}

/** A short freeze before a big hit lands: only at a milestone, where the chain earns a breath. */
export function hitStop(chain: number): number {
  return chain < 3 ? 0 : Math.min(130, 24 + chain * 7);
}

/**
 * The pause after an ordinary link. It shortens as the chain runs on, so a long chain accelerates
 * towards its end instead of growing tedious; a milestone is given its freeze instead (`hitStop`).
 */
export function linkGap(chain: number): number {
  if (chain < 2) return 0;
  return Math.max(10, Math.round(46 * 0.84 ** (chain - 2)));
}

/** Space successive resonance awards closer together, then let the last one ring. */
export function resonanceTiming(chain: number, end: number, hop: number) {
  const final = chain === end;
  // A nearby milestone already has its flourish. Leave the heavy strike for the finish.
  const accent = chain >= 12 && (final || (end - chain >= 3 && milestoneAt(chain) !== null));
  const weight = chain >= 21 ? 6 : 5;
  return {
    breath: accent ? (weight === 6 ? 540 : 360) : 0,
    weight,
    read: accent ? (final ? 1100 : 780) : Math.max(460, 820 - hop * 85),
  };
}

/** The chain after an action that connected `hits` mills and formations. */
export function advance(chain: number, hits: number): number {
  return hits > 0 ? chain + hits : 0;
}

/**
 * The chain with its one held breath. An action that scores nothing no longer lets the strings go slack
 * at once: it holds them, quieter and less taut, for exactly one action. If the next action scores, the
 * chain takes up where it was held; if it also scores nothing, the strings go slack. Setting up a larger
 * combination costs one quiet turn, not the whole chain. Presentation only, like the chain itself.
 */
export interface Chain {
  length: number;
  /** Held through one action that scored nothing. */
  held: boolean;
}

export type ChainEvent = 'grow' | 'resume' | 'hold' | 'break' | 'still';

export const NO_CHAIN: Chain = { length: 0, held: false };

/**
 * The chain after one action. `hits` is the links the action connected. With `hold` off the old rule
 * plays: every action that scores nothing breaks the chain (`?crescendo=strict`, for comparison).
 */
export function stepChain(chain: Chain, hits: number, hold = true): { chain: Chain; event: ChainEvent } {
  if (hits > 0) return { chain: { length: chain.length + hits, held: false }, event: chain.held ? 'resume' : 'grow' };
  if (chain.length === 0) return { chain: NO_CHAIN, event: 'still' };
  if (hold && !chain.held) return { chain: { length: chain.length, held: true }, event: 'hold' };
  return { chain: NO_CHAIN, event: 'break' };
}

/** The index of a milestone (0 for In tune … 5 for Grand crescendo), or -1. */
export function milestoneIndex(chain: number): number {
  return MILESTONES.findIndex((milestone) => milestone.at === chain);
}

export function heldLine(chain: number): string {
  return `${chain} notes · Score next to continue`;
}

export function slackLine(chain: number): string {
  return `Crescendo ended at ${chain} notes`;
}

/** D major pentatonic: semitones above the open D string. */
const PENTATONIC = [0, 2, 4, 7, 9];
export const LADDER_TOP = 15;

/** Semitones above D3 for the nth link of the chain (1-based). Climbs, then holds at the top. */
export function ladderStep(chain: number): number {
  const step = Math.min(Math.max(0, chain - 1), LADDER_TOP);
  return 12 * Math.floor(step / 5) + PENTATONIC[step % 5];
}
