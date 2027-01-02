import { roman } from './art';
import { STROKE_NUMERALS, gazeArt, headArt, keyArt, readArt, slipArt, stripArt } from './art/headwork';
import type { StudyToy } from './audio';
import {
  STROKE_NAMES, automatonFinds, fitBrassKey, portraitState, readBack, stripAhead, touchPortrait, turnBlackKey,
} from './automaton';
import { keepFocus, openPage } from './bellView';
import { paperBoard, plainNumber, pointName, stoneWords } from './copyistView';
import { turnPage } from './doubleTap';
import { boardOf } from './game/board';
import { FORMATION_DEFS } from './game/defs';
import { INSTRUMENT_DEFS } from './game/instruments';
import type { BoardId, Color, InkMark } from './game/types';
import { KEPT, keepSheet, measureSheets, type Written } from './measures';
import { motionStill } from './settings';
import './automaton.css';

/**
 * The pages of The Sleeping Automaton: the head face to face, which shows whatever it has got to, the key
 * from behind the portrait, and the Measures that are written down once The Scribe is out.
 */

type Play = (kind: StudyToy, step?: number) => void;
/** What the player has to hand: The Black Key, or the counter to ask for it at. */
export interface AtHand { blackKey: boolean; workshop: boolean }

const cap = (words: string) => words[0].toUpperCase() + words.slice(1);
const colorWords = (color: Color) => (color === 'prismatic' ? 'any color' : color);
const markWords = (board: BoardId, { pos, color }: InkMark) => `${colorWords(color)}, ${pointName(board, pos)}`;
const aside = (words: string) => `<p class="head-aside">${words}</p>`;

/* ───────────── the portrait ───────────── */

/** Show the study's portrait as it is now. */
export function hangPortrait(): void {
  const study = document.querySelector<HTMLElement>('.screen.study');
  if (study) study.dataset.portrait = portraitState();
}

/** Touch the portrait. Returns what to say, or null when it is only a picture. */
export function pressPortrait(play: Play): string | null {
  const answer = touchPortrait();
  if (!answer) return null;
  hangPortrait();
  if (answer === 'key') {
    play('clink');
    showKey(play);
    return 'Behind the portrait there was a small brass key.';
  }
  play(answer === 'asleep' ? 'creak' : 'tick');
  const { opened, slip, strip } = automatonFinds();
  return answer === 'asleep' ? `The portrait closes its eyes.${opened || slip || strip ? '' : ' It seems to be asleep.'}` : 'The portrait opens its eyes.';
}

/** The portrait as a small key, for narrow screens where the picture of it is past the edge. */
export function portraitButton(): string {
  const { looks, asleep, heard, key, opened } = automatonFinds();
  return looks && !opened ? `<button type="button" class="quill-key portrait-button" data-hand-portrait>Portrait${heard && !key ? '' : asleep ? ': asleep' : ': awake'}</button>` : '';
}

export const portraitNews = (): string => (portraitState().includes('key') ? 'Something small and brass is hanging below the portrait.' : '');

function showKey(play: Play): void {
  openPage('head-page', 'A small brass key', `<div class="head-key">${keyArt()}</div><p>There is a seven on it. It is about the size of the keyhole in the Automaton’s plinth.</p>
    <p class="bell-keys"><button type="button" data-try>Try it in the Automaton</button></p>`, (dialog) => {
    dialog.querySelector('[data-try]')!.addEventListener('click', () => {
      dialog.close();
      showAutomaton(play, { blackKey: false, workshop: false });
    });
  });
}

/* ───────────── in the Workshop and at the table ───────────── */

/** A line beneath the wares, when the last Measure was played with the Automaton. */
export function automatonDen(): string {
  const { last, asleep, strip, slip, turned, opened } = automatonFinds();
  if (opened || !last) return '';
  const said = turned ? 'It has stopped, and it is waiting to be asked.'
    : slip ? 'A slip of paper is hanging out of its mouth.'
    : strip ? (strip.ticks.some(Boolean) ? `${strip.ticks.filter(Boolean).length === 1 ? 'One of the three marks on its strip is' : 'Two of the three marks on its strip are'} ticked.` : 'It has the quill in its hand, and has written three marks on a strip of paper.')
    : asleep ? 'It has taken the quill from behind its ear.'
    : 'Its eyes rest on one point of the board, then another, then a third.';
  return `<section class="den-relic den-head"><h3>${INSTRUMENT_DEFS.automaton.name}</h3><p class="den-relic-rule">${said}</p>
    <div class="tray-row"><button type="button" class="key tray-key" data-act="automaton"><span>Look closer</span></button></div></section>`;
}

export interface MemoMark extends InkMark { index: number; in: number | null; ticked?: boolean }
/** The strip's marks as they lie on the board, one numeral each. */
export function memoKey(board: BoardId, strokes = 0): MemoMark[] {
  const { strip, slip } = automatonFinds();
  const ticked = strip && !slip && strip.board === board ? strip.marks.flatMap((mark, index) => (strip.ticks[index] ? [{ ...mark, index, in: null, ticked: true }] : [])) : [];
  return [...ticked, ...stripAhead(board, strokes)];
}
export const memoWords = ({ color, index, in: left, ticked }: MemoMark): string => ticked
  ? `<p><b>${INSTRUMENT_DEFS.automaton.name}’s strip.</b> ${STROKE_NUMERALS[index]} is ticked.</p>`
  : `<p><b>${INSTRUMENT_DEFS.automaton.name}’s strip.</b> ${cap(colorWords(color))} here, with ${left === null ? `the ${STROKE_NAMES[index]} placement or slide of a Measure. That has passed in this one` : left === 1 ? 'your next placement or slide' : `your ${STROKE_NAMES[index]} placement or slide`}.</p>`;

/** The line in the Workshop after a visit to the head. It is gone once the head has been opened. */
function redrawDen(): void {
  const den = document.querySelector('.den-head');
  if (!den) return;
  const focused = den.contains(document.activeElement);
  den.outerHTML = automatonDen();
  if (focused) (document.querySelector<HTMLElement>('.den-head button') ?? document.querySelector<HTMLElement>('.den-bar button'))?.focus({ preventScroll: true });
}

/* ───────────── face to face ───────────── */

const listMarks = (board: BoardId, marks: readonly InkMark[], ticks: readonly boolean[]) => `<ol class="head-marks">${marks.map((mark, i) =>
  `<li><b>${STROKE_NUMERALS[i]}</b> <span>${cap(markWords(board, mark))}</span> <i>${ticks[i] ? 'Ticked' : ''}</i></li>`).join('')}</ol>`;

export function showAutomaton(play: Play, hand: AtHand): void {
  play('tick');
  openPage('head-page', INSTRUMENT_DEFS.automaton.name, '<div class="head-body"></div>', (dialog) => {
    const body = dialog.querySelector<HTMLElement>('.head-body')!;
    let read = 0;
    const draw = (words = '', focus = '') => {
      const { looks, last, asleep, strip, slip, turned, heard, key, opened } = automatonFinds();
      let side = '';
      let said = words;
      let label = 'The brass head, face to face. There is a quill behind its ear and a keyhole in its plinth.';
      if (opened) {
        label = 'The brass head with its crown hinged back. Inside is a smaller device, with three inkwells and a roll of paper.';
        said ||= 'The crown is hinged back. The place where The Scribe sat is still warm.';
        side = `${aside('“There it is,” says the Shopkeeper. “My hour. Eleven to twelve, I think. I had put it down somewhere.”')}
          <p>The Scribe is in the cabinet with the other devices. From now on it also writes down your Measures, whatever you play with.</p>
          <p class="bell-keys"><button type="button" data-measures>Measures on paper</button></p>`;
      } else if (key) {
        said ||= 'It is waiting. The keyhole is in the front of the plinth.';
        side = '<div class="head-key">' + keyArt() + '</div><p class="bell-keys"><button type="button" data-fit>Fit the brass key</button></p>';
      } else if (turned) {
        side = read || heard ? `${readArt(read || 3)}` : '';
        said ||= heard ? 'Blue on the top left corner. Blue on the top right. Blue between them. It is the first mill of the First Lesson.' : '“Would you like me to read it back?”';
        side += heard && !read ? `${aside('Something fell down behind the portrait in your study while it was talking.')}`
          : heard || read ? '' : '<p class="bell-keys"><button type="button" data-read>Yes, please</button></p>';
      } else if (slip) {
        label = 'The brass head with a slip of paper in its mouth. A small cobweb is scratched into the corner of the plinth.';
        said ||= 'The third tick is made, and a slip of paper comes out of its mouth. The cobweb on it is the mark of Dormancy. The same mark is scratched into the plinth, no bigger than a thumbnail.';
        side = slipArt() + (hand.blackKey ? '<p class="bell-keys"><button type="button" data-turn>Turn The Black Key in the mark</button></p>'
          : hand.workshop ? `${aside('“That wants The Black Key,” says the Shopkeeper. “It lifts one Affliction. You can borrow mine.”')}<p class="bell-keys"><button type="button" data-turn>Borrow The Black Key</button></p>`
          : aside('The Black Key lifts one Affliction. The Shopkeeper will lend you his at any Workshop.'));
      } else if (strip) {
        const words = strip.marks.map((mark, i) => `${STROKE_NUMERALS[i]}, ${markWords(strip.board, mark)}${strip.ticks[i] ? ', ticked' : ''}`).join('. ');
        said ||= `It has written on a strip of paper: ${boardOf(strip.board).name}, with three points circled.`;
        side = stripArt(`A board with three circled points. ${words}.`) + listMarks(strip.board, strip.marks, strip.ticks)
          + aside('“Your second, your fourth and your sixth, I should think,” says the Shopkeeper. “Placements or slides. It never did count the ones you throw away.”')
          + '<p>A wild stone will do for any color. Each tick stays, so there is no need to answer all three in one Measure.</p>';
      } else if (asleep) {
        said ||= 'The portrait is asleep. The Automaton has taken the quill from behind its ear, and is waiting for you to finish a Measure.';
      } else if (last) {
        said ||= 'Its eyes rest on one point of the board, then another, then a third. You placed a stone on each of them. It takes no notice of the ones you slid.';
        side = gazeArt(last.board, last.marks, `Its eyes rest on: ${last.marks.map(({ pos }) => pointName(last.board, pos)).join('; ')}`)
          + aside(looks < 2 ? '“It counts,” says the Shopkeeper. “I have often thought it would like to write things down.”'
            : '“It will not write a word while that portrait is looking,” says the Shopkeeper. “The one in your study. I have tried reasoning with both of them.”');
      } else {
        said ||= 'It counts your placements, and gives back an action for every third. Its eyes follow the stones. There is a quill behind its ear, quite dry, and a keyhole in its plinth.';
        side = aside('“Play a Measure with it,” says the Shopkeeper. “Then look at its eyes.”');
      }
      body.innerHTML = `<div class="head-face">${headArt(label)}</div><div class="head-side"><p class="head-said" role="status">${said}</p>${side}</div>`;
      if (focus) body.querySelector<HTMLElement>(focus)?.focus();
    };
    draw();
    const recite = () => {
      const lines = ['“Blue. The top left corner.”', '“Blue. The top right corner.”', '“Blue. Between them.” It is the first mill of the First Lesson. It stops, and something drops behind the portrait in your study.'];
      read += 1;
      if (read === 3) {
        readBack();
        hangPortrait();
      }
      play(read === 3 ? 'mill' : 'set');
      draw(lines[read - 1]);
      keepFocus(dialog);
      if (read < 3) window.setTimeout(() => { if (dialog.isConnected) recite(); }, motionStill() ? 900 : 1500);
      else {
        read = 0;
        play('clink');
      }
    };
    body.addEventListener('click', (event) => {
      const pressed = (event.target as Element).closest<HTMLElement>('button');
      if (!pressed) return;
      turnPage();
      if (pressed.dataset.turn !== undefined) {
        turnBlackKey();
        play('grind');
        draw('The mark comes away under the key. The mechanism stops, and the quill drops. For the first time, it speaks. “Would you like me to read it back?”', '[data-read]');
      } else if (pressed.dataset.read !== undefined) recite();
      else if (pressed.dataset.fit !== undefined && fitBrassKey()) {
        play('stair');
        draw('The key turns seven times. The crown of the head swings back on a hinge. There is another device inside it, with three inkwells and a roll of paper. The Scribe has been in there all along.', '[data-measures]');
      } else if (pressed.dataset.measures !== undefined) {
        dialog.close();
        redrawDen();
        showMeasures(play);
      }
    });
    dialog.addEventListener('close', redrawDen, { once: true });
  });
}

/* ───────────── Measures on paper ───────────── */

export function writtenWords(step: Written, board: BoardId): string {
  const stone = step.stone ? cap(stoneWords(step.stone)) : 'A stone';
  const to = step.to == null ? '' : pointName(board, step.to);
  if (step.kind === 'place' || step.kind === 'exchange') return to ? `${stone}, placed on ${to}.` : `${stone}, placed.`;
  if (step.kind === 'discard') return `${stone}, discarded.`;
  if (step.kind === 'move' || step.kind === 'pull' || step.kind === 'procession') return step.from != null && to ? `${stone}, moved from ${pointName(board, step.from)} to ${to}.` : `${stone}, moved.`;
  return ({ wheel: 'A ring turned.', altar: 'A stone was given up.', invert: 'The board was turned.', transmute: 'A stone was changed.', retort: 'Stones were changed.' } as Record<string, string>)[step.kind] ?? '';
}

export function showMeasures(play: Play): void {
  if (!automatonFinds().opened) return;
  play('paper');
  const title = 'Measures on paper';
  if (!measureSheets().length) {
    openPage('copy-page', title, '<p>Nothing is written down yet. Every Measure you play from now on will be, with any device. The latest nine are always here, and you can keep nine more.</p>');
    return;
  }
  openPage('copy-page paper-page best-page', title, '<ol class="best-list"></ol><section class="best-sheet"></section>', (dialog) => {
    const list = dialog.querySelector<HTMLElement>('.best-list')!;
    const paper = dialog.querySelector<HTMLElement>('.best-sheet')!;
    let chosen = 0;
    let at = 0;
    let note = '';
    let sheets = measureSheets();
    const draw = (focus = '') => {
      sheets = measureSheets();
      const sheet = sheets[chosen];
      const step = sheet.steps[at];
      list.innerHTML = sheets.map((entry, i) => `<li><button type="button" data-sheet="${i}" aria-pressed="${i === chosen}"><b>Measure ${roman(entry.round)}${BigInt(entry.score) >= BigInt(entry.target) ? '' : ', lost'}</b> <span>${boardOf(entry.board).name}, ${INSTRUMENT_DEFS[entry.device].name}${entry.kept ? '. Kept' : ''}</span></button></li>`).join('');
      const total = sheet.steps.slice(0, at + 1).reduce((sum, { points }) => sum + BigInt(points), 0n);
      const end = at === sheet.steps.length - 1;
      paper.innerHTML = `<div class="paper-table">${paperBoard(sheet.board, step.board, { lines: step.lines, turns: step.turns })}
        <div class="paper-side"><div role="status"><p>${writtenWords(step, sheet.board)}</p>${step.names.length ? `<h3>${step.names.map((name) => FORMATION_DEFS[name].name).join(' and ')}</h3>` : ''}
          ${BigInt(step.points) ? `<p class="best-points">+${plainNumber(BigInt(step.points))}</p>` : ''}<p>${plainNumber(total)} of ${plainNumber(BigInt(sheet.target))}</p></div>
        <div class="bell-keys paper-keys"><button type="button" data-step="-1" ${at ? '' : 'disabled'}>Back</button><span>${at + 1} of ${sheet.steps.length}</span><button type="button" data-step="1" ${end ? 'disabled' : ''}>Next</button></div>
        <div class="bell-keys paper-keys"><button type="button" data-keep aria-pressed="${sheet.kept}">${sheet.kept ? 'Kept' : 'Keep this one'}</button></div><p role="status">${note}</p></div></div>`;
      note = '';
      if (focus) (dialog.querySelector<HTMLElement>(`${focus}:not(:disabled)`) ?? paper.querySelector<HTMLElement>('[data-step]:not(:disabled)'))?.focus({ preventScroll: true });
    };
    dialog.addEventListener('click', (event) => {
      const pressed = (event.target as Element).closest<HTMLElement>('button');
      // Another tab has filed or kept a Measure, so the numbers on this list are not the sheets' any more.
      if (pressed && measureSheets() !== sheets) {
        chosen = at = 0;
        draw('[data-sheet="0"]');
      } else if (pressed?.dataset.sheet !== undefined) {
        chosen = Number(pressed.dataset.sheet);
        at = 0;
        play('paper');
        draw(`[data-sheet="${chosen}"]`);
      } else if (pressed?.dataset.step) {
        at += Number(pressed.dataset.step);
        play('set');
        draw(`[data-step="${pressed.dataset.step}"]`);
      } else if (pressed?.dataset.keep !== undefined) {
        if (keepSheet(chosen)) play('drawer');
        else {
          play('refuse');
          note = `${KEPT} are kept already. Let one of them go first.`;
        }
        draw('[data-keep]');
      }
    });
    draw();
  });
}
