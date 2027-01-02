import type { StudyToy } from './audio';
import { CANDLE_AT, SHELF_BASE, SKY, STUDY_STONES, boardPoint, meteor, standingMills, studyMills, studyStone, type StudyStone } from './art/study';
import { CLASSIC } from './game/board';
import type { Color } from './game/types';
import { studyBells } from './art/bellwork';
import { brokenJar } from './art/brokenJar';
import { quillDrop } from './art/copywork';
import { HAND, copyFinds, dipQuill } from './copyists';
import { quillButton, studyHands } from './bellView';
import { allLit, seeStars, skyFinds } from './constellation';
import { portraitButton, pressPortrait } from './automatonView';
import { showSky, skyNews, skyWords, turnSky } from './constellationView';
import { notePress } from './doubleTap';
import { DOOR, NINTH_STEP, bellFinds, ringBell, tryDoor, BELLS, type Bell } from './fourthBell';
import { stoneOut } from './firstGame';
import { motionStill } from './settings';
import { PICTURE_LINE, needs, putRight, stonesRight, takeThing, tenthFinds, tenthStage, type Difference } from './tenthInk';
import { dressStudy, moveMoth, room as shared, standAngle, tenthButton, tenthHands, toggleSight, type Reach } from './tenthView';

/**
 * The study behind the main menu answers the hand. A press on the window sends a star falling past it
 * (now and then three); a breath on the candle bends its flame away from the side it came from, and
 * three quick ones nearly put it out. The stones on the old board can be taken up and set on another
 * point, by dragging or by a tap on the stone and a tap on the point, and three of a color in a line
 * light their groove as a mill. NINEFOLD on the plaque lights letter by letter, and goes out at a
 * second press. The books on the shelf are drawn up and let back, rock in their row, shed dust; one
 * works the armillary on the shelf above, and the leaning one can be stood up. The hourglass turns
 * over, the armillary spins, the jar of stones rattles, and at the fiftieth shake it breaks.
 *
 * Three bells hang on the panel behind the desk, and a fourth hook is bare: that is the start of The
 * Fourth Bell (fourthBell.ts), and what it opens is the one thing here kept after the game is closed.
 *
 * All the rest is decoration: nothing here touches a run, and none of it waits on anything. What the
 * hand changes is kept while the game is open, so the room is as it was left after a visit to the
 * Codex. Reduced motion keeps every answer and its sound, held rather than moved.
 */

type Play = (kind: StudyToy, step?: number) => void;
type At = { x: number; y: number };

/** Where the Shopkeeper's green stone appears (firstGame.ts), or on the first free point after it. */
const HIS_POINT = 17;

/** What the study keeps while the game is open. */
const kept = {
  stones: new Map<number, Color>(STUDY_STONES),
  /** Where his green stone stands now, once it has appeared. */
  his: null as number | null,
  lit: false,
  /** The leaning book stood up. */
  upright: false,
  /** Times the hourglass has been turned. */
  turns: 0,
  /** Times the jar of stones has been shaken. */
  shakes: 0,
  answered: new Set<string>(),
  /** The room has been laid out as the picture has it so far, since the game was opened. */
  matched: false,
};

/** The stones as they now stand on the old board. */
export function studyLayout(): StudyStone[] {
  matchPicture();
  setHisStone();
  return [...kept.stones];
}

/**
 * While the picture under the study is being matched (tenthInk.ts), whatever has been put right is found as
 * it was left, even after the game has been closed.
 */
function matchPicture(): void {
  if (tenthStage() !== 'picture' || kept.matched) return;
  kept.matched = true;
  const { right } = tenthFinds();
  if (right.includes('glass') && kept.turns % 2 === 0) kept.turns += 1;
  if (right.includes('book')) kept.upright = true;
  if (!right.includes('stones') || stonesRight(kept.stones)) return;
  for (const point of PICTURE_LINE) {
    if (kept.stones.get(point) === 'blue') continue;
    const from = [...kept.stones].find(([at, color]) => color === 'blue' && !(PICTURE_LINE as readonly number[]).includes(at))?.[0];
    const here = kept.stones.get(point);
    if (from === undefined) return;
    kept.stones.delete(from);
    if (here) kept.stones.set(from, here);
    if (kept.his === point) kept.his = from;
    kept.stones.set(point, 'blue');
  }
}

/** The point his green stone stands on, wherever it has been moved. */
export const hisStone = (): number | null => kept.his;

/** One more stone than there ever was, on a point where it makes no mill. */
function setHisStone(): void {
  if (kept.his !== null || !stoneOut()) return;
  const standing = standingMills(kept.stones).length;
  const points = CLASSIC.points.map((_, i) => (HIS_POINT + i) % CLASSIC.points.length).filter((point) => !kept.stones.has(point));
  const to = points.find((point) => standingMills([...kept.stones, [point, 'green']]).length === standing);
  if (to === undefined) return;
  kept.stones.set(to, 'green');
  kept.his = to;
}

/** Whether NINEFOLD was left lit. */
export function studyLit(): boolean {
  return kept.lit;
}

/** The low door under the bells, as it stands. */
export function studyDoor(): 'shut' | 'ajar' | 'open' {
  const { rung, open } = bellFinds();
  return open ? 'open' : rung ? 'ajar' : 'shut';
}

/** Back to the room as it is first found (for tests). */
export function resetStudy(): void {
  kept.stones = new Map(STUDY_STONES);
  kept.his = null;
  kept.lit = false;
  kept.upright = false;
  kept.turns = 0;
  kept.shakes = 0;
  kept.answered.clear();
  kept.matched = false;
}

/** Each letter of the sign lights this long after the one before it; the CSS keeps the same beat. */
const LETTER_MS = 80;
/** How high a stone in the hand rides above its point, in stage units. */
const LIFT = 12;
/** How near a point a stone let go must fall to take it. */
const REACH = 34;

/**
 * The point nearest a place on the stage, if one lies within reach of it. The board is seen at a
 * slant, so distances down it count for more than across it.
 */
export function nearestPoint(p: At, reach = REACH): number | null {
  let best: number | null = null;
  let bestDistance = reach * reach;
  for (let i = 0; i < CLASSIC.points.length; i++) {
    const q = boardPoint(i);
    const dx = p.x - q.x;
    const dy = (p.y - q.y) * 1.3;
    const distance = dx * dx + dy * dy;
    if (distance <= bestDistance) {
      best = i;
      bestDistance = distance;
    }
  }
  return best;
}

/**
 * Move a stone on the kept board, if the point is free. Returns the mills newly made by the move,
 * or null when the move cannot be made (no stone there, the point taken, or the same point).
 */
export function moveStudyStone(from: number, to: number): number[] | null {
  const color = kept.stones.get(from);
  if (!color || from === to || kept.stones.has(to)) return null;
  const before = standingMills(kept.stones);
  kept.stones.delete(from);
  kept.stones.set(to, color);
  if (kept.his === from) kept.his = to;
  return standingMills(kept.stones).filter((id) => !before.includes(id));
}

/** The jar gives way at this many shakes, until the game is next opened. */
export const JAR_SHAKES = 50;
/** What was in it. None of them is green. */
const JAR_STONES: readonly Color[] = ['red', 'blue', 'red', 'blue', 'red', 'blue'];

/**
 * Shake the jar once. At the last shake its stones come out onto free points of the old board, and are
 * returned. They keep off the points of the low door's figure, and never land as a mill.
 */
export function shakeStoneJar(): StudyStone[] | null {
  if (kept.shakes >= JAR_SHAKES || ++kept.shakes < JAR_SHAKES) return null;
  const door = DOOR.flatMap(({ points }) => points);
  const out: StudyStone[] = [];
  for (const color of JAR_STONES) {
    const standing = standingMills(kept.stones).length;
    // Seven points on each time, so they scatter.
    const to = CLASSIC.points.map((_, i) => (3 + (out.length + i) * 7) % CLASSIC.points.length).find((point) =>
      !kept.stones.has(point) && !door.includes(point) && standingMills([...kept.stones, [point, color]]).length === standing);
    if (to === undefined) continue;
    kept.stones.set(to, color);
    out.push([to, color]);
  }
  return out;
}

/** Keyframes eased one step at a time, so a motion of several beats keeps their timing. */
function eased(frames: Keyframe[], easing = 'ease-in-out'): Keyframe[] {
  return frames.map((frame) => ({ easing, ...frame }));
}

/** The book at each place on the shelf does its own thing when pressed; the leaning one stands up. */
const BOOK_TRICKS = ['rise', 'rock', 'dust', 'lever', 'rise', 'rock', 'stand', 'dust'] as const;

interface Carry {
  el: SVGGElement;
  from: number;
  color: Color;
  start: At;
  pointer: number;
  moved: boolean;
  /** It was already in the hand from a tap, so a tap now sets it back. */
  wasHeld: boolean;
  /** Taking it up turned a ring of the sky. */
  turned: boolean;
  /** Where it sits now, relative to its point. */
  dx: number;
  dy: number;
}

/**
 * Wire the study's small things on a freshly drawn title. The listeners live on the scene and the
 * sign, and go with them when the screen is redrawn.
 */
export function wireStudy(screen: HTMLElement, play: Play, sit?: () => void): void {
  const svg = screen.querySelector<SVGSVGElement>('.study-scene');
  if (!svg) return;
  const titleBoard = screen.querySelector<HTMLElement>('.title-board');
  const sign = screen.querySelector<HTMLElement>('.study-wordmark');
  const stones = svg.querySelector<SVGGElement>('.study-stones');
  const mills = svg.querySelector<SVGGElement>('.study-mills');
  const still = motionStill;
  const later = (fn: () => void, ms: number) => window.setTimeout(() => { if (svg.isConnected) fn(); }, ms);

  const toStage = (event: PointerEvent | MouseEvent): At => {
    const m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };

  // The portrait leaf opens at the title. Native horizontal scrolling leaves the
  // stone drag and the inverse screen transform working on the same coordinates.
  const room = svg.closest<HTMLElement>('.screen.study');
  if (room && svg.hasAttribute('data-engraved')) {
    const observer = new ResizeObserver(() => {
      if (!room.isConnected) observer.disconnect();
      else room.scrollLeft = (room.scrollWidth - room.clientWidth) / 2;
    });
    observer.observe(room);
  }

  /** His green stone is warm. */
  const warm = () => {
    if (kept.his !== null) svg.querySelector(`.study-stone[data-at="${kept.his}"]`)?.classList.add('his');
  };
  warm();

  // The room as it was left.
  if (allLit()) svg.querySelector('[data-toy="compass"]')?.classList.add('to-south');
  for (const name of kept.answered) svg.querySelector(`[data-toy="${name}"]`)?.classList.add('answered');
  titleBoard?.classList.toggle('lit', kept.lit);
  const leaner = [...svg.querySelectorAll<SVGGElement>('.study-book')].find((book) => Number(book.dataset.lean) > 10);
  if (leaner && kept.upright) leaner.style.transform = `skewX(${standAngle(leaner)}deg)`;
  const hourglass = svg.querySelector<SVGGElement>('.study-hourglass');
  if (hourglass && kept.turns) hourglass.style.transform = `rotate(${kept.turns * 180}deg)`;

  const jar = svg.querySelector<SVGGElement>('.study-jar');
  const breakJar = () => { if (jar) jar.innerHTML = brokenJar(jar.getBBox()); };
  if (kept.shakes >= JAR_SHAKES) breakJar();

  /* ── the sign ── */
  /** Each press of the sign, so the letters of a lighting already put out never sound in a later one. */
  let lighting = 0;
  sign?.addEventListener('click', () => {
    if (!titleBoard) return;
    kept.lit = !kept.lit;
    const serial = ++lighting;
    titleBoard.classList.remove('steady');
    titleBoard.classList.toggle('lit', kept.lit);
    if (!kept.lit) {
      play('unlit');
      return;
    }
    const letters = sign.querySelectorAll('.letter').length;
    for (let i = 0; i < letters; i++) later(() => { if (kept.lit && serial === lighting) play('letter', i); }, i * LETTER_MS);
  });

  /* ── the stones on the old board ── */
  let carry: Carry | null = null;
  /** A stone taken up by a tap, waiting for a tap on a point. */
  let held: { el: SVGGElement; from: number; color: Color } | null = null;

  const place = (el: SVGGElement, dx: number, dy: number) => {
    el.style.transform = dx || dy ? `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)` : '';
  };

  /** Farthest first, so the nearer stones stand in front; the one in the hand stays on top. */
  const restack = () => {
    if (!stones) return;
    const order = [...stones.children] as SVGGElement[];
    order.sort((a, b) => boardPoint(Number(a.dataset.at)).y - boardPoint(Number(b.dataset.at)).y);
    for (const el of order) if (el !== carry?.el && el !== held?.el) stones.appendChild(el);
  };

  const setBack = (el: SVGGElement, knocked = false, dx = 0, dy = -LIFT) => {
    if (held?.el === el) held = null;
    el.classList.remove('held', 'in-hand');
    place(el, 0, 0);
    restack();
    if (!knocked) play('return');
    if (!still() && (dx || dy)) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0px, 0px)' }], { duration: 170, easing: 'ease-out' });
  };

  const moveTo = (el: SVGGElement, from: number, to: number, color: Color, dx: number, dy: number) => {
    const standing = standingMills(kept.stones);
    const fresh = moveStudyStone(from, to);
    if (!fresh) {
      setBack(el, false, dx, dy);
      return;
    }
    if (held?.el === el) held = null;
    // The groove of a mill just broken goes dark at once; a new one lights when its stone lands.
    if (mills) mills.innerHTML = studyMills(standingMills(kept.stones).filter((id) => standing.includes(id)));
    el.insertAdjacentHTML('afterend', studyStone(to, color));
    const next = el.nextElementSibling as SVGGElement;
    el.remove();
    warm();
    restack();
    const a = boardPoint(from);
    const b = boardPoint(to);
    const rx = a.x + dx - b.x;
    const ry = a.y + dy - b.y;
    const land = () => {
      play('set');
      if (mills) mills.innerHTML = studyMills(standingMills(kept.stones), fresh);
      if (fresh.length) later(() => play('mill'), 60);
      later(openStair, still() ? 0 : 420);
      if (stonesRight(kept.stones)) match('stones');
      refreshHands();
    };
    if (still() || rx * rx + ry * ry < 4) {
      land();
      return;
    }
    const flight = next.animate([{ transform: `translate(${rx}px, ${ry}px)` }, { transform: 'translate(0px, 0px)' }], { duration: Math.min(340, 130 + Math.hypot(rx, ry) * 0.7), easing: 'ease-out' });
    flight.onfinish = land;
  };

  const take = (el: SVGGElement, event: PointerEvent) => {
    // A second finger on a stone while one is in the hand: that one is set back first, never left lifted.
    if (carry) {
      const c = carry;
      carry = null;
      c.el.classList.remove('in-hand');
      setBack(c.el, false, c.dx, c.dy);
    }
    const from = Number(el.dataset.at);
    const color = el.dataset.color as Color;
    const wasHeld = held?.el === el;
    const turned = !wasHeld && touch(color);
    if (held && !wasHeld) setBack(held.el);
    held = null;
    stones?.appendChild(el);
    el.setPointerCapture(event.pointerId);
    carry = { el, from, color, start: toStage(event), pointer: event.pointerId, moved: false, wasHeld, turned, dx: 0, dy: -LIFT };
    el.classList.add('in-hand');
    if (!wasHeld) play('lift');
    place(el, 0, -LIFT);
    event.preventDefault();
  };

  svg.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const toy = (event.target as Element).closest<SVGGElement>('[data-toy]');
    if (toy?.dataset.toy === 'stone') {
      take(toy, event);
      return;
    }
    if (!held) return;
    const { el, from, color } = held;
    if (toy?.dataset.toy !== 'board') {
      setBack(el);
      return;
    }
    const to = nearestPoint(toStage(event), REACH + 10);
    if (to === null || to === from) setBack(el);
    else if (kept.stones.has(to)) play('refuse');
    else {
      el.classList.remove('held');
      moveTo(el, from, to, color, 0, -LIFT);
    }
  });

  svg.addEventListener('pointermove', (event) => {
    if (!carry || event.pointerId !== carry.pointer) return;
    const p = toStage(event);
    const dx = p.x - carry.start.x;
    const dy = p.y - carry.start.y;
    if (!carry.moved && dx * dx + dy * dy < 25) return;
    carry.moved = true;
    carry.dx = dx;
    carry.dy = dy - LIFT;
    place(carry.el, carry.dx, carry.dy);
  });

  const letGo = (event: PointerEvent) => {
    if (!carry || event.pointerId !== carry.pointer) return;
    const c = carry;
    carry = null;
    c.el.classList.remove('in-hand');
    if (event.type === 'pointercancel') {
      setBack(c.el, false, c.dx, c.dy);
      return;
    }
    if (!c.moved) {
      // His stone opens the game. Should the sky still be turning, the first touch does that, and the second this.
      if (sit && c.from === kept.his && !c.turned) {
        setBack(c.el);
        notePress(event);
        sit();
        return;
      }
      if (c.wasHeld) setBack(c.el);
      else {
        held = { el: c.el, from: c.from, color: c.color };
        c.el.classList.add('held');
      }
      return;
    }
    const origin = boardPoint(c.from);
    const to = nearestPoint({ x: origin.x + c.dx, y: origin.y + c.dy + LIFT });
    if (to === null || to === c.from) setBack(c.el, false, c.dx, c.dy);
    else if (kept.stones.has(to)) {
      play('refuse');
      setBack(c.el, true, c.dx, c.dy);
    } else moveTo(c.el, c.from, to, c.color, c.dx, c.dy);
  };
  svg.addEventListener('pointerup', letGo);
  svg.addEventListener('pointercancel', letGo);

  /* ── the bells ── */
  const news = screen.querySelector<HTMLElement>('.study-news');
  // Whatever is new in the window has just been drawn. It stays new until the strip has had room to say so.
  if (news?.textContent === skyNews()) seeStars();
  let newsTimer = 0;
  const tell = (words: string) => {
    if (!news) return;
    news.textContent = words;
    window.clearTimeout(newsTimer);
    newsTimer = later(() => { news.textContent = ''; }, 6500);
  };
  /** With all nine stars lit, a stone taken up turns its circle of the sky. */
  const touch = (color: string): boolean => {
    const words = turnSky(color, play);
    if (words) tell(words);
    return !!words;
  };
  /* ── the tenth ink ── */
  const MATCHED: Record<Difference, string> = {
    glass: 'The sand runs up to the top, and stays there.',
    book: 'The leaning book stands, and does not lean back.',
    stones: 'Three blue stones, where the picture has them.',
    candle: 'The candle goes out. The room is no darker than it was.',
    portrait: 'The portrait turns its face to the wall. Something is written on the back.',
    bell: 'There is a fourth bell on the hook. It makes no sound at all.',
    star: 'The star stops halfway down.',
    rings: 'The rings close up into a single line.',
    bottle: 'It is a small glass bottle, and it is empty. The label has a ten on it. The candle has lit itself again.',
  };
  /** A key on the picture, drawn again where it stands with the focus kept. The way to the school is dressed like it, and is left alone. */
  const settle = () => {
    dressStudy(svg);
    const own = '.tenth-key:not(.school-key)';
    const key = screen.querySelector<HTMLElement>(own);
    const focused = !!key && document.activeElement === key;
    if (key) key.outerHTML = tenthButton();
    else (screen.querySelector('.school-key') ?? screen.querySelector('.study-news'))?.insertAdjacentHTML('beforebegin', tenthButton());
    if (focused) (screen.querySelector<HTMLElement>(own) ?? screen.querySelector<HTMLElement>('.study-menu button'))?.focus({ preventScroll: true });
    refreshHands();
  };
  /** Something in the room is now as the picture has it. */
  const match = (id: Difference): boolean => {
    if (!putRight(id)) return false;
    later(() => play('chime'), 260);
    settle();
    const { right } = tenthFinds();
    tell(`${MATCHED[id]}${right.length === 8 ? ' That is eight. There is something behind the inkwell.' : right.length === 9 ? '' : ` ${right.length} of 9.`}`);
    return true;
  };
  /** The candle, the bottle and the feather once the ink is being made. True when that was the answer. */
  const gather = (what: 'ash' | 'feather'): boolean => {
    if (!takeThing(what)) return false;
    play(what === 'ash' ? 'puff' : 'rustle');
    settle();
    tell(what === 'ash' ? 'You take a little ash from under the wick.' : 'You pick up the feather. The bird looks the other way.');
    return true;
  };
  const bottle = () => {
    if (match('bottle')) return;
    if (tenthStage() === 'ink') tell(toggleSight(play));
    else {
      play('glass');
      tell('It is empty. The picture has a back.');
    }
  };
  const reach = (thing: Reach) => {
    const toy = svg.querySelector<SVGGElement>(thing === 'book' ? '.study-book[data-book="6"]' : `[data-toy="${thing}"]`);
    if (thing === 'candle') {
      if (!gather('ash')) breathe(0, needs('candle'));
    } else if (thing === 'window') lookOut();
    else if (thing === 'armillary') spinRings();
    else if (thing === 'hourglass' && toy) turnHourglass(toy);
    else if (thing === 'book' && leaner) pullBook(leaner);
    else if (thing === 'portrait' && toy) touchFrame(toy);
    else if (thing === 'hook') touchHook();
    else if (thing === 'jar' && toy) shakeJar(toy);
    else if (thing === 'bottle') bottle();
    else if (thing === 'feather') gather('feather');
  };
  const touchHook = () => {
    play('clink');
    match('bell');
  };
  const lookOut = () => {
    if (needs('star')) {
      play('star');
      match('star');
      return;
    }
    if (allLit()) showSky(play);
    else {
      fallingStar();
      if (skyFinds().stars.length) tell(skyWords());
    }
  };
  const spinRings = () => {
    if (needs('rings')) {
      play('armillary');
      match('rings');
    } else spinArmillary();
  };
  const touchFrame = (toy: SVGGElement) => {
    if (needs('portrait')) {
      play('creak');
      match('portrait');
    } else if (!portrait()) answer(toy, 'creak');
  };
  // Things that already stood as the picture has them count as they are.
  if (tenthStage() === 'picture') {
    if (kept.turns % 2) putRight('glass');
    if (kept.upright) putRight('book');
    if (stonesRight(kept.stones)) putRight('stones');
  }
  later(() => settle(), 0);
  dressStudy(svg);
  shared.settle = () => { if (svg.isConnected) settle(); };
  shared.reach = (thing) => { if (svg.isConnected) reach(thing); };

  const redrawDoor = () => {
    const old = svg.querySelector('.study-bells');
    if (old) old.outerHTML = studyBells(studyDoor());
    refreshHands();
  };
  const swing = (weight?: number) => {
    for (const part of svg.querySelectorAll<SVGGElement>(`.study-bell${weight ? `[data-weight="${weight}"]` : ''} .swing`)) {
      part.classList.remove('ringing');
      void part.getBoundingClientRect();
      part.classList.add('ringing');
    }
  };
  const openStair = () => {
    if (!tryDoor(kept.stones)) return;
    play('stair');
    redrawDoor();
    tell('The low door behind the desk swings open. There is a stair.');
  };
  // The study can be left after the peal and before the door has looked at the board.
  later(openStair, 600);
  const ring = (weight: Bell['weight']) => {
    const bell = BELLS.find((entry) => entry.weight === weight);
    if (!bell) return;
    const first = !bellFinds().rung;
    play('bell', bell.step);
    swing(weight);
    if (!ringBell(weight)) return;
    // The fourth bell answers, an octave down and through a floor.
    later(() => {
      play('below', NINTH_STEP - 12);
      swing();
      if (!first) {
        later(openStair, 300);
        return;
      }
      redrawDoor();
      tell('A fourth bell answers from under the floor. The panel below the bells has come ajar.');
      later(openStair, 1200);
    }, 900);
  };
  svg.addEventListener('animationend', (event) => (event.target as Element).classList?.remove('ringing'));

  /* ── the quill ── */
  const dip = () => {
    const ink = dipQuill();
    if (!ink) return;
    const drop = svg.querySelector('.quill-drop');
    if (drop) drop.outerHTML = quillDrop(ink, false);
    const key = screen.querySelector<HTMLElement>('.quill-key[data-hand-quill]');
    if (key) {
      const focused = document.activeElement === key;
      key.outerHTML = quillButton();
      if (focused) screen.querySelector<HTMLElement>('.quill-key[data-hand-quill]')?.focus({ preventScroll: true });
    }
    refreshHands();
    tell(ink === 'all' ? 'Black ink. Every hand in the Codex can be read.'
      : `${ink === 'a' ? 'Brown' : ink === 'b' ? 'Red' : 'Blue'} ink, with a small ${HAND[ink].mark} drawn on the blotter. In the Codex, the other hands have faded.`);
  };

  /* ── the portrait ── */
  const portrait = (): boolean => {
    const words = pressPortrait(play);
    if (!words) return false;
    const key = screen.querySelector<HTMLElement>('.portrait-button');
    if (key) {
      const focused = document.activeElement === key;
      key.outerHTML = portraitButton();
      if (focused) screen.querySelector<HTMLElement>('.portrait-button')?.focus({ preventScroll: true });
    }
    tell(words);
    return true;
  };

  /* ── the same things, by keyboard ── */
  const refreshHands = () => {
    const hands = screen.querySelector<HTMLElement>('.study-hands');
    if (!hands) return;
    const focused = document.activeElement;
    const inside = hands.contains(focused);
    const key = inside ? ['data-hand-quill', 'data-hand-bell', 'data-hand-from', 'data-hand-to', 'data-hand-move', 'data-hand-portrait', 'data-tenth-moth', 'data-reach', 'data-reach-for', 'data-act'].find((name) => focused!.hasAttribute(name)) : undefined;
    const value = key && focused!.getAttribute(key);
    hands.outerHTML = studyHands(studyLayout());
    if (!inside) return;
    // A key that has gone, as the panel's does when the door opens, hands over to the first: without the focus the bar folds away.
    const same = key && screen.querySelector<HTMLElement>(value ? `.study-hands [${key}="${value}"]` : `.study-hands [${key}]`);
    (same || screen.querySelector<HTMLElement>('.study-hands button'))?.focus({ preventScroll: true });
  };
  // The bar's own page, not the screen: the screen outlives each drawing of the study.
  screen.querySelector('.study-hands')?.parentElement?.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('.study-hands button, .quill-key');
    if (!button) return;
    if (button.dataset.handPortrait !== undefined) {
      const frame = svg.querySelector<SVGGElement>('[data-toy="portrait"]');
      if (frame) touchFrame(frame);
    } else if (button.dataset.tenthMoth !== undefined) tell(moveMoth(play));
    else if (button.dataset.reach !== undefined) reach(screen.querySelector<HTMLSelectElement>('.study-hands [data-reach-for]')!.value as Reach);
    else if (button.dataset.handQuill !== undefined) {
      play('paper');
      dip();
    } else if (button.dataset.handBell) ring(Number(button.dataset.handBell) as Bell['weight']);
    else if (button.dataset.handMove !== undefined) {
      const from = Number(screen.querySelector<HTMLSelectElement>('[data-hand-from]')?.value);
      const to = Number(screen.querySelector<HTMLSelectElement>('[data-hand-to]')?.value);
      const el = svg.querySelector<SVGGElement>(`.study-stone[data-at="${from}"]`);
      const color = kept.stones.get(from);
      if (!el || !color || !Number.isInteger(to)) return;
      if (held) setBack(held.el);
      touch(color);
      moveTo(el, from, to, color, 0, 0);
    }
  });

  // The engraved curios have a second impression, held until the next press.
  // Animate the moving part inside the cut so the click target stays put.
  const answer = (toy: SVGGElement, sound: StudyToy, part?: string, turns?: string[]) => {
    play(sound);
    const name = toy.dataset.toy!;
    const on = toy.classList.toggle('answered');
    if (on) kept.answered.add(name);
    else kept.answered.delete(name);
    if (!part || !turns || still()) return;
    const moving = toy.querySelector(part);
    if (!moving) return;
    moving.getAnimations().forEach((a) => a.cancel());
    const frames = on ? turns : turns.slice().reverse();
    moving.animate(eased(frames.map(transform => ({ transform }))), { duration: 720 });
  };

  /* ── everything else answers a click ── */
  svg.addEventListener('click', (event) => {
    const toy = (event.target as Element).closest<SVGGElement>('[data-toy]');
    switch (toy?.dataset.toy) {
      case 'bell': ring(Number(toy.dataset.weight) as Bell['weight']); break;
      case 'hook': touchHook(); break;
      case 'pale-moth': tell(moveMoth(play)); break;
      case 'bottle': bottle(); break;
      case 'feather': gather('feather'); break;
      case 'window':
        lookOut();
        break;
      case 'candle':
        if (tenthStage() === 'moth') screen.querySelector<HTMLElement>('[data-act="tenth-moth"]')?.click();
        else if (!gather('ash')) breathe(toStage(event).x);
        break;
      case 'book': pullBook(toy); break;
      case 'hourglass': turnHourglass(toy); break;
      case 'armillary': spinRings(); break;
      case 'jar': shakeJar(toy); break;
      case 'vine': answer(toy, 'leaf'); break;
      case 'portrait':
        touchFrame(toy);
        break;
      case 'stack': answer(toy, 'squeak'); break;
      case 'skull': answer(toy, 'chatter'); break;
      case 'purse': answer(toy, 'clink'); break;
      case 'bird': answer(toy, 'chime', '.songbird', ['none', 'rotate(-16deg)', 'rotate(12deg)', 'none']); break;
      case 'quill': dip(); answer(toy, 'paper', '.plume', ['none', 'rotate(-9deg)', 'rotate(5deg)', 'rotate(-3deg)', 'none']); break;
      case 'coins': answer(toy, 'clink', '.top-coin', ['none', 'translateY(-14px) scaleY(-1)', 'translateY(-9px) scaleY(1)', 'translateX(8px)']); break;
      case 'compass':
        if (allLit()) {
          play('tick');
          tell('The needle swings all the way round and settles on south again.');
        } else answer(toy, 'tick', '.needle', ['none', 'rotate(570deg)', 'rotate(540deg)']); break;
      case 'moth': answer(toy, 'rustle', '.wings', ['none', 'translate(9px,-14px) rotate(25deg)', 'translate(-6px,-19px) rotate(-22deg)', 'translate(-8px,-9px)']); break;
      default: break;
    }
  });

  /* ── the window ── */
  const fallingStar = () => {
    const sky = svg.querySelector<SVGGElement>('.sky-fx');
    if (!sky) return;
    play('star');
    const shower = Math.random() < 0.18 ? 3 : 1;
    for (let k = 0; k < shower; k++) later(() => launch(sky), k * 230);
  };

  const launch = (sky: SVGGElement) => {
    const leftward = Math.random() < 0.65;
    const span = SKY.right - SKY.left - 110;
    const x = leftward ? SKY.left + 110 + Math.random() * span : SKY.left + Math.random() * span;
    const y = SKY.top + Math.random() * (SKY.low - SKY.top) * 0.6;
    const angle = (((leftward ? 152 : 28) + (Math.random() * 14 - 7)) * Math.PI) / 180;
    const length = 130 + Math.random() * 90;
    sky.insertAdjacentHTML('beforeend', meteor({ x, y }, { x: x + Math.cos(angle) * length, y: y + Math.sin(angle) * length }));
    const star = sky.lastElementChild as SVGGElement;
    const strands = [...star.querySelectorAll<SVGPathElement>('path')];
    if (still()) {
      // Held: the streak shown where it fell, for a moment.
      star.setAttribute('opacity', '1');
      for (const strand of strands) strand.setAttribute('stroke-dashoffset', String(Number(strand.dataset.dash) - 64));
      later(() => star.remove(), 700);
      return;
    }
    const duration = 640 + Math.random() * 260;
    star.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration, fill: 'forwards' });
    let last: Animation | null = null;
    for (const strand of strands) {
      const dash = Number(strand.dataset.dash);
      last = strand.animate([{ strokeDashoffset: String(dash) }, { strokeDashoffset: String(dash - 118) }], { duration, easing: 'cubic-bezier(.3,.15,.55,1)', fill: 'forwards' });
    }
    if (last) last.onfinish = () => star.remove();
    else star.remove();
  };

  /* ── the candle ── */
  let breaths: number[] = [];
  const breathe = (x: number, out = false) => {
    const now = performance.now();
    breaths = breaths.filter((t) => now - t < 1800);
    breaths.push(now);
    const gutter = out || breaths.length >= 3;
    if (gutter) breaths = [];
    play(gutter ? 'gutter' : 'breath');
    if (gutter && match('candle')) return;
    const gust = screen.querySelector<SVGGElement>('.flame-gust');
    const light = screen.querySelector<SVGElement>('.scene-light');
    const smoke = screen.querySelector<SVGPathElement>('.flame-smoke');
    if (!gust || still()) return;
    // A breath from the left bends the flame to the right, and the other way about.
    const s = x < CANDLE_AT.x ? 1 : -1;
    gust.getAnimations().forEach((a) => a.cancel());
    light?.getAnimations().filter((a) => !(a instanceof CSSAnimation)).forEach((a) => a.cancel());
    if (gutter) {
      gust.animate(eased([
        { transform: 'rotate(0deg) scale(1, 1)' },
        { transform: `rotate(${s * 40}deg) scale(0.5, 0.32)`, offset: 0.1 },
        { transform: `rotate(${s * 12}deg) scale(0.22, 0.14)`, offset: 0.22 },
        { transform: 'rotate(0deg) scale(0.2, 0.12)', offset: 0.58 },
        { transform: 'rotate(0deg) scale(0.75, 1.16)', offset: 0.78 },
        { transform: 'rotate(0deg) scale(1, 1)' },
      ]), { duration: 2600 });
      light?.animate([{ opacity: 1 }, { opacity: 0.12, offset: 0.2 }, { opacity: 0.12, offset: 0.6 }, { opacity: 1 }], { duration: 2600 });
      smoke?.animate([
        { opacity: 0, transform: 'translate(0px, 0px)' },
        { opacity: 0.75, transform: 'translate(0px, -4px)', offset: 0.25 },
        { opacity: 0, transform: `translate(${s * 8}px, -30px)` },
      ], { duration: 1800, delay: 220, easing: 'ease-out' });
      return;
    }
    gust.animate(eased([
      { transform: 'rotate(0deg) scale(1, 1)', easing: 'ease-out' },
      { transform: `rotate(${s * 44}deg) skewX(${s * -10}deg) scale(0.86, 0.76)`, offset: 0.16 },
      { transform: `rotate(${s * -18}deg) scale(1.04, 1.12)`, offset: 0.38 },
      { transform: `rotate(${s * 9}deg) scale(0.97, 0.96)`, offset: 0.58 },
      { transform: `rotate(${s * -3}deg) scale(1.01, 1.02)`, offset: 0.78 },
      { transform: 'rotate(0deg) scale(1, 1)' },
    ]), { duration: 1400 });
    light?.animate([{ opacity: 1 }, { opacity: 0.4, offset: 0.16 }, { opacity: 0.9, offset: 0.4 }, { opacity: 0.7, offset: 0.6 }, { opacity: 1 }], { duration: 1400 });
  };

  /* ── the shelf ── */
  const pullBook = (el: SVGGElement) => {
    if (!still() && el.getAnimations().some((a) => a.playState === 'running')) return;
    const trick = BOOK_TRICKS[Number(el.dataset.book)] ?? 'rise';
    if (trick === 'stand' && Number(el.dataset.lean) > 10) {
      standBook(el);
      return;
    }
    play(trick === 'rock' ? 'shelve' : 'book');
    if (trick !== 'rock') later(() => play('shelve'), still() ? 260 : trick === 'lever' ? 820 : 600);
    if (trick === 'lever') later(spinArmillary, 300);
    if (trick === 'dust') later(() => dust(el), still() ? 0 : 230);
    if (still()) return;
    if (trick === 'rock') {
      el.animate(eased([0, -5, 3.5, -2, 1, 0].map((deg) => ({ transform: `rotate(${deg}deg)` }))), { duration: 720 });
    } else if (trick === 'lever') {
      el.animate(eased([
        { transform: 'rotate(0deg)' },
        { transform: 'translate(0px, -6px) rotate(-7deg)', offset: 0.28 },
        { transform: 'translate(0px, -6px) rotate(-7deg)', offset: 0.7 },
        { transform: 'rotate(0deg)' },
      ]), { duration: 960 });
    } else {
      el.animate(eased([
        { transform: 'translate(0px, 0px)' },
        { transform: 'translate(0px, -12px)', offset: 0.3 },
        { transform: 'translate(0px, -12px)', offset: 0.55 },
        { transform: 'translate(0px, 0px)', offset: 0.8 },
        { transform: 'translate(0px, -1.5px)', offset: 0.9 },
        { transform: 'translate(0px, 0px)' },
      ]), { duration: 760 });
    }
  };

  /** The leaning book stood up straight, or let fall back against its neighbour. */
  const standBook = (el: SVGGElement) => {
    const deg = standAngle(el);
    kept.upright = !kept.upright;
    el.style.transform = kept.upright ? `skewX(${deg}deg)` : '';
    if (kept.upright) match('book');
    if (kept.upright) play('book');
    else later(() => play('lean'), still() ? 0 : 260);
    if (still()) return;
    if (kept.upright) {
      el.animate(eased([{ transform: 'skewX(0deg)' }, { transform: `translate(0px, -3px) skewX(${deg * 1.1}deg)`, offset: 0.6 }, { transform: `skewX(${deg}deg)` }], 'ease-out'), { duration: 420 });
    } else {
      el.animate(eased([
        { transform: `skewX(${deg}deg)`, easing: 'ease-in' },
        { transform: 'skewX(0deg)', offset: 0.55 },
        { transform: `skewX(${-deg * 0.1}deg)`, offset: 0.72 },
        { transform: `skewX(${deg * 0.03}deg)`, offset: 0.88 },
        { transform: 'skewX(0deg)' },
      ], 'ease-out'), { duration: 520 });
    }
  };

  /** A little dust shaken from the top of a book, rising and gone. */
  const dust = (el: SVGGElement) => {
    const fx = svg.querySelector<SVGGElement>('.shelf-fx');
    if (!fx || still()) return;
    const x = Number(el.dataset.x);
    const w = Number(el.dataset.w);
    const top = SHELF_BASE - Number(el.dataset.h) - 12;
    for (let i = 0; i < 8; i++) {
      fx.insertAdjacentHTML('beforeend', `<circle cx="${(x + Math.random() * w).toFixed(1)}" cy="${(top + Math.random() * 6).toFixed(1)}" r="${(1.2 + Math.random() * 1.6).toFixed(1)}" fill="#c9b48a"/>`);
      const mote = fx.lastElementChild as SVGCircleElement;
      const drift = `translate(${((Math.random() - 0.5) * 34).toFixed(1)}px, ${(-14 - Math.random() * 26).toFixed(1)}px)`;
      mote.animate([{ opacity: 0, transform: 'translate(0px, 0px)' }, { opacity: 0.8, offset: 0.15 }, { opacity: 0, transform: drift }], { duration: 1100 + Math.random() * 700, easing: 'ease-out', fill: 'forwards' })
        .onfinish = () => mote.remove();
    }
  };

  const turnHourglass = (el: SVGGElement) => {
    // A press while it is still turning is let go, as a book's is: a new turn would snap it half round.
    if (!still() && el.getAnimations().some((a) => a.playState === 'running')) return;
    kept.turns += 1;
    if (kept.turns % 2) match('glass');
    play('hourglass');
    const was = (kept.turns - 1) * 180;
    el.style.transform = `rotate(${was + 180}deg)`;
    if (still()) return;
    el.animate(eased([
      { transform: `rotate(${was}deg)`, easing: 'ease-in' },
      { transform: `translate(0px, -10px) rotate(${was + 90}deg)`, offset: 0.5, easing: 'ease-out' },
      { transform: `rotate(${was + 180}deg)` },
    ]), { duration: 520 });
  };

  /** The armillary's rings spun on their pivot, slowing to a stop; seen from the chair, a turn is a narrowing and a widening. */
  const spinArmillary = () => {
    const rings = svg.querySelector<SVGGElement>('.armillary-rings');
    play('armillary');
    if (!rings || still()) return;
    rings.getAnimations().forEach((a) => a.cancel());
    const eighths = 24;
    const frames: Keyframe[] = [];
    for (let k = 0; k <= eighths; k++) {
      frames.push({ transform: `scaleX(${Math.cos((k * Math.PI) / 4).toFixed(3)})`, offset: 1 - Math.sqrt(1 - k / eighths) });
    }
    rings.animate(frames, { duration: 2600 });
  };

  const spillJar = (spilled: readonly StudyStone[]) => {
    if (!jar || !stones) return;
    const box = jar.getBBox();
    play('glass');
    play('jar');
    breakJar();
    spilled.forEach(([point, color], i) => {
      stones.insertAdjacentHTML('beforeend', studyStone(point, color));
      const el = stones.lastElementChild as SVGGElement;
      const land = () => { play('set'); if (i === spilled.length - 1) restack(); };
      if (still()) { land(); return; }
      const p = boardPoint(point);
      const dx = box.x + box.width / 2 - p.x;
      const dy = box.y + box.height * .7 - p.y;
      el.animate([
        { transform: `translate(${dx}px, ${dy}px)`, easing: 'ease-out' },
        { transform: `translate(${dx * .6}px, ${dy - 40 - i * 6}px)`, offset: .3, easing: 'ease-in' },
        { transform: 'translate(0px, 0px)', offset: .8, easing: 'ease-out' },
        { transform: 'translate(0px, -9px)', offset: .9, easing: 'ease-in' },
        { transform: 'translate(0px, 0px)' },
      ], { duration: 620 + i * 90, fill: 'backwards' }).onfinish = land;
    });
    refreshHands();
    tell('The jar breaks. Six stones roll out onto the board, and not one of them is green. The green ones were painted on the glass.');
  };

  const shakeJar = (el: SVGGElement) => {
    if (kept.shakes >= JAR_SHAKES) { play('clink'); return; }
    const spilled = shakeStoneJar();
    if (spilled) { spillJar(spilled); return; }
    play('jar');
    if (still()) return;
    el.animate(eased([0, -3, 3, -2, 2, -1, 0].map((deg) => ({ transform: `rotate(${deg}deg)` }))), { duration: 440 });
  };
}
