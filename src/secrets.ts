import { enhancementsOf } from './game/defs';
import { tierAt } from './game/challenge';
import { OMEN_IDS } from './game/omens';
import type { ActionScore, GameState, Stone } from './game/types';
import { KEY as PROFILE, loadProfile, saveProfile } from './profile';
import { changedElsewhere, keepStored, storage } from './storage';

/**
 * The smaller secrets, kept in the profile and found in any order: the ninth night, the Shopkeeper's slips
 * of the tongue, the empty figure, the unsigned page and the nine fires. The clues are the loose leaves at
 * the back of the Codex. None of them is needed to win, and none can be missed for good (docs/secrets.md).
 */

let known: Set<string> | null = null;

export function secrets(): ReadonlySet<string> {
  if (changedElsewhere(PROFILE) || !known) known = new Set([...known ?? [], ...loadProfile().secrets ?? []]);
  return known;
}

/** Keep what was found. True if any of it is new. */
export function noteSecrets(...ids: string[]): boolean {
  if (ids.every((id) => secrets().has(id))) return false;
  // Another tab may have found it since this one looked.
  for (const id of loadProfile().secrets ?? []) known!.add(id);
  const fresh = ids.filter((id) => !known!.has(id));
  if (!fresh.length) return false;
  for (const id of fresh) known!.add(id);
  saveProfile({ secrets: fresh });
  return true;
}

/** Read storage again at the next look (for tests). */
export function resetSecrets(): void {
  known = null;
  owed = null;
  unkept.clear();
}

/* ───────────── the leaves still owed ───────────── */

const OWED = 'ninefold-owed-leaves-v1';
const LEAVES = ['signed', 'black-sun', 'figure'] as const;
export type FoundLeaf = typeof LEAVES[number];

/**
 * What tells of a thing found is not shown until an Attempt ends, and the thing is found only once. So it is
 * written down as soon as it is owed, apart from the Attempt, which may be put away and never finished.
 */
let owed: Set<FoundLeaf> | null = null;
/** Those that storage refused, which are not to be lost when another tab writes the file. */
const unkept = new Set<FoundLeaf>();

function owing(): Set<FoundLeaf> {
  if (!changedElsewhere(OWED) && owed) return owed;
  let saved: unknown = null;
  try { saved = JSON.parse(storage().getItem(OWED) ?? 'null'); } catch { /* Nothing that can be read is owed. */ }
  return owed = new Set(LEAVES.filter((id) => unkept.has(id) || (Array.isArray(saved) && saved.includes(id))));
}

function keepOwed(): void {
  try {
    keepStored(OWED, owing().size ? JSON.stringify([...owing()]) : null);
    unkept.clear();
  } catch { /* They are still owed for as long as the game is open. */ }
}

export function oweLeaf(id: FoundLeaf): void {
  owing().add(id);
  unkept.add(id);
  keepOwed();
}

export const owedLeaves = (): FoundLeaf[] => [...owing()];

/** A leaf is on the screen, so it is owed no longer. One still waiting its turn behind it is. */
export function leafShown(id: string): void {
  unkept.delete(id as FoundLeaf);
  if (owing().delete(id as FoundLeaf)) keepOwed();
}

/* ───────────── the names ───────────── */

export interface Slip {
  id: string;
  name: string;
  /** What he says when he gets it wrong. */
  line: string;
  /** What he says if you answer to it. */
  reply: string;
}

export const SLIPS: readonly Slip[] = [
  { id: 'timo', name: 'Timo',
    line: 'Mind the doves, Timo. Oh! Forgive me. Timo was in Alexandria. So were the doves.',
    reply: 'He looks past you for the doves. “No,” he says. “Timo would have had feathers on.”' },
  { id: 'layla', name: 'Layla',
    line: 'Your ink will dry, Layla. No, that was Baghdad. You have the same way of frowning.',
    reply: '“She never once came when I called her,” he says. “So you can’t be Layla.”' },
  { id: 'ninth', name: 'Ninth',
    line: 'Lamp, Ninth. Watch the lamp. Now, who used to say that? It was always so cold on that floor.',
    reply: 'He puts down his cup. Nobody has called him that in twenty-five centuries. “It was my name,” he says. “Before I had the shop. Thank you. I had looked everywhere for it.”' },
  { id: 'odo', name: 'Brother Odo',
    line: 'Brother Odo! You’ve let your hair grow. Oh. No, I see. He would be nine hundred.',
    reply: 'He waits for you to sing. You do not sing. “Not Odo, then,” he says kindly.' },
  { id: 'pell', name: 'Miss Pell',
    line: 'Good evening, Miss Pell. The others have gone up. Or was that London? You do both hang your coats on the lamp.',
    reply: '“Miss Pell always paid in buttons,” he says, and holds out a hand. You have no buttons.' },
];

/** The next name he will call you by, or none once he has used them all. */
export const nextSlip = (): Slip | undefined => SLIPS.find(({ id }) => !secrets().has(`name:${id}`));
export const heard = (): Slip[] => SLIPS.filter(({ id }) => secrets().has(`name:${id}`));

/** Give him a name to answer to. All five have to be on the page first. True if it was his. */
export function answerTo(id: string): boolean {
  if (nextSlip() || id !== 'ninth') return false;
  noteSecrets('named');
  return true;
}

/* ───────────── the Omens and the figure ───────────── */

export const omensOvercome = (): number => OMEN_IDS.filter((id) => secrets().has(`omen:${id}`)).length;

/** Note the Omens of a Measure just kept. True when that was the last of them. */
export function noteOmens(game: GameState): boolean {
  const measure = game.challenge.measure;
  if ((game.phase !== 'shop' && game.phase !== 'victory') || measure?.kind !== 'omen' || !game.challenge.overcome.includes(game.round)) return false;
  noteSecrets(...measure.omens.map((id) => `omen:${id}`));
  return omensOvercome() === OMEN_IDS.length && noteSecrets('signed');
}

/**
 * Note how far an Attempt has come, for Steam. The rooms and the ladder once stood for these, and now ask more.
 * Measure VI and the two Omens before the Ninth, and one Measure Beyond it.
 */
export function noteProgress(game: Pick<GameState, 'phase' | 'round'> & { challenge: Pick<GameState['challenge'], 'overcome'> }): void {
  const tiers = game.challenge.overcome.map(tierAt);
  const kept = game.phase === 'shop' || game.phase === 'victory' ? game.round : game.round - 1;
  noteSecrets(...tiers.includes('lesser') ? ['kept:lesser'] : [], ...tiers.includes('greater') ? ['kept:greater'] : [],
    ...kept >= 6 ? ['kept:6'] : [], ...kept >= 10 ? ['kept:10'] : []);
}

/** Three bare stones on three bare points: a mill with nothing cut into any of it. */
export function bareMill(score: Pick<ActionScore, 'mills'> | undefined, board: readonly (Stone | null)[], engravings: GameState['engravings']): boolean {
  return !!score?.mills.some(({ parts }) => new Set(parts.map((part) => part.position)).size === 3
    && parts.every(({ position }) => !!board[position] && !enhancementsOf(board[position]!).length && !engravings[position].length));
}

/* ───────────── the nine fires ───────────── */

export type EndingId = 'ending-9' | 'ending-18';

/** The endings a victory has earned and not yet been shown, or all it has earned. */
export function endingsFor(degree: number, all = false): EndingId[] {
  return ([[9, 'ending-9'], [18, 'ending-18']] as const)
    .filter(([level, id]) => degree >= level && (all || !secrets().has(id))).map(([, id]) => id);
}
