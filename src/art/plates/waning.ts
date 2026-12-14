import { INK } from '../palette';
import { jit, rand, type Pt, type Rand } from '../rough';
import { EVEN, SWELL, TAPER, curve, dots, inPoly, lines, n1, n2, noise2, pen, poly, pt, ribbon, rowsBetween, smooth, solid, spline, toneLines, toneRows } from '../ink';
import { posed, rock, star, sub, tuft } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Waning Moon. A calm sea at night, drawn as if for a treatise. The moon crosses the sky seven
 * times, numbered, each time smaller, lower and less of it lit; the swell below beats time with it,
 * every wave half the height of the one before, until the water at the jetty is flat, and a dotted
 * curve shows how it was done. Even the colour on the sea gives out before it gets there. A listener
 * at the end of the jetty has brought an ear trumpet for the sea and is pointing it at the land. The
 * last moon, the smallest, has a face, and it is looking back at the first.
 */

const HORIZON = 146;
/** The still-water line of the near swell. */
const SEA = 194;
const PAPER = INK.bone;

/* ── The swell: a harmonic wave whose height halves with every wavelength. ── */
const X0 = 36;
const LAMBDA = 44;
const A0 = 12.5;
const amp = (x: number) => A0 * 0.5 ** (Math.max(0, x - X0) / LAMBDA) * (1 - smooth(118, 150, x));
const phase = (x: number) => (2 * Math.PI * (x - X0)) / LAMBDA;
/** A wave's shape: crests a little sharper than its troughs are deep. */
const shape = (x: number) => Math.cos(phase(x)) + 0.22 * Math.cos(2 * phase(x));
const surface = (x: number) => SEA - amp(x) * shape(x);
/** A line of water `d` below the surface: the swell's motion dies away with depth. */
const under = (x: number, d: number) => SEA + d - amp(x) * shape(x) * Math.exp(-d / 34);
const crestLine = (x: number) => SEA - amp(x) * 1.22;
const troughLine = (x: number) => SEA + amp(x) * 0.78;

/* ── The moons: seven, waning, each smaller and lower than the last. ── */
interface Moon { x: number; y: number; r: number; lit: number; halo: number }
const MOONS: Moon[] = Array.from({ length: 7 }, (_, i) => {
  const r = 12 * 0.84 ** i;
  return { x: 36 + 22 * i, y: HORIZON - 92 * 0.8 ** i, r, lit: 1 - i * 0.125, halo: r * 1.45 + 1.8 };
});
/** Where the lit part of a waning moon ends, at height v from its middle: it is lit on the left. */
const terminator = (m: Moon, v: number) => -(1 - 2 * m.lit) * Math.sqrt(Math.max(0, m.r * m.r - v * v));

/** The numerals under the moons, small and smaller; the sky is left bare behind each. */
const LABELS = MOONS.map((m, i) => {
  const text = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i];
  const size = 4.4 - i * 0.24;
  const y = m.y + m.halo + size * 0.55;
  const w = size * 0.42 * text.length + 1.2;
  return { x: m.x, y, size, text, box: [m.x - w / 2, y - size * 0.8, m.x + w / 2, y + size * 0.15] as const };
});

const STARS: [number, number, number][] = [[112, 29, 1.3], [134, 40, 0.9], [158, 27, 1.5], [177, 43, 1.0], [150, 60, 0.9], [173, 80, 1.2], [126, 66, 0.8], [94, 42, 0.9], [82, 26, 1.1], [181, 104, 0.8], [104, 64, 0.7], [62, 28, 0.8], [168, 96, 0.6]];

/* ── The land at the right, and the jetty out from it. ── */
const RIDGE: Pt[] = [pt(149, SEA + 0.4), pt(152.5, 189), pt(156.5, 181.5), pt(161.5, 173), pt(167, 164.5), pt(173, 157), pt(179, 150.5), pt(184, 146.5), pt(IMG_R + 2, 144.5)];
const LAND: Pt[] = [...spline(RIDGE, 4), pt(IMG_R + 2, SEA + 0.4)];
const inLand = inPoly(LAND);
/** The height of the land's brow at x. */
const landTop = (x: number) => {
  for (let i = 1; i < LAND.length - 1; i++) if (LAND[i].x >= x) { const a = LAND[i - 1]; const b = LAND[i]; return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x || 1); }
  return LAND[LAND.length - 2].y;
};
const DECK = 177;
const JETTY_END = 124;
const PILES = [125.5, 136.5, 147.5, 158.5];
const WHO = { x: 133, h: 46, lean: 6 };

/**
 * Path data at one decimal: on a plate this size the last hundredth of a unit is past what any eye
 * can find, and it is a third of the page. The `h0.01` of a stippled dot is left as it is.
 */
const tight = (d: string) => d.replace(/(h)?(-?\d*\.\d+)/g, (m, h: string | undefined) => (h ? m : n1(Number(m))));
/** The same, for every `d` in a piece of markup. */
const tightAll = (markup: string) => markup.replace(/ d="([^"]*)"/g, (_, d: string) => ` d="${tight(d)}"`);

/**
 * A moon's rim: a closed ribbon, fine on the side the light comes from (the left) and heavier on the
 * side turned away, as an engraver cuts a round thing.
 */
function limb(cx: number, cy: number, radius: number, width: number, r: Rand, from = 0, to = 360): string {
  const n = Math.max(10, Math.round(((to - from) / 360) * 44));
  const pts: Pt[] = [];
  const ws: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    pts.push(pt(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius));
    ws.push(width * (0.5 + 0.5 * (1 + Math.cos(a)) / 2) * (0.92 + r() * 0.16));
  }
  return tight(ribbon(pts, ws));
}

export const plate: PlateDef | null = {
  accent: 'lapis',
  note: { x: IMG.x + 3, y: IMG_B + 14, rotate: -1 },
  draftNote: '~~More.~~ Half, and half of that.',
  draw(r: Rand, accent: string) {
    let out = '';

    // ── The colour first, under the ink, laid from the left in flat washes one over another, each
    // stopping a little sooner than the last where the brush ran dry; none of them reaches the jetty.
    const brush = rand(41_207);
    const dry = (top: readonly Pt[], xEnd: number, alpha: number) => {
      const edge = top.filter((p) => p.x <= xEnd);
      const last = edge[edge.length - 1];
      let d = poly(edge);
      // The stroke tails off down and to the left, the way a loaded brush drawn across gives out.
      const sway = brush() * 6;
      const lean = (y: number) => xEnd - 1 - (y - last.y) * 0.16 + Math.sin(y / 6.5 + sway) * 1.8;
      for (let y = last.y + 2; y < IMG_B + 2; y += 1.6 + brush() * 2.4) d += `L${n2(lean(y) + jit(brush) * 3.2)} ${n2(y)}`;
      return `<path d="${d}L${n2(lean(IMG_B + 2))} ${IMG_B + 2}L${IMG.x - 2} ${IMG_B + 2}Z" fill="${accent}" opacity="${alpha}"/>`;
    };
    const farTop: Pt[] = [];
    for (let x = IMG.x - 2; x <= 156; x += 6) farTop.push(pt(x, HORIZON - 0.3 + jit(r) * 0.35));
    const farLine = spline(farTop, 3);
    for (const [xEnd, alpha] of [[148, 0.1], [116, 0.1], [78, 0.12]] as const) out += dry(farLine, xEnd, alpha);
    const swellTop: Pt[] = [];
    for (let x = IMG.x - 2; x <= 154; x += 2) swellTop.push(pt(x, surface(x) - 0.9 + jit(r) * 0.3));
    for (const [xEnd, alpha] of [[146, 0.16], [122, 0.18], [96, 0.2], [64, 0.26]] as const) out += dry(swellTop, xEnd, alpha);

    // ── The sky: level lines, dark overhead, pale toward the sea, lightened about the first moon and
    // darker where the moons have gone small; bare round each moon, its numeral and every star.
    const m0 = MOONS[0];
    const skyTone = (x: number, y: number) => {
      if (y > HORIZON - 0.5 || inLand(x, y)) return 0;
      let v = 0.21 + 0.36 * (1 - smooth(IMG.y + 4, HORIZON - 8, y)) + 0.13 * smooth(60, IMG_R, x) * (1 - smooth(100, HORIZON, y));
      v *= 0.36 + 0.64 * smooth(m0.r + 5, 72, Math.hypot(x - m0.x, y - m0.y));
      for (const m of MOONS) {
        const d = Math.hypot(x - m.x, y - m.y);
        if (d < m.halo + 3) v *= smooth(m.halo, m.halo + 3, d);
      }
      for (const l of LABELS) if (x > l.box[0] && x < l.box[2] && y > l.box[1] && y < l.box[3]) return 0;
      for (const [sx, sy, s] of STARS) if (Math.hypot(x - sx, y - sy) < s + 1.2) return 0;
      return v;
    };
    out += toneRows(rowsBetween(IMG.y + 0.8, HORIZON - 0.8, 1.2, 2.0, sub(r)), IMG.x - 1, IMG_R + 1, skyTone, { r: sub(r), step: 0.7, min: 0.13 });

    // ── The sea, in level lines from the horizon to the foot of the plate. Behind the swell they are
    // even, a little darker than the sky at the horizon; in the swell they shade the faces turned from
    // the moon, leave each crest bare and break into glints under the first moon; under the jetty they
    // carry the reflections. Each line stops short of the swell's edge.
    const glint = noise2(Math.floor(r() * 1e6), 1.1);
    const flicker = noise2(Math.floor(r() * 1e6), 2.2);
    const reflect = (x: number, y: number) => {
      // The land, the piles and the deck, upside down in the still water.
      const my = 2 * SEA - y;
      const wob = Math.sin(y * 1.9) * 0.5;
      if (inLand(x + wob, my)) return 0.66 * (1 - 0.35 * smooth(SEA, IMG_B, y));
      for (const px of PILES) if (Math.abs(x - px + wob) < 1.2 && my > DECK) return 0.66 * (1 - smooth(SEA, SEA + 22, y));
      if (x + wob > JETTY_END && x + wob < 160 && my > DECK - 0.4 && my < DECK + 2.4) return 0.62;
      return 0;
    };
    const rag = noise2(Math.floor(r() * 1e6), 0.9);
    const mottle = noise2(Math.floor(r() * 1e6), 11);
    const seaTone = (x: number, y: number) => {
      if (y < HORIZON + 0.3 || inLand(x, y)) return 0;
      const s = surface(x);
      const a = amp(x) / A0;
      const dd = y - s;
      if (Math.abs(dd) < 0.95 * smooth(0.015, 0.08, a)) return 0;
      // The first moon stands high, so its light lies on the near water, not out at the horizon:
      // short bright breaks scattered across the swell below it, ragged at the edges.
      const gw = (2 + smooth(SEA - 16, IMG_B, y) * 20) * (0.7 + 0.6 * rag(y * 2.3, 3));
      const dg = Math.abs(x - m0.x - 2 + Math.sin(y * 0.8) * 0.3) / gw;
      const road = (1 - smooth(0.5, 1.05, dg)) * smooth(SEA - 16, SEA - 4, y);
      const dash = glint(x * 0.3, y * 3.4) > 0.47 ? 0.5 : 0;
      if (dd < 0) {
        // Behind the swell: even, darker than the sky at the horizon, paler just behind each crest.
        let v = (0.33 - 0.06 * smooth(HORIZON, SEA - 14, y) - 0.08 * smooth(-9, -1, dd) * smooth(0.05, 0.3, a)) * (0.88 + 0.24 * mottle(x, y * 3));
        const e = Math.abs(y - crestLine(x));
        if (x < 152 && e < 1.25) v *= 0.1 + 0.9 * smooth(0.45, 1.25, e);
        return v;
      }
      // In the swell: dark on the faces turned from the moon and in the shadow each crest throws
      // down its far side; bare along each crest; glints on the faces turned toward the moon.
      const slope = (surface(x + 0.4) - surface(x - 0.4)) / 0.8;
      const near = Math.exp(-dd / 10);
      const swell = smooth(0.02, 0.22, a);
      const lee = smooth(0.1, 0.25, ((phase(x) / (2 * Math.PI)) % 1 + 1) % 1) * (1 - smooth(0.32, 0.5, ((phase(x) / (2 * Math.PI)) % 1 + 1) % 1));
      let v = 0.24 + 0.1 * smooth(SEA, IMG_B, y) + swell * near * (0.14 + 0.42 * Math.max(-1, Math.min(1, slope / 0.85)) + 0.22 * lee);
      v *= 1 - (1 - smooth(0.9, 3.4, dd)) * smooth(0.4, 1.05, shape(x)) * smooth(0.05, 0.3, a);
      if (slope < -0.12 && dd < 7 && flicker(x * 0.6, y * 2.4) > 0.6) v *= 0.1;
      v = v * (1 - road * 0.88) + road * 0.88 * dash * (0.7 + 0.3 * near);
      return Math.max(v, reflect(x, y));
    };
    out += toneRows(rowsBetween(HORIZON + 0.6, IMG_B + 1, 0.85, 2.35, sub(r), 1.15), IMG.x - 1, IMG_R + 1, seaTone, { r: sub(r), step: 0.6, min: 0.13, wave: 0.1 });

    // A few wavelets on the far water: thick and tall where the swell is high, fewer and flatter
    // toward the jetty, and none at all by the time they get there.
    let ripples = '';
    const wr = sub(r);
    for (let y = HORIZON + 3.2; y < SEA - 5; y += 2.4 + (y - HORIZON) * 0.06) {
      const t = (y - HORIZON) / (SEA - HORIZON);
      let x = IMG.x + wr() * 8;
      while (x < 146) {
        const live = 1 - smooth(16, 126, x);
        const w = (1 + 2.8 * t) * (0.45 + 0.55 * live);
        if (wr() < 0.6 * live && y < surface(x) - 2.6 && y < surface(x + w) - 2.6) ripples += `M${n1(x)} ${n1(y + 0.3)}q${n1(w * 0.5)} ${n1(-w * 0.36 * (0.4 + 0.6 * live))} ${n1(w)} 0`;
        x += w * (2 + wr() * 3);
      }
    }
    out += lines(ripples, 0.3);

    // The surface of the swell, cut heavy where the wave is tall and lifted to nothing where it has
    // died away.
    const prof: Pt[] = [];
    const widths: number[] = [];
    for (let x = IMG.x - 1; x <= 150; x += 1.4) {
      const a = amp(x) / A0;
      const slope = (surface(x + 0.4) - surface(x - 0.4)) / 0.8;
      prof.push(pt(x, surface(x)));
      widths.push(Math.max(0, (0.2 + 0.95 * a ** 0.6) * (0.75 + 0.35 * Math.max(-1, Math.min(1, slope / 1.2))) * smooth(0.005, 0.1, a)));
    }
    out += solid(tight(ribbon(prof, widths)));

    // The form of each wave: a few strokes down its shaded face, following the water into the trough.
    let form = '';
    for (let k = 0; k < 3; k++) {
      const xc = X0 + k * LAMBDA;
      const a = amp(xc) / A0;
      if (a < 0.3) continue;
      [1.5, 3.2, 5.1].forEach((d0, j) => {
        const d = d0 * (0.55 + 0.45 * a);
        const x0 = xc + LAMBDA * (0.035 + j * 0.035);
        const x1 = xc + LAMBDA * (0.3 - j * 0.045);
        const pts: Pt[] = [];
        for (let x = x0; x <= x1; x += 2.4) pts.push(pt(x, under(x, d)));
        form += pen(pts, (0.42 + 0.4 * a) * (1 - j * 0.22), { profile: SWELL, min: 0.05, steps: 3, r: sub(r) });
      });
    }
    out += solid(tight(form));

    // The measure of it: the dotted curve through the crests and the one through the troughs.
    // Neither is drawn across a pile of the jetty.
    const env = (f: (x: number) => number) => {
      let d = '';
      let run: Pt[] = [];
      for (let x = IMG.x - 1; x <= 152; x += 1.5) {
        if (PILES.some((px) => Math.abs(x - px) < 1.9)) { d += curve(run); run = []; continue; }
        run.push(pt(x, f(x)));
      }
      return d + curve(run);
    };
    out += lines(env(crestLine), 0.5, INK.lacquer, ' stroke-dasharray="0.01 1.6"');
    out += lines(env(troughLine), 0.55, PAPER, ' stroke-dasharray="0.01 1.6"');

    // ── The moons.
    MOONS.forEach((m, i) => {
      const R = m.r;
      const box: [number, number, number, number] = [m.x - R - 1, m.y - R - 1, 2 * R + 2, 2 * R + 2];
      if (i === 6) { out += faceMoon(m, sub(r)); return; }
      const dark = (x: number, y: number) => {
        const u = x - m.x;
        const v = y - m.y;
        return u * u + v * v <= R * R && u >= terminator(m, v);
      };
      if (m.lit < 1) out += toneLines(box, 0, 0.62, (x, y) => (dark(x, y) ? 0.74 : 0), { r: sub(r), wave: 0.05 });
      // The seas on its face, stippled, where the light reaches them.
      const mr = sub(r);
      let st = '';
      for (const [u, v, rx, ry] of MARIA) {
        const count = Math.round(Math.PI * rx * ry * R * R * 1.9);
        for (let k = 0; k < count; k++) {
          const a = mr() * Math.PI * 2;
          const s = mr() ** 0.8;
          const x = m.x + (u + Math.cos(a) * rx * s) * R;
          const y = m.y + (v + Math.sin(a) * ry * s) * R;
          if (!dark(x, y) && Math.hypot(x - m.x, y - m.y) < R - 0.5) st += `M${n1(x)} ${n1(y)}h0.01`;
        }
      }
      out += dots(st, 0.3, INK.lacquer, ' opacity="0.8"');
      out += solid(limb(m.x, m.y, R, 0.45 + R * 0.055, sub(r)));
    });
    // Their numerals.
    for (const l of LABELS) out += `<text x="${n2(l.x)}" y="${n2(l.y)}" text-anchor="middle" font-family="IM Fell English, serif" font-size="${n2(l.size)}" fill="${INK.lacquer}">${l.text}</text>`;
    // The stars, thicker where the moons have gone small and give less light.
    for (const [sx, sy, s] of STARS) out += star(sx, sy, s, sub(r), 4);

    // ── The land: a dark headland, its brow catching the moon, rough grass along it, its foot in
    // shadow and rocks at the water.
    const soil = noise2(Math.floor(r() * 1e6), 5);
    const landTone = (x: number, y: number) => {
      if (!inLand(x, y)) return 0;
      const below = y - landTop(x);
      return (0.42 + 0.3 * smooth(0.5, 8, below) + 0.12 * smooth(160, 186, x)) * (0.82 + 0.36 * soil(x, y));
    };
    out += toneLines([146, 140, 42, SEA - 138], 152, 0.85, landTone, { r: sub(r), wave: 0.18 });
    // The shadowed foot and the far side, crossed again.
    out += toneLines([146, 150, 42, SEA - 148], 118, 1.15, (x, y) => (inLand(x, y) ? Math.max(0, smooth(SEA - 14, SEA, y) * 0.55 + smooth(172, 188, x) * 0.4 - 0.12) * smooth(2, 8, y - landTop(x)) : 0), { r: sub(r), wave: 0.2 });
    out += solid(tight(pen(RIDGE, 1.05, { profile: EVEN, min: 0.45, steps: 3, r: sub(r) })));
    out += lines(curve(RIDGE.slice(1, 8).map((p) => pt(p.x + 0.55, p.y + 1.1))), 0.3, PAPER, ' opacity="0.9"');
    for (const [gx, s] of [[155, 2.6], [160, 3.4], [166, 4], [171.5, 3.2], [176, 4.4], [181, 3.6], [185.5, 4.6]] as const) out += tuft(gx, landTop(gx) + 0.5, s, sub(r));
    out += rock(151.5, SEA - 0.5, 2.6, 1.6, sub(r)) + rock(156, SEA - 0.9, 2.1, 1.3, sub(r)) + rock(160.2, SEA - 1.3, 1.6, 1.1, sub(r));

    // ── The jetty: piles into the water, braced, and a deck of planks.
    let piles = '';
    let braces = '';
    PILES.forEach((px, i) => {
      const top = DECK + 1;
      const foot = SEA + 0.6;
      piles += pen([pt(px - 0.2, top), pt(px + 0.1, foot)], 2.1, { profile: EVEN, min: 0.85, straight: true, r: sub(r) });
      if (i < PILES.length - 1) {
        const qx = PILES[i + 1];
        braces += `M${n2(px + 0.9)} ${n2(top + 1.2)}L${n2(qx - 0.9)} ${n2(foot - 3.5)}M${n2(qx - 0.9)} ${n2(top + 1.2)}L${n2(px + 0.9)} ${n2(foot - 3.5)}`;
      }
    });
    out += lines(braces, 0.55);
    out += solid(piles);
    // Rings of disturbed water at each pile's foot.
    let rings = '';
    for (const px of PILES) rings += curve([pt(px - 3, SEA + 0.4), pt(px, SEA + 1.1), pt(px + 3.2, SEA + 0.3)]);
    out += lines(rings, 0.4);
    // The deck: its edge dark, its top a thin strip of planks catching the light.
    out += solid(pen([pt(JETTY_END, DECK + 0.9), pt(162, DECK + 0.9)], 2.2, { profile: EVEN, min: 0.9, straight: true, r: sub(r) }));
    out += lines(`M${JETTY_END} ${n2(DECK - 0.5)}L161 ${n2(DECK - 0.6)}`, 0.4);
    let planks = '';
    for (let x = JETTY_END + 2.2; x < 160; x += 2.6 + r() * 0.8) planks += `M${n2(x)} ${n2(DECK - 0.5)}l-0.3 0.5`;
    out += lines(planks, 0.3);

    // ── The listener: leaning out toward the sea on his stick, an ear trumpet at his ear, and the
    // trumpet pointed back at the land.
    const h = WHO.h;
    const spec = { x: WHO.x, y: DECK - 0.3, h, face: -1 as const, lean: WHO.lean, hat: 'top' as const, light: -1 as const, beard: true };
    const head = posed(spec, rand(7)).head;
    const hr = h * 0.052;
    // Where the figure's near shoulder is, leaning with the body from the hip (as `posed` places it).
    const bodyAt = (lx: number, ly: number) => {
      const t = (WHO.lean * Math.PI) / 180;
      const ox = lx;
      const oy = ly + 0.47;
      return pt(WHO.x - (ox * Math.cos(t) + oy * Math.sin(t)) * h, spec.y + (-0.47 - ox * Math.sin(t) + oy * Math.cos(t)) * h);
    };
    const shoulder = bodyAt(0.04, -0.775);
    const farShoulder = bodyAt(-0.045, -0.78);
    const rel = (p: Pt, from: Pt) => pt(-(p.x - from.x) / h, (p.y - from.y) / h);
    const ear = pt(head.x + hr * 0.38, head.y + hr * 0.12);
    const bell = pt(ear.x + 12.5, ear.y + 3.4);
    const grip = pt(ear.x + 5.4, ear.y + 1.7);
    const stickTop = pt(WHO.x - 6.2, DECK - 0.35 * h);
    const stickFoot = pt(JETTY_END + 1.8, DECK - 0.2);
    out += solid(pen([stickTop, stickFoot], 0.75, { profile: EVEN, min: 0.8, straight: true, r: sub(r) }));
    out += solid(pen([pt(WHO.x + 0.6, DECK - 0.5), pt(WHO.x + 5, DECK - 0.45), pt(WHO.x + 10.5, DECK - 0.4)], 1.0, { profile: TAPER, min: 0.1, r: sub(r) }));
    const who = posed({ ...spec, near: [rel(pt(grip.x - 0.6, grip.y + 8.8), shoulder), rel(grip, shoulder)], far: [rel(pt(farShoulder.x - 2.6, farShoulder.y + 7.4), farShoulder), rel(pt(stickTop.x + 0.4, stickTop.y + 0.6), farShoulder)] }, sub(r));
    out += who.markup;
    out += trumpet(ear, bell, sub(r));
    // His hand on the trumpet, over it.
    const ang = (Math.atan2(bell.y - ear.y, bell.x - ear.x) * 180) / Math.PI;
    out += `<ellipse cx="${n2(grip.x)}" cy="${n2(grip.y + 0.35)}" rx="${n2(h * 0.026)}" ry="${n2(h * 0.019)}" transform="rotate(${n2(ang + 70)} ${n2(grip.x)} ${n2(grip.y + 0.35)})" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.4"/>`;

    return tightAll(out);
  },
};

/** The seas of the moon, in units of its radius, as they lie on the full face. */
const MARIA: [number, number, number, number][] = [
  [-0.32, -0.36, 0.3, 0.2], // the Sea of Rains
  [-0.58, 0.06, 0.22, 0.4], // the Ocean of Storms
  [0.2, -0.4, 0.17, 0.15], // Serenity
  [0.33, -0.06, 0.22, 0.18], // Tranquillity
  [0.7, -0.3, 0.1, 0.09], // Crises
  [0.55, 0.3, 0.13, 0.17], // Fertility
  [-0.12, 0.42, 0.18, 0.13], // Clouds
];

/**
 * The seventh moon: a crescent lit on the left like the others, except that its lit edge is a face in
 * profile, turned to look back up the sky at the first.
 */
function faceMoon(m: Moon, r: Rand): string {
  const R = m.r;
  const turn = (22 * Math.PI) / 180; // the face lifted toward the first moon
  const P = (u: number, v: number) => pt(m.x + (u * Math.cos(turn) - v * Math.sin(turn)) * R, m.y + (u * Math.sin(turn) + v * Math.cos(turn)) * R);
  const profile: [number, number][] = [
    [0.06, -1.0], [-0.42, -0.91], [-0.74, -0.68], [-0.93, -0.44], [-0.98, -0.36], [-0.9, -0.27], [-0.99, -0.16], [-1.36, 0.04],
    [-1.03, 0.14], [-1.07, 0.24], [-0.97, 0.3], [-1.04, 0.37], [-0.95, 0.47], [-0.99, 0.6], [-0.78, 0.7], [-0.5, 0.87], [0.06, 1.0],
  ];
  const face = profile.map(([u, v]) => P(u, v));
  const term: Pt[] = [];
  for (let k = 0; k <= 12; k++) {
    const v = 1 - (2 * k) / 12;
    term.push(P(-0.5 * Math.sqrt(Math.max(0, 1 - v * v)), v));
  }
  const lit = [...face, ...term.slice(1)];
  const inLit = inPoly(lit);
  const inDisc = (x: number, y: number) => Math.hypot(x - m.x, y - m.y) <= R - 0.3;
  let out = '';
  out += toneLines([m.x - R - 1, m.y - R - 1, 2 * R + 2, 2 * R + 2], 0, 0.55, (x, y) => (inDisc(x, y) && !inLit(x, y) ? 0.74 : 0), { r, wave: 0.04 });
  out += `<path d="${poly(lit, true)}" fill="${PAPER}"/>`;
  out += solid(tight(pen(face, 0.5, { profile: EVEN, min: 0.6, steps: 3, r })));
  out += solid(limb(m.x, m.y, R, 0.6, r, -96, 96));
  // An eye, looking up the sky; a brow; the line of the mouth.
  const eye = P(-0.66, -0.2);
  out += solid(pen([P(-0.8, -0.18), P(-0.68, -0.25), P(-0.56, -0.19)], 0.32, { profile: SWELL, min: 0.4, r }));
  out += `<circle cx="${n2(eye.x - 0.25)}" cy="${n2(eye.y - 0.1)}" r="0.24" fill="${INK.lacquer}"/>`;
  out += lines(curve([P(-0.86, -0.36), P(-0.7, -0.4), P(-0.55, -0.35)]), 0.25);
  out += lines(curve([P(-0.97, 0.3), P(-0.88, 0.32)]), 0.22);
  return out;
}

/** An ear trumpet: a slim tube from the ear, a long cone, and a bell that flares wide at its mouth. */
function trumpet(ear: Pt, bell: Pt, r: Rand): string {
  const dx = bell.x - ear.x;
  const dy = bell.y - ear.y;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const at = (t: number, side: number) => {
    const half = 0.28 + 0.55 * t + 0.6 * smooth(0.72, 1, t) + 1.4 * t ** 9;
    const sag = Math.sin(Math.PI * t) * 0.55 - 0.5 * (1 - t) ** 6;
    return pt(ear.x + ux * len * t - uy * (half * side + sag), ear.y + uy * len * t + ux * (half * side + sag));
  };
  const top: Pt[] = [];
  const bot: Pt[] = [];
  for (let k = 0; k <= 16; k++) {
    top.push(at(k / 16, -1));
    bot.push(at(k / 16, 1));
  }
  let out = solid(poly([...top, ...[...bot].reverse()], true));
  // A thread of light along its upper side, a ring where the tube meets the cone, the bell's rim.
  out += lines(curve(top.slice(3, 15).map((p) => pt(p.x - uy * 0.32, p.y + ux * 0.32))), 0.24, PAPER, ' opacity="0.9"');
  const ring = (t: number) => `M${n2(at(t, -1).x)} ${n2(at(t, -1).y)}L${n2(at(t, 1).x)} ${n2(at(t, 1).y)}`;
  out += lines(ring(0.3), 0.3, PAPER, ' opacity="0.8"');
  const mouth = [top[16], pt(bell.x + ux * 0.7 - uy * 0.2, bell.y + uy * 0.7 + ux * 0.2), bot[16]];
  out += solid(pen(mouth, 0.8, { profile: EVEN, min: 0.6, r }));
  return out;
}
