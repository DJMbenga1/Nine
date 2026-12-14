import { describe, expect, it } from 'vitest';
import { boardDecor, boardHistory } from '../src/art/face';
import { BOARD_IDS, boardOf } from '../src/game/board';

/** The points of every M/L command in the decor paths of one class. */
function strokePoints(svg: string, className: string): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  const pattern = new RegExp(`class="${className}" d="([^"]*)"`, 'g');
  for (const match of svg.matchAll(pattern)) {
    for (const cmd of match[1].matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) out.push({ x: Number(cmd[1]), y: Number(cmd[2]) });
  }
  return out;
}

function distanceToSegment(p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

describe('board ornament never reads as a rule', () => {
  for (const id of BOARD_IDS) {
    it(`keeps the ${id}'s cracks and scuffs clear of every line and point`, () => {
      const geometry = boardOf(id);
      for (const seed of [1, 3, 5, 9]) {
        const svg = boardDecor(geometry, seed);
        const marks = [...strokePoints(svg, 'decor-crack'), ...strokePoints(svg, 'decor-scuff')];
        const lines = [
          ...geometry.mills.map((mill) => [geometry.points[mill[0]], geometry.points[mill[2]]] as const),
          ...geometry.connections.map(([a, b]) => [geometry.points[a], geometry.points[b]] as const),
          ...geometry.severed.map(([a, b]) => [geometry.points[a], geometry.points[b]] as const),
        ];
        for (const p of marks) {
          for (const [a, b] of lines) expect(distanceToSegment(p, a, b)).toBeGreaterThan(1.2);
          for (const q of geometry.points) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(3);
        }
      }
    });
  }

  it('gives the Fractured board crazing and the Ascetic board nothing', () => {
    expect(strokePoints(boardDecor(boardOf('fractured')), 'decor-crack').length).toBeGreaterThan(10);
    expect(boardDecor(boardOf('ascetic'))).toBe('');
  });

  for (const id of BOARD_IDS) {
    it(`keeps the ${id}'s history (wax, ink, spills, stains, staples) clear of every line and point`, () => {
      const geometry = boardOf(id);
      const lines = [
        ...geometry.mills.map((mill) => [geometry.points[mill[0]], geometry.points[mill[2]]] as const),
        ...geometry.connections.map(([a, b]) => [geometry.points[a], geometry.points[b]] as const),
        ...geometry.severed.map(([a, b]) => [geometry.points[a], geometry.points[b]] as const),
      ];
      for (const seed of [1, 3, 5, 9]) {
        const svg = boardHistory(geometry, seed);
        const marks: { x: number; y: number }[] = [];
        for (const match of svg.matchAll(/class="h-[a-z-]+[^"]*" d="([^"]*)"/g)) {
          for (const pair of match[1].matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)) marks.push({ x: Number(pair[1]), y: Number(pair[2]) });
        }
        if (id !== 'ascetic') expect(marks.length, `${id} seed ${seed}`).toBeGreaterThan(10);
        for (const p of marks) {
          for (const [a, b] of lines) expect(distanceToSegment(p, a, b), `${id} seed ${seed}`).toBeGreaterThan(1.1);
          for (const q of geometry.points) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(3);
        }
      }
    });
  }

  it('leaves the Ascetic board as it was made, and gives the Fractured board its staples', () => {
    expect(boardHistory(boardOf('ascetic'))).toBe('');
    expect(boardHistory(boardOf('fractured'))).toMatch(/class="h-staple"/);
  });
});
