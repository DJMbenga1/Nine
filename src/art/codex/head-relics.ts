import { type CodexArt, CX, INK, letter } from './frame';
import { type Pt, type Rand, jit } from '../rough';
import { lines, pt, spline } from '../ink';

/**
 * The Shopkeeper's case, standing open. The youngest of the Magi carried it west on his back; open,
 * it is a cabinet of small compartments with a door to either side, and in each compartment is one
 * thing with a numbered tag on it: the bell that rings once, Flamel's glass, a black mirror, a quill,
 * a pair of dice, the Hermit's lantern, a tablet, and a paper wheel lettered as Llull lettered his.
 * The bell is sounding, a little, and its sound goes out through the wood of the door. A thread runs
 * out of one of the drawers and off the page.
 */

const P = CX.print;
const W = INK.umber;

/* ── the case: a body with two rows of two compartments, a door to each side, a plinth with drawers ── */
const BODY = { x0: 205, x1: 355 };
const TOP = 16;
const BASE = 98;
const MID = 56;
const DOOR = 75;
const GAP = 2;

type Box = { x0: number; y0: number; x1: number; y1: number };
/** The eight compartments, in the order of their tags: the top row left to right, then the bottom. */
const LEFT_DOOR = { x0: BODY.x0 - GAP - DOOR, x1: BODY.x0 - GAP };
const RIGHT_DOOR = { x0: BODY.x1 + GAP, x1: BODY.x1 + GAP + DOOR };
const CELLS: Box[] = [
  { x0: LEFT_DOOR.x0 + 4.5, y0: TOP + 4.5, x1: LEFT_DOOR.x1 - 4.5, y1: MID },
  { x0: BODY.x0 + 5, y0: TOP + 5, x1: 279, y1: MID },
  { x0: 281, y0: TOP + 5, x1: BODY.x1 - 5, y1: MID },
  { x0: RIGHT_DOOR.x0 + 4.5, y0: TOP + 4.5, x1: RIGHT_DOOR.x1 - 4.5, y1: MID },
  { x0: LEFT_DOOR.x0 + 4.5, y0: MID + 2, x1: LEFT_DOOR.x1 - 4.5, y1: BASE - 4.5 },
  { x0: BODY.x0 + 5, y0: MID + 2, x1: 279, y1: BASE - 5 },
  { x0: 281, y0: MID + 2, x1: BODY.x1 - 5, y1: BASE - 5 },
  { x0: RIGHT_DOOR.x0 + 4.5, y0: MID + 2, x1: RIGHT_DOOR.x1 - 4.5, y1: BASE - 4.5 },
];
const mid = (b: Box) => (b.x0 + b.x1) / 2;

export const art: CodexArt | null = {
  kind: 'head',
  manner: 'spirit',
  label: "the Shopkeeper's case standing open, a numbered relic in each compartment",
  draw: (r) => {
    let out = shadow(r) + doors(r) + body(r) + thread();
    for (const c of CELLS) out += recess(c);
    out += bell(CELLS[0], r) + hourglass(CELLS[1]) + mirror(CELLS[2]) + quill(CELLS[3], r);
    out += dice(CELLS[4]) + lantern(CELLS[5], r) + tablet(CELLS[6], r) + wheel(CELLS[7]);
    CELLS.forEach((c, i) => { out += tag(c, i + 1, r); });
    return tight(out);
  },
};

/* ───────────── the case ───────────── */

/** The shadow the case throws on the floor, to the right and a little behind. */
function shadow(r: Rand): string {
  let d = '';
  [0, 1, 2].forEach((k) => { d += `M${f1(BODY.x0 + 2 + k * 3 + jit(r))} ${f1(114.6 + k * 0.95)}H${f1(BODY.x1 + 14 - k * 4)}`; });
  return lines(d, 0.4, P);
}

/** A thread, out of the right-hand drawer, over its front, down to the floor and away off the page. */
function thread(): string {
  return lines('M331.5 101.3C331.6 104.6 331.2 108.6 332.4 111.2C334 114.6 338.6 116.8 346 117.1C360 117.6 380 116.6 400 117C424 117.5 446 118.4 470 117.6C494 116.8 514 116.6 534 117.3C546 117.7 556 117.4 563 117.1', 0.34, W);
}

/** A frame of four members round an opening, with a grain run along each member. */
function frame(x0: number, y0: number, x1: number, y1: number, t: number, r: Rand): string {
  let grain = '';
  const run = (a: Pt, b: Pt, n: number) => {
    for (let k = 1; k <= n; k++) {
      const f = k / (n + 1);
      const horizontal = Math.abs(b.y - a.y) < Math.abs(b.x - a.x);
      const wob = jit(r) * 0.35;
      if (horizontal) {
        const y = a.y + t * f;
        grain += `M${f1(a.x + 2 + r() * 6)} ${f1(y)}Q${f1((a.x + b.x) / 2)} ${f1(y + wob)} ${f1(b.x - 2 - r() * 6)} ${f1(y)}`;
      } else {
        const x = a.x + t * f;
        grain += `M${f1(x)} ${f1(a.y + 2 + r() * 5)}Q${f1(x + wob)} ${f1((a.y + b.y) / 2)} ${f1(x)} ${f1(b.y - 2 - r() * 5)}`;
      }
    }
  };
  run(pt(x0, y0), pt(x1, y0), 1);
  run(pt(x0, y1 - t), pt(x1, y1 - t), 1);
  run(pt(x0, y0 + t), pt(x0, y1 - t), 1);
  run(pt(x1 - t, y0 + t), pt(x1 - t, y1 - t), 1);
  return lines(grain, 0.22, P);
}

function rect(x0: number, y0: number, x1: number, y1: number): string {
  return `M${f1(x0)} ${f1(y0)}H${f1(x1)}V${f1(y1)}H${f1(x0)}Z`;
}

/** The two doors, swung right open, their inner faces fitted with a shelf apiece. */
function doors(r: Rand): string {
  let out = '';
  for (const d of [LEFT_DOOR, RIGHT_DOOR]) {
    out += `<path d="${rect(d.x0, TOP, d.x1, BASE)}" fill="${INK.bone}" stroke="${P}" stroke-width="0.6"/>`;
    out += lines(rect(d.x0 + 4.5, TOP + 4.5, d.x1 - 4.5, BASE - 4.5) + rect(d.x0 + 4.5, MID, d.x1 - 4.5, MID + 2), 0.42, P);
    out += frame(d.x0, TOP, d.x1, BASE, 4.5, r);
  }
  // The hinges, across the gap; and a keyhole on the left door's free edge.
  let hinge = '';
  for (const x of [BODY.x0 - GAP / 2, BODY.x1 + GAP / 2]) for (const y of [24, 86]) hinge += rect(x - 3, y - 3.2, x + 3, y + 3.2) + `M${f1(x)} ${f1(y - 3.2)}V${f1(y + 3.2)}`;
  out += `<path d="${hinge}" fill="${INK.bone}" stroke="${INK.brass}" stroke-width="0.5"/>`;
  out += `<path d="M${LEFT_DOOR.x0 + 0.8} 52.5h2.9v7h-2.9Z" fill="${INK.bone}" stroke="${INK.brass}" stroke-width="0.45"/>`;
  out += `<path d="M${LEFT_DOOR.x0 + 2.25} 54.6a0.7 0.7 0 1 1 0.01 0L${LEFT_DOOR.x0 + 2.25} 57.4" fill="none" stroke="${P}" stroke-width="0.5"/>`;
  return out;
}

/** The body: its frame and middle members, the crown with its strap, and the plinth with two drawers, one not quite shut. */
function body(r: Rand): string {
  const { x0, x1 } = BODY;
  let out = '';
  // The crown: a low arch over a moulding, and the strap he carried it by.
  out += `<path d="M${x0 + 1} 13.2Q280 1.6 ${x1 - 1} 13.2Z" fill="${INK.bone}" stroke="${P}" stroke-width="0.55"/>`;
  out += lines(`M${x0 + 12} 11.6Q280 3.6 ${x1 - 12} 11.6`, 0.26, P);
  out += `<path d="M264 6.4C266 -1.6 294 -1.6 296 6.4L293.4 6.9C291.6 0.8 268.4 0.8 266.6 6.9Z" fill="${INK.bone}" stroke="${P}" stroke-width="0.45"/>`;
  out += lines('M268.8 3.2C272 1.4 288 1.4 291.2 3.2', 0.22, P);
  out += `<path d="${rect(x0 - 3, 13.2, x1 + 3, TOP)}" fill="${INK.bone}" stroke="${P}" stroke-width="0.55"/>`;
  out += `<path d="${rect(x0, TOP, x1, BASE)}" fill="${INK.bone}" stroke="${P}" stroke-width="0.65"/>`;
  out += lines(rect(x0 + 5, TOP + 5, x1 - 5, BASE - 5) + rect(x0 + 5, MID, x1 - 5, MID + 2) + rect(279, TOP + 5, 281, MID) + rect(279, MID + 2, 281, BASE - 5), 0.45, P);
  out += frame(x0, TOP, x1, BASE, 5, r);
  // Brass at the corners.
  let corner = '';
  for (const [x, y, sx, sy] of [[x0, TOP, 1, 1], [x1, TOP, -1, 1], [x0, BASE, 1, -1], [x1, BASE, -1, -1]]) corner += `M${x + sx * 0.6} ${y + sy * 7}V${y + sy * 0.6}H${x + sx * 7}`;
  out += lines(corner, 0.7, INK.brass);
  // The plinth and its drawers; the right-hand one stands a little open.
  out += `<path d="${rect(x0 - 2, BASE, x1 + 2, 110)}" fill="${INK.bone}" stroke="${P}" stroke-width="0.6"/>`;
  out += lines(rect(x0 + 4, 100.5, 278, 108.3), 0.42, P);
  out += `<path d="${rect(282, 101.6, x1 - 4, 109.4)}" fill="${INK.bone}" stroke="${P}" stroke-width="0.42"/>`;
  out += `<path d="M282 100.5H${x1 - 4}V101.6H282Z" fill="${P}"/>`;
  out += lines(`M${x1 - 4.2} 101.8V109.2`, 0.5, P);
  out += `<circle cx="243.5" cy="104.4" r="1.5" fill="${INK.bone}" stroke="${INK.brass}" stroke-width="0.5"/><circle cx="316.5" cy="105.5" r="1.5" fill="${INK.bone}" stroke="${INK.brass}" stroke-width="0.5"/>`;
  // Its feet.
  out += `<path d="M${x0 + 1} 110C${x0 + 1} 114.6 ${x0 + 9} 114.6 ${x0 + 9} 110ZM${x1 - 9} 110C${x1 - 9} 114.6 ${x1 - 1} 114.6 ${x1 - 1} 110Z" fill="${INK.bone}" stroke="${P}" stroke-width="0.5"/>`;
  return out;
}

/** A compartment's back wall: the shadow of its ceiling and left side fall across it, the light being upper left. */
function recess(c: Box): string {
  const w = c.x1 - c.x0;
  const h = c.y1 - c.y0;
  let d = '';
  for (const k of [0.9, 1.8, 2.7]) d += `M${f1(c.x0 + k)} ${f1(c.y0 + 0.4)}H${f1(c.x1 - w * (0.04 + k * 0.05))}`;
  for (const k of [0.9, 1.8]) d += `M${f1(c.x0 + k)} ${f1(c.y0 + 3.2)}V${f1(c.y1 - h * (0.08 + k * 0.08))}`;
  return lines(d, 0.26, P);
}

/** A numbered tag, on a thread from a pin in the compartment's upper left corner. */
function tag(c: Box, n: number, r: Rand): string {
  const pin = pt(c.x0 + 5.5, c.y0 + 3.6);
  const a = (jit(r) * 9 * Math.PI) / 180;
  const hole = pt(pin.x + Math.sin(a) * -3.2, pin.y + 3.2);
  const tilt = ((a * 180) / Math.PI).toFixed(1);
  const shape = `M${f1(hole.x - 2)} ${f1(hole.y - 0.6)}L${f1(hole.x)} ${f1(hole.y - 1.6)}L${f1(hole.x + 2)} ${f1(hole.y - 0.6)}V${f1(hole.y + 4.6)}H${f1(hole.x - 2)}Z`;
  let out = lines(`M${f1(pin.x)} ${f1(pin.y)}L${f1(hole.x)} ${f1(hole.y - 0.8)}`, 0.22, P);
  out += `<g transform="rotate(${tilt} ${f1(hole.x)} ${f1(hole.y)})"><path d="${shape}" fill="${CX.slipPaper}" stroke="${P}" stroke-width="0.28"/>`;
  out += `<circle cx="${f1(hole.x)}" cy="${f1(hole.y - 0.4)}" r="0.35" fill="${P}"/>`;
  out += letter(String(n), hole.x, hole.y + 3.9, 3.4, P) + '</g>';
  out += `<circle cx="${f1(pin.x)}" cy="${f1(pin.y)}" r="0.45" fill="${P}"/>`;
  return out;
}

/* ───────────── the relics ───────────── */

/** 4. A quill, leaning in its compartment, its vane split once near the tip. */
function quill(c: Box, r: Rand): string {
  const nib = pt(c.x0 + 17, c.y1 - 1);
  const tip = pt(c.x1 - 9, c.y0 + 4);
  const len = Math.hypot(tip.x - nib.x, tip.y - nib.y);
  const u = pt((tip.x - nib.x) / len, (tip.y - nib.y) / len);
  const nrm = pt(u.y, -u.x);
  const at = (t: number, side: number) => pt(nib.x + u.x * len * t + nrm.x * side, nib.y + u.y * len * t + nrm.y * side);
  const width = (t: number) => (t < 0.3 ? 0 : 6.6 * Math.sin((Math.PI * (t - 0.3)) / 0.72) ** 0.8);
  const upper: Pt[] = [];
  const lower: Pt[] = [];
  for (let t = 0.3; t <= 1.001; t += 0.07) {
    const split = t > 0.7 && t < 0.77 ? 0.55 : 1;
    upper.push(at(t, width(t) * split));
    lower.push(at(t, -width(t) * 0.5));
  }
  const vane = [...spline(upper, 3), ...spline(lower, 3).reverse()];
  let out = `<path d="${poly(vane, true)}" fill="${INK.bone}" stroke="${P}" stroke-width="0.4"/>`;
  let barbs = '';
  for (let t = 0.36; t < 0.96; t += 0.055) {
    const s = at(t, 0);
    const e = at(Math.min(1, t + 0.07), width(t + 0.04) * 0.92);
    const e2 = at(Math.min(1, t + 0.06), -width(t + 0.03) * 0.46);
    barbs += `M${f1(s.x)} ${f1(s.y)}Q${f1((s.x + e.x) / 2 + nrm.x * 0.8)} ${f1((s.y + e.y) / 2 + nrm.y * 0.8)} ${f1(e.x)} ${f1(e.y)}`;
    if (r() < 0.75) barbs += `M${f1(s.x)} ${f1(s.y)}L${f1(e2.x)} ${f1(e2.y)}`;
  }
  out += lines(barbs, 0.2, P);
  out += lines(`M${f1(nib.x)} ${f1(nib.y)}L${f1(tip.x)} ${f1(tip.y)}`, 0.55, P);
  // The cut of the nib.
  out += lines(`M${f1(nib.x - 0.6)} ${f1(nib.y - 1.8)}L${f1(nib.x)} ${f1(nib.y)}L${f1(nib.x + 1.1)} ${f1(nib.y - 1.2)}`, 0.35, P);
  return out;
}

/** 1. The bell that rings once, in gold leaf, hung from its compartment's ceiling. It is faintly sounding, and the sound goes out through the door. */
function bell(c: Box, r: Rand): string {
  const x = c.x1 - 19;
  const crown = c.y0 + 5.2;
  const lip = c.y1 - 9;
  const half = 10.5;
  const shape = `M${f1(x - 3)} ${f1(crown + 1.2)}C${f1(x - 6.6)} ${f1(crown + 1.6)} ${f1(x - 6.8)} ${f1(crown + 8)} ${f1(x - 7.4)} ${f1(lip - 6)}C${f1(x - 7.9)} ${f1(lip - 2.4)} ${f1(x - half)} ${f1(lip - 1.2)} ${f1(x - half - 0.6)} ${f1(lip)}C${f1(x - 4)} ${f1(lip + 1.6)} ${f1(x + 4)} ${f1(lip + 1.6)} ${f1(x + half + 0.6)} ${f1(lip)}C${f1(x + half)} ${f1(lip - 1.2)} ${f1(x + 7.9)} ${f1(lip - 2.4)} ${f1(x + 7.4)} ${f1(lip - 6)}C${f1(x + 6.8)} ${f1(crown + 8)} ${f1(x + 6.6)} ${f1(crown + 1.6)} ${f1(x + 3)} ${f1(crown + 1.2)}Z`;
  let out = '';
  // Rays of its sound, ruled out all round it as far as the walls; those that reach the door's
  // wood carry on through it, and go a little way out into the open.
  const o = pt(x, (crown + lip) / 2 + 2);
  const pin = pt(c.x0 + 5.5, c.y0 + 3.6);
  const inside = (p: Pt) =>
    p.x > c.x0 + 1.2 && p.x < c.x1 - 1.2 && p.y > c.y0 + 1.2 && p.y < c.y1 - 0.8 && !(Math.abs(p.x - pin.x) < 4 && p.y > pin.y - 1.5 && p.y < pin.y + 10.5);
  const open = (p: Pt) => p.y > 0.8 && ((p.x < LEFT_DOOR.x0 - 1.4 && p.y < 116) || (p.y < TOP - 1.4 && p.x < BODY.x0 - 5));
  let near = '';
  let far = '';
  const n = 26;
  for (let k = 0; k < n; k++) {
    const deg = (k / n) * 360 + 6 + jit(r) * 2;
    if (Math.abs(deg - 270) < 24) continue;
    const cs = Math.cos((deg * Math.PI) / 180);
    const sn = Math.sin((deg * Math.PI) / 180);
    const at = (t: number) => pt(o.x + cs * t, o.y + sn * t);
    let run = -1;
    let kind = '';
    let exit = -1;
    const extra = 7 + ((k * 7) % 11) * 1.9 + r() * 4;
    for (let t = 14.5 + (k % 2) * 2; t < 140; t += 0.4) {
      const p = at(t);
      const v = inside(p) ? 'near' : open(p) ? 'far' : '';
      if (v === 'far' && exit < 0) exit = t;
      const stop = exit > 0 && t > exit + extra;
      if (v !== kind || stop) {
        if (run >= 0 && t - 0.4 - run > 1) {
          const seg = `M${f1(at(run).x)} ${f1(at(run).y)}L${f1(at(t - 0.4).x)} ${f1(at(t - 0.4).y)}`;
          if (kind === 'near') near += seg;
          else far += seg;
        }
        run = v && !stop ? t : -1;
        kind = v;
      }
      if (stop || (!v && exit > 0)) break;
      // A ray that leaves its compartment by the floor or the far wall goes into the case, not out of it.
      if (!v && kind === '' && run < 0 && t > 20) {
        const q = at(t - 0.8);
        if (inside(q) && !(q.x < c.x0 + 2.6 || q.y < c.y0 + 2.6)) break;
      }
    }
  }
  out += lines(near, 0.24, P) + lines(far, 0.22, P);
  // The hook and the crown loop.
  out += lines(`M${f1(x)} ${f1(c.y0)}V${f1(c.y0 + 2)}M${f1(x)} ${f1(c.y0 + 2)}c-1.4 0 -1.4 2.4 0 2.4`, 0.4, P);
  out += `<path d="M${f1(x - 2.2)} ${f1(crown + 1.4)}C${f1(x - 2.2)} ${f1(crown - 2.2)} ${f1(x + 2.2)} ${f1(crown - 2.2)} ${f1(x + 2.2)} ${f1(crown + 1.4)}" fill="none" stroke="${P}" stroke-width="0.55"/>`;
  // The clapper, just showing below the lip.
  out += `<path d="M${f1(x)} ${f1(lip - 3)}V${f1(lip + 1.6)}" stroke="${P}" stroke-width="0.5"/><circle cx="${f1(x + 0.3)}" cy="${f1(lip + 2.3)}" r="1.3" fill="${P}"/>`;
  out += `<path d="${shape}" fill="${INK.gilt}" stroke="${INK.brass}" stroke-width="0.4" stroke-linejoin="round"/>`;
  // Ink over the leaf: the shoulder, the bands at the sound-bow, and the shade down its right side.
  out += lines(`M${f1(x - 5.6)} ${f1(crown + 4.2)}Q${f1(x)} ${f1(crown + 5.6)} ${f1(x + 5.6)} ${f1(crown + 4.2)}M${f1(x - 8.3)} ${f1(lip - 3.4)}Q${f1(x)} ${f1(lip - 1.6)} ${f1(x + 8.3)} ${f1(lip - 3.4)}M${f1(x - 9.1)} ${f1(lip - 2.2)}Q${f1(x)} ${f1(lip - 0.4)} ${f1(x + 9.1)} ${f1(lip - 2.2)}`, 0.3, P);
  out += lines(`M${f1(x + 4.6)} ${f1(crown + 3)}C${f1(x + 5.4)} ${f1(crown + 8)} ${f1(x + 5.6)} ${f1(lip - 8)} ${f1(x + 6.4)} ${f1(lip - 4.2)}M${f1(x + 3)} ${f1(crown + 5)}C${f1(x + 3.6)} ${f1(crown + 9)} ${f1(x + 3.8)} ${f1(lip - 8)} ${f1(x + 4.4)} ${f1(lip - 4)}`, 0.26, P);
  return out;
}

/** 2. Flamel's glass: two end boards, turned posts, the bulbs, and gold-leaf sand. */
function hourglass(c: Box): string {
  const x = mid(c) + 3;
  const top = c.y0 + 6;
  const bot = c.y1;
  const neck = (top + bot) / 2;
  const half = 7.2;
  let out = '';
  // The glass.
  const bulb = (dir: number) => {
    const y0 = neck;
    const y1 = dir > 0 ? bot - 3 : top + 3;
    return `M${f1(x - 0.7)} ${f1(y0)}C${f1(x - 1.2)} ${f1(y0 + dir * 3)} ${f1(x - half)} ${f1(y0 + dir * 2.4)} ${f1(x - half)} ${f1(y0 + dir * 7.2)}C${f1(x - half)} ${f1(y1 - dir * 1.2)} ${f1(x - 4)} ${f1(y1)} ${f1(x)} ${f1(y1)}C${f1(x + 4)} ${f1(y1)} ${f1(x + half)} ${f1(y1 - dir * 1.2)} ${f1(x + half)} ${f1(y0 + dir * 7.2)}C${f1(x + half)} ${f1(y0 + dir * 2.4)} ${f1(x + 1.2)} ${f1(y0 + dir * 3)} ${f1(x + 0.7)} ${f1(y0)}`;
  };
  out += `<path d="${bulb(1)}${bulb(-1)}" fill="${INK.bone}" stroke="${P}" stroke-width="0.4"/>`;
  // The sand: a mound below, a little left above, and the thread between.
  const sand = `M${f1(x - 6.4)} ${f1(bot - 3.6)}C${f1(x - 4.8)} ${f1(bot - 6.6)} ${f1(x - 1.2)} ${f1(bot - 8.4)} ${f1(x)} ${f1(bot - 8.6)}C${f1(x + 1.2)} ${f1(bot - 8.4)} ${f1(x + 4.8)} ${f1(bot - 6.6)} ${f1(x + 6.4)} ${f1(bot - 3.6)}C${f1(x + 4)} ${f1(bot - 3)} ${f1(x - 4)} ${f1(bot - 3)} ${f1(x - 6.4)} ${f1(bot - 3.6)}Z` +
    `M${f1(x - 2.6)} ${f1(neck - 2.6)}C${f1(x - 1.6)} ${f1(neck - 3.6)} ${f1(x + 1.6)} ${f1(neck - 3.6)} ${f1(x + 2.6)} ${f1(neck - 2.6)}L${f1(x + 0.6)} ${f1(neck - 0.4)}H${f1(x - 0.6)}Z`;
  out += `<path d="${sand}" fill="${INK.gilt}" stroke="${INK.brass}" stroke-width="0.3"/>`;
  out += lines(`M${f1(x)} ${f1(neck)}V${f1(bot - 8.4)}`, 0.25, INK.brass);
  // The glass's shaded side.
  out += lines(`M${f1(x + 5.2)} ${f1(neck + 4.4)}C${f1(x + 6.2)} ${f1(neck + 7)} ${f1(x + 6.2)} ${f1(bot - 6.6)} ${f1(x + 4.8)} ${f1(bot - 4.4)}M${f1(x + 5.2)} ${f1(neck - 4.4)}C${f1(x + 6.2)} ${f1(neck - 7)} ${f1(x + 6.2)} ${f1(top + 6.6)} ${f1(x + 4.8)} ${f1(top + 4.4)}`, 0.24, P);
  // Posts and boards.
  let posts = '';
  for (const px of [x - 10, x + 10]) posts += `M${f1(px - 0.8)} ${f1(top + 3)}V${f1(bot - 3)}H${f1(px + 0.8)}V${f1(top + 3)}Z`;
  out += `<path d="${posts}" fill="${INK.bone}" stroke="${P}" stroke-width="0.38"/>`;
  let knops = '';
  for (const px of [x - 10, x + 10]) for (const ky of [top + 6.4, neck, bot - 6.4]) knops += `M${f1(px - 1.5)} ${f1(ky)}a1.5 0.9 0 1 0 3 0a1.5 0.9 0 1 0 -3 0`;
  out += `<path d="${knops}" fill="${INK.bone}" stroke="${P}" stroke-width="0.32"/>`;
  out += `<path d="${rect(x - 12.6, top, x + 12.6, top + 3)}${rect(x - 12.6, bot - 3, x + 12.6, bot)}" fill="${INK.bone}" stroke="${P}" stroke-width="0.45"/>`;
  out += lines(`M${f1(x - 12)} ${f1(top + 2.1)}H${f1(x + 12)}M${f1(x - 12)} ${f1(bot - 0.9)}H${f1(x + 12)}`, 0.24, P);
  return out;
}

/** 3. A black mirror of polished stone on a small stand, catching the light along its upper edge. */
function mirror(c: Box): string {
  const x = mid(c) + 3;
  const cy = c.y0 + 14.5;
  const rad = 10.4;
  let out = '';
  out += `<path d="M${f1(x - 6.5)} ${f1(c.y1)}C${f1(x - 6)} ${f1(c.y1 - 2.6)} ${f1(x + 6)} ${f1(c.y1 - 2.6)} ${f1(x + 6.5)} ${f1(c.y1)}ZM${f1(x - 0.9)} ${f1(c.y1 - 2)}V${f1(cy + rad)}H${f1(x + 0.9)}V${f1(c.y1 - 2)}Z" fill="${INK.bone}" stroke="${P}" stroke-width="0.4"/>`;
  out += `<ellipse cx="${f1(x)}" cy="${f1(c.y1 - 5)}" rx="1.9" ry="1" fill="${INK.bone}" stroke="${P}" stroke-width="0.38"/>`;
  out += `<circle cx="${f1(x)}" cy="${f1(cy)}" r="${rad}" fill="${INK.bone}" stroke="${P}" stroke-width="0.5"/>`;
  out += `<circle cx="${f1(x)}" cy="${f1(cy)}" r="${rad - 1.7}" fill="${P}"/>`;
  out += `<path d="M${f1(x - 6.4)} ${f1(cy - 2.6)}A7 7 0 0 1 ${f1(x - 1.8)} ${f1(cy - 6.6)}" fill="none" stroke="${INK.bone}" stroke-width="0.7" opacity="0.6"/>`;
  out += lines(`M${f1(x + rad * 0.62)} ${f1(cy + rad * 0.42)}A${rad + 0.9} ${rad + 0.9} 0 0 1 ${f1(x - rad * 0.2)} ${f1(cy + rad + 0.8)}`, 0.28, P);
  return out;
}

/** 5. A pair of dice, one leaning on the other. */
function dice(c: Box): string {
  const cube = (x: number, y: number, s: number, ang: number, pips: number[][]) => {
    const k = (ang * Math.PI) / 180;
    const rot = (u: number, v: number) => pt(x + u * Math.cos(k) - v * Math.sin(k), y + u * Math.sin(k) + v * Math.cos(k));
    const d = pt(s * 0.3, -s * 0.26);
    const f = [rot(0, 0), rot(s, 0), rot(s, -s), rot(0, -s)];
    const top = [f[3], f[2], pt(f[2].x + d.x, f[2].y + d.y), pt(f[3].x + d.x, f[3].y + d.y)];
    const side = [f[1], pt(f[1].x + d.x, f[1].y + d.y), pt(f[2].x + d.x, f[2].y + d.y), f[2]];
    let o = `<path d="${poly(side, true)}" fill="${INK.bone}" stroke="${P}" stroke-width="0.4"/>`;
    o += lines(poly([pt(side[0].x + d.x * 0.33, side[0].y + d.y * 0.33 - 0.2), pt(side[3].x + d.x * 0.33, side[3].y + d.y * 0.33 + 0.4)]) + poly([pt(side[0].x + d.x * 0.66, side[0].y + d.y * 0.66 - 0.3), pt(side[3].x + d.x * 0.66, side[3].y + d.y * 0.66 + 0.4)]), 0.25, P);
    o += `<path d="${poly(top, true)}${poly(f, true)}" fill="${INK.bone}" stroke="${P}" stroke-width="0.42"/>`;
    let dots = '';
    for (const [u, v] of pips) {
      const p = rot(u * s, -v * s);
      dots += `M${f1(p.x - 0.55)} ${f1(p.y)}a0.55 0.55 0 1 0 1.1 0a0.55 0.55 0 1 0 -1.1 0`;
    }
    return o + `<path d="${dots}" fill="${P}"/>`;
  };
  const five = [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]];
  const three = [[0.25, 0.75], [0.5, 0.5], [0.75, 0.25]];
  return cube(c.x0 + 22, c.y1, 11, 0, five) + cube(c.x0 + 35.2, c.y1 - 0.2, 9.6, -18, three);
}

/** 6. The Hermit's lantern, its flame in gold leaf behind the panes. */
function lantern(c: Box, r: Rand): string {
  const x = mid(c) - 2;
  const base = c.y1;
  const top = base - 18.5;
  let out = '';
  // The flame, behind the glass.
  const fl = `M${f1(x - 1.8)} ${f1(base - 6.6)}Q${f1(x - 2.2)} ${f1(base - 10.6)} ${f1(x + jit(r) * 0.3)} ${f1(base - 14.2)}Q${f1(x + 2.2)} ${f1(base - 10.6)} ${f1(x + 1.8)} ${f1(base - 6.6)}Q${f1(x)} ${f1(base - 5.6)} ${f1(x - 1.8)} ${f1(base - 6.6)}Z`;
  out += `<path d="${fl}" fill="${INK.gilt}" stroke="${INK.brass}" stroke-width="0.3"/>`;
  out += lines(`M${f1(x)} ${f1(base - 5)}V${f1(base - 6.6)}`, 0.5, P);
  // Panes: one face on, two going round; the uprights between them.
  const posts = [x - 7.4, x - 4.6, x + 4.6, x + 7.4];
  out += lines(posts.map((px) => `M${f1(px)} ${f1(top)}V${f1(base - 3)}`).join(''), 0.45, P);
  out += lines(`M${f1(x + 5.4)} ${f1(top + 1)}V${f1(base - 3.6)}M${f1(x + 6.4)} ${f1(top + 1)}V${f1(base - 3.6)}`, 0.22, P);
  // The base, the cap and its ring.
  out += `<path d="${rect(x - 8.6, base - 3, x + 8.6, base)}M${f1(x - 8.6)} ${f1(top)}L${f1(x - 3.4)} ${f1(top - 5.6)}H${f1(x + 3.4)}L${f1(x + 8.6)} ${f1(top)}Z${rect(x - 1.8, top - 7.2, x + 1.8, top - 5.6)}" fill="${INK.bone}" stroke="${P}" stroke-width="0.45"/>`;
  out += lines(`M${f1(x + 2.6)} ${f1(top - 4.6)}L${f1(x + 6.8)} ${f1(top - 0.5)}M${f1(x + 1.2)} ${f1(top - 4.6)}L${f1(x + 4.8)} ${f1(top - 0.5)}M${f1(x - 8)} ${f1(base - 1.5)}H${f1(x + 8)}`, 0.24, P);
  out += `<circle cx="${f1(x)}" cy="${f1(top - 9.6)}" r="2.3" fill="none" stroke="${P}" stroke-width="0.5"/>`;
  return out;
}

/** 7. A tablet with an arched head, leaning a little, cut with lines too small to read. */
function tablet(c: Box, r: Rand): string {
  const x = mid(c) + 2;
  const base = c.y1;
  const w = 12;
  const h = 28;
  const lean = -4;
  const k = (lean * Math.PI) / 180;
  const rot = (u: number, v: number) => pt(x + u * Math.cos(k) - v * Math.sin(k), base + u * Math.sin(k) + v * Math.cos(k));
  const outline: Pt[] = [rot(-w, 0), rot(-w, -h + w)];
  for (let a = 180; a <= 360; a += 15) outline.push(rot(Math.cos((a * Math.PI) / 180) * w, -h + w + Math.sin((a * Math.PI) / 180) * w));
  outline.push(rot(w, 0));
  // The slab's thickness, on the shaded side.
  const edge = outline.slice(1 + 7).map((p) => pt(p.x + 2, p.y + 0.6));
  let out = `<path d="${poly([...outline.slice(8), ...edge.reverse()], true)}" fill="${INK.bone}" stroke="${P}" stroke-width="0.4"/>`;
  out += lines(poly(outline.slice(9).map((p) => pt(p.x + 1, p.y + 0.3))), 0.22, P);
  out += `<path d="${poly(outline, true)}" fill="${INK.bone}" stroke="${P}" stroke-width="0.5"/>`;
  // Its inscription: short cuts in rows, too small to read, inside the arch.
  let cuts = '';
  for (let row = 0; row < 7; row++) {
    const v = -h + 6.5 + row * 3;
    const above = -h + w - v;
    const half = (above > 0 ? Math.sqrt(Math.max(0, w * w - above * above)) : w) - 2.6;
    let u = -half;
    while (u < half - 1) {
      const len = 1 + r() * 2.6;
      if (u + len > half) break;
      const a = rot(u, v);
      const b = rot(u + len, v);
      cuts += `M${f1(a.x)} ${f1(a.y)}L${f1(b.x)} ${f1(b.y)}`;
      u += len + 0.9 + r() * 0.6;
    }
  }
  out += lines(cuts, 0.3, P);
  return out;
}

/** 8. A paper wheel of Llull's kind: a ring lettered B to K, and a disc inside it that turns on a pin. */
function wheel(c: Box): string {
  const rad = 14.6;
  const x = mid(c) + 3;
  const y = c.y1 - rad;
  let out = `<circle cx="${f1(x)}" cy="${f1(y)}" r="${rad}" fill="${CX.slipPaper}" stroke="${P}" stroke-width="0.45"/>`;
  out += `<circle cx="${f1(x)}" cy="${f1(y)}" r="9.6" fill="${CX.slipPaperWarm}" stroke="${P}" stroke-width="0.4"/>`;
  let ticks = '';
  let marks = '';
  const letters = 'BCDEFGHIK';
  for (let i = 0; i < 9; i++) {
    const a = ((i / 9) * 360 - 90) * (Math.PI / 180);
    const b = a + Math.PI / 9;
    ticks += `M${f1(x + Math.cos(b) * 9.6)} ${f1(y + Math.sin(b) * 9.6)}L${f1(x + Math.cos(b) * rad)} ${f1(y + Math.sin(b) * rad)}`;
    // The inner disc has been turned a little against the ring.
    const ib = b + 0.26;
    ticks += `M${f1(x + Math.cos(ib) * 1.6)} ${f1(y + Math.sin(ib) * 1.6)}L${f1(x + Math.cos(ib) * 9.6)} ${f1(y + Math.sin(ib) * 9.6)}`;
    marks += letter(letters[i], x + Math.cos(a) * 11.9, y + Math.sin(a) * 11.9 + 1.1, 3.1, P);
  }
  out += lines(ticks, 0.24, P) + marks;
  out += `<circle cx="${f1(x)}" cy="${f1(y)}" r="1.1" fill="${INK.bone}" stroke="${P}" stroke-width="0.4"/>`;
  return out;
}

/* ───────────── small things ───────────── */

const f1 = (n: number) => (Math.round(n * 10) / 10).toString();
const poly = (pts: readonly Pt[], closed = false) => pts.map((p, i) => `${i ? 'L' : 'M'}${f1(p.x)} ${f1(p.y)}`).join('') + (closed ? 'Z' : '');

function tight(markup: string): string {
  return markup.replace(/ d="([^"]*)"/g, (_, d: string) => ` d="${d.replace(/-?\d*\.\d+/g, (v) => f1(parseFloat(v)))}"`);
}
