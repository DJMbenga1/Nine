import './firstGame.css';
import page from '../concepts/the-first-game/index.html?url';
import { ignoreDoublePresses } from './doubleTap';
import { countGame, firstGame, keepTable } from './firstGame';

/** What the game's own page asks of the room it is played in (concepts/the-first-game/source/app.js). */
export interface FirstGameHost {
  saved: string | null;
  save(table: string): void;
  /** Returns what he says of it, or nothing out of the ordinary. */
  over(winner: number): string;
  leave(): void;
  /** Whether it was opened from the Cold Floor, which is then the way out. */
  below(): boolean;
  /** How loud it may be, from 0 to 1. Asked before every sound. */
  volume(): number;
  muted(): boolean;
  toggleSound(): void;
  still(): boolean;
}

declare global {
  interface Window { ninefoldFirstGame?: FirstGameHost }
}

type Room = Pick<FirstGameHost, 'leave' | 'below' | 'volume' | 'muted' | 'toggleSound' | 'still'>;

/**
 * The game is one self-contained page, so it is set in a frame of its own. Everything it keeps goes
 * through here, since the desktop apps lend their saves only to the main page.
 */
export const firstGameMarkup = (): string => `<div class="screen first-game"><iframe title="The First Game" src="${page}"></iframe></div>`;

/** The game's own page, once its stones are set out and it answers to the keys. */
export function gameTable(root: ParentNode = document): Document | null {
  const page = root.querySelector<HTMLIFrameElement>('iframe[title="The First Game"]')?.contentDocument;
  return page?.querySelector('#dots .site') ? page : null;
}

export function wireFirstGame(screen: HTMLElement, room: Room): void {
  const frame = screen.querySelector('iframe');
  window.ninefoldFirstGame = {
    ...room,
    // The page asks as it begins, and afresh when the frame is reloaded without the room. Its board answers to a
    // press some time before it has loaded, so the guard is set here.
    get saved() {
      if (frame?.contentDocument) ignoreDoublePresses(frame.contentDocument, true);
      return firstGame().table;
    },
    save: keepTable,
    over: countGame,
  };
  frame?.addEventListener('load', () => {
    if (gameTable(screen)) return frame.contentWindow?.focus();
    // The page did not come: the way out would have been on it.
    frame.parentElement!.innerHTML = `<section class="below-page" role="alert"><h2>The First Game</h2><p>The old board could not be brought out. Check the connection, reload Ninefold and try again. The game on the table is kept.</p><button type="button">Return to ${room.below() ? 'the Cold Floor' : 'the study'}</button></section>`;
    const back = screen.querySelector('button')!;
    back.addEventListener('click', () => room.leave());
    back.focus({ preventScroll: true });
  });
}
