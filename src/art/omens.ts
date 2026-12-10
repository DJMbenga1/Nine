import type { OmenId } from '../omens';
import { hash, rand, roughArc, roughCircle, roughLine, roughPoly, type Rand } from './rough';

/**
 * The eight signs of the Omens, drawn in the same hand as the sigils: ash lines over lacquer.
 * Each is a 48-unit drawing. The ink classes are `.o-line` (ash), `.o-dark` (a lacquer fill with
 * an ash edge) and `.o-faint` (ash, thinner, for the parts that are half there).
 */
const DRAW: Record<OmenId, (r: Rand) => string> = {
  eclipse: (r) => {
    const rays = Array.from({ length: 12 }, (_, i) => {
      const a = (i * 30 * Math.PI) / 180;
      return roughLine(24 + Math.cos(a) * 14.5, 24 + Math.sin(a) * 14.5, 24 + Math.cos(a) * (i % 2 ? 18 : 20.5), 24 + Math.sin(a) * (i % 2 ? 18 : 20.5), r, 0.2, 1);
    }).join('');
    return `<path class="o-line" d="${rays}"/>
      <path class="o-line" d="${roughCircle(24, 24, 11.5, r, 0.3, 18)}"/>
      <path class="o-dark" d="${roughCircle(27, 22.5, 10.5, r, 0.25, 18)}"/>`;
  },
  'closed-eye': (r) => {
    const lashes = [-2, -1, 0, 1, 2].map((k) => {
      const x = 24 + k * 5.4;
      const y = 26.4 + Math.abs(k) * -0.9;
      return roughLine(x, y, x + k * 0.9, y + 4.6 - Math.abs(k) * 0.4, r, 0.15, 1);
    }).join('');
    return `<path class="o-line" d="M9 24 C15 15 33 15 39 24"/>
      <path class="o-line" d="M9 24 C16 29 32 29 39 24"/>
      <path class="o-line" d="${lashes}"/>
      <path class="o-faint" d="${roughArc(24, 24, 18, 200, 340, r, 0.3)}"/>`;
  },
  'broken-form': (r) => `<path class="o-line" d="${roughPoly([{ x: 24, y: 8 }, { x: 40, y: 37 }], r, 0.3, false)}"/>
      <path class="o-line" d="${roughPoly([{ x: 24, y: 8 }, { x: 13, y: 28 }], r, 0.3, false)}"/>
      <path class="o-line" d="${roughPoly([{ x: 10.5, y: 34 }, { x: 7, y: 40.5 }, { x: 33, y: 41.5 }], r, 0.3, false)}"/>
      <path class="o-faint" d="${roughLine(13, 28, 10.5, 34, r, 0.2, 2)}" stroke-dasharray="1.4 2"/>`,
  'severed-ring': (r) => `<path class="o-line" d="${roughArc(24, 24, 15, 35, 160, r, 0.3)}"/>
      <path class="o-line" d="${roughArc(25.2, 25.4, 15, 182, 335, r, 0.3)}"/>
      <path class="o-faint" d="${roughLine(35, 33, 40, 38, r, 0.1, 1)}${roughLine(9.5, 30, 4, 34, r, 0.1, 1)}"/>`,
  'empty-circle': (r) => {
    const dots = Array.from({ length: 16 }, (_, i) => {
      const a = (i * 22.5 * Math.PI) / 180;
      const x = 24 + Math.cos(a) * 9;
      const y = 24 + Math.sin(a) * 9;
      return `M${x.toFixed(2)} ${y.toFixed(2)}h0.01`;
    }).join('');
    return `<path class="o-line" d="${roughCircle(24, 24, 16, r, 0.3, 22)}"/>
      <path class="o-faint dots" d="${dots}"/>`;
  },
  extinguished: (r) => `<path class="o-dark" d="${roughPoly([{ x: 19, y: 22 }, { x: 29, y: 22 }, { x: 29.5, y: 41 }, { x: 18.5, y: 41 }], r, 0.3)}"/>
      <path class="o-line" d="${roughLine(14, 42, 34, 42, r, 0.2, 2)}"/>
      <path class="o-line" d="M24 22 L24 18.5"/>
      <path class="o-faint" d="M24 17 C20 14 28 11 24 8 C21 5.5 25 3.5 27 3"/>`,
  interrupted: (r) => {
    const line = (y: number, to: number) => {
      let d = `M8 ${y}`;
      for (let x = 8; x < to; x += 4) d += ` q1 ${(-1.4 + r() * 0.6).toFixed(2)} 2 0 t2 0`;
      return d;
    };
    return `<path class="o-line" d="${line(14, 40)}"/>
      <path class="o-line" d="${line(22, 40)}"/>
      <path class="o-line" d="${line(30, 24)}"/>
      <path class="o-faint" d="${roughLine(28, 30, 31, 30, r, 0.1, 1)}"/>
      <path class="o-faint" d="${roughLine(8, 38, 18, 38, r, 0.1, 1)}" stroke-dasharray="1 2.6"/>`;
  },
  marginal: (r) => `<path class="o-faint" d="${roughPoly([{ x: 15, y: 5 }, { x: 43, y: 5 }, { x: 43, y: 43 }, { x: 15, y: 43 }], r, 0.25)}"/>
      <path class="o-faint" d="${[13, 19, 25, 31, 37].map((y) => roughLine(20, y, 39, y, r, 0.15, 2)).join('')}"/>
      <path class="o-dark" d="M8 25 C5 25 4.5 29 5 33 L4 41 L12 41 L11 33 C11.5 29 11 25 8 25 Z"/>
      <path class="o-dark" d="${roughCircle(8, 21.5, 2.6, r, 0.12, 9)}"/>`,
};

export function omenSign(id: OmenId, className = 'omen-sign'): string {
  return `<svg class="${className}" viewBox="0 0 48 48" aria-hidden="true">${DRAW[id](rand(hash(`omen${id}`)))}</svg>`;
}
