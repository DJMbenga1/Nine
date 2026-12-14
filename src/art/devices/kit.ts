import { unique } from '../ink';
import { INK } from '../palette';
import { hatch, rand, type Rand } from '../rough';

/**
 * The devices, drawn again as instruments a Victorian maker might have engraved for a catalogue:
 * cut brass and turned wood, printed with one hard shadow, shaded by hatching, a bone glint where the
 * lamp lands. Each is drawn in a 100 × 100 box by a small function of this kit.
 *
 * The parts that move keep their class names, which the stylesheet animates: the astrolabe's
 * `rete` and `alidade` (turning about 50, 56), the carillon's `bell b1`, `bell b2`, `bell b3`, the
 * balance's `beam`, the automaton's `gear heart` and `wind-key`, the prism's `ray r1`, `ray r2`,
 * `ray r3`, and the reckoner's `bead` (with `rest` for the ones at rest, and `--row`).
 */
export interface DeviceKit {
  readonly r: Rand;
  /** A solid part: fill and lacquer outline; it also casts the device's one shadow. */
  part(d: string, fill: string, w?: number): string;
  /** A part laid on another, with no shadow of its own. */
  inlay(d: string, fill: string, w?: number): string;
  /** Hatching clipped to a shape. */
  shade(d: string, angle?: number, gap?: number, opacity?: number): string;
  /** An open stroke, lacquer unless told otherwise. */
  line(d: string, w?: number, ink?: string, opacity?: number): string;
  /** A flat tint, no outline. */
  tone(d: string, ink: string, opacity?: number): string;
  /** A bone highlight. */
  glint(d: string, w?: number): string;
  /** Detail dropped when the device is drawn small (the Codex, 58 px). */
  fine(svg: string): string;
  /** The device's one peculiarity. */
  odd(svg: string): string;
}

export type DeviceDraw = (k: DeviceKit) => string;

export function drawDevice(draw: DeviceDraw, seed: number): string {
  const r = rand(seed);
  const solids: string[] = [];
  let clips = 0;
  const k: DeviceKit = {
    r,
    part(d, fill, w = 1.5) {
      solids.push(d);
      return `<path d="${d}" fill="${fill}" stroke="${INK.lacquer}" stroke-width="${w}" stroke-linejoin="round"/>`;
    },
    inlay(d, fill, w = 1) {
      return `<path d="${d}" fill="${fill}" stroke="${INK.lacquer}" stroke-width="${w}" stroke-linejoin="round"/>`;
    },
    shade(d, angle = 45, gap = 2.2, opacity = 0.5) {
      const id = `§d${clips++}`;
      // The hatching is drawn across the whole box, as it always was, so the seeded hand behind every
      // other stroke moves on just as before; then only what falls over the shape is kept.
      const lines = trimTo(hatch(0, 0, 100, 100, angle, gap, r, 0.25), pathBox(d));
      return `<clipPath id="${id}"><path d="${d}"/></clipPath><path clip-path="url(#${id})" d="${lines}" fill="none" stroke="${INK.lacquer}" stroke-width="0.6" opacity="${opacity}"/>`;
    },
    line(d, w = 1.1, ink = INK.lacquer, opacity = 1) {
      return `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
    },
    tone(d, ink, opacity = 0.35) {
      return `<path d="${d}" fill="${ink}" opacity="${opacity}"/>`;
    },
    glint(d, w = 1.4) {
      return `<path d="${d}" fill="none" stroke="${INK.bone}" stroke-width="${w}" stroke-linecap="round" opacity="0.85"/>`;
    },
    fine(svg) {
      return `<g class="fine">${svg}</g>`;
    },
    odd(svg) {
      return `<g class="odd">${svg}</g>`;
    },
  };
  const body = draw(k);
  return `<path class="device-shadow" d="${solids.join('')}" transform="translate(2.2 3.2)" fill="${INK.lacquer}" opacity="0.5"/>${body}`;
}

export type Box = readonly [number, number, number, number];

/**
 * The box round a path, near enough: every point it names, control points included, and an arc's end
 * widened by its radius. Never smaller than the shape, which is all the hatching needs.
 */
export function pathBox(d: string): Box {
  const tokens = d.match(/[MmLlHhVvCcSsQqTtAaZz]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) ?? [];
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const take = (x: number, y: number, pad = 0) => {
    x0 = Math.min(x0, x - pad);
    y0 = Math.min(y0, y - pad);
    x1 = Math.max(x1, x + pad);
    y1 = Math.max(y1, y + pad);
  };
  const ARITY: Record<string, number> = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };
  let cmd = 'M';
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let i = 0;
  while (i < tokens.length) {
    if (/[a-z]/i.test(tokens[i])) cmd = tokens[i++];
    const lower = cmd.toLowerCase();
    const rel = cmd !== cmd.toUpperCase();
    if (lower === 'z') { cx = sx; cy = sy; continue; }
    const n = ARITY[lower];
    if (n === undefined || i + n > tokens.length) break;
    const v = tokens.slice(i, i + n).map(Number);
    i += n;
    const ox = rel ? cx : 0;
    const oy = rel ? cy : 0;
    if (lower === 'h') { cx = v[0] + ox; take(cx, cy); continue; }
    if (lower === 'v') { cy = v[0] + oy; take(cx, cy); continue; }
    if (lower === 'a') { cx = v[5] + ox; cy = v[6] + oy; take(cx, cy, Math.max(v[0], v[1])); continue; }
    for (let k = 0; k < n; k += 2) take(v[k] + ox, v[k + 1] + oy);
    cx = v[n - 2] + ox;
    cy = v[n - 1] + oy;
    if (lower === 'm') { sx = cx; sy = cy; cmd = rel ? 'l' : 'L'; }
  }
  return Number.isFinite(x0) ? [x0, y0, x1, y1] : [0, 0, 100, 100];
}

/** Hatching (straight runs of M and L) cut down to the parts inside a box, two units to spare. */
export function trimTo(lines: string, box: Box): string {
  const [bx0, by0, bx1, by1] = [box[0] - 2, box[1] - 2, box[2] + 2, box[3] + 2];
  const f = (n: number) => (Math.round(n * 100) / 100).toString();
  let out = '';
  for (const run of lines.split('M').slice(1)) {
    const pts = run.split('L').map((p) => p.trim().split(/[\s,]+/).map(Number));
    let open = false;
    for (let k = 0; k < pts.length - 1; k++) {
      // Liang and Barsky: the part of each little segment that lies in the box.
      const [ax, ay] = pts[k];
      const [qx, qy] = pts[k + 1];
      const dx = qx - ax;
      const dy = qy - ay;
      let t0 = 0;
      let t1 = 1;
      let inside = true;
      for (const [p, q] of [[-dx, ax - bx0], [dx, bx1 - ax], [-dy, ay - by0], [dy, by1 - ay]]) {
        if (p === 0) { if (q < 0) inside = false; continue; }
        const t = q / p;
        if (p < 0) t0 = Math.max(t0, t);
        else t1 = Math.min(t1, t);
      }
      if (!inside || t0 > t1) { open = false; continue; }
      if (!open || t0 > 0) out += `M${f(ax + dx * t0)} ${f(ay + dy * t0)}`;
      out += `L${f(ax + dx * t1)} ${f(ay + dy * t1)}`;
      open = t1 >= 1;
    }
  }
  return out;
}

export function deviceMarkup(inner: string, id: string, className: string): string {
  return unique(`<svg class="${className} inst-${id} device-object" viewBox="0 0 100 100" aria-hidden="true" stroke-linejoin="round">${inner}</svg>`);
}
