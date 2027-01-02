import { relicMedallion, roman, stoneSvg } from './art';
import { handMark } from './art/copywork';
import { farRoom, intentArt, recordBack } from './art/farside';
import type { StudyToy } from './audio';
import { openPage } from './bellView';
import { cap, paperBoard, plainNumber as number, playTable, pointName, stepWords, stoneWords, struck } from './copyistView';
import { turnPage } from './doubleTap';
import { cabinetIds, isLocked } from './found';
import { boardOf } from './game/board';
import { FORMATION_DEFS, RELIC_DEFS, STONE_DEFS } from './game/defs';
import { INTRINSIC_DEFS } from './game/intrinsic';
import {
  MEASURES, PAIR_ACTIONS, PAIR_DEVICES, PARTNERS, PARTNER_IDS, choose, giftWords, intent, openTable, ownerOf, pairReach, pairScore, seat,
  takeAct, takeGift, targetOf, tryAct, type Act, type PairStep, type PairTable, type PartnerId,
} from './game/correspondence';
import type { Play, Step } from './game/disputes';
import { INSTRUMENT_DEFS } from './game/instruments';
import type { BoardId, InstrumentId, Stone } from './game/types';
import type { Opened } from './game/unlocks';
import { PARTNER_NEEDS, keepTable, pairBest, pairTable, partnersOpen } from './pairBook';
import { ENOUGH, LETTERS, answerTo, counterState, practitionerFinds, sendPage, takeChair, takeReply, turnRecord, type Counter } from './practitioner';
import { motionStill } from './settings';
import './practitioner.css';

/**
 * The pages of The Other Practitioner: the back of the closing record, the letters on the other counter, and
 * Correspondence, the game for two that is played there afterward.
 */

type Sound = (kind: StudyToy, step?: number) => void;
const blue = (words: string, more = '') => `<p class="far-hand copy-c${more}">${struck(words)}</p>`;

/* ───────────── the strokes and the back of the record ───────────── */

/** On the table during an Attempt: a small white stroke at the edge of a point. */
export function strokeMarkup(pos: number | null, points: readonly { x: number; y: number }[]): string {
  return pos === null || !points[pos] ? '' : `<i class="far-stroke" style="left:${points[pos].x}%;top:${points[pos].y}%;--side:${points[pos].x > 80 ? -1 : 1}"></i>`;
}
export const STROKE_WORDS = '<p>There is a small white stroke here, like light on the edge of a stone. There is no stone that it could belong to.</p>';

/** Under the closing record, once there is something on the other side of it. */
export const recordKey = (strokes: readonly number[]): string =>
  (strokes.length ? '<button type="button" class="far-turn" data-act="record-back">There are marks on the back. Turn it over</button>' : '');

export function showRecordBack(play: Sound, board: BoardId, strokes: readonly number[]): void {
  if (!strokes.length) return;
  play('paper');
  const first = strokes.length >= ENOUGH && !practitionerFinds().record;
  turnRecord(board, strokes);
  const n = strokes.length;
  const { mills } = boardOf(board);
  // What each stroke did, read as somebody's game.
  const did = strokes.map((point, i) => {
    const before = strokes.slice(0, i);
    const closed = mills.some((line) => line.includes(point) && line.every((at) => at === point || before.includes(at)));
    return closed ? 'A stone was placed, and a mill formed.' : i ? 'Another was placed.' : 'A stone was placed.';
  });
  openPage('far-page', 'The back of the record', `<p>The strokes that turned up during the Attempt are on this side too, one for each Measure. From here they are stones.</p>
    <div class="far-face"></div><p class="far-did" role="status"></p>
    <p class="bell-keys"><button type="button" data-again>Go through them in order</button></p>
    ${n < ENOUGH ? `<p>${n === 1 ? 'There is only one. It is' : 'There are only two. They are'} too few to make anything of.</p>`
      : `<p>The board is the other way up. Whoever put these down was sitting across from you.</p>${blue(practitionerFinds().open ? 'You again. Good.' : 'I saw your light. Is anybody there?')}
        ${first ? '<p>The writing is in blue pencil. Under it, very small: <i>The other counter, downstairs.</i></p>' : ''}`}`, (dialog) => {
    const face = dialog.querySelector<HTMLElement>('.far-face')!;
    const says = dialog.querySelector<HTMLElement>('.far-did')!;
    let shown = n;
    let timer = 0;
    const draw = () => {
      face.innerHTML = recordBack(board, strokes, shown, `${shown} pale ${shown === 1 ? 'stone' : 'stones'}, numbered in order: ${strokes.slice(0, shown).map((point) => pointName(board, point)).join('; ')}`);
      says.textContent = did[shown - 1];
    };
    const next = () => {
      if (!dialog.open || shown >= n) return;
      shown++;
      play(did[shown - 1].includes('mill') ? 'mill' : 'set');
      draw();
      timer = window.setTimeout(next, 900);
    };
    dialog.querySelector('[data-again]')!.addEventListener('click', () => {
      window.clearTimeout(timer);
      shown = 0;
      next();
    });
    dialog.addEventListener('close', () => window.clearTimeout(timer));
    draw();
  });
}

/* ───────────── the other counter ───────────── */

/** What the room says about the other counter, and what the key to it says. */
export function counterWords(at: Counter = counterState()): { key: string; news: string } {
  const { answered, missed } = practitionerFinds();
  switch (at) {
    case 'letter': return { key: 'The other counter: an envelope', news: answered.length || missed ? '' : 'There is an envelope on the other counter. “This came up the stair for you,” he says. “I assumed you knew one another.”' };
    case 'back': return { key: 'The other counter: your page is back', news: 'The page you sent is back on the other counter.' };
    case 'away': return { key: 'The other counter', news: 'Your page has gone from the other counter. Nobody went past me, he says.' };
    case 'chair': return { key: 'The other counter: a last envelope', news: 'There is one more envelope on the other counter. The chair is a little farther out than it was.' };
    case 'open': return { key: 'Take the second chair', news: '' };
    default: return { key: 'The other counter', news: '' };
  }
}

/** The page as it came back: what you left, and what was done with it. */
function backPage(index: number, plays: readonly Play[]): string {
  const letter = LETTERS[index];
  const { reply, steps } = answerTo(index, plays);
  const board = letter.set.board ?? 'classic';
  const end = reply?.result.snapshot?.board ?? reply?.result.state.board ?? steps[steps.length - 1]?.result.state.board;
  const lines = reply ? reply.lines.map((id) => boardOf(board).mills[id]).flat() : [];
  const theirs = reply && 'to' in reply.play ? [reply.play.to] : [];
  return `<div class="far-back">${end ? paperBoard(board, end, { lit: lines, theirs, over: reply ? intentArt(board, undefined, 'from' in reply.play ? reply.play.from : null, reply.play.to) : '' }) : ''}
    <p>${reply ? `In blue pencil: ${lower(stepWords(reply, board))}` : 'Nothing has been added to it.'}</p></div>`;
}
const lower = (words: string) => words[0].toLowerCase() + words.slice(1);

/** False when there is nothing on the counter to read. */
export function showCounter(play: Sound, open: Opened | undefined, after: () => void): boolean {
  const at = counterState();
  if (at === 'bare') return false;
  if (at === 'open') {
    showPair(play, open);
    return true;
  }
  play(at === 'away' ? 'creak' : 'paper');
  if (at === 'away') {
    openPage('far-page', 'The other counter', `<p>The page is gone. There is a ring on the wood where a saucer was, and it is still wet.</p>
      <p>There will be an answer the next time you come down.</p>${lettersKey()}`, (dialog) => wireLetters(dialog, play));
    return true;
  }
  const back = at === 'back';
  const good = back && takeReply();
  if (good) play('chime');
  const { answered, missed } = practitionerFinds();
  const now = answered.length;
  const letter = LETTERS[now];
  const seen = now > 0 && (good || !letter);
  const reply = seen ? `<section class="far-reply">${blue(LETTERS[now - 1].thanks)}${backPage(now - 1, answered[now - 1])}</section>` : '';
  if (!letter) {
    openPage('far-page far-last', 'The last envelope', `${reply}<p>There is a drawing folded in with it.</p>${farRoom('A drawing in blue pencil of this room, from the other counter. The Shopkeeper is at his lamp with his back half turned. In the middle of it somebody is bent over a page at the examination table. It is you.')}
      <p>It is this room, drawn from the second chair. The person at the examination table is you.</p>
      ${blue('We have been playing one move at a time for quite long enough, I think.')}
      ${blue('There were nine of us who kept a lamp. ~~I thought~~ He was the youngest. Please do not tell him I said he has got old.', ' small')}
      <p class="bell-keys"><button type="button" data-chair>Take the second chair</button></p>`, (dialog) => {
      dialog.querySelector('[data-chair]')!.addEventListener('click', () => {
        if (!takeChair()) return;
        dialog.close();
        play('creak');
        showPair(play, open);
      });
      dialog.addEventListener('close', after);
    });
    return true;
  }
  const board = letter.set.board ?? 'classic';
  openPage('copy-page paper-page far-page far-letter', now ? 'A letter' : 'An envelope', `${reply}
    ${back && !good && missed ? `<section class="far-reply">${blue(letter.sorry)}${backPage(now, missed)}<p>The page is set out as it was.</p></section>` : ''}
    <section class="far-ask">${blue(letter.ask)}${blue(letter.under, ' small')}
      ${letter.theirs.length ? `<p class="far-theirs">Drawn at the top, on their side: ${letter.theirs.map((words) => `<span>${stoneSvg({ id: 'far', color: words.split(' ')[0] as Stone['color'], type: 'ordinary' })}</span>one ${words} stone`).join(', ')}.</p>` : ''}
      ${now === 2 ? '<p>You know this writing. It is in the margins of your Codex, in blue.</p>' : ''}
      <p>${boardOf(board).name}. Leave the board as you want it to be found, then push the page across. You do not have to use every action.</p></section>
    <div class="paper-table"></div>
    <p class="bell-keys"><button type="button" data-send>Push the page across</button></p>${lettersKey()}`, (dialog) => {
    let left: Step[] = [];
    playTable(dialog.querySelector<HTMLElement>('.paper-table')!, letter.set, play, (steps) => { left = steps; });
    dialog.querySelector('[data-send]')!.addEventListener('click', () => {
      if (!sendPage(left.map((step) => step.play))) return;
      play('rustle');
      dialog.close();
    });
    wireLetters(dialog, play);
    dialog.addEventListener('close', after);
  });
  return true;
}

/* ───────────── the letters kept ───────────── */

const lettersKey = () => (practitionerFinds().answered.length ? '<p class="bell-keys"><button type="button" data-letters>Read the earlier letters</button></p>' : '');
const wireLetters = (dialog: HTMLElement, play: Sound) => dialog.querySelector('[data-letters]')?.addEventListener('click', () => showLetters(play));

export function showLetters(play: Sound): void {
  const { answered, open } = practitionerFinds();
  if (!answered.length) return;
  play('paper');
  let at = 0;
  const count = answered.length + (open ? 1 : 0);
  openPage('far-page far-letters', 'Letters from the other counter', '<div class="far-kept" role="status"></div><p class="bell-keys"><button type="button" data-go="-1">Before</button><button type="button" data-go="1">After</button></p>', (dialog) => {
    const draw = () => {
      dialog.querySelector('.far-kept')!.innerHTML = at < answered.length
        ? `<p>${at + 1} of ${count}</p>${blue(LETTERS[at].ask)}${blue(LETTERS[at].under, ' small')}${backPage(at, answered[at])}${blue(LETTERS[at].thanks)}`
        : `<p>${count} of ${count}</p>${farRoom('The room downstairs, drawn from the second chair, with you at the examination table')}${blue('We have been playing one move at a time for quite long enough, I think.')}`;
      for (const key of dialog.querySelectorAll<HTMLButtonElement>('[data-go]')) key.disabled = !(at + Number(key.dataset.go) in Array.from({ length: count }));
    };
    dialog.addEventListener('click', (event) => {
      const key = (event.target as Element).closest<HTMLElement>('[data-go]');
      if (!key) return;
      at = Math.max(0, Math.min(count - 1, at + Number(key.dataset.go)));
      play('paper');
      draw();
    });
    draw();
  });
}

/* ───────────── Correspondence ───────────── */

const SAYS: Record<PartnerId, { mill: string[]; set: string[]; won: string; lost: string }> = {
  pencil: {
    mill: ['Thank you, that was yours really.', 'There.', 'I had hoped you would leave me that.', 'It is nicer from this side.'],
    set: ['For you, if you want it.', 'I will leave that corner open.', 'After you.', '~~No~~ Yes. Here.'],
    won: 'Nine. I have not finished nine with anybody since the school.', lost: 'Never mind. Set them out again.',
  },
  geometer: {
    mill: ['As drawn.', 'Two lines, one stone. That is all I ask.', 'It meets.'],
    set: ['This is for later.', 'Do not fill that yet, please.', 'I am measuring.'],
    won: 'Nine, and every one of them square.', lost: 'The plan was sound. We ran out of paper.',
  },
  alchemist: {
    mill: ['It is warmer now. Feel it.', 'That one has been with me for years.', 'Good. Again.'],
    set: ['Let it stand a while.', 'This one likes company.', 'Not yet, but soon.'],
    won: 'Nine! I shall have them all inscribed.', lost: 'They are only tired. So am I.',
  },
  keeper: {
    mill: ['Well now.', 'I used to be quite good at this.', 'No charge for that one.'],
    set: ['I will just put this here.', 'Mind that, it is older than it looks.', 'You go on. I am thinking.'],
    won: 'Nine lamps, and somebody sitting at each end. I had better put the kettle on.', lost: 'We close late. Sit down again if you like.',
  },
};

const partnerSays = (table: PairTable, step: PairStep): string => {
  const lines = SAYS[table.partner][step.lines.length ? 'mill' : 'set'];
  // Said for the look of the board, so the same game always sounds the same.
  return lines[(table.round * 7 + step.before.actions) % lines.length];
};

const actWords = (state: PairStep['before'], act: Act, board: BoardId): string => 'place' in act
  ? `${stoneWords(state.hand[act.place])} to ${pointName(board, act.to)}`
  : 'from' in act ? `${stoneWords(state.board[act.from]!)}, from ${pointName(board, act.from)} to ${pointName(board, act.to)}` : `discard the ${stoneWords(state.hand[act.discard])}`;

function pairStepWords(step: PairStep, board: BoardId): string {
  const did = actWords(step.before, step.act, board);
  if (!step.lines.length) return `${cap(did)}.`;
  return `${cap(did)}. <b>${step.names.map((name) => FORMATION_DEFS[name].name).join(' and ')}</b>, ${number(step.points)} points.`;
}

const relicList = (ids: readonly (keyof typeof RELIC_DEFS)[]) => (ids.length
  ? `<ul class="pair-relics">${ids.map((id) => `<li><span aria-hidden="true">${relicMedallion(id)}</span><span><b>${RELIC_DEFS[id].name}.</b> ${RELIC_DEFS[id].effect}</span></li>`).join('')}</ul>` : '<p>No relics yet.</p>');

function sideDetails(table: PairTable): string {
  const cuts = new Map<string, string>();
  for (const stone of [...table.you.hand, ...table.them.hand, ...table.state.board]) {
    if (!stone) continue;
    if (stone.type !== 'ordinary') cuts.set(STONE_DEFS[stone.type].name, STONE_DEFS[stone.type].ability);
    if (stone.intrinsic && stone.intrinsic !== 'stone') cuts.set(INTRINSIC_DEFS[stone.intrinsic].name, INTRINSIC_DEFS[stone.intrinsic].ability);
  }
  const side = (who: 'you' | 'them', name: string) => {
    const { instrumentId, relics, bag } = table[who];
    return `<h4>${name}</h4><p><b>${INSTRUMENT_DEFS[instrumentId].name}.</b> ${INSTRUMENT_DEFS[instrumentId].ability}${instrumentId === 'automaton' ? ' Here both of you share the action, and nobody starts with one fewer.' : ''}</p>${relicList(relics)}<p>${bag.length} in the bag.</p>`;
  };
  return `<details class="pair-details"><summary>Devices, relics and rules</summary>${side('you', 'You')}${side('them', PARTNERS[table.partner].name)}
    ${cuts.size ? `<h4>Stones here</h4><dl class="paper-rules">${[...cuts].map(([name, rule]) => `<div><dt>${name}</dt><dd>${rule}</dd></div>`).join('')}</dl>` : ''}
    <p>You act in turn and share the actions, the board and the target. A mill counts whoever its stones belong to. You can only slide your own. Relics and devices work for whoever holds them, on their own turn.</p></details>`;
}

export function showPair(play: Sound, open: Opened | undefined): void {
  if (!practitionerFinds().open) return;
  if (pairTable()) playPair(play, open);
  else setPair(play, open);
}

/** Choose who, where and with what. */
let last: { partner: PartnerId; board: BoardId; device: InstrumentId } = { partner: 'pencil', board: 'classic', device: 'astrolabe' };

function setPair(play: Sound, open: Opened | undefined): void {
  const here = partnersOpen();
  const { boards, devices } = cabinetIds();
  const options = (ids: readonly { id: string; name: string }[], chosen: string) => ids.map(({ id, name }) => `<option value="${id}"${id === chosen ? ' selected' : ''}>${name}</option>`).join('');
  const myBoards = boards.filter((id) => !isLocked(open?.boards, id)).map((id) => ({ id, name: boardOf(id).name }));
  const myDevices = devices.filter((id) => PAIR_DEVICES.includes(id) && !isLocked(open?.devices, id)).map((id) => ({ id, name: INSTRUMENT_DEFS[id].name }));
  if (!here.includes(last.partner)) last = { ...last, partner: 'pencil' };
  openPage('far-page pair-set', 'Correspondence', `<p>One board and one target, with somebody across from you. You act in turn. Nine Measures, if you can.</p>
    <div class="pair-partners" role="group" aria-label="Who with">${PARTNER_IDS.filter((id) => here.includes(id) || PARTNER_NEEDS[id]).map((id) => {
      const known = here.includes(id);
      const best = pairBest(id);
      const mark = id === 'pencil' ? handMark('c') : id === 'geometer' ? handMark('a') : id === 'alchemist' ? handMark('b') : '';
      return `<button type="button" data-partner="${id}" aria-pressed="${last.partner === id}" ${known ? '' : 'disabled'}><b>${mark} ${known ? PARTNERS[id].name : 'Nobody has written yet'}</b>
        <span>${known ? `${PARTNERS[id].habit} Brings ${INSTRUMENT_DEFS[PARTNERS[id].device].name}.` : PARTNER_NEEDS[id]}</span>${best ? `<i>${best === MEASURES ? 'All nine Measures completed' : `Best: ${best} ${best === 1 ? 'Measure' : 'Measures'} completed`}</i>` : ''}</button>`;
    }).join('')}</div>
    <div class="pair-choose"><label>Board <select data-pair-board>${options(myBoards, last.board)}</select></label><label>Your device <select data-pair-device>${options(myDevices, last.device)}</select></label></div>
    <p class="bell-keys"><button type="button" data-begin>Set out the stones</button><button type="button" data-letters>Read the letters</button></p>`, (dialog) => {
    wireLetters(dialog, play);
    dialog.addEventListener('click', (event) => {
      const key = (event.target as Element).closest<HTMLElement>('button');
      if (key?.dataset.partner) {
        last = { ...last, partner: key.dataset.partner as PartnerId };
        play('paper');
        for (const each of dialog.querySelectorAll<HTMLElement>('[data-partner]')) each.setAttribute('aria-pressed', String(each === key));
      } else if (key?.dataset.begin !== undefined) {
        last = {
          ...last, board: dialog.querySelector<HTMLSelectElement>('[data-pair-board]')!.value as BoardId,
          device: dialog.querySelector<HTMLSelectElement>('[data-pair-device]')!.value as InstrumentId,
        };
        keepTable(openTable((Math.random() * 2 ** 32) >>> 0, last.partner, last.board, last.device, open?.pool));
        dialog.close();
        play('rustle');
        playPair(play, open);
      }
    });
  });
}

function playPair(play: Sound, open: Opened | undefined): void {
  let table = pairTable();
  if (!table) return;
  const partner = PARTNERS[table.partner];
  openPage('copy-page paper-page far-page pair-page', `With ${partner.name}`, '<div class="paper-table pair-table"></div>', (dialog) => {
    const root = dialog.querySelector<HTMLElement>('.pair-table')!;
    let pick: { hand: number } | { at: number } | null = null;
    let mine: PairStep | null = null;
    let theirs: PairStep | null = null;
    let news: PartnerId[] = [];
    let leaving = false;
    let timer = 0;
    let shut = true;
    const draw = (words = '', focus = '') => {
      if (!table) return;
      const board = table.state.boardId;
      const yours = table.phase === 'play' && table.turn === 'you';
      const state = seat(table, 'you');
      const openTo = yours && pick ? pairReach(table, pick, 'you') : [];
      const tags = new Map<number, string>();
      if (yours && pick) for (const to of openTo) {
        const points = tryAct(state, 'hand' in pick ? { place: pick.hand, to } : { from: pick.at, to })?.score?.exact;
        if (points && points !== '0') tags.set(to, `+${number(BigInt(points))}`);
      }
      const plan = intent(table);
      const planned = plan && seat(table, 'them');
      const latest = theirs ?? mine;
      const lit = latest ? latest.lines.flatMap((id) => [...boardOf(board, latest.result.state.turns).mills[id]]) : [];
      const standing = table.state.board;
      const target = targetOf(table.round);
      const score = pairScore(table);
      const focused = root.contains(document.activeElement) ? document.activeElement as HTMLElement : null;
      const back = focus || (focused?.dataset.point !== undefined ? `[data-point="${focused.dataset.point}"]` : focused?.dataset.hand !== undefined ? '[data-hand]' : focused ? '[data-hand]' : '');
      shut = root.querySelector<HTMLDetailsElement>('.pair-details')?.open !== true;
      const over = table.phase === 'won' || table.phase === 'lost';
      const side = over ? `<h3>${table.phase === 'won' ? 'All nine Measures' : `Measure ${roman(table.round)}, not reached`}</h3>
          <p>${table.phase === 'won' ? `${number(score)} of ${number(BigInt(target))} in the ninth.` : `${number(score)} of ${number(BigInt(target))}, and ${table.state.actions ? 'neither of you could act' : 'the actions are gone'}. ${table.round > 1 ? `You completed ${table.round - 1} ${table.round === 2 ? 'Measure' : 'Measures'} together.` : ''}`}</p>
          <p class="far-hand small copy-${tone(table.partner)}">${struck(SAYS[table.partner][table.phase === 'won' ? 'won' : 'lost'])}</p>
          ${news.map((id) => `<p class="pair-news"><b>${PARTNERS[id].name}</b> ${id === 'keeper' ? 'has taken off his apron and asks if there is room for him.' : 'has written to you. They will sit down with you now.'}</p>`).join('')}
          <p class="bell-keys paper-keys"><button type="button" data-anew>Play again</button><button type="button" data-close>Get up</button></p>`
        : table.phase === 'gifts' ? `<h3>Measure ${roman(table.round)} completed</h3><p>${number(score)} of ${number(BigInt(target))}, with ${table.state.actions} ${table.state.actions === 1 ? 'action' : 'actions'} left.</p>
          <p>${table.partner === 'keeper' ? `The Shopkeeper wants nothing. “You have mine.” ${table.picks > 1 ? 'Choose two.' : 'Choose one more.'}` : `${partner.name} took <b>${table.took ? giftWords(table.took).name : 'nothing'}</b>. Choose one for yourself.`}</p>
          <div class="pair-gifts">${table.gifts.map((gift, i) => {
            const { name, rule } = giftWords(gift);
            return `<button type="button" data-gift="${i}"><span aria-hidden="true">${gift.kind === 'relic' ? relicMedallion(gift.relic) : stoneSvg({ id: `gift-${i}`, color: gift.color, type: gift.cut })}</span><span><b>${name}</b>${rule}</span></button>`;
          }).join('')}</div>`
        : `<div class="pair-hands"><div class="paper-hand" role="group" aria-label="Your hand">${state.hand.map((stone, i) => `<button type="button" data-hand="${i}" aria-pressed="${!!pick && 'hand' in pick && pick.hand === i}" ${yours ? '' : 'disabled'} aria-label="In your hand: ${stoneWords(stone)}">${stoneSvg(stone)}</button>`).join('') || '<i>Your hand is empty.</i>'}</div>
            <p class="pair-across" aria-label="${partner.name} holds ${table.them.hand.map(stoneWords).join(', ') || 'nothing'}"><span>Across from you</span>${table.them.hand.map((stone) => stoneSvg(stone)).join('')}</p></div>
          <p class="pair-plan copy-c">${yours ? (plan ? `${handMark('c')} They mean to play ${actWords(planned!, plan, board)}.` : 'They have nothing to play.') : `${partner.name} is thinking.`}</p>
          <div class="paper-news pair-log" role="status">${mine ? `<p>You: ${lower(pairStepWords(mine, board))}</p>` : ''}${theirs ? `<p>${partner.name}: ${lower(pairStepWords(theirs, board))} <span class="far-hand small copy-${tone(table.partner)}">${struck(partnerSays(table, theirs))}</span></p>` : ''}${words ? `<p>${words}</p>` : ''}</div>
          <div class="bell-keys paper-keys"><button type="button" data-pair-discard ${yours && pick && 'hand' in pick && state.bag.length ? '' : 'disabled'}>Discard it</button><button type="button" data-leave>${leaving ? 'Give up this table?' : 'Give up'}</button></div>`;
      root.innerHTML = `${paperBoard(board, standing, {
        keys: table.phase === 'play', picked: pick && 'at' in pick ? pick.at : -1, open: openTo, lit, turns: table.state.turns, tags,
        theirs: standing.flatMap((stone, i) => (stone && ownerOf(stone) === 'them' ? [i] : [])),
        over: plan && 'to' in plan && !pick ? intentArt(board, table.state.turns, 'from' in plan ? plan.from : null, plan.to) : '',
      })}
        <div class="paper-side"><p class="pair-score"><b>Measure ${roman(table.round)}</b> <span>${number(score)} of ${number(BigInt(target))}</span> <span>${table.state.actions} of ${PAIR_ACTIONS} actions left</span></p>
          <div class="pair-bar" aria-hidden="true"><i style="width:${Math.min(100, Number((score * 100n) / BigInt(target)))}%"></i></div>${side}${over ? '' : sideDetails(table)}</div>`;
      if (!shut) root.querySelector<HTMLDetailsElement>('.pair-details')?.setAttribute('open', '');
      if (back) (root.querySelector<HTMLElement>(`${back}:not(:disabled)`) ?? root.querySelector<HTMLElement>('button:not(:disabled)'))?.focus({ preventScroll: true });
    };
    const sound = (step: PairStep) => play('discard' in step.act ? 'paper' : step.lines.length ? 'mill' : 'set');
    /** Theirs, after a moment to see what yours did. */
    const reply = () => {
      window.clearTimeout(timer);
      if (!table || table.phase !== 'play' || table.turn !== 'them') return;
      timer = window.setTimeout(() => {
        if (!table || !dialog.open) return;
        const act = choose(table);
        const done = act && takeAct(table, act);
        if (!done) return;
        table = done.table;
        theirs = done.step;
        news = keepTable(table);
        sound(done.step);
        draw();
        reply();
      }, motionStill() ? 250 : 1000);
    };
    const act = (next: Act) => {
      const done = table && takeAct(table, next);
      if (!done) return;
      table = done.table;
      mine = done.step;
      theirs = null;
      pick = null;
      leaving = false;
      news = keepTable(table);
      sound(done.step);
      if (table.phase === 'gifts' || table.phase === 'won') play('chime');
      draw('', table.phase === 'play' ? '' : '[data-gift], [data-anew]');
      reply();
    };
    root.addEventListener('click', (event) => {
      const key = (event.target as Element).closest<HTMLButtonElement>('button');
      if (!key || !table) return;
      const yours = table.phase === 'play' && table.turn === 'you';
      // Stones and points are pressed in quick succession. Any other key gives way to new ones.
      if (key.dataset.hand === undefined && key.dataset.point === undefined) turnPage();
      if (key.dataset.gift !== undefined) {
        const next = takeGift(table, Number(key.dataset.gift));
        if (!next) return;
        table = next;
        mine = theirs = null;
        keepTable(table);
        play(table.phase === 'play' ? 'rustle' : 'paper');
        draw('', table.phase === 'play' ? '[data-hand]' : '[data-gift]');
      } else if (key.dataset.anew !== undefined) {
        dialog.close();
        setPair(play, open);
      } else if (key.dataset.leave !== undefined) {
        if (!leaving) {
          leaving = true;
          draw('', '[data-leave]');
          return;
        }
        window.clearTimeout(timer);
        keepTable(null);
        dialog.close();
        play('rustle');
        setPair(play, open);
      } else if (!yours) return;
      else if (key.dataset.pairDiscard !== undefined) {
        if (pick && 'hand' in pick) act({ discard: pick.hand });
      } else if (key.dataset.hand !== undefined) {
        const hand = Number(key.dataset.hand);
        pick = pick && 'hand' in pick && pick.hand === hand ? null : { hand };
        draw('', `[data-hand="${hand}"]`);
      } else if (key.dataset.point !== undefined) {
        const at = Number(key.dataset.point);
        if (pick && pairReach(table, pick, 'you').includes(at)) return act('hand' in pick ? { place: pick.hand, to: at } : { from: pick.at, to: at });
        const stone = table.state.board[at];
        if (!stone) return draw(pick ? 'The chosen stone cannot go there.' : '');
        if (ownerOf(stone) === 'them') return draw('That stone is theirs to move.');
        pick = pick && 'at' in pick && pick.at === at ? null : { at };
        draw(pick && !pairReach(table, pick, 'you').length ? 'That stone has nowhere to go.' : '');
      }
    });
    dialog.addEventListener('close', () => window.clearTimeout(timer));
    draw();
    // It was their turn when you last got up.
    window.setTimeout(reply, 0);
  });
}

/** Each writes in their own ink. The Shopkeeper's is black. */
const tone = (id: PartnerId) => (id === 'pencil' ? 'c' : id === 'geometer' ? 'a' : id === 'alchemist' ? 'b' : 'own');

/** For the examination table. */
export const recordPiece = (): string => {
  const { record } = practitionerFinds();
  return record ? recordBack(record.board, record.points, record.points.length, 'The back of a closing record: pale stones on a board that is the other way up') : '';
};
export const farPiece = () => farRoom('The room downstairs, drawn from the second chair');
