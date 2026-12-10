import { rand, roughCircle, roughLine } from './rough';

/**
 * Musical notes that escape the instrument's grille when it scores.
 * A calm machine lets out a single crotchet. A strained one throws
 * beamed runs, and at its worst a flourish with a trill over it.
 */

export type NoteKind = 'crotchet' | 'quaver' | 'beamed' | 'run' | 'flourish';

function head(x: number, y: number, r: () => number): string {
  const d = roughCircle(0, 0, 2.6, r, 0.15, 10);
  return `<path d="${d}" transform="translate(${x} ${y}) rotate(-24) scale(1.25 0.86)" fill="currentColor"/>`;
}

export function musicNote(kind: NoteKind, seed = 0): string {
  const r = rand(seed + 61);
  const stem = (x: number, y0: number, y1: number) => `<path d="${roughLine(x, y0, x, y1, r, 0.15, 3)}" stroke="currentColor" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
  const beam = (x0: number, y0: number, x1: number, y1: number) => `<path d="M${x0} ${y0} L${x1} ${y1} L${x1} ${y1 + 2.4} L${x0} ${y0 + 2.4} Z" fill="currentColor"/>`;
  let body = '';
  let w = 16;
  if (kind === 'crotchet') {
    body = head(6, 26, r) + stem(9.1, 25, 6);
  } else if (kind === 'quaver') {
    body = head(6, 26, r) + stem(9.1, 25, 6) + `<path d="M9.1 6 Q15 10 13 17 Q14.5 11 9.1 10" fill="currentColor"/>`;
  } else if (kind === 'beamed') {
    w = 24;
    body = head(5, 27, r) + head(17, 23, r) + stem(8.1, 26, 7) + stem(20.1, 22, 4) + beam(8.1, 7, 20.1, 3.6);
  } else if (kind === 'run') {
    w = 34;
    body = head(5, 28, r) + head(15, 25, r) + head(25, 21, r) + stem(8.1, 27, 8) + stem(18.1, 24, 6) + stem(28.1, 20, 3.4) + beam(8.1, 8, 28.1, 3.4) + beam(8.1, 11.6, 28.1, 7);
  } else {
    w = 40;
    const trill = roughLine(4, 2, 36, 2, r, 1.4, 14);
    body = `<path d="${trill}" stroke="currentColor" stroke-width="0.9" fill="none"/>`
      + head(5, 30, r) + head(14, 26, r) + head(23, 29, r) + head(32, 22, r)
      + stem(8.1, 29, 9) + stem(17.1, 25, 8) + stem(26.1, 28, 7.6) + stem(35.1, 21, 6)
      + beam(8.1, 9, 35.1, 6) + beam(8.1, 12.6, 35.1, 9.6) + beam(8.1, 16.2, 35.1, 13.2)
      + `<path d="M1 14 l2.4 -2.4 l2.4 2.4 l-2.4 2.4 Z" fill="currentColor"/>`;
  }
  return `<svg class="note-art" viewBox="0 0 ${w} 34" style="width:${w * 0.9}px" aria-hidden="true">${body}</svg>`;
}
