import { type CodexArt, CX, INK } from './frame';
import { type Pt, type Rand, jit } from '../rough';
import { lines, pt } from '../ink';

/**
 * The night of the Black Sun, as the schools tell it. A temple floor, nine fires on it in an arc,
 * eight burning and the ninth gone out; behind them the night, drawn as a vault of ruled lapis, and
 * in it the sun come up black. The smoke of the ninth fire does not wander off as smoke does: it
 * goes up in steps.
 */

const P = CX.print;
const L = INK.lapis;

/* ── the floor in perspective: plan (X across, Z away from us) to the page ── */
const VX = 280;
const VY = 24;
const DEPTH = 79;
const SPREAD = 200;
const at = (X: number, Z: number): Pt => pt(VX + (SPREAD * X) / Z, VY + DEPTH / Z);
const ZFAR = 1.681;
const ZNEAR = 0.92;
const TILE = 0.15;
const BACK = VY + DEPTH / ZFAR;

/** The nine fires, on an arc that comes forward at its ends; the ninth, at the right, has gone out. */
const FIRES = Array.from({ length: 9 }, (_, i) => {
  const phi = Math.PI - (i * Math.PI) / 8;
  const X = 0.95 * Math.cos(phi);
  const Z = 1.1 + 0.36 * Math.sin(phi);
  return { ...at(X, Z), X, Z, s: 1.36 / Z, lit: i < 8 };
});

/** The floor is seen only where the fires light it: a round of it about each burning fire. */
const POOLS = FIRES.filter((f) => f.lit).map((f, i) => [f.X, f.Z, 0.3 + ((i * 7) % 5) * 0.012] as const);
const lit = (X: number, Z: number) => POOLS.some(([x, z, rad]) => (X - x) ** 2 + (Z - z) ** 2 < rad * rad);

/** The vault of the night, standing on the far edge of the floor, and the sun in it. */
const VAULT = pt(VX, BACK);
const VAULT_R = 64;
const SUN = pt(VX, 30);
const SUN_R = 10;

export const art: CodexArt | null = {
  kind: 'head',
  manner: 'spirit',
  label: 'the night of the black sun: nine fires on a temple floor, the ninth gone out',
  draw: (r) => {
    let out = night(r) + corona(r) + floor(r);
    for (const f of [...FIRES].sort((a, b) => a.y - b.y)) out += brazier(f.x, f.y, f.s, f.lit, r);
    const dead = FIRES[8];
    out += stair(dead.x, dead.y, dead.s, r);
    return tight(out);
  },
};

/* ───────────── the sky ───────────── */

/** How far the corona's rays reach from the sun's middle at an angle: unevenly, longest up and to the left. */
function reach(deg: number): number {
  let v = SUN_R + 7;
  for (const [a, len, w] of [[205, 15, 18], [322, 10, 14], [262, 6, 10], [38, 4, 16], [142, 3, 14]]) {
    const d = Math.abs(((deg - a + 540) % 360) - 180);
    v += len * Math.exp(-((d / w) ** 2));
  }
  return v;
}

/** The bare paper round the sun, where the night is not ruled: round, but not quite. */
function clear(deg: number): number {
  const a = (deg * Math.PI) / 180;
  return SUN_R + 5.6 + 1.6 * Math.cos(a - 3.6) + 0.8 * Math.cos(2 * a + 1.1);
}

/** The night: level lines ruled in lapis across the vault, closer overhead, and stopped short round the sun. */
function night(r: Rand): string {
  const rows = ['', '', ''];
  for (let y = BACK - VAULT_R + 1; y < BACK - 0.4; y += 1.2) {
    const half = Math.sqrt(VAULT_R ** 2 - (BACK - y) ** 2) - 0.7;
    const f = (BACK - y) / VAULT_R;
    const cls = f > 0.62 ? 2 : f > 0.3 ? 1 : 0;
    let run = -1;
    const ragged = r() * 0.8;
    for (let x = VX - half; x <= VX + half + 0.01; x += 0.5) {
      const dx = x - SUN.x;
      const dy = y - SUN.y;
      const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
      const open = Math.hypot(dx, dy) > clear(deg) + ragged;
      const end = x + 0.5 > VX + half + 0.01;
      if (open && run < 0) run = x;
      if ((!open || end) && run >= 0) {
        const e = open ? x : x - 0.5;
        if (e - run > 0.6) rows[cls] += `M${f1(run)} ${f1(y)}H${f1(e)}`;
        run = -1;
      }
    }
  }
  let out = lines(rows[0], 0.3, L) + lines(rows[1], 0.4, L) + lines(rows[2], 0.5, L);
  out += lines(arc(VAULT.x, VAULT.y, VAULT_R, 180, 360), 0.45, P) + lines(arc(VAULT.x, VAULT.y, VAULT_R + 2.4, 180, 360), 0.25, P);
  return out;
}

/** The black sun: a disc of ink, and round it ruled rays, long and short by turns, out to the corona's edge. */
function corona(r: Rand): string {
  let long = '';
  let short = '';
  const n = 72;
  for (let i = 0; i < n; i++) {
    const deg = (i / n) * 360 + jit(r) * 1.2;
    const rad = (deg * Math.PI) / 180;
    const s0 = SUN_R + 1.3;
    const e = i % 2 ? clear(deg) + 0.6 + r() * 1.2 : reach(deg) * (0.9 + r() * 0.12);
    const seg = `M${f1(SUN.x + Math.cos(rad) * s0)} ${f1(SUN.y + Math.sin(rad) * s0)}L${f1(SUN.x + Math.cos(rad) * e)} ${f1(SUN.y + Math.sin(rad) * e)}`;
    if (i % 2) short += seg;
    else long += seg;
  }
  return lines(short, 0.24, P) + lines(long, 0.32, P) + `<circle cx="${SUN.x}" cy="${SUN.y}" r="${SUN_R}" fill="${P}"/>`;
}

/* ───────────── the floor ───────────── */

/** The pavement, seen only where the fires light it: squares ruled toward the eye's point, every other one shaded. */
function floor(r: Rand): string {
  const out = { grid: '', edge: '', tone: '' };
  // A line on the floor, given in plan, kept where it lies in the light. A ruled line stops a little
  // short of the dark, as a burin stops; the shading stops where the light does.
  const rule = (plan: (t: number) => [number, number], n: number, sink: keyof typeof out) => {
    let run = -1;
    for (let k = 0; k <= n + 1; k++) {
      const t = k / n;
      const on = k <= n && lit(...plan(t));
      if (on && run < 0) run = sink === 'tone' ? t : t + (r() * 0.5) / n;
      if (!on && run >= 0) {
        const e = sink === 'tone' ? (k - 1) / n : t - (1 + r() * 0.8) / n;
        if (e - run > (sink === 'tone' ? 0.5 : 2) / n) {
          const p = at(...plan(run));
          const q = at(...plan(e));
          out[sink] += Math.abs(p.y - q.y) < 0.05 ? `M${f1(p.x)} ${f1(p.y)}H${f1(q.x)}` : `M${f1(p.x)} ${f1(p.y)}L${f1(q.x)} ${f1(q.y)}`;
        }
        run = -1;
      }
    }
  };
  const xs: number[] = [];
  for (let k = -12; k <= 11; k++) xs.push((k + 0.5) * TILE);
  const zs: number[] = [];
  for (let z = 1 - TILE; z < ZFAR; z += TILE) zs.push(z);
  for (const x of xs) rule((t) => [x, ZFAR + (ZNEAR - ZFAR) * t], 90, 'grid');
  for (const z of zs) if (z > ZNEAR) rule((t) => [-1.8 + 3.6 * t, z], 240, 'grid');
  rule((t) => [-1.8 + 3.6 * t, ZFAR - 0.001], 240, 'edge');
  // Every other square shaded with three level strokes.
  xs.forEach((x0, i) => {
    zs.forEach((z0, j) => {
      if ((i + j) % 2 || i === xs.length - 1) return;
      for (let k = 0; k < 3; k++) {
        const z = z0 + (TILE * (k + 0.5)) / 3;
        if (z > ZNEAR && z < ZFAR) rule((t) => [x0 + TILE * t, z], 10, 'tone');
      }
    });
  });
  return lines(out.tone, 0.3, P) + lines(out.grid, 0.28, P) + lines(out.edge, 0.45, P);
}

/* ───────────── the fires ───────────── */

/** A fire bowl on a short stem with a knop; if it burns, its flame is gold leaf, drawn over in fine ink. */
function brazier(x: number, y: number, s: number, lit: boolean, r: Rand): string {
  const w = 7 * s;
  const lip = y - 9.6 * s;
  const deep = 4.9 * s;
  const rimY = 1.4 * s;
  const weight = f1(0.5 * s + 0.12);
  let out = `<ellipse cx="${f1(x + 0.9 * s)}" cy="${f1(y + 0.2)}" rx="${f1(6.4 * s)}" ry="${f1(1.25 * s)}" fill="${P}" opacity="0.5"/>`;
  // The foot, the stem and its knop.
  const foot = `M${f1(x - 4.6 * s)} ${f1(y)}C${f1(x - 4.1 * s)} ${f1(y - 2.6 * s)} ${f1(x + 4.1 * s)} ${f1(y - 2.6 * s)} ${f1(x + 4.6 * s)} ${f1(y)}Z`;
  const top = lip + deep - 0.4 * s;
  const stem = `M${f1(x - 0.85 * s)} ${f1(y - 1.9 * s)}V${f1(top)}H${f1(x + 0.85 * s)}V${f1(y - 1.9 * s)}Z`;
  out += `<path d="${foot}${stem}" fill="${INK.bone}" stroke="${P}" stroke-width="${weight}"/>`;
  const knop = y - 4.1 * s;
  out += `<ellipse cx="${f1(x)}" cy="${f1(knop)}" rx="${f1(1.9 * s)}" ry="${f1(0.95 * s)}" fill="${INK.bone}" stroke="${P}" stroke-width="${weight}"/>`;
  // Shade on the side away from the neighbouring fires' light: the right of the stem, foot and knop.
  out += lines(`M${f1(x + 0.4 * s)} ${f1(y - 2.1 * s)}V${f1(knop + 1.1 * s)}M${f1(x + 0.4 * s)} ${f1(knop - 1.1 * s)}V${f1(top + 0.3)}M${f1(x + 1.6 * s)} ${f1(y - 0.5 * s)}Q${f1(x + 3 * s)} ${f1(y - 0.9 * s)} ${f1(x + 3.8 * s)} ${f1(y - 0.2 * s)}M${f1(x + 0.6 * s)} ${f1(knop + 0.5 * s)}Q${f1(x + 1.3 * s)} ${f1(knop + 0.4 * s)} ${f1(x + 1.6 * s)} ${f1(knop)}`, 0.28 * s + 0.06, P);
  // The bowl, and the turn of it shown by a few level arcs on its far side.
  const bowl = `M${f1(x - w)} ${f1(lip)}Q${f1(x - 0.86 * w)} ${f1(lip + deep)} ${f1(x)} ${f1(lip + deep)}Q${f1(x + 0.86 * w)} ${f1(lip + deep)} ${f1(x + w)} ${f1(lip)}Z`;
  out += `<path d="${bowl}" fill="${INK.bone}" stroke="${P}" stroke-width="${f1(0.62 * s + 0.12)}"/>`;
  let turn = '';
  for (const [fy, a0, a1] of [[0.3, 12, 78], [0.52, 18, 84], [0.72, 28, 88]]) {
    const hw = w * Math.sqrt(1 - fy ** 1.6);
    const cy = lip + deep * fy;
    const ry = rimY * (hw / w);
    const p0 = pt(x + Math.cos((a0 * Math.PI) / 180) * hw, cy + Math.sin((a0 * Math.PI) / 180) * ry);
    const p1 = pt(x + Math.cos((a1 * Math.PI) / 180) * hw, cy + Math.sin((a1 * Math.PI) / 180) * ry);
    turn += `M${f1(p0.x)} ${f1(p0.y)}A${f1(hw)} ${f1(ry)} 0 0 1 ${f1(p1.x)} ${f1(p1.y)}`;
  }
  out += lines(turn, 0.26 * s + 0.06, P);
  // The rim, seen from a little above, and the inner edge of its lip.
  out += `<ellipse cx="${f1(x)}" cy="${f1(lip)}" rx="${f1(w)}" ry="${f1(rimY)}" fill="${INK.bone}" stroke="${P}" stroke-width="${weight}"/>`;
  if (lit) return out + flame(x, lip + 0.2 * s, s, r);
  // Gone out: cold ash in the bowl.
  out += `<ellipse cx="${f1(x)}" cy="${f1(lip + 0.1 * s)}" rx="${f1(w - 1 * s)}" ry="${f1(rimY - 0.45 * s)}" fill="${P}" opacity="0.72"/>`;
  return out;
}

/** A flame of three tongues in one shape, its tips sharp, laid in gold leaf with a brass edge, with hairlines over it. */
function flame(x: number, y: number, s: number, r: Rand): string {
  const h = (14.5 + r() * 3) * s;
  const b = 4.3 * s;
  const lean = jit(r) * 1.3 * s;
  const lt = pt(x - 0.62 * b - 0.6 * s, y - 0.6 * h + jit(r) * 0.6 * s);
  const rt = pt(x + 0.66 * b + 0.6 * s, y - 0.54 * h + jit(r) * 0.6 * s);
  const tip = pt(x + lean, y - h);
  const vl = pt(x - 0.28 * b, y - 0.4 * h);
  const vr = pt(x + 0.3 * b, y - 0.36 * h);
  const q = (cx: number, cy: number, p: Pt) => `Q${f1(cx)} ${f1(cy)} ${f1(p.x)} ${f1(p.y)}`;
  const d =
    `M${f1(x - b)} ${f1(y)}` +
    q(x - 1.12 * b, y - 0.36 * h, lt) +
    q(x - 0.5 * b, y - 0.44 * h, vl) +
    q(x - 0.3 * b + lean * 0.2, y - 0.78 * h, tip) +
    q(x + 0.32 * b + lean * 0.2, y - 0.7 * h, vr) +
    q(x + 0.52 * b, y - 0.42 * h, rt) +
    q(x + 1.12 * b, y - 0.34 * h, pt(x + b, y)) +
    q(x, y + 1.4 * s, pt(x - b, y)) +
    'Z';
  let out = `<path d="${d}" fill="${INK.gilt}" stroke="${INK.brass}" stroke-width="${f1(0.34 * s + 0.1)}" stroke-linejoin="round"/>`;
  // A vein up the middle tongue, and one into each smaller tongue.
  const veins =
    `M${f1(x + 0.1 * s)} ${f1(y - 0.8 * s)}Q${f1(x - 0.25 * b + lean * 0.3)} ${f1(y - 0.55 * h)} ${f1(x + lean * 0.8)} ${f1(y - 0.86 * h)}` +
    `M${f1(x - 0.35 * b)} ${f1(y - 0.9 * s)}Q${f1(x - 0.65 * b)} ${f1(y - 0.3 * h)} ${f1(lt.x + 0.5 * s)} ${f1(lt.y + 1.6 * s)}` +
    `M${f1(x + 0.38 * b)} ${f1(y - 0.9 * s)}Q${f1(x + 0.66 * b)} ${f1(y - 0.28 * h)} ${f1(rt.x - 0.5 * s)} ${f1(rt.y + 1.6 * s)}`;
  out += lines(veins, 0.2 * s + 0.06, P);
  return out;
}

/** The peculiar part: the dead fire's smoke goes up, not as smoke goes, but by steps. */
function stair(x: number, y: number, s: number, r: Rand): string {
  const lip = y - 9.6 * s;
  // A short thread first, wandering as smoke should.
  const thread: Pt[] = [];
  for (let k = 0; k <= 8; k++) thread.push(pt(x + 0.4 * s + Math.sin(k * 0.95) * 1.1 * s, lip - 1 - k * 1.25 * s));
  let d = thread.map((p, i) => `${i ? 'L' : 'M'}${f1(p.x)} ${f1(p.y)}`).join('');
  let p = thread[thread.length - 1];
  // Then the steps, tread and riser, each a little smaller than the one below it.
  let tread = 5.6 * s;
  let rise = 4.4 * s;
  const steps: string[] = [];
  for (let k = 0; k < 8; k++) {
    const q = pt(p.x + tread, p.y + jit(r) * 0.12);
    const u = pt(q.x + jit(r) * 0.12, q.y - rise);
    steps.push(`M${f1(p.x)} ${f1(p.y)}L${f1(q.x)} ${f1(q.y)}L${f1(u.x)} ${f1(u.y)}`);
    p = u;
    tread *= 0.92;
    rise *= 0.92;
  }
  let out = lines(d, 0.42, P);
  steps.forEach((st, k) => {
    out += lines(st, Math.max(0.22, 0.42 - k * 0.025), P, k > 4 ? ` opacity="${f1(1 - (k - 4) * 0.2)}"` : '');
  });
  d = '';
  return out + d;
}

/* ───────────── small things ───────────── */

function arc(x: number, y: number, rad: number, a0: number, a1: number): string {
  const p = (a: number) => `${f1(x + Math.cos((a * Math.PI) / 180) * rad)} ${f1(y + Math.sin((a * Math.PI) / 180) * rad)}`;
  return `M${p(a0)}A${f1(rad)} ${f1(rad)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${p(a1)}`;
}

const f1 = (n: number) => (Math.round(n * 10) / 10).toString();

function tight(markup: string): string {
  return markup.replace(/ d="([^"]*)"/g, (_, d: string) => ` d="${d.replace(/-?\d*\.\d+/g, (v) => f1(parseFloat(v)))}"`);
}
