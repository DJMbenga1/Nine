import type { Figure, Loan } from './game/ash';
import { withCrooked, type BoardGeometry } from './game/board';
import { formatPoints, toBig } from './game/points';

/** The radius of the ring a line of The Firmament runs round; 0 where a line is straight. */
const ringOf = (geometry: BoardGeometry, [a, , c]: BoardGeometry['points']): number =>
  geometry.id === 'firmament' && a.ring === c.ring ? Math.hypot(a.x - 50, a.y - 50) : 0;

/** What the three uncounted Omens put on the table: lines drawn in ash, points written on a line, relics out on loan. */

export function ashMarks(figure: Figure | undefined, image: Readonly<Record<number, string>> | undefined, geometry: BoardGeometry): string {
  let out = '';
  if (figure) {
    const third = figure.done.slice(0, 3).every(Boolean);
    const lines = figure.lines.flatMap((id, i) => {
      if (i === 3 && !third) return [];
      const ends = geometry.mills[id].map((point) => geometry.points[point]);
      const [a, b, c] = ends;
      const radius = ringOf(geometry, ends);
      const d = radius ? `M${a.x} ${a.y}A${radius} ${radius} 0 0 1 ${c.x} ${c.y}` : `M${a.x} ${a.y}L${b.x} ${b.y}L${c.x} ${c.y}`;
      return [`<path class="ash-line${figure.done[i] ? ' drawn' : ''}" d="${d}"/>`];
    });
    out += `<svg class="ash-figure" viewBox="0 0 100 100">${lines.join('')}</svg>`;
  }
  // A crooked line is numbered after the board's own, and shares each of its halves with other lines.
  const { mills } = withCrooked(geometry);
  const places = new Map<string, string>();
  for (const [id, exact] of Object.entries(image ?? {})) {
    if (toBig(exact) <= 0n) continue;
    const ends = mills[Number(id)].map((point) => geometry.points[point]);
    // Halfway along one half of the line, where no stone stands. Sums that meet there stand across the line, clear of its points.
    const [p, q] = Number(id) % 2 ? ends : ends.slice(1);
    const [x, y] = [(p.x + q.x) / 2, (p.y + q.y) / 2];
    const radius = ringOf(geometry, [p, p, q]);
    const swell = radius ? radius / Math.hypot(x - 50, y - 50) : 1;
    const upright = Math.abs(p.x - q.x) < Math.abs(p.y - q.y);
    const place = `<span class="ash-sums${upright ? ' upright' : ''}" style="left:${50 + (x - 50) * swell}%;top:${50 + (y - 50) * swell}%">`;
    places.set(place, `${places.get(place) ?? ''}<span class="ash-sum">${formatPoints(exact)}</span>`);
  }
  for (const [place, sums] of places) out += `${place}${sums}</span>`;
  return out;
}

export const loanLine = ({ back, treasures, owed }: Loan, held: number): string => {
  const out = held - back.length - (treasures?.length ?? 0);
  if (!out) return 'Every relic is back.';
  return owed ? `Choose ${owed === 1 ? 'one relic' : `${owed} relics`} to bring back.`
    : `${out === 1 ? 'One relic is' : `${out} relics are`} out on loan. The next formation to score for the first time this Measure brings one back.`;
};
