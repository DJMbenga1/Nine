import { readReceipts } from './receiptBook';
import { account } from './game/receipts';
import { tally } from './firstGame';
import { drawerLamp } from './art/drawerLamp';
import { roman } from './art/notebook';
import { omenSign } from './art/omens';
import { descentEnding } from './game/depths';
import { boardOf } from './game/board';
import { INSTRUMENT_DEFS } from './game/instruments';
import { RELIC_DEFS } from './game/defs';
import { fullPoints, formatPoints, toBig } from './game/points';
import { OMEN_DEFS } from './game/omens';
import type { GameState, OmenId } from './game/types';
import { omenRule, type RuleContext } from './omens';
import { PINS, pinsDrawn, schoolFinds } from './lastSchool';
import type { Playlog } from './playlog';
import { SLIPS, answerTo, heard, secrets } from './secrets';
import './secrets.css';
import { advice, leaves, lessonFromLoss, oddities, parting, replies, sealAdvice, type Book } from './keeperBook';

function page(title: string, overline: string) {
  const el = document.createElement('dialog');
  el.className = 'keeper-page';
  el.setAttribute('aria-labelledby','keeper-title');
  el.innerHTML = '<header><span></span><button type="button" aria-label="Close book">Close ×</button></header><h2 id="keeper-title"></h2>';
  el.querySelector('span')!.textContent = overline;
  el.querySelector('h2')!.textContent = title;
  el.querySelector('button')!.onclick = () => el.close();
  el.onclose = () => el.remove();
  el.onkeydown = e => e.stopPropagation();
  el.onkeyup = e => e.stopPropagation();
  document.body.append(el);
  return el;
}

function write(el: HTMLElement, tag: string, value: string, kind = '') {
  const p = document.createElement(tag);
  p.textContent = value;
  p.className = kind;
  el.append(p);
  return p;
}

function key(el: HTMLDialogElement, label: string, run: () => void) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'key gilt';
  write(btn,'span',label);
  btn.onclick = () => { el.close(); run(); };
  el.append(btn);
}

export function showBook(book: Book, saved: boolean, run?: { game: GameState; log: Playlog; retry: () => void }, named: () => void = () => {}, tablet?: { markup: string; look: () => void }) {
  const el = page('The Shopkeeper’s Ledger', run ? 'Seed ' + run.game.seed : 'From the counter');
  if (!saved) write(el,'p','Browser storage unavailable. New entries last only for this session.');
  const { halves } = account(secrets());
  if (halves) {
    const slips = document.createElement('button');
    slips.type = 'button';
    slips.className = 'key gilt';
    write(slips,'span','The Thirteenth Receipt · '+halves+' / 12');
    slips.onclick = () => readReceipts();
    el.append(slips);
  }
  if (run) {
    const {game, log} = run;
    const lost = game.phase === 'defeat';
    if (lost) write(el, 'blockquote', parting(book, game));
    const descent = descentEnding(game.wager);
    if (lost && descent) {
      write(el,'h3','The Deeper Measure');
      write(el,'p',descent);
      key(el,'Retry this seed',run.retry);
    } else if (lost) {
      write(el,'h3','For the next Attempt');
      const gap = toBig(game.targetExact) - toBig(game.scoreExact);
      const best = toBig(game.roundBestExact);
      const short = 'Measure ' + roman(game.round) + ' fell ' + fullPoints(gap.toString()) + ' points short.';
      write(el,'p',short + (best > 0n ? ' Your strongest action here scored ' + fullPoints(best.toString()) + '.' : ''));
      write(el,'p',lessonFromLoss(game,log));
      const seal = sealAdvice(game.round, game.degree ?? 0);
      if (seal) write(el,'p',seal);
      key(el,'Retry this seed',run.retry);
    }
    write(el,'h3','The Attempt');
    write(el,'p',boardOf(game.boardId).name + ' · ' + INSTRUMENT_DEFS[game.instrumentId].name +
      (game.degree ? ' · Degree ' + roman(game.degree) : ' · Ordinary') + (log.lesson ? ' · First Lesson' : ''));
    const table = document.createElement('table');
    table.innerHTML = '<thead><tr><th>Measure</th><th>Score / target</th><th>Actions used</th><th>Discards</th></tr></thead>';
    const body = document.createElement('tbody');
    for (const entry of log.measures) {
      const row = body.insertRow();
      row.className = entry.kept ? '' : 'short';
      for (const value of [roman(entry.round),formatPoints(entry.score)+' / '+formatPoints(entry.target),entry.used,entry.discards])
        row.insertCell().textContent = String(value);
      row.cells[1].title = fullPoints(entry.score) + ' / ' + fullPoints(entry.target);
      const notes = (entry.omens ?? []).map(id => OMEN_DEFS[id]?.name);
      if (entry.mills) notes.push(entry.mills + (entry.mills === 1 ? ' mill' : ' mills'));
      if (toBig(entry.best)) notes.push('Best action ' + formatPoints(entry.best!));
      if (entry.bought.length || entry.spent) notes.push('$' + entry.spent + ' spent', ...entry.bought);
      if (notes.length) {
        const cell = body.insertRow().insertCell();
        cell.colSpan = 4;
        cell.className = 'purchases';
        cell.textContent = notes.join(' · ');
      }
    }
    table.append(body);
    el.append(table);
    if (lost) write(el,'p','Retry opens the same board, device, Degree and starting deal. Your choices can change later draws and Omens.');
  }
  write(el,'h3','Marks in the margin');
  write(el,'p','Score twice the target in one action. The highest such score for each board and Measure appears here.');
  for (const mark of book.marks) {
    const details = document.createElement('details');
    details.className = 'margin-mark';
    const head = write(details,'summary',roman(mark.round) + ' · ' + boardOf(mark.board).name + ' · ' + formatPoints(mark.total));
    head.title = fullPoints(mark.total);
    write(details,'p',INSTRUMENT_DEFS[mark.device].name + ' · Seed ' + mark.seed + ' · Action ' + mark.action +
      (mark.degree ? ' · Degree ' + roman(mark.degree) : '') + ' · Score ' + fullPoints(mark.total) + ' · Target ' + fullPoints(mark.target));
    write(details,'p',[...mark.lines, ...mark.relics.map(id => RELIC_DEFS[id]?.name)].join(' · '));
    el.append(details);
  }
  const names = heard();
  if (names.length) {
    write(el,'h3','Names he has called you · ' + names.length + ' of ' + SLIPS.length);
    for (const slip of names) write(el,'blockquote',slip.line);
    if (names.length < SLIPS.length) write(el,'p','None of them is yours. He will try another one day.');
    else {
      write(el,'p',secrets().has('named') ? 'One of them was his.' : 'Nobody ever answered to them. One is not a student’s name at all. Say it back to him.');
      const list = write(el,'div','','name-list');
      const reply = document.createElement('blockquote');
      reply.setAttribute('role','status');
      for (const slip of SLIPS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = slip.name;
        btn.setAttribute('aria-pressed','false');
        btn.onclick = () => {
          for (const other of list.children) other.setAttribute('aria-pressed', String(other === btn));
          reply.textContent = slip.reply;
          if (answerTo(slip.id)) named();
          reply.scrollIntoView({ block: 'nearest' });
        };
        list.append(btn);
      }
      el.append(reply);
    }
  }
  // Signing the unsigned page brings the ninth out early.
  const pages = leaves.map((text, i) => ({ text, i })).filter(({ i }) => i < book.wins || (i === leaves.length - 1 && secrets().has('signed')));
  const opened = pages.length;
  write(el,'h3','The locked drawer · ' + opened + ' of ' + leaves.length);
  // One wick for each of the nine fires. An empty saucer marks a page still to come.
  const lamps = write(el, 'div', '', 'drawer-lamps');
  lamps.setAttribute('aria-hidden','true');
  lamps.innerHTML = leaves.map((_,i) => drawerLamp(pages.some(page => page.i === i))).join('');
  for (const {i,text} of pages) {
    const sheet = document.createElement('details');
    sheet.open = i === pages[pages.length - 1].i;
    write(sheet,'summary','Page ' + roman(i+1));
    write(sheet,'blockquote',text);
    el.append(sheet);
  }
  // The tablet is under the last page: it is in reach once that page has been read, and stays so.
  if (tablet && (schoolFinds().lifted || pages.some(({ i }) => i === leaves.length - 1))) {
    el.insertAdjacentHTML('beforeend', tablet.markup);
    el.querySelector<HTMLElement>('[data-tablet]')?.addEventListener('click', () => {
      el.close();
      tablet.look();
    });
  }
  else if (tablet && pinsDrawn().length === PINS.length) write(el,'p','Something heavy has come loose at the bottom of the drawer. It is underneath the ninth page.');
  if (opened < leaves.length) write(el,'p','Complete the Ninth to find another page in the drawer.');
  if (tally()) {
    write(el,'h3','The First Game');
    write(el,'p',tally());
  }
  if (book.encounters.length) write(el,'h3','Odd occurrences');
  for (const line of book.encounters) {
    write(el,'blockquote',line);
    const reply = replies[oddities.indexOf(line)];
    if (!reply) continue;
    const conversation = document.createElement('details');
    write(conversation,'summary',reply[0]);
    write(conversation,'p',reply[1]);
    el.append(conversation);
  }
  el.showModal();
}

export function preparations(game: GameState, round: number, ids: OmenId[], rules: RuleContext | null) {
  const el = page('Before Measure ' + roman(round), 'The Shopkeeper’s counsel');
  for (const id of ids) {
    const section = document.createElement('section');
    section.innerHTML = omenSign(id);
    write(section,'h3',OMEN_DEFS[id].name);
    write(section,'p',omenRule(id,game.challenge.pale,rules));
    write(section,'blockquote',advice[id]);
    el.append(section);
  }
  const seal = sealAdvice(round, game.degree ?? 0);
  if (seal) write(el,'p',seal);
  el.showModal();
}
