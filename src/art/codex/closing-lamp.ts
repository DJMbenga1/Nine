import { type CodexArt, CX, INK, PIGMENT } from './frame';
import type { Pt, Rand } from '../rough';
import { EVEN, TAPER, arcPts, curve, lines, n2, pen, poly, pt, solid, toneLines } from '../ink';

/**
 * The record of an Attempt that completed the Ninth, its right-hand picture: up the stair, the
 * Shopkeeper's lamp burns brighter. The stair is drawn in elevation, climbing to a landing, with the
 * Workshop's door at the top standing a little open. The lamp on the newel post is turned up high,
 * and its light comes down the stair, so the treads near it are bare paper and the ones below go
 * into shadow. Somebody has left a cup of tea on the landing.
 */

const P = CX.print;
/** The stair: seven steps, each so high and so deep, from the foot at the lower left. */
const STEPS = 7;
const RISE = 9.6;
const RUN = 12.6;
const FOOT = pt(10, 116);
const LANDING = FOOT.y - STEPS * RISE;
const TOPX = FOOT.x + STEPS * RUN;
/** The newel post at the top of the stair, and the lamp's flame above it. */
const POST = TOPX + 1.6;
const FLAME = pt(POST, 9);

const stepAt = (i: number) => pt(FOOT.x + i * RUN, FOOT.y - i * RISE);

/** The light of the lamp: a shadow that deepens with the distance from the flame, read by the tone lines. */
function shade(x: number, y: number): number {
  const d = Math.hypot(x - FLAME.x, y - FLAME.y);
  return Math.max(0, Math.min(1, (d - 30) / 95));
}

function stair(r: Rand): string {
  let out = '';
  // The profile of the steps, riser and tread, and the stringer under them back to the foot.
  const profile: Pt[] = [FOOT];
  for (let i = 0; i < STEPS; i++) {
    const s = stepAt(i);
    profile.push(pt(s.x, s.y - RISE), pt(s.x + RUN, s.y - RISE));
  }
  const under = [pt(TOPX + 6, LANDING + 5), pt(TOPX + 6, 120), pt(FOOT.x, 120)];
  const mass = [...profile, pt(160, LANDING), pt(160, 120), ...under.slice(1)];
  // The mass of the stair and the wall below the landing, toned by the lamp's light: dark at the foot, pale at the top.
  out += `<g color="${P}">${toneLines([0, LANDING, 160, 120 - LANDING], -38, 1.25, (x, y) => (insidePoly(mass, x, y) ? 0.14 + shade(x, y) * 0.86 : 0), { r, max: 0.9, floor: 0.05 })}</g>`;
  // Each riser in its own shadow under the nosing; each tread bare, lit from above.
  let risers = '';
  for (let i = 0; i < STEPS; i++) {
    const s = stepAt(i);
    risers += `M${n2(s.x)} ${n2(s.y)}L${n2(s.x)} ${n2(s.y - RISE)}`;
  }
  out += lines(risers, 0.9, P);
  let treads = '';
  for (let i = 0; i < STEPS; i++) {
    const s = stepAt(i);
    treads += `M${n2(s.x - 1.2)} ${n2(s.y - RISE)}L${n2(s.x + RUN)} ${n2(s.y - RISE)}`;
  }
  out += lines(treads, 1.2, P);
  // The landing's floor and its edge.
  out += solid(pen([pt(TOPX - 1.2, LANDING), pt(160, LANDING)], 1.5, { profile: EVEN, min: 0.8, r }), P);
  out += lines(`M${n2(TOPX)} ${n2(LANDING + 2.4)}L160 ${n2(LANDING + 2.4)}`, 0.4, P);
  return out;
}

function insidePoly(pts: readonly Pt[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i];
    const b = pts[j];
    if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y || 1e-9) + a.x) hit = !hit;
  }
  return hit;
}

/** The banister: a rail rising with the stair, a baluster on every tread, and the newel post at the top. */
function banister(r: Rand): string {
  let out = '';
  const h = 17;
  const rail0 = pt(FOOT.x + RUN * 0.5, FOOT.y - RISE - h);
  const rail1 = pt(POST, LANDING - h - 2);
  out += solid(pen([rail0, rail1], 1.5, { profile: EVEN, min: 0.75, r }), P);
  out += lines(`M${n2(rail0.x)} ${n2(rail0.y - 0.6)}L${n2(rail1.x)} ${n2(rail1.y - 0.6)}`, 0.35, INK.bone, ' opacity="0.7"');
  let balusters = '';
  for (let i = 0; i < STEPS; i++) {
    const s = stepAt(i);
    const x = s.x + RUN * 0.5;
    const t = (x - rail0.x) / (rail1.x - rail0.x);
    const top = rail0.y + (rail1.y - rail0.y) * t;
    balusters += `M${n2(x)} ${n2(s.y - RISE)}L${n2(x)} ${n2(top)}`;
  }
  out += lines(balusters, 0.7, P);
  // The newel post, turned, with its cap; the lamp stands on the cap.
  const capY = LANDING - h - 4;
  out += solid(poly([pt(POST - 2.2, LANDING), pt(POST - 2.2, capY + 3), pt(POST - 3.2, capY + 1.6), pt(POST - 3.2, capY), pt(POST + 3.2, capY), pt(POST + 3.2, capY + 1.6), pt(POST + 2.2, capY + 3), pt(POST + 2.2, LANDING)], true), P);
  out += lines(`M${n2(POST - 1.2)} ${n2(capY + 3.4)}L${n2(POST - 1.2)} ${n2(LANDING - 0.6)}`, 0.5, INK.gilt, ' opacity="0.8"');
  return out;
}

/** The Shopkeeper's lamp on the post: a brass oil lamp with a tall glass chimney, turned up as high as it goes. */
function lamp(r: Rand): string {
  let out = '';
  const base = LANDING - 21;
  // Its foot and its round brass font.
  out += solid(poly(arcPts(POST, base - 0.4, 3.6, 1, 180, 360, 6), true) + `M${n2(POST - 1.4)} ${n2(base - 0.6)}L${n2(POST - 1)} ${n2(base - 3)}L${n2(POST + 1)} ${n2(base - 3)}L${n2(POST + 1.4)} ${n2(base - 0.6)}Z`, P);
  const font = arcPts(POST, base - 6, 4.4, 3.2, 0, 360, 12);
  out += `<path d="${poly(font, true)}" fill="${PIGMENT.gilt}" stroke="${P}" stroke-width="0.6"/>`;
  out += lines(curve(arcPts(POST, base - 6, 4.4, 3.2, 300, 420, 6)), 0.45, P);
  // The chimney, glass, with the flame standing tall inside it.
  const c0 = base - 9;
  const glass = [pt(POST - 2.2, c0), pt(POST - 3.2, c0 - 4), pt(POST - 1.6, c0 - 8), pt(POST - 1.5, c0 - 15), pt(POST + 1.5, c0 - 15), pt(POST + 1.6, c0 - 8), pt(POST + 3.2, c0 - 4), pt(POST + 2.2, c0)];
  const fl = [pt(POST - 1, c0 - 0.6), pt(POST - 2, c0 - 4), pt(POST, FLAME.y), pt(POST + 2, c0 - 4), pt(POST + 1, c0 - 0.6)];
  out += `<g class="cx-flame cx-flame-lamp"><path d="${curve(fl)}Z" fill="${PIGMENT.gilt}" stroke="${PIGMENT.vermilion}" stroke-width="0.5"/>${solid(curve([pt(POST - 0.5, c0 - 0.8), pt(POST, c0 - 5), pt(POST + 0.5, c0 - 0.8)]) + 'Z', INK.bone)}</g>`;
  out += lines(curve(glass), 0.5, P);
  out += lines(`M${n2(POST - 1)} ${n2(c0 - 13.6)}L${n2(POST - 1.1)} ${n2(c0 - 9)}`, 0.4, INK.bone);
  out += lines(`M${n2(POST - 2.6)} ${n2(c0 + 0.2)}L${n2(POST + 2.6)} ${n2(c0 + 0.2)}`, 1, P);
  return out;
}

/** The light: rays ruled out from the flame, long and short by turns, and the gold laid round it. */
function glow(r: Rand): string {
  let d = '';
  const count = 26;
  for (let i = 0; i < count; i++) {
    const a = ((i / count) * 360 * Math.PI) / 180;
    const r0 = 9 + (i % 2) * 2.5;
    // Stopped short of the door frame, which the light falls on rather than through.
    const reach = (i % 2 ? 22 : 34) + r() * 5;
    const r1 = Math.cos(a) > 0.05 ? Math.min(reach, (124 - FLAME.x) / Math.cos(a)) : reach;
    d += `M${n2(FLAME.x + Math.cos(a) * r0)} ${n2(FLAME.y + 6 + Math.sin(a) * r0)}L${n2(FLAME.x + Math.cos(a) * r1)} ${n2(FLAME.y + 6 + Math.sin(a) * r1)}`;
  }
  return `<circle class="cx-glow" cx="${n2(FLAME.x)}" cy="${n2(FLAME.y + 6)}" r="12" fill="${PIGMENT.gilt}" opacity="0.4"/>` + lines(d, 0.34, INK.brass);
}

/** The Workshop's door at the top of the stair, standing a little open, the room beyond lit. */
function door(r: Rand): string {
  let out = '';
  const x0 = 128;
  const x1 = 152;
  const top = 8;
  // The frame, the gap of light, and the door itself in shadow.
  out += `<rect x="${x0 + 2}" y="${top + 2}" width="${x1 - x0 - 4}" height="${LANDING - top - 2}" fill="${PIGMENT.gilt}" opacity="0.55"/>`;
  const leaf = [pt(x0 + 9, top + 2), pt(x1 - 2, top + 2), pt(x1 - 2, LANDING), pt(x0 + 9, LANDING)];
  out += `<g color="${P}">${toneLines([x0 + 9, top + 2, x1 - 2 - (x0 + 9), LANDING - top - 2], 90, 1.05, () => 0.7, { r, max: 0.8 })}</g>`;
  out += lines(poly(leaf, true), 0.6, P);
  out += `<circle cx="${x0 + 11.4}" cy="${n2((top + LANDING) / 2 + 2)}" r="0.9" fill="${INK.brass}"/>`;
  out += solid(pen([pt(x0, LANDING), pt(x0, top), pt(x1, top), pt(x1, LANDING)], 1.8, { profile: EVEN, min: 0.8, straight: true, r }), P);
  // The light from it lying across the landing.
  out += `<path d="M${x0 + 2} ${LANDING}L${x0 + 9} ${LANDING}L${x0 - 6} ${LANDING + 2.4}L${x0 - 18} ${LANDING + 2.4}Z" fill="${PIGMENT.gilt}" opacity="0.5"/>`;
  return out;
}

/** The tea on the landing, still warm. */
function tea(r: Rand): string {
  let out = '';
  const x = 112;
  const y = LANDING;
  out += lines(curve(arcPts(x, y - 0.6, 4.4, 1, 0, 180, 6)), 0.7, P);
  const cup = [pt(x - 2.8, y - 5.6), pt(x - 2.4, y - 2.2), pt(x - 1.2, y - 1.2), pt(x + 1.2, y - 1.2), pt(x + 2.4, y - 2.2), pt(x + 2.8, y - 5.6)];
  out += `<path d="${poly(cup, true)}" fill="${INK.bone}" stroke="${P}" stroke-width="0.6"/>`;
  out += lines(curve(arcPts(x + 3.4, y - 4, 1.3, 1.4, -90, 90, 5)), 0.55, P);
  out += lines(`M${n2(x - 2.4)} ${n2(y - 4.2)}L${n2(x + 2.4)} ${n2(y - 4.2)}`, 0.5, INK.oxblood, ' opacity="0.8"');
  out += solid(pen([pt(x - 0.6, y - 6.6), pt(x + 0.6, y - 9), pt(x - 0.6, y - 11.6), pt(x + 0.6, y - 14)], 0.6, { profile: TAPER, min: 0.1, r }), P, ' opacity="0.5"');
  return out;
}

export const art: CodexArt = {
  kind: 'emblem',
  manner: 'spirit',
  label: 'the Shopkeeper\'s lamp burning brighter at the top of the stair',
  draw: (r) => glow(r) + door(r) + stair(r) + banister(r) + tea(r) + lamp(r),
};
