import { boardOf } from './game/board';
import type { InkMark, RingTurn, Stone } from './game/types';
import { stoneSvg } from './art/stones';

/** What a placement on The Firmament would do to its rings, for the table to show before it is made. */
export interface TurnPreview extends RingTurn {
  /** The rings after it. */
  turns: readonly number[];
  /** The stones after it, by point: ids travel with their ring. */
  board: readonly (Stone | null)[];
}

export const RING_NAMES = ['outer', 'middle', 'inner'] as const;
const TURN_MS = 460;
const EASE = 'cubic-bezier(.35, 0, .2, 1)';

/** "The outer ring turns clockwise." Which way is fixed for each ring, but is said every time. */
export function turnLine({ ring, direction }: RingTurn, done = false): string {
  return `The ${RING_NAMES[ring]} ring ${done ? 'turned' : 'turns'} ${direction > 0 ? 'clockwise' : 'counterclockwise'}.`;
}

/** The shortest way round from one count of eighths to another, in eighths. */
export function shortWay(from: number, to: number): number {
  return ((to - from + 12) % 8) - 4;
}

/**
 * The offset, in the board's hundredths, from where a point ends to where it was at each moment of a
 * turn, so that a stone goes round with its ring and does not cut across it.
 */
export function ridePath(end: { x: number; y: number }, eighths: number, steps = 8): { x: number; y: number }[] {
  const dx = end.x - 50;
  const dy = end.y - 50;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = -eighths * (1 - i / steps) * Math.PI / 4;
    return {
      x: dx * Math.cos(angle) - dy * Math.sin(angle) - dx,
      y: dx * Math.sin(angle) + dy * Math.cos(angle) - dy,
    };
  });
}

/** Turns the drawn rings and carries everything that stands on them round. Positions are already the new ones. */
export function turnRings(face: HTMLElement, angles: number[], from: readonly number[], to: readonly number[], still: boolean) {
  const { points } = boardOf('firmament', to);
  const size = face.clientWidth / 100;
  const by = to.map((turn, ring) => shortWay(from[ring] ?? 0, turn));
  by.forEach((eighths, ring) => {
    if (!eighths) return;
    const was = angles[ring];
    angles[ring] += eighths * 45;
    const group = face.querySelector<SVGGElement>(`.ring-turn[data-ring="${ring}"]`);
    if (!group) return;
    group.style.transform = `rotate(${angles[ring]}deg)`;
    if (!still) group.animate([{ transform: `rotate(${was}deg)` }, { transform: `rotate(${angles[ring]}deg)` }], { duration: TURN_MS, easing: EASE });
  });
  if (still) return;
  face.querySelectorAll<HTMLElement>(':is(.seat, .piece, .engrave, .auspice, .reflection, .ink-mark)[data-pos]').forEach((node) => {
    const pos = Number(node.dataset.pos);
    const eighths = by[Math.floor(pos / 8)];
    if (!eighths) return;
    node.animate(ridePath(points[pos], eighths).map(({ x, y }) => ({ translate: `${(x * size).toFixed(1)}px ${(y * size).toFixed(1)}px` })), { duration: TURN_MS, easing: EASE });
  });
  // Marks fixed between rings, and Afflictions, are drawn again where they now stand.
  face.querySelector('#challenge-layer')?.animate([{ opacity: 0 }, { opacity: 0, offset: .7 }, { opacity: 1 }], TURN_MS);
}

/** The turn a placement would make: arrows along its ring, and each of the ring's stones, small, where it would come to rest. */
export function turnPreviewMarkup(turn: TurnPreview): string {
  const { points } = boardOf('firmament', turn.turns);
  const radius = Math.hypot(points[turn.ring * 8].x - 50, points[turn.ring * 8].y - 50);
  const arrows = Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45 + 22.5} 50 50)" d="M${50 - turn.direction * 1.1} ${50 - radius - 1.7}L${50 + turn.direction * 1.3} ${50 - radius}L${50 - turn.direction * 1.1} ${50 - radius + 1.7}"/>`).join('');
  const stones = points.filter((point) => point.ring === turn.ring && turn.board[point.id])
    .map((point) => `<i style="left:${point.x.toFixed(2)}%;top:${point.y.toFixed(2)}%">${stoneSvg(turn.board[point.id]!)}</i>`).join('');
  return `<svg viewBox="0 0 100 100">${arrows}</svg>${stones}`;
}

/** The Automaton's strip: a color wanted at a point, and which action it is wanted with. */
export function memoMarkup(marks: readonly (InkMark & { index: number; in: number | null; ticked?: boolean })[], points: readonly { x: number; y: number }[], numerals: readonly string[]): string {
  return marks.map(({ pos, color, index, in: left, ticked }) => {
    if (ticked) return `<i class="ink-mark memo-mark ticked" data-pos="${pos}" style="left:${points[pos].x}%;top:${points[pos].y}%"><b>✓</b></i>`;
    const stone: Stone = { id: `memo-${pos}`, type: 'ordinary', color, baseValue: 10 };
    return `<i class="ink-mark memo-mark${left === 1 ? ' due' : left === null ? ' past' : ''}" data-pos="${pos}" style="left:${points[pos].x}%;top:${points[pos].y}%">${stoneSvg(stone)}<b>${numerals[index]}</b></i>`;
  }).join('');
}

/** When the ink is drawn, in words. */
export const inkWhen = (left: number): string => (left === 1 ? 'your next placement or slide'
  : `the ${['second', 'third', 'fourth', 'fifth', 'sixth'][left - 2]} placement or slide from now`);

/** The Scribe's ink still to come: a pale stone at its point, with the number of placements and slides until it is drawn. */
export function inkMarkup(marks: readonly (InkMark & { in: number })[], points: readonly { x: number; y: number }[]): string {
  return marks.map(({ pos, color, in: left }) => {
    const stone: Stone = { id: `ink-${pos}`, type: 'ordinary', color, baseValue: 10 };
    return `<i class="ink-mark${left === 1 ? ' due' : ''}" data-pos="${pos}" style="left:${points[pos].x}%;top:${points[pos].y}%">${stoneSvg(stone)}<b>${left}</b></i>`;
  }).join('');
}
