import { DEPTHS, type DepthId } from './game/depths';
import { account, fitsPress, halfKey, HINTS, paidKey, pressKey, RECEIPTS, receiptRelics } from './game/receipts';
import { noteSecrets, secrets } from './secrets';
import { receiptArt, seal } from './art/accounts';
import { RELIC_DEFS, RECEIPT_RELICS } from './game/relics';

const rows = ['Top', 'Middle', 'Bottom'];
const columns = ['Left', 'Center', 'Right'];
export function receiptPrize(index:number) {
  const relic=RELIC_DEFS[RECEIPT_RELICS[index]];
  return `<div class="dp-prize dp-ware">${receiptArt(index)}<div><small>${relic.rarity} · Workshop</small>
    <h3>${relic.fullName ?? relic.name}</h3><p>${relic.effect}</p></div></div>`;
}

export function receiptLink(id: DepthId, fresh = false, actionLabel?: string) {
  const known = secrets();
  if (id==='counter' && known.has(paidKey)) return '<div class="tear"><button type="button" data-deep="receipts">Read the last receipt</button><span>The ink is in your hand. The Shopkeeper’s Next Pupil joins future Workshops.</span></div>';
  const found = known.has(halfKey(id));
  const clue = id === 'counter' ? 'The last line is still blank.' : HINTS[id];
  const label = fresh ? 'A torn receipt · Read it' : found ? 'Filed in the Ledger' : 'A pencil mark';
  let message = found ? 'The ink matches a hand in the Shopkeeper’s Ledger.' : clue;
  if (fresh) {
    const { halves, pairs } = account(known);
    const joined = RECEIPTS.find(r => (r.left === id || r.right === id) &&
      known.has(halfKey(r.left)) && known.has(halfKey(r.right)));
    if (halves === 1) message = 'From now on you may choose your table at each descent.';
    else if (joined && pairs === 1) message = 'A seam opens in your pocket. You may exchange a stone at the next descent.';
    else if (joined && pairs === 3) message = 'The spare pocket now holds three stones to choose from.';
    else if (pairs === 6) message = 'Six receipts. The handle of the brass punch comes loose.';
    else if (joined) message = joined.line;
    if (joined) message += ' New in future Workshops · '+RELIC_DEFS[RECEIPT_RELICS[RECEIPTS.indexOf(joined)]].name+'.';
  }
  return `<div class="tear"><button type="button" data-deep="receipts">${actionLabel ?? label}</button>
    <span role="status">${message}</span></div>`;
}

export function readReceipts(onReturn?: () => void) {
  const el = document.createElement('dialog');
  el.className = 'dp receipt-book';
  el.setAttribute('aria-label', 'The Thirteenth Receipt');
  document.body.append(el);
  el.onclose = () => { el.remove(); onReturn?.(); };
  const holes = new Set<number>();
  let response = '';
  function render() {
    const known = secrets();
    const { pairs, halves, pocket, pressed, paid } = account(known);
    const joined = RECEIPTS.map(({left,right,hole,title,line},i) => {
      const both = known.has(halfKey(left)) && known.has(halfKey(right));
      function side(id: DepthId, at: string) {
        const found = known.has(halfKey(id));
        return `<span class="rip ${found?'ink':''}"><small>${DEPTHS[id].name}</small><b>${found?at:'· · ·'}</b></span>`;
      }
      return `<details class="bill"><summary><span class="dp-seal">${seal(i)}<small>${title}</small></span>
        ${side(left,rows[Math.floor(hole/3)])}${side(right,columns[hole%3])}</summary>
        ${both ? '<p class="writ">'+line+'</p>'+receiptPrize(i) : ''}
        <p><b>III ·</b> ${HINTS[left]}</p><p><b>VI ·</b> ${HINTS[right]}</p></details>`;
    }).join('');
    const squares = Array.from({length:9},(_,i) => {
      const punched = pressed ? RECEIPTS.some(r=>r.hole===i) : holes.has(i);
      const letter = pressed && !punched ? 'YOU'[i/4] : '';
      return `<button type="button" data-hole="${i}" aria-pressed="${punched}" aria-label="${rows[Math.floor(i/3)]} row, ${columns[i%3]} column ${letter}" ${pressed||pairs<6?'disabled':''}><svg data-engraved="true" viewBox="0 0 60 60" aria-hidden="true">
        <circle cx="30" cy="30" r="27" fill="none" stroke="currentColor"/>
        <circle cx="30" cy="30" r="24" fill="none" stroke="currentColor" stroke-dasharray="1 3"/>
        <path d="M30 4v6m0 40v6M4 30h6m40 0h6" stroke="currentColor"/>
        <circle class="pierced" cx="30" cy="30" r="17" fill="currentColor"/>
        </svg><span>${letter}</span></button>`;
    }).join('');
    const unlock = pairs===0 ? 'Join one receipt to open the spare pocket.' : pairs<3 ?
      'Three receipts will widen the pocket.' : 'The pocket is fully lined.';
    const story = paid ?
      'He turns the book round. You sign beneath the last pupil. “Mind you leave a little room,” he says. A small hand is already reaching up for the pen.' :
      '“You thought I meant the cost of the seat.” He turns the page. “I meant who was going to pay for the next one.”';
    el.innerHTML = `<header><small>The Shopkeeper’s Ledger · Loose accounts</small><button type="button" data-close>Close</button></header>
      <h2>The Thirteenth Receipt</h2>
      <p class="writ">“Twelve tables, and he has charged for thirteen seats. Who is the last one for?”</p>
      <div class="accounts"><section><h3>${halves} ${halves===1?'half':'halves'} · ${pairs} of 6 joined</h3>
        <p>Open a slip for its two clues. Follow each on its own board. What you find stays here even if the Attempt ends.</p>
        ${joined}</section>
        <section class="press"><h3>${paid?'Paid forward':pressed?'The last seat':'The brass punch'}</h3>
          <p>${pressed?'Three letters remain. He slides the receipt across to you.':'III gives the row. VI gives the column. Punch each joined receipt once and read what remains.'}</p>
          <div class="die">${squares}</div>
          ${pressed ? '<p class="writ">'+story+'</p><p><b>The Counter</b> is open after Omen VI.</p>' :
            '<button type="button" class="deep-main" data-pull '+(pairs<6?'disabled':'')+'>'+(pairs<6?'Six receipts required':'Pull the handle')+'</button>'}
          <p role="status">${response}</p>
          <div class="terms">
            <p>${halves?'✓ Choose any open board at each descent.':'The first half lets you choose your board at each descent.'}</p>
            ${pocket?'<p>✓ Before your first action, exchange one hand stone for '+(pocket===1?'the top stone.':'one of the top three stones.')+'</p>':''}
            <p>${unlock}</p>
            <p><b>${receiptRelics(known).length} of 8 Workshop relics</b> · Each joined slip reveals a relic for future Attempts at any Degree.</p>
            ${pressed ? receiptPrize(6) : ''}
            ${paid ? receiptPrize(7) : ''}
          </div>
        </section>
      </div>`;
    el.querySelector<HTMLButtonElement>('[data-close]')!.onclick = () => el.close();
    el.querySelectorAll<HTMLButtonElement>('[data-hole]').forEach(button => {
      button.onclick = () => {
        const i = Number(button.dataset.hole);
        if (holes.has(i)) holes.delete(i); else holes.add(i);
        button.setAttribute('aria-pressed',String(holes.has(i)));
        el.querySelector('[role=status]')!.textContent = holes.size+' of 6 punched';
      };
    });
    const press = el.querySelector<HTMLButtonElement>('[data-pull]');
    if (press) press.onclick = () => {
      if (!fitsPress(secrets(),holes)) {
        el.querySelector('[role=status]')!.textContent = holes.size===6 ?
          'The holes miss the pins. Check the rows against the columns.' : 'The handle needs exactly six holes.';
        return;
      }
      noteSecrets(pressKey);
      response = 'A thirteenth table opens. The Shopkeeper’s Brass Punch joins future Workshops.';
      render();
      el.querySelector<HTMLButtonElement>('[data-close]')!.focus();
    };
  }
  render();
  el.showModal();
}
