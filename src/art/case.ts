import { INK } from './palette';
import { ENGRAVED } from '../edition';
import { egPlaque } from './engraved/table';
import { hash, jit, rand, type Pt, type Rand } from './rough';
import { blob, circlePts, curve, dots, fill, lines, n2, pen, poly, pt, solid, stipple, TAPER, unique } from './ink';

/**
 * The case's own fittings in the new look (src/look.ts): the maker's plaque screwed to the lid, the
 * polish that hands have worn into the board's bezel, and the leather purse. Each is drawn once per
 * state and cached; nothing here takes a pointer.
 */

/* ───────────── the maker's plaque ───────────── */

/** The plaque's own units: one to a CSS pixel at its desktop size. */
export const PLAQUE = { w: 316, h: 98 } as const;
const NOTCH = 9;

/** A rectangle with its corners notched inward: the cut of an instrument maker's label. */
function notched(x0: number, y0: number, x1: number, y1: number, k: number): string {
  return `M${x0 + k} ${y0}H${x1 - k}A${k} ${k} 0 0 0 ${x1} ${y0 + k}V${y1 - k}A${k} ${k} 0 0 0 ${x1 - k} ${y1}H${x0 + k}A${k} ${k} 0 0 0 ${x0} ${y1 - k}V${y0 + k}A${k} ${k} 0 0 0 ${x0 + k} ${y0}Z`;
}

function insideNotched(x0: number, y0: number, x1: number, y1: number, k: number) {
  return (x: number, y: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1
    && Math.hypot(x - x0, y - y0) > k && Math.hypot(x - x1, y - y0) > k
    && Math.hypot(x - x1, y - y1) > k && Math.hypot(x - x0, y - y1) > k;
}

/**
 * A countersunk screw: the dish it sits in, its head, its slot. The slots point every way, as they do
 * on anything that has been taken apart and put back by more than one person.
 */
function screw(x: number, y: number, radius: number, slot: number, r: Rand, odd = false): string {
  const a = (slot * Math.PI) / 180;
  const ca = Math.cos(a) * radius * 0.86;
  const sa = Math.sin(a) * radius * 0.86;
  const head = odd ? INK.lapis : INK.brass;
  const dish = solid(curve(circlePts(x + 0.5, y + 0.6, radius + 1.3, 0, 360, 14)), INK.umber, ' opacity="0.45"');
  const body = `<path d="${curve(circlePts(x, y, radius, 0, 360, 14))}" fill="${head}" stroke="${INK.lacquer}" stroke-width="0.6"/>`;
  // The far side of the dome in shade, its near shoulder catching the candle.
  const shade = lines(curve(circlePts(x, y, radius * 0.72, 10, 120, 6)), radius * 0.34, INK.lacquer, ' opacity="0.32"');
  const glint = lines(curve(circlePts(x, y, radius * 0.6, 200, 250, 4)), 0.7, odd ? INK.bone : INK.gilt, ' opacity="0.8"');
  const cut = lines(`M${n2(x - ca)} ${n2(y - sa)}L${n2(x + ca)} ${n2(y + sa)}`, radius * 0.34);
  let slip = '';
  if (odd) {
    // Too big for its hole and blued, not brass: a replacement, put in with a driver that slipped.
    for (let i = 0; i < 4; i++) {
      const t = (200 + i * 21 + jit(r) * 6) * (Math.PI / 180);
      const d0 = radius + 1.6 + r() * 0.8;
      const d1 = d0 + 2.2 + r() * 2.6;
      slip += `M${n2(x + Math.cos(t) * d0)} ${n2(y + Math.sin(t) * d0)}L${n2(x + Math.cos(t + 0.08) * d1)} ${n2(y + Math.sin(t + 0.08) * d1)}`;
    }
  }
  return `${dish}${body}${shade}${glint}${cut}${lines(slip, 0.35, INK.umber, ' opacity="0.7"')}`;
}

let plaqueCache = '';

/**
 * The plaque the maker screwed to the lid, in place of a marquee: old ivory with one engraved rule
 * round it, four screws (one of them not the original), a hairline crack running from a screw hole
 * as ivory cracks, and a fan of fifteen fine rays cut behind the name. The rays are the case's
 * sunburst, under the class the phenomena light (`sun-ray`), left to right like a gauge.
 */
export function plaqueArt(): string {
  if (ENGRAVED) return egPlaque();
  if (!plaqueCache) {
    const r = rand(hash('plaque'));
    const { w, h } = PLAQUE;
    const body = notched(0, 0, w, h, NOTCH);
    // The plaque's shadow on the walnut, away from the candle, hatched as every cast shadow on the case is.
    const outside = insideNotched(0, 0, w, h, NOTCH);
    const shadowAt = insideNotched(5, 6, w + 5, h + 6, NOTCH);
    const cast = fill((x, y) => shadowAt(x, y) && !outside(x, y), [0, 0, w + 8, h + 8], -45, 2.4, { r, jag: 0.2 });
    // Ivory yellows from its edges in.
    const yellowing = `<path d="${notched(3, 3, w - 3, h - 3, NOTCH)}" fill="none" stroke="${INK.vellum}" stroke-width="6" opacity="0.32"/>`
      + solid(blob([pt(214, 70), pt(262, 62), pt(296, 78), pt(268, 92), pt(226, 88)]), INK.vellum, ' opacity="0.18"')
      + solid(blob([pt(22, 28), pt(48, 16), pt(70, 22), pt(52, 36), pt(28, 40)]), INK.vellum, ' opacity="0.14"');
    // Its thickness, seen along the lower and right edges.
    const edge = `<path d="M${w - NOTCH} ${h - 0.6}H${NOTCH + 0.5}M${w - 0.6} ${NOTCH}V${h - NOTCH}" stroke="${INK.umber}" stroke-width="1.4" opacity="0.55" fill="none"/>`;
    const rule = `<path d="${notched(5.5, 5.5, w - 5.5, h - 5.5, NOTCH)}" fill="none" stroke="${INK.lacquer}" stroke-width="0.9" opacity="0.85"/>`;
    // The rays: from below the name, widening as they go, cut finely so the name reads over them.
    const origin = pt(w / 2, h + 8);
    let rays = '';
    for (let i = 0; i < 15; i++) {
      const a = ((-166 + (i * 152) / 14) * Math.PI) / 180;
      const tip = 34;
      const reach = 230;
      const half0 = 0.004;
      const half1 = 0.017;
      const at = (radius: number, da: number) => pt(origin.x + Math.cos(a + da) * radius, origin.y + Math.sin(a + da) * radius);
      rays += `<path class="sun-ray" style="--k:${i}" d="${poly([at(tip, -half0), at(reach, -half1), at(reach, half1), at(tip, half0)], true)}"/>`;
    }
    // The bottom-left screw hole has cracked the ivory to the edge.
    const crack = lines(poly([pt(18.4, 80.2), pt(16.9, 84.1), pt(17.8, 87.3), pt(15.6, 90.8), pt(16.3, 94.2), pt(14.9, 97.6)]), 0.4, INK.lacquer, ' opacity="0.6"')
      + lines(poly([pt(17.8, 87.3), pt(20.4, 89.5)]), 0.28, INK.lacquer, ' opacity="0.5"');
    const screws = screw(19, 19, 4.4, 24, r) + screw(w - 19, 19, 4.4, -38, r) + screw(19, h - 19, 4.4, 71, r) + screw(w - 19.5, h - 19.5, 5.3, 8, r, true);
    plaqueCache = `<svg class="plaque-art" viewBox="0 0 ${w} ${h}" aria-hidden="true">
      <defs><clipPath id="§rays"><path d="${notched(6, 6, w - 6, h - 6, NOTCH)}"/></clipPath></defs>
      ${lines(cast, 0.9, INK.lacquer, ' opacity="0.5"')}
      <path d="${body}" fill="${INK.bone}"/>
      ${yellowing}
      <g class="sun-rays" clip-path="url(#§rays)">${rays}</g>
      ${edge}${rule}${crack}${screws}
    </svg>`;
  }
  return unique(plaqueCache);
}

/* ───────────── the bezel ───────────── */

let rubCache = '';

/**
 * Brass dulls where it is left alone and shines where it is handled: the bezel's tarnish is worn
 * bright along the bottom edge, where a hand rests to reach the board, and down the right side,
 * where it reaches for the hand. Fine burnish marks, running the way the hand moves.
 */
export function bezelRub(): string {
  if (!rubCache) {
    const r = rand(hash('bezel'));
    let d = '';
    const stroke = (x0: number, y0: number, x1: number, y1: number) => {
      d += `M${n2(x0)} ${n2(y0)}L${n2(x1)} ${n2(y1)}`;
    };
    // Along the bottom: most worn in the middle-right, fading out at both ends.
    for (let i = 0; i < 70; i++) {
      const u = r();
      const x = 30 + u * 46;
      const fade = Math.sin(Math.PI * u) ** 0.7;
      if (r() > fade) continue;
      const y = 98.2 + r() * 1.3;
      const len = 1.2 + r() * 3.4 * fade;
      stroke(x, y, x + len, y + jit(r) * 0.08);
    }
    // Down the right side.
    for (let i = 0; i < 46; i++) {
      const u = r();
      const y = 40 + u * 34;
      const fade = Math.sin(Math.PI * u) ** 0.7;
      if (r() > fade) continue;
      const x = 98.3 + r() * 1.2;
      const len = 1 + r() * 2.8 * fade;
      stroke(x, y, x + jit(r) * 0.08, y + len);
    }
    rubCache = `<svg class="bezel-rub" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="${d}" fill="none" stroke="${INK.gilt}" stroke-width="1" stroke-linecap="round" vector-effect="non-scaling-stroke" opacity="0.55"/>
    </svg>`;
  }
  return rubCache;
}

/* ───────────── the purse ───────────── */

/** How full the purse looks, by what is in it. The figure beside it says exactly; this only says roughly. */
export function purseFill(money: number): number {
  const m = Math.max(0, Math.floor(money));
  if (m === 0) return 0;
  if (m <= 3) return 1;
  if (m <= 8) return 2;
  if (m <= 15) return 3;
  if (m <= 25) return 4;
  if (m <= 40) return 5;
  return 6;
}

const purseCache = new Map<number, string>();

/**
 * A leather purse with a drawstring, stitched up one side, that swells as it fills: slack and
 * creased when there is little in it, a coin showing at its mouth when there is a lot, and coins
 * spilt beside it when it will hold no more. Empty, it lies flat and a moth gets out.
 */
export function purseArt(money: number): string {
  const level = purseFill(money);
  const cached = purseCache.get(level);
  if (cached) return cached;
  const r = rand(hash(`purse${level}`));
  const f = level / 6;
  const foot = 56;
  const cx = 30;
  const ny = level === 0 ? foot - 13 : foot - (17 + 17 * f);
  const bw = level === 0 ? 17 : 11 + 10 * f;
  const belly = foot - (4 + 6 * f);
  const outline: Pt[] = [
    pt(cx - 4.2, ny),
    pt(cx - bw * 0.72, ny + (foot - ny) * 0.36),
    pt(cx - bw, belly),
    pt(cx - bw * 0.66, foot - 0.4),
    pt(cx + bw * 0.74, foot),
    pt(cx + bw * 1.02, belly - 0.6),
    pt(cx + bw * 0.7, ny + (foot - ny) * 0.32),
    pt(cx + 4.2, ny),
  ];
  const body = blob(outline);
  const inside = (() => {
    const pts = outline;
    return (x: number, y: number) => {
      let hit = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const a = pts[i];
        const b = pts[j];
        if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y || 1e-9) + a.x) hit = !hit;
      }
      return hit;
    };
  })();
  // Its shadow on the floor of the compartment, away from the candle.
  const cast = fill((x, y) => ((x - (cx + bw * 0.55)) / (bw * 0.95)) ** 2 + ((y - (foot + 0.6)) / 3.4) ** 2 < 1 && y > foot - 1, [cx - bw, foot - 4, bw * 2.6, 8], -45, 1.3, { r, jag: 0.2 });
  // The shaded side, hatched along the form, and pores in the leather.
  const shade = fill(inside, [cx - bw - 2, ny - 2, bw * 2 + 6, foot - ny + 4], 62, 1.25, { r, keep: (x, y) => x > cx + bw * 0.1 + (foot - y) * 0.18 });
  const deep = fill(inside, [cx - bw - 2, ny - 2, bw * 2 + 6, foot - ny + 4], -28, 1.5, { r, keep: (x, y) => x > cx + bw * 0.55 || y > foot - 3.2 });
  const pores = stipple(cx, (ny + foot) / 2, bw * 0.9, (foot - ny) * 0.42, 34 + level * 6, r, 0.8);
  // Creases from the gathered neck: many when it hangs slack, few when it is stretched full.
  let creases = '';
  const creaseCount = level === 0 ? 6 : Math.max(2, 6 - level);
  for (let i = 0; i < creaseCount; i++) {
    const u = (i + 0.5) / creaseCount - 0.5;
    const start = pt(cx + u * 7, ny + 1.4);
    const sweep = u * bw * (level === 0 ? 2.1 : 1.5);
    const length = (foot - ny) * (0.32 + r() * 0.3) * (level === 0 ? 0.8 : 1);
    creases += pen([start, pt(start.x + sweep * 0.45 + jit(r), start.y + length * 0.5), pt(start.x + sweep * 0.8 + jit(r), start.y + length)], 0.55, { profile: TAPER, r });
  }
  // The stitched seam, down the near side.
  const seam = curve([pt(cx - 6.2, ny + 2.2), pt(cx - bw * 0.62, ny + (foot - ny) * 0.42), pt(cx - bw * 0.7, belly + 1), pt(cx - bw * 0.46, foot - 1.6)]);
  // The gathered mouth: a frill of leather above the cord.
  const pleats = level === 0 ? 4 : 5;
  const crown: Pt[] = [pt(cx - 4.6, ny + 0.4)];
  for (let i = 0; i <= pleats; i++) {
    const u = i / pleats;
    const spread = level === 0 ? 7.4 : 6.2;
    crown.push(pt(cx - spread + u * spread * 2 + jit(r) * 0.3, ny - (i % 2 === 0 ? 6.6 : 4.4) - r() * 0.8));
  }
  crown.push(pt(cx + 4.6, ny + 0.4));
  const frill = blob(crown);
  const folds = crown.slice(1, -1).map((p) => `M${n2(p.x)} ${n2(p.y + 0.8)}L${n2(cx + (p.x - cx) * 0.55)} ${n2(ny - 0.2)}`).join('');
  // The cord: twice round the neck, its ends hanging with brass tips.
  const cord = curve([pt(cx - 5.4, ny - 0.6), pt(cx, ny + 0.6), pt(cx + 5.6, ny - 0.2)]) + curve([pt(cx - 5, ny + 1.2), pt(cx, ny + 2.1), pt(cx + 5.2, ny + 1.3)]);
  const tails = level === 0
    ? [[pt(cx + 5.4, ny), pt(cx + 10, ny + 1.6), pt(cx + 15, ny + 0.4), pt(cx + 19, ny + 2.4)], [pt(cx + 5.2, ny + 1), pt(cx + 9, ny + 4.6), pt(cx + 13.4, ny + 6.4)]]
    : [[pt(cx + 5.4, ny), pt(cx + 8.4, ny + 3.6), pt(cx + 9.2, ny + 9.2)], [pt(cx + 5.2, ny + 1), pt(cx + 6.8, ny + 5.6), pt(cx + 6.4, ny + 11.4)]];
  const tailPath = tails.map((t) => curve(t)).join('');
  const tips = tails.map((t) => {
    const end = t[t.length - 1];
    const prev = t[t.length - 2];
    const ang = Math.atan2(end.y - prev.y, end.x - prev.x);
    const tip = pt(end.x + Math.cos(ang) * 1.8, end.y + Math.sin(ang) * 1.8);
    return `<path d="M${n2(end.x)} ${n2(end.y)}L${n2(tip.x)} ${n2(tip.y)}" stroke="${INK.lacquer}" stroke-width="1.6" stroke-linecap="round"/><path d="M${n2(end.x)} ${n2(end.y)}L${n2(tip.x)} ${n2(tip.y)}" stroke="${INK.brass}" stroke-width="0.9" stroke-linecap="round"/>`;
  }).join('');
  const knot = solid(curve(circlePts(cx + 5.6, ny + 0.4, 1.3, 0, 360, 8)), INK.vellum, ` stroke="${INK.lacquer}" stroke-width="0.4"`);
  // Coins: one at the mouth when it is full, and spilt beside it when it is fuller than it can hold.
  const coin = (x: number, y: number, rx: number, ry: number, edge = 1.1) => `<path d="M${n2(x - rx)} ${n2(y)}v${edge}a${rx} ${ry} 0 0 0 ${n2(rx * 2)} 0v${-edge}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="0.5"/><ellipse cx="${n2(x)}" cy="${n2(y)}" rx="${rx}" ry="${ry}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.5"/><path d="M${n2(x - rx * 0.5)} ${n2(y - ry * 0.3)}q${n2(rx * 0.4)} ${n2(-ry * 0.5)} ${n2(rx * 0.9)} ${n2(-ry * 0.3)}" stroke="${INK.gilt}" stroke-width="0.5" fill="none"/>`;
  const peeking = level >= 5 ? coin(cx - 1.4, ny - 8.6, 3.2, 1.2, 0.8) + (level >= 6 ? coin(cx + 2.6, ny - 7.6, 2.9, 1.1, 0.8) : '') : '';
  const spilt = level >= 6 ? coin(cx + bw + 6, foot - 0.6, 4, 1.5) + coin(cx + bw + 12.6, foot + 0.6, 3.6, 1.3) : '';
  // Empty: the moth that was living in it.
  const moth = level === 0 ? (() => {
    const mx = cx + 4;
    const my = ny - 14;
    const wing = (sx: number, big: number, lift: number) => blob([pt(mx, my), pt(mx + sx * big * 0.6, my - lift - big * 0.5), pt(mx + sx * big, my - lift * 0.4 - big * 0.1), pt(mx + sx * big * 0.5, my + big * 0.25)]);
    return `<g class="purse-moth">${solid(wing(-1, 4.6, 1.8) + wing(1, 4.2, 1.2), INK.vellum, ` stroke="${INK.umber}" stroke-width="0.4"`)}${solid(wing(-1, 3, -2.4) + wing(1, 2.8, -2.6), INK.vellum, ` stroke="${INK.umber}" stroke-width="0.35" opacity="0.9"`)}${lines(`M${mx} ${my - 1.6}L${mx} ${my + 2.4}`, 0.9, INK.umber)}${lines(`M${mx} ${my - 1.6}q-1 -2 -2.4 -2.4M${mx} ${my - 1.6}q1 -2 2.2 -2.6`, 0.25, INK.umber)}${dots(`M${mx - 3} ${my + 0.4}h0.01M${mx + 2.6} ${my + 0.2}h0.01`, 0.7, INK.umber)}</g>`;
  })() : '';
  const svg = `<svg class="purse-art coins" viewBox="0 0 64 64" data-fill="${level}" aria-hidden="true">
    ${lines(cast, 0.5, INK.lacquer, ' opacity="0.55"')}
    ${spilt}
    ${peeking}
    <path d="${body}" fill="${INK.umber}"/>
    <path d="${body}" fill="${INK.brass}" opacity="0.5"/>
    ${dots(pores, 0.5, INK.lacquer, ' opacity="0.35"')}
    ${lines(shade, 0.42, INK.lacquer, ' opacity="0.75"')}
    ${lines(deep, 0.4, INK.lacquer, ' opacity="0.6"')}
    ${solid(creases, INK.lacquer, ' opacity="0.6"')}
    ${lines(curve([pt(cx - bw * 0.82, belly - 3), pt(cx - bw * 0.62, ny + (foot - ny) * 0.4), pt(cx - 5, ny + 3.4)]), 1, INK.gilt, ' opacity="0.6"')}
    <path d="${seam}" fill="none" stroke="${INK.vellum}" stroke-width="0.55" stroke-dasharray="1.3 1.1" opacity="0.85"/>
    <path d="${body}" fill="none" stroke="${INK.lacquer}" stroke-width="0.9"/>
    <path d="${frill}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="0.8"/>
    <path d="${frill}" fill="${INK.brass}" opacity="0.3"/>
    ${lines(folds, 0.4, INK.lacquer, ' opacity="0.8"')}
    ${lines(cord, 1.6, INK.lacquer)}${lines(cord, 0.9, INK.vellum)}
    ${lines(tailPath, 1.5, INK.lacquer)}${lines(tailPath, 0.8, INK.vellum)}
    ${tips}${knot}
    ${moth}
  </svg>`;
  purseCache.set(level, svg);
  return svg;
}

/* ───────────── the bag ───────────── */

const bagCache = new Map<number, string>();

/**
 * The bag the stones are drawn from: oxblood cloth, slumped over what is in it so the stones show as
 * lumps at its foot, gathered at the neck with a cord, and patched once, low on the near side, with
 * a square of blue cloth sewn on in big stitches.
 */
export function stoneBag(seed = 0): string {
  const cached = bagCache.get(seed);
  if (cached) return cached;
  const r = rand(hash(`stone-bag${seed}`));
  const cx = 24;
  const foot = 60;
  const neck = 21;
  const outline: Pt[] = [
    pt(cx - 4, neck), pt(cx - 10.5, neck + 11), pt(cx - 16.5, foot - 13), pt(cx - 16.4, foot - 4), pt(cx - 9, foot - 0.4),
    pt(cx - 1, foot - 2), pt(cx + 7.5, foot), pt(cx + 15.6, foot - 3.6), pt(cx + 17.4, foot - 13.5), pt(cx + 11, neck + 10.5), pt(cx + 4, neck),
  ];
  const body = blob(outline);
  const inside = (x: number, y: number) => {
    let hit = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const a = outline[i];
      const b = outline[j];
      if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y || 1e-9) + a.x) hit = !hit;
    }
    return hit;
  };
  const cast = fill((x, y) => ((x - (cx + 6)) / 17) ** 2 + ((y - (foot + 0.4)) / 3) ** 2 < 1 && y > foot - 1.5, [cx - 12, foot - 4, 38, 8], -45, 1.4, { r, jag: 0.2 });
  const shade = fill(inside, [cx - 18, neck - 2, 38, foot - neck + 4], 64, 1.3, { r, keep: (x, y) => x > cx + 2 + (foot - y) * 0.12 });
  const deep = fill(inside, [cx - 18, neck - 2, 38, foot - neck + 4], -30, 1.5, { r, keep: (x, y) => x > cx + 9 || y > foot - 4.5 });
  // Long folds from the gathered neck, and short creases between the stones at the foot.
  const folds = [
    [pt(cx - 2.4, neck + 1.5), pt(cx - 6, neck + 13), pt(cx - 9.5, foot - 10)],
    [pt(cx + 0.6, neck + 1.8), pt(cx + 1.4, neck + 15), pt(cx - 0.6, foot - 7)],
    [pt(cx + 3, neck + 1.4), pt(cx + 7.6, neck + 12), pt(cx + 10.5, foot - 11)],
  ].map((f) => pen(f.map((p) => pt(p.x + jit(r) * 0.4, p.y)), 0.7, { profile: TAPER, r })).join('')
    + pen([pt(cx - 1, foot - 2.2), pt(cx - 1.6, foot - 6.4)], 0.6, { profile: TAPER, r })
    + pen([pt(cx + 8, foot - 0.6), pt(cx + 9.2, foot - 4.6)], 0.55, { profile: TAPER, r });
  // The flared mouth above the cord.
  const crown: Pt[] = [pt(cx - 4.4, neck + 0.6), pt(cx - 9.6, neck - 6.6), pt(cx - 4.6, neck - 5.2), pt(cx - 1.2, neck - 8.8), pt(cx + 2.2, neck - 5.4), pt(cx + 6, neck - 8.2), pt(cx + 9.8, neck - 5.6), pt(cx + 4.4, neck + 0.6)];
  const frill = blob(crown);
  const frillFolds = `M${n2(cx - 4.6)} ${n2(neck - 4.4)}L${n2(cx - 2.6)} ${n2(neck - 0.4)}M${n2(cx + 2.2)} ${n2(neck - 4.6)}L${n2(cx + 1.4)} ${n2(neck - 0.2)}M${n2(cx + 6)} ${n2(neck - 6.8)}L${n2(cx + 3.6)} ${n2(neck - 0.4)}`;
  const cord = curve([pt(cx - 5.2, neck - 0.4), pt(cx, neck + 0.8), pt(cx + 5.2, neck - 0.2)]) + curve([pt(cx - 4.8, neck + 1.4), pt(cx, neck + 2.4), pt(cx + 5, neck + 1.4)]);
  const tails = curve([pt(cx + 5, neck + 0.4), pt(cx + 9.6, neck + 3.2), pt(cx + 11.4, neck + 9)]) + curve([pt(cx + 5, neck + 1.2), pt(cx + 7, neck + 6.4), pt(cx + 6.2, neck + 12.4)]);
  const knots = [pt(cx + 11.4, neck + 9), pt(cx + 6.2, neck + 12.4)].map((p) => solid(curve(circlePts(p.x, p.y, 1.05, 0, 360, 8)), INK.vellum, ` stroke="${INK.lacquer}" stroke-width="0.4"`)).join('');
  // The patch: a square of blue cloth, sewn on crooked.
  const patch: Pt[] = [pt(cx - 13.2, foot - 15.4), pt(cx - 6.4, foot - 16.6), pt(cx - 5.4, foot - 9.6), pt(cx - 12.4, foot - 8.6)];
  const stitches = patch.map((p, i) => {
    const q = patch[(i + 1) % patch.length];
    let d = '';
    for (let k = 1; k < 4; k++) {
      const t = k / 4;
      const m = pt(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t);
      const nx = -(q.y - p.y);
      const ny = q.x - p.x;
      const len = Math.hypot(nx, ny) || 1;
      d += `M${n2(m.x - (nx / len) * 0.9)} ${n2(m.y - (ny / len) * 0.9)}L${n2(m.x + (nx / len) * 0.9)} ${n2(m.y + (ny / len) * 0.9)}`;
    }
    return d;
  }).join('');
  const svg = `<svg class="pouch stone-bag" viewBox="0 0 48 64" aria-hidden="true">
    ${lines(cast, 0.5, INK.lacquer, ' opacity="0.5"')}
    <path d="${body}" fill="${INK.oxblood}"/>
    ${lines(shade, 0.45, INK.lacquer, ' opacity="0.6"')}
    ${lines(deep, 0.42, INK.lacquer, ' opacity="0.5"')}
    ${solid(folds, INK.lacquer, ' opacity="0.65"')}
    ${lines(curve([pt(cx - 15, foot - 6), pt(cx - 15.4, foot - 13), pt(cx - 9.6, neck + 10), pt(cx - 4.6, neck + 3)]), 0.9, INK.bone, ' opacity="0.3"')}
    <path d="${poly(patch, true)}" fill="${INK.lapis}" stroke="${INK.lacquer}" stroke-width="0.5"/>
    ${lines(stitches, 0.45, INK.vellum)}
    <path d="${body}" fill="none" stroke="${INK.lacquer}" stroke-width="0.9"/>
    <path d="${frill}" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="0.8"/>
    ${lines(frillFolds, 0.45, INK.lacquer, ' opacity="0.8"')}
    ${lines(cord, 1.6, INK.lacquer)}${lines(cord, 0.9, INK.vellum)}
    ${lines(tails, 1.4, INK.lacquer)}${lines(tails, 0.7, INK.vellum)}
    ${knots}
  </svg>`;
  bagCache.set(seed, svg);
  return svg;
}
