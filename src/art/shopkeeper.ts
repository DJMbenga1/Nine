import { INK as painted } from './palette';
import { ENGRAVED } from '../edition';
import { LEAF, MARK, PRINT, RUBRIC } from './engrave/tincture';
import { blob, curve, fill, inPoly, n2, pen, poly, pt, stipple, TAPER, ARRIVE, SWELL } from './ink';
import { jit, rand, roughCircle, type Pt, type Rand } from './rough';

/**
 * The Shopkeeper, drawn for the new look.
 *
 * Still small, top-heavy and very interested in you: the great left eye and the small right one
 * under its monocle, the ears like a bat's, the long hooked nose, the crooked grin with its one gold
 * tooth, and the hat that keeps going. What is new is the wear of a very long life in one coat:
 *
 *   - the coat has been altered more than once: the left sleeve is from another coat altogether,
 *     sewn in with gilt thread, and the right elbow is patched in leather;
 *   - three keys on a ring at his lapel, none of which fits anything in the shop that anyone knows of;
 *   - spectacles far too small for his eyes, pushed up on the hatband where they help nobody;
 *   - a pocket instrument in his hand, open, whose needle points at things nobody else can see;
 *   - the hat dented, patched and stacked, a feather with a broken barb, a frayed brim.
 *
 * The parts the game moves keep their names: `.eye` with its `.pupil` and `.lid` (the pointer is
 * followed and he blinks), `.brow`, `.mouth`, `.hat`, `.chain`. New are his moods (`data-mood` on
 * `.trader`, see style.css): mouths for each (`.m-*`), wrinkles that show when he is momentarily
 * ancient (`.ancient`), the iris that widens and narrows (`.iris`), and the arm that points at what
 * you are looking at (`.arm-point`, turned by `--aim`).
 *
 * Light comes from his lamps, up and to the left: shade falls on the right of every form.
 */

// Keep the original pen strokes and stippling. Leave the face light, with
// hand color reserved for the feather, coat lining and small metal fittings.
const INK = ENGRAVED ? {
  ...painted, lacquer: PRINT, umber: '#514334', bone: LEAF, vellum: MARK,
  lapis: '#41434a', oxblood: RUBRIC, brass: '#ad843b', gilt: '#ebce87',
} : painted;

const SKIN = INK.vellum;
const LINE = INK.lacquer;

const stroke = (d: string, width: number, color: string = LINE, more = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${more}/>`;
const shape = (d: string, fillColor: string, width = 2.6, line: string = LINE, more = '') =>
  `<path d="${d}" fill="${fillColor}" stroke="${line}" stroke-width="${width}" stroke-linejoin="round"${more}/>`;
const ink = (d: string, color: string = LINE, more = '') => (d ? `<path d="${d}" fill="${color}"${more}/>` : '');

/** Points as a list of pairs. */
const P = (...xy: number[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i < xy.length; i += 2) out.push(pt(xy[i], xy[i + 1]));
  return out;
};

/** Short strokes fanning from a point: crow's feet, a fold's end, the stitches of a darn. */
function fan(x: number, y: number, angles: readonly number[], length: number, r: Rand): string {
  return angles
    .map((a) => {
      const rad = (a * Math.PI) / 180;
      const len = length * (0.75 + r() * 0.4);
      const bend = jit(r) * 1.2;
      return curve([pt(x, y), pt(x + Math.cos(rad) * len * 0.55 + bend, y + Math.sin(rad) * len * 0.55 + bend), pt(x + Math.cos(rad) * len, y + Math.sin(rad) * len)]);
    })
    .join('');
}

/** Cross-stitches along a line: a patch sewn on by someone in a hurry. */
function crossStitches(pts: readonly Pt[], size: number, r: Rand): string {
  return pts
    .map((p) => {
      const s = size * (0.8 + r() * 0.4);
      const tilt = jit(r) * 0.4;
      return `M${n2(p.x - s)} ${n2(p.y - s + tilt)}L${n2(p.x + s)} ${n2(p.y + s)}M${n2(p.x + s)} ${n2(p.y - s)}L${n2(p.x - s + tilt)} ${n2(p.y + s)}`;
    })
    .join('');
}

/** Points along a polyline, `count` of them evenly spread, ends excluded. */
function along(pts: readonly Pt[], count: number): Pt[] {
  const lengths = [0];
  for (let i = 1; i < pts.length; i++) lengths.push(lengths[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const total = lengths[lengths.length - 1];
  const out: Pt[] = [];
  for (let k = 1; k <= count; k++) {
    const at = (total * k) / (count + 1);
    let i = 1;
    while (i < lengths.length - 1 && lengths[i] < at) i++;
    const t = (at - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
    out.push(pt(pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t, pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t));
  }
  return out;
}

/* ───────────── the coat ───────────── */

const COAT = P(44, 362, 50, 300, 56, 262, 68, 240, 92, 224, 136, 214, 184, 214, 220, 224, 246, 240, 262, 268, 272, 362);
/** The left upper arm, in a sleeve from another coat, hanging to the elbow below the counter. */
const SLEEVE_L = P(96, 225, 74, 233, 60, 256, 52, 284, 50, 306, 60, 318, 76, 314, 86, 296, 92, 272, 100, 250, 106, 236);
/** The right upper arm, out to the elbow; the forearm is the pointing arm, which turns there. */
const ARM_R = P(218, 226, 238, 232, 262, 244, 284, 256, 300, 266, 300, 286, 284, 292, 262, 282, 238, 268, 220, 252);
/** Where the pointing arm turns. */
export const ELBOW = { x: 292, y: 272 } as const;
/** The opening of the coat, where the waistcoat shows. */
const OPENING = P(136, 216, 184, 216, 178, 300, 142, 300);
const LAPEL_L = P(138, 214, 112, 224, 102, 232, 112, 240, 106, 250, 132, 300, 146, 300, 150, 260, 144, 230);
const LAPEL_R = P(182, 214, 210, 226, 220, 234, 210, 242, 214, 252, 188, 300, 174, 300, 170, 260, 176, 230);

function coat(r: Rand, sleeve: string): string {
  // Smooth over the shoulders, straight across the bottom where the counter hides it.
  const coatD = `${curve(COAT)}Z`;
  const insideCoat = inPoly(COAT);
  // Shade by the fall of the cloth: long strokes down the coat, closer on the side away from the lamps.
  const shade = fill(insideCoat, [44, 210, 232, 152], 84, 5.2, { r, jag: 0.6, keep: (x, y) => x > 168 || y > 270 });
  const deep = fill(insideCoat, [44, 210, 232, 152], 96, 3.6, { r, jag: 0.6, keep: (x) => x > 214 });
  // The waistcoat, oxblood, and its two remaining buttons that do not match.
  const waist = shape(poly(OPENING, true), INK.oxblood, 2.2);
  const waistShade = fill(inPoly(OPENING), [136, 216, 48, 84], 70, 3, { r, jag: 0.4, keep: (x) => x > 166 });
  const brassButton = `<path d="${roughCircle(160, 288, 4.6, r, 0.3, 9)}" fill="${INK.brass}" stroke="${LINE}" stroke-width="1.5"/>${stroke('M158 286.6l3.4 2.8', 0.9, INK.gilt)}`;
  // The middle button is gone; its threads are not.
  const threads = stroke(curve(P(159, 268, 157, 273, 159.5, 277)) + curve(P(161, 268, 163.5, 272, 162, 276.5)), 0.9, INK.bone);
  const shirt = shape(poly(P(140, 216, 152, 214, 150, 234), true), INK.bone, 1.8) + shape(poly(P(180, 216, 168, 214, 170, 234), true), INK.bone, 1.8);
  // His cravat, lapis, tied in a hurry centuries ago and never since, with a pin.
  const cravat = shape(blob(P(148, 222, 160, 218, 172, 222, 174, 236, 166, 248, 168, 262, 160, 266, 152, 262, 154, 248, 146, 236)), INK.lapis, 2.2)
    + stroke(curve(P(156, 226, 160, 240, 158, 256)) + curve(P(165, 228, 163, 244)), 1.1, LINE, ' opacity="0.55"')
    + `<path d="${roughCircle(162, 240, 2.6, r, 0.2, 7)}" fill="${INK.bone}" stroke="${LINE}" stroke-width="1.1"/>`;
  const lapels = [LAPEL_L, LAPEL_R].map((lapel) => shape(poly(lapel, true), INK.umber, 2.4)).join('');
  // Chain-stitch in gilt along the edge of each lapel: the one extravagance.
  const edgeL = P(138, 216, 112, 225, 103, 232, 112, 240, 106, 250, 132, 298);
  const edgeR = P(182, 216, 210, 227, 219, 234, 210, 242, 214, 252, 188, 298);
  const chain = stroke(poly(edgeL.map((p) => pt(p.x + 2.4, p.y + 0.8))) + poly(edgeR.map((p) => pt(p.x - 2.4, p.y + 0.8))), 1.25, INK.gilt, ' stroke-dasharray="2.4 1.8" opacity="0.85"');
  const lapelShade = fill(inPoly(LAPEL_R), [170, 214, 52, 88], 62, 3.2, { r, jag: 0.4 });
  // The breast pocket, and the shoulder seam on the right, sewn in vellum thread.
  const pocket = stroke('M214 262 L240 258', 2.2) + stroke('M215 264.5 L239 260.5', 0.9, INK.vellum, ' opacity="0.5" stroke-dasharray="2 2"');
  const seam = stroke(curve(P(220, 226, 230, 236, 238, 250)), 1, INK.vellum, ' stroke-dasharray="2.4 2.2" opacity="0.45"');
  return `${shape(coatD, INK.umber, 3)}
    ${stroke(shade, 1.1, LINE, ' opacity="0.5"')}${stroke(deep, 1.1, LINE, ' opacity="0.45"')}
    ${sleeve}
    ${waist}${stroke(waistShade, 1, LINE, ' opacity="0.4"')}${threads}${brassButton}
    ${lapels}${stroke(lapelShade, 1, LINE, ' opacity="0.45"')}${chain}${shirt}${cravat}${pocket}${seam}`;
}

/** The left sleeve, which is not this coat's: a darker, finer cloth, ribbed, and sewn in with gilt. */
function sleeveLeft(r: Rand): string {
  const d = blob(SLEEVE_L);
  const ribs = fill(inPoly(SLEEVE_L), [48, 222, 60, 100], 8, 3.4, { r, jag: 0.3 });
  const seamPts = P(96, 226, 100, 240, 104, 252);
  const stitches = along(P(95, 223, 99, 238, 104, 254, 106, 262), 6)
    .map((p) => `M${n2(p.x - 3)} ${n2(p.y - 1)}L${n2(p.x + 3)} ${n2(p.y + 1.4)}`)
    .join('');
  return `${shape(d, INK.lapis, 3)}${ink(d, INK.lacquer, ' opacity="0.55"')}
    ${stroke(ribs, 0.9, INK.lacquer, ' opacity="0.7"')}
    ${stroke(curve(seamPts), 1.4, LINE)}${stroke(stitches, 1.3, INK.gilt, ' opacity="0.9"')}`;
}

/** The right upper arm, out from the shoulder to the elbow. */
function armRight(r: Rand): string {
  const d = blob(ARM_R);
  const shade = fill(inPoly(ARM_R), [218, 224, 84, 70], 40, 3.4, { r, jag: 0.4, keep: (x, y) => y > 250 + (x - 220) * 0.3 });
  return `${shape(d, INK.umber, 3)}${stroke(shade, 1.1, LINE, ' opacity="0.5"')}`;
}

/* ───────────── what he carries ───────────── */

/** Three keys on a ring through his lapel's buttonhole: one long, one stout, one with two ends. */
function keys(r: Rand): string {
  const ring = `<path d="${roughCircle(196, 252, 4.4, r, 0.25, 10)}" fill="none" stroke="${INK.brass}" stroke-width="1.8"/>`;
  // The long key: a trefoil bow and a toothy bit.
  const long = `<g transform="rotate(8 196 256)">
      ${shape('M194.4 256 L194.4 282 L197.6 282 L197.6 256 Z', INK.brass, 1.2)}
      ${shape('M196 282 l0 6 l5 0 l0 -2 l-2 0 l0 -1.6 l2 0 l0 -2.4 Z', INK.brass, 1.1)}
      ${[[-3.4, 0], [3.4, 0], [0, -3.2]].map(([dx, dy]) => `<circle cx="${196 + dx}" cy="${259.6 + dy}" r="2.6" fill="${INK.brass}" stroke="${LINE}" stroke-width="1"/>`).join('')}
    </g>`;
  // The stout key, iron, square-bowed.
  const stout = `<g transform="rotate(-24 196 256)">
      ${shape('M192.6 257 h6.8 v6.4 h-6.8 Z', INK.lacquer, 1, INK.vellum)}
      ${shape('M194.8 263 h2.4 v10 h-2.4 Z', INK.lacquer, 1, INK.vellum)}
      ${shape('M197 268 h3.4 v5 h-3.4 Z', INK.lacquer, 1, INK.vellum)}
    </g>`;
  // The third has a bit at each end, so it would open two locks at once, if it opened any.
  const twice = `<g transform="rotate(34 196 256)">
      ${shape('M195.2 257 h2 v17 h-2 Z', INK.gilt, 0.9)}
      ${shape('M197 259 h3 v3 h-3 Z', INK.gilt, 0.9)}
      ${shape('M197 269 h3 v3.6 h-3 Z', INK.gilt, 0.9)}
      <circle cx="196.2" cy="257" r="1.7" fill="${INK.gilt}" stroke="${LINE}" stroke-width="0.9"/>
    </g>`;
  return `<g class="keys">${stout}${long}${twice}${ring}</g>`;
}

/**
 * The pocket instrument in his left hand, its lid open: a compass, or something like one. The needle
 * (`.needle`) is free to turn: when he is uneasy it swings to point at something nobody else sees.
 */
function pocketInstrument(r: Rand): string {
  const cx = 116;
  const cy = 247;
  const lid = shape(`M${cx - 11} ${cy - 13} C${cx - 10} ${cy - 21} ${cx + 10} ${cy - 23} ${cx + 12} ${cy - 15} C${cx + 6} ${cy - 11} ${cx - 6} ${cy - 10} ${cx - 11} ${cy - 13} Z`, INK.brass, 1.6);
  const lidInside = ink(`M${cx - 8.4} ${cy - 13.4} C${cx - 7} ${cy - 18.6} ${cx + 8} ${cy - 19.6} ${cx + 9.4} ${cy - 15} C${cx + 4} ${cy - 12.6} ${cx - 4} ${cy - 12} ${cx - 8.4} ${cy - 13.4} Z`, INK.gilt, ' opacity="0.7"');
  const body = `<path d="${roughCircle(cx, cy, 10.5, r, 0.25, 14)}" fill="${INK.brass}" stroke="${LINE}" stroke-width="1.8"/>`;
  const face = `<path d="${roughCircle(cx, cy, 7.6, r, 0.15, 14)}" fill="${INK.bone}" stroke="${INK.umber}" stroke-width="0.9"/>`;
  const ticks = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    const inner = i % 2 ? 6.2 : 5;
    return `M${n2(cx + Math.cos(a) * inner)} ${n2(cy + Math.sin(a) * inner)}L${n2(cx + Math.cos(a) * 7.2)} ${n2(cy + Math.sin(a) * 7.2)}`;
  }).join('');
  const needle = `<g class="needle" style="transform-origin:${cx}px ${cy}px">
      ${ink(`M${cx} ${cy - 6.4} L${cx + 1.6} ${cy} L${cx} ${cy + 0.6} L${cx - 1.6} ${cy} Z`, INK.oxblood)}
      ${ink(`M${cx} ${cy + 6.4} L${cx + 1.4} ${cy} L${cx - 1.4} ${cy} Z`, LINE)}
    </g>`;
  const bow = `<path d="${roughCircle(cx + 1, cy - 12.6, 2.4, r, 0.2, 8)}" fill="none" stroke="${INK.brass}" stroke-width="1.5"/>`;
  return `${lid}${lidInside}${bow}${body}${face}${stroke(ticks, 0.8, INK.umber)}${needle}<circle cx="${cx}" cy="${cy}" r="1.2" fill="${INK.brass}"/>`;
}

/** His left hand, holding the instrument up to consult it; the cuff of a shirt worn through. */
function handLeft(r: Rand): string {
  // The forearm rises from below the counter, in the borrowed sleeve.
  const forearm = P(52, 302, 58, 320, 76, 320, 98, 292, 116, 270, 104, 258, 86, 270, 64, 288);
  const cuff = blob(P(94, 260, 104, 254, 116, 258, 120, 268, 112, 274, 100, 272));
  const fray = fan(104, 272, [100, 115, 80, 125], 4.6, r) + fan(114, 272, [70, 95], 4, r);
  const palm = blob(P(100, 258, 104, 246, 114, 240, 126, 244, 130, 254, 126, 264, 112, 268));
  // The fingers wrapped round the case from below, the thumb over its rim.
  const fingers = [0, 1, 2].map((i) => {
    const y = 254 + i * 4.4;
    return shape(blob(P(121, y - 2.2, 128.5, y - 2.6, 131, y + 0.2, 128, y + 2.6, 121, y + 2.2)), SKIN, 1.6);
  }).join('');
  const thumb = shape(blob(P(104, 246, 106, 236, 112, 232, 116, 236, 112, 244)), SKIN, 1.6);
  const knuckles = stroke(curve(P(124, 252.6, 126, 253.6)) + curve(P(124.6, 257.2, 126.6, 258)) + curve(P(124, 261.6, 126, 262.4)), 0.9, INK.umber);
  // One ring, too big, turned so the stone faces in.
  const ring = stroke('M124 256.8 l0.4 4.2', 2.4, INK.gilt) + stroke('M124 256.8 l0.4 4.2', 0.6, LINE, ' opacity="0.6"');
  return `${shape(poly(forearm, true), INK.lapis, 3)}${ink(poly(forearm, true), INK.lacquer, ' opacity="0.55"')}
    ${stroke(fill(inPoly(forearm), [50, 256, 68, 66], -38, 3.4, { r, jag: 0.3 }), 0.9, INK.lacquer, ' opacity="0.7"')}
    ${stroke(curve(P(60, 304, 70, 300, 80, 304)), 1.4, LINE, ' opacity="0.8"')}
    ${shape(cuff, INK.bone, 1.8)}${stroke(fray, 0.8, INK.bone)}
    ${shape(palm, SKIN, 2.2)}
    ${pocketInstrument(r)}
    ${fingers}${knuckles}${ring}${thumb}`;
}

/**
 * His right forearm and hand, raised with one finger up, the way he stops a conversation to remember
 * something. The group turns at the elbow (`--aim`) to point at a ware you have picked out.
 */
function handRight(r: Rand): string {
  const arm = P(276, 284, 268, 258, 264, 234, 266, 220, 280, 214, 294, 220, 300, 240, 306, 260, 309, 276, 298, 290, 284, 291);
  const forearm = blob(arm);
  const shade = fill(inPoly(arm), [262, 212, 50, 82], 70, 3.2, { r, jag: 0.4, keep: (x) => x > 284 });
  // The elbow, patched in leather by someone who had leather and not much else.
  const patch = blob(P(288, 262, 301, 264, 307, 276, 300, 287, 288, 285, 282, 274));
  const patchStitch = along(P(287, 263, 301, 265, 306, 276, 299, 286, 288, 284, 283, 274, 287, 263), 10);
  const elbow = `${shape(patch, INK.brass, 1.8)}${ink(patch, INK.umber, ' opacity="0.45"')}
    ${stroke(stipple(294, 275, 7, 7, 14, r, 1), 1, INK.umber, ' opacity="0.7"')}
    ${stroke(patchStitch.map((p) => `M${n2(p.x)} ${n2(p.y)}h0.01`).join(''), 1.5, INK.bone, ' opacity="0.8"')}`;
  // A turned-back cuff, oxblood, like the arm that reaches for your coins.
  const cuff = shape(blob(P(262, 222, 270, 214, 284, 212, 294, 218, 292, 230, 278, 230, 264, 232)), INK.oxblood, 2.2);
  const cuffLine = stroke(curve(P(266, 226, 278, 224, 291, 224)), 1, LINE, ' opacity="0.5"');
  const lace = fan(276, 212, [-100, -80, -120, -60], 4.4, r);
  const fist = blob(P(266, 212, 264, 200, 270, 190, 282, 188, 292, 194, 294, 206, 288, 214, 276, 216));
  // Curled fingers across the front of the fist; the index finger up.
  const curled = [0, 1, 2].map((i) => {
    const y = 196 + i * 5.6;
    return shape(blob(P(268, y, 280, y - 1.2, 289, y + 0.6, 286, y + 4.6, 272, y + 4.4)), SKIN, 1.5);
  }).join('');
  const index = shape(blob(P(268.5, 192, 267.5, 176, 268.5, 160, 272, 152, 276.5, 152, 279, 158, 278, 176, 277.5, 192)), SKIN, 1.8);
  const nail = stroke(curve(P(271.4, 157, 273.6, 155, 276.2, 157)), 1, INK.umber);
  const joint = stroke(curve(P(270, 172, 273, 173.4, 276.6, 172)) + curve(P(270.4, 182, 273, 183, 276, 182)), 0.9, INK.umber);
  const thumb = shape(blob(P(266, 206, 262, 198, 264, 190, 270, 188, 274, 194, 272, 204)), SKIN, 1.6);
  const shadeHand = stroke(fill(inPoly(P(282, 188, 292, 194, 294, 206, 288, 214, 282, 214)), [280, 186, 16, 30], 60, 2.4, { r, jag: 0.3 }), 0.8, INK.umber, ' opacity="0.7"');
  return `<g class="arm-point">
      ${shape(forearm, INK.umber, 3)}${stroke(shade, 1.1, LINE, ' opacity="0.5"')}${elbow}
      ${shape(fist, SKIN, 2.2)}${shadeHand}${curled}${index}${nail}${joint}${thumb}
      ${stroke(lace, 0.9, INK.bone)}${cuff}${cuffLine}
    </g>`;
}

/* ───────────── the head ───────────── */

const HEAD = P(102, 104, 90, 132, 86, 162, 94, 194, 112, 218, 138, 232, 166, 237, 192, 229, 214, 211, 230, 184, 236, 152, 232, 122, 220, 100, 160, 90);

function ears(r: Rand): string {
  // His left ear (on the right of the picture) has a nick out of its rim; his right ear a fold at the tip.
  const earL = blob(P(92, 138, 64, 118, 40, 104, 30, 98, 34, 116, 40, 140, 50, 158, 70, 170, 92, 174));
  const nick = shape('M50 108 L58 116 L52 118 Z', INK.lacquer, 0.6);
  const innerL = curve(P(84, 146, 64, 130, 46, 116, 46, 138, 62, 156, 84, 164));
  const shadeL = fill(inPoly(P(84, 148, 64, 132, 48, 120, 48, 138, 62, 154, 84, 162)), [44, 116, 42, 50], 30, 2.6, { r, jag: 0.4 });
  const earR = blob(P(228, 130, 254, 114, 284, 98, 296, 92, 292, 112, 282, 140, 262, 160, 240, 170, 228, 168));
  const fold = shape(blob(P(283, 99, 296, 92, 299, 106, 289, 113)), SKIN, 2.2) + stroke(curve(P(286, 103, 292, 102, 295, 106)), 1, INK.umber);
  const innerR = curve(P(236, 148, 256, 132, 278, 114, 276, 134, 258, 152, 238, 160));
  const shadeR = fill(inPoly(P(238, 148, 258, 132, 276, 118, 274, 134, 258, 150, 238, 158)), [236, 114, 42, 48], 30, 2.2, { r, jag: 0.4 });
  const tuft = stroke(fan(250, 142, [-150, -130, -170], 9, r) + fan(70, 150, [-20, -40, 0], 8, r), 1, INK.bone);
  const earring = `<path d="${roughCircle(48, 160, 6, r, 0.4, 8)}" fill="none" stroke="${INK.gilt}" stroke-width="2.4"/>`;
  return `${shape(earL, SKIN, 2.6)}${nick}${stroke(innerL, 1.6, INK.umber)}${stroke(shadeL, 1.1, INK.umber, ' opacity="0.6"')}
    ${shape(earR, SKIN, 2.6)}${stroke(innerR, 1.6, INK.umber)}${stroke(shadeR, 1.1, INK.umber, ' opacity="0.7"')}${fold}
    ${tuft}${earring}`;
}

/** White hair escaping from under the hat on both sides, in tufts that have given up. */
function hair(r: Rand): string {
  const tufts = (x: number, y: number, dir: 1 | -1) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = (dir > 0 ? -20 : 200) + (i - 2.5) * 16 * dir + jit(r) * 6;
      const rad = (a * Math.PI) / 180;
      const len = 14 + r() * 10;
      const x0 = x + jit(r) * 5;
      const y0 = y + i * 3.2;
      return pen(P(x0, y0, x0 + Math.cos(rad) * len * 0.5, y0 + Math.sin(rad) * len * 0.5 - 3, x0 + Math.cos(rad) * len, y0 + Math.sin(rad) * len), 4.2, { profile: TAPER, r, min: 0.05 });
    }).join('');
  const d = tufts(98, 104, -1) + tufts(224, 98, 1);
  return `${ink(d, INK.bone, ` stroke="${LINE}" stroke-width="0.9"`)}`;
}

function face(r: Rand): string {
  const headD = blob(HEAD);
  const insideHead = inPoly(HEAD);
  // Shade on the right cheek and under the brim of his hat, cut along the curve of the face.
  const shade = fill(insideHead, [86, 90, 152, 150], 64, 3.6, { r, jag: 0.5, keep: (x, y) => x > 200 + (y - 160) * 0.2 || y < 112 });
  const jaw = fill(insideHead, [100, 200, 132, 40], 20, 3, { r, jag: 0.5, keep: (x, y) => y > 220 - (x - 160) * 0.1 && x > 150 });
  const cheekL = `<ellipse cx="106" cy="186" rx="13" ry="8" fill="${INK.oxblood}" opacity="0.14"/>`;
  const cheekR = `<ellipse cx="214" cy="178" rx="9" ry="6.5" fill="${INK.oxblood}" opacity="0.13"/>`;
  // Lines a long life leaves: at the eyes, and from the nose to the corners of his grin.
  const crows = fan(98, 146, [160, 180, 200], 9, r) + fan(219, 136, [0, -20, 20], 8, r);
  const bags = curve(P(104, 168, 126, 176, 150, 164)) + curve(P(182, 158, 196, 163, 212, 154));
  const smile = curve(P(146, 190, 120, 188, 106, 200)) + curve(P(186, 194, 206, 186, 214, 196));
  const chin = curve(P(154, 228, 164, 230.5, 174, 227));
  const stubble = stipple(166, 226, 18, 6, 22, r, 1.1);
  // Momentarily ancient: what the light usually hides.
  const ancient = stroke(
    curve(P(100, 176, 122, 184, 148, 174)) + curve(P(180, 166, 198, 171, 214, 162))
      + curve(P(96, 168, 92, 186, 98, 204)) + curve(P(226, 162, 228, 180, 222, 196))
      + curve(P(134, 222, 142, 230, 140, 236)) + curve(P(196, 216, 190, 226, 192, 232))
      + fan(96, 152, [140, 220], 10, r) + fan(222, 142, [-40, 40], 9, r),
    1.3, INK.umber, ' opacity="0.85"')
    + stroke(stipple(204, 186, 12, 10, 9, r, 0.8) + stipple(112, 120, 12, 6, 7, r, 0.8), 2.2, INK.umber, ' opacity="0.5"');
  return `${shape(headD, SKIN, 3)}
    ${stroke(shade, 1.2, INK.umber, ' opacity="0.55"')}${stroke(jaw, 1.1, INK.umber, ' opacity="0.45"')}
    ${cheekL}${cheekR}
    ${stroke(crows + bags, 1.2, INK.umber, ' opacity="0.75"')}${stroke(smile, 1.5, INK.umber, ' opacity="0.8"')}
    ${stroke(chin, 1.2, INK.umber, ' opacity="0.7"')}${stroke(stubble, 1.3, INK.umber, ' opacity="0.45"')}
    <g class="ancient">${ancient}</g>`;
}

function eyes(r: Rand): string {
  // The great left eye: veined a little at the corner, its lower lid heavy.
  const left = `<g class="eye left" data-cx="126" data-cy="140" data-reach="10">
      <path d="${roughCircle(126, 140, 27, r, 1.2, 16)}" fill="${INK.bone}" stroke="${LINE}" stroke-width="2.6"/>
      ${stroke(curve(P(101, 146, 106, 144, 110, 146)) + curve(P(103, 151, 108, 150)) + curve(P(150, 134, 146, 136, 143, 135)), 0.7, INK.oxblood, ' opacity="0.55"')}
      ${stroke(curve(P(104, 124, 126, 117, 148, 124)), 2.4, INK.vellum, ' opacity="0.55"')}
      <g class="pupil"><g class="iris">
        <path d="${roughCircle(126, 142, 13, r, 0.4, 14)}" fill="${INK.umber}"/>
        <path class="iris-rim" d="${roughCircle(126, 142, 12.4, r, 0.2, 14)}" fill="none" stroke="${INK.gilt}" stroke-width="1.2"/>
        <path d="${roughCircle(126, 142, 8.6, r, 0.4, 12)}" fill="${INK.lacquer}"/>
        <circle class="glint" cx="121" cy="137" r="3.2" fill="${INK.gilt}"/><circle class="glint" cx="130.6" cy="146.4" r="1.2" fill="${INK.bone}"/>
      </g></g>
      <path class="lid-low" d="M99 146 C104 172 148 172 153 146 C140 154 112 154 99 146 Z" fill="${SKIN}" stroke="${LINE}" stroke-width="1.6" style="transform-origin:126px 167px"/>
      <path class="lid" d="M98 140 C104 108 150 108 154 138 C140 126 112 126 98 140 Z" fill="${SKIN}" stroke="${LINE}" stroke-width="2.4" style="transform-origin:126px 112px"/>
    </g>`;
  // The small right eye, behind its monocle, whose glass is cracked and whose cord runs to his lapel.
  const right = `<g class="eye right" data-cx="196" data-cy="136" data-reach="7">
      <path d="${roughCircle(196, 136, 19, r, 1, 14)}" fill="${INK.bone}" stroke="${LINE}" stroke-width="2.4"/>
      <g class="pupil"><g class="iris">
        <path d="${roughCircle(196, 138, 9.4, r, 0.3, 12)}" fill="${INK.umber}"/>
        <path class="iris-rim" d="${roughCircle(196, 138, 9, r, 0.2, 12)}" fill="none" stroke="${INK.gilt}" stroke-width="1"/>
        <path d="${roughCircle(196, 138, 6.4, r, 0.3, 12)}" fill="${INK.lacquer}"/>
        <circle class="glint" cx="192.6" cy="134" r="2.3" fill="${INK.gilt}"/>
      </g></g>
      <path class="lid-low" d="M179 142 C182 160 210 160 213 142 C204 148 188 148 179 142 Z" fill="${SKIN}" stroke="${LINE}" stroke-width="1.4" style="transform-origin:196px 155px"/>
      <path class="lid" d="M176 134 C182 112 212 112 216 132 C206 124 186 124 176 134 Z" fill="${SKIN}" stroke="${LINE}" stroke-width="2.4" style="transform-origin:196px 116px"/>
      <path d="${roughCircle(196, 136, 24, r, 0.6, 18)}" fill="none" stroke="${INK.brass}" stroke-width="3.6"/>
      <path d="${roughCircle(196, 136, 25.8, r, 0.4, 18)}" fill="none" stroke="${LINE}" stroke-width="1"/>
      ${stroke(curve(P(178, 124, 183, 117, 190, 113.4)), 1.4, INK.gilt, ' opacity="0.9"')}
      ${stroke('M185 122 L203 140 M188 119 L196 127', 1.6, INK.bone, ' opacity="0.45"')}
      ${stroke('M214 146 L207 151 L209 155 L203 158', 0.8, LINE, ' opacity="0.8"')}
      <path d="${roughCircle(221, 142, 2.4, r, 0.2, 8)}" fill="none" stroke="${INK.brass}" stroke-width="1.6"/>
    </g>`;
  return left + right;
}

function brows(r: Rand): string {
  // The left brow is a hedge; the right a single sceptical stroke with one hair that will not lie down.
  const hedge = [
    P(96, 108, 104, 98, 116, 93),
    P(100, 104, 114, 94, 128, 92),
    P(110, 100, 126, 90, 140, 94),
    P(122, 98, 136, 92, 150, 100),
    P(132, 100, 144, 96, 156, 104),
    P(104, 102, 98, 94, 92, 90),
  ].map((pts, i) => pen(pts, i === 5 ? 3.2 : 6.4, { profile: i === 5 ? TAPER : SWELL, r, min: 0.18 })).join('');
  const grey = stroke(curve(P(118, 92, 116, 84, 120, 78)) + curve(P(140, 94, 146, 86, 144, 80)), 1, INK.bone);
  const sceptic = pen(P(176, 108, 190, 100, 206, 96, 222, 96), 5.6, { profile: ARRIVE, r, min: 0.3 });
  const curl = stroke(curve(P(220, 96, 230, 90, 234, 82, 230, 78, 226, 82)), 1.2, LINE);
  return `<g class="brow left">${ink(hedge)}${grey}</g><g class="brow right">${ink(sceptic)}${curl}</g>`;
}

function nose(r: Rand): string {
  // Long, bony at the bridge, hooked at the end; lit on the left, shaded on the right.
  const pts = P(158, 146, 153, 162, 150, 182, 150, 198, 156, 212, 166, 218, 180, 214, 186, 204, 182, 196, 174, 192, 170, 176, 166, 158);
  const d = blob(pts);
  const shade = fill(inPoly(pts), [148, 144, 40, 76], 58, 2.6, { r, jag: 0.4, keep: (x, y) => x > 166 - (y - 180) * 0.05 });
  const ridge = stroke(curve(P(156, 154, 152.6, 172, 152.4, 192)), 2, INK.bone, ' opacity="0.65"');
  const nostril = ink(blob(P(170, 206, 176, 203, 180, 207, 175, 210)), LINE, ' opacity="0.85"');
  const mole = `<path d="${roughCircle(142, 190, 3.2, r, 0.3, 8)}" fill="${INK.umber}"/>${stroke(curve(P(142, 189, 138, 184, 136, 186)), 0.8, LINE)}`;
  return `${shape(d, SKIN, 2.6)}${stroke(shade, 1, INK.umber, ' opacity="0.7"')}${ridge}${nostril}${mole}`;
}

function mouths(r: Rand): string {
  // The grin: wide, crooked, three teeth and the gold one.
  const grin = `<g class="m-grin">
      <path class="grin" d="M112 196 C128 214 172 222 208 194 C196 222 140 232 112 196 Z" fill="${LINE}" stroke="${LINE}" stroke-width="2"/>
      <path d="M150 220 C160 226 176 224 186 216 C176 222 162 223 150 220 Z" fill="${INK.oxblood}" opacity="0.8"/>
      <path d="M128 207 l4 7 l5 -5 M146 212 l3 7 l5 -6 M197 203 l3 6 l4 -8" fill="${INK.bone}" stroke="${INK.bone}" stroke-width="1.5"/>
      <path d="M186.6 207.6 l0.6 8.6 l7 -1.4 l-1 -8.4 Z" fill="${INK.gilt}" stroke="${LINE}" stroke-width="1"/>
      ${stroke(curve(P(108, 193, 112, 196, 111, 201)) + curve(P(206, 190, 209, 194, 213, 195)), 1.4, LINE)}
    </g>`;
  // A smirk: shut, one corner up, a dimple. For secrets and suspicions.
  const smirk = `<g class="m-smirk">
      ${ink(pen(P(120, 213, 144, 221, 172, 221, 196, 211, 207, 200), 4.8, { profile: SWELL, r, min: 0.3 }))}
      ${stroke(curve(P(205, 195, 211, 199, 209, 206)), 1.3, LINE)}
      <path d="M176 219.4 l0.6 4 l4.6 -0.8 l-0.6 -3.6 Z" fill="${INK.gilt}" stroke="${LINE}" stroke-width="0.9"/>
    </g>`;
  // Pursed: mildly offended, or very old.
  const flat = `<g class="m-flat">
      ${ink(pen(P(136, 224, 150, 221, 162, 223, 176, 220, 188, 222), 4.4, { profile: SWELL, r, min: 0.35 }))}
      ${stroke(fan(136, 224, [150, 200], 4.4, r) + fan(188, 222, [-20, 30], 4.4, r), 1.1, LINE)}
    </g>`;
  // An O: curious, or listening to something.
  const oh = `<g class="m-o">
      <path d="${roughCircle(160, 226, 8, r, 0.5, 12)}" transform="translate(160 226) scale(0.86 1.08) translate(-160 -226)" fill="${LINE}" stroke="${LINE}" stroke-width="1.4"/>
      <path d="M154.6 230 C158.6 233 164.6 233 167 229.6 C163.4 231 158.6 231 154.6 230 Z" fill="${INK.oxblood}" opacity="0.8"/>
    </g>`;
  return `<g class="mouth">${grin}${smirk}${flat}${oh}</g>`;
}

/* ───────────── the hat ───────────── */

function hat(r: Rand): string {
  // Brim, frayed at the left and curling up at the right.
  const brim = blob(P(76, 100, 110, 94, 160, 90, 210, 86, 244, 80, 252, 86, 248, 96, 210, 100, 160, 104, 112, 110, 82, 113));
  const fray = stroke(fan(80, 108, [150, 170, 190, 135], 5, r), 1.1, LINE);
  const brimLight = stroke(curve(P(86, 102, 130, 96, 180, 92, 230, 86)), 1.2, INK.umber);
  // Three crowns, each a little off the one beneath, as if added later by someone else.
  const crown1 = blob(P(108, 98, 106, 70, 112, 50, 160, 46, 208, 42, 212, 66, 214, 92, 160, 96));
  const dent = shape(blob(P(116, 58, 132, 54, 128, 66, 118, 70)), INK.lacquer, 1.2, INK.umber);
  const dentLight = stroke(curve(P(118, 60, 128, 56)), 1.2, INK.umber);
  const crown2 = blob(P(122, 50, 120, 32, 128, 16, 164, 14, 198, 12, 200, 30, 202, 48, 160, 50));
  const crown3 = blob(P(140, 18, 142, 4, 146, -8, 168, -10, 190, -10, 192, 2, 194, 16, 166, 18));
  const lights = stroke(curve(P(112, 92, 110, 70, 114, 52)) + curve(P(125, 46, 124, 32, 130, 18)) + curve(P(145, 14, 146, 2, 149, -6)), 1.6, INK.umber)
    + stroke(curve(P(118, 88, 117, 76)) + curve(P(131, 42, 131, 34)), 1.2, INK.umber, ' opacity="0.7"');
  // The nap worn off the front of the first crown, where he lifts it.
  const worn = stroke(fill(inPoly(P(184, 48, 204, 46, 206, 64, 186, 66)), [182, 44, 26, 24], -30, 2.4, { r, jag: 0.5 }), 0.8, INK.umber, ' opacity="0.8"');
  // A patch on the second crown, lapis, stitched in bone.
  const patch = blob(P(170, 24, 188, 22, 190, 38, 172, 40));
  const patchStitches = crossStitches(along(P(170, 24, 188, 22, 190, 38, 172, 40, 170, 24), 8), 1.4, r);
  const band = blob(P(108, 82, 160, 78, 212, 72, 213, 86, 160, 90, 109, 94));
  const buckle = `<path d="M124 78 h12 v13 h-12 Z" fill="none" stroke="${INK.gilt}" stroke-width="1.8"/><path d="M130 79 v11" stroke="${INK.gilt}" stroke-width="1.2"/>`;
  // Spectacles far too small for his eyes, pushed up on the hatband, where they help nobody.
  const specs = `<g class="specs">
      ${stroke('M152 66.6 L141 71 L136 69 M180.4 63.2 L190 58.6 L194 60', 1.3, INK.brass)}
      <circle cx="158" cy="66" r="6.2" fill="none" stroke="${INK.brass}" stroke-width="1.9"/>
      <circle cx="174.4" cy="64.4" r="6.2" fill="${INK.bone}" fill-opacity="0.2" stroke="${INK.brass}" stroke-width="1.9"/>
      ${stroke('M163.8 64.6 C165.4 62.2 167 62.2 168.6 64', 1.4, INK.brass)}
      ${stroke('M170.6 60.4 L178 68.6 M174 59.2 L172.4 62', 0.9, INK.bone, ' opacity="0.85"')}
      ${stroke('M154.6 62.4 C156 61.2 157.6 61 159 61.4', 1, INK.gilt, ' opacity="0.8"')}
    </g>`;
  // The feather, oxblood, with a quill of bone and one barb broken and hanging.
  const quill = P(196, 26, 208, 6, 224, -8, 244, -18, 258, -18);
  const vane = blob(P(198, 20, 206, 2, 222, -14, 242, -24, 258, -18, 244, -10, 226, 0, 210, 14));
  const barbs = Array.from({ length: 9 }, (_, i) => {
    const t = (i + 1) / 10;
    const a = quill[Math.min(3, Math.floor(t * 4))];
    const b = quill[Math.min(4, Math.floor(t * 4) + 1)];
    const k = t * 4 - Math.floor(t * 4);
    const x = a.x + (b.x - a.x) * k;
    const y = a.y + (b.y - a.y) * k;
    return `M${n2(x)} ${n2(y)}l${n2(-4 + jit(r))} ${n2(-6 + jit(r))}M${n2(x)} ${n2(y)}l${n2(5 + jit(r))} ${n2(3 + jit(r))}`;
  }).join('');
  const broken = stroke('M232 -10 l6 4 l2 8', 1.6, INK.oxblood) + stroke('M232 -10 l6 4 l2 8', 0.5, LINE);
  return `<g class="hat">
      ${shape(vane, INK.oxblood, 1.8)}${stroke(barbs, 0.8, LINE, ' opacity="0.7"')}${stroke(curve(quill), 1.3, INK.bone)}${broken}
      ${shape(brim, LINE, 2)}${brimLight}${fray}
      ${shape(crown1, LINE, 2, INK.umber)}${dent}${dentLight}${worn}
      ${shape(band, INK.brass, 1.6)}${ink(band, INK.umber, ' opacity="0.25"')}${buckle}${specs}
      ${shape(crown2, LINE, 2, INK.umber)}
      ${shape(patch, INK.lapis, 1.4)}${stroke(patchStitches, 0.9, INK.bone, ' opacity="0.85"')}
      ${shape(crown3, LINE, 2, INK.umber)}${lights}
    </g>`;
}

/* ───────────── together ───────────── */

let cached: { seed: number; svg: string } | null = null;

/** The Shopkeeper, whole. The drawing is fixed for a seed, so it is built once. */
export function shopkeeper(seed = 8): string {
  if (cached?.seed === seed) return cached.svg;
  const r = rand(seed);
  const svg = `<svg class="trader-art look-shopkeeper"${ENGRAVED ? ' data-engraved=""' : ''} viewBox="0 -20 320 380" aria-hidden="true">
    <g class="trader-body">
      ${coat(r, sleeveLeft(r))}
      ${armRight(r)}
      ${keys(r)}
      <path class="chain" d="M221 145 C232 178 226 218 198 248" fill="none" stroke="${INK.brass}" stroke-width="1.6" stroke-dasharray="3 2"/>
      ${stroke(curve(P(118, 236, 132, 262, 152, 276, 159, 270)), 1.4, INK.brass, ' stroke-dasharray="2.6 1.6"')}
    </g>
    <g class="trader-head"><g class="mien">
      ${hair(r)}
      ${ears(r)}
      ${face(r)}
      ${eyes(r)}
      ${brows(r)}
      ${mouths(r)}
      ${nose(r)}
      ${hat(r)}
    </g></g>
    <g class="trader-hands">
      ${handLeft(r)}
      ${handRight(r)}
    </g>
  </svg>`;
  cached = { seed, svg };
  return svg;
}
