import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { EVEN, blob, curve, inPoly, lines, n1, n2, noise2, pen, poly, pt, resample, smooth, solid, spline, toneLines } from '../ink';
import { posed, sub } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Hollow. A collector sits before his cabinet of curiosities, and everything in it has gone
 * hollow: the armillary, the astrolabe, the balance, the bell, the jars, the crocodile on the cornice
 * are drawn only as dotted outlines, with nothing inside them, while the cabinet and the room are
 * drawn as solidly as ever. His hand is cupped as if one of them lay in it, and the room shows
 * through the hollow of his palm. On the bottom shelf one place is bare but for its tag, still
 * hanging. The chair throws its shadow across the floor and up the wall; he throws only the outline
 * of one.
 */

const PAPER = INK.bone;
const WALL_FOOT = 176;
/** Where the room's lines meet: a standing eye, level with the middle of the cabinet. */
const VP = pt(100, 100);
/** The cabinet's back, as a share of its front, seen toward the eye: it is about a foot deep. */
const DEEP = 0.92;

/* The cabinet, face on. */
const CL = 20;
const CR = 110;
const TOP = 34;
const FRIEZE = 44.4;
const DOORS = 49;
const WAIST = 133;
const LOWER = 139;
const PLINTH = 170;
const FEET = 175;
const BASE = 180;
const PANES = [[25, 62], [68, 105]] as const;
const G0 = 52.5;
const G1 = 129.5;
/** The shelves' front edges, and their thickness. */
const SHELF = [72, 92, 111] as const;
const ST = 1.4;

/* The collector and his chair. */
const FX = 130;
const FY = 212;
const U = 104;
/** He leans a little toward the cabinet; his head, drawn here and not by `posed`, is bowed further. */
const LEAN = -8;
const BOW = -22;

/*
 * The room in three dimensions, for the shadows: the eye looks along the floor from a standing
 * height, the wall is at depth 100, and a low light comes from the left and in front, behind the
 * viewer's shoulder, so every shadow runs back and to the right and climbs the wall if it is long.
 */
const F = 76;
const EYE_H = 100;
const WALL_Z = 100;
const LIGHT = { x: 1.4, y: -0.85, z: 0.8 };
/** The depth of whatever stands on the floor at screen height `y`. */
const depthAt = (y: number) => (F * EYE_H) / (y - VP.y);

/* ───────────── the hollow things ───────────── */

type Box = [number, number, number, number];
interface Mask { box: Box; inside: (x: number, y: number) => boolean }

/** An ellipse as two arcs: a ring in very few characters. */
function ellD(cx: number, cy: number, rx: number, ry: number, rot = 0): string {
  const a = (rot * Math.PI) / 180;
  const ex = rx * Math.cos(a);
  const ey = rx * Math.sin(a);
  return `M${n2(cx - ex)} ${n2(cy - ey)}a${n2(rx)} ${n2(ry)} ${n2(rot)} 1 0 ${n2(2 * ex)} ${n2(2 * ey)}a${n2(rx)} ${n2(ry)} ${n2(rot)} 1 0 ${n2(-2 * ex)} ${n2(-2 * ey)}`;
}

function inEll(cx: number, cy: number, rx: number, ry: number, rot = 0): (x: number, y: number) => boolean {
  const a = (rot * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return (x, y) => {
    const dx = x - cx;
    const dy = y - cy;
    const u = dx * c + dy * s;
    const v = -dx * s + dy * c;
    return (u / rx) ** 2 + (v / ry) ** 2 <= 1;
  };
}

/** Part of an ellipse, degrees clockwise from east. */
function arcD(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number): string {
  const p = (a: number) => `${n2(cx + Math.cos((a * Math.PI) / 180) * rx)} ${n2(cy + Math.sin((a * Math.PI) / 180) * ry)}`;
  return `M${p(a0)}A${n2(rx)} ${n2(ry)} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${p(a1)}`;
}

/** A turned thing's outline: half-widths and heights from its foot up, mirrored about its axis. */
function turned(cx: number, base: number, prof: readonly (readonly [number, number])[]): Pt[] {
  const right = prof.map(([w, h]) => pt(cx + w, base - h));
  const left = [...prof].reverse().map(([w, h]) => pt(cx - w, base - h));
  return [...right, ...left];
}

/**
 * Things that have gone hollow: each part's outline is dotted and its inside left as bare paper,
 * so the tone behind stops short of it. `edge` is the outline, `fine` the rims and seams inside.
 */
class Hollow {
  masks: Mask[] = [];
  edge = '';
  fine = '';
  private add(box: Box, inside: (x: number, y: number) => boolean) {
    this.masks.push({ box, inside });
  }
  part(pts: readonly Pt[], round = false): this {
    const ring = round ? spline([...pts, pts[0]], 3) : [...pts, pts[0]];
    const xs = ring.map((p) => p.x);
    const ys = ring.map((p) => p.y);
    this.add([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], inPoly(ring));
    this.edge += round ? blob(pts) : poly(pts, true);
    return this;
  }
  oval(cx: number, cy: number, rx: number, ry: number, rot = 0, opts: { hole?: number; fine?: boolean; mask?: boolean } = {}): this {
    const d = ellD(cx, cy, rx, ry, rot);
    if (opts.fine) this.fine += d;
    else this.edge += d;
    if (opts.mask !== false) {
      const R = Math.max(rx, ry);
      const outer = inEll(cx, cy, rx, ry, rot);
      const hole = opts.hole ? inEll(cx, cy, rx - opts.hole, ry - opts.hole, rot) : null;
      if (hole && opts.hole) this.fine += ellD(cx, cy, rx - opts.hole, ry - opts.hole, rot);
      this.add([cx - R, cy - R, cx + R, cy + R], hole ? (x, y) => outer(x, y) && !hole(x, y) : outer);
    }
    return this;
  }
  line(pts: readonly Pt[], opts: { heavy?: boolean; straight?: boolean } = {}): this {
    const d = opts.straight ? poly(pts) : curve(pts);
    if (opts.heavy) this.edge += d;
    else this.fine += d;
    return this;
  }
  /** A thin part, a leg or a rod: its line dotted, with a thread of paper left around it. */
  rod(a: Pt, b: Pt, w = 0.8): this {
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = (-(b.y - a.y) / len) * (w / 2);
    const ny = ((b.x - a.x) / len) * (w / 2);
    const quad = [pt(a.x + nx, a.y + ny), pt(b.x + nx, b.y + ny), pt(b.x - nx, b.y - ny), pt(a.x - nx, a.y - ny)];
    const xs = quad.map((p) => p.x);
    const ys = quad.map((p) => p.y);
    this.add([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], inPoly(quad));
    this.edge += poly([a, b]);
    return this;
  }
  /** How much tone may stand here: none inside a thing, a trace at its edge, all of it elsewhere. */
  private grid: Map<number, Mask[]> | null = null;
  /** The masks near a point, from a grid of 4-unit cells built the first time it is asked. */
  private nearby(x: number, y: number): Mask[] {
    if (!this.grid) {
      this.grid = new Map();
      for (const m of this.masks) {
        const [x0, y0, x1, y1] = m.box;
        for (let i = Math.floor((x0 - 1) / 4); i <= Math.floor((x1 + 1) / 4); i++) {
          for (let j = Math.floor((y0 - 1) / 4); j <= Math.floor((y1 + 1) / 4); j++) {
            const k = i * 1000 + j;
            const list = this.grid.get(k);
            if (list) list.push(m);
            else this.grid.set(k, [m]);
          }
        }
      }
    }
    return this.grid.get(Math.floor(x / 4) * 1000 + Math.floor(y / 4)) ?? [];
  }
  room(x: number, y: number, halo = 0.75): number {
    let near = false;
    for (const m of this.nearby(x, y)) {
      const [x0, y0, x1, y1] = m.box;
      if (x < x0 - halo || x > x1 + halo || y < y0 - halo || y > y1 + halo) continue;
      if (m.inside(x, y)) return 0;
      if (!near && (m.inside(x - halo, y) || m.inside(x + halo, y) || m.inside(x, y - halo) || m.inside(x, y + halo))) near = true;
    }
    return near ? 0.12 : 1;
  }
}

/** A narwhal's tusk, leaning in the corner of its shelf. */
function tusk(g: Hollow, a: Pt, b: Pt, w0: number) {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  const at = (t: number, side: number) => {
    const w = (w0 * (1 - t) ** 0.85 + 0.3) / 2;
    return pt(a.x + ux * len * t - uy * w * side, a.y + uy * len * t + ux * w * side);
  };
  const L: Pt[] = [];
  const R: Pt[] = [];
  for (let i = 0; i <= 8; i++) {
    L.push(at(i / 8, 1));
    R.push(at(i / 8, -1));
  }
  g.part([...L, ...R.reverse()]);
  let d = '';
  for (let k = 1; k < 12; k++) {
    const t = k / 12.6;
    const p = at(t, 1);
    const q = at(t + 0.045, -1);
    d += `M${n2(p.x)} ${n2(p.y)}L${n2(q.x)} ${n2(q.y)}`;
  }
  g.fine += d;
}

/** A nautilus shell mounted as a cup on a turned stem. */
function nautilus(g: Hollow, x: number, base: number) {
  g.part(turned(x, base, [[4.1, 0], [4.2, 0.8], [2.0, 1.5], [0.9, 2.6], [1.6, 3.8], [0.8, 5.0], [1.3, 5.7], [2.6, 6.3]]));
  const cx = x + 0.3;
  const cy = base - 11.4;
  g.part([pt(cx - 5.3, cy + 0.4), pt(cx - 4.3, cy - 3.5), pt(cx - 0.8, cy - 5.3), pt(cx + 3.4, cy - 4.8), pt(cx + 5.0, cy - 6.6), pt(cx + 6.1, cy - 3.6), pt(cx + 5.6, cy + 1.6), pt(cx + 2.6, cy + 4.6), pt(cx - 1.6, cy + 4.9), pt(cx - 4.5, cy + 3.1)], true);
  // The whorl, turning in to its eye, and the lip of the mouth.
  const spiral: Pt[] = [];
  for (let i = 0; i <= 14; i++) {
    const th = (i / 14) * Math.PI * 2.6 + 0.6;
    const rr = 4.0 * Math.exp(-0.32 * (th - 0.6));
    spiral.push(pt(cx - 0.9 + Math.cos(th) * rr, cy + 0.5 + Math.sin(th) * rr));
  }
  g.line(spiral);
  g.line([pt(cx + 3.6, cy - 4.4), pt(cx + 4.4, cy - 1.0), pt(cx + 3.9, cy + 2.4)]);
}

/** An armillary sphere on its stand. */
function armillary(g: Hollow, x: number, base: number) {
  g.part(turned(x, base, [[4.4, 0], [4.5, 0.9], [1.6, 1.8], [0.8, 3.0], [1.3, 4.0], [0.6, 5.2]]));
  const cy = base - 11.8;
  const R = 6.4;
  g.oval(x, cy, R, R);
  g.oval(x, cy, R - 0.85, R - 0.85, 0, { fine: true, mask: false });
  g.oval(x, cy, R - 0.1, 1.7, 0, { fine: true, mask: false });
  g.oval(x, cy, R - 0.1, 1.5, -24, { fine: true, mask: false });
  g.oval(x, cy, 2.0, R - 0.1, 0, { fine: true, mask: false });
  g.oval(x, cy, 1.15, 1.15, 0, { fine: true, mask: false });
  g.line([pt(x + 1.6, cy - R - 1.5), pt(x - 1.6, cy + R + 1.5)], { straight: true });
}

/** An owl, stuffed, on a turned perch. */
function owl(g: Hollow, x: number, base: number) {
  g.part(turned(x, base, [[2.9, 0], [3.0, 0.7], [0.8, 1.3], [0.6, 3.4]]));
  g.part([pt(x - 3.9, base - 3.4), pt(x + 3.9, base - 3.4), pt(x + 3.9, base - 4.3), pt(x - 3.9, base - 4.3)]);
  const by = base - 4.3;
  g.part([pt(x - 2.6, by), pt(x - 3.4, by - 3.2), pt(x - 3.1, by - 6.4), pt(x - 3.3, by - 8.6), pt(x - 1.7, by - 7.7), pt(x, by - 7.9), pt(x + 1.7, by - 7.7), pt(x + 3.3, by - 8.6), pt(x + 3.1, by - 6.4), pt(x + 3.4, by - 3.2), pt(x + 2.6, by)], true);
  g.oval(x - 1.25, by - 6.0, 1.05, 1.05, 0, { fine: true, mask: false });
  g.oval(x + 1.25, by - 6.0, 1.05, 1.05, 0, { fine: true, mask: false });
  g.line([pt(x - 0.45, by - 5.2), pt(x, by - 4.2), pt(x + 0.45, by - 5.2)], { straight: true });
  g.line([pt(x + 2.6, by - 4.8), pt(x + 2.1, by - 2.4), pt(x + 1.2, by - 0.5)]);
  g.line([pt(x - 2.6, by - 4.8), pt(x - 2.1, by - 2.4), pt(x - 1.2, by - 0.5)]);
}

/** A telescope on a small tripod stand, aimed at the corner of the shelf above. */
function telescope(g: Hollow, x0: number, base: number) {
  const a = pt(x0 + 0.5, base - 9.8);
  const b = pt(x0 + 24, base - 14.6);
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  const at = (t: number, w: number) => pt(a.x + ux * len * t - uy * w, a.y + uy * len * t + ux * w);
  g.part([at(0, 0.65), at(0.3, 0.65), at(0.3, 1.05), at(0.42, 1.05), at(0.42, 1.5), at(0.86, 1.5), at(0.86, 1.8), at(1, 1.8), at(1, -1.8), at(0.86, -1.8), at(0.86, -1.5), at(0.42, -1.5), at(0.42, -1.05), at(0.3, -1.05), at(0.3, -0.65), at(0, -0.65)]);
  g.line([at(0.62, 1.5), at(0.62, -1.5)], { straight: true });
  g.line([at(0.97, 1.8), at(0.97, -1.8)], { straight: true });
  const m = at(0.55, 1.5);
  const head = pt(m.x - 0.3, base - 6.4);
  g.rod(m, head, 0.9);
  g.rod(head, pt(head.x - 5.4, base), 0.7);
  g.rod(head, pt(head.x + 5.0, base), 0.7);
  g.rod(head, pt(head.x + 1.0, base + 0.3), 0.7);
}

/** A specimen jar with its lid; one has a seahorse in it, curled where it was put. */
function jar(g: Hollow, x: number, base: number, h: number, w: number, seahorse = false) {
  const hw = w / 2;
  g.part(turned(x, base, [[hw - 0.5, 0], [hw, 0.4], [hw, 0.9], [hw, h - 3.4], [hw - 0.6, h - 2.4], [hw - 1.3, h - 1.9]]), true);
  g.part([pt(x - hw + 0.8, base - h + 1.9), pt(x + hw - 0.8, base - h + 1.9), pt(x + hw - 0.9, base - h + 0.6), pt(x - hw + 0.9, base - h + 0.6)]);
  g.oval(x, base - h - 0.1, 0.75, 0.6);
  const lv = base - h * 0.72;
  g.line([pt(x - hw + 0.3, lv), pt(x, lv + 0.45), pt(x + hw - 0.3, lv)]);
  if (seahorse) {
    const s = h / 15;
    g.line([pt(x + 0.6 * s, lv + 1.6 * s), pt(x - 0.4 * s, lv + 2.4 * s), pt(x + 0.3 * s, lv + 3.6 * s), pt(x + 1.0 * s, lv + 5.4 * s), pt(x + 0.2 * s, lv + 7.0 * s), pt(x - 0.6 * s, lv + 7.6 * s), pt(x - 0.4 * s, lv + 6.8 * s)]);
    g.line([pt(x + 0.6 * s, lv + 1.6 * s), pt(x + 1.7 * s, lv + 1.9 * s)], { straight: true });
  }
}

/** A balance, its two pans empty and dead level. */
function balance(g: Hollow, x: number, base: number) {
  g.part(turned(x, base, [[4.6, 0], [4.6, 1.1], [3.0, 1.1], [3.0, 2.0], [0.7, 2.0]]));
  g.part([pt(x - 0.6, base - 2), pt(x + 0.6, base - 2), pt(x + 0.45, base - 13), pt(x - 0.45, base - 13)]);
  g.oval(x, base - 13.9, 0.9, 0.9);
  const by = base - 12.2;
  g.part([pt(x - 7.0, by - 0.4), pt(x + 7.0, by - 0.4), pt(x + 7.0, by + 0.4), pt(x - 7.0, by + 0.4)]);
  for (const s of [-1, 1]) {
    const ex = x + s * 6.6;
    const py = base - 4.4;
    g.line([pt(ex, by + 0.4), pt(ex - 2.3, py)], { straight: true });
    g.line([pt(ex, by + 0.4), pt(ex + 2.3, py)], { straight: true });
    g.part([pt(ex - 2.7, py), pt(ex + 2.7, py), pt(ex + 1.7, py + 1.3), pt(ex - 1.7, py + 1.3)], true);
  }
}

/** A hand bell. */
function bell(g: Hollow, x: number, base: number) {
  g.part(turned(x, base, [[4.2, 0], [4.0, 0.7], [3.1, 1.7], [2.6, 3.4], [2.3, 5.0], [1.6, 6.0], [0.7, 6.4], [0.7, 7.0], [1.0, 7.8], [0.6, 8.6], [0.9, 9.3], [0.2, 9.7]]), true);
  g.line([pt(x - 3.7, base - 1.3), pt(x, base - 0.9), pt(x + 3.7, base - 1.3)]);
}

/** An astrolabe, stood on its edge against the back of the shelf. */
function astrolabe(g: Hollow, x: number, base: number) {
  const R = 5.6;
  const cy = base - R - 0.1;
  g.oval(x, cy, R, R);
  g.part([pt(x - 2.4, cy - R + 0.7), pt(x - 1.5, cy - R - 1.5), pt(x, cy - R - 2.3), pt(x + 1.5, cy - R - 1.5), pt(x + 2.4, cy - R + 0.7)], true);
  g.oval(x, cy - R - 3.3, 1.05, 1.05, 0, { hole: 0.45 });
  g.oval(x, cy, R - 0.9, R - 0.9, 0, { fine: true, mask: false });
  g.oval(x + 0.9, cy - 0.7, 2.5, 2.5, 0, { fine: true, mask: false });
  g.line([pt(x - R + 0.7, cy + 2.1), pt(x + R - 0.7, cy - 2.1)], { straight: true });
  g.line([pt(x - 2.6, cy - 2.2), pt(x - 1.2, cy - 1.0), pt(x - 1.6, cy + 0.6)]);
  g.line([pt(x + 0.4, cy + 2.6), pt(x + 1.6, cy + 3.4)]);
}

/** A portrait miniature in an oval frame, leaning; its sitter has gone with everything else. */
function miniature(g: Hollow, x: number, base: number) {
  const cy = base - 5.3;
  g.oval(x, cy, 3.4, 5.0, -6);
  g.oval(x, cy, 2.4, 3.9, -6, { fine: true, mask: false });
  g.oval(x + 0.55, cy - 5.8, 0.7, 0.7, 0, { hole: 0.3 });
}

/** A birdcage with its bird on the perch, both of them hollow. */
function cage(g: Hollow, x: number, base: number) {
  const w = 4.5;
  const top = base - 9.6;
  const dome = 4.4;
  const arc: Pt[] = [];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    arc.push(pt(x + w * Math.cos(a), top - dome * Math.sin(a)));
  }
  g.part([pt(x - w - 0.7, base), pt(x + w + 0.7, base), pt(x + w + 0.7, base - 1.4), pt(x + w, base - 1.4), ...arc, pt(x - w, base - 1.4), pt(x - w - 0.7, base - 1.4)]);
  g.oval(x, top - dome - 1.0, 0.9, 0.9, 0, { hole: 0.4 });
  for (let i = 1; i < 7; i++) {
    const bx = x - w + (2 * w * i) / 7;
    const k = (bx - x) / w;
    g.line([pt(bx, base - 1.4), pt(bx, top + 0.4), pt(x + (bx - x) * 0.62, top - dome * Math.sqrt(1 - (k * 0.62) ** 2) * 0.98), pt(x, top - dome)]);
  }
  g.line([pt(x - w, base - 5.6), pt(x + w, base - 5.6)], { straight: true });
  g.line([pt(x - w + 0.5, base - 7.2), pt(x + w - 0.5, base - 7.2)], { straight: true });
  g.oval(x + 0.6, base - 8.5, 1.5, 0.95, -18, { fine: true, mask: false });
  g.oval(x - 0.9, base - 9.4, 0.7, 0.7, 0, { fine: true, mask: false });
  g.line([pt(x + 1.9, base - 8.0), pt(x + 3.3, base - 7.1)], { straight: true });
}

/** A sandglass in its frame. */
function sandglass(g: Hollow, x: number, base: number) {
  const h = 11;
  const w = 3.3;
  g.part([pt(x - w - 0.5, base), pt(x + w + 0.5, base), pt(x + w + 0.5, base - 1), pt(x - w - 0.5, base - 1)]);
  g.part([pt(x - w - 0.5, base - h + 1), pt(x + w + 0.5, base - h + 1), pt(x + w + 0.5, base - h), pt(x - w - 0.5, base - h)]);
  g.rod(pt(x - w + 0.1, base - 1), pt(x - w + 0.1, base - h + 1), 0.7);
  g.rod(pt(x + w - 0.1, base - 1), pt(x + w - 0.1, base - h + 1), 0.7);
  const m = base - h / 2;
  g.part([pt(x - 2.3, base - 1), pt(x - 2.4, m + 2.4), pt(x - 0.4, m + 0.3), pt(x - 0.4, m - 0.3), pt(x - 2.4, m - 2.4), pt(x - 2.3, base - h + 1), pt(x + 2.3, base - h + 1), pt(x + 2.4, m - 2.4), pt(x + 0.4, m - 0.3), pt(x + 0.4, m + 0.3), pt(x + 2.4, m + 2.4), pt(x + 2.3, base - 1)], true);
}

/** A little stack of coins and one stood on its edge. */
function coins(g: Hollow, x: number, base: number) {
  g.part([pt(x - 2.1, base - 0.3), pt(x - 2.1, base - 2.3), pt(x + 2.1, base - 2.3), pt(x + 2.1, base - 0.3)]);
  g.oval(x, base - 2.3, 2.1, 0.6, 0, { fine: true, mask: false });
  g.line([pt(x - 2.1, base - 1.0), pt(x, base - 0.5), pt(x + 2.1, base - 1.0)]);
  g.line([pt(x - 2.1, base - 1.7), pt(x, base - 1.2), pt(x + 2.1, base - 1.7)]);
  g.oval(x + 4.0, base - 2.1, 2.0, 2.0);
  g.oval(x + 4.0, base - 2.1, 1.35, 1.35, 0, { fine: true, mask: false });
}

/** Two books lying one on the other. */
function books(g: Hollow, x: number, base: number) {
  g.part([pt(x - 6.4, base), pt(x + 6, base), pt(x + 6, base - 2.6), pt(x - 6.4, base - 2.6)]);
  g.part([pt(x - 5.2, base - 2.6), pt(x + 5.4, base - 2.6), pt(x + 5.4, base - 4.9), pt(x - 5.2, base - 4.9)]);
  g.line([pt(x + 4.4, base - 0.9), pt(x + 6, base - 0.9)], { straight: true });
  g.line([pt(x + 4.4, base - 1.7), pt(x + 6, base - 1.7)], { straight: true });
  g.line([pt(x - 5.4, base - 0.3), pt(x - 5.8, base - 1.3), pt(x - 5.4, base - 2.3)]);
  g.line([pt(x - 4.3, base - 2.9), pt(x - 4.7, base - 3.75), pt(x - 4.3, base - 4.6)]);
}

/** A glass prism on a small stand. */
function prism(g: Hollow, x: number, base: number) {
  g.part(turned(x, base, [[2.8, 0], [2.8, 0.7], [0.6, 1.3], [0.6, 2.4]]));
  const b = base - 2.4;
  const A = pt(x - 3.2, b);
  const B = pt(x + 2.4, b);
  const C = pt(x - 0.4, b - 5.4);
  const o = pt(1.7, -1.3);
  const Bo = pt(B.x + o.x, B.y + o.y);
  const Co = pt(C.x + o.x, C.y + o.y);
  g.part([A, B, Bo, Co, C]);
  g.line([B, C], { straight: true });
}

/** A serpent biting its tail, made as a ring and stood on edge. */
function ouroboros(g: Hollow, x: number, base: number) {
  const R = 4.6;
  const cy = base - R - 0.1;
  g.oval(x, cy, R, R, 0, { hole: 1.5 });
  g.part([pt(x + 0.4, cy - R - 0.6), pt(x + 2.6, cy - R - 0.9), pt(x + 3.6, cy - R + 0.6), pt(x + 2.6, cy - R + 1.9), pt(x + 0.6, cy - R + 1.6)], true);
  g.oval(x + 2.2, cy - R + 0.2, 0.3, 0.3, 0, { fine: true, mask: false });
  let d = '';
  for (let i = 0; i < 9; i++) {
    const a = ((120 + i * 30) * Math.PI) / 180;
    d += `M${n2(x + Math.cos(a) * (R - 1.3))} ${n2(cy + Math.sin(a) * (R - 1.3))}L${n2(x + Math.cos(a + 0.2) * (R - 0.2))} ${n2(cy + Math.sin(a + 0.2) * (R - 0.2))}`;
  }
  g.fine += d;
}

/** A lantern with its candle in, which will not be lit. */
function lantern(g: Hollow, x: number, base: number) {
  const w = 3.0;
  g.part([pt(x - w - 0.5, base), pt(x + w + 0.5, base), pt(x + w + 0.5, base - 1.2), pt(x + w, base - 1.2), pt(x + w, base - 8.6), pt(x + w + 0.6, base - 8.6), pt(x + 1.0, base - 11.4), pt(x - 1.0, base - 11.4), pt(x - w - 0.6, base - 8.6), pt(x - w, base - 8.6), pt(x - w, base - 1.2), pt(x - w - 0.5, base - 1.2)]);
  g.oval(x, base - 12.5, 1.0, 1.0, 0, { hole: 0.45 });
  g.line([pt(x, base - 1.2), pt(x, base - 8.6)], { straight: true });
  g.line([pt(x - w, base - 7.6), pt(x + w, base - 7.6)], { straight: true });
  g.line([pt(x - 1.4, base - 1.2), pt(x - 1.4, base - 4.6), pt(x - 0.3, base - 4.6), pt(x - 0.3, base - 1.2)], { straight: true });
}

/**
 * The crocodile, which every cabinet of curiosities must have, laid along the top with its jaws open
 * as they are always set, one forefoot and one hind foot hanging over the edge of the cornice.
 */
function crocodile(g: Hollow): Pt[][] {
  const y = TOP;
  const body = [
    pt(22, y - 0.8), pt(30, y - 1.5), pt(38, y - 2.5), pt(46, y - 3.7), pt(54, y - 5.1), pt(60, y - 6.1), pt(66, y - 6.7), pt(72, y - 6.8),
    pt(78, y - 6.2), pt(83, y - 5.2), pt(86.2, y - 5.3), pt(88.6, y - 6.3), pt(91, y - 5.4), pt(96, y - 4.8), pt(101, y - 4.3), pt(104.2, y - 4.4),
    pt(106.4, y - 3.6), pt(105.6, y - 2.9), pt(99, y - 3.0), pt(91.4, y - 2.9), pt(98, y - 1.9), pt(104, y - 1.3), pt(104.5, y - 0.6),
    pt(97, y - 0.3), pt(89, y - 0.2), pt(80, y - 0.05), pt(66, y), pt(50, y - 0.05), pt(36, y - 0.25), pt(27, y - 0.5),
  ];
  g.part(body, true);
  // The near feet, over the cornice's edge, their toes spread.
  const fore = [pt(76.2, y - 1.6), pt(80.2, y - 1.8), pt(81.4, y + 1.2), pt(82.6, y + 3.3), pt(83.6, y + 3.9), pt(82.2, y + 4.1), pt(81.2, y + 4.3), pt(80.0, y + 4.0), pt(78.6, y + 1.4)];
  const hind = [pt(55.6, y - 2.0), pt(59.8, y - 1.6), pt(58.6, y + 1.0), pt(57.8, y + 3.4), pt(58.6, y + 4.2), pt(57.0, y + 4.3), pt(55.6, y + 4.4), pt(54.6, y + 4.0), pt(55.6, y + 1.2)];
  g.part(fore, true);
  g.part(hind, true);
  g.line([pt(81.6, y + 3.6), pt(82.0, y + 4.6)], { straight: true });
  g.line([pt(56.6, y + 3.8), pt(56.2, y + 4.8)], { straight: true });
  // The far feet, just showing beyond the belly.
  g.line([pt(84, y - 0.2), pt(86.4, y - 1.0), pt(88.2, y - 0.6)]);
  g.line([pt(50, y - 0.3), pt(47.6, y - 1.0), pt(45.6, y - 0.6)]);
  // The eye under its brow, the nostril, and the teeth set along both jaws.
  g.oval(88.8, y - 4.7, 0.6, 0.48, 0, { fine: true, mask: false });
  g.line([pt(87.4, y - 5.6), pt(88.8, y - 6.0), pt(90.2, y - 5.5)]);
  g.oval(104.6, y - 4.0, 0.3, 0.25, 0, { fine: true, mask: false });
  let teeth = '';
  for (let i = 0; i < 6; i++) teeth += `M${n2(93 + i * 2.1)} ${n2(y - 2.95 + i * 0.01)}l0.35 0.7`;
  for (let i = 0; i < 5; i++) teeth += `M${n2(94 + i * 2.1)} ${n2(y - 1.75 + i * 0.09)}l0.3 -0.65`;
  g.fine += teeth;
  // The scutes down the back and along the tail, and the rows of scales on the flank.
  let scutes = '';
  for (let i = 0; i < 17; i++) {
    const sx = 28 + i * 3.3;
    const t = (sx - 22) / 60;
    const sy = y - 0.8 - 6.0 * Math.sin((Math.PI / 2) * Math.min(1, t * 1.1)) ** 1.4;
    scutes += `M${n2(sx - 0.9)} ${n2(sy - 0.1)}l0.9 -0.95l0.9 0.95`;
  }
  g.fine += scutes;
  let flank = '';
  for (let i = 0; i < 12; i++) {
    const sx = 48 + i * 3.1;
    const h = 4.6 * Math.sin(Math.PI * Math.min(1, (sx - 40) / 50));
    flank += `M${n2(sx)} ${n2(y - 0.6 - h)}l0.2 ${n2(h * 0.75)}`;
  }
  g.fine += flank + curve([pt(36, y - 1.4), pt(56, y - 3.2), pt(76, y - 3.6), pt(86, y - 2.6)]);
  return [fore, hind];
}

/* ───────────── the room ───────────── */

/** Inside the cabinet's silhouette: the cornice, the carcass, the waist, the plinth and its feet. */
const inCab = (x: number, y: number) =>
  (y >= TOP && y < FRIEZE && x > 16.5 && x < 113.5) ||
  (y >= FRIEZE && y < PLINTH && x > CL && x < CR) ||
  (y >= WAIST && y < LOWER && x > 18 && x < 112) ||
  (y >= PLINTH && y < FEET && x > 18 && x < 112) ||
  (y >= FEET && y < BASE && ((x > 18 && x < 28) || (x > 102 && x < 112)));

const backX = (x: number) => VP.x + (x - VP.x) * DEEP;
const backY = (y: number) => VP.y + (y - VP.y) * DEEP;

/** The posed figure's frame, rebuilt for his shadow: x toward the face in heights, y up negative. */
const figL = (px: number, py: number, bend = true): Pt => {
  const lean = (LEAN * Math.PI) / 180;
  let qx = px;
  let qy = py;
  if (bend && py < -0.3) {
    const oy = py + 0.3;
    qx = px * Math.cos(lean) - oy * Math.sin(-lean);
    qy = -0.3 + px * Math.sin(-lean) + oy * Math.cos(lean);
  }
  return pt(FX - qx * U, FY + qy * U);
};

/**
 * Ruled tone: straight parallel lines, upright (90) or level (0), each swelling and thinning with
 * `tone` in a few cut widths, the way a ruling machine lays in a wall or the back of a cupboard. A
 * line stays at one width until the tone has moved well away from it, so its runs stay long.
 */
function ruled(box: readonly [number, number, number, number], dir: 0 | 90, gap: number, tone: (x: number, y: number) => number, r: Rand, step = Math.max(0.5, gap * 0.6)): string {
  const [bx, by, bw, bh] = box;
  const max = gap * 0.78;
  const CUTW = [0.12, 0.17, 0.23, 0.3, 0.38, 0.47, 0.57, 0.68, 0.8, 0.94, 1.1];
  const paths = CUTW.map(() => '');
  const across = dir === 90 ? bw : bh;
  const along = dir === 90 ? bh : bw;
  for (let o = gap / 2; o < across; o += gap * (0.94 + r() * 0.12)) {
    // Each line is cut a little heavier or lighter than its neighbors, so their changes of width
    // fall at different heights and never line up into bands.
    const cut = max * (0.88 + r() * 0.24);
    let cls = -1;
    let t0 = 0;
    let t1 = 0;
    const flush = () => {
      if (cls >= 0 && t1 > t0) paths[cls] += dir === 90 ? `M${n1(bx + o)} ${n1(by + t0)}V${n1(by + t1)}` : `M${n1(bx + t0)} ${n1(by + o)}H${n1(bx + t1)}`;
      cls = -1;
    };
    for (let t = 0; t <= along + 1e-6; t += step) {
      const w = cut * Math.max(0, Math.min(1, dir === 90 ? tone(bx + o, by + t) : tone(bx + t, by + o)));
      if (w < 0.08) { flush(); continue; }
      if (cls >= 0 && w > CUTW[cls] * 0.82 && w < CUTW[cls] * 1.22) { t1 = t; continue; }
      let c = 0;
      while (c < CUTW.length - 1 && (CUTW[c] + CUTW[c + 1]) / 2 < w) c++;
      if (c !== cls) {
        const from = cls >= 0 ? t1 : t;
        flush();
        cls = c;
        t0 = from;
      }
      t1 = t;
    }
    flush();
  }
  const body = paths.map((d, c) => (d ? `<path d="${d}" stroke-width="${CUTW[c]}"/>` : '')).join('');
  return body ? `<g fill="none" stroke="currentColor" stroke-linecap="round">${body}</g>` : '';
}

/**
 * Tone along lines that run back to the eye, the way the boards of a floor do: each line swells and
 * thins with `tone` and is cut as straight runs of a few widths, like the toned lines of ink.ts.
 * `bxs` are where the lines cross the bottom edge `y1`; a line listed in `seam` never thins below a
 * seam's width, wherever `floor` says there is floor.
 */
function boardTone(bxs: number[], seam: Set<number>, y0: number, y1: number, tone: (x: number, y: number) => number, floor: (x: number, y: number) => boolean, max: number, step: number): string {
  const CUTW = [0.12, 0.19, 0.28, 0.4, 0.55, 0.75, 0.98];
  const paths = CUTW.map(() => '');
  bxs.forEach((bx, i) => {
    const cut = max * (0.86 + ((i * 7919) % 97) / 97 * 0.28);
    let cls = -1;
    let a: Pt | null = null;
    let last: Pt | null = null;
    const flush = () => {
      if (cls >= 0 && a && last && (a.x !== last.x || a.y !== last.y)) paths[cls] += `M${n2(a.x)} ${n2(a.y)}L${n2(last.x)} ${n2(last.y)}`;
    };
    for (let y = y0; y <= y1 + 1e-6; y += step) {
      const k = (y - VP.y) / (y1 - VP.y);
      const x = VP.x + (bx - VP.x) * k;
      const p = pt(x, y);
      const inside = x >= IMG.x - 1 && x <= IMG_R + 1;
      let wdt = inside ? cut * k * Math.max(0, Math.min(1, tone(x, y))) : 0;
      if (inside && seam.has(i) && floor(x, y)) wdt = Math.max(wdt, 0.27);
      if (wdt < 0.09) { flush(); cls = -1; a = null; last = null; continue; }
      // A line stays at one width until the tone has moved well away from it, so runs stay long.
      if (cls >= 0 && wdt > CUTW[cls] * 0.8 && wdt < CUTW[cls] * 1.25) { last = p; continue; }
      let c = 0;
      while (c < CUTW.length - 1 && (CUTW[c] + CUTW[c + 1]) / 2 < wdt) c++;
      if (c !== cls) { flush(); a = last ?? p; cls = c; }
      last = p;
    }
    flush();
  });
  const body = paths.map((d, c) => (d ? `<path d="${d}" stroke-width="${CUTW[c]}"/>` : '')).join('');
  return body ? `<g fill="none" stroke="currentColor" stroke-linecap="round">${body}</g>` : '';
}

/** Where the shadow of a point falls, the point standing at depth `z`: on the floor, or up the wall. */
function cast(p: Pt, z: number): Pt {
  const X = ((p.x - VP.x) * z) / F;
  const Y = (-(p.y - VP.y) * z) / F;
  const tFloor = (Y + EYE_H) / -LIGHT.y;
  const tWall = (WALL_Z - z) / LIGHT.z;
  const t = Math.max(0, Math.min(tFloor, tWall));
  const Z = z + LIGHT.z * t;
  return pt(VP.x + (F * (X + LIGHT.x * t)) / Z, VP.y - (F * (Y + LIGHT.y * t)) / Z);
}

/** Resample a line and cast every point of it, so a shadow bends where it meets the wall. */
function castLine(pts: readonly Pt[], z: number, step = 1.1): Pt[] {
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return resample(pts, Math.max(2, Math.round(len / step))).map((p) => cast(p, z));
}

function segDist(x: number, y: number, a: Pt, b: Pt): number {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(x - (a.x + vx * t), y - (a.y + vy * t));
}

/**
 * The collector's head, drawn here so that it can be bowed over his hands: the same pale egg, nose
 * and ear as every figure in the book, a bald crown with its fringe, a beard, and the eye cast down.
 */
function headOf(c: Pt, hr: number, tilt: number, lw: number): { markup: string; outline: Pt[] } {
  const a = (tilt * Math.PI) / 180;
  const H = (px: number, py: number) => {
    const ox = -px * hr;
    const oy = py * hr;
    return pt(c.x + ox * Math.cos(a) - oy * Math.sin(a), c.y + ox * Math.sin(a) + oy * Math.cos(a));
  };
  const face = [H(-0.85, -0.1), H(-0.7, -0.85), H(0.1, -1.08), H(0.78, -0.55), H(0.9, -0.05), H(1.45, 0.3), H(0.92, 0.42), H(0.78, 0.82), H(0.1, 1.12), H(-0.6, 0.85)];
  let markup = `<path d="${poly(spline([...face, face[0]], 3), true)}" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="${n2(lw * 1.15)}" stroke-linejoin="round"/>`;
  const eye = H(0.5, -0.02);
  markup += `<circle cx="${n2(eye.x)}" cy="${n2(eye.y)}" r="${n2(hr * 0.1)}" fill="${INK.lacquer}"/>`;
  markup += lines(curve([H(0.28, -0.2), H(0.5, -0.26), H(0.7, -0.12)]), lw * 1.0);
  markup += lines(curve([H(-0.2, -0.25), H(-0.38, 0.0), H(-0.2, 0.25)]), lw * 0.8);
  markup += solid(poly(spline([H(-0.9, 0.4), H(-1.0, -0.22), H(-0.78, -0.3), H(-0.66, 0.1), H(-0.6, 0.45)], 3), true));
  const beard = [H(0.74, 0.5), H(0.62, 1.4), H(0.16, 2.05), H(-0.3, 1.0), H(0.1, 1.06), H(0.6, 0.76)];
  markup += solid(poly(spline([...beard, beard[0]], 3), true));
  markup += lines(curve([H(0.35, 1.25), H(0.2, 1.7)]) + curve([H(0.05, 1.2), H(0.05, 1.55)]), lw * 0.6, PAPER, ' opacity="0.7"');
  const outline = [H(-0.85, -0.1), H(-0.75, -0.75), H(0.1, -1.08), H(0.78, -0.55), H(0.9, -0.05), H(1.45, 0.3), H(0.92, 0.45), H(0.66, 1.3), H(0.16, 2.05)];
  return { markup, outline };
}

/**
 * Two cupped hands, offered as though something were in them, seen from the side and a little from
 * above: palms up, the near thumb laid along the near hand, the fingers curled up at the front, the
 * far hand just showing over the near one. Between the thumb and the fingers the hollow is open,
 * and the room shows through it: there is nothing in them. Local x runs forward from the wrists,
 * y down; `w` is where the sleeve ends.
 */
function cuppedHands(w: Pt, s: number, tilt: number, r: Rand): { markup: string; outline: Pt[] } {
  const a = (tilt * Math.PI) / 180;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const T = (lx: number, ly: number) => pt(w.x - (lx * ca - ly * sa) * s, w.y + (lx * sa + ly * ca) * s);
  const local = (x: number, y: number) => {
    const u = (w.x - x) / s;
    const v = (y - w.y) / s;
    return pt(u * ca + v * sa, -u * sa + v * ca);
  };
  const L = (q: [number, number][], dx = 0, dy = 0) => q.map(([x, y]) => T(x + dx, y + dy));
  // One hand in profile, from the wrist over the thumb, down into the palm, up the inside of the
  // curled fingers, over their tips and back under the knuckles.
  const thumb: [number, number][] = [[0.0, -1.3], [0.9, -1.6], [1.9, -2.0], [3.0, -2.2], [3.95, -2.12], [4.6, -1.82], [4.6, -1.42], [4.15, -1.2]];
  const hollow: [number, number][] = [[4.4, -0.6], [5.15, -0.3], [5.9, -0.42], [6.45, -0.92], [6.72, -1.62], [6.82, -2.3]];
  const tips: [number, number][] = [[7.1, -2.72], [7.62, -2.8], [8.1, -2.45], [8.42, -1.6], [8.46, -0.6], [8.15, 0.4]];
  const under: [number, number][] = [[7.4, 1.3], [6.2, 1.85], [4.6, 2.1], [3.0, 2.05], [1.6, 1.8], [0.0, 1.5]];
  const near = L([...thumb, ...hollow, ...tips, ...under]);
  // The far hand has its thumb on the far side, out of sight, and shows a little higher.
  const farQ: [number, number][] = [[0.0, -1.5], [1.2, -1.85], [2.4, -2.05], [3.5, -1.85], [4.35, -1.25], [5.15, -1.06], [5.95, -1.2], [6.55, -1.7], [6.8, -2.45], [6.98, -3.05], [7.38, -3.34], [7.9, -3.08], [8.28, -2.3], [8.38, -1.0], [8.1, 0.4], [4.0, 1.0], [0.0, 1.0]];
  const far = L(farQ);
  const inNear = inPoly(near);
  const inFar = inPoly(far);
  let markup = '';
  // The far cuff shows a little above the near one.
  markup += `<path d="${poly(L([[-1.5, -2.0], [0.15, -1.92], [0.15, 0.2], [-1.5, 0.2]]), true)}" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.36"/>`;
  markup += `<path d="${blob(far)}" fill="${PAPER}"/>`;
  // Shade: the inside of the far hand, seen over the near one, lies in the near hand's shadow;
  // the insides of the curled fingers face away from the light; the near hand turns under.
  const tone = (x: number, y: number) => {
    const q = local(x, y);
    if (inNear(x, y)) {
      if (q.y > 0.6) return 0.5 * smooth(1.0, 2.0, q.y + 0.25 * smooth(3.5, 1, q.x));
      if (q.x > 6.2 && q.x < 7.1 && q.y < -0.6) return 0.42 * smooth(6.2, 6.9, q.x);
      return 0;
    }
    if (inFar(x, y)) return 0.62 * smooth(-2.2, -0.9, q.y) * smooth(3.7, 4.6, q.x) * (1 - smooth(6.6, 7.0, q.x));
    return 0;
  };
  const box = far.concat(near).reduce((b, p) => [Math.min(b[0], p.x), Math.min(b[1], p.y), Math.max(b[2], p.x), Math.max(b[3], p.y)], [1e9, 1e9, -1e9, -1e9]);
  const shade = toneLines([box[0], box[1], box[2] - box[0], box[3] - box[1]], 64 + tilt, 0.46, (x, y) => (inNear(x, y) ? 0 : tone(x, y)), { r: sub(r), wave: 0.04, min: 0.1, step: 0.3 });
  markup += shade + lines(blob(far), 0.34);
  // The far hand's fingers parted at their tips.
  markup += lines(curve(L([[7.62, -3.25], [7.3, -2.75], [7.12, -2.35]])) + curve(L([[8.12, -2.72], [7.7, -2.3], [7.4, -1.9]])), 0.22);
  markup += `<path d="${blob(near)}" fill="${PAPER}"/>`;
  markup += toneLines([box[0], box[1], box[2] - box[0], box[3] - box[1]], 64 + tilt, 0.46, (x, y) => (inNear(x, y) ? tone(x, y) : 0), { r: sub(r), wave: 0.04, min: 0.1, step: 0.3 });
  // The near thumb's edge and nail, the fingers parted, the knuckle crease.
  let digits = curve(L([[4.45, -1.5], [3.5, -1.48], [2.5, -1.25], [1.6, -0.75]]));
  digits += curve(L([[3.85, -2.14], [4.25, -2.0], [4.45, -1.72]]));
  digits += curve(L([[7.75, -2.7], [7.45, -2.3], [7.18, -1.95]])) + curve(L([[8.3, -2.0], [7.85, -1.6], [7.45, -1.38]])) + curve(L([[8.45, -1.1], [7.95, -0.8], [7.5, -0.66]])) + curve(L([[8.38, -0.15], [7.9, 0.0], [7.42, 0.0]]));
  digits += curve(L([[2.6, 0.55], [4.2, 0.82], [5.8, 0.65]]));
  markup += lines(digits, 0.24);
  markup += solid(pen(L([[0.4, 1.6], [1.6, 1.95], [3.0, 2.2], [4.6, 2.25], [6.2, 2.0], [7.4, 1.45], [8.05, 0.6]]), 0.6, { profile: EVEN, min: 0.4, r }));
  markup += lines(blob(near), 0.38);
  // The near cuff, last, over the wrist.
  markup += `<path d="${poly(L([[-1.6, -1.55], [0.25, -1.5], [0.25, 1.75], [-1.6, 1.7]]), true)}" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.36"/>`;
  const outline = L([[0.0, -1.5], [2.4, -2.05], [4.45, -1.68], [4.35, -0.9], [5.15, -0.6], [6.55, -1.4], [6.98, -3.05], [7.38, -3.34], [8.28, -2.3], [8.38, -0.8], [7.4, 1.3], [4.6, 2.1], [1.6, 1.8], [0.0, 1.5]]);
  return { markup, outline };
}

/* ───────────── the plate ───────────── */

export const plate: PlateDef | null = {
  accent: 'gilt',
  note: { x: IMG.x + 2, y: IMG_B + 14.5, rotate: -1.1 },
  draftNote: 'All present. Nobody home.',
  draw(r: Rand, accent: string) {
    let out = '';

    /* ── The hollow things, set out first so the tone can leave room for them. */
    const g = new Hollow();
    const feet = crocodile(g);
    tusk(g, pt(27.6, SHELF[0] - 0.3), pt(44.6, 55.4), 2.6);
    nautilus(g, 53, SHELF[0]);
    armillary(g, 80, SHELF[0]);
    owl(g, 97, SHELF[0]);
    telescope(g, 27, SHELF[1]);
    jar(g, 57, SHELF[1], 11, 6.2);
    balance(g, 83, SHELF[1]);
    bell(g, 99.4, SHELF[1]);
    jar(g, 31, SHELF[2] - 0.45, 15, 7.4, true);
    astrolabe(g, 44.5, SHELF[2] - 0.45);
    miniature(g, 56, SHELF[2] - 0.45);
    cage(g, 78, SHELF[2] - 0.45);
    sandglass(g, 92, SHELF[2] - 0.45);
    coins(g, 99.6, SHELF[2] - 0.45);
    books(g, 33, G1 - 0.3);
    prism(g, 46, G1 - 0.3);
    ouroboros(g, 57, G1 - 0.3);
    lantern(g, 74, G1 - 0.3);

    /* ── The tag that still hangs over the empty place on the bottom shelf, and its string. */
    const tack = pt(94.6, SHELF[2] + ST);
    const hole = pt(95.4, tack.y + 4.4);
    const tagA = (8 * Math.PI) / 180;
    const TG = (lx: number, ly: number) => pt(hole.x + lx * Math.cos(tagA) - ly * Math.sin(tagA), hole.y + lx * Math.sin(tagA) + ly * Math.cos(tagA));
    const tag = [TG(-1.25, -1.1), TG(1.25, -1.1), TG(2.2, -0.2), TG(2.2, 5.6), TG(-2.2, 5.6), TG(-2.2, -0.2)];
    const inTag = inPoly(tag);
    const string = [tack, pt(tack.x + 0.5, tack.y + 2.2), hole];
    out += `<path d="${poly(tag, true)}" fill="${accent}" opacity="0.62" transform="translate(0.3 0.2)"/>`;

    /* ── The collector, posed now so his hands and head can be found; he is drawn last. */
    const lw = Math.max(0.18, U * 0.009);
    const nearS = figL(0.04, -0.605);
    const farS = figL(-0.045, -0.61);
    const meet = pt(nearS.x - 0.19 * U + 1.2, nearS.y + 0.16 * U - 0.9);
    const farHand = pt((farS.x - meet.x) / U, (meet.y - farS.y) / U);
    const who = posed({ x: FX, y: FY, h: U, face: -1, stance: 'sit', lean: LEAN, hat: 'bald', light: -1, near: [pt(0.06, 0.15), pt(0.19, 0.16)], far: [pt(farHand.x - 0.12, farHand.y - 0.015), farHand] }, sub(r));
    // The head `posed` gave him comes off, and a bowed one goes on.
    const faceMark = `fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="${n2(lw * 1.15)}" stroke-linejoin="round"/>`;
    const at = who.markup.indexOf(faceMark);
    const cut = at >= 0 ? who.markup.lastIndexOf('<path d="', at) : -1;
    const figureBody = cut >= 0 ? `${who.markup.slice(0, cut)}</g>` : who.markup;
    const neck = figL(0, -0.67);
    const h0 = figL(0.018, -0.735);
    const ba = (BOW * Math.PI) / 180;
    const hc = pt(neck.x + (h0.x - neck.x) * Math.cos(ba) - (h0.y - neck.y) * Math.sin(ba) - 0.6, neck.y + (h0.x - neck.x) * Math.sin(ba) + (h0.y - neck.y) * Math.cos(ba) + 0.8);
    const head = headOf(hc, U * 0.052, BOW, lw);
    const hands = cuppedHands(pt(who.near.x + 2.05, who.near.y - 0.2), 1.12, -8, sub(r));

    /* ── The shadows. The chair's legs, seat and back are cast across the floor and up the wall,
       and darken them. His is cast the same way, and is only an outline. */
    const seatY = FY - 0.3 * U;
    const frontX = FX - 0.12 * U;
    const backLeg = FX + 0.1 * U;
    const FAR = pt(2.4, -4.2);
    const nearFoot = FY - 1;
    const farFoot = FY - 1 + FAR.y;
    const stileMid = pt(backLeg + 2.2, seatY - 0.24 * U);
    const stileTop = pt(backLeg + 4.6, seatY - 0.47 * U);
    const zNear = depthAt(nearFoot);
    const zFar = depthAt(farFoot);
    const far = (p: Pt) => pt(p.x + FAR.x, p.y + FAR.y);
    const chairLines = [
      castLine([pt(frontX - 0.4, nearFoot), pt(frontX, seatY)], zNear, 2.5),
      castLine([far(pt(frontX - 0.4, nearFoot)), far(pt(frontX, seatY))], zFar, 2.5),
      castLine([pt(backLeg + 1.4, nearFoot - 0.6), pt(backLeg, seatY), stileMid, stileTop], zNear, 1.5),
      castLine([far(pt(backLeg + 1.4, nearFoot - 0.6)), far(pt(backLeg, seatY)), far(stileMid), far(stileTop)], zFar, 1.5),
      castLine([pt(frontX - 0.2, seatY + 15), pt(backLeg + 0.9, seatY + 15)], zNear, 2.5),
    ];
    const chairNear = nearLine(chairLines);
    const seatShadow = inPoly([cast(pt(frontX - 2.4, seatY), zNear), cast(pt(backLeg + 2.2, seatY), zNear), cast(far(pt(backLeg + 2.2, seatY)), zFar), cast(far(pt(frontX - 2.4, seatY)), zFar)]);
    const chairShade = (x: number, y: number) => chairNear(x, y) < 0.85 || seatShadow(x, y);

    const S = figL(0.04, -0.605);
    const elbow = pt(S.x - 0.06 * U, S.y + 0.15 * U);
    const sil: Pt[] = [
      figL(-0.035, -0.67), ...head.outline, figL(0.06, -0.62), figL(0.075, -0.56),
      pt(elbow.x - 1, elbow.y - 2.6), ...hands.outline, pt(elbow.x + 1.5, elbow.y + 2.6),
      figL(0.2, -0.31, false), figL(0.225, -0.27, false), figL(0.22, -0.14, false), figL(0.215, -0.03, false), figL(0.29, -0.012, false), figL(0.29, 0, false), figL(0.15, 0, false),
      figL(0.155, -0.14, false), figL(0.165, -0.26, false), figL(0.05, -0.27, false), figL(-0.12, -0.3, false), figL(-0.095, -0.42), figL(-0.09, -0.6), figL(-0.07, -0.64),
    ];
    const shadowLine = castLine([...sil, sil[0]], depthAt(FY - 2), 1.4);
    const shadowNear = nearLine([shadowLine]);

    /* ── The wall: upright lines, pale where the light from the left falls, darker under the
       ceiling and toward the right; the cabinet's shadow beside it; the skirting along its foot. */
    const wallTone = (x: number, y: number) => {
      if (y > WALL_FOOT || inCab(x, y)) return 0;
      const room = y < TOP + 2 ? g.room(x, y) : 1;
      if (room === 0) return 0;
      let v = 0.1 + 0.22 * (1 - smooth(IMG.y, IMG.y + 34, y)) + 0.13 * smooth(116, IMG_R, x);
      const inShadow = inCab(x - 6.2, y - 4);
      if (inShadow) v = Math.max(v, inCab(x - 5, y - 3.2) ? 0.62 : 0.46);
      if (y > WALL_FOOT - 6.5) {
        v = y < WALL_FOOT - 5.6 ? 0.05 : 0.3 + 0.32 * smooth(WALL_FOOT - 5.6, WALL_FOOT - 4.6, y) * (1 - smooth(WALL_FOOT - 4.6, WALL_FOOT - 3.4, y));
        if (inShadow) v += 0.3;
      }
      if (chairShade(x, y)) v = Math.max(v, 0.8);
      const d = shadowNear(x, y);
      if (d < 1.3) v *= smooth(0.45, 1.3, d);
      return v * room;
    };
    out += ruled([IMG.x - 1, IMG.y - 1, IMG.w + 2, WALL_FOOT - IMG.y + 1], 90, 1.45, wallTone, sub(r));
    out += lines(`M${CR} ${WALL_FOOT - 6.4}H${IMG_R + 1}M${IMG.x - 1} ${WALL_FOOT - 6.4}H${CL - 1}`, 0.45);
    out += solid(pen([pt(CR + 2, WALL_FOOT), pt(IMG_R + 1, WALL_FOOT)], 0.9, { profile: EVEN, straight: true, r }));

    /* ── The floor: boards running back toward the wall, darker toward the viewer. */
    const cabFloorShadow = inPoly([pt(CR, WALL_FOOT), pt(CR + 8.1, WALL_FOOT), pt(112, BASE + 0.3), pt(CR, BASE + 0.3)]);
    const floorTone = (x: number, y: number) => {
      if (y < WALL_FOOT || inCab(x, y)) return 0;
      let v = 0.16 + 0.26 * smooth(WALL_FOOT + 2, IMG_B, y) + 0.06 * smooth(130, IMG_R, x);
      if (x > 18 && x < 113) v += 0.34 * (1 - smooth(BASE, BASE + 5, y));
      if (cabFloorShadow(x, y)) v = Math.max(v, 0.6);
      if (chairShade(x, y)) v = Math.max(v, 0.82);
      const d = shadowNear(x, y);
      if (d < 1.3) v *= smooth(0.45, 1.3, d);
      return v;
    };
    // The boards run back to the eye, and the lines of tone run with them; every eighth line is the
    // seam between two boards, and here and there a board ends and the next begins.
    const BOARD = 1.7;
    const bxs: number[] = [];
    const seam = new Set<number>();
    for (let i = 0, bx = -64; bx < 266; i++, bx += BOARD) {
      bxs.push(bx + (r() - 0.5) * 0.3);
      if (i % 8 === 3) seam.add(i);
    }
    const isFloor = (x: number, y: number) => y >= WALL_FOOT && !inCab(x, y) && (x < 17 || x > 113 || y > BASE + 0.5);
    out += boardTone(bxs, seam, WALL_FOOT + 0.3, IMG_B + 1, floorTone, isFloor, BOARD * 0.8, 0.85);
    const seamAt = (bx: number, y: number) => VP.x + (bx - VP.x) * ((y - VP.y) / (IMG_B + 1 - VP.y));
    let ends = '';
    const seams = [...seam].sort((p, q) => p - q);
    for (let j = 0; j + 1 < seams.length; j++) {
      const b0 = bxs[seams[j]];
      const b1 = bxs[seams[j + 1]];
      for (let k = 0; k < 2; k++) {
        const ye = WALL_FOOT + 3 + r() * (IMG_B - WALL_FOOT - 4);
        const x0 = seamAt(b0, ye);
        const x1 = seamAt(b1, ye);
        if (r() < 0.5 && isFloor(x0, ye) && isFloor(x1, ye) && x0 > IMG.x && x1 < IMG_R) ends += `M${n2(x0)} ${n2(ye)}L${n2(x1)} ${n2(ye)}`;
      }
    }
    out += lines(ends, 0.24);
    // The outline of his shadow, on the floor and up the wall.
    out += dottedPath(poly(shadowLine, true), 0.78, '0.01 1.2 0.01 1.05 0.01 1.3');

    /* ── The cabinet's inside, behind the glass: its back seen a little toward the eye, its left
       side and its ceiling in shadow, the shelves, and the glints on the panes. */
    const leftBack = backX(CL + 2);
    const glints: [number, number, number, number][] = [[44, 92, 3.4, 0.82], [49.5, 92, 0.9, 0.7], [53, 92, 0.5, 0.6], [92, 62, 2.6, 0.8], [96.5, 62, 0.8, 0.65]];
    const glint = (x: number, y: number) => {
      let k = 0;
      for (const [gx, gy, w, sh] of glints) {
        const d = Math.abs((x - gx) * 0.88 + (y - gy) * 0.47);
        if (d < w / 2 + 0.5) k = Math.max(k, sh * (1 - smooth(w / 2 - 0.3, w / 2 + 0.5, d)));
      }
      return k;
    };
    const noise = noise2(41, 5);
    let lineX = NaN;
    let lineN = 0;
    const interior = (x: number, y: number) => {
      if (y < G0 || y > G1) return 0;
      if (x !== lineX) {
        lineX = x;
        lineN = noise(x, 0);
      }
      const px0 = x > PANES[0][0] && x < PANES[0][1] ? PANES[0][0] : x > PANES[1][0] && x < PANES[1][1] ? PANES[1][0] : -1;
      if (px0 < 0) return 0;
      for (const sh of SHELF) if (y >= sh && y <= sh + ST) return y < sh + 0.35 ? 0.06 : 0.36;
      if (inTag(x, y) || segDist(x, y, string[0], string[1]) < 0.45 || segDist(x, y, string[1], string[2]) < 0.45) return 0;
      const room = g.room(x, y);
      if (room === 0) return 0;
      let v = 0.63 + 0.05 * lineN;
      if (x < leftBack) {
        const t = (x - (CL + 2)) / (leftBack - CL - 2);
        if (y > 50 + 4 * t && y < 132 - 2.6 * t) v = 0.8;
      }
      if (y < backY(50)) v = 0.82;
      for (const sh of SHELF) {
        const under = sh + ST;
        if (sh < VP.y && y > under && y < backY(under)) v = 0.86;
        if (sh > VP.y && y > backY(sh) && y < sh) v = 0.1;
        const yb = sh < VP.y ? backY(under) : under;
        if (y > yb && y < yb + 5) v += 0.28 * (1 - (y - yb) / 5);
      }
      if (x - px0 < 1.6) v += 0.25 * (1 - (x - px0) / 1.6);
      if (y - G0 < 1.6) v += 0.25 * (1 - (y - G0) / 1.6);
      v *= 1 - glint(x, y);
      return v * room;
    };
    out += ruled([PANES[0][0], G0, PANES[1][1] - PANES[0][0], G1 - G0], 90, 0.95, interior, sub(r), 0.6);
    let shelfLines = '';
    for (const sh of SHELF) {
      for (const [a, b] of PANES) shelfLines += `M${a} ${sh}H${b}M${a} ${n2(sh + ST)}H${b}`;
      shelfLines += `M${PANES[0][0]} ${n2(sh + (backY(sh) - sh) * ((PANES[0][0] - CL - 2) / (leftBack - CL - 2)))}L${n2(leftBack)} ${n2(backY(sh))}`;
    }
    shelfLines += `M${PANES[0][0]} ${n2(50 + 4 * ((PANES[0][0] - CL - 2) / (leftBack - CL - 2)))}L${n2(leftBack)} ${n2(backY(50))}L${n2(leftBack)} ${n2(backY(132))}`;
    out += lines(shelfLines, 0.4);

    /* ── The cabinet's woodwork: mahogany, the stiles hatched up and down and the rails across,
       each member lit along its upper and left edges and darker along the others. */
    type Member = [number, number, number, number, 0 | 90, number];
    const members: Member[] = [
      [16.5, TOP, 113.5, TOP + 1.2, 0, 0.16],
      [17, TOP + 1.2, 113, TOP + 5.4, 0, -1],
      [17.5, TOP + 5.4, 112.5, TOP + 6.4, 0, 0.3],
      [18.5, TOP + 8.8, 111.5, FRIEZE, 0, -2],
      [CL, FRIEZE, CR, DOORS, 90, 0.36],
      [CL, DOORS, CL + 2, WAIST, 90, 0.5],
      [CR - 2, DOORS, CR, WAIST, 90, 0.66],
      [CL + 2, DOORS, 25, WAIST, 90, 0.38],
      [62, DOORS, 65, WAIST, 90, 0.44],
      [65, DOORS, 68, WAIST, 90, 0.38],
      [105, DOORS, CR - 2, WAIST, 90, 0.48],
      [25, DOORS, 62, G0, 0, 0.38],
      [25, G1, 62, WAIST, 0, 0.46],
      [68, DOORS, 105, G0, 0, 0.38],
      [68, G1, 105, WAIST, 0, 0.46],
      [18, WAIST, 112, WAIST + 1.3, 0, 0.08],
      [18.5, WAIST + 1.3, 111.5, WAIST + 3.8, 0, -3],
      [CL, WAIST + 3.8, CR, LOWER, 0, 0.7],
      [CL, LOWER, CL + 2, PLINTH, 90, 0.5],
      [CR - 2, LOWER, CR, PLINTH, 90, 0.66],
      [CL + 2, LOWER, CR - 2, LOWER + 9.6, 0, 0.42],
      [CL + 2, LOWER + 9.6, CR - 2, LOWER + 11.2, 0, 0.56],
      [18, PLINTH, 112, PLINTH + 2.3, 0, 0.2],
      [18, PLINTH + 2.3, 112, FEET, 0, 0.6],
    ];
    const DRAWERS = [[22.6, 50.6], [51.4, 79.2], [80, 107.4]] as const;
    const DOORS_LOW = [[CL + 2, 65], [65, CR - 2]] as const;
    const SHELL = pt(65, DOORS - 0.3);
    const inShell = (x: number, y: number) => y < SHELL.y && Math.hypot((x - SHELL.x) / 4.2, (y - SHELL.y) / 3.6) < 1;
    const grain = noise2(77, 6);
    const memberTone = (dir: 0 | 90) => {
      // A line is upright or level, so the members it can cross are found once per line.
      let at = NaN;
      let cand: Member[] = [];
      let gr = 0;
      return (x: number, y: number) => {
      const across = dir === 90 ? x : y;
      if (across !== at) {
        at = across;
        cand = members.filter((m) => (dir === 90 ? x >= m[0] && x <= m[2] : y >= m[1] && y <= m[3]));
        gr = grain(dir === 90 ? x : 0, dir === 90 ? 0 : y) - 0.5;
      }
      if (y > G0 && y < G1 && ((x > 25 && x < 62) || (x > 68 && x < 105))) return 0;
      const room = y < TOP + 6 ? g.room(x, y, 0.5) : 1;
      if (room === 0 || inShell(x, y)) return 0;
      for (const [x0, y0, x1, y1, d, t] of cand) {
        if (x < x0 || x > x1 || y < y0 || y > y1) continue;
        if (d !== dir) return 0;
        let v = t;
        if (t === -1) v = 0.08 + 0.8 * smooth(y0 + 0.6, y1, y);
        if (t === -2) v = 0.3 + 0.45 * smooth(y0, y1, y);
        if (t === -3) v = 0.18 + 0.66 * smooth(y0 + 0.4, y1, y);
        if (t > 0) {
          if (dir === 90 ? x < x0 + 0.45 : y < y0 + 0.4) v *= 0.15;
          if (dir === 90 ? x > x1 - 0.55 : y > y1 - 0.5) v += 0.22;
          v += gr * 0.12;
        }
        if (y > LOWER && y < LOWER + 9.6 && DRAWERS.every(([a, b]) => x < a || x > b)) v = 0.85;
        return v * room;
      }
      // The cupboard doors below the drawers: a frame around a fielded panel, its bevels catching
      // the light above and to the left.
      if (dir === 0 && y > LOWER + 11.2 && y < PLINTH) return 0;
      for (const [a, b] of DOORS_LOW) {
        if (x < a || x > b || y < LOWER + 11.2 || y > PLINTH) continue;
        const ix0 = a + 3;
        const ix1 = b - 3;
        const iy0 = LOWER + 13.6;
        const iy1 = PLINTH - 2.6;
        if (x < ix0 || x > ix1 || y < iy0 || y > iy1) return 0.4 + (x < a + 0.5 ? -0.32 : 0) + (x > b - 0.6 ? 0.25 : 0) + gr * 0.1;
        const m = Math.min(x - ix0, ix1 - x, y - iy0, iy1 - y);
        if (m > 2.2) return 0.36 + gr * 0.12;
        if (m === y - iy0) return 0.12;
        if (m === x - ix0) return 0.16;
        if (m === iy1 - y) return 0.74;
        return 0.68;
      }
      return 0;
      };
    };
    const cabBox: [number, number, number, number] = [16, TOP - 0.5, 98, BASE - TOP + 1];
    out += ruled(cabBox, 90, 0.85, memberTone(90), sub(r), 0.5);
    out += ruled(cabBox, 0, 0.62, memberTone(0), sub(r), 0.6);
    // The dentils under the cornice: blocks lit on their faces, dark between.
    let dentils = '';
    for (let x = 18.6; x < 111.6; x += 2.65) dentils += `M${n2(x + 1.65)} ${TOP + 6.4}h1v2.4h-1z`;
    out += solid(dentils + `M18 ${TOP + 6.4}h94v0.35h-94z`);
    // The shell carved in the middle of the frieze.
    let flutes = '';
    for (let i = 1; i < 8; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      flutes += `M${n2(SHELL.x + Math.cos(a) * 0.8)} ${n2(SHELL.y + Math.sin(a) * 0.7)}L${n2(SHELL.x + Math.cos(a) * 3.9)} ${n2(SHELL.y + Math.sin(a) * 3.3)}`;
    }
    out += lines(flutes, 0.32) + lines(arcD(SHELL.x, SHELL.y, 4.1, 3.5, 180, 360) + `M${SHELL.x - 4.1} ${SHELL.y}H${SHELL.x + 4.1}`, 0.45);
    // The dark gap under the plinth, then the bracket feet standing in front of it.
    out += ruled([18, FEET, 94, BASE - FEET - 0.2], 0, 0.55, () => 0.92, sub(r));
    out += solid(poly([pt(18, FEET), pt(28, FEET), pt(28, FEET + 1.1), pt(25.4, FEET + 1.5), pt(23.4, BASE - 1.4), pt(22.6, BASE), pt(18, BASE)], true) + poly([pt(112, FEET), pt(102, FEET), pt(102, FEET + 1.1), pt(104.6, FEET + 1.5), pt(106.6, BASE - 1.4), pt(107.4, BASE), pt(112, BASE)], true));
    out += lines(`M18.7 ${FEET + 0.5}V${BASE - 0.5}M102.8 ${FEET + 0.7}Q105.6 ${FEET + 1.6} 106.2 ${BASE - 1}`, 0.35, PAPER);
    // Outlines: the silhouette heavy, the doors and moldings lighter.
    let rules = '';
    rules += `M17 ${TOP + 1.2}H113M17.5 ${TOP + 5.4}H112.5M17.5 ${TOP + 6.4}H112.5M18 ${TOP + 8.8}H112M${CL} ${FRIEZE}H${CR}`;
    rules += `M${CL} ${DOORS}H${CR}M18 ${WAIST + 1.3}H112M${CL} ${WAIST + 3.8}H${CR}M${CL} ${LOWER}H${CR}M18 ${PLINTH + 2.3}H112`;
    rules += `M${CL + 2} ${DOORS}V${WAIST}M${CR - 2} ${DOORS}V${WAIST}M65 ${DOORS}V${WAIST}M${CL + 2} ${LOWER}V${PLINTH}M${CR - 2} ${LOWER}V${PLINTH}M65 ${LOWER + 11.2}V${PLINTH}`;
    rules += `M${CL + 2} ${LOWER + 9.6}H${CR - 2}M${CL + 2} ${LOWER + 11.2}H${CR - 2}`;
    for (const [a, b] of DRAWERS) rules += poly([pt(a, LOWER + 0.6), pt(b, LOWER + 0.6), pt(b, LOWER + 9.0), pt(a, LOWER + 9.0)], true);
    for (const [a, b] of DOORS_LOW) {
      rules += poly([pt(a + 3, LOWER + 13.6), pt(b - 3, LOWER + 13.6), pt(b - 3, PLINTH - 2.6), pt(a + 3, PLINTH - 2.6)], true);
      rules += poly([pt(a + 5.2, LOWER + 15.8), pt(b - 5.2, LOWER + 15.8), pt(b - 5.2, PLINTH - 4.8), pt(a + 5.2, PLINTH - 4.8)], true);
    }
    out += lines(rules, 0.42);
    for (const [a, b] of PANES) out += solid(pen([pt(a, G0), pt(b, G0), pt(b, G1), pt(a, G1), pt(a, G0)], 0.55, { profile: EVEN, straight: true, min: 0.9, r }));
    const outlineR = [pt(16.5, TOP), pt(113.5, TOP), pt(113.5, TOP + 1.2), pt(113, TOP + 1.2), pt(113, TOP + 5.4), pt(112.5, TOP + 5.4), pt(112.5, TOP + 8.8), pt(111.5, TOP + 8.8), pt(111.5, FRIEZE), pt(CR, FRIEZE), pt(CR, WAIST), pt(112, WAIST), pt(112, LOWER), pt(CR, LOWER), pt(CR, PLINTH), pt(112, PLINTH), pt(112, BASE)];
    const outlineL = [pt(16.5, TOP), pt(16.5, TOP + 1.2), pt(17, TOP + 1.2), pt(17, TOP + 5.4), pt(17.5, TOP + 5.4), pt(17.5, TOP + 8.8), pt(18.5, TOP + 8.8), pt(18.5, FRIEZE), pt(CL, FRIEZE), pt(CL, WAIST), pt(18, WAIST), pt(18, LOWER), pt(CL, LOWER), pt(CL, PLINTH), pt(18, PLINTH), pt(18, BASE)];
    out += solid(pen(outlineR, 1.25, { profile: EVEN, straight: true, min: 0.85, r }) + pen(outlineL, 0.95, { profile: EVEN, straight: true, min: 0.85, r }) + pen([pt(28, FEET), pt(102, FEET)], 0.7, { profile: EVEN, straight: true, r }));
    // The knobs and label-holders of the drawers, and the keyholes.
    let brass = '';
    for (const [a, b] of DRAWERS) {
      const cx = (a + b) / 2;
      brass += `<rect x="${n2(cx - 2.4)}" y="${LOWER + 1.9}" width="4.8" height="2.1" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.35"/>`;
      brass += `<circle cx="${n2(cx)}" cy="${LOWER + 6.4}" r="0.95" fill="${INK.lacquer}"/><circle cx="${n2(cx - 0.3)}" cy="${LOWER + 6.1}" r="0.3" fill="${PAPER}"/>`;
    }
    brass += `<path d="M66.6 90.6a0.7 0.7 0 1 1 0.01 0l0.35 1.9h-0.72z" fill="${INK.lacquer}"/>`;
    brass += `<path d="M66.6 157.6a0.6 0.6 0 1 1 0.01 0l0.3 1.6h-0.6z" fill="${INK.lacquer}"/>`;
    out += brass;
    out += lines(`M16.5 ${TOP + 1.2}C18.6 ${TOP + 2.6} 16.4 ${TOP + 4.6} 17.6 ${TOP + 5.4}M113.5 ${TOP + 1.2}C111.4 ${TOP + 2.6} 113.6 ${TOP + 4.6} 112.4 ${TOP + 5.4}`, 0.4);

    /* ── Everything in it, hollow; the crocodile's feet over the cornice need their paper back. */
    for (const foot of feet) out += `<path d="${blob(foot)}" fill="${PAPER}"/>`;
    out += dottedPath(g.edge, 0.6);
    out += dottedPath(g.fine, 0.4, '0.01 0.95 0.01 1.1 0.01 0.85');

    // The tag, real, on its string.
    out += lines(curve(string), 0.28);
    out += `<circle cx="${n2(tack.x)}" cy="${n2(tack.y - 0.15)}" r="0.42" fill="${INK.lacquer}"/>`;
    out += solid(pen([...tag, tag[0]], 0.45, { profile: EVEN, straight: true, min: 0.7, r }));
    out += `<circle cx="${n2(hole.x)}" cy="${n2(hole.y)}" r="0.42" fill="none" stroke="${INK.lacquer}" stroke-width="0.28"/>`;
    let writing = '';
    for (let k = 0; k < 3; k++) {
      const p0 = TG(-1.4, 1.2 + k * 1.25);
      const p1 = TG(k === 2 ? 0.2 : 1.4, 1.2 + k * 1.25);
      writing += curve([p0, pt((p0.x + p1.x) / 2 + jit(r) * 0.2, (p0.y + p1.y) / 2 - 0.35), p1]);
    }
    out += lines(writing, 0.22);

    /* ── The chair, behind its sitter: a plain side chair seen side on. */
    let chair = '';
    chair += pen([far(pt(frontX, seatY)), far(pt(frontX - 0.4, nearFoot))], 1.3, { profile: EVEN, straight: true, r });
    chair += pen([far(pt(backLeg, seatY)), far(pt(backLeg + 1.4, nearFoot - 0.6))], 1.3, { profile: EVEN, straight: true, r });
    chair += pen([far(pt(backLeg, seatY)), far(stileMid), far(stileTop)], 1.5, { profile: EVEN, r });
    out += solid(chair, INK.lacquer, ' opacity="0.9"');
    chair = '';
    chair += pen([pt(frontX - 2.4, seatY), pt(backLeg + 2.2, seatY)], 2.4, { profile: EVEN, straight: true, r });
    chair += pen([pt(frontX, seatY), pt(frontX - 0.3, seatY + 7), pt(frontX + 0.2, seatY + 14), pt(frontX - 0.4, nearFoot)], 1.9, { profile: (t) => 0.75 + 0.25 * Math.abs(Math.sin(t * Math.PI * 3)), min: 0.6, r });
    chair += pen([pt(backLeg, seatY), pt(backLeg + 1.4, nearFoot - 0.6)], 1.8, { profile: EVEN, straight: true, r });
    chair += pen([pt(backLeg, seatY + 1), stileMid, stileTop], 1.9, { profile: EVEN, r });
    chair += pen([pt(stileTop.x - 1.2, stileTop.y + 0.6), pt(stileTop.x + 2.2, stileTop.y - 0.6)], 2.0, { profile: EVEN, straight: true, r });
    chair += pen([pt(frontX - 0.2, seatY + 15), pt(backLeg + 0.9, seatY + 15)], 1.0, { profile: EVEN, straight: true, r });
    out += solid(chair);

    /* ── The collector, his head bowed over his cupped hands. */
    out += figureBody + head.markup + hands.markup;
    return out;
  },
};

/** Distance to the nearest of some lines, quickly: each segment is filed in the cells it crosses. */
function nearLine(rings: readonly (readonly Pt[])[], cell = 3): (x: number, y: number) => number {
  const buckets = new Map<number, [Pt, Pt][]>();
  const key = (i: number, j: number) => i * 4096 + j;
  for (const ring of rings) {
    for (let k = 1; k < ring.length; k++) {
      const a = ring[k - 1];
      const b = ring[k];
      const i0 = Math.floor(Math.min(a.x, b.x) / cell) - 1;
      const i1 = Math.floor(Math.max(a.x, b.x) / cell) + 1;
      const j0 = Math.floor(Math.min(a.y, b.y) / cell) - 1;
      const j1 = Math.floor(Math.max(a.y, b.y) / cell) + 1;
      for (let i = i0; i <= i1; i++) {
        for (let j = j0; j <= j1; j++) {
          const list = buckets.get(key(i, j));
          if (list) list.push([a, b]);
          else buckets.set(key(i, j), [[a, b]]);
        }
      }
    }
  }
  return (x, y) => {
    const list = buckets.get(key(Math.floor(x / cell), Math.floor(y / cell)));
    if (!list) return 99;
    let d = 99;
    for (const [a, b] of list) d = Math.min(d, segDist(x, y, a, b));
    return d;
  };
}

/** A dotted line: the outline of something that is not there. */
function dottedPath(d: string, w: number, gaps = '0.01 1.2 0.01 1.05 0.01 1.4 0.01 1.15'): string {
  // A dotted line needs no finer drawing than a tenth of a unit.
  const short = d.replace(/(\d\.\d)\d+/g, '$1');
  return d ? `<path d="${short}" fill="none" stroke="${INK.lacquer}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${gaps}"/>` : '';
}

