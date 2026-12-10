/**
 * Crescendo: the combo.
 *
 * Every mill, every resonance hop and every formation that connects adds one
 * to the chain, and each one plucks a string a step higher than the last. An action that scores nothing
 * lets the strings go slack and the chain starts over. The chain is
 * presentation only: it never changes a score.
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
  { at: 16, name: 'The room is listening' },
  { at: 21, name: 'Never yet recorded' },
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

/** A short freeze before a big hit lands. */
export function hitStop(chain: number): number {
  return chain < 3 ? 0 : Math.min(130, 24 + chain * 7);
}

/** The chain after an action that connected `hits` mills and formations. */
export function advance(chain: number, hits: number): number {
  return hits > 0 ? chain + hits : 0;
}

const SLACK = ['The strings fall still.', 'Quiet again.', 'The ringing fades.', 'Still.', 'The note dies away.', 'Silence.'];

export function slackLine(salt: number): string {
  return SLACK[((salt * 2654435761) >>> 0) % SLACK.length];
}

/** D major pentatonic: semitones above the open D string. */
const PENTATONIC = [0, 2, 4, 7, 9];
export const LADDER_TOP = 15;

/** Semitones above D3 for the nth link of the chain (1-based). Climbs, then holds at the top. */
export function ladderStep(chain: number): number {
  const step = Math.min(Math.max(0, chain - 1), LADDER_TOP);
  return 12 * Math.floor(step / 5) + PENTATONIC[step % 5];
}
