import { switches } from './desktop';
import { tellMystery } from './achievements';
import { storage } from './storage';

/**
 * The First Game, the last secret in Ninefold: Nine Men's Morris against the Shopkeeper
 * (concepts/the-first-game). Win five Attempts in a row and he offers it. From then on the green stone on
 * the old board in the study is the way to it, for good.
 *
 * A lost Attempt ends the row, and so does giving one up once its first Measure is won. Giving up before
 * that costs nothing. `?found` in the address opens it, to be tried.
 */

export const ROW = 5;

export interface FirstGame {
  /** Attempts won, one after another, up to now. */
  row: number;
  offered: boolean;
  /** The table has been sat down to. */
  played: boolean;
  /** Games finished against him. */
  won: number;
  lost: number;
  drawn: number;
  /** The game on the table, as its page keeps it. */
  table: string | null;
}

const KEY = 'ninefold-first-game-v1';
const COUNTS = ['row', 'won', 'lost', 'drawn'] as const;
const empty = (): FirstGame => ({ row: 0, offered: false, played: false, won: 0, lost: 0, drawn: 0, table: null });
let finds: FirstGame | null = null;

function read(): FirstGame {
  const out = empty();
  try {
    const saved = JSON.parse(storage().getItem(KEY) ?? 'null');
    if (!saved || typeof saved !== 'object') return out;
    for (const count of COUNTS) if (Number.isSafeInteger(saved[count]) && saved[count] >= 0) out[count] = saved[count];
    out.offered = saved.offered === true || out.row >= ROW;
    out.played = out.offered && saved.played === true;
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

/** Whether the green stone answers. */
export const isOffered = (): boolean => firstGame().offered || new URLSearchParams(switches()).has('found');

/** An Attempt has ended. True when this is the win at which he makes his offer. */
export function countAttempt(won: boolean): boolean {
  const row = won ? firstGame().row + 1 : 0;
  const now = row >= ROW && !firstGame().offered;
  keep({ row, offered: firstGame().offered || now });
  return now;
}

type Left = { round: number; phase: string; endless?: boolean };
/** Whether giving up this Attempt would end a row that still matters. */
export const endsRow = (game: Left | null | undefined): boolean =>
  !!game && !firstGame().offered && firstGame().row > 0 && !game.endless && game.round > 1 && (game.phase === 'playing' || game.phase === 'shop');
export function giveUp(game: Left | null | undefined): void {
  if (endsRow(game)) keep({ row: 0 });
}

const COUNTED = ['', 'the row your last win began', 'your two wins in a row', 'your three wins in a row', 'your four wins in a row'];
/** What giving up costs, for the page that asks. */
export const rowWarning = (game: Left | null | undefined): string => (endsRow(game) ? `It also breaks ${COUNTED[firstGame().row]}.` : '');

/** What he says as the row grows, after an Attempt is won. */
export function rowLine(): string {
  const { row, offered } = firstGame();
  if (offered && row !== ROW) return '';
  return [
    '', '', '',
    '“Three in a row,” he says. “I had to look up whether that had happened before.”',
    '“Four. If you do that once more, there is something I shall have to ask you.”',
    '“Five in a row. You have the better of me, and I would like my revenge at something I am good at. No coins. There is a green stone on the board in your study. Touch it when you are ready.”',
  ][row] ?? '';
}

export const firstGameNews = (): string => (firstGame().offered && !firstGame().played ? 'The Shopkeeper is waiting. The green stone on the board is warm.' : '');

export function sitDown(): boolean {
  if (!isOffered()) return false;
  // Opened from the address, it is only being tried.
  if (firstGame().offered) {
    if (!firstGame().played) keep({ played: true });
    tellFirstGame();
  }
  return true;
}
export const tellFirstGame = (): void => tellMystery('FIRST_GAME', firstGame().played);

export const keepTable = (table: string): void => keep({ table });
/** A game finished: 0 is the player, 1 the Shopkeeper, -1 neither. */
export function countGame(winner: number): void {
  const which = winner === 0 ? 'won' : winner === 1 ? 'lost' : 'drawn';
  keep({ [which]: firstGame()[which] + 1 });
}

/** The tally in his ledger. */
export function tally(): string {
  const { won, lost, drawn } = firstGame();
  if (!won && !lost && !drawn) return '';
  return `You ${won}, the Shopkeeper ${lost}${drawn ? `, drawn ${drawn}` : ''}.`;
}
