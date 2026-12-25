import { ENGRAVED } from '../edition';
import { BELLS, DOOR, type Bell } from '../fourthBell';
import { CLASSIC } from '../game/board';
import { fill, inPoly, lines, n2, poly, pt } from './ink';
import { ENAMEL, INK } from './palette';
import { PIGMENT, PRINT } from './plates/frame';
import { hash, rand, type Pt, type Rand } from './rough';

/**
 * The pictures of The Fourth Bell: the three bells and the empty hook in the study, the low door in the
 * panel under them, the tag, and the figure inside the door. Each is drawn once for both editions. The
 * engraved one lays its tones in lines on paper; the painted one lays the inks flat and hatches over them.
 */

/** The editions' materials, by what they stand for. */
export const M = ENGRAVED
  ? { line: PRINT, paper: '#e9ddbf', leaf: '#efe5ca', wood: '#e9ddbf', board: '#dccba3', dark: PRINT, brass: '#d3b36a', iron: PRINT, lamp: '#efdfa9', red: PIGMENT.rose, blue: '#7492ac', green: '#83a48a', cloth: '#e3d3ac', faint: 0.9 }
  : { line: INK.lacquer, paper: INK.vellum, leaf: INK.bone, wood: INK.umber, board: '#2d2016', dark: '#0f0b08', brass: INK.brass, iron: INK.lacquer, lamp: INK.gilt, red: INK.oxblood, blue: INK.lapis, green: INK.verdigris, cloth: INK.bone, faint: 0.45 };

export const seed = (name: string): Rand => rand(hash(name));

/** A filled shape with its outline. */
export const cutout = (d: string, color: string, width = 1.6, more = '') => `<path d="${d}" fill="${color}" stroke="${M.line}" stroke-width="${width}" stroke-linejoin="round"${more}/>`;

/** Shadow laid in lines inside a polygon. */
export function shadeIn(pts: readonly Pt[], angle: number, gap: number, r: Rand, width = 0.9, keep?: (x: number, y: number) => boolean): string {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  const d = fill(inPoly(pts), [x, y, Math.max(...xs) - x, Math.max(...ys) - y], angle, gap, { r, ...(keep ? { keep } : {}) });
  return lines(d, width, M.line, ` opacity="${M.faint}"`);
}

export const quadPts = (x: number, y: number, w: number, h: number): Pt[] => [pt(x, y), pt(x + w, y), pt(x + w, y + h), pt(x, y + h)];
export const rectPath = (x: number, y: number, w: number, h: number) => `M${n2(x)} ${n2(y)}h${n2(w)}v${n2(h)}h${n2(-w)}Z`;

const font = "'Bodoni Moda', 'IM Fell English', serif";
export const numeral = (x: number, y: number, text: string, size: number, color: string = M.line) =>
  `<text x="${n2(x)}" y="${n2(y)}" font-family="${font}" font-size="${size}" font-weight="700" text-anchor="middle" fill="${color}">${text}</text>`;

/** A cast bell, its crown at (x, y) and `h` high to the lip. */
export function castBell(x: number, y: number, h: number, r: Rand): string {
  const w = h * 0.92;
  const at = (u: number, v: number) => `${n2(x + u * w)} ${n2(y + v * h)}`;
  const body = `M${at(-0.16, 0.04)}C${at(-0.36, 0.06)} ${at(-0.27, 0.5)} ${at(-0.36, 0.74)}Q${at(-0.41, 0.88)} ${at(-0.5, 1)}L${at(0.5, 1)}Q${at(0.41, 0.88)} ${at(0.36, 0.74)}C${at(0.27, 0.5)} ${at(0.36, 0.06)} ${at(0.16, 0.04)}Q${at(0, -0.05)} ${at(-0.16, 0.04)}Z`;
  const side: Pt[] = [pt(x + w * 0.04, y + h * 0.05), pt(x + w * 0.27, y + h * 0.14), pt(x + w * 0.29, y + h * 0.5), pt(x + w * 0.36, y + h * 0.76), pt(x + w * 0.46, y + h * 0.95), pt(x + w * 0.12, y + h * 0.95)];
  const s = Math.max(0.8, h / 34);
  return `<ellipse cx="${n2(x)}" cy="${n2(y + h * 1.06)}" rx="${n2(h * 0.09)}" ry="${n2(h * 0.09)}" fill="${M.dark}"/>`
    + cutout(`M${at(-0.09, 0.03)}Q${at(-0.1, -0.12)} ${at(0, -0.13)}Q${at(0.1, -0.12)} ${at(0.09, 0.03)}`, 'none', 1.8 * s)
    + cutout(body, M.brass, 1.7 * s)
    + shadeIn(side, 68, Math.max(2.1, h / 14), r, 0.8 * s)
    + lines(`M${at(-0.33, 0.66)}Q${at(0, 0.72)} ${at(0.33, 0.66)}M${at(-0.38, 0.82)}Q${at(0, 0.9)} ${at(0.38, 0.82)}M${at(-0.28, 0.2)}Q${at(0, 0.25)} ${at(0.28, 0.2)}`, 0.9 * s, M.line)
    + lines(`M${at(-0.2, 0.28)}Q${at(-0.17, 0.5)} ${at(-0.24, 0.62)}`, 1.4 * s, ENGRAVED ? M.leaf : ENAMEL.light, ' opacity="0.8"')
    + `<ellipse cx="${n2(x)}" cy="${n2(y + h)}" rx="${n2(w * 0.5)}" ry="${n2(h * 0.055)}" fill="${M.dark}"/>`;
}

const hook = (x: number, y: number, s = 1, color: string = ENGRAVED ? M.line : M.brass) =>
  lines(`M${n2(x)} ${n2(y)}v${n2(5 * s)}q0 ${n2(5 * s)} ${n2(-4 * s)} ${n2(5 * s)}t${n2(-3 * s)} ${n2(-4 * s)}`, 2.6 * s, color, ' stroke-linecap="round"');

/* ───────────── in the study ───────────── */

interface Wall {
  /** The hooks from left to right: the second is the empty one. */
  hooks: readonly [number, number, number, number];
  rail: number;
  /** The tallest bell. */
  tall: number;
  door: { x: number; y: number; w: number; h: number };
}

const WALL: Wall = ENGRAVED
  ? { hooks: [702, 765, 831, 893], rail: 442, tall: 46, door: { x: 716, y: 520, w: 168, h: 65 } }
  : { hooks: [689, 736, 784, 829], rail: 448, tall: 36, door: { x: 690, y: 510, w: 142, h: 49 } };

const heightOf = (bell: Bell) => WALL.tall * (0.28 + (0.72 * bell.weight) / 12);

/** The low door: a seam until the bell below has answered, then ajar with its figure showing, then open on the stair. */
function lowDoor(state: 'shut' | 'ajar' | 'open'): string {
  const { x, y, w, h } = WALL.door;
  const r = seed(`low-door-${state}`);
  const frame = lines(`M${x} ${y + h}V${y}H${x + w}V${y + h}`, 1.3, M.line, ' opacity="0.75"');
  if (state === 'shut') return `<g class="study-door">${frame}</g>`;
  if (state === 'open') {
    let steps = '';
    for (let i = 0; i < 4; i++) {
      const inset = 14 + i * 13;
      const at = y + h * 0.24 + i * h * 0.19;
      steps += cutout(rectPath(x + inset, at, w - inset * 2, 5.5), i === 3 ? M.lamp : M.board, 1);
    }
    return `<g class="study-door open" data-act="downstairs"><title>Go down the stair</title>${cutout(rectPath(x, y, w, h), M.dark, 2)}
      <path d="M${x + 38} ${y + h}L${x + w / 2 - 8} ${y + 12}h16L${x + w - 38} ${y + h}Z" fill="${M.lamp}" opacity="0.2"/>${steps}
      ${cutout(`M${x} ${y}L${x - 14} ${y - 6}V${y + h}H${x}Z`, M.wood, 1.6)}</g>`;
  }
  const leaf = quadPts(x + 9, y + 2, w - 9, h - 2);
  return `<g class="study-door ajar" data-act="bell-figure"><title>Look at the panel</title>${cutout(rectPath(x, y, w, h), M.dark, 1.6)}
    ${cutout(`${poly(leaf, true)}`, M.wood, 1.6)}${shadeIn([leaf[0], pt(x + 24, y + 2), pt(x + 24, y + h), leaf[3]], 90, 4, r, 0.8)}
    ${doorFigure(x + w / 2 + 5, y + h / 2 + 1, h * 0.41)}</g>`;
}

/** The bells on their rail with the low door under them, in the scene's units; the panel is theirs in every state. */
export function studyBells(state: 'shut' | 'ajar' | 'open'): string {
  const { hooks, rail } = WALL;
  const r = seed('study-bells');
  const from = hooks[0] - 26;
  const wide = hooks[3] - hooks[0] + 52;
  const places = [0, 2, 3];
  const plates = hooks.map((x, i) => {
    const bell = BELLS[places.indexOf(i)];
    return cutout(rectPath(x - 19, rail - 7.5, 38, 15), ENGRAVED ? M.leaf : M.brass, 0.9) + (bell ? numeral(x, rail + 4.6, bell.numeral, 13.5) : '');
  }).join('');
  const hung = BELLS.map((bell, i) => {
    const x = hooks[places[i]];
    const top = rail + 18;
    return `<g class="study-bell" data-toy="bell" data-weight="${bell.weight}">${hook(x + 3, rail + 9, 0.8)}<g class="swing" style="transform-origin:${x}px ${top - 3}px">${castBell(x, top, heightOf(bell), r)}</g><rect x="${x - 23}" y="${rail - 10}" width="46" height="${WALL.tall + 34}" fill="transparent"/></g>`;
  }).join('');
  const bare = hooks[1];
  return `<g class="study-bells" data-state="${state}">${lowDoor(state)}
    ${cutout(rectPath(from, rail - 10, wide, 20), M.board, 1.4)}${lines(`M${from + 3} ${rail + 7.6}h${wide - 6}`, 0.8, M.line)}${plates}${hung}
    <g class="study-hook" data-toy="hook">${hook(bare + 3, rail + 9, 0.9)}<rect x="${bare - 23}" y="${rail - 10}" width="46" height="${WALL.tall + 34}" fill="transparent"/></g></g>`;
}

/* ───────────── the figure and the tag ───────────── */

/** The figure inside the door: the board, a post of round red stones on one side and of square blue on the other. */
export function doorFigure(cx: number, cy: number, half: number): string {
  const at = (i: number) => {
    const p = CLASSIC.points[i];
    return pt(cx + ((p.x - 50) / 42) * half * 0.86, cy + ((p.y - 50) / 42) * half * 0.86);
  };
  const s = half / 30;
  let grooves = '';
  for (const mill of CLASSIC.mills) grooves += poly([at(mill[0]), at(mill[2])]);
  const stones = DOOR.map(({ color, points }) => points.map((i) => {
    const p = at(i);
    const q = 4.4 * s;
    return color === 'red'
      ? `<circle cx="${n2(p.x)}" cy="${n2(p.y)}" r="${n2(q)}" fill="${M.red}" stroke="${M.line}" stroke-width="${n2(1.1 * s)}"/>`
      : cutout(rectPath(p.x - q, p.y - q, q * 2, q * 2), M.blue, 1.1 * s);
  }).join('')).join('');
  return cutout(rectPath(cx - half, cy - half, half * 2, half * 2), ENGRAVED ? M.leaf : INK.vellum, 1.3 * s) + lines(grooves, 0.95 * s, M.line) + stones;
}

const svg = (w: number, h: number, body: string, label: string, className = '') =>
  `<svg class="bell-art ${className}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" data-engraved="">${body}</svg>`;

/** The door's figure, on its own card. */
export const figureArt = () => svg(220, 220, doorFigure(110, 110, 98), 'The board, with three round red stones down its left side and three square blue stones down its right side', 'bell-figure');

function tagPaper(): string {
  const d = 'M34 8H292Q300 8 300 16V128Q300 136 292 136H34L8 104V40Z';
  return cutout(d, ENGRAVED ? M.leaf : INK.vellum, 2) + `<circle cx="30" cy="72" r="9" fill="none" stroke="${M.brass}" stroke-width="5"/><circle cx="30" cy="72" r="5" fill="${M.dark}"/>`
    + lines('M30 72C12 60 14 28 2 18', 2, INK.oxblood);
}
const hand = (x: number, y: number, words: string, size: number, turn = 0) =>
  `<text x="${x}" y="${y}" font-family="Caveat, cursive" font-size="${size}" text-anchor="middle" fill="${ENGRAVED ? '#5a3d26' : INK.umber}" transform="rotate(${turn} ${x} ${y})">${words}</text>`;

export const tagFront = () => svg(308, 144, tagPaper() + hand(168, 92, 'Hush.', 62, -3), 'A paper tag. It says: Hush.', 'bell-tag');

/** The tag's back: the peal, each bell drawn by its weight with its numeral under it, and then an empty hook. */
export function tagBack(peal: readonly number[]): string {
  const r = seed('tag-back');
  const step = 39;
  const row = peal.map((weight, i) => {
    const bell = BELLS.find((b) => b.weight === weight)!;
    const h = 20 + weight * 2.2;
    const x = 74 + i * step;
    return castBell(x, 88 - h, h, r) + numeral(x, 114, bell.numeral, 14);
  }).join('');
  return svg(308, 144, tagPaper() + row + hook(74 + 5 * step, 44, 1.4, M.line) + hand(74 + 5 * step - 2, 114, '?', 26, 4),
    `The back of the tag. Five bells in a row: ${peal.map((w) => BELLS.find((b) => b.weight === w)!.numeral).join(', ')}. Then an empty hook, and a question mark.`, 'bell-tag');
}

