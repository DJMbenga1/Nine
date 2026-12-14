/**
 * Seeded, hand-made geometry. Nothing in Ninefold is drawn with a ruler:
 * every line wanders a little, every circle is slightly out of round, and
 * the same seed always wanders the same way, so a stone keeps its own
 * small faults for the whole run.
 */

export type Rand = () => number;

/** Mulberry32. Small, fast, and good enough for wobble. */
export function rand(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Uniform in [-1, 1]. */
export function jit(r: Rand): number {
  return r() * 2 - 1;
}

const f = (n: number) => (Math.round(n * 100) / 100).toString();

export interface Pt { x: number; y: number }

/**
 * A line pulled by hand: low-frequency drift along its length, the ends held
 * close to where they belong so joints still meet.
 */
export function roughLine(x1: number, y1: number, x2: number, y2: number, r: Rand, amp = 0.35, segs = 0): string {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const steps = segs || Math.max(3, Math.round(len / 4));
  const nx = -(y2 - y1) / (len || 1);
  const ny = (x2 - x1) / (len || 1);
  const p1 = r() * Math.PI * 2;
  const p2 = r() * Math.PI * 2;
  const k1 = 0.6 + r() * 0.9;
  const k2 = 1.8 + r() * 1.6;
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const hold = Math.sin(Math.PI * t) ** 0.6;
    const drift = (Math.sin(p1 + t * Math.PI * 2 * k1) * 0.7 + Math.sin(p2 + t * Math.PI * 2 * k2) * 0.3) * amp * hold;
    const end = i === 0 || i === steps ? jit(r) * amp * 0.25 : 0;
    const x = x1 + (x2 - x1) * t + nx * (drift + end);
    const y = y1 + (y2 - y1) * t + ny * (drift + end);
    d += `${i === 0 ? 'M' : 'L'}${f(x)} ${f(y)}`;
  }
  return d;
}

/** A closed outline through the given corners, each corner nudged and each edge bowed slightly. */
export function roughPoly(points: Pt[], r: Rand, amp = 0.4, closed = true): string {
  const moved = points.map((p) => ({ x: p.x + jit(r) * amp, y: p.y + jit(r) * amp }));
  let d = `M${f(moved[0].x)} ${f(moved[0].y)}`;
  const count = closed ? moved.length : moved.length - 1;
  for (let i = 0; i < count; i++) {
    const a = moved[i];
    const b = moved[(i + 1) % moved.length];
    const mx = (a.x + b.x) / 2 + jit(r) * amp * 0.8;
    const my = (a.y + b.y) / 2 + jit(r) * amp * 0.8;
    d += `Q${f(mx)} ${f(my)} ${f(b.x)} ${f(b.y)}`;
  }
  return closed ? `${d}Z` : d;
}

/** A circle that was turned on a lathe by someone who had a long day. */
export function roughCircle(cx: number, cy: number, radius: number, r: Rand, amp = 0.35, n = 0): string {
  const count = n || Math.max(10, Math.round(radius * 1.4));
  const p1 = r() * Math.PI * 2;
  const p2 = r() * Math.PI * 2;
  const pts: Pt[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const rr = radius + (Math.sin(a * 2 + p1) * 0.6 + Math.sin(a * 3 + p2) * 0.4) * amp;
    pts.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr });
  }
  return smoothClosed(pts);
}

/** Part of a circle, from angle a0 to a1 in degrees, clockwise from east. */
export function roughArc(cx: number, cy: number, radius: number, a0: number, a1: number, r: Rand, amp = 0.3): string {
  const span = a1 - a0;
  const steps = Math.max(4, Math.round(Math.abs(span) / 12));
  const p = r() * Math.PI * 2;
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const a = ((a0 + (span * i) / steps) * Math.PI) / 180;
    const rr = radius + Math.sin(a * 2 + p) * amp;
    d += `${i === 0 ? 'M' : 'L'}${f(cx + Math.cos(a) * rr)} ${f(cy + Math.sin(a) * rr)}`;
  }
  return d;
}

/** Catmull-Rom through closed points, as cubic Béziers. */
export function smoothClosed(pts: Pt[]): string {
  const n = pts.length;
  let d = `M${f(pts[0].x)} ${f(pts[0].y)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += `C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2.x)} ${f(p2.y)}`;
  }
  return `${d}Z`;
}

/** Regular polygon corners, starting at angle a0 (degrees). */
export function polygon(cx: number, cy: number, radius: number, sides: number, a0 = -90): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < sides; i++) {
    const a = ((a0 + (360 * i) / sides) * Math.PI) / 180;
    pts.push({ x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius });
  }
  return pts;
}

/**
 * Engraver's hatching: parallel strokes at an angle across a box, each one
 * a slightly different length and pressure. Clip it to a shape.
 */
export function hatch(x: number, y: number, w: number, h: number, angle: number, gap: number, r: Rand, amp = 0.25): string {
  const rad = (angle * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const reach = Math.hypot(w, h) / 2;
  let d = '';
  for (let o = -reach; o <= reach; o += gap * (0.85 + r() * 0.3)) {
    const px = cx - dy * o;
    const py = cy + dx * o;
    const a = reach * (0.92 + r() * 0.1);
    const b = reach * (0.92 + r() * 0.1);
    d += roughLine(px - dx * a, py - dy * a, px + dx * b, py + dy * b, r, amp, 3);
  }
  return d;
}

/** A tally of hand marks, gated in fives. */
export function tally(count: number, x: number, y: number, h: number, r: Rand): string {
  let d = '';
  const gap = h * 0.32;
  let cursor = x;
  for (let i = 0; i < count; i++) {
    const inGroup = i % 5;
    if (inGroup === 4) {
      const start = cursor - gap * 4 - gap * 0.3;
      d += roughLine(start, y + h * 0.75, cursor - gap * 0.2, y + h * 0.2, r, 0.4, 4);
      cursor += gap * 1.6;
    } else {
      const lean = jit(r) * h * 0.08;
      d += roughLine(cursor + lean, y, cursor - lean, y + h, r, 0.3, 3);
      cursor += gap;
    }
  }
  return d;
}

let uid = 0;
/**
 * Unique ids for clip paths and patterns, since many SVGs share one page. They are kept to a
 * namespace of their own, `nf-`, which no id written into the page uses: run together, a prefix and
 * its count in base 36 can spell a word the page already uses ('sc' and 32090 make 'score').
 */
export function nextId(prefix: string): string {
  uid = (uid + 1) % 1e9;
  return `nf-${prefix}-${uid.toString(36)}`;
}
