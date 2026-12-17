import { roman } from './art/notebook';
import { omenSign } from './art/omens';
import { boardOf } from './game/board';
import { INSTRUMENT_DEFS } from './game/instruments';
import { RELIC_DEFS } from './game/defs';
import { fullPoints, formatPoints, toBig } from './game/points';
import { OMEN_DEFS } from './game/omens';
import type { GameState, OmenId } from './game/types';
import { omenRule, type RuleContext } from './omens';
import type { Playlog } from './playlog';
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

export function showBook(book: Book, saved: boolean, run?: { game: GameState; log: Playlog; retry: () => void }) {
  const el = page('The Shopkeeper’s Ledger', run ? 'Seed ' + run.game.seed : 'From the counter');
  if (!saved) write(el,'p','Browser storage unavailable. New entries last only for this session.');
  if (run) {
    const {game, log} = run;
    const lost = game.phase === 'defeat';
    if (lost) write(el, 'blockquote', parting(book, game));
    if (lost) {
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
  const opened = Math.min(book.wins, leaves.length);
  write(el,'h3','The locked drawer · ' + opened + ' of ' + leaves.length);
  // One wick for each of the nine fires. An empty saucer marks a page still to come.
  const lamps = write(el, 'div', '', 'drawer-lamps');
  lamps.setAttribute('aria-hidden','true');
  lamps.innerHTML = leaves.map((_,i) => `<svg viewBox="0 0 40 36" fill="none" stroke="currentColor" stroke-width="1.2">
    <path d="M4 22 Q19 26 36 22 Q32 31 25 31 L26 33 H14 L15 31 Q9 31 4 22Z M7 25 Q20 29 33 25 M12 30 H28 M20 24 v-4"/>
    <path d="M8 26l4 4m0-3 3 3m1-3 3 3m1-3 3 3m1-3 3 3m1-4 2 2" stroke-width=".7"/>
    ${i < opened ? '<path d="M20 21C9 16 21 10 19 3C27 10 29 19 20 21Z" fill="#b04a22"/><path d="M20 20Q17 18 22 12Q24 18 20 20" fill="#ffe19b" stroke="none"/><path d="M10 17L5 15 M12 12L7 8M15 8L13 3M27 10L31 5M29 14L35 11M30 18L37 17"/>' : ''}
  </svg>`).join('');
  for (const [i,text] of leaves.slice(0,book.wins).entries()) {
    const sheet = document.createElement('details');
    sheet.open = i === Math.min(leaves.length, book.wins) - 1;
    write(sheet,'summary','Page ' + roman(i+1));
    write(sheet,'blockquote',text);
    el.append(sheet);
  }
  if (book.wins < leaves.length) write(el,'p','Complete the Ninth to find another page in the drawer.');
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

export function preparations(game: GameState, round: number, ids: OmenId[], rules: RuleContext | null,
  offers: {name: string; rule: string; price: number; why: string | null}[], accept: () => void) {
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
  if (offers.length) {
    write(el,'h3','The reserve case · $' + game.money + ' in hand');
    write(el,'p','Inspect an offer below. Once per Attempt, you may replace the regular offers with these for free. You still pay for purchases. Earned offers and normal restocks stay available.');
    for (const {name, price, rule, why} of offers) {
      const item = document.createElement('details');
      const row = write(item,'summary','','reserve-row');
      write(row,'span',name);
      write(row,'strong',(why ? why + ' · ' : '') + '$' + price,why ? 'short' : '');
      // Same formatted ability text as the counter, including mastery and stone colors.
      write(item,'p','').innerHTML = rule;
      el.append(item);
    }
    key(el,'Swap cases for free',accept);
  } else if (game.reserveUsed) write(el,'p','The reserve case has already been opened this Attempt.');
  el.showModal();
}
