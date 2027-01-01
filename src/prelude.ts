/**
 * The prelude: a short film of the Shopkeeper that plays when Ninefold is opened, before the study.
 *
 * It is a recording (public/prelude.webm, and public/prelude.mp4 for browsers without VP9), drawn
 * from the game's own art and scored in its own idiom by scripts/prelude/. The engraved edition has
 * its own, drawn as a plate of the book with the sounds of his workshop
 * (public/prelude-engraved.webm and .mp4). A press or a key skips it.
 * Reduced motion goes straight to the study, as it stills everything else, and so does a page opened
 * for checks (`?debug`). Its sound follows the effects volume and the mute key.
 *
 * A browser may refuse to start a film with sound before the page has been touched. Then it waits at
 * the film's first spark, in the dark (in the engraved edition, on the blank plate), with a key to
 * enter; Escape there goes straight to the study.
 */

import { EDITION, type Edition } from './edition';

/** Whether the prelude plays at all. */
export function wantsPrelude(still: boolean, search: string): boolean {
  return !still && !new URLSearchParams(search).has('debug');
}

/** The film's sound level. It is mastered quietly, so the effects volume is used as it stands. */
export function preludeVolume(effects: number, muted: boolean): number {
  if (muted || !Number.isFinite(effects)) return 0;
  return Math.min(1, Math.max(0, effects));
}

/** The recordings of the film an edition plays, the one for browsers with VP9 first. */
export function preludeFilms(edition: Edition): { webm: string; mp4: string } {
  const name = edition === 'engraved' ? 'prelude-engraved' : 'prelude';
  return { webm: `${name}.webm`, mp4: `${name}.mp4` };
}

export interface PreludeOptions {
  /** Where the game is drawn: kept inert beneath the film. */
  app: HTMLElement;
  muted: boolean;
  /** The effects volume, 0 to 1. */
  effects: number;
  /** Called once the film is done or skipped, as the light comes back over the study. */
  onDone?: () => void;
}

/** The light comes back over the study this quickly once the film is done or skipped. */
const FADE_MS = 450;
/** A film that has not begun this long after it was asked to is given up: the study is waiting. */
const START_GRACE_MS = 8000;
/** A press this soon after the film starts is the same press that started it, not a skip. */
const SETTLE_MS = 500;

type State = 'starting' | 'waiting' | 'playing' | 'done';

export function playPrelude({ app, muted, effects, onDone }: PreludeOptions): void {
  const films = preludeFilms(EDITION);
  const root = document.createElement('div');
  root.className = 'prelude';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Prelude');
  root.innerHTML = `<div class="prelude-frame">
    <video class="prelude-film" playsinline preload="auto" disablepictureinpicture aria-hidden="true">
      <source src="${films.webm}" type='video/webm; codecs="vp9, opus"'>
      <source src="${films.mp4}" type="video/mp4">
    </video>
    <i class="prelude-spark" hidden></i>
    <button type="button" class="key gilt prelude-enter" hidden><span>Enter</span></button>
    <button type="button" class="key prelude-skip" hidden><span>Skip</span></button>
  </div>`;
  document.body.appendChild(root);
  app.inert = true;

  const film = root.querySelector('video') as HTMLVideoElement;
  const spark = root.querySelector('.prelude-spark') as HTMLElement;
  const enter = root.querySelector('.prelude-enter') as HTMLButtonElement;
  const skip = root.querySelector('.prelude-skip') as HTMLButtonElement;
  const level = preludeVolume(effects, muted);
  film.muted = level === 0;
  film.volume = level;

  let state: State = 'starting';
  let startedAt = 0;
  let grace = 0;

  const start = () => {
    state = 'starting';
    startedAt = performance.now();
    spark.hidden = enter.hidden = true;
    window.clearTimeout(grace);
    grace = window.setTimeout(() => { if (state === 'starting') finish(); }, START_GRACE_MS);
    film.play().then(() => {
      if (state !== 'starting') return;
      state = 'playing';
      skip.hidden = false;
    }, (error: unknown) => {
      if (state !== 'starting') return;
      window.clearTimeout(grace);
      if ((error as { name?: string } | null)?.name !== 'NotAllowedError') return finish();
      // The browser wants a touch before a film with sound: wait at the first spark.
      state = 'waiting';
      spark.hidden = enter.hidden = false;
      enter.focus({ preventScroll: true });
    });
  };

  const finish = () => {
    if (state === 'done') return;
    state = 'done';
    window.clearTimeout(grace);
    window.removeEventListener('keydown', onKey, true);
    app.inert = false;
    root.classList.add('leaving');
    onDone?.();
    // The sound falls away with the light, then the film is put away.
    const from = film.volume;
    const t0 = performance.now();
    const fall = (now: number) => {
      // A frame's time can be from just before the press: never louder than it was.
      const u = Math.max(0, Math.min(1, (now - t0) / FADE_MS));
      film.volume = from * (1 - u);
      if (u < 1) {
        requestAnimationFrame(fall);
        return;
      }
      film.pause();
      root.remove();
    };
    requestAnimationFrame(fall);
  };

  /** Any press or key: at the spark it enters, during the film it skips. */
  const act = (escape: boolean) => {
    if (state === 'waiting') {
      if (escape) finish();
      else start();
    } else if (performance.now() - startedAt > SETTLE_MS) {
      finish();
    }
  };

  function onKey(event: KeyboardEvent) {
    // Shortcuts, modifiers, Tab and the function keys keep their own meaning.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Tab' || event.key === 'Shift' || event.key === 'CapsLock' || /^F\d+$/.test(event.key)) return;
    // Nothing reaches the study while the film is up.
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) act(event.key === 'Escape');
  }

  window.addEventListener('keydown', onKey, true);
  root.addEventListener('click', () => act(false));
  film.addEventListener('ended', finish);
  // Every source refused (a missing file, an unknown format): go straight in.
  root.querySelector('source:last-of-type')?.addEventListener('error', finish);
  start();
}
