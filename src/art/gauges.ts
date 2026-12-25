import { INK } from './palette';
import { jit, rand, roughArc, roughCircle, roughLine } from './rough';
import { ENGRAVED } from '../edition';
import { egComposureDial, egPeg, egTallyDial } from './engraved/table';

/**
 * Gauges on the instrument. The tally dial reads the round's score against
 * its target, with an oxblood overload zone past it. The composure gauge
 * reads the machine itself: how well it is coping with what you have built.
 */

/** Where along the tally dial a target sits, as a share of the sweep. */
export const TARGET_SHARE = 0.82;

/** Needle angle in degrees, 0 pointing straight up, for score over target. */
export function tallyAngle(ratio: number): number {
  const sweep = 180;
  if (ratio <= 1) return -90 + sweep * TARGET_SHARE * Math.max(0, ratio);
  const over = Math.min(1, (ratio - 1) / 1.5);
  return -90 + sweep * TARGET_SHARE + sweep * (1 - TARGET_SHARE) * over;
}

function needle(cx: number, cy: number, length: number, r: () => number): string {
  const tip = cy - length;
  const tail = cy + length * 0.22;
  return `<g class="needle-shadow" transform="translate(1.2 1.6)"><path d="M${cx} ${tip} L${cx + 1.5} ${cy} L${cx} ${tail} L${cx - 1.5} ${cy} Z" fill="${INK.lacquer}" opacity="0.35"/></g>
    <g class="needle-body">
      <path d="M${cx} ${tip} L${cx + 1.6} ${cy - 2} L${cx + 1.2} ${cy + 2} L${cx} ${tail} L${cx - 1.2} ${cy + 2} L${cx - 1.6} ${cy - 2} Z" fill="${INK.lacquer}"/>
      <path d="${roughCircle(cx, tail - 1, 2.6, r, 0.1, 10)}" fill="${INK.lacquer}"/>
      <path d="M${cx - 0.4} ${tip + 4} L${cx - 0.6} ${cy - 6}" stroke="${INK.oxblood}" stroke-width="0.7"/>
    </g>`;
}

function hub(cx: number, cy: number, r: () => number): string {
  return `<path d="${roughCircle(cx, cy, 4.2, r, 0.15, 12)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.8"/>
    <path d="${roughCircle(cx, cy, 1.4, r, 0.05, 8)}" fill="${INK.lacquer}"/>
    <path d="M${cx - 2.6} ${cy - 1} Q${cx - 2} ${cy - 2.8} ${cx} ${cy - 3.2}" stroke="${INK.gilt}" stroke-width="0.8" fill="none"/>`;
}

export function tallyDial(seed = 12): string {
  if (ENGRAVED) return egTallyDial(TARGET_SHARE);
  const r = rand(seed);
  const cx = 60;
  const cy = 60;
  const R = 48;
  const face = `M${cx - R - 5} ${cy} A${R + 5} ${R + 5} 0 0 1 ${cx + R + 5} ${cy} Z`;
  const targetDeg = 180 + 180 * TARGET_SHARE;
  let ticks = '';
  for (let i = 0; i <= 40; i++) {
    const deg = 180 + (180 * TARGET_SHARE * i) / 40;
    const a = (deg * Math.PI) / 180;
    const major = i % 10 === 0;
    const mid = i % 5 === 0;
    const l = major ? 7 : mid ? 4.6 : 2.8;
    ticks += roughLine(cx + Math.cos(a) * R, cy + Math.sin(a) * R, cx + Math.cos(a) * (R - l), cy + Math.sin(a) * (R - l), r, 0.06, 1);
  }
  const zone = roughArc(cx, cy, R - 2.6, targetDeg, 360, r, 0.1);
  const ta = (targetDeg * Math.PI) / 180;
  const flag = `M${(cx + Math.cos(ta) * (R + 1)).toFixed(2)} ${(cy + Math.sin(ta) * (R + 1)).toFixed(2)} L${(cx + Math.cos(ta - 0.05) * (R + 6)).toFixed(2)} ${(cy + Math.sin(ta - 0.05) * (R + 6)).toFixed(2)} L${(cx + Math.cos(ta + 0.05) * (R + 6)).toFixed(2)} ${(cy + Math.sin(ta + 0.05) * (R + 6)).toFixed(2)} Z`;
  return `<svg class="dial tally-dial" viewBox="0 0 120 68" aria-hidden="true">
    <path d="${face}" class="dial-face"/>
    <path d="${roughArc(cx, cy, R + 5, 180, 360, r, 0.15)}" class="dial-rim"/>
    <path d="${roughArc(cx, cy, R, 180, targetDeg, r, 0.12)}" class="dial-scale"/>
    <path d="${zone}" class="dial-zone"/>
    <path d="${ticks}" class="dial-ticks"/>
    <path d="${flag}" class="dial-flag"/>
    <g class="needle" style="transform-origin:${cx}px ${cy}px">${needle(cx, cy, R - 4, r)}</g>
    ${hub(cx, cy, r)}
  </svg>`;
}

export const COMPOSURE = ['Calm', 'Uneasy', 'Rattled', 'Alarmed', 'Beside itself'] as const;

export function composureDial(seed = 21): string {
  if (ENGRAVED) return egComposureDial();
  const r = rand(seed);
  const cx = 40;
  const cy = 40;
  const R = 29;
  let ticks = '';
  for (let i = 0; i <= 20; i++) {
    const deg = 135 + (270 * i) / 20;
    const a = (deg * Math.PI) / 180;
    const l = i % 5 === 0 ? 5 : 2.6;
    ticks += roughLine(cx + Math.cos(a) * R, cy + Math.sin(a) * R, cx + Math.cos(a) * (R - l), cy + Math.sin(a) * (R - l), r, 0.05, 1);
  }
  const red0 = 135 + 270 * 0.62;
  const zone = roughArc(cx, cy, R - 2.6, red0, 405, r, 0.1);
  let wobble = '';
  for (let i = 0; i < 3; i++) wobble += roughLine(cx - 9 + jit(r), cy + 13 + i * 2.2, cx + 9 + jit(r), cy + 13 + i * 2.2, r, 0.5, 6);
  return `<svg class="dial composure-dial" viewBox="0 0 80 80" aria-hidden="true">
    <path d="${roughCircle(cx, cy, R + 6, r, 0.3, 26)}" class="dial-rim-fill"/>
    <path d="${roughCircle(cx, cy, R + 2.5, r, 0.25, 26)}" class="dial-face"/>
    <path d="${zone}" class="dial-zone"/>
    <path d="${roughArc(cx, cy, R, 135, 405, r, 0.1)}" class="dial-scale"/>
    <path d="${ticks}" class="dial-ticks"/>
    <path d="${wobble}" class="dial-squiggle"/>
    <g class="needle" style="transform-origin:${cx}px ${cy}px">${needle(cx, cy, R - 3, r)}</g>
    ${hub(cx, cy, r)}
  </svg>`;
}

/** Needle angle for composure, 0 straight up: a sweep of 270 degrees. */
export function composureAngle(level: number): number {
  return -135 + 270 * Math.max(0, Math.min(1, level));
}

/** One action peg: a brass pin standing in its socket, or the empty socket. */
export function peg(index: number): string {
  if (ENGRAVED) return egPeg(index);
  const r = rand(500 + index);
  return `<svg class="peg-art" viewBox="0 0 16 16" aria-hidden="true">
    <path d="${roughCircle(8, 8.6, 6.4, r, 0.3, 12)}" class="peg-hole"/>
    <g class="peg-pin">
      <path d="${roughCircle(8, 9.4, 5.2, r, 0.25, 12)}" class="peg-side"/>
      <path d="${roughCircle(8, 7.4, 5.2, r, 0.25, 12)}" class="peg-top"/>
      <path d="M4.6 6 Q5.6 3.8 8 3.4" class="peg-glint"/>
    </g>
  </svg>`;
}

/** A dome-headed rivet. */
export function rivet(index: number): string {
  const r = rand(900 + index);
  return `<svg class="rivet-art" viewBox="0 0 12 12" aria-hidden="true">
    <path d="${roughCircle(6.4, 6.9, 4.6, r, 0.2, 10)}" fill="${INK.lacquer}" opacity="0.6"/>
    <path class="rivet-head" d="${roughCircle(6, 6, 4.4, r, 0.2, 10)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.6"/>
    <path d="M3.4 5 Q4 3.2 6 2.8" stroke="${INK.gilt}" stroke-width="1" fill="none" stroke-linecap="round"/>
  </svg>`;
}

/** A gear tooth wheel that advances one tooth per action. */
export function cog(seed = 3, teeth = 14): string {
  const r = rand(seed);
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const a1 = ((i + 0.3) / teeth) * Math.PI * 2;
    const a2 = ((i + 0.5) / teeth) * Math.PI * 2;
    const a3 = ((i + 0.8) / teeth) * Math.PI * 2;
    const ri = 15 + jit(r) * 0.2;
    const ro = 19 + jit(r) * 0.3;
    const p = (a: number, rr: number) => `${(20 + Math.cos(a) * rr).toFixed(2)} ${(20 + Math.sin(a) * rr).toFixed(2)}`;
    d += `${i === 0 ? 'M' : 'L'}${p(a0, ri)}L${p(a1, ro)}L${p(a2, ro)}L${p(a3, ri)}`;
  }
  d += 'Z';
  const spokes = [0, 1, 2, 3, 4].map((i) => {
    const a = (i / 5) * Math.PI * 2;
    return roughLine(20, 20, 20 + Math.cos(a) * 12, 20 + Math.sin(a) * 12, r, 0.2, 2);
  }).join('');
  return `<svg class="cog-art" viewBox="0 0 40 40" aria-hidden="true">
    <path d="${d}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.8"/>
    <path d="${roughCircle(20, 20, 12.4, r, 0.2, 16)}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="0.6"/>
    <path d="${spokes}" stroke="${INK.brass}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="${roughCircle(20, 20, 3.6, r, 0.1, 10)}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.6"/>
  </svg>`;
}
