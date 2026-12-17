import { formatPoints, toBig } from './game/points';
import type { LedgerEntry } from './game/types';
import { INK } from './art/palette';
import { roman } from './art/notebook';

const pigment = { red: INK.oxblood, green: INK.verdigris, blue: INK.lapis, prismatic: INK.brass };
const leaf = `<path d="M260 57Q210 32 29 52L26 284Q180 267 260 289Z" fill="#c9b48a" stroke="#3b2a1d" stroke-width="3"/>
  <path d="M260 54Q198 28 34 46L31 275Q185 258 260 285Z" fill="#e8dbbd" stroke="#3b2a1d" stroke-width="1.6"/>
  <path d="M247 59Q192 39 45 55L42 263Q180 249 247 271Z" fill="none" stroke="#b38a3e" stroke-width="1.5"/>
  <path d="M260 54L246 50Q257 131 245 280L260 285Z" fill="#3b2a1d" opacity=".15"/>`;

/** The page is a receipt for an already settled bonus. Hurrying never changes the award. */
export function openLedger(layer: Element, page: LedgerEntry[], first: boolean, still: boolean, brisk: boolean) {
  const book = document.createElement('div');
  book.className = 'ninth-entry' + (still ? ' still' : '') + (brisk ? ' brisk' : '');
  const sum = page.reduce((n, row) => n + toBig(row.exact), 0n);
  const number = (n: bigint) => formatPoints(n.toString());
  const line = '“Ah. You’ve found your name.”';
  book.setAttribute('role', 'status');
  book.setAttribute('aria-label', `The Shopkeeper’s Ledger · ${number(sum)} ×9 · +${number(sum*9n)}${first ? ' ' + line : ''}`);
  book.innerHTML = `<svg data-engraved="" fill="#3b2a1d" viewBox="0 0 520 330" aria-hidden="true">
    <rect x="16" y="49" width="490" height="250" rx="10" fill="#17120d" opacity=".42"/>
    <path d="M13 43Q154 17 260 38Q366 17 507 43V294Q368 277 260 304Q152 277 13 294Z" fill="#214839" stroke="#17120d" stroke-width="5"/>
    <path d="M18 49h32l-32 30ZM502 49h-32l32 30ZM18 288h32l-32-30ZM502 288h-32l32-30Z" fill="#b38a3e" stroke="#ecd08a"/>
    <path d="M245 279l-8 45 11-9 8 10 3-41Z" fill="#8e2c22" stroke="#3b2a1d"/>
    ${leaf}<g transform="translate(520 0) scale(-1 1)">${leaf}</g>
    <text x="146" y="78" font-size="22">The Shopkeeper’s</text><text x="375" y="78" font-size="22">Ledger · No. CC</text>
    ${page.map(({color,exact},i) => {
      const x = i < 5 ? 59 : 289, y = 100 + (i%5)*34;
      return `<g transform="translate(${x} ${y})">
        <path d="M0 15h169" stroke="#b38a3e" stroke-width="1" opacity=".65"/>
        <text x="13" y="6" font-size="16">${roman(i+1)}</text>
        <g class="entry-ink"><circle cx="44" r="8" fill="${pigment[color]}" stroke="#3b2a1d"/><circle cx="42" cy="-3" r="2" fill="#e8dbbd"/>
        <text x="111" y="8" class="ledger-hand">${number(toBig(exact))}</text></g></g>`;
    }).join('')}
    <g class="ledger-sum">
      <text x="347" y="245" class="ledger-hand">${number(sum)}</text>
      <path class="ledger-rule" d="M293 252Q358 247 403 252" stroke="#3b2a1d" stroke-width="2" fill="none"/>
    </g>
    <g class="ledger-stamp">
      <g transform="translate(437 242) rotate(-13)" fill="#8e2c22">
        <circle r="33" fill="none" stroke="#8e2c22" stroke-width="4"/><circle r="27" fill="none" stroke="#8e2c22"/>
        <text y="12" font-size="39" fill="#8e2c22">×9</text>
      </g>
      <rect x="152" y="264" width="216" height="42" rx="4" fill="#214839" stroke="#ecd08a" stroke-width="2"/>
      <text x="260" y="295" font-size="31" fill="#ecd08a">+${number(sum*9n)}</text>
    </g>
    <g class="ledger-inkwell" stroke="#17120d" stroke-width="2">
      <path d="M447 277h22v9l10 8v18h-42v-18l10-8Z" fill="#24466f"/>
      <path d="M444 294v14M449 290v11" stroke="#c9b48a" fill="none"/>
      <ellipse cx="458" cy="279" rx="13" ry="4" fill="#17120d" stroke="#b38a3e"/>
    </g>
    <g class="ledger-pen" stroke="#17120d" stroke-width="2">
      <path d="M0 0Q12-69 73-92L65-61L53-55L63-55Q56-33 33-28L44-28Q31-12 8-10Z" fill="#c9b48a"/>
      <path d="M0 0Q23-37 67-84M18-29L30-59M19-29L44-39M33-48L41-68M33-48L56-63" fill="none"/>
      <path d="M0 0L4-17L14-10Z" fill="#b38a3e"/>
    </g>
    <g class="ledger-leaf">${leaf}</g>
  </svg>${first ? `<q>${line}</q>` : ''}`;
  layer.append(book);
  const rows = book.querySelectorAll('.entry-ink');
  return {
    enter(i: number) { rows[i].classList.add('written'); },
    total() { book.classList.add('totalled'); },
    stamp() { book.classList.add('signed'); },
    turn() { book.classList.add('turning'); },
    remove() { book.remove(); },
  };
}
