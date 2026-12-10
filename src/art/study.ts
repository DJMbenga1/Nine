import { CLASSIC } from '../game/board';
import type { Color, InstrumentId } from '../game/types';
import { instrumentArt } from './instruments';
import { INK, STONE_INK } from './palette';
import { hatch, jit, rand, roughCircle, roughLine, roughPoly, type Pt, type Rand } from './rough';

/**
 * The practitioner's study, behind the title: a walnut table under one candle, an old board worn
 * pale where hands have rested, a manuscript left open, a quill, a brass instrument, a shelf of
 * books and jars, a chart pinned to the wall, and dust turning in the light.
 *
 * Drawn on a 1600 x 900 stage, sliced to cover from the bottom centre, the same as the Workshop.
 * The flame and its light live on their own small layers so that only they ever repaint.
 */

const W = 1600;
const H = 900;
const TABLE = 560;

/** Nest a 100 x 100 drawing (an instrument, a stone) at a place on the stage. */
function nest(svg: string, x: number, y: number, size: number): string {
  return svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${size}" height="${size}" `);
}

function book(x: number, base: number, w: number, h: number, tone: string, lean: number, r: Rand): string {
  const pts: Pt[] = [{ x, y: base }, { x: x + w, y: base }, { x: x + w + lean, y: base - h }, { x: x + lean, y: base - h }];
  const band = (t: number) => roughLine(x + lean * t, base - h * t, x + w + lean * t, base - h * t, r, 0.4);
  return `<path d="${roughPoly(pts, r, 0.8)}" fill="${tone}" stroke="${INK.lacquer}" stroke-width="2"/>
    <path d="${band(0.18)}${band(0.82)}" stroke="${INK.brass}" stroke-width="2" fill="none" opacity="0.8"/>`;
}

function shelf(r: Rand): string {
  const plank = roughPoly([{ x: 30, y: 300 }, { x: 480, y: 296 }, { x: 482, y: 316 }, { x: 30, y: 320 }], r, 1);
  const upper = roughPoly([{ x: 60, y: 150 }, { x: 400, y: 147 }, { x: 402, y: 164 }, { x: 60, y: 167 }], r, 1);
  let books = '';
  let x = 52;
  const tones = [INK.oxblood, INK.lapis, INK.umber, INK.verdigris, INK.oxblood, INK.umber, INK.lapis];
  for (let i = 0; i < 7; i++) {
    const w = 20 + r() * 14;
    const h = 92 + r() * 46;
    const lean = i === 5 ? 26 : jit(r) * 3;
    books += book(x, 297, w, h, tones[i], lean, r);
    x += w + (i === 5 ? 26 : 2);
  }
  // A jar of loose stones, and an hourglass, at the end of the shelf.
  const jar = roughPoly([{ x: 340, y: 297 }, { x: 400, y: 297 }, { x: 404, y: 236 }, { x: 392, y: 224 }, { x: 348, y: 224 }, { x: 336, y: 236 }], r, 1);
  const pebbles = (['red', 'blue', 'green', 'red', 'green'] as Color[]).map((color, i) => `<path d="${roughCircle(352 + (i % 3) * 17 + jit(r) * 3, 282 - Math.floor(i / 3) * 15, 8, r, 0.6, 10)}" fill="${STONE_INK[color]}" stroke="${INK.lacquer}" stroke-width="1.5"/>`).join('');
  const glass = `<path d="${jar}" fill="${INK.verdigris}" fill-opacity="0.35" stroke="${INK.lacquer}" stroke-width="2"/>${pebbles}<path d="${roughPoly([{ x: 344, y: 224 }, { x: 396, y: 224 }, { x: 396, y: 212 }, { x: 344, y: 212 }], r, 0.6)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="2"/><path d="M394 240 L396 284" stroke="${INK.bone}" stroke-width="2.4" opacity="0.4"/>`;
  const glassTop = 214;
  const sand = `<path d="M428 ${glassTop + 8} L462 ${glassTop + 8} L447 ${glassTop + 40} L462 ${glassTop + 74} L428 ${glassTop + 74} L443 ${glassTop + 40} Z" fill="${INK.bone}" fill-opacity="0.3" stroke="${INK.lacquer}" stroke-width="1.6"/>
    <path d="M433 ${glassTop + 74} L457 ${glassTop + 74} L445 ${glassTop + 56} Z" fill="${INK.vellum}"/>
    <path d="${roughPoly([{ x: 420, y: glassTop }, { x: 470, y: glassTop }, { x: 470, y: glassTop + 8 }, { x: 420, y: glassTop + 8 }], r, 0.4)}${roughPoly([{ x: 420, y: glassTop + 74 }, { x: 470, y: glassTop + 74 }, { x: 470, y: glassTop + 83 }, { x: 420, y: glassTop + 83 }], r, 0.4)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1.6"/>`;
  // A rolled chart and a stoppered bottle on the upper shelf.
  const scroll = `<path d="${roughPoly([{ x: 90, y: 147 }, { x: 230, y: 147 }, { x: 230, y: 125 }, { x: 90, y: 125 }], r, 0.8)}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="2"/><path d="${roughCircle(230, 136, 11, r, 0.6, 10)}" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="2"/><path d="M150 125 L150 147" stroke="${INK.oxblood}" stroke-width="4"/>`;
  const bottle = `<path d="${roughPoly([{ x: 290, y: 147 }, { x: 330, y: 147 }, { x: 330, y: 104 }, { x: 318, y: 92 }, { x: 318, y: 74 }, { x: 302, y: 74 }, { x: 302, y: 92 }, { x: 290, y: 104 }], r, 0.8)}" fill="${INK.lapis}" stroke="${INK.lacquer}" stroke-width="2"/><path d="${roughPoly([{ x: 300, y: 74 }, { x: 320, y: 74 }, { x: 318, y: 62 }, { x: 302, y: 62 }], r, 0.4)}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="1.5"/><path d="M296 108 Q300 98 310 96" stroke="${INK.bone}" stroke-width="2" fill="none" opacity="0.35"/>`;
  const brackets = [70, 440].map((bx) => `<path d="${roughPoly([{ x: bx, y: 318 }, { x: bx + 10, y: 318 }, { x: bx + 10, y: 350 }], r, 0.6)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1.5"/>`).join('');
  return `<g class="study-shelf">
    <path d="${upper}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="2.4"/>${scroll}${bottle}
    ${books}${glass}${sand}
    <path d="${plank}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="2.4"/>
    <path d="${roughLine(32, 300, 478, 297, r, 0.5)}" stroke="${INK.gilt}" stroke-width="1.4" opacity="0.35" fill="none"/>
    ${brackets}
  </g>`;
}

/** A chart pinned to the wall: the board drawn by hand, notes around it, a seal. */
function chart(r: Rand): string {
  const sheet = roughPoly([{ x: 1150, y: 92 }, { x: 1452, y: 84 }, { x: 1462, y: 404 }, { x: 1158, y: 414 }], r, 2);
  const cx = 1250;
  const cy = 236;
  const sq = (half: number) => roughPoly([{ x: cx - half, y: cy - half }, { x: cx + half, y: cy - half }, { x: cx + half, y: cy + half }, { x: cx - half, y: cy + half }], r, 0.8);
  const cross = `${roughLine(cx, cy - 70, cx, cy - 24, r, 0.6)}${roughLine(cx, cy + 24, cx, cy + 70, r, 0.6)}${roughLine(cx - 70, cy, cx - 24, cy, r, 0.6)}${roughLine(cx + 24, cy, cx + 70, cy, r, 0.6)}`;
  let notes = '';
  for (let i = 0; i < 9; i++) {
    const y = 128 + i * 24;
    const x0 = 1342 + jit(r) * 4;
    notes += roughLine(x0, y, x0 + 70 + r() * 30, y + jit(r) * 2, r, 0.8, 5);
  }
  for (let i = 0; i < 3; i++) notes += roughLine(1180, 344 + i * 20, 1300 + r() * 120, 344 + i * 20, r, 0.8, 6);
  return `<g class="study-chart">
    <clipPath id="study-chart-clip"><path d="${sheet}"/></clipPath>
    <path d="${sheet}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="2.4"/>
    <path d="${hatch(1150, 92, 310, 320, 30, 14, r, 0.5)}" stroke="${INK.vellum}" stroke-width="1" opacity="0.5" fill="none" clip-path="url(#study-chart-clip)"/>
    <path d="${sq(70)}${sq(47)}${sq(24)}${cross}" fill="none" stroke="${INK.umber}" stroke-width="2.2"/>
    <path d="${roughLine(cx - 70, cy - 70, cx + 70, cy - 70, r, 0.6)}" stroke="${INK.oxblood}" stroke-width="3.6" fill="none"/>
    <path d="${notes}" stroke="${INK.umber}" stroke-width="1.6" fill="none" opacity="0.75"/>
    <path d="${roughCircle(1418, 376, 15, r, 1, 12)}" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="1.6"/>
    <path d="M1410 376 L1426 376 M1418 368 L1418 384" stroke="${INK.lacquer}" stroke-width="1.4" opacity="0.6"/>
    ${[[1162, 100], [1444, 94]].map(([x, y]) => `<path d="${roughCircle(x, y, 5, r, 0.4, 8)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1.4"/>`).join('')}
  </g>`;
}

/** The old board on the table, seen from the chair: a trapezoid with the classic lines in perspective. */
function oldBoard(r: Rand): string {
  const tl = { x: 640, y: 618 };
  const tr = { x: 960, y: 618 };
  const bl = { x: 586, y: 862 };
  const br = { x: 1014, y: 862 };
  const at = (u: number, v: number): Pt => {
    // A touch of foreshortening; the frame extends a little past 0 and 1, so keep the sign.
    const vv = Math.sign(v) * Math.abs(v) ** 1.08;
    const x0 = tl.x + (bl.x - tl.x) * vv;
    const x1 = tr.x + (br.x - tr.x) * vv;
    return { x: x0 + (x1 - x0) * u, y: tl.y + (bl.y - tl.y) * vv };
  };
  const frameOut = roughPoly([at(-0.08, -0.08), at(1.08, -0.08), at(1.08, 1.06), at(-0.08, 1.06)], r, 1.2);
  const face = roughPoly([at(-0.03, -0.03), at(1.03, -0.03), at(1.03, 1.02), at(-0.03, 1.02)], r, 0.8);
  const grooves = CLASSIC.mills.map((mill) => {
    const a = CLASSIC.points[mill[0]];
    const b = CLASSIC.points[mill[2]];
    const p = at((a.x - 8) / 84, (a.y - 8) / 84);
    const q = at((b.x - 8) / 84, (b.y - 8) / 84);
    return roughLine(p.x, p.y, q.x, q.y, r, 0.7);
  }).join('');
  const seats = CLASSIC.points.map((pt) => {
    const p = at((pt.x - 8) / 84, (pt.y - 8) / 84);
    const s = 0.75 + ((p.y - 618) / 244) * 0.35;
    return `<ellipse cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" rx="${(9 * s).toFixed(1)}" ry="${(6 * s).toFixed(1)}"/>`;
  }).join('');
  // Three stones left where the last study ended: a mill nearly made.
  const left: [number, Color][] = [[0, 'red'], [1, 'red'], [9, 'blue'], [14, 'green'], [21, 'blue']];
  const stones = left.map(([index, color]) => {
    const pt = CLASSIC.points[index];
    const p = at((pt.x - 8) / 84, (pt.y - 8) / 84);
    const s = 0.8 + ((p.y - 618) / 244) * 0.4;
    return `<ellipse cx="${(p.x + 1.5).toFixed(1)}" cy="${(p.y + 4 * s).toFixed(1)}" rx="${(15 * s).toFixed(1)}" ry="${(8 * s).toFixed(1)}" fill="${INK.lacquer}" opacity="0.4"/>
      <ellipse cx="${p.x.toFixed(1)}" cy="${(p.y - 3 * s).toFixed(1)}" rx="${(14 * s).toFixed(1)}" ry="${(10 * s).toFixed(1)}" fill="${STONE_INK[color]}" stroke="${INK.lacquer}" stroke-width="2"/>
      <path d="M${(p.x - 7 * s).toFixed(1)} ${(p.y - 7 * s).toFixed(1)} q4 -3 9 -2" stroke="${INK.bone}" stroke-width="2" fill="none" opacity="0.5" stroke-linecap="round"/>`;
  }).join('');
  let wear = '';
  for (let i = 0; i < 16; i++) {
    const p = at(r(), r());
    wear += roughLine(p.x, p.y, p.x + jit(r) * 16, p.y + jit(r) * 6, r, 0.6, 2);
  }
  return `<g class="study-board">
    <path d="${roughPoly([at(-0.06, 1.0), at(1.1, 1.0), at(1.12, 1.16), at(-0.04, 1.16)], r, 2)}" fill="${INK.lacquer}" opacity="0.45"/>
    <path d="${frameOut}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="3"/>
    <path d="${face}" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="2"/>
    <path d="${wear}" stroke="${INK.bone}" stroke-width="2" fill="none" opacity="0.55"/>
    <path d="${grooves}" stroke="${INK.umber}" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    <g fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="1.4">${seats}</g>
    ${stones}
  </g>`;
}

/** A manuscript left open, a diagram on one page, a ribbon down the gutter. */
function manuscript(r: Rand): string {
  const left = roughPoly([{ x: 180, y: 640 }, { x: 352, y: 628 }, { x: 356, y: 818 }, { x: 150, y: 830 }], r, 1.4);
  const right = roughPoly([{ x: 352, y: 628 }, { x: 524, y: 642 }, { x: 556, y: 834 }, { x: 356, y: 818 }], r, 1.4);
  const cover = roughPoly([{ x: 170, y: 634 }, { x: 534, y: 636 }, { x: 568, y: 846 }, { x: 140, y: 842 }], r, 1.6);
  let script = '';
  for (let i = 0; i < 7; i++) {
    const y = 666 + i * 20;
    script += roughLine(380 + i * 1.6, y, 512 + i * 4, y + 2, r, 1, 7);
  }
  for (let i = 0; i < 3; i++) {
    const y = 770 + i * 17;
    script += roughLine(180 - i * 4, y, 330, y - 2, r, 1, 7);
  }
  const ring = roughCircle(258, 702, 40, r, 1.2, 18);
  const tri = roughPoly([{ x: 258, y: 664 }, { x: 292, y: 724 }, { x: 224, y: 724 }], r, 1);
  return `<g class="study-manuscript">
    <path d="${roughPoly([{ x: 156, y: 846 }, { x: 572, y: 850 }, { x: 576, y: 864 }, { x: 150, y: 860 }], r, 1)}" fill="${INK.lacquer}" opacity="0.45"/>
    <path d="${cover}" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="2.4"/>
    <path d="${left}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="2"/>
    <path d="${right}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="2"/>
    <clipPath id="study-pages-clip"><path d="${left}${right}"/></clipPath>
    <path d="${hatch(330, 628, 50, 200, 90, 6, r, 0.4)}" stroke="${INK.vellum}" stroke-width="1.6" fill="none" opacity="0.7" clip-path="url(#study-pages-clip)"/>
    <path d="${script}" stroke="${INK.umber}" stroke-width="1.8" fill="none" opacity="0.8"/>
    <path d="${ring}${tri}" stroke="${INK.lapis}" stroke-width="2" fill="none"/>
    ${[[258, 664], [292, 724], [224, 724]].map(([x, y]) => `<path d="${roughCircle(x, y, 6, r, 0.4, 8)}" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="1.2"/>`).join('')}
    <path d="M354 628 C352 700 360 760 350 860" stroke="${INK.oxblood}" stroke-width="5" fill="none" stroke-linecap="round"/>
  </g>`;
}

function quill(r: Rand): string {
  const pot = roughPoly([{ x: 572, y: 650 }, { x: 618, y: 650 }, { x: 624, y: 690 }, { x: 566, y: 690 }], r, 1);
  const feather = `M592 640 C566 590 520 540 470 512 C500 548 532 590 562 626 Z`;
  return `<g class="study-quill">
    <ellipse cx="595" cy="692" rx="36" ry="7" fill="${INK.lacquer}" opacity="0.45"/>
    <path d="${pot}" fill="${INK.lacquer}" stroke="${INK.umber}" stroke-width="2"/>
    <path d="${roughPoly([{ x: 576, y: 650 }, { x: 614, y: 650 }, { x: 612, y: 642 }, { x: 578, y: 642 }], r, 0.4)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1.6"/>
    <path d="${feather}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="2"/>
    <path d="M592 642 C560 600 520 556 476 518" stroke="${INK.vellum}" stroke-width="1.6" fill="none"/>
    <clipPath id="study-quill-clip"><path d="${feather}"/></clipPath>
    <path d="${hatch(470, 510, 130, 140, -50, 7, r, 0.4)}" stroke="${INK.vellum}" stroke-width="1" fill="none" opacity="0.6" clip-path="url(#study-quill-clip)"/>
  </g>`;
}

function candle(r: Rand): string {
  const wax = roughPoly([{ x: 1302, y: 606 }, { x: 1338, y: 606 }, { x: 1340, y: 706 }, { x: 1300, y: 706 }], r, 0.8);
  const drip = `M1306 606 C1304 626 1310 636 1308 650 C1312 640 1314 622 1316 606 Z M1330 606 C1334 616 1330 628 1334 636 C1338 624 1336 614 1336 606 Z`;
  return `<g class="study-candle">
    <ellipse cx="1324" cy="726" rx="70" ry="12" fill="${INK.lacquer}" opacity="0.45"/>
    <path d="${roughPoly([{ x: 1266, y: 706 }, { x: 1378, y: 706 }, { x: 1366, y: 724 }, { x: 1278, y: 724 }], r, 0.8)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="2"/>
    <path d="M1378 712 C1396 706 1404 720 1390 728" stroke="${INK.brass}" stroke-width="4" fill="none"/>
    <path d="${wax}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="2"/>
    <path d="${drip}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="1.4"/>
    <path d="M1320 606 L1320 592" stroke="${INK.lacquer}" stroke-width="2.4"/>
    <path d="M1304 620 L1306 700" stroke="${INK.gilt}" stroke-width="2.4" opacity="0.5"/>
  </g>`;
}

function papers(r: Rand): string {
  const sheet = (pts: Pt[], lines: number) => {
    const d = roughPoly(pts, r, 1.4);
    let rule = '';
    for (let i = 1; i <= lines; i++) {
      const t = i / (lines + 1);
      const a = { x: pts[0].x + (pts[3].x - pts[0].x) * t, y: pts[0].y + (pts[3].y - pts[0].y) * t };
      const b = { x: pts[1].x + (pts[2].x - pts[1].x) * t, y: pts[1].y + (pts[2].y - pts[1].y) * t };
      rule += roughLine(a.x + 12, a.y, b.x - 18 - r() * 30, b.y, r, 0.8, 6);
    }
    return `<path d="${d}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="2"/><path d="${rule}" stroke="${INK.umber}" stroke-width="1.5" fill="none" opacity="0.6"/>`;
  };
  return `<g class="study-papers">
    ${sheet([{ x: 1400, y: 770 }, { x: 1592, y: 752 }, { x: 1610, y: 900 }, { x: 1420, y: 912 }], 6)}
    ${sheet([{ x: 1080, y: 800 }, { x: 1250, y: 790 }, { x: 1262, y: 902 }, { x: 1074, y: 908 }], 4)}
    ${sheet([{ x: -20, y: 760 }, { x: 120, y: 770 }, { x: 110, y: 900 }, { x: -30, y: 905 }], 5)}
  </g>`;
}

/** The candle's flame and glow, on their own layers above the scene. */
const CANDLE: Pt = { x: 1320, y: 584 };
const GLOW_REACH = 230;

export function studyScene(instrument: InstrumentId = 'astrolabe', seed = 7): string {
  const r = rand(seed);
  let panels = '';
  for (let x = 0; x <= W; x += 128) panels += roughLine(x + jit(r) * 3, 0, x + jit(r) * 3, TABLE, r, 1, 6);
  let grain = '';
  for (let i = 0; i < 14; i++) {
    const y = TABLE + 30 + i * 24 + jit(r) * 6;
    grain += roughLine(0, y, W, y + jit(r) * 10, r, 2.4, 20);
  }
  const glow = [[GLOW_REACH - 10, 0.05], [150, 0.07], [90, 0.09]].map(([rad, a]) => `<path d="${roughCircle(CANDLE.x, CANDLE.y, rad, rand(40 + rad), 6, 26)}" fill="${INK.gilt}" opacity="${a}"/>`).join('');
  const flame = (h: number, w: number) => `M${CANDLE.x} ${CANDLE.y - h} C${CANDLE.x + w * 0.9} ${CANDLE.y - h * 0.55} ${CANDLE.x + w} ${CANDLE.y - 4} ${CANDLE.x} ${CANDLE.y + 8} C${CANDLE.x - w} ${CANDLE.y - 4} ${CANDLE.x - w * 0.8} ${CANDLE.y - h * 0.6} ${CANDLE.x} ${CANDLE.y - h} Z`;
  const motes = Array.from({ length: 9 }, () => {
    const a = r() * Math.PI * 2;
    const d = 30 + r() * 170;
    const dur = 10 + r() * 8;
    return `<i class="mote" style="--x:${(CANDLE.x + Math.cos(a) * d).toFixed(0)};--y:${(CANDLE.y + Math.sin(a) * d * 0.7).toFixed(0)};--m:${(2 + r() * 1.5).toFixed(1)}px;--d:${dur.toFixed(1)}s;--k:${(-r() * dur).toFixed(1)}s;--dx:${(jit(r) * 40).toFixed(0)}px;--dy:${(-20 - r() * 40).toFixed(0)}px"></i>`;
  }).join('');
  return `<svg class="study-scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect width="${W}" height="${H}" fill="${INK.lacquer}"/>
    <path d="${panels}" stroke="${INK.umber}" stroke-width="3" fill="none" opacity="0.7"/>
    <path d="${roughPoly([{ x: 0, y: 470 }, { x: W, y: 466 }, { x: W, y: 486 }, { x: 0, y: 490 }], r, 1.4)}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="2"/>
    ${shelf(r)}
    ${chart(r)}
    <path d="${roughPoly([{ x: 0, y: TABLE }, { x: W, y: TABLE - 4 }, { x: W, y: H }, { x: 0, y: H }], r, 2)}" fill="${INK.umber}"/>
    <path d="${grain}" stroke="${INK.lacquer}" stroke-width="1.6" fill="none" opacity="0.35"/>
    <path d="${roughLine(0, TABLE + 1, W, TABLE - 3, r, 0.8, 24)}" stroke="${INK.gilt}" stroke-width="2.4" fill="none" opacity="0.35"/>
    ${glow}
    ${manuscript(r)}
    ${quill(r)}
    ${oldBoard(r)}
    <ellipse cx="1130" cy="770" rx="78" ry="14" fill="${INK.lacquer}" opacity="0.45"/>
    ${nest(instrumentArt(instrument, 2, 'study-instrument'), 1060, 620, 150)}
    ${candle(r)}
    ${papers(r)}
    ${[[1050, 860, 'green'], [1236, 742, 'red'], [530, 868, 'blue']].map(([x, y, color]) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="10" fill="${STONE_INK[color as Color]}" stroke="${INK.lacquer}" stroke-width="2"/>`).join('')}
  </svg>
  <div class="scene-lights" aria-hidden="true">
    <svg class="scene-light" style="--x:${CANDLE.x};--y:${CANDLE.y};--reach:${GLOW_REACH};--n:0" viewBox="${CANDLE.x - GLOW_REACH} ${CANDLE.y - GLOW_REACH} ${GLOW_REACH * 2} ${GLOW_REACH * 2}">${[[110, 0.05], [60, 0.07]].map(([rad, a]) => `<path d="${roughCircle(CANDLE.x, CANDLE.y, rad, rand(90 + rad), 5, 22)}" fill="${INK.gilt}" opacity="${a}"/>`).join('')}</svg>
    <svg class="scene-piece study-flame" style="--x:${CANDLE.x};--y:${CANDLE.y};--reach:40" viewBox="${CANDLE.x - 40} ${CANDLE.y - 40} 80 80">
      <g class="flame" style="transform-origin:${CANDLE.x}px ${CANDLE.y + 8}px">
        <path class="f1" d="${flame(34, 11)}" fill="${INK.oxblood}"/>
        <path class="f2" d="${flame(27, 8)}" fill="${INK.brass}"/>
        <path class="f3" d="${flame(18, 5)}" fill="${INK.gilt}"/>
        <path class="f4" d="${flame(9, 2.4)}" fill="${INK.bone}"/>
      </g>
    </svg>
    ${motes}
  </div>`;
}

/**
 * The title's emblem, drawn from the board itself: three nested squares joined at their
 * midpoints, the twenty-four points, one mill picked out in vermilion, inside a ring of nine marks.
 */
export function emblem(seed = 4): string {
  const r = rand(seed);
  const toEmblem = (v: number) => 50 + (v - 50) * (30 / 42);
  const lines = CLASSIC.mills.map((mill) => {
    const a = CLASSIC.points[mill[0]];
    const b = CLASSIC.points[mill[2]];
    return roughLine(toEmblem(a.x), toEmblem(a.y), toEmblem(b.x), toEmblem(b.y), r, 0.25);
  }).join('');
  const lit = new Set(CLASSIC.mills[0]);
  const dots = CLASSIC.points.map((p, i) => `<path class="${lit.has(i) ? 'em-lit' : 'em-dot'}" d="${roughCircle(toEmblem(p.x), toEmblem(p.y), lit.has(i) ? 2.6 : 1.9, r, 0.15, 8)}"/>`).join('');
  const marks = Array.from({ length: 9 }, (_, i) => {
    const a = ((-90 + i * 40) * Math.PI) / 180;
    return roughLine(50 + Math.cos(a) * 43.5, 50 + Math.sin(a) * 43.5, 50 + Math.cos(a) * 47.5, 50 + Math.sin(a) * 47.5, r, 0.1, 1);
  }).join('');
  return `<svg class="emblem" viewBox="0 0 100 100" aria-hidden="true">
    <path class="em-ring" d="${roughCircle(50, 50, 46, r, 0.4, 40)}"/>
    <path class="em-ring thin" d="${roughCircle(50, 50, 41.5, r, 0.3, 40)}"/>
    <path class="em-mark" d="${marks}"/>
    <path class="em-line" d="${lines}"/>
    ${dots}
  </svg>`;
}
