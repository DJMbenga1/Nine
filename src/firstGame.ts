import { tellMystery } from './achievements';
import { switches } from './desktop';
import { allFires } from './lastSchool';
import { storage } from './storage';

/**
 * The First Game: Nine Men's Morris against the Shopkeeper (concepts/the-first-game). It comes after all
 * seven Great Mysteries. When the last lamp in The Last School is lit, a green stone that was never there
 * before is on the old board in the study, and touching it opens the game, for good.
 *
 * Beat him five times in a row and the final secret is unlocked. A loss begins the row again, and a draw
 * leaves it as it is. `?found` in the address sets the stone out, to be tried.
 */

export const ROW = 5;

export interface FirstGame {
  /** The table has been sat down to. */
  played: boolean;
  /** Games finished against him. */
  won: number;
  lost: number;
  drawn: number;
  /** Games won one after another, up to now. */
  streak: number;
  /** Five were won in a row: the final secret is unlocked. */
  secret: boolean;
  /** The game on the table, as its page keeps it. */
  table: string | null;
}

const KEY = 'ninefold-first-game-v1';
const COUNTS = ['won', 'lost', 'drawn', 'streak'] as const;
const empty = (): FirstGame => ({ played: false, won: 0, lost: 0, drawn: 0, streak: 0, secret: false, table: null });
let finds: FirstGame | null = null;

function read(): FirstGame {
  const out = empty();
  try {
    const saved = JSON.parse(storage().getItem(KEY) ?? 'null');
    if (!saved || typeof saved !== 'object') return out;
    for (const count of COUNTS) if (Number.isSafeInteger(saved[count]) && saved[count] >= 0) out[count] = saved[count];
    out.streak = Math.min(out.streak, out.won);
    out.played = saved.played === true;
    out.secret = saved.secret === true || out.streak >= ROW;
    if (typeof saved.table === 'string') out.table = saved.table;
  } catch { /* Begin again, as in a private window. */ }
  return out;
}

export const firstGame = (): Readonly<FirstGame> => (finds ??= read());

function keep(change: Partial<FirstGame>): void {
  finds = { ...firstGame(), ...change };
  try { storage().setItem(KEY, JSON.stringify(finds)); } catch { /* Kept until the game is closed. */ }
}

/** Forget what is held in memory (for tests). */
export function resetFirstGame(): void { finds = null; }

/** Whether his green stone is on the board: every other mystery is finished. */
export const stoneOut = (): boolean => allFires() || new URLSearchParams(switches()).has('found');

/** Whether the final secret is unlocked. What it is has not been decided yet. */
export const secretUnlocked = (): boolean => firstGame().secret;

export const firstGameNews = (): string => (allFires() && !firstGame().played ? 'There is a green stone on the board that was not there before. It is warm.' : '');

export function sitDown(): boolean {
  if (!stoneOut()) return false;
  // Opened from the address, it is only being tried.
  if (allFires() && !firstGame().played) keep({ played: true });
  tellFirstGame();
  return true;
}
export const tellFirstGame = (): void => tellMystery('FIRST_GAME', firstGame().played);

export const keepTable = (table: string): void => keep({ table });

/** A game finished: 0 is the player, 1 the Shopkeeper, -1 neither. Returns what he says of the row, if anything. */
export function countGame(winner: number): string {
  const { won, lost, drawn, streak, secret } = firstGame();
  if (winner !== 0) {
    keep(winner === 1 ? { lost: lost + 1, streak: 0 } : { drawn: drawn + 1 });
    return '';
  }
  const row = streak + 1;
  keep({ won: won + 1, streak: row, secret: secret || row >= ROW });
  if (secret) return '';
  return [
    '', '', '',
    'Three in a row. I had to look up whether that had happened before.',
    'Four. If you do that once more, there is something I shall have to show you.',
    'Five in a row. Then there is one thing left, and it is yours. Let me remember where I put it.',
  ][row] ?? '';
}

/** The tally in his ledger. */
export function tally(): string {
  const { won, lost, drawn, streak } = firstGame();
  if (!won && !lost && !drawn) return '';
  return `You ${won}, the Shopkeeper ${lost}${drawn ? `, drawn ${drawn}` : ''}.${streak > 1 ? ` You have won ${streak} in a row.` : ''}`;
}
