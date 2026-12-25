/**
 * The game may be open twice: in two tabs, in both editions, or in a page the browser kept and brings back.
 * Each secret's file is read once and then written whole, so a copy that had fallen behind would write over
 * what the other had found. When another copy writes a file, this one forgets what it read of it.
 */
import { resetAutomaton } from './automaton';
import { resetBest } from './bestActions';
import { resetSky } from './constellation';
import { resetCopyists } from './copyists';
import { resetFirstGame } from './firstGame';
import { resetBell } from './fourthBell';
import { resetSchool } from './lastSchool';
import { resetPairBook } from './pairBook';
import { resetPractitioner } from './practitioner';
import { resetSecrets } from './secrets';
import { resetTenthInk } from './tenthInk';

const FORGET: Readonly<Record<string, () => void>> = {
  'ninefold-profile': resetSecrets,
  'ninefold-best-actions-v1': resetBest,
  'ninefold-correspondence-v1': resetPairBook,
  'ninefold-first-game-v1': resetFirstGame,
  'ninefold-fourth-bell-v1': resetBell,
  'ninefold-last-school-v1': () => resetSchool(),
  'ninefold-missing-constellation-v1': () => resetSky(),
  'ninefold-other-practitioner-v1': () => resetPractitioner(),
  'ninefold-sleeping-automaton-v1': () => resetAutomaton(),
  'ninefold-tenth-ink-v1': () => resetTenthInk(),
  'ninefold-three-copyists-v1': resetCopyists,
};

/** Read a file again at the next look, or every file when no key is given. */
export function forget(key: string | null = null): void {
  if (key === null) for (const reset of Object.values(FORGET)) reset();
  else if (Object.hasOwn(FORGET, key)) FORGET[key]();
}
