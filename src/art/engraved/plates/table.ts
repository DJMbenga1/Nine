import { rand, hash, type Rand } from '../../rough';
import { EVEN, arcPts, dots, fill, inEllipse, inPoly, lines, n2, pen, poly, pt, smooth, solid, spline, stipple, toneLines, unique } from '../../ink';
import { millBoard, sub } from '../../motifs';
import { FONT, LEAF, MARK, PIGMENT, PRINT, foxing, stoneFace, txt, type Tint } from '../kit';

/**
 * The table, as the prototype's plate II (concepts/plate-world.ts, table()), drawn by the same code from
 * the same seed, so the screen is the picture. The plate is 480 × 300 and is shown whole, fitted to the
 * window like the study's plate I.
 *
 * What the game tells while it is played (the score and its needle, the Measure's wheel and its ports,
 * the Phenomena's needle and word, the Affliction, the beads for actions, the purse, the device, the
 * board's lines, points and stones, the hand, the relics and the keys) is drawn live by the page over
 * this plate, in the same places and the same style (../table.ts and src/engraved/table.css). Those
 * parts are still drawn here, in the prototype's order, and set aside, so every hatch the plate keeps
 * is cut exactly as the prototype cut it.
 *
 * The board's frame is drawn here and its face is not: `TABLE_FACE` is where the page's board face lies,
 * so the Classic board's points fall where the prototype drilled them.
 */

const SW = 480;
const SH = 300;

/** The board's figure on the plate, and its frame's width. */
export const TABLE_BOARD = { x: 127, y: 60, w: 226, h: 220, frame: 8 } as const;
/**
 * The square the board's face covers, in plate units: the Classic board's outer points, at 8% and 92%
 * of the face, fall on the prototype's millBoard(240, 170, 90), at 150 and 330.
 */
export const TABLE_FACE = (() => {
  const size = 180 / 0.84;
  return { x: 240 - size / 2, y: 170 - size / 2, size } as const;
})();

/** The hand's specimen tray, in plate units. */
export const TABLE_TRAY = { x: 368, y: 78, w: 90, h: 72 } as const;

/** A ruled box exactly as the prototype rules it: the fine inner rule is always 0.3. */
function ruled(x: number, y: number, w: number, h: number, o: { double?: boolean; fill?: string; width?: number } = {}): string {
  let out = `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" fill="${o.fill ?? 'none'}" stroke="${PRINT}" stroke-width="${o.width ?? 0.7}"/>`;
  if (o.double) out += `<rect x="${n2(x + 1.7)}" y="${n2(y + 1.7)}" width="${n2(w - 3.4)}" height="${n2(h - 3.4)}" fill="none" stroke="${PRINT}" stroke-width="0.3"/>`;
  return out;
}

function hatchShadow(x: number, y: number, w: number, h: number, r: Rand, off = 1.6): string {
  const inside = (px: number, py: number) => px > x + off && px < x + w + off && py > y + off && py < y + h + off && !(px < x + w && py < y + h);
  return lines(fill(inside, [x, y, w + off + 1, h + off + 1], 45, 0.62, { r }), 0.28, PRINT);
}

const fig = (x: number, y: number, n: string) => txt(x, y, `Fig. ${n}.`, { italic: true, size: 4.6, anchor: 'end' });

/** A key as the prototype prints one; here only drawn to keep the plate's hatching in step. */
function key(x: number, y: number, w: number, h: number, r: Rand): string {
  return hatchShadow(x, y, w, h, r);
}

/** The prototype's stone, without its mark; here only drawn to keep the plate's hatching in step. */
function stone(cx: number, cy: number, rad: number, tint: Tint, r: Rand): string {
  return stoneFace(cx, cy, rad, tint, r);
}

/** The relic case's ten compartments (the relics in them are the page's). */
function relicCells(x0: number, y0: number): string {
  const cell = 17.2;
  let out = '';
  for (let i = 0; i < 10; i++) {
    const x = x0 + (i % 5) * cell + cell / 2 - 1;
    const y = y0 + Math.floor(i / 5) * 19;
    out += `<rect x="${n2(x - 7.6)}" y="${n2(y - 8)}" width="15.2" height="16" fill="none" stroke="${PRINT}" stroke-width="0.3"/>`;
  }
  return out;
}

/** The plate under the table: everything the prototype drew that does not change while a Measure is played. */
export function egTablePlate(): string {
  const r = rand(hash('pw-table'));
  let out = '';
  /** What the page draws live: drawn, to keep the hatching in step, and set aside. */
  let live = '';
  const L = { x: 14, w: 106 };
  const BD = TABLE_BOARD;
  const RT = { x: 360, w: 106 };

  // ── The head: the score's gauge, the title, the phenomena.
  const g = pt(42, 47);
  out += `<path d="M${g.x - 24} ${g.y}A24 24 0 0 1 ${g.x + 24} ${g.y}Z" fill="${MARK}"/>`;
  out += toneLines([g.x - 25, g.y - 25, 50, 25], 90, 0.7, (x, y) => (Math.hypot(x - g.x, y - g.y) < 24 && Math.hypot(x - g.x, y - g.y) > 20.4 && y < g.y ? 0.65 : 0), { r: sub(r) });
  out += `<path d="M${g.x - 19} ${g.y}A19 19 0 0 1 ${g.x + 19} ${g.y}" fill="none" stroke="${PIGMENT.vermilion}" stroke-width="3" stroke-dasharray="0 49 11 100" opacity="0.7"/>`;
  let gt = '';
  for (let k = 0; k <= 30; k++) {
    const a = Math.PI + (k / 30) * Math.PI;
    const l = k % 5 ? 2.2 : 4;
    gt += `M${n2(g.x + Math.cos(a) * 19.6)} ${n2(g.y + Math.sin(a) * 19.6)}L${n2(g.x + Math.cos(a) * (19.6 - l))} ${n2(g.y + Math.sin(a) * (19.6 - l))}`;
  }
  out += lines(gt, 0.35, PRINT);
  out += solid(pen([...arcPts(g.x, g.y, 24, 24, 180, 360, 30)], 1.2, { profile: EVEN, min: 0.8, r }) + pen([pt(g.x - 25, g.y), pt(g.x + 25, g.y)], 1.2, { profile: EVEN, straight: true, r }), PRINT);
  // The needle and its hub are the page's.
  const na = Math.PI + 0.58 * Math.PI;
  live += solid(pen([pt(g.x - Math.cos(na) * 3, g.y - Math.sin(na) * 3), pt(g.x + Math.cos(na) * 18, g.y + Math.sin(na) * 18)], 1.1, { profile: (t) => 1 - t * 0.8, straight: true, min: 0.15, r }), PRINT);
  out += txt(g.x, g.y + 7.6, 'Score', { font: FONT.fellSc, size: 5, anchor: 'middle', ls: 0.5 });
  out += fig(g.x + 26, 22.5, '1');
  out += ruled(73, 22, 38, 17, { fill: MARK, width: 0.9 });
  // The title, on a slip; the board's name under it is the page's.
  out += hatchShadow(190, 19, 100, 34, r);
  out += ruled(190, 19, 100, 34, { double: true, fill: MARK, width: 1 });
  out += txt(240, 40, 'NINEFOLD', { font: FONT.fellSc, size: 12.6, anchor: 'middle', ls: 1 });
  // The phenomena: the dial's face; its needle and word are the page's.
  const pd = pt(372, 36);
  out += `<circle cx="${pd.x}" cy="${pd.y}" r="11" fill="${MARK}"/>`;
  out += solid(pen(arcPts(pd.x, pd.y, 11, 11, 0, 360, 30), 1, { profile: EVEN, min: 0.8, r }), PRINT);
  out += `<path d="M${pd.x} ${pd.y}L${pd.x + 8.6} ${pd.y + 2}A9 9 0 0 1 ${pd.x + 4} ${pd.y + 8}Z" fill="${PIGMENT.vermilion}" opacity="0.6"/>`;
  let pt2 = '';
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    pt2 += `M${n2(pd.x + Math.cos(a) * 9)} ${n2(pd.y + Math.sin(a) * 9)}L${n2(pd.x + Math.cos(a) * 7.4)} ${n2(pd.y + Math.sin(a) * 7.4)}`;
  }
  out += lines(pt2, 0.35, PRINT);
  live += solid(pen([pt(pd.x, pd.y), pt(pd.x + 3, pd.y - 8)], 0.9, { profile: (t) => 1 - t * 0.7, straight: true, r }), PRINT);
  out += txt(388, 32, 'Phenomena', { font: FONT.fellSc, size: 5.6, ls: 0.5 });
  // A pinned leaf with a sign on it.
  out += `<g transform="rotate(4 450 36)">${hatchShadow(440, 20, 22, 28, r, 1.2)}${ruled(440, 20, 22, 28, { fill: MARK, width: 0.5 })}<path d="M451 26l-5 9h10z" fill="none" stroke="${PIGMENT.lapis}" stroke-width="0.9"/><circle cx="451" cy="31.6" r="4.6" fill="none" stroke="${PIGMENT.lapis}" stroke-width="0.5"/>${lines('M443.5 40h15M443.5 42.6h15M443.5 45.2h10', 0.3, PRINT)}<circle cx="451" cy="21.6" r="1" fill="${PRINT}"/></g>`;

  // ── The left column.
  // The Measure: the wheel's rim and band; its ports, its name and its numeral are the page's.
  out += ruled(L.x, 60, L.w, 86, { width: 0.8 });
  out += fig(L.x + L.w - 2, 66, '2');
  const mw = pt(L.x + L.w / 2, 94);
  out += `<circle cx="${mw.x}" cy="${mw.y}" r="24" fill="${MARK}"/>`;
  out += toneLines([mw.x - 25, mw.y - 25, 50, 50], 90, 0.75, (x, y) => { const d = Math.hypot(x - mw.x, y - mw.y); return d < 24 && d > 18 ? 0.55 + 0.25 * smooth(mw.x - 20, mw.x + 20, x) : 0; }, { r: sub(r) });
  out += solid(pen(arcPts(mw.x, mw.y, 24, 24, 0, 360, 40), 1.1, { profile: EVEN, min: 0.85, r }) + pen(arcPts(mw.x, mw.y, 18, 18, 0, 360, 36), 0.6, { profile: EVEN, min: 0.85, r }), PRINT);
  // The actions: the tray; the beads and their count are the page's.
  out += ruled(L.x, 152, L.w, 46, { width: 0.8 });
  out += fig(L.x + L.w - 2, 158, '3');
  out += txt(L.x + 30, 163, 'Actions', { font: FONT.fellSc, size: 6, ls: 0.6 });
  out += `<rect x="${L.x + 12}" y="168" width="${L.w - 24}" height="25" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/>`;
  out += toneLines([L.x + 12, 168, L.w - 24, 25], 0, 0.7, (x, y) => (y < 170.6 || x < L.x + 14.4 ? 0.6 : 0.08), { r: sub(r) });
  for (let k = 0; k < 9; k++) {
    const bx = L.x + 22 + (k % 5) * 15.5;
    const by = 175.6 + Math.floor(k / 5) * 11;
    live += lines(fill(inEllipse(bx + 1, by + 1.4, 4, 3), [bx - 4, by - 3, 10, 8], 135, 0.55, { r, keep: (x, y) => !inEllipse(bx, by, 4, 4)(x, y) }), 0.3, PRINT);
    live += toneLines([bx - 4, by - 4, 8, 8], 90, 0.7, (x, y) => (inEllipse(bx, by, 3.9, 3.9)(x, y) ? 0.3 : 0), { r: sub(r) });
  }
  // The purse: the bag; what is in the purse and the bag is the page's.
  out += ruled(L.x, 204, L.w, 44, { width: 0.8 });
  out += fig(L.x + L.w - 2, 210, '4');
  const bag = spline([pt(34, 236), pt(24, 229), pt(26, 216), pt(36, 212), pt(48, 217), pt(50, 229), pt(42, 237)], 4);
  out += lines(fill(inEllipse(40, 237, 14, 2.4), [26, 234, 28, 6], 0, 0.6, { r }), 0.3, PRINT);
  out += `<path d="${poly(bag, true)}" fill="${MARK}"/>`;
  out += toneLines([22, 208, 32, 32], 80, 0.8, (x, y) => (inPoly(bag)(x, y) ? 0.2 + 0.55 * smooth(28, 50, x + (y - 222) * 0.3) : 0), { r: sub(r), wave: 0.2 });
  out += solid(pen([...bag, bag[0]], 0.7, { profile: EVEN, min: 0.8, r }), PRINT);
  out += `<path d="M34 213l-3 -5l4 1.6l2.4 -2.6l1 3.6l4 -1l-2.6 4z" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/>` + lines(`M32.6 214q5 1.6 10 -0.6`, 0.9, PRINT);
  // The device: its panel; the device in it is the page's.
  out += ruled(L.x, 254, L.w, 26, { width: 0.8 });
  const cf = { x: L.x + 6, y: 258 };
  live += solid(pen([pt(cf.x, cf.y + 18), pt(cf.x, cf.y + 2), pt(cf.x + 26, cf.y + 2), pt(cf.x + 26, cf.y + 18)], 0.9, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
  for (let k = 0; k < 4; k++) {
    const bx = cf.x + 4.4 + k * 5.8;
    const bh = 5 + (k % 2) * 1.6;
    const bell = [pt(bx - 2.2, cf.y + 4 + bh), pt(bx - 1.6, cf.y + 5), pt(bx, cf.y + 4), pt(bx + 1.6, cf.y + 5), pt(bx + 2.2, cf.y + 4 + bh)];
    live += toneLines([bx - 2.4, cf.y + 3.6, 5, bh + 2], 90, 0.55, (x, y) => (inPoly(bell)(x, y) && x > bx ? 0.6 : 0), { r: sub(r) });
  }

  // ── The board, as a figure: an oak frame round a pale ground. Its lines, points and stones are the page's.
  out += ruled(BD.x, BD.y, BD.w, BD.h, { width: 1 });
  out += fig(BD.x + BD.w - 2, BD.y - 2.4, '5');
  const fw = BD.frame;
  const inner = { x: BD.x + fw, y: BD.y + fw, w: BD.w - fw * 2, h: BD.h - fw * 2 };
  out += toneLines([BD.x, BD.y, BD.w, BD.h], 0, 0.9, (x, y) => {
    const inFrame = !(x > inner.x && x < inner.x + inner.w && y > inner.y && y < inner.y + inner.h);
    if (!inFrame) return 0;
    return y < inner.y ? 0.35 : x < inner.x ? 0.5 : x > inner.x + inner.w ? 0.75 : 0.82;
  }, { r: sub(r), wave: 0.35 });
  out += toneLines([BD.x, BD.y, BD.w, BD.h], 90, 0.9, (x, y) => {
    const side = (x < inner.x || x > inner.x + inner.w) && y > inner.y && y < inner.y + inner.h;
    return side ? (x < inner.x ? 0.5 : 0.75) : 0;
  }, { r: sub(r), wave: 0.35 });
  out += `<rect x="${inner.x}" y="${inner.y}" width="${inner.w}" height="${inner.h}" fill="${MARK}" stroke="${PRINT}" stroke-width="0.8"/>`;
  out += lines(`M${BD.x} ${BD.y}L${inner.x} ${inner.y}M${BD.x + BD.w} ${BD.y}L${inner.x + inner.w} ${inner.y}M${BD.x} ${BD.y + BD.h}L${inner.x} ${inner.y + inner.h}M${BD.x + BD.w} ${BD.y + BD.h}L${inner.x + inner.w} ${inner.y + inner.h}`, 0.5, PRINT);
  out += dots(stipple(BD.x + BD.w / 2, BD.y + BD.h / 2, 80, 80, 260, sub(r), 0.9), 0.32, PRINT, ' opacity="0.3"');
  const C = pt(BD.x + BD.w / 2, BD.y + BD.h / 2);
  const mb = millBoard(C.x, C.y, 90);
  const P = mb.points;
  let gr = '';
  for (const [a, b] of mb.lines) gr += pen([P[a], P[b]], 1.5, { profile: EVEN, straight: true, min: 0.85, r });
  live += gr;
  // The rose's ball is cut from its own draw.
  sub(r);
  const pr = sub(r);
  for (const [i, t] of [[0, 'green'], [1, 'green'], [2, 'green'], [7, 'green'], [6, 'green'], [5, 'green'], [3, 'red'], [10, 'red'], [12, 'red'], [20, 'blue']] as [number, Tint][]) live += stone(P[i].x, P[i].y, 9, t, pr);
  P.forEach((p, i) => {
    if ([0, 1, 2, 3, 5, 6, 7, 10, 12, 20].includes(i)) return;
    live += lines(fill(inEllipse(p.x, p.y, 4.1, 4.1), [p.x - 4, p.y - 4, 8, 8], 45, 0.7, { r: pr, keep: (x, y) => x - p.x + (y - p.y) > 2.4 }), 0.3, MARK);
  });

  // ── The right column.
  // The hand, as a specimen tray of four compartments; the stones in it are the page's.
  out += ruled(RT.x, 60, RT.w, 110, { width: 0.8 });
  out += fig(RT.x + RT.w - 2, 66, '6');
  out += txt(RT.x + RT.w / 2, 72, 'Your Hand', { font: FONT.fellSc, size: 6, anchor: 'middle', ls: 0.6 });
  const tray = TABLE_TRAY;
  out += `<rect x="${tray.x}" y="${tray.y}" width="${tray.w}" height="${tray.h}" fill="${MARK}"/>`;
  out += toneLines([tray.x, tray.y, tray.w, tray.h], 0, 0.75, (x, y) => {
    const mx = tray.x + tray.w / 2;
    const my = tray.y + tray.h / 2;
    if (x < tray.x + 3.5 || x > tray.x + tray.w - 3.5 || y < tray.y + 3.5 || y > tray.y + tray.h - 3.5) return 0.62;
    if (Math.abs(x - mx) < 1.3 || Math.abs(y - my) < 1.3) return 0.62;
    const cx0 = x < mx ? tray.x + 3.5 : mx + 1.3;
    const cy0 = y < my ? tray.y + 3.5 : my + 1.3;
    return (x - cx0 < 3 || y - cy0 < 3) ? 0.42 : 0.04;
  }, { r: sub(r) });
  out += `<rect x="${tray.x}" y="${tray.y}" width="${tray.w}" height="${tray.h}" fill="none" stroke="${PRINT}" stroke-width="0.9"/>`;
  const hr = sub(r);
  for (const [cx, cy, t] of [[0, 0, 'blue'], [1, 0, 'red'], [0, 1, 'blue']] as [number, number, Tint][]) {
    const x = tray.x + 3.5 + cx * (tray.w / 2 - 2.2) + (tray.w / 2 - 4.8) / 2;
    const y = tray.y + 3.5 + cy * (tray.h / 2 - 2.2) + 13;
    live += stone(x, y, 8.6, t, hr);
  }
  live += key(RT.x + 26, 154, RT.w - 52, 11, r);
  // The relics, catalogued in a case; the relics, their count and the starter's slip are the page's.
  out += ruled(RT.x, 176, RT.w, 72, { width: 0.8 });
  out += fig(RT.x + RT.w - 2, 182, '7');
  out += txt(RT.x + RT.w / 2 - 4, 188, 'Relics', { font: FONT.fellSc, size: 6, anchor: 'middle', ls: 0.6 });
  sub(r);
  out += relicCells(RT.x + 10, 214);
  // The keys are the page's.
  live += key(RT.x + 18, 253, RT.w - 36, 11, r);
  live += key(RT.x + 4, 268, RT.w / 2 - 7, 11, r);
  live += key(RT.x + RT.w / 2 + 3, 268, RT.w / 2 - 7, 11, r);
  void live;

  // ── The leaf: paper, the impression of the plate, the picture and its number.
  const lr = rand(6);
  const leaf = `<rect width="${SW}" height="${SH}" fill="${LEAF}"/>${foxing(lr, SW, SH)}`
    + `<rect x="4.5" y="4.5" width="${SW - 9}" height="${SH - 9}" rx="3" fill="${MARK}" stroke="#b9a274" stroke-width="0.55"/>`
    + `<path d="M5.7 ${SH - 6}V7.4Q5.7 5.7 7.4 5.7H${SW - 6}" fill="none" stroke="#f8f1de" stroke-width="0.7" opacity="0.9"/>`;
  const number = txt(SW - 14, 13.4, 'Pl. II.', { italic: true, size: 6.2, anchor: 'end' });
  return unique(`<svg class="table-plate" viewBox="0 0 ${SW} ${SH}" preserveAspectRatio="none" aria-hidden="true" data-engraved="" color="${PRINT}">${leaf}<g color="${PRINT}">${out}</g>${number}</svg>`);
}
