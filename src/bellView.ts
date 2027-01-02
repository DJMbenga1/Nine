// First, so that every page that follows can lay its own styles over these.
import './bell.css';
import { stoneOut } from './firstGame';
import { relicMedallion, roman, stoneSvg } from './art';
import { readyCodexArt } from './art/codex/shelf';
import { figureArt, tagBack, tagFront } from './art/bellwork';
import { downstairsScene } from './art/downstairs';
import type { StudyToy } from './audio';
import { BELLS, PEAL, bellFinds, turnTag } from './fourthBell';
import { boardOf, CLASSIC } from './game/board';
import { downstairsHatch, downstairsLamp, floorKey } from './coldFloorView';
import { RELIC_DEFS, RELIC_IDS, SPECIAL_TYPES, STONE_DEFS } from './game/defs';
import { INSTRUMENT_DEFS } from './game/instruments';
import type { StudyStone } from './art/study';
import { RACKS_SHOWN, STONES_SHOWN, lostThings, type LostThings } from './lostThings';
import { coverArt } from './art/copywork';
import { HAND, copyFinds } from './copyists';
import { chartArt } from './art/skywork';
import { skyFinds } from './constellation';
import { automatonFinds } from './automaton';
import { counterWords, farPiece, recordPiece } from './practitionerView';
import { showMeasures } from './automatonView';
import { practitionerFinds, type Counter } from './practitioner';
import { omenPlate } from './art/plates';
import { BACK_OF, ashSight, seeBack, tenthFinds } from './tenthInk';
import { schoolFinds } from './lastSchool';
import { STILL_NEWS, platesReady, showOmens, showPlates, stillReady, tenthHands } from './tenthView';
import { company, saucer, still } from './art/tenthwork';
import { OMEN_DEFS } from './game/omens';

/**
 * The pages of The Fourth Bell: the tag, the figure in the panel, a way to do by keyboard what the hand
 * does in the study, and the room downstairs with its cabinet and its table.
 */

type Play = (kind: StudyToy, step?: number) => void;

export function openPage(className: string, title: string, body: string, wire?: (dialog: HTMLDialogElement) => void): HTMLDialogElement {
  const dialog = document.createElement('dialog');
  dialog.className = `bell-page ${className}`;
  dialog.setAttribute('aria-labelledby', 'bell-page-title');
  dialog.innerHTML = `<header><h2 id="bell-page-title">${title}</h2><button type="button" data-close aria-label="Close">×</button></header>${body}`;
  // The page's own blank paper is the dialog too. Only a press and a release both off the page put it away.
  const off = (event: MouseEvent) => {
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    return event.target === dialog && (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom);
  };
  let pressedOff = false;
  dialog.addEventListener('pointerdown', (event) => { pressedOff = off(event); });
  dialog.addEventListener('click', (event) => {
    if ((pressedOff && off(event)) || (event.target as Element).closest('[data-close]')) dialog.close();
    pressedOff = false;
  });
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.body.append(dialog);
  wire?.(dialog);
  dialog.showModal();
  return dialog;
}

/* ───────────── the tag and the figure ───────────── */

export function showTag(play: Play): void {
  const free = bellFinds().open;
  openPage('bell-tag-page', 'The bell by the board', `<p>${free ? 'The string is gone. The tag is still here.' : 'The clapper is bound with string. A tag hangs from the end of it.'}</p>
    <div class="bell-tag-face">${tagFront()}</div>
    <p class="bell-keys"><button type="button" data-turn>Turn the tag over</button></p>`, (dialog) => {
    let back = false;
    dialog.querySelector('[data-turn]')!.addEventListener('click', (event) => {
      back = !back;
      if (back) turnTag();
      play('paper');
      dialog.querySelector('.bell-tag-face')!.innerHTML = back ? tagBack(PEAL) : tagFront();
      (event.currentTarget as HTMLElement).textContent = back ? 'Turn it back' : 'Turn the tag over';
    });
  });
}

export function showFigure(play: Play): void {
  play('creak');
  openPage('bell-figure-page', 'Behind the panel', `<p>The panel is a small door. It will not open any farther. A board is inlaid on the inside of it.</p>
    <div class="bell-figure-face">${figureArt()}</div>`);
}

/** When the key that was pressed is gone, the focus goes to the one that closes the page. */
export function keepFocus(dialog: HTMLElement): void {
  if (!dialog.contains(document.activeElement)) dialog.querySelector<HTMLElement>('[data-close]')?.focus({ preventScroll: true });
}

/* ───────────── the study by keyboard ───────────── */

const RINGS = ['outer', 'middle', 'inner', 'innermost'];
const COMPASS = ['northwest', 'north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west'];
/** How many of nine, at the head of a sentence. */
export const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
export const pointWords = (i: number) => `${RINGS[Math.floor(i / 8)]} square, ${COMPASS[i % 8]}`;

/** The quill, once it has taken a copyist's ink. */
function quillKey(): string {
  const { matched, dipped, ink } = copyFinds();
  if (!matched) return '';
  return `<button type="button" data-hand-quill>${dipped ? `Touch the quill, ${ink === 'all' ? 'black' : HAND[ink].ink}` : 'Touch the dripping quill'}</button>`;
}

/** The same quill as a small key, for narrow screens where the picture of it is past the edge. */
export function quillButton(): string {
  const { matched, dipped, ink } = copyFinds();
  return matched ? `<button type="button" class="quill-key" data-hand-quill>Quill: ${dipped ? (ink === 'all' ? 'black' : HAND[ink].ink) : 'dripping'}</button>` : '';
}

/** Out of sight until the keyboard reaches it: the bells, the stones on the old board, and the low door. */
export function studyHands(stones: readonly StudyStone[]): string {
  const { rung, open: opened } = bellFinds();
  const on = new Map(stones);
  return `<div class="study-hands" role="group" aria-label="Things in the study">
    <span>Bells</span>${BELLS.map((bell) => `<button type="button" data-hand-bell="${bell.weight}">Ring the ${bell.name} bell, ${bell.numeral}</button>`).join('')}
    <span class="hands-note">One hook is empty.</span>
    ${quillKey()}
    ${skyFinds().stars.length ? '<button type="button" data-act="sky">Look out of the window</button>' : ''}
    ${automatonFinds().looks ? '<button type="button" data-hand-portrait>Touch the portrait</button>' : ''}
    ${tenthHands()}
    <label>Stone <select data-hand-from>${stones.map(([i, color]) => `<option value="${i}">${color}, ${pointWords(i)}</option>`).join('')}</select></label>
    <label>Move to <select data-hand-to>${CLASSIC.points.map((_, i) => (on.has(i) ? '' : `<option value="${i}">${pointWords(i)}</option>`)).join('')}</select></label>
    <button type="button" data-hand-move>Move the stone</button>
    ${stoneOut() ? '<button type="button" data-act="first-game">Touch the green stone: The First Game</button>' : ''}
    ${schoolFinds().open ? '<button type="button" data-act="school">Go through to The Last School</button>' : ''}
    ${opened ? '<button type="button" data-act="downstairs">Go down the stair</button>' : rung ? '<button type="button" data-act="bell-figure">Look behind the panel</button>' : ''}
  </div>`;
}

/* ───────────── downstairs ───────────── */

const GREETING = [
  'You found the stair. There are considerably fewer interruptions down here.',
  'Mind the last step. It is lower than the others.',
  'I do most of my real work down here. The other counter is for customers.',
  'Upstairs they want to buy things. Down here I only have to keep them.',
  'Those are the roots of your plant. I trim them now and then. I hope that is all right.',
];
const CHAIR = [
  'That counter is not mine.',
  'It was here when I moved in.',
  'I have not touched the chair.',
  'I would rather not say. I am sorry.',
];

const line = (lines: readonly string[], n: number) => lines[(Math.max(1, n) - 1) % lines.length];

export function downstairsMarkup(visits: number, at: Counter = 'bare'): string {
  const other = counterWords(at);
  return `<div class="screen below" data-visits="${visits}">
    <div class="below-stage">${downstairsScene(visits, at, {
    behind: ashSight() ? company() : '',
    counter: downstairsHatch() + (stillReady() ? saucer(735, 600) : '') + (stillReady() || tenthFinds().ink ? still(860, 600, 0.72) : ''),
  })}</div>
    <section class="below-page" aria-labelledby="below-title">
      <h2 id="below-title" tabindex="-1">The Downstairs Workshop</h2>
      <p class="below-line" role="status">${line(GREETING, visits)}</p>
      ${visits === 1 ? '<p class="below-news">He now offers <b>Reservation</b>. Once an Attempt, set one unsold ware apart. It will be in the next Workshop beside the others.</p>' : ''}
      ${ashSight() ? '<p class="below-news">There are eight people standing behind him. “You can see them, then,” he says. “I have only ever been able to count them.”</p>' : ''}
      ${stillReady() ? `<p class="below-news">${STILL_NEWS}</p>` : ''}
      ${downstairsLamp()}
      ${other.news ? `<p class="below-news">${other.news}</p>` : ''}
      <nav aria-label="Downstairs">
        <button type="button" data-act="lost-things">Cabinet of Lost Things</button>
        <button type="button" data-act="examination">Examination table</button>
        <button type="button" data-act="other-counter">${other.key}</button>
        ${schoolFinds().lifted ? `<button type="button" data-act="${schoolFinds().open ? 'school' : 'tablet'}">${schoolFinds().open ? 'The Last School' : 'The clay tablet'}</button>` : ''}
        ${stillReady() ? '<button type="button" data-act="tenth-still">The still</button>' : ''}
        ${floorKey()}
        <button type="button" data-act="ninth-bell">Ring the bell, IX</button>
        <button type="button" data-act="title">Return upstairs</button>
      </nav>
    </section>
  </div>`;
}

export function wireDownstairs(screen: HTMLElement): void {
  screen.querySelector<HTMLElement>('#below-title')?.focus({ preventScroll: true });
}

let asked = 0;
export function askAboutChair(screen: HTMLElement): void {
  const said = screen.querySelector('.below-line');
  if (!said) return;
  said.textContent = line(CHAIR, ++asked);
  // In a short window the page may be scrolled down to the key.
  said.scrollIntoView({ block: 'nearest' });
}

/* ───────────── the cabinet ───────────── */

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function cabinetPages(lost: LostThings): { id: string; name: string; body: string }[] {
  const left = RELIC_IDS.filter((id) => lost.offered[id]).sort((a, b) => lost.offered[b]! - lost.offered[a]!);
  const cuts = SPECIAL_TYPES.filter((type) => lost.inscriptions[type]);
  const none = (words: string) => `<p class="lost-empty">${words}</p>`;
  return [
    { id: 'offered', name: 'Offered and left', body: left.length
      ? `<p>${plural(left.length, 'relic')} you were offered and did not take.</p><ul class="lost-relics">${left.map((id) => `<li><span aria-hidden="true">${relicMedallion(id)}</span><b>${RELIC_DEFS[id].name}</b><i>${lost.offered[id] === 1 ? 'once' : `${lost.offered[id]} times`}</i></li>`).join('')}</ul>`
      : none('Relics you are offered and leave behind are put in here.') },
    { id: 'culled', name: 'Culled stones', body: lost.culled
      ? `<p>${plural(lost.culled, 'stone')} culled${lost.culled > lost.stones.length ? `. The latest ${Math.min(STONES_SHOWN, lost.stones.length)} are on top` : ''}.</p><ul class="lost-stones">${lost.stones.map((stone) => `<li>${stoneSvg(stone)}<i>${stone.baseValue}</i></li>`).join('')}</ul>`
      : none('Stones you have culled are put in here.') },
    { id: 'cuts', name: 'Lost inscriptions', body: cuts.length
      ? `<p>These went with the stones they were cut into.</p><ul class="lost-relics">${cuts.map((type) => `<li><span aria-hidden="true">${stoneSvg({ id: `lost-${type}`, color: 'red', type })}</span><b>${STONE_DEFS[type].name}</b><i>${lost.inscriptions[type]}</i></li>`).join('')}</ul>`
      : none('When an inscribed stone is culled or shattered, its inscription is written down in here.') },
    { id: 'racks', name: 'Old racks', body: lost.racks.length
      ? `<p>${lost.racks.length === RACKS_SHOWN ? `The last ${RACKS_SHOWN} racks` : plural(lost.racks.length, 'rack')}, as they hung when the Attempt ended.</p>${lost.racks.map((rack) => `<section class="lost-rack"><h3>${rack.won ? 'The Ninth completed' : `Lost in Measure ${roman(rack.round)}`}</h3>
        <p>${boardOf(rack.board).name}, ${INSTRUMENT_DEFS[rack.device]?.name ?? ''}</p><ul>${rack.relics.map((id) => `<li title="${RELIC_DEFS[id].name}"><span aria-hidden="true">${relicMedallion(id)}</span><span class="lost-name">${RELIC_DEFS[id].name}</span></li>`).join('')}</ul></section>`).join('')}`
      : none('When an Attempt ends, its rack is hung in here.') },
  ];
}

export function showCabinet(play: Play): void {
  const pages = cabinetPages(lostThings());
  play('drawer');
  openPage('lost-page', 'The Cabinet of Lost Things', `<nav aria-label="Drawers">${pages.map((page) => `<button type="button" data-drawer="${page.id}">${page.name}</button>`).join('')}</nav><div class="lost-drawer" tabindex="0" role="region" aria-live="polite"></div>`, (dialog) => {
    const drawer = dialog.querySelector<HTMLElement>('.lost-drawer')!;
    const pull = (id: string) => {
      const page = pages.find((entry) => entry.id === id)!;
      drawer.innerHTML = page.body;
      drawer.setAttribute('aria-label', page.name);
      drawer.scrollTop = 0;
      for (const key of dialog.querySelectorAll<HTMLElement>('[data-drawer]')) key.setAttribute('aria-pressed', String(key.dataset.drawer === id));
    };
    pull('offered');
    dialog.querySelector('nav')!.addEventListener('click', (event) => {
      const key = (event.target as Element).closest<HTMLElement>('[data-drawer]');
      if (!key) return;
      play('drawer');
      pull(key.dataset.drawer!);
    });
  });
}

/* ───────────── the examination table ───────────── */

interface Piece {
  id: string;
  name: string;
  front: () => string;
  back: () => string;
}

const blankBack = (label: string) => `<div class="piece-blank" role="img" aria-label="The back of ${label}. It is blank."></div>`;

const chartBack = '<div class="piece-blank piece-written"><p>Three to a side. We never filled the fourth. We thought somebody might come.</p></div>';

/** The three plates the moth led to. By ash sight there is another plate on the back of each. */
function plates(): Piece[] {
  const { marks, proof } = tenthFinds();
  if (!marks.length && !proof) return [];
  const on = { codex: 'great-forgetting', window: 'black-sun', portrait: 'unwritten' } as const;
  return marks.map((where) => {
    const front = on[where];
    const name = OMEN_DEFS[front].name;
    return {
      id: front, name: `the plate of ${name}`, front: () => omenPlate(front) ?? '',
      back: () => (ashSight() ? `<div class="ash-back">${omenPlate(BACK_OF[front]) ?? ''}</div>` : blankBack(`the plate of ${name}`)),
    };
  });
}

/** What has been found. Later mysteries add their own pieces here. */
export function pieces(): Piece[] {
  return [
    { id: 'tag', name: 'the bell’s tag', front: tagFront, back: () => tagBack(PEAL) },
    { id: 'figure', name: 'a rubbing of the panel', front: figureArt, back: () => blankBack('the rubbing') },
    { id: 'tenth', name: 'a drawing of a tenth board', front: () => readyCodexArt('slip-tenth-board'), back: () => blankBack('the drawing') },
    ...(copyFinds().bound ? [{ id: 'copyists', name: 'the three hands, bound', front: () => coverArt('The Three Copyists'), back: () => blankBack('the book') }] : []),
    ...(skyFinds().charted ? [{ id: 'chart', name: 'the star chart', front: () => chartArt(), back: () => chartBack }] : []),
    ...plates(),
    ...(practitionerFinds().record ? [{ id: 'record', name: 'the back of a closing record', front: recordPiece, back: () => blankBack('the record') }] : []),
    ...(practitionerFinds().open ? [{ id: 'far', name: 'a drawing from the second chair', front: farPiece, back: () => '<div class="piece-blank piece-written"><p>You sit very still when you are thinking. I had time to do the hands.</p></div>' }] : []),
  ];
}

interface Lie { x: number; y: number; turn: number; flipped: boolean; top: number }
/** How the pieces were left, while the game is open. */
const lies = new Map<string, Lie>();
/** Where a paper is first laid: three rows of three, and the tenth between two of the first row. */
export function firstLie(i: number): Lie {
  const row = Math.floor(i / 3) % 3;
  const more = Math.floor(i / 9);
  return { x: 3 + (i % 3) * 31 + row * 4 + more * 47, y: 13 + (i % 2) * 8 + row * 24 - more * 17, turn: 0, flipped: false, top: i };
}

export function showExamination(play: Play): void {
  play('paper');
  const found = pieces();
  found.forEach((piece, i) => {
    if (!lies.has(piece.id)) lies.set(piece.id, firstLie(i));
  });
  openPage('exam-page', 'The examination table', `<p>Papers you find are kept here. Drag them, or choose one and use the arrow keys. Hold one over another against the lamp.</p>
    <div class="exam-cloth">${found.map((piece) => `<button type="button" class="exam-piece" data-piece="${piece.id}"></button>`).join('')}</div>
    <p class="exam-said" role="status"></p>
    <p class="bell-keys">${platesReady() ? '<button type="button" data-tenth="plates">Lay the three plates together</button>' : ''}<button type="button" data-tenth="omens"${tenthFinds().backs.length ? '' : ' hidden'}>The plates that were never bound</button>${automatonFinds().opened ? '<button type="button" data-tenth="measures">Measures on paper</button>' : ''}</p>
    <div class="bell-keys" role="group" aria-label="The chosen paper"><button type="button" data-do="turn">Turn</button><button type="button" data-do="flip">Turn over</button><button type="button" data-do="lamp" aria-pressed="false">Light from below</button></div>`, (dialog) => {
    const cloth = dialog.querySelector<HTMLElement>('.exam-cloth')!;
    let chosen = found[0].id;
    let drag: { id: string; pointer: number; dx: number; dy: number } | null = null;
    const draw = (id: string, face = false) => {
      const piece = found.find((entry) => entry.id === id)!;
      const lie = lies.get(id)!;
      const el = cloth.querySelector<HTMLElement>(`[data-piece="${id}"]`)!;
      if (face || !el.firstChild) el.innerHTML = lie.flipped ? piece.back() : piece.front();
      el.style.left = `${lie.x}%`;
      el.style.top = `${lie.y}%`;
      el.style.rotate = `${lie.turn}deg`;
      el.style.zIndex = String(lie.top);
      el.setAttribute('aria-label', `${piece.name[0].toUpperCase()}${piece.name.slice(1)}, ${lie.flipped ? 'back' : 'front'}${lie.turn ? `, turned ${lie.turn} degrees` : ''}`);
      el.setAttribute('aria-pressed', String(id === chosen));
    };
    const choose = (id: string) => {
      chosen = id;
      lies.get(id)!.top = Math.max(...[...lies.values()].map((lie) => lie.top)) + 1;
      for (const piece of found) draw(piece.id);
    };
    const shift = (lie: Lie, x: number, y: number) => {
      lie.x = Math.max(-6, Math.min(80, x));
      lie.y = Math.max(-6, Math.min(76, y));
    };
    const act = (what?: string) => {
      const lie = lies.get(chosen)!;
      if (what === 'turn') lie.turn = (lie.turn + 45) % 360;
      else if (what === 'flip') lie.flipped = !lie.flipped;
      else return;
      play('paper');
      draw(chosen, what === 'flip');
      if (what === 'flip') turnedOver(chosen);
    };
    /** The back of one of the three plates, seen in ash. */
    const turnedOver = (id: string) => {
      const said = dialog.querySelector<HTMLElement>('.exam-said')!;
      said.textContent = '';
      if (!(id in BACK_OF) || !lies.get(id)!.flipped) return;
      const front = id as keyof typeof BACK_OF;
      if (!ashSight()) {
        said.textContent = 'The back is blank.';
        return;
      }
      if (seeBack(front)) play('chime');
      said.textContent = `On the back, in ash, is a plate that is not in the Codex: ${OMEN_DEFS[BACK_OF[front]].name}.`;
      dialog.querySelector<HTMLElement>('[data-tenth="omens"]')!.hidden = false;
    };
    dialog.addEventListener('click', (event) => {
      const what = (event.target as Element).closest<HTMLElement>('[data-tenth]')?.dataset.tenth;
      if (!what) return;
      dialog.close();
      if (what === 'measures') showMeasures(play);
      else if (what === 'plates') showPlates(play);
      else showOmens(play);
    });
    for (const piece of found) draw(piece.id, true);
    for (const piece of found) turnedOver(piece.id);
    // Chosen by a press, not by the focus: on the way to the keys below, Tab passes over every paper after it.
    const pressed = (event: Event) => {
      const id = (event.target as Element).closest<HTMLElement>('[data-piece]')?.dataset.piece;
      if (id && id !== chosen) choose(id);
    };
    cloth.addEventListener('click', pressed);
    cloth.addEventListener('pointerdown', (event) => {
      const el = (event.target as Element).closest<HTMLElement>('[data-piece]');
      if (!el || event.button !== 0 || (drag && drag.pointer !== event.pointerId)) return;
      const id = el.dataset.piece!;
      const box = cloth.getBoundingClientRect();
      const lie = lies.get(id)!;
      choose(id);
      drag = { id, pointer: event.pointerId, dx: event.clientX - (lie.x / 100) * box.width, dy: event.clientY - (lie.y / 100) * box.height };
      el.setPointerCapture(event.pointerId);
    });
    cloth.addEventListener('pointermove', (event) => {
      if (drag?.pointer !== event.pointerId) return;
      const box = cloth.getBoundingClientRect();
      shift(lies.get(drag.id)!, ((event.clientX - drag.dx) / box.width) * 100, ((event.clientY - drag.dy) / box.height) * 100);
      draw(drag.id);
    });
    for (const end of ['pointerup', 'pointercancel']) cloth.addEventListener(end, (event) => {
      if (drag?.pointer === (event as PointerEvent).pointerId) drag = null;
    });
    cloth.addEventListener('keydown', (event) => {
      const step = ({ ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] } as Record<string, number[]>)[event.key];
      if (!step) return;
      event.preventDefault();
      pressed(event);
      const lie = lies.get(chosen)!;
      shift(lie, lie.x + step[0], lie.y + step[1]);
      draw(chosen);
    });
    dialog.querySelector('.bell-keys[role=group]')!.addEventListener('click', (event) => {
      const key = (event.target as Element).closest<HTMLElement>('[data-do]');
      if (key?.dataset.do === 'lamp') key.setAttribute('aria-pressed', String(cloth.classList.toggle('lit')));
      else act(key?.dataset.do);
    });
  });
}
