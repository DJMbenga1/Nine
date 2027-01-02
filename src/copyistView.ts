import { roman, stoneSvg } from './art';
import { INKS, coverArt, grooves, handMark, sheetArt } from './art/copywork';
import type { StudyToy } from './audio';
import { NUMBERS, openPage, pointWords } from './bellView';
import { bestActions, type BestAction } from './bestActions';
import {
  DEFAULT_LINE, HAND, HANDS, LIMITS, PAGES, PROPOSITIONS, QUARREL, allSettled, bindPages, canLay, copyFinds, layPages,
  readHand, rings, settleDispute, settleQuarrel, wordsEarned, writeLast, writeLine, type Laid, type Proposition,
} from './copyists';
import { turnPage } from './doubleTap';
import { boardOf, withCrooked } from './game/board';
import { AFFLICTION_DEFS } from './game/challenge';
import { ENGRAVING_DEFS, FORMATION_DEFS, RELIC_DEFS, STONE_DEFS } from './game/defs';
import { DISPUTES, type Author, type Dispute } from './game/disputeList';
import { playOut, playStep, reach, setOut, type Play, type PointMark, type Setting, type Step } from './game/disputes';
import { INSTRUMENT_DEFS, inkAhead } from './game/instruments';
import { INTRINSIC_DEFS } from './game/intrinsic';
import type { AfflictionKind, BoardId, GameState, Stone } from './game/types';
import { pointsOf, type Beat } from './reckoning';
import './copyists.css';

/**
 * The pages of The Three Copyists: each hand's nine pages, the table they are laid together on, the
 * quarrel over Prop. VI, the book the Shopkeeper bound, The Book of Disputes, and the best actions.
 */

type Sound = (kind: StudyToy, step?: number) => void;

export const plain = (words: string) => words.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const struck = (words: string) => words.replace(/~~([^~]+)~~/g, '<s>$1</s>');
export const cap = (words: string) => words[0].toUpperCase() + words.slice(1);
const number = (points: bigint) => points.toLocaleString('en-US');
export { number as plainNumber };
const spoken = (hand: Author, words: string) => `<p class="copy-said copy-${hand}">${handMark(hand, HAND[hand].name)} <span>${struck(words)}</span></p>`;

/** A point in words, on any board. */
export function pointName(board: BoardId, i: number): string {
  if (board === 'nexus' && i === 24) return 'the center';
  const words = pointWords(i);
  // The Ascetic has two squares: its second is its inner one.
  return board === 'ascetic' ? words.replace('middle', 'inner') : words;
}

export function stoneWords(stone: Stone): string {
  const cuts = stone.type !== 'ordinary' ? `${STONE_DEFS[stone.type].name} ` : '';
  const nature = stone.intrinsic && stone.intrinsic !== 'stone' ? INTRINSIC_DEFS[stone.intrinsic].name : 'stone';
  return `${stone.color} ${cuts}${nature}${stone.baseValue !== undefined && stone.baseValue !== 10 ? `, base value ${stone.baseValue}` : ''}${stone.spectral ? ', a ghost' : ''}`;
}

/** How many of the nine positions are back together. */
export const laidWords = (n: number): string => (n === 9 ? 'All nine positions put back together' : `${n ? NUMBERS[n] : 'None'} of the nine positions put back together`);

const worth = (stone: Stone) => (stone.baseValue !== undefined && stone.baseValue !== 10 ? `<i class="paper-worth">${stone.baseValue}</i>` : '');

export interface PointNote { mark: string; words: string; color?: string }

/** The board as a paper one, with a key at every point. */
export function paperBoard(boardId: BoardId, stones: readonly (Stone | null)[], { keys = false, picked = -1, open = [], lit = [], lines, turns, theirs = [], tags, notes, over = '' }: {
  keys?: boolean; picked?: number; open?: readonly number[]; lit?: readonly number[]; turns?: readonly number[];
  /** The lines that scored, by id, crooked ones too. Without them, every straight line whose points are all lit is drawn. */
  lines?: readonly number[];
  /** Points where somebody else’s stones stand, words to put by a point, and anything drawn on top. */
  theirs?: readonly number[]; tags?: ReadonlyMap<number, string>; over?: string;
  /** What is unusual about a point: a mark to draw by it, and the same in words. */
  notes?: ReadonlyMap<number, PointNote>;
} = {}): string {
  const board = boardOf(boardId, turns);
  const scored = lines?.map((id) => withCrooked(board).mills[id]) ?? board.mills.filter((mill) => mill.every((point) => lit.includes(point)));
  const shine = scored.map((mill) => `<path class="paper-lit" d="M${mill.map((point) => `${board.points[point].x} ${board.points[point].y}`).join('L')}"/>`).join('');
  const bright = new Set([...lit, ...scored.flat()]);
  const spots = board.points.map((point, i) => {
    const stone = stones[i];
    const at = `style="left:${point.x}%;top:${point.y}%"`;
    const face = stone ? stoneSvg(stone) + worth(stone) : '';
    const more = `${stone?.spectral ? ' ghost' : ''}${bright.has(i) ? ' lit' : ''}${theirs.includes(i) ? ' theirs' : ''}`;
    const note = notes?.get(i);
    const noted = note ? `<i class="paper-note${note.color ? ` note-${note.color}` : ''}">${note.mark}</i>` : '';
    if (!keys) return stone || note ? `<span class="paper-point${more}" ${at}>${face}${noted}</span>` : '';
    const says = `${cap(pointName(boardId, i))}: ${stone ? stoneWords(stone) : 'empty'}${theirs.includes(i) ? ', theirs' : ''}${open.includes(i) ? ', open to the chosen stone' : ''}${tags?.has(i) ? `, would score ${tags.get(i)!.replace('+', '')}` : ''}${note ? `. ${note.words}` : ''}`;
    return `<button type="button" class="paper-point${more}${open.includes(i) ? ' open' : ''}" data-point="${i}" ${at} aria-pressed="${picked === i}" aria-label="${says}">${face}${noted}${tags?.has(i) ? `<i class="paper-tag">${tags.get(i)}</i>` : ''}</button>`;
  }).join('');
  return `<div class="paper-board"><svg data-engraved="true" viewBox="0 0 100 100" aria-hidden="true">${shine}${grooves(board)}</svg>${spots}${over}</div>`;
}

/** The Codex behind these pages shows what they have changed. */
const turnCodex = () => document.querySelector('.f-volume')?.dispatchEvent(new Event('copyists'));

/* ───────────── a table to play on ───────────── */

export function stepWords(step: Step, board: BoardId): string {
  const { play, before, result, names, points } = step;
  const did = 'place' in play
    ? `${cap(stoneWords(before.hand[play.place]))} placed on ${pointName(board, play.to)}.`
    : `${cap(stoneWords(before.board[play.from]!))} moved from ${pointName(board, play.from)} to ${pointName(board, play.to)}.`;
  if (!result.score?.mills.length) return did;
  return `${did} <b>${names.map((name) => FORMATION_DEFS[name].name).join(' and ')}</b>, ${number(points)} points.`;
}

const MARK_WORDS: Record<PointMark, { mark: string; kind: AfflictionKind; color?: string }> = {
  sealed: { mark: '✕', kind: 'sealed' }, dormant: { mark: 'z', kind: 'dormant' }, bound: { mark: '⚓', kind: 'binding' }, insulated: { mark: '≠', kind: 'insulated' },
  red: { mark: 'R', kind: 'stained', color: 'red' }, blue: { mark: 'B', kind: 'stained', color: 'blue' }, green: { mark: 'G', kind: 'stained', color: 'green' },
};
export const markName = (mark: PointMark): string => `${AFFLICTION_DEFS[MARK_WORDS[mark].kind].name}${MARK_WORDS[mark].color ? `, ${mark}` : ''}`;

/** Afflictions, engravings, and ink that has not come up yet. */
export function settingNotes(setting: Setting, state: GameState): Map<number, PointNote> {
  const notes = new Map<number, PointNote>();
  const add = (at: number, mark: string, words: string, color?: string) => {
    const old = notes.get(at);
    notes.set(at, { mark: old ? `${old.mark} ${mark}` : mark, words: old ? `${old.words}. ${words}` : words, color: color ?? old?.color });
  };
  for (const [at, mark] of Object.entries(setting.marks ?? {})) add(Number(at), MARK_WORDS[mark].mark, markName(mark), MARK_WORDS[mark].color);
  for (const [at, id] of Object.entries(setting.engravings ?? {})) add(Number(at), ENGRAVING_DEFS[id].name[0].toLowerCase(), ENGRAVING_DEFS[id].name);
  for (const { pos, color, in: left } of setting.strip?.length ? inkAhead(state.instrument) : []) {
    add(pos, `${color[0].toUpperCase()}·${left}`, `${cap(color)} ink, ${left === 1 ? 'with your next placement or slide' : `in ${left} placements or slides`}`, color);
  }
  return notes;
}

/** The rules of whatever is unusual on the table. */
function stoneRules(state: GameState, setting: Setting): string {
  const rules = new Map<string, string>();
  if (setting.device && setting.board && setting.board !== 'classic') rules.set(boardOf(setting.board).name, boardOf(setting.board).blurb);
  if (setting.device && (setting.device !== 'scribe' || setting.strip?.length)) rules.set(INSTRUMENT_DEFS[setting.device].name, INSTRUMENT_DEFS[setting.device].ability);
  for (const id of setting.relics ?? []) rules.set(RELIC_DEFS[id].name, RELIC_DEFS[id].effect);
  for (const mark of Object.values(setting.marks ?? {})) rules.set(`${AFFLICTION_DEFS[MARK_WORDS[mark].kind].name} ${MARK_WORDS[mark].color ? '(R, B, G)' : MARK_WORDS[mark].mark}`, AFFLICTION_DEFS[MARK_WORDS[mark].kind].effect);
  for (const id of Object.values(setting.engravings ?? {})) rules.set(ENGRAVING_DEFS[id].name, ENGRAVING_DEFS[id].effect);
  for (const stone of [...state.hand, ...state.board]) {
    if (!stone) continue;
    if (stone.intrinsic && stone.intrinsic !== 'stone') rules.set(INTRINSIC_DEFS[stone.intrinsic].name, INTRINSIC_DEFS[stone.intrinsic].ability);
    if (stone.type !== 'ordinary') rules.set(STONE_DEFS[stone.type].name, STONE_DEFS[stone.type].ability);
  }
  return rules.size ? `<dl class="paper-rules">${[...rules].map(([name, rule]) => `<div><dt>${name}</dt><dd>${rule}</dd></div>`).join('')}</dl>` : '';
}

export interface Table {
  redraw(): void;
  reset(): void;
}

/** Play a setting inside `.paper-table`. `after` hears of every action played or taken back, not of a stone only chosen, and may answer with the words to show. */
export function playTable(root: HTMLElement, setting: Setting, play: Sound, after: (steps: Step[]) => string | void, limited = true): Table {
  const board = setting.board ?? 'classic';
  let plays: Play[] = [];
  let pick: { hand: number } | { at: number } | null = null;
  let heard = -1;
  let said = '';
  const line = () => playOut(setting, plays) ?? { start: setOut(setting), steps: [] };
  const draw = (words = '') => {
    const { start, steps } = line();
    const state = steps.length ? steps[steps.length - 1].result.state : start;
    const open = pick ? reach(state, pick) : [];
    if (steps.length !== heard) {
      heard = steps.length;
      said = after(steps) || '';
    }
    const focused = root.contains(document.activeElement) ? document.activeElement as HTMLElement : null;
    // Tried in turn: a list in one selector would answer with whichever comes first on the page.
    const back = focused?.dataset.point !== undefined ? [`[data-point="${focused.dataset.point}"]`]
      : focused?.dataset.hand !== undefined ? [`[data-hand="${focused.dataset.hand}"]`, '.paper-hand button', '[data-table="undo"]'] : focused?.dataset.table ? [`[data-table="${focused.dataset.table}"]`] : [];
    const last = steps[steps.length - 1];
    root.innerHTML = `${paperBoard(board, state.board, { keys: true, picked: pick && 'at' in pick ? pick.at : -1, open, turns: state.turns, notes: settingNotes(setting, state) })}
      <div class="paper-side">
        ${setting.hand?.length ? `<div class="paper-hand" role="group" aria-label="Hand">${state.hand.map((stone, i) => `<button type="button" data-hand="${i}" aria-pressed="${!!pick && 'hand' in pick && pick.hand === i}" aria-label="In your hand: ${stoneWords(stone)}">${stoneSvg(stone)}${worth(stone)}</button>`).join('') || '<i>Your hand is empty.</i>'}</div>` : ''}
        ${limited ? `<p class="paper-left"><b>${state.actions}</b> of ${setting.actions} actions left</p>` : ''}
        <p class="paper-news" role="status">${last ? stepWords(last, board) : ''} ${said} ${words}</p>
        <div class="bell-keys paper-keys"><button type="button" data-table="undo" ${plays.length ? '' : 'disabled'}>Take back</button><button type="button" data-table="reset" ${plays.length ? '' : 'disabled'}>Set out again</button></div>
        ${stoneRules(state, setting)}
      </div>`;
    if (back.length) [...back, '[data-point]'].map((key) => root.querySelector<HTMLElement>(`${key}:not(:disabled)`)).find(Boolean)?.focus({ preventScroll: true });
  };
  const act = (next: Play) => {
    const { start, steps } = line();
    const step = playStep(steps.length ? steps[steps.length - 1].result.state : start, next);
    if (!step) return;
    plays = [...plays, next];
    pick = null;
    play(step.names.length ? 'mill' : 'set');
    draw();
  };
  root.onclick = (event) => {
    const key = (event.target as Element).closest<HTMLElement>('button');
    if (!key) return;
    const { start, steps } = line();
    const state = steps.length ? steps[steps.length - 1].result.state : start;
    if (key.dataset.table === 'undo' || key.dataset.table === 'reset') {
      plays = key.dataset.table === 'undo' ? plays.slice(0, -1) : [];
      pick = null;
      play('paper');
      draw();
    } else if (key.dataset.hand !== undefined) {
      const hand = Number(key.dataset.hand);
      pick = pick && 'hand' in pick && pick.hand === hand ? null : { hand };
      draw(pick && !state.actions ? 'There are no actions left.' : '');
    } else if (key.dataset.point !== undefined) {
      const at = Number(key.dataset.point);
      if (pick && reach(state, pick).includes(at)) return act('hand' in pick ? { place: pick.hand, to: at } : { from: pick.at, to: at });
      if (!state.board[at]) {
        if (pick) draw('The chosen stone cannot go there.');
        return;
      }
      pick = pick && 'at' in pick && pick.at === at ? null : { at };
      draw(pick && !state.actions ? 'There are no actions left.' : pick && !reach(state, pick).length ? 'That stone has nowhere to go.' : '');
    }
  };
  draw();
  return { redraw: draw, reset: () => { plays = []; pick = null; draw(); } };
}

/** What has just been put under a table is brought into view, once the table has drawn itself again. */
export function showUnder(end: HTMLElement): void {
  turnPage();
  requestAnimationFrame(() => { if (end.isConnected) end.scrollIntoView({ block: 'nearest' }); });
}

/* ───────────── one hand's nine pages ───────────── */

/** What one hand put on one page, in words. */
export function pageWords(hand: Author, n: number, turned = false): string {
  const { stones, from, to } = PROPOSITIONS[n - 1];
  if (hand === 'a') return `Stones at ${rings(n, turned).map(pointWords).join('; ')}`;
  if (hand === 'b') return Object.entries(stones).map(([i, color]) => `${color} at ${pointWords(+i)}`).join('; ');
  return `A ${stones[to]} stone goes from ${from === null ? 'the hand' : pointWords(from)} to ${pointWords(to)}`;
}

function sheetOf(hand: Author, n: number): string {
  const { stones, from, to } = PROPOSITIONS[n - 1];
  const words = cap(pageWords(hand, n));
  return hand === 'a' ? sheetArt({ a: rings(n, false) }, words) : hand === 'b' ? sheetArt({ b: stones }, words)
    : sheetArt({ c: { from, to, color: stones[to] } }, words);
}

export function handPages(hand: Author): string {
  return `<p class="copy-said copy-${hand}">${handMark(hand)} <span>${HAND[hand].cares}</span></p>
    <ol class="copy-pages${hand === 'a' ? '' : ' unnumbered'}">${PAGES[hand].map((n) => `<li>${hand === 'a' ? `<b>Prop. ${roman(n)}</b>` : ''}${sheetOf(hand, n)}</li>`).join('')}</ol>
    ${hand === 'a' ? '' : '<p>These are not numbered. The other two did not keep the Geometer’s order.</p>'}`;
}

export function showHand(play: Sound, hand: Author): void {
  play('paper');
  readHand(hand);
  turnCodex();
  openPage('copy-page', HAND[hand].name, `<p>With only the ${HAND[hand].ink} ink showing, the notes in the margins join up. They were nine pages once.</p>${handPages(hand)}
    ${canLay() ? '<p class="bell-keys"><button type="button" data-lay>Lay the three hands together</button></p>' : ''}`, (dialog) => {
    dialog.querySelector('[data-lay]')?.addEventListener('click', () => { dialog.close(); showLaying(play); });
  });
}

/* ───────────── the three laid together ───────────── */

let left: Laid = { a: 1, b: PAGES.b[0], c: PAGES.c[0], turned: false };

export function showLaying(play: Sound): void {
  if (!canLay()) return;
  play('paper');
  openPage('copy-page copy-table', 'Three pages, one board', `<p>Each hand wrote down a third of every position. Turn through the pages until all three agree.</p>
    <div class="copy-laying"><div class="copy-stack"></div><div class="copy-side"></div></div>`, (dialog) => {
    const stack = dialog.querySelector<HTMLElement>('.copy-stack')!;
    const side = dialog.querySelector<HTMLElement>('.copy-side')!;
    let was = 0;
    const draw = (focus = '') => {
      const brown = left.a;
      const red = PROPOSITIONS[left.b - 1];
      const blue = PROPOSITIONS[left.c - 1];
      const found = layPages(left);
      if (found && was !== found.n) play('chime');
      was = found?.n ?? 0;
      stack.innerHTML = sheetArt({ a: rings(brown, left.turned), b: red.stones, c: { from: blue.from, to: blue.to, color: blue.stones[blue.to] } },
        HANDS.map((hand) => cap(pageWords(hand, left[hand], hand === 'a' && left.turned))).join('. '));
      const { laid, settled } = copyFinds();
      side.innerHTML = `${HANDS.map((hand) => {
        const name = hand === 'a' ? `Prop. ${roman(left.a)}` : `page ${PAGES[hand].indexOf(left[hand]) + 1} of 9`;
        return `<div class="copy-turn copy-${hand}" role="group" aria-label="${HAND[hand].name}"><button type="button" data-page="${hand}-" aria-label="${HAND[hand].name}, page before">‹</button><span>${handMark(hand)} ${cap(HAND[hand].ink)}, ${name}</span><button type="button" data-page="${hand}+" aria-label="${HAND[hand].name}, next page">›</button></div>`;
      }).join('')}
        <p class="bell-keys"><button type="button" data-half aria-pressed="${left.turned}">Turn the brown page round</button></p>
        <div class="copy-found" role="status">${found ? foundWords(found, settled) : '<p>These pages do not agree.</p>'}</div>
        ${found?.n === 6 ? `<p class="bell-keys"><button type="button" data-quarrel>${settled ? 'Play it again' : 'Play it out'}</button></p>` : ''}
        <p class="copy-tally" aria-label="${laidWords(laid.length)}">${PROPOSITIONS.map(({ n }) => `<span class="${laid.includes(n) ? 'laid' : ''}">${roman(n)}</span>`).join('')}</p>`;
      if (focus) side.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
    };
    dialog.addEventListener('click', (event) => {
      const key = (event.target as Element).closest<HTMLElement>('button');
      if (!key) return;
      if (key.dataset.page) {
        const hand = key.dataset.page[0] as Author;
        const order = PAGES[hand];
        left = { ...left, [hand]: order[(order.indexOf(left[hand]) + (key.dataset.page[1] === '+' ? 1 : 8)) % 9] };
        play('paper');
        draw(`[data-page="${key.dataset.page}"]`);
      } else if (key.dataset.half !== undefined) {
        left = { ...left, turned: !left.turned };
        play('paper');
        draw('[data-half]');
      } else if (key.dataset.quarrel !== undefined) {
        dialog.close();
        showQuarrel(play);
      }
    });
    draw();
  });
}

function foundWords(found: Proposition, settled: boolean): string {
  const title = found.n === 6 ? 'Prop. VI, on a loose slip' : `Prop. ${roman(found.n)}. ${FORMATION_DEFS[found.name].name}`;
  return `<h3>${title}</h3>${found.said.map(({ hand, text }) => spoken(hand, text)).join('')}${found.n === 6 && !settled ? '<p>Each has underlined their own word twice.</p>' : ''}`;
}

/* ───────────── the quarrel ───────────── */

export function showQuarrel(play: Sound): void {
  if (!copyFinds().laid.includes(6)) return;
  openPage('copy-page paper-page', 'Prop. VI', `<p>Under the drawing, in the Geometer’s hand: <i>Begin with two.</i></p>
    <div class="copy-ticks"></div><div class="paper-table"></div><div class="copy-under"></div>`, (dialog) => {
    const ticks = dialog.querySelector<HTMLElement>('.copy-ticks')!;
    const under = dialog.querySelector<HTMLElement>('.copy-under')!;
    let shown = '';
    let words = { exchange: false, restoration: false };
    const footer = () => {
      const { settled, line, bound } = copyFinds();
      const state = `${settled}${line}${bound}`;
      if (state === shown) return;
      shown = state;
      under.innerHTML = !settled ? '' : !line
        ? `<form data-line><label for="copy-line">There is a blank line under the quarrel. The quill has only black in it.</label>
            <input id="copy-line" maxlength="${LIMITS.line}" value="${plain(DEFAULT_LINE)}" autocomplete="off"><button type="submit">Write it</button></form>`
        : `<p class="copy-said copy-own"><span>${plain(line)}</span></p>${bound ? '' : '<p>The ink is dry already. The same note is on the first page of the Codex, and it looks as old as the rest.</p>'}
          <p class="bell-keys"><button type="button" data-bind>${bound ? 'Open the bound pages' : 'Take the pages to the Shopkeeper'}</button></p>`;
    };
    const mark = () => {
      const both = copyFinds().settled;
      ticks.innerHTML = `<p class="copy-said copy-a">${handMark('a', HAND.a.name)} <span>An Exchange.</span> ${both || words.exchange ? tick : ''}</p>
        <p class="copy-said copy-b">${handMark('b', HAND.b.name)} <span>A Restoration.</span> ${both || words.restoration ? tick : ''}</p>`;
    };
    playTable(dialog.querySelector('.paper-table')!, QUARREL, play, (steps) => {
      const was = words;
      const old = copyFinds().settled;
      const now = wordsEarned(steps);
      words = { exchange: was.exchange || now.exchange, restoration: was.restoration || now.restoration };
      const settled = settleQuarrel(steps, words);
      mark();
      footer();
      if (settled && !old) return 'The same stones on the same points, and both words are ticked, in both inks.';
      if (now.exchange && !was.exchange && !old) return 'That is the drawing on the slip. A tick has appeared beside one of the notes.';
      return undefined;
    }, false);
    dialog.addEventListener('submit', (event) => {
      event.preventDefault();
      writeLine(dialog.querySelector<HTMLInputElement>('#copy-line')?.value ?? '');
      turnCodex();
      turnPage();
      play('paper');
      footer();
      dialog.querySelector<HTMLElement>('[data-bind]')?.focus();
    });
    dialog.addEventListener('click', (event) => {
      if (!(event.target as Element).closest('[data-bind]')) return;
      dialog.close();
      showBinding(play);
    });
  });
}

const tick = `<svg class="copy-tick" data-engraved="true" viewBox="0 0 26 14" role="img" aria-label="Ticked in both inks"><path d="M2 7L6 12L13 1" fill="none" stroke="${INKS.a}" stroke-width="1.8"/><path d="M13 8L17 12L24 2" fill="none" stroke="${INKS.b}" stroke-width="1.8"/></svg>`;

/* ───────────── the bound pages ───────────── */

export function showBinding(play: Sound): void {
  if (!copyFinds().line) return;
  play('paper');
  const draw = () => {
    const { bound, name, laid } = copyFinds();
    return `<div class="copy-cover">${coverArt('The Three Copyists')}</div>
      <p class="copy-keeper">${bound ? 'They never could agree whose name ought to go first.' : 'I have had a cover for these since before I had the pages. They never could agree whose name ought to go first. There seems to be room for one more.'}</p>
      <ul class="copy-names">${HANDS.map((hand) => `<li class="copy-${hand}">${handMark(hand)} ${HAND[hand].name}</li>`).join('')}
        <li>${bound ? (name ? plain(name) : '<span class="copy-blank" aria-label="A blank line"></span>') : `<form data-name><label for="copy-name">The fourth line is blank</label><input id="copy-name" maxlength="${LIMITS.name}" autocomplete="name" placeholder="Leave it blank, if you like"><button type="submit">Bind them</button></form>`}</li></ul>
      ${bound ? `<p class="copy-own copy-said"><span>${plain(copyFinds().line)}</span></p><p>${laidWords(laid.length)}.</p>
        <p class="bell-keys"><button type="button" data-go="disputes">The Book of Disputes</button><button type="button" data-go="best">Your best actions</button><button type="button" data-go="lay">The nine positions</button></p>` : ''}`;
  };
  openPage('copy-page copy-bound', 'The Three Copyists', `<div data-body>${draw()}</div>`, (dialog) => {
    dialog.addEventListener('submit', (event) => {
      event.preventDefault();
      bindPages(dialog.querySelector<HTMLInputElement>('#copy-name')?.value ?? '');
      turnCodex();
      turnPage();
      play('drawer');
      dialog.querySelector('[data-body]')!.innerHTML = `${draw()}<p>Folded into the back is another book, thinner, with the corners bent: twenty-seven problems the three of them set one another. You can also write notes of your own in the Codex now, in black.</p>`;
      dialog.querySelector<HTMLElement>('[data-go]')?.focus();
    });
    dialog.addEventListener('click', (event) => {
      const go = (event.target as Element).closest<HTMLElement>('[data-go]')?.dataset.go;
      if (!go) return;
      dialog.close();
      if (go === 'disputes') showDisputes(play);
      else if (go === 'best') showBest(play);
      else showLaying(play);
    });
  });
}

/* ───────────── The Book of Disputes ───────────── */

let page = '';

export function answerWords(dispute: Dispute, plays: readonly Play[]): string {
  const line = playOut(dispute.set, plays);
  return line ? line.steps.map((step) => `<li>${stepWords(step, dispute.set.board ?? 'classic')}</li>`).join('') : '';
}

export function showDisputes(play: Sound): void {
  if (!copyFinds().bound) return;
  play('paper');
  openPage('copy-page paper-page dispute-page', 'The Book of Disputes', '<nav class="dispute-index" aria-label="Problems"></nav><section class="dispute"></section>', (dialog) => {
    const nav = dialog.querySelector<HTMLElement>('.dispute-index')!;
    const body = dialog.querySelector<HTMLElement>('.dispute')!;
    const index = () => {
      const done = copyFinds().disputes;
      nav.innerHTML = HANDS.map((hand) => `<div class="copy-${hand}" role="group" aria-label="${HAND[hand].name}">${handMark(hand)}<span class="dispute-author">${HAND[hand].name}</span>${DISPUTES.filter((dispute) => dispute.author === hand)
        .map((dispute, i) => `<button type="button" data-dispute="${dispute.id}" class="${done[dispute.id] ? 'settled' : ''}" aria-current="${dispute.id === page}" aria-label="${i + 1}. ${dispute.name}${done[dispute.id] ? ', settled' : ''}">${roman(i + 1)}</button>`).join('')}</div>`).join('')
        + `<p>${Object.keys(done).length} of 27 settled${allSettled() ? ` <button type="button" data-dispute="last" aria-current="${page === 'last'}">Page 28</button>` : ''}</p>`;
    };
    const show = (id: string) => {
      page = id;
      index();
      if (id === 'last') {
        body.innerHTML = `<h3>Page 28</h3><p>There is nothing on this page. The other three have signed the bottom of it.</p>
          <p class="copy-signed">${HANDS.map((hand) => `<span class="copy-${hand}">${handMark(hand, HAND[hand].name)}</span>`).join(' ')}</p>
          <label for="copy-last">It is yours to write on.</label><textarea id="copy-last" rows="6" maxlength="${LIMITS.last}">${plain(copyFinds().last)}</textarea>`;
        body.querySelector('textarea')!.addEventListener('input', (event) => writeLast((event.target as HTMLTextAreaElement).value));
        return;
      }
      const dispute = DISPUTES.find((entry) => entry.id === id) ?? DISPUTES[0];
      body.innerHTML = `<h3>${dispute.name}</h3><p class="dispute-ask">${dispute.ask}</p>${spoken(dispute.author, dispute.note)}
        <div class="paper-table"></div><div class="dispute-answer"></div>`;
      const answer = () => {
        const plays = copyFinds().disputes[dispute.id];
        body.querySelector('.dispute-answer')!.innerHTML = plays ? `<details><summary>Your answer, in black</summary><ol>${answerWords(dispute, plays)}</ol></details>` : '';
      };
      playTable(body.querySelector('.paper-table')!, dispute.set, play, (steps) => {
        if (steps.length) {
          const settled = !!copyFinds().disputes[dispute.id];
          const whole = allSettled();
          if (settleDispute(dispute, steps.map((step) => step.play))) {
            index();
            answer();
            if (!whole && allSettled()) return '<strong>Settled. That is all twenty-seven. There is one more page.</strong>';
            return `<strong>Settled${settled ? ' again' : ''}.</strong>`;
          }
          if (steps.length >= dispute.set.actions) return 'That was the last action. It is not settled yet.';
        }
        return undefined;
      });
      answer();
    };
    nav.addEventListener('click', (event) => {
      const id = (event.target as Element).closest<HTMLElement>('[data-dispute]')?.dataset.dispute;
      if (!id) return;
      turnPage();
      play('paper');
      show(id);
      nav.querySelector<HTMLElement>(`[data-dispute="${id}"]`)?.focus({ preventScroll: true });
    });
    const done = copyFinds().disputes;
    show(page && (page !== 'last' || allSettled()) ? page : DISPUTES.find((dispute) => !done[dispute.id])?.id ?? DISPUTES[0].id);
  });
}

/* ───────────── the best actions ───────────── */

interface Moment { title: string; points: bigint; lit: number[]; lines: number[]; rows: string[] }

/** An action's scoring beats, one page each. */
export function momentsOf(record: BestAction): Moment[] {
  const { mills, rings: squares } = withCrooked(boardOf(record.boardId, record.turns));
  const linesOf = (beat: Beat): number[] => (beat.kind === 'mill' || beat.kind === 'resonance' ? [beat.millId]
    : beat.kind === 'formation' ? [...(beat.ring !== null && squares[beat.ring] ? squares[beat.ring] : beat.mills)]
    : beat.kind === 'instrument' ? [...beat.mills] : []).filter((id) => mills[id]);
  const at = (beat: Beat): number[] => [...new Set([...(beat.kind === 'mill' ? beat.touches.map((touch) => touch.position) : []), ...linesOf(beat).flatMap((id) => mills[id])])];
  const title = (beat: Beat): string => beat.kind === 'mill' ? beat.name : beat.kind === 'formation' ? `${beat.name} award` : beat.kind === 'resonance' ? 'Resonance'
    : beat.kind === 'aftershock' ? 'The farthest line again' : 'label' in beat && typeof beat.label === 'string' ? beat.label : 'Bonus';
  return record.beats.filter((beat) => pointsOf(beat) !== 0n).map((beat) => ({
    title: title(beat), points: pointsOf(beat), lit: at(beat), lines: linesOf(beat),
    rows: beat.kind !== 'mill' ? [] : [
      ...beat.touches.map((touch) => {
        const stone = record.board[touch.position];
        return `${stone ? cap(stoneWords(stone)) : cap(touch.color)}, ${number(touch.amount)}${touch.count > 1 ? ` in ${touch.count} plays` : ''}`;
      }),
      ...beat.flats.filter((flat) => flat.amount !== 0).map((flat) => `${flat.label}, ${number(BigInt(flat.exact ?? Math.trunc(flat.amount)))}`),
      ...(beat.factor > 1 ? [`The whole mill, ×${beat.factor.toLocaleString('en-US')}`] : []),
    ],
  }));
}

export function showBest(play: Sound): void {
  if (!copyFinds().bound) return;
  play('paper');
  const best = bestActions();
  const title = 'Your best actions';
  if (!best.length) {
    openPage('copy-page', title, '<p>There is nothing here yet. The nine best scoring actions you take, in any Attempt, will be written down on this page.</p>');
    return;
  }
  openPage('copy-page paper-page best-page', title, `<ol class="best-list">${best.map((record, i) => `<li><button type="button" data-best="${i}"><b>${number(BigInt(record.total))}</b> <span>Measure ${roman(record.round)}, ${boardOf(record.boardId).name}</span></button></li>`).join('')}</ol><section class="best-sheet"></section>`, (dialog) => {
    const sheet = dialog.querySelector<HTMLElement>('.best-sheet')!;
    let chosen = 0;
    let step = 0;
    const draw = (focus = '') => {
      const record = best[chosen];
      const moments = momentsOf(record);
      const moment = moments[step];
      const sum = moments.slice(0, step + 1).reduce((total, { points }) => total + points, 0n);
      for (const key of dialog.querySelectorAll<HTMLElement>('[data-best]')) key.setAttribute('aria-pressed', String(Number(key.dataset.best) === chosen));
      sheet.innerHTML = `<div class="paper-table">${paperBoard(record.boardId, record.board, { lit: moment?.lit ?? [], lines: moment?.lines ?? [], turns: record.turns })}
        <div class="paper-side"><div role="status">${moment ? `<h3>${moment.title}</h3><p class="best-points">+${number(moment.points)}</p>${moment.rows.length ? `<ul>${moment.rows.map((row) => `<li>${row}</li>`).join('')}</ul>` : ''}` : ''}<p>${number(sum)} of ${number(BigInt(record.total))}</p></div>
        <div class="bell-keys paper-keys"><button type="button" data-step="-1" ${step ? '' : 'disabled'}>Back</button><span>${Math.min(step + 1, moments.length)} of ${moments.length}</span><button type="button" data-step="1" ${step + 1 < moments.length ? '' : 'disabled'}>Next</button></div></div></div>`;
      if (focus) (sheet.querySelector<HTMLElement>(`${focus}:not(:disabled)`) ?? sheet.querySelector<HTMLElement>('[data-step]:not(:disabled)'))?.focus({ preventScroll: true });
    };
    dialog.addEventListener('click', (event) => {
      const key = (event.target as Element).closest<HTMLElement>('button');
      if (key?.dataset.best !== undefined) {
        chosen = Number(key.dataset.best);
        step = 0;
        play('paper');
        draw();
      } else if (key?.dataset.step) {
        step += Number(key.dataset.step);
        play('tick');
        draw(`[data-step="${key.dataset.step}"]`);
      }
    });
    draw();
  });
}
