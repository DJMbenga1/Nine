import { degreePlate, degreeWard } from './art/degreePlates';
import { roman } from './art/notebook';
import { bestMark, type DegreeBook } from './degrees';
import { turnPage } from './doubleTap';
import { foundBoards, foundDevices } from './found';
import { BOARD_IDS, boardOf } from './game/boards';
import { DEGREES, sealSize, targetRise } from './game/degrees';
import { INSTRUMENT_DEFS, INSTRUMENT_IDS } from './game/instruments';
import type { Opened } from './game/unlocks';

export interface DegreeDisplay {
  book: DegreeBook;
  level: number;
  lines: number;
  unlocked?: number;
  unsaved?: boolean;
  /** The boards and devices to list. All of them when absent. */
  open?: Pick<Opened, 'boards' | 'devices'>;
}

export const degreeName = (n: number) => n ? `Degree ${roman(n)}` : 'Ordinary';
const mark = (n: number) => n < 0 ? '—' : n === 0 ? '✦' : roman(n);

// Nine cut rays, each with a ruled edge and an inked lozenge. The second nine light the sparks between them.
function sun(level: number) {
  const rays = Array.from({ length: 9 }, (_, i) => `<g transform="rotate(${40*i})">
    <path d="M-4 -19L0 -36L4 -19L0 -22Z" fill="${i < level ? 'currentColor' : 'none'}"/>
    <path d="M0 -22V-34 M-6 -19L-10 -29 M6 -19L10 -29"/>
    <path d="M0 -37l-1.5 -2 1.5 -2 1.5 2Z" fill="currentColor"/></g>`).join('');
  const sparks = level > 9 ? Array.from({ length: 9 }, (_, i) => `<g transform="rotate(${40*i + 20})">
    <path d="M0 -33l2 4 -2 4 -2 -4Z" fill="${i < level - 9 ? 'currentColor' : 'none'}"/></g>`).join('') : '';
  return `<svg data-engraved class="degree-sun" aria-hidden="true" viewBox="-42 -42 84 84" stroke="currentColor" fill="none">
    ${rays}${sparks}<circle r="19"/><circle r="16.7" stroke-width=".55"/>
    <text y="5" text-anchor="middle" fill="currentColor" stroke="none" font-size="${mark(level).length > 3 ? 10.5 : 15}">${mark(level)}</text></svg>`;
}

export function badge(value: number) {
  return value < 0 ? '' : `<span class="degree-mark" aria-label="Best: ${degreeName(value)}">${mark(value)}</span>`;
}

export function degreeKey({ level }: DegreeDisplay) {
  return `${sun(level)}<span>${level ? degreeName(level) : 'Degrees'}</span><i aria-hidden="true">›</i>`;
}

export function sealLabel(round: number, level: number, lines: number) {
  const size = sealSize(round, level);
  const read = Math.min(lines, size);
  const progress = read === size ? 'Broken' : `${read}/${size} lines`;
  return `${sun(level)}<span>${size ? `Seal ${roman(round / 3)} <small>${progress}</small>` : degreeName(level)}</span>`;
}

function table({ book, open }: DegreeDisplay) {
  const boards = [...open?.boards ?? BOARD_IDS, ...foundBoards()];
  const devices = [...open?.devices ?? INSTRUMENT_IDS, ...foundDevices()];
  const headers = devices.map(i => `<th scope="col"><span>${INSTRUMENT_DEFS[i].name.replace(/^The /, '')}</span></th>`).join('');
  return `<table class="degree-table"><caption>Highest Degree completed</caption>
    <thead><tr><th scope="col">Board</th>${headers}<th scope="col">Best</th></tr></thead>
    <tbody>${boards.map(b => `<tr><th scope="row">${boardOf(b).name.replace(/^The /, '')}</th>
    ${devices.map(i => `<td>${mark(bestMark(book, b, i))}</td>`).join('')}
    <td>${mark(bestMark(book, b))}</td></tr>`).join('')}</tbody>
    <tfoot><tr><th scope="row">Best</th>${devices.map(i => `<td>${mark(bestMark(book, undefined, i))}</td>`).join('')}<td>${mark(bestMark(book))}</td></tr></tfoot>
    </table><p>✦ Ordinary victory &nbsp; · &nbsp; — No victory yet</p>`;
}

/** What the chosen Degree adds to the targets, in one line. */
export function riseNote(level: number): string {
  if (!level) return '';
  const early = targetRise(2, level);
  const late = targetRise(4, level);
  const amount = early === late ? `${early}% in Measures II to IX` : `${early}% in Measures II and III, and ${late}% in IV to IX`;
  return `<p><i>Targets at ${degreeName(level)}.</i> Raised by ${amount}. Measure I never changes.${level < 16 ? ' The rise grows by 1% every third Degree.' : ''}</p>`;
}

export function showDegrees(display: DegreeDisplay, choose?: (n: number) => void, records = false) {
  const { level, book } = display;
  const dialog = document.createElement('dialog');
  dialog.className = 'degree-book';
  dialog.setAttribute('aria-label', 'The eighteen Degrees');
  const rows = DEGREES.map(([name, rule], i) => {
    if (i > book.unlocked) {
      return `<button type="button" class="locked" disabled aria-label="Degree ${roman(i)} locked">
        <b>${roman(i)}</b>${degreeWard(i)}<small>???</small></button>`;
    }
    const state = i === level ? 'Selected' : i > 0 && i < level ? 'Active' : '';
    return `<button type="button" data-degree="${i}" ${!choose ? 'disabled' : ''} aria-pressed="${i === level}" class="${state.toLowerCase()}">
      <b>${mark(i)}</b>${i ? degreePlate(i) : ''}<span><strong>${name}</strong> ${rule}</span><small>${state}</small></button>`;
  }).join('');
  dialog.innerHTML = `<header>${sun(level)}<h2>The eighteen Degrees</h2><button type="button" data-close aria-label="Close">×</button></header>
    <nav><button type="button" data-page="rules">Degrees</button><button type="button" data-page="marks">Mastery</button></nav>
    <section data-rules><p>Each Degree carries all earlier rules. Complete the Ninth at your highest Degree to open the next for every board and device.</p>
    ${riseNote(level)}
    <div class="degree-rows">${rows}</div>
    ${book.unlocked >= 3 ? '<p><i>On breaking Seals.</i> Each distinct line removes an equal share of the extra target. A Double can count twice.</p>' : ''}</section><section data-marks>${table(display)}</section>`;
  function page(marks: boolean) {
    turnPage();
    dialog.querySelector<HTMLElement>('[data-rules]')!.hidden = marks;
    dialog.querySelector<HTMLElement>('[data-marks]')!.hidden = !marks;
    for (const el of dialog.querySelectorAll<HTMLElement>('[data-page]')) el.setAttribute('aria-pressed', String((el.dataset.page === 'marks') === marks));
  }
  page(records);
  dialog.addEventListener('click', event => {
    const button = (event.target as Element).closest('button');
    if (!button) return;
    if (button.dataset.page) return page(button.dataset.page === 'marks');
    dialog.close();
    if (button.dataset.degree) choose?.(Number(button.dataset.degree));
  });
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.body.append(dialog);
  dialog.showModal();
}
