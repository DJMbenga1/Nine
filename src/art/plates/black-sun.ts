import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { EVEN, SWELL, TAPER, curve, dots, fill, inPoly, lines, n2, pen, poly, pt, rowsBetween, smooth, solid, spline, stipple, toneLines, toneRows } from '../ink';
import { bareTree, bird, field, hill, longShadow, millBoard, posed, rock, star, sub, tower, tuft } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Black Sun. Low country under a black disc. Its corona is uneven, reaching farther on one side;
 * the day has gone dark enough to show stars, and the stars have arranged themselves into a board.
 * The birds are falling upward. Every shadow points at the sun. A practitioner, who brought a
 * telescope, shields their eyes from a light that is not there; the moon, which would explain
 * everything, is low on the other side of the sky, and somebody has noticed.
 */

const SUN = pt(108, 70);
const SUN_R = 15;
const HORIZON = 148;
const FOOT = pt(108, HORIZON); // the horizon under the sun, where every shadow goes
const PAPER = INK.bone;

/** The corona's reach at each angle (degrees clockwise from east): uneven streamers, one long. */
function corona(deg: number): number {
  const streamers: [number, number, number][] = [[208, 17, 19], [330, 9, 17], [30, 5, 16], [124, 4, 18], [264, 3, 13], [160, 2.5, 12], [84, 2, 14]];
  let reach = SUN_R + 4.4;
  for (const [at, len, width] of streamers) {
    const d = Math.abs(((deg - at + 540) % 360) - 180);
    reach += len * Math.exp(-((d / width) ** 2));
  }
  return reach;
}

const polar = (x: number, y: number) => {
  const dx = x - SUN.x;
  const dy = y - SUN.y;
  return { d: Math.hypot(dx, dy), deg: ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360 };
};

const BOARD = millBoard(44, 47, 15, -0.06);
const MOON = pt(26, 122);

export const plate: PlateDef | null = {
  accent: 'ochre',
  note: { x: IMG.x + 3, y: IMG_B + 14, rotate: -1.2 },
  draw(r: Rand, accent: string) {
    let out = '';

    // The corona's color goes on first, laid by hand in strokes outward from the disc.
    let wash = '';
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * 360 + jit(r) * 3;
      const reach = corona(a);
      const rad = (a * Math.PI) / 180;
      const from = SUN_R * 0.9;
      const to = from + (reach - from) * (0.75 + r() * 0.35);
      wash += pen([pt(SUN.x + Math.cos(rad) * from, SUN.y + Math.sin(rad) * from), pt(SUN.x + Math.cos(rad) * to, SUN.y + Math.sin(rad) * to)], 3.6 + r() * 2.2, { profile: TAPER, min: 0.05, straight: true, r });
    }
    out += `<path d="${wash}" fill="${accent}" opacity="0.5"/>`;
    out += `<circle cx="${SUN.x}" cy="${SUN.y}" r="${SUN_R + 3.2}" fill="${accent}" opacity="0.55"/>`;

    // The sky: level lines, swelling dark toward the sun as the day fails, pale toward the horizon,
    // lifted bare inside the corona, where the board's stars stand and around the moon.
    const segs = BOARD.lines.map(([a, b]) => [BOARD.points[a], BOARD.points[b]] as const);
    const segDist = (x: number, y: number) => Math.min(...segs.map(([a, b]) => {
      const vx = b.x - a.x;
      const vy = b.y - a.y;
      const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / (vx * vx + vy * vy)));
      return Math.hypot(x - (a.x + vx * t), y - (a.y + vy * t));
    }));
    const skyTone = (x: number, y: number) => {
      const { d, deg } = polar(x, y);
      const reach = corona(deg);
      if (d < reach) return 0;
      const edge = smooth(reach, reach + 7, d);
      const dark = 0.2 + 0.46 * (1 - smooth(18, 66, d)) + 0.1 * (1 - smooth(IMG.y, HORIZON, y));
      const pale = smooth(HORIZON - 34, HORIZON, y) * 0.3;
      let v = (dark - pale) * edge;
      // The board's stars and its lines show as a figure of light in the dark.
      const sd = segDist(x, y);
      if (sd < 1.3) v *= 0.2 + 0.8 * smooth(0.25, 1.3, sd);
      if (Math.hypot(x - MOON.x, y - MOON.y) < 7) v *= smooth(4.6, 7, Math.hypot(x - MOON.x, y - MOON.y));
      return v;
    };
    out += toneRows(rowsBetween(IMG.y + 0.8, HORIZON - 1.5, 1.25, 2.1, sub(r)), IMG.x - 1, IMG_R + 1, skyTone, { r: sub(r), step: 0.7, min: 0.14 });

    // Filaments of the corona: fine strokes outward from the disc, longest where it reaches farthest.
    let filaments = '';
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * 360 + jit(r) * 1.5;
      const reach = corona(a);
      const len = (reach - SUN_R) * (0.3 + r() * 0.6);
      const rad = (a * Math.PI) / 180;
      const s = SUN_R + 0.8;
      filaments += `M${n2(SUN.x + Math.cos(rad) * s)} ${n2(SUN.y + Math.sin(rad) * s)}L${n2(SUN.x + Math.cos(rad) * (s + len))} ${n2(SUN.y + Math.sin(rad) * (s + len))}`;
    }
    out += lines(filaments, 0.2, INK.lacquer, ' opacity="0.75"');

    // The disc: solid, perfectly black, a hair out of round.
    const disc: Pt[] = [];
    for (let a = 0; a < 360; a += 15) disc.push(pt(SUN.x + Math.cos((a * Math.PI) / 180) * SUN_R * (1 + Math.sin(a * 0.07) * 0.012), SUN.y + Math.sin((a * Math.PI) / 180) * SUN_R));
    out += solid(poly(spline([...disc, disc[0]], 3), true));

    // The board in the stars, the corners brighter.
    BOARD.points.forEach((p, i) => { out += star(p.x, p.y, i % 2 === 0 ? 1.7 : 1.0, sub(r), 4); });
    // Other stars, which are only stars.
    for (const [sx, sy, s] of [[152, 31, 1.4], [172, 49, 1.0], [86, 27, 1.2], [23, 86, 0.9], [178, 98, 1.2], [70, 101, 0.8], [134, 28, 0.9], [160, 118, 0.8]] as const) {
      out += `<circle cx="${sx}" cy="${sy}" r="${s + 0.9}" fill="${PAPER}"/>` + star(sx, sy, s, sub(r), 4);
    }

    // The moon, low on the other side of the sky, minding its own business.
    out += solid(pen(arcPts2(MOON.x, MOON.y, 3.8, 115, 305), 1.5, { profile: SWELL, min: 0.05, r }));
    out += lines(curve([pt(MOON.x - 1.2, MOON.y - 3.4), pt(MOON.x + 1.4, MOON.y), pt(MOON.x - 1.2, MOON.y + 3.4)]), 0.3);

    // The country: a far range, pale, and nearer hills, the observatory on the highest.
    out += hill([pt(IMG.x - 2, HORIZON - 3), pt(32, HORIZON - 8), pt(56, HORIZON - 5), pt(78, HORIZON - 10), pt(100, HORIZON - 4), pt(124, HORIZON - 7), pt(148, HORIZON - 2), pt(IMG_R + 2, HORIZON - 5)], HORIZON + 1, sub(r), { lines: 4, width: 0.6 });
    out += hill([pt(IMG.x - 2, HORIZON + 6), pt(28, HORIZON + 1), pt(50, HORIZON + 3), pt(72, HORIZON + 7), pt(94, HORIZON + 9)], HORIZON + 10, sub(r), { lines: 4, width: 0.8 });
    out += hill([pt(120, HORIZON + 10), pt(138, HORIZON - 1), pt(158, HORIZON - 8), pt(175, HORIZON - 5), pt(IMG_R + 2, HORIZON + 2)], HORIZON + 13, sub(r), { lines: 9, width: 1.0 });
    out += tower(153, HORIZON - 7, 8, 16, sub(r), { cap: 'dome', slit: true });
    // Its shutter is open; its telescope points at the sun as well.
    out += solid(pen([pt(157, HORIZON - 27), pt(152, HORIZON - 33)], 1.1, { profile: EVEN, straight: true, r }));

    // The ground, falling toward the viewer, darker under the near edge.
    const groundTone = (x: number, y: number) => 0.28 + 0.32 * smooth(HORIZON + 30, IMG_B, y) + (x < 40 ? 0.08 : 0);
    out += field(IMG.x - 1, IMG_R + 1, HORIZON + 11, IMG_B + 1, sub(r), groundTone, { g0: 1.05, g1: 2.3, mottle: 0.28 });

    // Three standing stones in the middle distance, each throwing its shadow at the sun.
    const stones: [number, number, number, number][] = [[54, 175, 5.6, 19], [70, 169, 4.2, 13], [86, 178, 6.2, 22]];
    for (const [sx, sy, w, h] of stones) {
      out += longShadow(pt(sx + 0.5, sy), pt(sx + (FOOT.x - sx) * 0.4, sy + (FOOT.y - sy) * 0.4), w * 0.95, sub(r), 0.72);
      const shape = [pt(sx - w / 2, sy + 0.4), pt(sx - w / 2 + 0.9, sy - h * 0.62), pt(sx - w * 0.2, sy - h * 0.9), pt(sx + w * 0.06, sy - h), pt(sx + w * 0.42, sy - h * 0.7), pt(sx + w / 2 - 0.2, sy - h * 0.3), pt(sx + w / 2, sy + 0.4)];
      const inside = inPoly(shape);
      out += toneLines([sx - w, sy - h - 1, w * 2, h + 2], 88, 0.85, (px, py) => (inside(px, py) ? 0.25 + 0.65 * smooth(sx - w * 0.1, sx + w * 0.45, px) : 0), { r: sub(r) });
      out += lines(`M${n2(sx - w * 0.1)} ${n2(sy - h * 0.6)}l${n2(w * 0.12)} ${n2(h * 0.18)}l${n2(-w * 0.05)} ${n2(h * 0.14)}`, 0.3);
      out += solid(pen([...shape], 0.8, { profile: EVEN, min: 0.55, straight: true, r: sub(r) }));
    }

    // A bare tree on the left, and its shadow, also wrong.
    out += longShadow(pt(31, 188), pt(31 + (FOOT.x - 31) * 0.46, 188 + (FOOT.y - 188) * 0.46), 2.6, sub(r), 0.7);
    out += bareTree(31, 188, 50, sub(r), { lean: 3, spread: 40, depth: 5 });

    // The telescope on its tripod, aimed where it was aimed, its glass smoked for the occasion.
    const tx = 159;
    const ty = 207;
    out += longShadow(pt(tx, ty), pt(tx + (FOOT.x - tx) * 0.3, ty + (FOOT.y - ty) * 0.3), 6, sub(r), 0.72);
    let tripod = '';
    tripod += pen([pt(tx, ty - 15), pt(tx - 6.5, ty)], 0.75, { profile: EVEN, straight: true, r });
    tripod += pen([pt(tx, ty - 15), pt(tx + 5.5, ty + 1)], 0.75, { profile: EVEN, straight: true, r });
    tripod += pen([pt(tx, ty - 15), pt(tx + 1.2, ty + 2.4)], 0.65, { profile: EVEN, straight: true, r });
    out += solid(tripod);
    // The tube, toward the sun: a cylinder, shaded underneath, a ring at each end.
    const dir = { x: SUN.x - tx, y: SUN.y - (ty - 17) };
    const dl = Math.hypot(dir.x, dir.y);
    const ux = dir.x / dl;
    const uy = dir.y / dl;
    const base = pt(tx + ux * -5, ty - 17 + uy * -5);
    const tip = pt(tx + ux * 20, ty - 17 + uy * 20);
    const half = 1.6;
    const tube = [pt(base.x - uy * half, base.y + ux * half), pt(tip.x - uy * half * 0.85, tip.y + ux * half * 0.85), pt(tip.x + uy * half * 0.85, tip.y - ux * half * 0.85), pt(base.x + uy * half, base.y - ux * half)];
    const inTube = inPoly(tube);
    out += toneLines([Math.min(base.x, tip.x) - 3, Math.min(base.y, tip.y) - 3, Math.abs(tip.x - base.x) + 6, Math.abs(tip.y - base.y) + 6], (Math.atan2(uy, ux) * 180) / Math.PI, 0.7, (px, py) => {
      if (!inTube(px, py)) return 0;
      const side = (px - base.x) * -uy + (py - base.y) * ux; // across the tube
      return 0.2 + 0.7 * smooth(-half * 0.2, half, -side);
    }, { r: sub(r) });
    out += solid(pen([...tube, tube[0]], 0.6, { profile: EVEN, straight: true, min: 0.7, r }));
    out += solid(pen([pt(tip.x - uy * 2.2, tip.y + ux * 2.2), pt(tip.x + uy * 2.2, tip.y - ux * 2.2)], 1.4, { profile: EVEN, straight: true, r }));
    out += solid(pen([pt(tx + ux * 3 - uy * 1.9, ty - 17 + uy * 3 + ux * 1.9), pt(tx + ux * 3 + uy * 1.9, ty - 17 + uy * 3 - ux * 1.9)], 0.8, { profile: EVEN, straight: true, r }));

    // The practitioner, shielding their eyes from it. Their shadow, too, leans toward the sun.
    const px = 137;
    const py = 210;
    out += longShadow(pt(px, py), pt(px + (FOOT.x - px) * 0.34, py + (FOOT.y - py) * 0.34), 5, sub(r), 0.72);
    const who = posed({ x: px, y: py, h: 31, face: -1, lean: -5, hat: 'top', light: -1, near: [pt(0.13, -0.03), pt(0.1, -0.135)], far: [pt(0.02, 0.15), pt(0.06, 0.29)], scarf: true }, sub(r));
    out += who.markup;

    // The birds, falling upward toward the top of the plate, wings slack. One feather is falling the
    // ordinary way.
    const flock: [number, number, number, number, number][] = [[170, 138, 3.4, 186, 0.15], [161, 121, 3.8, 166, 0.05], [175, 105, 3.1, 207, 0.35], [164, 88, 4.0, 179, 0.1], [174, 68, 3.3, 158, 0.3], [162, 50, 3.5, 195, 0.12], [171, 33, 2.9, 174, 0.2]];
    for (const [bx, by, s, a, flap] of flock) {
      out += bird(bx, by, s, sub(r), a, flap);
    }
    const feather = [pt(146.6, 160.4), pt(148.2, 161.8), pt(150.4, 163.4)];
    out += `<path d="${pen(feather, 1.2, { profile: SWELL, min: 0.2, r })}" fill="${INK.lacquer}" stroke="${PAPER}" stroke-width="0.5" paint-order="stroke"/>`;
    out += lines(`M${feather[2].x + 0.4} ${feather[2].y + 0.3}l1.1 0.8`, 0.25);

    // The foreground: rough grass, a stone or two, a little dust.
    for (const [gx, gy, s] of [[20, 214, 5], [44, 211, 4], [98, 217, 5.5], [117, 213, 3.6], [179, 215, 6], [126, 218, 3.4], [66, 216, 4.2]] as const) out += tuft(gx, gy, s, sub(r));
    out += rock(105, 204, 4.4, 2.5, sub(r)) + rock(23, 199, 3, 1.8, sub(r));
    out += dots(stipple(92, 195, 13, 2.5, 22, sub(r), 1.1), 0.32);
    void fill;
    return out;
  },
  pencil() {
    // A pencil arrow from the margin note up into the plate, to the moon, added afterward.
    const a = pt(IMG.x + 66, IMG_B + 9.5);
    const b = pt(MOON.x + 1.6, MOON.y + 6.6);
    const path = curve([a, pt(58, 196), pt(40, 158), b]);
    const head = `M${n2(b.x - 2.4)} ${n2(b.y + 2.6)}L${n2(b.x)} ${n2(b.y)}L${n2(b.x + 2.5)} ${n2(b.y + 2.2)}`;
    return `<g opacity="0.8">${lines(path + head, 0.5, '#5a3d26')}</g>`;
  },
};

function arcPts2(cx: number, cy: number, radius: number, a0: number, a1: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= 10; i++) {
    const a = ((a0 + ((a1 - a0) * i) / 10) * Math.PI) / 180;
    out.push(pt(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius));
  }
  return out;
}
