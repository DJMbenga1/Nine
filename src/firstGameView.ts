import './firstGame.css';
import page from '../concepts/the-first-game/index.html?url';
import { countGame, firstGame, keepTable } from './firstGame';

/** What the game's own page asks of the room it is played in (concepts/the-first-game/source/app.js). */
export interface FirstGameHost {
  saved: string | null;
  save(table: string): void;
  /** Returns what he says of it, or nothing out of the ordinary. */
  over(winner: number): string;
  leave(): void;
  /** How loud it may be, from 0 to 1. Asked before every sound. */
  volume(): number;
  toggleSound(): void;
  still(): boolean;
}

declare global {
  interface Window { ninefoldFirstGame?: FirstGameHost }
}

type Room = Pick<FirstGameHost, 'leave' | 'volume' | 'toggleSound' | 'still'>;

/**
 * The game is one self-contained page, so it is set in a frame of its own. Everything it keeps goes
 * through here, since the desktop apps lend their saves only to the main page.
 */
export const firstGameMarkup = (): string => `<div class="screen first-game"><iframe title="The First Game" src="${page}"></iframe></div>`;

export function wireFirstGame(screen: HTMLElement, room: Room): void {
  window.ninefoldFirstGame = { ...room, saved: firstGame().table, save: keepTable, over: countGame };
  const frame = screen.querySelector('iframe');
  frame?.addEventListener('load', () => frame.contentWindow?.focus());
}
