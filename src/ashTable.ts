import type { Figure, Loan } from './game/ash';
import type { BoardGeometry } from './game/board';
import { formatPoints, toBig } from './game/points';

/** What the three uncounted Omens put on the table: lines drawn in ash, points written on a line, relics out on loan. */

export function ashMarks(figure: Figure | undefined, image: Readonly<Record<number, string>> | undefined, geometry: BoardGeometry): string {
  let out = '';
  if (figure) {
    const third = figure.done.slice(0, 3).every(Boolean);
    const lines = figure.lines.flatMap((id, i) => {
      if (i === 3 && !third) return [];
      const ends = geometry.mills[id].map((point) => geometry.points[point]);
      return [`<polyline class="ash-line${figure.done[i] ? ' drawn' : ''}" points="${ends.map(({ x, y }) => `${x},${y}`).join(' ')}"/>`];
    });
    out += `<svg class="ash-figure" viewBox="0 0 100 100">${lines.join('')}</svg>`;
  }
  for (const [id, exact] of Object.entries(image ?? {})) {
    if (toBig(exact) <= 0n) continue;
    const [a, b, c] = geometry.mills[Number(id)].map((point) => geometry.points[point]);
    // Halfway along one half of the line, where no stone stands.
    const [p, q] = Number(id) % 2 ? [a, b] : [b, c];
    out += `<span class="ash-sum" style="left:${(p.x + q.x) / 2}%;top:${(p.y + q.y) / 2}%">${formatPoints(exact)}</span>`;
  }
  return out;
}

export const loanLine = ({ back, owed }: Loan, held: number): string => {
  const out = held - back.length;
  if (!out) return 'Every relic is back.';
  return owed ? `Choose ${owed === 1 ? 'one relic' : `${owed} relics`} to bring back.`
    : `${out === 1 ? 'One relic is' : `${out} relics are`} out on loan. The next formation to score for the first time this Measure brings one back.`;
};
