import type { Crossing } from '../intensity';
import { INK } from './palette';
import { jit, nextId, rand, roughArc, roughCircle, roughLine, roughPoly, type Pt, type Rand } from './rough';

/**
 * The reading, sketched in the margin of the record of a Measure: the practitioner's
 * own pencil drawing of the gauge at the moment the Measure was made. It tells the
 * same thing as the line written beneath the figures, in the way a laboratory book
 * would: the needle laid exactly on the flag, or just past it with the glass over the
 * gap; well past it, ticked; or flung past everything and bent round its stop pin.
 *
 * Pencil throughout: graphite for the instrument, a red pencil for the flag and the
 * band beyond it, a green one for the tick. Drawn by the seed, so the same Measure
 * keeps the same small faults.
 */

const PENCIL = INK.lacquer;
const C: Pt = { x: 50, y: 54 };
const R = 36;
/** Where the target sits on the dial: four fifths of the way round. */
const FLAG = 318;
const PIN = 366;

const f = (n: number) => (Math.round(n * 100) / 100).toString();
const at = (angle: number, radius: number, from: Pt = C): Pt => {
  const a = (angle * Math.PI) / 180;
  return { x: from.x + Math.cos(a) * radius, y: from.y + Math.sin(a) * radius };
};
const seg = (a: Pt, b: Pt, r: Rand, amp = 0.3) => roughLine(a.x, a.y, b.x, b.y, r, amp, 3);

/** The body of the gauge, with its scale, the red flag and the pin it stops on. */
function dial(r: Rand): string {
  let face = roughArc(C.x, C.y, R, 168, 372, r, 0.35) + roughArc(C.x, C.y, R - 7, 176, 364, r, 0.25);
  let ticks = '';
  for (let a = 180; a <= 360; a += 15) {
    const major = (a - 180) % 45 === 0;
    ticks += seg(at(a, R - (major ? 9.5 : 7)), at(a, R - 2.6), r, 0.15);
  }
  // A foot under it, as a quick box with its corners not quite closed.
  const left = at(168, R);
  const right = at(372, R);
  face += roughLine(left.x - 3, left.y + 0.6, right.x + 3, right.y + 0.4, r, 0.4, 6);
  face += roughLine(left.x + 5, left.y + 5, right.x - 5, right.y + 5, r, 0.4, 6);
  face += seg({ x: left.x + 3, y: left.y + 1 }, { x: left.x + 5, y: left.y + 5.4 }, r, 0.2);
  face += seg({ x: right.x - 3, y: right.y + 1 }, { x: right.x - 5, y: right.y + 5.4 }, r, 0.2);
  // The band past the target, gone over in red pencil, and the flag on its staff.
  let band = '';
  for (let a = FLAG + 1.5; a < 360; a += 2.4) band += seg(at(a + jit(r) * 0.4, R - 6.6), at(a + 1.6, R - 0.8), r, 0.15);
  const foot = at(FLAG, R - 7.5);
  const top = at(FLAG, R + 13);
  const tip = at(FLAG + 13, R + 10.5);
  const mid = at(FLAG, R + 8);
  const pennant = roughPoly([top, tip, mid], r, 0.25);
  const pin = at(PIN, R - 4);
  return `<path d="${face}${ticks}" fill="none" stroke="${PENCIL}" stroke-width="0.95" stroke-linecap="round" opacity="0.85"/>
    <path d="${band}" fill="none" stroke="${INK.oxblood}" stroke-width="0.9" stroke-linecap="round" opacity="0.62"/>
    <path d="${seg(foot, top, r, 0.15)}${pennant}" fill="${INK.oxblood}" fill-opacity="0.5" stroke="${INK.oxblood}" stroke-width="0.85" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="${roughCircle(pin.x, pin.y, 1.5, r, 0.15, 8)}" fill="${PENCIL}" fill-opacity="0.55" stroke="${PENCIL}" stroke-width="0.6"/>`;
}

/** A pointer from the hub at an angle: a lozenge of a needle, its tail weighted. */
function needle(angle: number, r: Rand, length = R - 2.5): string {
  const tipPt = at(angle, length);
  const shoulder = at(angle, length * 0.62);
  const side = 1.5;
  const n = ((angle + 90) * Math.PI) / 180;
  const left = { x: shoulder.x + Math.cos(n) * side, y: shoulder.y + Math.sin(n) * side };
  const right = { x: shoulder.x - Math.cos(n) * side, y: shoulder.y - Math.sin(n) * side };
  const tail = at(angle + 180, 7);
  return `<path d="${roughPoly([C, left, tipPt, right], r, 0.2)}${seg(C, tail, r, 0.1)}" fill="${PENCIL}" fill-opacity="0.2" stroke="${PENCIL}" stroke-width="1.05" stroke-linejoin="round" stroke-linecap="round"/>
    ${hub(tail, r)}`;
}

function hub(tail: Pt, r: Rand): string {
  return `<path d="${roughCircle(C.x, C.y, 3.2, r, 0.2, 10)}${roughCircle(tail.x, tail.y, 1.8, r, 0.15, 8)}" fill="none" stroke="${PENCIL}" stroke-width="0.8"/>
    <circle cx="${f(C.x)}" cy="${f(C.y)}" r="0.95" fill="${PENCIL}"/>`;
}

/**
 * The glass laid over the place where the needle meets the flag. Inside it the same
 * meeting is drawn again, larger, so the gap (or the lack of one) can be seen.
 */
function glass(angle: number, r: Rand): string {
  const id = nextId('rdg');
  const lens = at(FLAG + 2.5, R - 3.5);
  const rad = 10.5;
  const zoom = 2.3;
  const near = (p: Pt): Pt => ({ x: lens.x + (p.x - lens.x) * zoom, y: lens.y + (p.y - lens.y) * zoom });
  // In the glass: the two scale arcs, the red target line, the band beginning, and the needle's point.
  const arcIn = (radius: number, a0: number, a1: number) => {
    let d = '';
    for (let i = 0; i <= 8; i++) {
      const p = near(at(a0 + ((a1 - a0) * i) / 8, radius));
      d += `${i ? 'L' : 'M'}${f(p.x)} ${f(p.y)}`;
    }
    return d;
  };
  const lineA = near(at(FLAG, R - 9));
  const lineB = near(at(FLAG, R + 6));
  let band = '';
  for (let a = FLAG + 1; a < FLAG + 10; a += 1.05) band += seg(near(at(a, R - 6.6)), near(at(a + 0.7, R - 0.8)), r, 0.12);
  const point = near(at(angle, R - 2.5));
  const back = near(at(angle, R - 14));
  const n = ((angle + 90) * Math.PI) / 180;
  const w = 1.25;
  const shaft = `M${f(back.x + Math.cos(n) * w)} ${f(back.y + Math.sin(n) * w)}L${f(point.x)} ${f(point.y)}L${f(back.x - Math.cos(n) * w)} ${f(back.y - Math.sin(n) * w)}`;
  // The handle leaves the glass to the right, clear of the dial.
  const toward = 16;
  const handleA = at(toward, rad + 1.3, lens);
  const handleB = at(toward, rad + 16, lens);
  const d = 2.1;
  const hn = ((toward + 90) * Math.PI) / 180;
  const off = (p: Pt, s: number): Pt => ({ x: p.x + Math.cos(hn) * d * s, y: p.y + Math.sin(hn) * d * s });
  const handle = roughPoly([off(handleA, 0.9), off(handleB, 1.15), off(handleB, -1.15), off(handleA, -0.9)], r, 0.25);
  const ferrule = seg(off(at(toward, rad + 4.2, lens), 1), off(at(toward, rad + 4.2, lens), -1), r, 0.1);
  const glint = roughArc(lens.x, lens.y, rad - 2.6, 196, 244, r, 0.15);
  return `<defs><clipPath id="${id}"><circle cx="${f(lens.x)}" cy="${f(lens.y)}" r="${rad}"/></clipPath></defs>
    <path d="${handle}${ferrule}" fill="${INK.bone}" stroke="${PENCIL}" stroke-width="0.85" stroke-linejoin="round"/>
    <circle cx="${f(lens.x)}" cy="${f(lens.y)}" r="${rad}" fill="${INK.bone}"/>
    <g clip-path="url(#${id})" stroke-linecap="round" fill="none">
      <path d="${arcIn(R - 7, FLAG - 12, FLAG + 12)}${arcIn(R, FLAG - 12, FLAG + 12)}" stroke="${PENCIL}" stroke-width="0.8" opacity="0.8"/>
      <path d="${band}" stroke="${INK.oxblood}" stroke-width="1" opacity="0.55"/>
      <path d="${roughLine(lineA.x, lineA.y, lineB.x, lineB.y, r, 0.15, 3)}" stroke="${INK.oxblood}" stroke-width="1.5"/>
      <path d="${shaft}" fill="${PENCIL}" fill-opacity="0.25" stroke="${PENCIL}" stroke-width="0.95" stroke-linejoin="round"/>
    </g>
    <path d="${roughCircle(lens.x, lens.y, rad, r, 0.25, 16)}${roughCircle(lens.x, lens.y, rad + 1.3, r, 0.25, 16)}" fill="none" stroke="${PENCIL}" stroke-width="0.85"/>
    <path d="${glint}" fill="none" stroke="${PENCIL}" stroke-width="0.6" stroke-linecap="round" opacity="0.45"/>`;
}

/** A confident tick in green pencil, gone over once. */
function tick(r: Rand): string {
  const a = { x: 93, y: 22 };
  const b = { x: 97.5, y: 28.5 };
  const c = { x: 108, y: 12 };
  const d = roughLine(a.x, a.y, b.x, b.y, r, 0.3, 4) + roughLine(b.x, b.y, c.x, c.y, r, 0.45, 6).replace(/^M/, 'L')
    + roughLine(a.x + 1.2, a.y + 0.8, b.x + 0.3, b.y - 0.6, r, 0.3, 4) + roughLine(b.x + 0.3, b.y - 0.6, c.x - 0.4, c.y + 1.1, r, 0.4, 6).replace(/^M/, 'L');
  return `<path d="${d}" fill="none" stroke="${INK.verdigris}" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>`;
}

/**
 * Flung past the end of the scale: the needle runs up against the pin and folds over it,
 * its point hanging down outside the dial. A few strokes mark how fast it went.
 */
function bent(r: Rand): string {
  const pin = at(PIN, R - 4);
  // The needle runs out along the top of the pin, folds over it and hangs down outside the rim.
  const lean = 362;
  const n = ((lean + 90) * Math.PI) / 180;
  const w = 1.4;
  const reach = { x: pin.x - 0.4, y: pin.y - 2.1 };
  const side = (p: Pt, s: number): Pt => ({ x: p.x + Math.cos(n) * w * s, y: p.y + Math.sin(n) * w * s });
  const knee: Pt = { x: pin.x + 4.6, y: pin.y - 1.2 };
  const shin: Pt = { x: pin.x + 7.2, y: pin.y + 6.5 };
  const point: Pt = { x: pin.x + 5.4, y: pin.y + 15.5 };
  const upper = `M${f(side(C, 1).x)} ${f(side(C, 1).y)}L${f(side(reach, 1).x)} ${f(side(reach, 1).y)}Q${f(knee.x + 1)} ${f(knee.y - 1.6)} ${f(shin.x + 1.2)} ${f(shin.y)}L${f(point.x)} ${f(point.y)}`;
  const lower = `L${f(shin.x - 1.1)} ${f(shin.y + 0.2)}Q${f(knee.x - 1.4)} ${f(knee.y + 1.4)} ${f(side(reach, -1).x)} ${f(side(reach, -1).y)}L${f(side(C, -1).x)} ${f(side(C, -1).y)}Z`;
  let swing = '';
  for (const [rad, a0, a1] of [[R + 4.5, 296, 334], [R + 8.5, 306, 342], [R + 12.5, 318, 348]]) swing += roughArc(C.x, C.y, rad, a0, a1, r, 0.25);
  const tail = at(lean + 180, 7);
  return `<path d="${upper}${lower}" fill="${PENCIL}" fill-opacity="0.22" stroke="${PENCIL}" stroke-width="0.95" stroke-linejoin="round"/>
    <path d="${seg(C, tail, r, 0.1)}" fill="none" stroke="${PENCIL}" stroke-width="0.9" stroke-linecap="round"/>
    ${hub(tail, r)}
    <path d="${swing}" fill="none" stroke="${PENCIL}" stroke-width="0.75" stroke-linecap="round" stroke-dasharray="5 2.4" opacity="0.6"/>`;
}

/** The sketch for a Measure made at this crossing; exact means the score sat on the target. */
export function readingSketch(crossing: Crossing, exact: boolean, seed: number, className = 'kept-reading'): string {
  const r = rand(seed * 977 + (exact ? 3 : crossing === 'narrow' ? 5 : crossing === 'clear' ? 7 : 11));
  const body = dial(r);
  let reading: string;
  if (crossing === 'overwhelming') reading = bent(r);
  else if (crossing === 'clear') reading = needle(343, r) + tick(r);
  else {
    const angle = exact ? FLAG : FLAG + 7;
    reading = needle(angle, r) + glass(angle, r);
  }
  return `<svg class="${className}" viewBox="0 0 116 76" aria-hidden="true">${body}${reading}</svg>`;
}
