import { formatPoints, toBig } from './game/points';
import type { LedgerEntry } from './game/types';
import { roman } from './art/notebook';
import { lines, solid } from './art/ink';
import { book, candle } from './art/motifs';
import { FONT, HAND, LEAF, MARK, PRINT, RUBRIC, plate, seeded, stoneFace, txt } from './art/engraved/kit';
import { binding, cartouche, featherParts, vine } from './art/engraved/plates/study-cuts';
import { studyWindow } from './art/engraved/plates/study';
import { workshopKey } from './art/engraved/plates/settings';

const line = '“My handwriting. I never touched the quill.”';
const repeat = (n: number, fn: (i: number) => string) => Array.from({length: n}, (_, i) => fn(i)).join('');
const cut = (d: string, w = .75, color = PRINT) => lines(d, w, color);
const shape = (d: string, fill = MARK, w = 1.5) => solid(d, fill, ` stroke="${PRINT}" stroke-width="${w}" stroke-linejoin="round"`);
const center = { anchor: 'middle' } as const;
const number = (n: bigint) => formatPoints(n.toString());
const hand = (x: number, y: number, n: bigint, size: number) => {
  const digits = number(n);
  return txt(x, y, digits, { ...center, font: FONT.hand, size: Math.min(size, 188 / digits.length), weight: 600, fill: HAND });
};

// Each half has a binding board, exposed signatures, a ruled edge and a shadow in the gutter.
function leaf() {
  return shape('M260 147Q208 115 39 146L24 395Q183 370 260 397Z', PRINT)
    + shape('M260 145Q196 119 43 144L28 390Q186 366 260 393Z', LEAF)
    + cut(repeat(4,i => `M${30+i} ${387-2*i}Q178 ${364-2*i} 259 ${391-2*i}`), .86)
    + shape('M260 143Q215 116 46 141L31 378Q204 353 260 383Z', MARK, 1.7)
    + cut('M247 146Q211 128 57 150L43 364Q210 344 247 367Z', 1, RUBRIC)
    + cut(repeat(5, i => `M${251+2*i} ${141+i*.45}v${236+i}`), .38)
    + cut('M42 379l-1 8m2-9v8m5-8v5m5-6v5m1-5v7m4-8v7m6-7v7m5-8v6m3-6v5M213 370v8m3-7v9m5-9v7m7-5v8m1-8v8m6-7v7m3-6v8m6-6v7m3-6v7m3-5v6', .55);
}

function room() {
  const r = seeded('ledger-study');
  const shelves = [43, 50, 42, 55, 46, 38].map((h,i) => {
    const x = 3 + i*10, lean = i === 5 ? 11 : 0;
    return shape(`M${x} 64l${lean} -${h}h9l${-lean} ${h}Z`, MARK, .8)
      + book(x,64,9,h,r,{standing:true, bands:2, lean}) + binding(x,9,h,lean,i);
  }).join('');
  const taper = candle(68,146,63,10,r,{ drips:3 });
  const { win, front } = studyWindow(r);
  return shape('M9 49H511V439H9Z', LEAF,2.7)
    + shape('M17 57H503V406H17Z',MARK,1)
    + cut(repeat(158,i => `M${20+i*3.05} 58v112`),.64)
    + cut(repeat(72,i => `M18 ${169+i*3.3}q42 ${r() * 4-2} 80 0H502`),.57)
    + `<g transform="translate(364 53) scale(1.48)">${shelves}</g>`
    + `<g transform="translate(126 115) scale(1.4) translate(-351 -105)">${vine()}</g>`
    + `<g transform="translate(260 8) scale(1.52) translate(-410 -28)">${win + front}</g>`
    + `<g transform="translate(345 75) rotate(85) scale(1.72) translate(-9.6 0)">${workshopKey(0,'quatrefoil',r)}</g>`
    + shape('M342 71a3 3 0 1 1 6 0a3 3 0 1 1 -6 0',PRINT)
    + cut('M345 71v5',2)
    + shape('M62 82h12v65H62Z',LEAF,.7) + taper.ink + solid(taper.flame,'#bd762d')
    + cut(repeat(16,i=>`M68 74m${Math.cos(i*.393)*11} ${Math.sin(i*.393)*11}l${Math.cos(i*.393)*(7+i%3*3)} ${Math.sin(i*.393)*(7+i%3*3)}`),.88);
}

function receipt() {
  const t = 'translate(376 164) scale(1.14) translate(-240 -36)';
  return `<g transform="${t}">${cartouche(101)}</g>`
    + txt(376,195, 'The Shopkeeper’s', { ...center, font: FONT.fellSc, size: 20 })
    + txt(376,225, 'LEDGER', { ...center, size: 32, ls: 2 })
    + txt(376,243, 'No. CC', { ...center, size: 14, italic:true, fill:RUBRIC })
    + cut('M306 249H446M324 252H428',.95);
}

function seal(award: bigint) {
  const teeth = repeat(38,i=>`<path transform="rotate(${i*360/38})" d="M0 -21v-3" stroke="${RUBRIC}" stroke-width="1.45"/>`);
  return `<g class="ledger-stamp">
    <g transform="translate(432 282) rotate(-13)">
      <circle r="25" fill="none" stroke="${RUBRIC}" stroke-width="2"/>
      <circle r="20" fill="none" stroke="${RUBRIC}" stroke-width="1"/>${teeth}
      ${txt(0,9,'×9',{...center, size:31, fill:RUBRIC})}
    </g>
    ${shape('M282 313H469L461 329L469 346H282L290 329Z',RUBRIC,1.7)}
    ${cut('M297 317H453M297 342H453',.72,LEAF)}
    ${txt(376,338,'+'+number(award),{...center, size:28, fill:LEAF})}
  </g>`;
}

const left = leaf();
let background: string | undefined;
function scene() {
  return background ??= room() + left + `<g transform="translate(520 0) scale(-1 1)">${left}</g>`
    + shape('M255 382L254 413L261 407L268 413L265 382Z',RUBRIC,.8)
    + cut('M260 145V383',2)
    + cut('M62 350Q144 343 227 348M63 353Q144 346 227 351',.84, RUBRIC)
    + receipt();
}

function entries(page: LedgerEntry[]) {
  const r = seeded('ledger-tally');
  return page.map(({color,exact},i) => {
    const y = 161 + i*21.6, x = 77 - i*1.2;
    return `<g transform="translate(${x} ${y}) rotate(-2)">
      ${txt(0,5,roman(i+1)+'.',{...center, italic:true,size:15})}
      ${lines('M44 2h35',1.1,HAND,' stroke-dasharray=".4 4"')}
      <g class="entry-ink">
        ${stoneFace(29,0,8.6,color==='prismatic' ? 'gold' : color,r,{wash:.78})}
        ${hand(123,7,toBig(exact),25)}
      </g>
    </g>`;
  }).join('');
}

/** The plate is a receipt for an already settled bonus. Hurrying never changes the award. */
export function openLedger(layer: Element, page: LedgerEntry[], first: boolean, still: boolean, brisk: boolean) {
  const book = document.createElement('div');
  book.className = 'ninth-entry' + (still ? ' still' : '') + (brisk ? ' brisk' : '');
  const sum = page.reduce((n, row) => n + toBig(row.exact), 0n);
  const {well, plume} = featherParts();
  book.setAttribute('role', 'status');
  book.setAttribute('aria-label', `The Shopkeeper’s Ledger · ${number(sum)} ×9 · +${number(sum*9n)}${first ? ' ' + line : ''}`);
  book.innerHTML = plate(520, 448, scene() + entries(page) + `
    <g class="ledger-sum">
      ${hand(345,293,sum,37)}
      <path class="ledger-rule" d="M294 303Q344 300 397 302" stroke="${HAND}" stroke-width="2.2" fill="none"/>
    </g>
    ${seal(sum*9n)}
    <g transform="translate(480 377) scale(2.1) translate(-166 -186)">${well}</g>
    <g class="ledger-pen"><g transform="rotate(-19) scale(-2.2 2.2) translate(-166 -186)">${plume}</g></g>
    <g class="ledger-leaf">${left}</g>
    ${txt(27,428,'Pl. CC.',{anchor:'start', italic:true, size:14})}
    ${first ? txt(295,432,line,{...center, font:FONT.hand, size:22, fill:HAND, className:'ledger-note'}) : txt(490,428,'Carried forward.',{anchor:'end', font:FONT.hand, size:18, fill:HAND})}
  `);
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
