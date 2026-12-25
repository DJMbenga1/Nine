import { hash, rand, type Pt, type Rand } from '../../rough';
import { EVEN, inPoly, lines, n2, pen, poly, pt, smooth, solid, toneLines } from '../../ink';
import { sub } from '../../motifs';
import type { FormationId } from '../../../game/types';
import { FORMATION_ROWS } from '../../../game/defs';
import { FONT, HAND, LEAF, MARK, PIGMENT, PRINT, TINT_WASH, figLabel, hatchShadow, looseLeaf, manicule, marginNote, plate, ruled, stoneFace, stoneOutline, txt, type Tint } from '../kit';
import { leafAhead } from '../../ahead';

/**
 * The Formation Ledger and the relic case, drawn after the prototype's four plates for two books they
 * never drew, each a leaf laid over plate II as the bag opened is (./reveal.ts).
 *
 * The Ledger is a folding plate: one long leaf folded in three, opened out, the third page turned out
 * from the second. A running head over a double rule runs across all three; the title stands under it
 * on the first page and the key at the far end of the head, with a printer's fist. The figures follow the printed bonuses,
 * three formations to a page, and each formation is a figure: its stones and grooves cut as plate II cuts
 * the board's, in a ruled cell raised by its hatched shadow and numbered, the way a geometry is engraved.
 *
 * The case is a catalog: a single leaf with its running head and title, the key and its fist, and one
 * framed column of specimens under them that the page fills, numbered in the order they came.
 *
 * The leaves are the pictures; the page sets the type, the seals, the medallions and the keys over them,
 * in the plate's units (src/engraved/ledger-sheet.css), where `LEDGER` and `CASE` put them.
 */

const SW = 480;
const SH = 300;

/** Where the Ledger's parts lie on the sheet, in plate units. */
export const LEDGER = {
  leaf: { x: 16, y: 18, w: 448, h: 268 },
  /** The three pages' columns of type, left to right. */
  cols: [28, 177.5, 327],
  colW: 125,
  /** The three formations on each page, top to bottom: each row's top, and its height. */
  rows: [66, 134, 202],
  rowH: 68,
  /** A formation's figure, from its row's top left. */
  cell: { dx: 0, dy: 6, w: 46, h: 30 },
  key: { x: 362, y: 48, w: 90, h: 14 },
} as const;

/** Where the case's parts lie on the sheet, in plate units. */
export const CASE = {
  leaf: { x: 30, y: 18, w: 420, h: 268 },
  /** The frame the specimens are listed in. */
  frame: { x: 42, y: 70, w: 396, h: 198 },
  key: { x: 348, y: 48, w: 90, h: 14 },
} as const;

/* ───────────── the figures ───────────── */

type Spot = [number, number];

/** How far a figure's field is reduced to sit inside its cell, and the size of a stone on it. */
const FIELD = 0.78;
const STONE = 2.9;

/** A figure's lines, stones and marks, on a field of 48 × 32 from its top left, which its cell shows reduced. */
interface Figure {
  /** Grooves, each a run of points. */
  grooves: Spot[][];
  /** Stones, by tincture. */
  stones: [number, number, Tint][];
  /** Points left empty, drilled. */
  wells?: Spot[];
  /** Stones the figure turns on, ringed in pencil. */
  rings?: Spot[];
  /** How a stone moves, or where one comes: a fine line with a head. */
  arrows?: Spot[][];
  /** A dotted figure in pencil laid over the stones. */
  dotted?: Spot[];
}

const FIGURES: Record<FormationId, Figure> = {
  // A line of three, the last stone coming down into the middle.
  simple: {
    grooves: [[[7, 20], [41, 20]]],
    stones: [[7, 20, 'red'], [24, 20, 'red'], [41, 20, 'red']],
    arrows: [[[24, 4], [24, 8.5], [24, 13.5]]],
  },
  // A line standing and one formed down from its end, sharing the corner stone.
  linked: {
    grooves: [[[6, 7], [36, 7]], [[36, 7], [36, 27]]],
    stones: [[6, 7, 'green'], [21, 7, 'green'], [36, 7, 'green'], [36, 17, 'green'], [36, 27, 'green']],
    rings: [[36, 7]],
    arrows: [[[18, 27], [24, 28], [29.5, 27.4]]],
  },
  // The middle stone lifted out of its line and set back.
  restoration: {
    grooves: [[[7, 24], [41, 24]]],
    stones: [[7, 24, 'red'], [41, 24, 'red'], [24, 7, 'red']],
    wells: [[24, 24]],
    arrows: [[[21, 20.5], [16.5, 15], [19.6, 8.6]], [[28.4, 8.6], [31.5, 15], [27, 20.5]]],
  },
  // Two lines across one stone, both formed by the stone that comes.
  double: {
    grooves: [[[6, 6], [38, 6]], [[22, 6], [22, 28]]],
    stones: [[6, 6, 'blue'], [22, 6, 'blue'], [38, 6, 'blue'], [22, 17, 'blue'], [22, 28, 'blue']],
    rings: [[22, 6]],
    arrows: [[[37, 21], [32, 15], [27, 10.5]]],
  },
  // A stone out of the standing line above, down to close the line below.
  exchange: {
    grooves: [[[6, 6], [42, 6]], [[12, 26], [36, 26]]],
    stones: [[6, 6, 'green'], [42, 6, 'green'], [12, 26, 'green'], [24, 26, 'green'], [36, 26, 'green']],
    wells: [[24, 6]],
    rings: [[24, 26]],
    arrows: [[[26.6, 9.6], [30.5, 15.5], [27, 21]]],
  },
  // Two mills apart and the line that joins them, a different stone shared at either end.
  bridge: {
    grooves: [[[7, 5], [7, 27]], [[41, 5], [41, 27]], [[7, 16], [41, 16]]],
    stones: [[7, 5, 'red'], [7, 16, 'red'], [7, 27, 'red'], [41, 5, 'red'], [41, 16, 'red'], [41, 27, 'red'], [24, 16, 'red']],
    rings: [[7, 16], [41, 16]],
    arrows: [[[24, 3], [24, 6.5], [24, 10]]],
  },
  // Three lines standing at once, one of each color.
  spectrum: {
    grooves: [[[7, 6], [41, 6]], [[7, 16], [41, 16]], [[7, 26], [41, 26]]],
    stones: [
      [7, 6, 'red'], [24, 6, 'red'], [41, 6, 'red'],
      [7, 16, 'blue'], [24, 16, 'blue'], [41, 16, 'blue'],
      [7, 26, 'green'], [24, 26, 'green'], [41, 26, 'green'],
    ],
  },
  // A half-turn of the ring carries one green mill onto the other.
  reflection: {
    grooves: [[[8, 5], [40, 5], [40, 27], [8, 27], [8, 5]]],
    stones: [[8, 5, 'green'], [24, 5, 'green'], [40, 5, 'green'], [8, 27, 'green'], [24, 27, 'green'], [40, 27, 'green']],
    wells: [[8, 16], [40, 16]],
    arrows: [[[18, 10], [15, 13], [14, 16], [15, 19], [18, 22]], [[30, 22], [33, 19], [34, 16], [33, 13], [30, 10]]],
    dotted: [[24, 11], [28, 16], [24, 21], [20, 16], [24, 11]],
  },
  // One ring with a mill on each of its four sides.
  'perfect-ring': {
    grooves: [[[10, 4], [38, 4], [38, 28], [10, 28], [10, 4]]],
    stones: [[10, 4, 'blue'], [24, 4, 'blue'], [38, 4, 'blue'], [38, 16, 'blue'], [38, 28, 'blue'], [24, 28, 'blue'], [10, 28, 'blue'], [10, 16, 'blue']],
    dotted: Array.from({ length: 25 }, (_, i): Spot => [24 + Math.cos((i / 24) * Math.PI * 2) * 6.6, 16 + Math.sin((i / 24) * Math.PI * 2) * 6.6]),
  },
};

/** The same nine figures, cut more deeply to read in the crown of the score wheel. */
export function formationCrest(id: FormationId): string {
  const f = FIGURES[id];
  const line = (points: Spot[]) => poly(points.map(([x, y]) => pt(x, y)));
  const jewel = (x: number, y: number, tint: Tint) =>
    `<path d="${poly(stoneOutline(tint, x, y, 4.1), true)}" fill="${TINT_WASH[tint]}" stroke="${PRINT}" stroke-width="1.2"/>
     <circle cx="${x - 1}" cy="${y - 1}" r="1" fill="${LEAF}"/>`;
  return plate(64, 64, `
    <circle cx="32" cy="32" r="31" fill="${PIGMENT.gilt}" stroke="${PRINT}" stroke-width="2"/>
    <circle cx="32" cy="32" r="28.5" fill="none" stroke="${PRINT}" stroke-dasharray="1 2"/>
    <circle cx="32" cy="32" r="26" fill="${LEAF}" stroke="${PRINT}" stroke-width="1.4"/>
    <g transform="translate(8 16)">
      <path d="${f.grooves.map(line).join('')}" fill="none" stroke="${PRINT}" stroke-width="2"/>
      ${f.dotted ? `<path d="${line(f.dotted)}" fill="${PIGMENT.gilt}" stroke="${PRINT}"/>` : ''}
      ${(f.wells ?? []).map(([x,y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${PRINT}"/>`).join('')}
      ${f.stones.map(([x, y, tint]) => jewel(x, y, tint)).join('')}
    </g>`, { className: 'formation-crest' });
}

/** A fine line of the engraver's with a closed head at its end, the way a diagram shows a thing moving. */
function arrow(path: Pt[], r: Rand): string {
  const end = path[path.length - 1];
  const prev = path[path.length - 2];
  const a = Math.atan2(end.y - prev.y, end.x - prev.x);
  const head = [end, pt(end.x - Math.cos(a - 0.38) * 2.6, end.y - Math.sin(a - 0.38) * 2.6), pt(end.x - Math.cos(a) * 1.9, end.y - Math.sin(a) * 1.9), pt(end.x - Math.cos(a + 0.38) * 2.6, end.y - Math.sin(a + 0.38) * 2.6)];
  const shaft = path.slice(0, -1).concat([pt(end.x - Math.cos(a) * 1.6, end.y - Math.sin(a) * 1.6)]);
  return solid(pen(shaft, 0.42, { profile: EVEN, min: 0.7, r }), PRINT) + solid(poly(head, true), PRINT);
}

/**
 * A formation's figure in its cell: the ground ruled round, the grooves cut as plate II cuts the
 * board's, the stones in their tinctures, an empty point drilled, the stone the formation turns on
 * ringed in pencil, and how a stone comes or goes in a fine line with a head.
 */
function figure(id: FormationId, x: number, y: number, w: number, h: number, r: Rand): string {
  const f = FIGURES[id];
  // The figure is drawn on a 48 × 32 field and set into the cell a little reduced, so every stone, and
  // the shadow it throws, stands clear of the cell's double rule.
  const P = ([u, v]: Spot) => pt(x + w / 2 + (u - 24) * FIELD, y + h / 2 + (v - 16) * FIELD);
  let out = '';
  // The ground: the plate's paper, faintly ruled level, as a figure in a geometry is set on a tint.
  out += toneLines([x + 1.6, y + 1.6, w - 3.2, h - 3.2], 0, 1.25, () => 0.07, { r: sub(r) });
  let grooves = '';
  let lip = '';
  for (const g of f.grooves) {
    const pts = g.map(P);
    grooves += pen(pts, 1.05, { profile: EVEN, straight: true, min: 0.85, r });
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      const level = Math.abs(a.y - b.y) < 0.5;
      lip += level ? `M${n2(a.x)} ${n2(a.y + 1.1)}L${n2(b.x)} ${n2(b.y + 1.1)}` : `M${n2(a.x + 1.1)} ${n2(a.y)}L${n2(b.x + 1.1)} ${n2(b.y)}`;
    }
  }
  out += solid(grooves, PRINT) + lines(lip, 0.22, PRINT, ' opacity="0.6"');
  for (const s of f.wells ?? []) {
    const p = P(s);
    out += `<circle cx="${n2(p.x)}" cy="${n2(p.y)}" r="2.4" fill="${MARK}"/><circle cx="${n2(p.x)}" cy="${n2(p.y)}" r="1.75" fill="${PRINT}"/>`;
    out += `<circle cx="${n2(p.x)}" cy="${n2(p.y)}" r="1.98" fill="none" stroke="${PRINT}" stroke-width="0.55"/>`;
    out += `<path d="M${n2(p.x - 1.85)} ${n2(p.y + 0.75)}A2 2 0 0 0 ${n2(p.x + 0.75)} ${n2(p.y + 1.85)}" fill="none" stroke="${MARK}" stroke-width="0.25"/>`;
  }
  if (f.dotted) out += lines(poly(f.dotted.map(P)), 0.45, HAND, ' stroke-dasharray="0.4 1.3"');
  const sr = sub(r);
  for (const [u, v, tint] of f.stones) {
    const p = P([u, v]);
    out += stoneFace(p.x, p.y, STONE, tint, sr, { wash: 0.66 });
  }
  for (const s of f.rings ?? []) {
    const p = P(s);
    out += `<circle cx="${n2(p.x)}" cy="${n2(p.y)}" r="4.4" fill="none" stroke="${HAND}" stroke-width="0.5" stroke-dasharray="1.5 0.75"/>`;
  }
  for (const a of f.arrows ?? []) out += arrow(a.map(P), sub(r));
  return out;
}

/**
 * The geometer's sign at the head of the second page: a pair of dividers standing open across a mill
 * of three, their points on its two end stones, as a geometry's title page is ornamented. The legs are
 * cut as tapering blades, the far one shaded; the hinge is a turned boss with a knob above it.
 */
function dividers(cx: number, base: number, r: Rand): string {
  const span = 13;
  let out = solid(pen([pt(cx - span - 4.5, base), pt(cx + span + 4.5, base)], 1.05, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
  out += lines(`M${n2(cx - span - 4.5)} ${n2(base + 1.1)}H${n2(cx + span + 4.5)}`, 0.22, PRINT, ' opacity="0.6"');
  const sr = sub(r);
  for (const dx of [-span, 0, span]) out += stoneFace(cx + dx, base, 3, 'red', sr, { wash: 0.66 });
  const hinge = pt(cx, base - 12.5);
  const legs = [-1, 1].map((side) => {
    const foot = pt(cx + side * span, base - 3.2);
    const ax = foot.x - hinge.x;
    const ay = foot.y - hinge.y;
    const len = Math.hypot(ax, ay);
    const nx = -ay / len;
    const ny = ax / len;
    return { side, shape: [pt(hinge.x + nx * 1.1, hinge.y + ny * 1.1), pt(foot.x + nx * 0.15, foot.y + ny * 0.15), pt(foot.x + ax / len * 1.4, foot.y + ay / len * 1.4), pt(foot.x - nx * 0.15, foot.y - ny * 0.15), pt(hinge.x - nx * 1.1, hinge.y - ny * 1.1)] };
  });
  for (const { side, shape } of legs) {
    out += `<path d="${poly(shape, true)}" fill="${MARK}"/>`;
    const inside = inPoly(shape);
    out += toneLines([cx - span - 2, hinge.y - 2, span * 2 + 4, base - hinge.y + 2], side > 0 ? 70 : 110, 0.55, (x, y) => (inside(x, y) ? (side > 0 ? 0.62 : 0.2) : 0), { r: sub(r) });
    out += lines(poly([...shape, shape[0]]), 0.4, PRINT);
  }
  out += `<circle cx="${n2(hinge.x)}" cy="${n2(hinge.y)}" r="2.3" fill="${MARK}" stroke="${PRINT}" stroke-width="0.55"/>`;
  out += `<circle cx="${n2(hinge.x)}" cy="${n2(hinge.y)}" r="1.25" fill="none" stroke="${PRINT}" stroke-width="0.3"/><circle cx="${n2(hinge.x)}" cy="${n2(hinge.y)}" r="0.5" fill="${PRINT}"/>`;
  out += `<rect x="${n2(cx - 0.7)}" y="${n2(hinge.y - 4)}" width="1.4" height="1.9" fill="${MARK}" stroke="${PRINT}" stroke-width="0.4"/>`;
  out += `<circle cx="${n2(cx)}" cy="${n2(hinge.y - 4.55)}" r="0.95" fill="${MARK}" stroke="${PRINT}" stroke-width="0.45"/>`;
  return out;
}

/* ───────────── the leaves ───────────── */

/** The leaf laid on plate II: its shadow, the paper, its edge, and a few spots of age. */
const leafOn = (x: number, y: number, w: number, h: number, seed: string) => looseLeaf(x, y, w, h, rand(hash(seed)), rand(hash(`${seed}-spots`)));

const svgOf = (className: string, body: string) => plate(SW, SH, body, { className, preserve: 'none' });

let ledgerDrawn = '';
let ledgerOrder = '';

/** On a narrow page each entry takes its own illustration from the folded plate. */
export function egLedgerSketch(id: FormationId, index: number): string {
  const { cols, rows, cell } = LEDGER;
  const x = cols[Math.floor(index / 3)] + cell.dx;
  const y = rows[index % 3] + cell.dy;
  return `<svg class="sketch" viewBox="${x} ${y} ${cell.w} ${cell.h}" aria-hidden="true"><use href="#ledger-fig-${id}"/></svg>`;
}

/** The leaf under the Formation Ledger: a plate folded in three, opened out over plate II. */
export function egLedgerLeaf(pages = FORMATION_ROWS): string {
  const order = pages.flat().join(',');
  if (ledgerDrawn && ledgerOrder === order) return ledgerDrawn;
  // The leaf with the formations in their usual order may come drawn ahead (src/art/drawer.ts).
  const ahead = order === FORMATION_ROWS.flat().join(',') ? leafAhead('ledger') : null;
  if (ahead) {
    ledgerOrder = order;
    return (ledgerDrawn = ahead);
  }
  const r = rand(hash('pw-ledger'));
  const { leaf: L, cols, colW, rows, cell, key } = LEDGER;
  const page = L.w / 3;
  const folds = [L.x + page, L.x + 2 * page];
  let out = leafOn(L.x, L.y, L.w, L.h, 'pw-ledger-leaf');
  // The first fold is bound: the paper darkens into it from both sides, in upright lines.
  out += toneLines([folds[0] - 8, L.y + 1, 16, L.h - 2], 90, 1.2, (px) => 0.24 * (1 - smooth(0, 7.5, Math.abs(px - folds[0]))), { r: sub(r) });
  out += lines(`M${n2(folds[0])} ${L.y}V${L.y + L.h}`, 0.5, PRINT);
  // The second is only a crease where the third page turns out: a fine line, and two finer beside it on
  // the far side, where the paper bends away, running the leaf's whole height as the fold does.
  out += lines(`M${n2(folds[1])} ${L.y}V${L.y + L.h}`, 0.35, PRINT);
  out += lines(`M${n2(folds[1] + 1.1)} ${L.y + 1}V${L.y + L.h - 1}`, 0.16, PRINT, ' opacity="0.75"');
  out += lines(`M${n2(folds[1] + 2.4)} ${L.y + 1}V${L.y + L.h - 1}`, 0.12, PRINT, ' opacity="0.5"');
  // The running head: the Ledger's name and Measure on the left (the page's), the plate's own words on the right.
  const right = cols[2] + colW;
  out += txt(right, 34, 'Mastery · Practice · Breakthroughs', { font: FONT.fellSc, size: 6, ls: 0.6, anchor: 'end' });
  out += lines(`M${cols[0]} 39H${right}`, 0.8, PRINT) + lines(`M${cols[0]} 41H${right}`, 0.3, PRINT);
  // The figures, three to a page, each numbered in its cell's corner; a fine rule between one and the next.
  let n = 0;
  pages.forEach((row, p) => {
    row.forEach((id, i) => {
      n += 1;
      const x = cols[p] + cell.dx;
      const y = rows[i] + cell.dy;
      out += hatchShadow(x, y, cell.w, cell.h, sub(r), 1.3);
      out += `<g id="ledger-fig-${id}">`;
      out += `<rect x="${x}" y="${y}" width="${cell.w}" height="${cell.h}" fill="${MARK}"/>`;
      out += figure(id, x, y, cell.w, cell.h, sub(r));
      out += ruled(x, y, cell.w, cell.h, { width: 0.6, double: true, inset: 1.2 });
      out += '</g>';
      out += figLabel(x + cell.w - 1, y - 1.6, String(n), 4);
      if (i > 0) out += lines(`M${cols[p]} ${rows[i] - 2}H${cols[p] + colW}`, 0.3, PRINT);
    });
  });
  // The fist at the key.
  out += manicule(key.x - 4, key.y + key.h / 2, 10, sub(r));
  // At the head of the second page, the geometer's sign.
  out += dividers(L.x + page * 1.5, 60.5, sub(r));
  const note = marginNote('~~A week.~~ A winter, on the Bridge.', cols[0], 277.5, rand(hash('pw-ledger-note')), { size: 7, rotate: -1 });
  ledgerOrder = order;
  ledgerDrawn = svgOf('ledger-plate', `<g color="${PRINT}">${out}</g>${note}`);
  return ledgerDrawn;
}

let caseDrawn = '';

/** The leaf under the relic case, opened: a catalog, its specimens listed in a ruled frame. */
export function egCaseLeaf(): string {
  caseDrawn ||= leafAhead('case') ?? '';
  if (caseDrawn) return caseDrawn;
  const r = rand(hash('pw-case'));
  const { leaf: L, frame: F, key } = CASE;
  let out = leafOn(L.x, L.y, L.w, L.h, 'pw-case-leaf');
  const right = F.x + F.w;
  out += txt(right, 34, 'A Catalog of the Case', { font: FONT.fellSc, size: 6, ls: 0.6, anchor: 'end' });
  out += lines(`M${F.x} 39H${right}`, 0.8, PRINT) + lines(`M${F.x} 41H${right}`, 0.3, PRINT);
  // The frame, raised off the leaf, its ground the plate's paper; the list is the page's.
  out += hatchShadow(F.x, F.y, F.w, F.h, sub(r), 1.6);
  out += ruled(F.x, F.y, F.w, F.h, { width: 0.8, double: true, fill: MARK });
  out += manicule(key.x - 4, key.y + key.h / 2, 10, sub(r));
  const note = marginNote('Cataloged in ~~ink~~ pencil, just in case.', F.x, 279, rand(hash('pw-case-note')), { size: 7, rotate: -1 });
  caseDrawn = svgOf('case-plate', `<g color="${PRINT}">${out}</g>${note}`);
  return caseDrawn;
}

