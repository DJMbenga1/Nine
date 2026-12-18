import { RELIC_DEFS } from '../../game/defs';
import { formatPoints, toBig } from '../../game/points';
import type { BoardGeometry } from '../../game/board';
import type { RelicId } from '../../game/types';
import { cascadeOf, type MillBeat } from '../../reckoning';
import { roman } from '../notebook';
import { relicMedallion } from '../sigils';

const points = (n: bigint) => formatPoints(String(n));
const signed = (n: bigint) => (n < 0n ? '−' : '+') + points(n < 0n ? -n : n);

interface Entry {
  label: string;
  mark: string;
  relic?: RelicId | null;
  step: string;
  before?: bigint;
}

/** Read the same steps as the wheel. A saved line with unknown arithmetic
 * gets just its award, never an invented subtotal or multiplier. */
export function lineEntries(beat: MillBeat): Entry[] {
  const steps = cascadeOf(beat);
  if (steps[0].value !== beat.raw) return [];
  const stones = beat.touches.reduce((sum, touch) => sum + touch.amount, 0n);
  const rows: Entry[] = [{ label: 'Stones', mark: points(stones), step: 'stones' }];
  beat.flats.forEach((flat, i) => {
    const value = toBig(flat.exact ?? flat.amount);
    if (value) rows.push({ label: flat.label, mark: signed(value), relic: flat.relic, step: 'flat' + i });
  });
  steps.slice(1).forEach(({ label, mark, relic }, i) => rows.push({ label, mark, relic, step: 'factor' + i, before: steps[i].value }));
  return rows;
}

function entry(row: Entry) {
  const icon = row.relic ? `<i aria-hidden="true">${relicMedallion(row.relic)}</i>` : '';
  return `<div class="score-entry" data-step="${row.step}">${icon}<span>${row.label}</span><b>${row.mark}</b></div>`;
}

/** Put the line number in a gap between stones. Skip crowded intersections. */
export function linePins(lines: MillBeat[], geometry: BoardGeometry, cursor: number) {
  if (lines.length < 2) return '';
  const occupied = geometry.points.map(({ x, y }) => ({ x, y }));
  return lines.map((line, i) => {
    const mill = geometry.mills[line.millId];
    if (!mill) return '';
    const [a, b, c] = mill.map(pos => geometry.points[pos]);
    for (const end of a.id === cursor ? [c, a] : [a, c]) {
      const x = (end.x + b.x) / 2;
      const y = (end.y + b.y) / 2;
      if (occupied.some(p => Math.hypot(p.x - x, p.y - y) < 6.7)) continue;
      occupied.push({ x, y });
      return `<i style="left:${x}%;top:${y}%">${roman(i + 1)}</i>`;
    }
    return '';
  }).join('');
}

/** The arms of a Double Mill can have different bonuses. Print each in scoring order. */
export function previewLines(lines: MillBeat[], total: string, notes: string[], completes: boolean, point: string) {
  const title = new Set(lines.map(line => line.name)).size === 1 ? lines[0].name : 'Mills';
  const level = lines[0].mastery;
  const mastery = level && lines.every(line => line.mastery === level && line.name === title)
    ? ` · Mastery ${roman(level)}` : '';
  const head = `<small>${point}</small><header>${title}${mastery}</header><strong>+${formatPoints(total)}</strong>`;
  const sections = lines.map((line, i) => {
    const label = lines.length > 1 ? 'Line ' + roman(i + 1) : 'Line total';
    const sum = `<div class="line-sum"><span>${label}</span><b>${signed(line.points)}</b></div>`;
    return { rows: lineEntries(line), sum };
  });
  const count = sections.reduce((n, s) => n + s.rows.length + 1, 0);
  // Large actions still show each line's award. The review keeps every step.
  // Keep effects outside the lines (growth, resonance, practice, etc.)
  // without repeating the formation or a relic already printed in the rows.
  const rows = sections.flatMap(s => s.rows);
  const extra = notes.filter(note => !lines.some(line => note.startsWith(line.name + ' · Mastery '))
    && !rows.some(row => {
      if (note === row.label + ' ' + row.mark) return true;
      if (!row.relic) return false;
      const name = RELIC_DEFS[row.relic].name;
      return note.startsWith(name + ' ×') || note.startsWith(name + ' +');
    }));
  // Compare like-for-like contributions across a Double Mill. If either
  // arm has its own steps, keep the two independent calculations in order.
  const [left, right] = sections;
  const paired = lines.length === 2 && left.rows.length > 0 && left.rows.length === right.rows.length &&
    left.rows.every((row, i) => row.label === right.rows[i].label && row.relic === right.rows[i].relic &&
      row.step === right.rows[i].step && row.mark.length <= 5 && right.rows[i].mark.length <= 5) &&
    lines.every(line => signed(line.points).length <= 6) && left.rows.length + extra.length <= 12;
  const compact = !paired && count + extra.length > 15;
  const footer = compact ? notes : extra;
  const foot = [...footer, ...(completes ? ['Completes the Measure'] : [])].map(note => `<em>${note}</em>`).join('');
  if (paired) {
    const values = left.rows.map((row, i) => {
      const icon = row.relic ? `<i aria-hidden="true">${relicMedallion(row.relic)}</i>` : '';
      const label = row.label === title + ' Breakthrough' ? 'Breakthrough' : row.label;
      return `<tr><th scope="row">${icon}${label}</th><td>${row.mark}</td><td>${right.rows[i].mark}</td></tr>`;
    }).join('');
    return head + `<table class="paired-score"><thead><tr><th scope="col">Source</th><th scope="col">Line I</th><th scope="col">Line II</th></tr></thead>
      <tbody>${values}</tbody><tfoot><tr><th scope="row">Total</th>${lines.map(line => `<td>${points(line.points)}</td>`).join('')}</tr></tfoot></table>` + foot;
  }
  const details = sections.map(({ rows, sum }) => (compact ? '' : rows.map(entry).join('')) + sum).join('');
  return head + details + foot;
}

export function scoreStage(parent: Element, beat: MillBeat, index: number, count: number) {
  const stage = document.createElement('div');
  const title = count > 1 ? `Line ${roman(index)} of ${roman(count)}` : 'Line score';
  const mastery = beat.mastery ? ` · Mastery ${roman(beat.mastery)}` : '';
  const rows = lineEntries(beat);
  stage.className = 'score-card score-live' + (rows.length <= 3 ? ' concise' : '');
  stage.innerHTML = `<header>${title}${mastery}</header><div class="score-steps"></div><div class="score-math"></div>`;
  parent.append(stage);
  const body = stage.querySelector('.score-steps')!;
  const math = stage.querySelector<HTMLElement>('.score-math')!;
  const limit = 6;
  let first = -1;
  function highlight(step: string, next: bigint) {
    const at = rows.findIndex(r => r.step === step);
    const active = rows[at];
    const value = points(next);
    const formula = active?.before != null ? `${points(active.before)} ${active.mark} = ${value}` : '';
    math.textContent = formula && formula.length <= 20 ? formula :
      (next === beat.points && step !== 'stones' ? 'Line total' : 'Subtotal') + '  ' + value;
    math.classList.toggle('long', math.textContent.length > 14);
    const start = Math.max(0, Math.min(at - 2, rows.length - limit));
    if (first !== start) {
      body.innerHTML = rows.slice(start, start + limit).map(entry).join('');
      stage.classList.remove('dense');
      if (stage.scrollHeight > stage.clientHeight) stage.classList.add('dense');
      first = start;
    }
    for (const row of body.children) {
      const id = (row as HTMLElement).dataset.step!;
      row.classList.toggle('current', step === id || (step === 'flats' && id.startsWith('flat')));
    }
    return active?.relic;
  }

  return { highlight, remove: () => stage.remove() };
}
