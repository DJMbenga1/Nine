import { INK } from './palette';
import { hatch, jit, roughCircle, roughLine, roughPoly, type Rand } from './rough';

/**
 * The things of the Shopkeeper's laboratory, drawn in the den scene's units: the books he will not
 * part with, the jars he labels and labels again, the glass he distils in, the instruments he reads the
 * sky with. Each drawer stands its thing on a baseline (`base`), centred on `x` unless it says
 * otherwise, at a scale `s` where 1 suits a shelf about a hundred units high.
 *
 * The den scene furnishes the room from these; the room's wear crowds it with more of them, a few
 * after every Measure.
 */

type XY = readonly [number, number];
const n1 = (v: number) => (Math.round(v * 10) / 10).toString();
const poly = (list: readonly XY[], r: Rand, amp = 0.6) => roughPoly(list.map(([x, y]) => ({ x, y })), r, amp);
const rect = (x: number, y: number, w: number, h: number, r: Rand, amp = 0.5) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], r, amp);
/** A shape in an ink, outlined in lacquer. */
export const solid = (d: string, color: string, sw = 2, more = '') => `<path d="${d}" fill="${color}" stroke="${INK.lacquer}" stroke-width="${sw}"${more}/>`;
/** A stroke in an ink, unfilled. */
export const stroke = (d: string, color: string, sw = 1.5, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"${more}/>`;
/** Glass: barely there, its outline and a catch of light down one side. */
const glass = (d: string) => `<path d="${d}" fill="${INK.bone}" fill-opacity="0.1" stroke="${INK.lacquer}" stroke-width="2"/>`;
const glint = (x: number, y: number, h: number) => stroke(`M${n1(x)} ${n1(y)}q-2.5 ${n1(h / 2)} 0 ${n1(h)}`, INK.bone, 2, ' opacity="0.5"');
/**
 * A thing in the room that answers a press (lab-toys.ts), named for what it is. It moves about its own
 * foot, unless a pivot is given: the point it hangs from, in scene units.
 */
export const toy = (kind: string, inner: string, pivot?: XY) => `<g data-toy="${kind}"${pivot ? ` style="transform-box:view-box;transform-origin:${n1(pivot[0])}px ${n1(pivot[1])}px"` : ''}>${inner}</g>`;

/** What his shelves are bound in: oxblood and umber most, then lapis and verdigris, a few in black, vellum or brass. */
const LEATHER = [INK.oxblood, INK.oxblood, INK.oxblood, INK.umber, INK.umber, INK.umber, INK.lapis, INK.lapis, INK.verdigris, INK.verdigris, INK.lacquer, INK.vellum, INK.brass];
export const leather = (r: Rand) => LEATHER[Math.floor(r() * LEATHER.length)];
/** What his glass holds. */
const TINCTURES = [INK.oxblood, INK.verdigris, INK.lapis, INK.gilt, INK.vellum];
export const tincture = (r: Rand) => TINCTURES[Math.floor(r() * TINCTURES.length)];

/* ───────────── books ───────────── */

/** One book standing, its spine to the room: gilt bands, and on the taller ones a paper label. */
export function book(x: number, base: number, w: number, h: number, tone: string, r: Rand, lean = 0): string {
  const top = base - h;
  const pale = tone === INK.vellum || tone === INK.brass;
  let bands = `M${n1(x + 1.5)} ${n1(top + 5)}H${n1(x + w - 1.5)}M${n1(x + 1.5)} ${n1(base - 6)}H${n1(x + w - 1.5)}`;
  if (h > 40 && r() < 0.6) bands += `M${n1(x + 1.5)} ${n1(top + 9)}H${n1(x + w - 1.5)}M${n1(x + 1.5)} ${n1(base - 10)}H${n1(x + w - 1.5)}`;
  const label = h > 44 && w > 11 && r() < 0.3 ? solid(rect(x + 3, top + h * 0.28, w - 6, Math.min(10, h * 0.13), r, 0.3), pale ? INK.umber : INK.vellum, 1) : '';
  const out = solid(rect(x, top, w, h, r, 0.5), tone, 1.6) + stroke(bands, pale ? INK.umber : INK.gilt, 1.2, ' opacity="0.6"') + label;
  return toy('book', lean ? `<g transform="rotate(${n1(lean)} ${n1(x)} ${n1(base)})">${out}</g>` : out);
}

/**
 * A run of books from x0 to x1: sets bound alike stand together, strays between them, and where there is
 * room at the end one leans back against the rest.
 */
export function bookRow(x0: number, x1: number, base: number, maxH: number, r: Rand, lean = true): string {
  let out = '';
  let x = x0;
  for (;;) {
    const set = r() < 0.42;
    const count = set ? 3 + Math.floor(r() * 4) : 1;
    const tone = leather(r);
    const h = maxH * (0.66 + r() * 0.34);
    const w = 9 + r() * 7;
    let placed = 0;
    for (let i = 0; i < count; i++) {
      const bw = set ? w : 8 + r() * 13;
      if (x + bw > x1) break;
      out += book(x, base, bw, set ? h : maxH * (0.56 + r() * 0.44), set ? tone : leather(r), r);
      x += bw + 0.6;
      placed++;
    }
    if (!placed) break;
  }
  if (lean && x1 - x > 34) {
    const h = maxH * (0.72 + r() * 0.2);
    const turn = 13 + r() * 9;
    out += book(x + h * Math.sin((turn * Math.PI) / 180), base, 11 + r() * 4, h, leather(r), r, -turn);
  }
  return out;
}

/** Books lying flat, one on another, none quite square to the rest. */
export function bookStack(x: number, base: number, count: number, r: Rand, s = 1): string {
  let out = '';
  let y = base;
  for (let i = 0; i < count; i++) {
    const w = (44 + r() * 30) * s;
    const h = (9 + r() * 7) * s;
    const off = jit(r) * 7 * s;
    const tone = leather(r);
    out += solid(rect(x - w / 2 + off, y - h, w, h, r, 0.5), tone, 1.6)
      + stroke(`M${n1(x - w / 2 + off + 3)} ${n1(y - h / 2)}H${n1(x + w / 2 + off - 3)}`, tone === INK.vellum || tone === INK.brass ? INK.umber : INK.gilt, 1, ' opacity="0.45"');
    y -= h;
  }
  return toy('stack', out);
}

/** An open book on a slanted lectern: two ruled pages, a figure drawn on one, a ribbon. */
export function lectern(x: number, base: number, r: Rand, s = 1): string {
  const t = base - 62 * s;
  const stand = solid(poly([[x - 6 * s, base], [x + 6 * s, base], [x + 4 * s, t + 18 * s], [x - 4 * s, t + 18 * s]], r), INK.umber);
  const desk = solid(poly([[x - 50 * s, t + 22 * s], [x + 50 * s, t + 8 * s], [x + 52 * s, t + 16 * s], [x - 48 * s, t + 30 * s]], r), INK.umber);
  const left = solid(poly([[x - 46 * s, t + 18 * s], [x - 2 * s, t + 8 * s], [x - 1 * s, t - 6 * s], [x - 44 * s, t + 2 * s]], r, 0.5), INK.bone, 1.4);
  const right = solid(poly([[x + 2 * s, t + 8 * s], [x + 46 * s, t + 2 * s], [x + 44 * s, t - 13 * s], [x + 1 * s, t - 6 * s]], r, 0.5), INK.bone, 1.4, ' class="lectern-leaf"');
  let lines = '';
  for (let i = 0; i < 4; i++) lines += roughLine(x - 40 * s, t + (13 - i * 4) * s, x - 8 * s, t + (6 - i * 4) * s, r, 0.3, 2);
  const figure = `<path d="${roughCircle(x + 22 * s, t - 2 * s, 7 * s, r, 0.4, 10)}${roughLine(x + 14 * s, t + 4 * s, x + 30 * s, t - 8 * s, r, 0.3, 2)}" fill="none" stroke="${INK.oxblood}" stroke-width="1.2"/>`;
  return toy('lectern', stand + desk + left + right + stroke(lines, INK.umber, 1, ' opacity="0.6"') + figure + stroke(`M${n1(x)} ${n1(t + 8 * s)}q3 ${n1(16 * s)} -2 ${n1(30 * s)}`, INK.oxblood, 3));
}

/* ───────────── glass and jars ───────────── */

/** An apothecary jar with a brass lid and a label he has written out in full. */
export function jar(x: number, base: number, s: number, r: Rand, contents = tincture(r)): string {
  const w = 18 * s;
  const h = 46 * s;
  const body = poly([[x - w, base], [x + w, base], [x + w + 1, base - h + 8 * s], [x + w - 6 * s, base - h], [x - w + 6 * s, base - h], [x - w - 1, base - h + 8 * s]], r, 0.6);
  const fillTop = base - h * (0.35 + r() * 0.4);
  const inside = solid(rect(x - w + 2, fillTop, w * 2 - 4, base - fillTop - 2, r, 0.4), contents, 0, ' opacity="0.85"');
  const lid = solid(rect(x - w + 4 * s, base - h - 7 * s, w * 2 - 8 * s, 7 * s, r, 0.4), INK.brass, 1.6) + solid(roughCircle(x, base - h - 10 * s, 4 * s, r, 0.3, 8), INK.brass, 1.4);
  const lw = w * 1.3;
  const label = solid(rect(x - lw / 2, base - h * 0.62, lw, 15 * s, r, 0.3), INK.vellum, 1.2) + stroke(`M${n1(x - lw / 2 + 3)} ${n1(base - h * 0.62 + 5 * s)}h${n1(lw - 6)}M${n1(x - lw / 2 + 4)} ${n1(base - h * 0.62 + 10 * s)}h${n1(lw * 0.55)}`, INK.umber, 1, ' opacity="0.7"');
  return inside + glass(body) + glint(x + w - 5 * s, base - h + 10 * s, h * 0.5) + label + lid;
}

/** A specimen in spirit: a tall jar, cloudy, with a coiled snake or a little seahorse inside. */
export function specimen(x: number, base: number, s: number, r: Rand): string {
  const w = 16 * s;
  const h = 62 * s;
  const body = poly([[x - w, base], [x + w, base], [x + w, base - h + 6 * s], [x + w - 4 * s, base - h], [x - w + 4 * s, base - h], [x - w, base - h + 6 * s]], r, 0.5);
  const cy = base - h * 0.45;
  const thing = r() < 0.5
    ? stroke(`${roughCircle(x, cy, 9 * s, r, 0.5, 12)}${roughCircle(x, cy, 4.5 * s, r, 0.3, 9)}M${n1(x + 9 * s)} ${n1(cy)}q${n1(6 * s)} ${n1(-14 * s)} ${n1(-2 * s)} ${n1(-20 * s)}`, INK.verdigris, 4)
    : stroke(`M${n1(x + 3 * s)} ${n1(cy - 18 * s)}q${n1(-10 * s)} ${n1(4 * s)} ${n1(-4 * s)} ${n1(12 * s)}q${n1(8 * s)} ${n1(10 * s)} 0 ${n1(18 * s)}q${n1(-6 * s)} ${n1(4 * s)} ${n1(-2 * s)} ${n1(-4 * s)}`, INK.brass, 5);
  return solid(rect(x - w + 2, base - h + 10 * s, w * 2 - 4, h - 12 * s, r, 0.3), INK.vellum, 0, ' opacity="0.3"') + thing + glass(body)
    + glint(x - w + 5 * s, base - h + 10 * s, h * 0.6) + solid(rect(x - w - 2, base - h - 6 * s, w * 2 + 4, 7 * s, r, 0.3), INK.lacquer, 1.4);
}

/** A flask: round-bellied, conical, or a long phial, part full and stoppered. */
export function flask(x: number, base: number, s: number, r: Rand, liquid = tincture(r), form = Math.floor(r() * 3)): string {
  if (form === 0) {
    const rad = 17 * s;
    const cy = base - rad;
    const bulb = roughCircle(x, cy, rad, r, 0.5, 16);
    const neck = rect(x - 4 * s, cy - rad - 22 * s, 8 * s, 24 * s, r, 0.3);
    const level = cy + rad * (0.1 - r() * 0.4);
    const inside = `<clipPath id="fl-${Math.floor(x)}-${Math.floor(base)}"><path d="${bulb}"/></clipPath><path d="${rect(x - rad, level, rad * 2, rad * 2, r, 0.3)}" fill="${liquid}" clip-path="url(#fl-${Math.floor(x)}-${Math.floor(base)})"/>`;
    return inside + glass(bulb) + glass(neck) + glint(x - rad * 0.55, cy - rad * 0.4, rad * 0.8) + solid(rect(x - 5 * s, cy - rad - 28 * s, 10 * s, 7 * s, r, 0.3), INK.umber, 1.4);
  }
  if (form === 1) {
    const w = 20 * s;
    const h = 44 * s;
    const body = poly([[x - w, base], [x + w, base], [x + 5 * s, base - h + 14 * s], [x + 5 * s, base - h], [x - 5 * s, base - h], [x - 5 * s, base - h + 14 * s]], r, 0.5);
    const lv = 0.25 + r() * 0.35;
    const inside = solid(poly([[x - w + 2, base - 1], [x + w - 2, base - 1], [x + w - 2 - (w - 5 * s) * lv * 1.4, base - h * lv], [x - w + 2 + (w - 5 * s) * lv * 1.4, base - h * lv]], r, 0.3), liquid, 0);
    return inside + glass(body) + glint(x - 7 * s, base - h * 0.55, h * 0.3) + solid(rect(x - 6 * s, base - h - 6 * s, 12 * s, 7 * s, r, 0.3), INK.umber, 1.4);
  }
  const w = 6 * s;
  const h = 50 * s;
  const body = rect(x - w, base - h, w * 2, h, r, 0.4);
  return solid(rect(x - w + 1.5, base - h * (0.3 + r() * 0.4), w * 2 - 3, h * 0.6, r, 0.2), liquid, 0) + glass(body) + solid(rect(x - w - 1, base - h - 6 * s, w * 2 + 2, 6 * s, r, 0.3), INK.oxblood, 1.2);
}

/** A retort: a glass bulb with its long beak turned down to one side. */
export function retort(x: number, base: number, s: number, r: Rand, liquid = tincture(r), side: 1 | -1 = 1): string {
  const rad = 19 * s;
  const cy = base - rad;
  const bulb = roughCircle(x, cy, rad, r, 0.5, 16);
  const beak = `M${n1(x + side * rad * 0.4)} ${n1(cy - rad * 0.9)}C${n1(x + side * rad * 1.2)} ${n1(cy - rad * 2)} ${n1(x + side * rad * 2.4)} ${n1(cy - rad * 1.2)} ${n1(x + side * rad * 3.2)} ${n1(cy + rad * 0.3)}`;
  const id = `rt-${Math.floor(x)}-${Math.floor(base)}`;
  return `<clipPath id="${id}"><path d="${bulb}"/></clipPath><path d="${rect(x - rad, cy, rad * 2, rad, r, 0.3)}" fill="${liquid}" clip-path="url(#${id})"/>`
    + stroke(beak, INK.lacquer, 7 * s) + stroke(beak, INK.bone, 4 * s, ' opacity="0.25"') + glass(bulb) + glint(x - side * rad * 0.5, cy - rad * 0.4, rad * 0.8);
}

/** A bell jar over a small skeleton of a bird, for those who ask. */
export function bellJar(x: number, base: number, s: number, r: Rand): string {
  const w = 22 * s;
  const h = 52 * s;
  const dome = `M${n1(x - w)} ${n1(base - 3 * s)}V${n1(base - h + w)}C${n1(x - w)} ${n1(base - h - 6 * s)} ${n1(x + w)} ${n1(base - h - 6 * s)} ${n1(x + w)} ${n1(base - h + w)}V${n1(base - 3 * s)}Z`;
  const bird = stroke(`${roughCircle(x - 5 * s, base - 26 * s, 5 * s, r, 0.3, 8)}M${n1(x - 1 * s)} ${n1(base - 24 * s)}q${n1(10 * s)} ${n1(2 * s)} ${n1(12 * s)} ${n1(10 * s)}M${n1(x)} ${n1(base - 20 * s)}v${n1(-2 * s)}M${n1(x + 4 * s)} ${n1(base - 19 * s)}v${n1(-2 * s)}M${n1(x + 3 * s)} ${n1(base - 14 * s)}l${n1(-2 * s)} ${n1(9 * s)}M${n1(x + 8 * s)} ${n1(base - 15 * s)}l${n1(2 * s)} ${n1(10 * s)}`, INK.bone, 1.6);
  return solid(rect(x - w - 5 * s, base - 4 * s, w * 2 + 10 * s, 5 * s, r, 0.3), INK.umber, 1.6) + bird + glass(dome) + glint(x - w + 6 * s, base - h + 14 * s, h * 0.5);
}

/** Three small jars of powder, side by side, each labelled. */
export function powders(x: number, base: number, s: number, r: Rand): string {
  let out = '';
  for (let i = -1; i <= 1; i++) out += jar(x + i * 22 * s, base, s * 0.5, r, [INK.vellum, INK.oxblood, INK.gilt, INK.lapis][Math.floor(r() * 4)]);
  return out;
}

/* ───────────── curios ───────────── */

/** Scrolls lying in a heap, one sealed. */
export function scrolls(x: number, base: number, s: number, r: Rand): string {
  let out = '';
  const rows: XY[] = [[-14, 0], [12, 0], [-2, -13]];
  rows.forEach(([dx, dy], i) => {
    const cx = x + dx * s;
    const cy = base + dy * s - 7 * s;
    const len = (36 + r() * 12) * s;
    out += solid(rect(cx - len / 2, cy - 7 * s, len, 14 * s, r, 0.4), INK.vellum, 1.6)
      + solid(roughCircle(cx + len / 2, cy, 7 * s, r, 0.3, 10), INK.bone, 1.4)
      + stroke(roughCircle(cx + len / 2, cy, 3 * s, r, 0.2, 8), INK.umber, 1);
    if (i === 2) out += solid(roughCircle(cx - len * 0.1, cy + 6 * s, 4.5 * s, r, 0.3, 9), INK.oxblood, 1.2);
  });
  return out;
}

/** A small chest bound in brass, its lid not quite shut. */
export function chest(x: number, base: number, s: number, r: Rand): string {
  const w = 30 * s;
  const h = 26 * s;
  const lid = `M${n1(x - w)} ${n1(base - h)}C${n1(x - w)} ${n1(base - h - 16 * s)} ${n1(x + w)} ${n1(base - h - 16 * s)} ${n1(x + w)} ${n1(base - h)}Z`;
  return solid(rect(x - w, base - h, w * 2, h, r, 0.5), INK.umber, 2) + solid(lid, INK.umber, 2)
    + stroke(`M${n1(x - w * 0.55)} ${n1(base)}V${n1(base - h - 11 * s)}M${n1(x + w * 0.55)} ${n1(base)}V${n1(base - h - 11 * s)}`, INK.brass, 4 * s)
    + solid(rect(x - 4 * s, base - h - 2 * s, 8 * s, 9 * s, r, 0.2), INK.brass, 1.2);
}

/** A mortar and its pestle. */
export function mortar(x: number, base: number, s: number, r: Rand): string {
  const bowl = poly([[x - 22 * s, base - 24 * s], [x + 22 * s, base - 24 * s], [x + 16 * s, base - 6 * s], [x + 10 * s, base], [x - 10 * s, base], [x - 16 * s, base - 6 * s]], r, 0.6);
  return stroke(roughLine(x + 4 * s, base - 22 * s, x + 22 * s, base - 50 * s, r, 0.4, 2), INK.lacquer, 9 * s) + stroke(roughLine(x + 4 * s, base - 22 * s, x + 22 * s, base - 50 * s, r, 0.4, 2), INK.vellum, 6 * s)
    + solid(bowl, INK.vellum, 2) + stroke(`M${n1(x - 20 * s)} ${n1(base - 22 * s)}H${n1(x + 20 * s)}`, INK.umber, 2) + hatchIn(x - 16 * s, base - 20 * s, 18 * s, 18 * s, r);
}
const hatchIn = (x: number, y: number, w: number, h: number, r: Rand) => stroke(hatch(x, y, w, h, 60, 4, r, 0.2), INK.umber, 1, ' opacity="0.4"');

/** A cluster of crystals grown from a stone. */
export function crystals(x: number, base: number, s: number, r: Rand): string {
  const tone = [INK.lapis, INK.verdigris, INK.oxblood][Math.floor(r() * 3)];
  let out = solid(poly([[x - 20 * s, base], [x + 22 * s, base], [x + 16 * s, base - 9 * s], [x - 14 * s, base - 10 * s]], r, 0.6), INK.umber);
  const spikes: [number, number, number][] = [[-10, 30, -14], [0, 46, 0], [10, 34, 12], [-3, 22, -28], [15, 20, 30]];
  for (const [dx, len, turn] of spikes) {
    const bx = x + dx * s;
    const by = base - 7 * s;
    const a = (turn * Math.PI) / 180;
    const tx = bx + Math.sin(a) * len * s;
    const ty = by - Math.cos(a) * len * s;
    const nx = Math.cos(a) * 5 * s;
    const ny = Math.sin(a) * 5 * s;
    out += solid(poly([[bx - nx, by - ny], [bx + nx, by + ny], [tx + nx * 0.6, ty + ny * 0.6 + 6 * s], [tx, ty], [tx - nx * 0.6, ty - ny * 0.6 + 6 * s]], r, 0.3), tone, 1.4)
      + stroke(`M${n1(bx)} ${n1(by)}L${n1(tx)} ${n1(ty)}`, INK.bone, 1, ' opacity="0.45"');
  }
  return out;
}

/** A clay pot with a mandrake in it, the root showing a little more of its face than it should. */
export function mandrake(x: number, base: number, s: number, r: Rand): string {
  const pot = poly([[x - 16 * s, base - 26 * s], [x + 16 * s, base - 26 * s], [x + 12 * s, base], [x - 12 * s, base]], r, 0.6);
  let leaves = '';
  for (let i = 0; i < 5; i++) {
    const a = -1.2 + i * 0.6 + jit(r) * 0.15;
    const len = (24 + r() * 12) * s;
    const tx = x + Math.sin(a) * len;
    const ty = base - 30 * s - Math.cos(a) * len;
    leaves += solid(`M${n1(x)} ${n1(base - 30 * s)}Q${n1(x + Math.sin(a - 0.4) * len * 0.7)} ${n1(base - 30 * s - Math.cos(a - 0.4) * len * 0.7)} ${n1(tx)} ${n1(ty)}Q${n1(x + Math.sin(a + 0.4) * len * 0.7)} ${n1(base - 30 * s - Math.cos(a + 0.4) * len * 0.7)} ${n1(x)} ${n1(base - 30 * s)}Z`, INK.verdigris, 1.4);
  }
  const root = solid(roughCircle(x, base - 30 * s, 8 * s, r, 0.6, 10), INK.vellum, 1.6)
    + `<path d="M${n1(x - 3 * s)} ${n1(base - 31 * s)}h1M${n1(x + 3 * s)} ${n1(base - 31 * s)}h1M${n1(x - 2 * s)} ${n1(base - 27 * s)}q2 1.5 4 0" stroke="${INK.lacquer}" stroke-width="1.6" fill="none"/>`;
  return leaves + root + solid(pot, INK.oxblood, 2) + stroke(`M${n1(x - 16 * s)} ${n1(base - 21 * s)}H${n1(x + 16 * s)}`, INK.lacquer, 2);
}

/** A candle, lit or long out, on a dish of brass with its wax run down the side. */
export function candle(x: number, base: number, s: number, r: Rand, lit: number | null = null, wax: string = INK.bone): string {
  const h = (26 + r() * 22) * s;
  const body = poly([[x - 6 * s, base - 3 * s], [x + 6 * s, base - 3 * s], [x + 6 * s, base - h], [x + 2 * s, base - h - 3 * s], [x - 6 * s, base - h]], r, 0.4);
  const dish = solid(poly([[x - 13 * s, base], [x + 13 * s, base], [x + 10 * s, base - 4 * s], [x - 10 * s, base - 4 * s]], r, 0.4), INK.brass, 1.4);
  const drip = stroke(`M${n1(x - 6 * s)} ${n1(base - h + 4 * s)}q-2 ${n1(8 * s)} 1 ${n1(12 * s)}`, wax, 3 * s);
  const wick = stroke(`M${n1(x)} ${n1(base - h - 2 * s)}v${n1(-5 * s)}`, INK.lacquer, 1.4);
  const flame = lit == null ? '' : smallFlame(x, base - h - 6 * s, 14 * s, lit);
  return toy('candle', solid(body, wax, 1.6) + drip + dish + wick + flame);
}

/** A small flame that licks like the lamps', for candles and the burner under the still. */
export function smallFlame(x: number, y: number, h: number, n: number): string {
  const w = h * 0.32;
  const tongue = (k: number) => `M${n1(x)} ${n1(y - h * k)}C${n1(x + w * k * 0.9)} ${n1(y - h * k * 0.55)} ${n1(x + w * k)} ${n1(y - 2)} ${n1(x)} ${n1(y + 3)}C${n1(x - w * k)} ${n1(y - 2)} ${n1(x - w * k * 0.8)} ${n1(y - h * k * 0.6)} ${n1(x)} ${n1(y - h * k)}Z`;
  return `<g class="flame" style="--n:${n};transform-origin:${n1(x)}px ${n1(y + 3)}px"><path class="f1" d="${tongue(1)}" fill="${INK.oxblood}"/><path class="f2" d="${tongue(0.74)}" fill="${INK.brass}"/><path class="f3" d="${tongue(0.48)}" fill="${INK.gilt}"/><path class="f4" d="${tongue(0.22)}" fill="${INK.bone}"/></g>`;
}

/* ───────────── instruments ───────────── */

/** A globe of the heavens on a turned stand. */
export function globe(x: number, base: number, s: number, r: Rand): string {
  const rad = 30 * s;
  const cy = base - 22 * s - rad;
  let lines = '';
  for (const k of [-0.5, 0, 0.5]) lines += roughLine(x - rad * Math.cos(Math.asin(k)), cy + k * rad, x + rad * Math.cos(Math.asin(k)), cy + k * rad, r, 0.3, 3);
  const meridian = `M${n1(x)} ${n1(cy - rad)}C${n1(x + rad * 0.7)} ${n1(cy - rad * 0.5)} ${n1(x + rad * 0.7)} ${n1(cy + rad * 0.5)} ${n1(x)} ${n1(cy + rad)}`;
  return solid(poly([[x - 16 * s, base], [x + 16 * s, base], [x + 4 * s, base - 8 * s], [x + 3 * s, base - 22 * s], [x - 3 * s, base - 22 * s], [x - 4 * s, base - 8 * s]], r, 0.4), INK.umber)
    + solid(roughCircle(x, cy, rad, r, 0.6, 20), INK.lapis, 2) + stroke(lines, INK.gilt, 1.2, ' opacity="0.6"')
    + `<g class="globe-turn" style="transform-origin:${n1(x)}px ${n1(cy)}px">${stroke(meridian, INK.gilt, 1.2, ' opacity="0.6"')}${stroke(`${roughCircle(x - 10 * s, cy - 8 * s, 2, r, 0.2, 6)}${roughCircle(x + 6 * s, cy + 10 * s, 2, r, 0.2, 6)}${roughCircle(x + 14 * s, cy - 14 * s, 1.5, r, 0.2, 6)}`, INK.gilt, 1.6)}</g>`
    + `<path d="M${n1(x - rad - 5 * s)} ${n1(cy + 4 * s)}A${n1(rad + 5 * s)} ${n1(rad + 5 * s)} 0 0 1 ${n1(x + rad + 5 * s)} ${n1(cy - 4 * s)}" fill="none" stroke="${INK.brass}" stroke-width="${n1(4 * s)}"/>`;
}

/** An armillary sphere: brass rings about a small earth. */
export function armillary(x: number, base: number, s: number, r: Rand): string {
  const rad = 26 * s;
  const cy = base - 20 * s - rad;
  const ring = (rx: number, ry: number, turn: number) => `<ellipse cx="${n1(x)}" cy="${n1(cy)}" rx="${n1(rx)}" ry="${n1(ry)}" transform="rotate(${turn} ${n1(x)} ${n1(cy)})" fill="none" stroke="${INK.brass}" stroke-width="${n1(3 * s)}"/>`;
  return solid(poly([[x - 14 * s, base], [x + 14 * s, base], [x + 3 * s, base - 20 * s], [x - 3 * s, base - 20 * s]], r, 0.4), INK.umber)
    + `<g class="arm-rings">${ring(rad, rad, 0)}${ring(rad, rad * 0.35, -24)}${ring(rad * 0.35, rad, 18)}${solid(roughCircle(x, cy, 6 * s, r, 0.3, 10), INK.verdigris, 1.4)}`
    + `${stroke(`M${n1(x - rad * 0.8)} ${n1(cy + rad * 0.8)}L${n1(x + rad * 0.8)} ${n1(cy - rad * 0.8)}`, INK.gilt, 1.6)}</g>`;
}

/** A brass telescope on a short tripod, aimed at a ceiling. */
export function telescope(x: number, base: number, s: number, r: Rand): string {
  const legs = stroke(`${roughLine(x, base - 44 * s, x - 18 * s, base, r, 0.4, 2)}${roughLine(x, base - 44 * s, x + 18 * s, base, r, 0.4, 2)}${roughLine(x, base - 44 * s, x + 2 * s, base, r, 0.4, 2)}`, INK.umber, 4 * s);
  const tube = (x0: number, y0: number, x1: number, y1: number, w: number, tone: string) => stroke(`M${n1(x0)} ${n1(y0)}L${n1(x1)} ${n1(y1)}`, INK.lacquer, w + 3) + stroke(`M${n1(x0)} ${n1(y0)}L${n1(x1)} ${n1(y1)}`, tone, w);
  return legs + tube(x - 34 * s, base - 30 * s, x + 4 * s, base - 50 * s, 9 * s, INK.brass) + tube(x + 4 * s, base - 50 * s, x + 30 * s, base - 64 * s, 13 * s, INK.brass)
    + stroke(`M${n1(x - 8 * s)} ${n1(base - 44 * s)}L${n1(x - 6 * s)} ${n1(base - 47 * s)}M${n1(x + 14 * s)} ${n1(base - 55 * s)}L${n1(x + 16 * s)} ${n1(base - 58 * s)}`, INK.lacquer, 2);
}

/**
 * The still: a brick furnace with its burner lit, a pot on it, the head over the pot and the beak
 * running down to a receiver.
 */
export function alembic(x: number, base: number, s: number, r: Rand, n: number): string {
  const fw = 52 * s;
  const fh = 86 * s;
  const furnace = solid(rect(x - fw, base - fh, fw * 2, fh, r, 1), INK.oxblood, 2.4);
  let bricks = '';
  for (let row = 1; row < 5; row++) {
    const y = base - (fh * row) / 5;
    bricks += roughLine(x - fw + 2, y, x + fw - 2, y, r, 0.6, 3);
    for (let bx = x - fw + (row % 2 ? 18 : 6) * s; bx < x + fw - 6; bx += 26 * s) bricks += roughLine(bx, y, bx, y + fh / 5, r, 0.3, 1);
  }
  const mouth = `M${n1(x - 22 * s)} ${n1(base)}V${n1(base - 26 * s)}C${n1(x - 22 * s)} ${n1(base - 44 * s)} ${n1(x + 22 * s)} ${n1(base - 44 * s)} ${n1(x + 22 * s)} ${n1(base - 26 * s)}V${n1(base)}Z`;
  const coals = solid(poly([[x - 18 * s, base - 2], [x + 18 * s, base - 2], [x + 12 * s, base - 9 * s], [x - 14 * s, base - 8 * s]], r, 0.6), INK.gilt, 1.2);
  const top = base - fh;
  const potR = 40 * s;
  const pot = `M${n1(x - potR)} ${n1(top)}C${n1(x - potR * 1.1)} ${n1(top - potR * 1.3)} ${n1(x + potR * 1.1)} ${n1(top - potR * 1.3)} ${n1(x + potR)} ${n1(top)}Z`;
  const neckTop = top - potR * 1.05;
  const head = `M${n1(x - 16 * s)} ${n1(neckTop)}C${n1(x - 26 * s)} ${n1(neckTop - 40 * s)} ${n1(x + 26 * s)} ${n1(neckTop - 40 * s)} ${n1(x + 16 * s)} ${n1(neckTop)}Z`;
  const beak = `M${n1(x + 18 * s)} ${n1(neckTop - 18 * s)}C${n1(x + 70 * s)} ${n1(neckTop - 20 * s)} ${n1(x + 110 * s)} ${n1(top - 10 * s)} ${n1(x + 134 * s)} ${n1(base - 66 * s)}`;
  return toy('alembic', furnace + stroke(bricks, INK.lacquer, 1.4, ' opacity="0.55"') + solid(mouth, INK.lacquer, 2) + coals + smallFlame(x, base - 8 * s, 34 * s, n)
    + solid(pot, INK.brass, 2.4, ' class="still-pot"') + stroke(hatch(x - potR, top - potR, potR * 0.9, potR, 70, 5, r, 0.3), INK.umber, 1.2, ' opacity="0.4"')
    + solid(rect(x - 14 * s, neckTop, 28 * s, top - potR * 0.9 - neckTop + 4, r, 0.4), INK.brass, 2) + solid(head, INK.brass, 2.2)
    + stroke(beak, INK.lacquer, 9 * s) + stroke(beak, INK.brass, 5.5 * s)
    + flask(x + 138 * s, base, s * 1.1, r, INK.verdigris, 0));
}

/** A cabinet of small drawers, every one labelled and every label ruled. */
export function drawers(x0: number, top: number, x1: number, base: number, r: Rand): string {
  let out = solid(rect(x0, top, x1 - x0, base - top, r, 0.8), INK.umber, 2.6) + solid(rect(x0 - 8, top - 12, x1 - x0 + 16, 14, r, 0.6), INK.umber, 2.4)
    + stroke(roughLine(x0 - 4, top - 9, x1 + 4, top - 9, r, 0.4, 4), INK.gilt, 1.4, ' opacity="0.4"');
  const cols = Math.max(3, Math.round((x1 - x0) / 76));
  const rows = Math.max(2, Math.round((base - top - 20) / 46));
  const cw = (x1 - x0 - 16) / cols;
  const rh = (base - top - 18) / rows;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const dx = x0 + 8 + i * cw;
      const dy = top + 8 + j * rh;
      out += toy('drawer', solid(rect(dx + 2, dy + 2, cw - 4, rh - 4, r, 0.4), INK.umber, 1.6)
        + solid(rect(dx + cw / 2 - 11, dy + 7, 22, 10, r, 0.3), INK.vellum, 1)
        + solid(roughCircle(dx + cw / 2, dy + rh - 12, 3.5, r, 0.3, 8), INK.brass, 1.2));
    }
  }
  return out;
}

/* ───────────── hanging things ───────────── */

/** A chain of brass links from (x, y0) down to y1. */
export function chain(x: number, y0: number, y1: number): string {
  return `<path d="M${n1(x)} ${n1(y0)}V${n1(y1)}" stroke="${INK.lacquer}" stroke-width="5"/><path d="M${n1(x)} ${n1(y0)}V${n1(y1)}" stroke="${INK.brass}" stroke-width="3" stroke-dasharray="7 3"/>`;
}

/** A bundle of herbs hung head down to dry, from a string at (x, y): sprigs tied at the stalk, leaves along each. */
export function herbs(x: number, y: number, s: number, r: Rand): string {
  const len = (38 + r() * 22) * s;
  const tone = r() < 0.55 ? INK.verdigris : r() < 0.5 ? INK.umber : INK.oxblood;
  const tie = y + 8 * s;
  let stems = '';
  let leaves = '';
  for (let i = 0; i < 6; i++) {
    const a = (i - 2.5) * 0.11 + jit(r) * 0.05;
    const l = len * (0.75 + r() * 0.25);
    const tx = x + Math.sin(a) * l;
    const ty = tie + Math.cos(a) * l;
    stems += `M${n1(x + (i - 2.5) * 0.8 * s)} ${n1(tie)}Q${n1(x + Math.sin(a) * l * 0.5 + jit(r) * 2)} ${n1(tie + l * 0.5)} ${n1(tx)} ${n1(ty)}`;
    for (let k = 0; k < 3; k++) {
      const t = 0.42 + k * 0.22 + r() * 0.06;
      const lx = x + Math.sin(a) * l * t;
      const ly = tie + Math.cos(a) * l * t;
      const side = (k + i) % 2 ? 1 : -1;
      const turn = side * (30 + r() * 25) + (a * 180) / Math.PI;
      leaves += `<ellipse cx="${n1(lx + side * 3 * s)}" cy="${n1(ly)}" rx="${n1(2.6 * s)}" ry="${n1(6 * s)}" transform="rotate(${n1(-turn)} ${n1(lx + side * 3 * s)} ${n1(ly)})"/>`;
    }
  }
  return toy('herbs', stroke(`M${n1(x)} ${n1(y)}V${n1(tie)}`, INK.vellum, 1.2)
    + stroke(stems, INK.lacquer, 3.2 * s) + stroke(stems, tone, 1.6 * s)
    + `<g fill="${tone}" stroke="${INK.lacquer}" stroke-width="1">${leaves}</g>`
    + solid(rect(x - 5 * s, tie - 2 * s, 10 * s, 6 * s, r, 0.3), INK.vellum, 1), [x, y]);
}

/** A dried bat, wings half open, hung by its feet. */
export function bat(x: number, y: number, s: number, r: Rand): string {
  const wing = (k: 1 | -1) => solid(poly([[x, y + 8 * s], [x + k * 24 * s, y + 2 * s], [x + k * 20 * s, y + 12 * s], [x + k * 26 * s, y + 18 * s], [x + k * 14 * s, y + 20 * s], [x + k * 10 * s, y + 28 * s], [x, y + 22 * s]], r, 0.4), INK.umber, 1.4);
  return toy('bat', stroke(`M${n1(x)} ${n1(y - 10 * s)}V${n1(y + 4 * s)}`, INK.vellum, 1) + `<g class="bat-wings">${wing(1)}${wing(-1)}</g>` + solid(roughCircle(x, y + 22 * s, 6 * s, r, 0.3, 8), INK.umber, 1.4)
    + `<path d="M${n1(x - 4 * s)} ${n1(y + 26 * s)}l-2 ${n1(5 * s)}M${n1(x + 4 * s)} ${n1(y + 26 * s)}l2 ${n1(5 * s)}" stroke="${INK.lacquer}" stroke-width="1.6"/>`, [x, y - 10 * s]);
}

/**
 * The crocodile every proper laboratory hangs from its ceiling, stuffed and stitched, on two cords. It
 * sways a little on its own layer.
 */
export function crocodile(x0: number, x1: number, y: number, cordTop: number, r: Rand): string {
  const len = x1 - x0;
  const p = (t: number, dy: number): XY => [x0 + len * t, y + dy];
  const body = poly([
    p(0, 2), p(0.06, -4), p(0.18, -7), p(0.22, -10), p(0.3, -14), p(0.48, -18), p(0.62, -16), p(0.74, -11), p(0.86, -7), p(1, -2),
    p(0.86, 4), p(0.74, 8), p(0.6, 13), p(0.46, 14), p(0.3, 11), p(0.2, 6), p(0.08, 6),
  ], r, 0.8);
  let scutes = '';
  for (let t = 0.3; t < 0.92; t += 0.045) {
    const [sx, sy] = p(t, t < 0.62 ? -14 - (0.62 - Math.abs(t - 0.48) * 1.2) * 4 : -14 + (t - 0.62) * 22);
    scutes += `M${n1(sx - 4)} ${n1(sy + 2)}L${n1(sx)} ${n1(sy - 5)}L${n1(sx + 4)} ${n1(sy + 2)}`;
  }
  const legs = [0.36, 0.62].map((t) => solid(poly([p(t, 10), p(t + 0.04, 10), p(t + 0.05, 24), p(t + 0.08, 28), p(t - 0.01, 27), p(t - 0.01, 12)], r, 0.4), INK.verdigris, 1.6)).join('');
  const [ex, ey] = p(0.2, -6);
  const teeth = stroke(Array.from({ length: 6 }, (_, i) => { const [tx, ty] = p(0.03 + i * 0.025, 3); return `M${n1(tx)} ${n1(ty)}l2 4`; }).join(''), INK.bone, 1.6);
  const cords = stroke(`M${n1(x0 + len * 0.3)} ${n1(cordTop)}L${n1(x0 + len * 0.3)} ${n1(y - 12)}M${n1(x0 + len * 0.7)} ${n1(cordTop)}L${n1(x0 + len * 0.7)} ${n1(y - 14)}`, INK.vellum, 1.4, ' opacity="0.75"');
  const stitches = stroke(Array.from({ length: 9 }, (_, i) => { const [sx, sy] = p(0.3 + i * 0.05, 12 - Math.abs(i - 4)); return `M${n1(sx)} ${n1(sy - 3)}v6`; }).join(''), INK.vellum, 1.2, ' opacity="0.7"');
  return toy('crocodile', `<g class="swing">${cords}${legs}${solid(body, INK.verdigris, 2.4)}${stroke(hatch(x0 + len * 0.25, y - 16, len * 0.6, 26, 70, 6, r, 0.4), INK.lacquer, 1.2, ' opacity="0.35"')}${stroke(scutes, INK.lacquer, 1.6)}${stitches}${teeth}<path d="${roughCircle(ex, ey, 3.4, r, 0.2, 8)}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="1.2"/></g>`, [x0 + len / 2, cordTop]);
}

/**
 * One of his hanging oil lamps: a brass font, a glass chimney with the flame inside it, a cap and a
 * hook on its chain. The flame is the lamp's own, licking and burning lower as the Attempt goes on.
 */
export function lamp(x: number, y: number, r: Rand, n: number): string {
  const flame = (h: number, w: number) => `M${n1(x)} ${n1(y - h)}C${n1(x + w * 0.9)} ${n1(y - h * 0.55)} ${n1(x + w)} ${n1(y - 3)} ${n1(x)} ${n1(y + 5)}C${n1(x - w)} ${n1(y - 3)} ${n1(x - w * 0.8)} ${n1(y - h * 0.6)} ${n1(x)} ${n1(y - h)}Z`;
  const chimney = `M${n1(x - 13)} ${n1(y + 10)}C${n1(x - 24)} ${n1(y - 8)} ${n1(x - 12)} ${n1(y - 30)} ${n1(x - 8)} ${n1(y - 52)}H${n1(x + 8)}C${n1(x + 12)} ${n1(y - 30)} ${n1(x + 24)} ${n1(y - 8)} ${n1(x + 13)} ${n1(y + 10)}Z`;
  const font = `M${n1(x - 30)} ${n1(y + 10)}H${n1(x + 30)}C${n1(x + 30)} ${n1(y + 34)} ${n1(x + 12)} ${n1(y + 44)} ${n1(x)} ${n1(y + 46)}C${n1(x - 12)} ${n1(y + 44)} ${n1(x - 30)} ${n1(y + 34)} ${n1(x - 30)} ${n1(y + 10)}Z`;
  const cap = poly([[x - 14, y - 52], [x + 14, y - 52], [x + 8, y - 64], [x - 8, y - 64]], r, 0.4);
  const arms = stroke(`M${n1(x - 26)} ${n1(y + 12)}Q${n1(x - 30)} ${n1(y - 40)} ${n1(x)} ${n1(y - 78)}Q${n1(x + 30)} ${n1(y - 40)} ${n1(x + 26)} ${n1(y + 12)}`, INK.brass, 2.4);
  return `<g class="lamp" data-toy="lamp" style="--n:${n};transform-box:view-box;transform-origin:${n1(x)}px ${n1(y - 78)}px">
    ${arms}
    <g class="burn" style="transform-origin:${n1(x)}px ${n1(y + 5)}px"><g class="flame" style="transform-origin:${n1(x)}px ${n1(y + 5)}px">
      <path class="f1" d="${flame(40, 12)}" fill="${INK.oxblood}"/>
      <path class="f2" d="${flame(31, 9)}" fill="${INK.brass}"/>
      <path class="f3" d="${flame(20, 6)}" fill="${INK.gilt}"/>
      <path class="f4" d="${flame(9, 3)}" fill="${INK.bone}"/>
    </g></g>
    <path d="${chimney}" fill="${INK.gilt}" fill-opacity="0.12" stroke="${INK.lacquer}" stroke-width="2.2"/>
    ${glint(x - 9, y - 40, 34)}
    ${solid(cap, INK.brass, 2)}
    ${solid(font, INK.brass, 2.4)}${stroke(hatch(x - 28, y + 12, 26, 32, 60, 5, r, 0.3), INK.umber, 1.2, ' opacity="0.45"')}
    ${solid(roughCircle(x, y + 50, 4, r, 0.3, 8), INK.brass, 1.4)}
  </g>`;
}

/* ───────────── the old curios, and one name for every curio ───────────── */

/** The small curios of the old shelves, kept: bottle, eye jar, books, skull, orb, clock, mask, candle stub, hourglass, idol, astrolabe ring, morris board. */
export function trinket(kind: number, x: number, base: number, s: number, r: Rand, lit: 1 | -1): string {
  const rim = (d: string) => `<path d="${d}" fill="none" stroke="${INK.gilt}" stroke-width="1.6" opacity="0.55" transform="translate(${lit * 1.5} 0)"/>`;
  const shape = (d: string, fill: string = INK.umber, more = '') => `<path d="${d}" fill="${fill}" stroke="${INK.lacquer}" stroke-width="2"${more}/>`;
  const p = (pts: [number, number][]) => roughPoly(pts.map(([dx, dy]) => ({ x: x + dx * s, y: base - dy * s })), r, 1.2);
  switch (kind % 12) {
    case 0: { // bottle
      const d = p([[-14, 0], [14, 0], [16, 34], [6, 44], [6, 64], [-6, 64], [-6, 44], [-16, 34]]);
      return shape(d, INK.verdigris) + rim(p([[16, 34], [6, 44], [6, 62]])) + `<path d="${p([[-6, 64], [6, 64], [5, 70], [-5, 70]])}" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="1.5"/>`;
    }
    case 1: { // a jar with something looking out of it
      const d = p([[-22, 0], [22, 0], [24, 44], [18, 52], [-18, 52], [-24, 44]]);
      const eye = roughCircle(x + 2 * s, base - 24 * s, 9 * s, r, 0.6, 12);
      return shape(d, INK.verdigris) + `<path d="${eye}" fill="${INK.bone}" opacity="0.8"/><path d="${roughCircle(x + 4 * s, base - 24 * s, 4 * s, r, 0.3, 10)}" fill="${INK.lacquer}" class="jar-eye"/>` + `<path d="${p([[-20, 52], [20, 52], [20, 58], [-20, 58]])}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1.5"/>` + rim(p([[24, 44], [22, 4]]));
    }
    case 2: { // stacked books, none of them straight
      let out = '';
      let y = 0;
      for (let i = 0; i < 3 + Math.floor(r() * 2); i++) {
        const w = 40 + r() * 22;
        const h = 9 + r() * 6;
        const off = jit(r) * 6;
        const tone = [INK.oxblood, INK.lapis, INK.umber, INK.verdigris][Math.floor(r() * 4)];
        out += `<path d="${p([[-w / 2 + off, y], [w / 2 + off, y], [w / 2 + off, y + h], [-w / 2 + off, y + h]])}" fill="${tone}" stroke="${INK.lacquer}" stroke-width="1.5"/>`;
        y += h;
      }
      return out;
    }
    case 3: { // skull, grinning back at the trader
      const head = roughCircle(x, base - 30 * s, 20 * s, r, 1, 14);
      const jaw = p([[-12, 0], [12, 0], [13, 14], [-13, 14]]);
      return shape(jaw, INK.vellum, ' class="skull-jaw"') + shape(head, INK.vellum)
        + `<path d="${roughCircle(x - 7 * s, base - 30 * s, 5.5 * s, r, 0.4, 8)}" fill="${INK.lacquer}"/><path d="${roughCircle(x + 7 * s, base - 30 * s, 5.5 * s, r, 0.4, 8)}" fill="${INK.lacquer}"/>`
        + `<path d="M${x - 8 * s} ${base - 6 * s} V${base - 1 * s} M${x - 3 * s} ${base - 6 * s} V${base - 1 * s} M${x + 2 * s} ${base - 6 * s} V${base - 1 * s} M${x + 7 * s} ${base - 6 * s} V${base - 1 * s}" stroke="${INK.lacquer}" stroke-width="1.4"/>`;
    }
    case 4: { // crystal orb on a stand
      const orb = roughCircle(x, base - 30 * s, 18 * s, r, 0.6, 16);
      return shape(p([[-14, 0], [14, 0], [8, 12], [-8, 12]]), INK.brass) + shape(orb, INK.lapis) + `<path class="orb-glow" d="${orb}" fill="${INK.gilt}" opacity="0"/>` + `<path d="M${x - 9 * s} ${base - 38 * s} q4 -6 10 -6" stroke="${INK.bone}" stroke-width="2" fill="none" opacity="0.6"/>`;
    }
    case 5: { // stopped clock
      const face = roughCircle(x, base - 28 * s, 20 * s, r, 0.6, 16);
      return shape(p([[-20, 0], [20, 0], [18, 10], [-18, 10]]), INK.umber) + shape(face, INK.brass)
        + `<path d="${roughCircle(x, base - 28 * s, 15 * s, r, 0.4, 14)}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="1.2"/>`
        + `<path class="clock-hands" style="transform-origin:${n1(x)}px ${n1(base - 28 * s)}px" d="M${x} ${base - 28 * s} L${x - 2 * s} ${base - 39 * s} M${x} ${base - 28 * s} L${x + 8 * s} ${base - 24 * s}" stroke="${INK.lacquer}" stroke-width="1.6"/>`;
    }
    case 6: { // a mask that has seen things
      const m = p([[-18, 6], [18, 6], [20, 34], [12, 50], [-12, 50], [-20, 34]]);
      return shape(m, INK.bone) + `<path d="${p([[-12, 32], [-4, 30], [-5, 36], [-12, 36]])}" fill="${INK.lacquer}"/><path d="${p([[4, 30], [12, 32], [12, 36], [5, 36]])}" fill="${INK.lacquer}"/><path d="M${x - 8 * s} ${base - 16 * s} q8 6 16 0" stroke="${INK.lacquer}" stroke-width="2" fill="none"/>` + rim(p([[20, 34], [12, 50]]));
    }
    case 7: { // candle stub, unlit, dripping
      return shape(p([[-8, 0], [8, 0], [8, 30], [3, 33], [-8, 30]]), INK.bone) + `<path d="M${x - 8 * s} ${base - 24 * s} q-2 10 1 14" stroke="${INK.bone}" stroke-width="3" fill="none"/>` + `<path d="M${x} ${base - 33 * s} v-6" stroke="${INK.lacquer}" stroke-width="1.5"/>` + shape(p([[-14, 0], [14, 0], [12, 4], [-12, 4]]), INK.brass);
    }
    case 8: { // hourglass, stuck
      return shape(p([[-14, 0], [14, 0], [14, 4], [-14, 4]]), INK.umber) + shape(p([[-14, 48], [14, 48], [14, 52], [-14, 52]]), INK.umber)
        + `<path d="${p([[-10, 4], [10, 4], [2, 26], [10, 48], [-10, 48], [-2, 26]])}" fill="${INK.bone}" opacity="0.35" stroke="${INK.lacquer}" stroke-width="1.5"/>`
        + `<path d="${p([[-8, 4], [8, 4], [0, 14]])}" fill="${INK.vellum}"/>`;
    }
    case 9: { // a little idol
      return shape(p([[-12, 0], [12, 0], [10, 20], [14, 30], [8, 44], [-8, 44], [-14, 30], [-10, 20]]), INK.verdigris)
        + `<path d="${roughCircle(x - 4 * s, base - 34 * s, 2.4 * s, r, 0.2, 6)}" fill="${INK.gilt}" class="idol-eye"/><path d="${roughCircle(x + 4 * s, base - 34 * s, 2.4 * s, r, 0.2, 6)}" fill="${INK.gilt}" class="idol-eye"/>`;
    }
    case 10: { // brass astrolabe ring
      const ring = roughCircle(x, base - 30 * s, 22 * s, r, 0.6, 18);
      const inner = roughCircle(x, base - 30 * s, 14 * s, r, 0.5, 14);
      return `<g class="astro-rings"><path d="${ring}" fill="none" stroke="${INK.brass}" stroke-width="${5 * s}"/><path d="${inner}" fill="none" stroke="${INK.brass}" stroke-width="${2.5 * s}" transform="rotate(30 ${x} ${base - 30 * s})"/></g>` + shape(p([[-10, 0], [10, 0], [4, 8], [-4, 8]]), INK.umber);
    }
    default: { // a tiny Nine Men's Morris board, abandoned
      const b = p([[-22, 0], [22, 0], [22, 40], [-22, 40]]);
      return shape(b, INK.vellum) + `<path d="${roughPoly([{ x: x - 16 * s, y: base - 34 * s }, { x: x + 16 * s, y: base - 34 * s }, { x: x + 16 * s, y: base - 6 * s }, { x: x - 16 * s, y: base - 6 * s }], r, 0.6)}${roughPoly([{ x: x - 8 * s, y: base - 27 * s }, { x: x + 8 * s, y: base - 27 * s }, { x: x + 8 * s, y: base - 13 * s }, { x: x - 8 * s, y: base - 13 * s }], r, 0.5)}" fill="none" stroke="${INK.lacquer}" stroke-width="1.2"/>`;
    }
  }
}


/** Every curio a shelf, the bench or the wear can hold, by name, and half its width at scale 1. */
export const CURIO_HALF = {
  eyejar: 24, skull: 20, orb: 18, clock: 20, mask: 20, hourglass: 14, idol: 14, astrolabe: 24, bottle: 16, morris: 22,
  jar: 22, specimen: 18, flask: 20, retort: 22, crystals: 22, powders: 34, belljar: 27, scrolls: 38, chest: 30,
  stack: 36, candle: 13, mandrake: 18, mortar: 22, globe: 34, armillary: 30, telescope: 36,
} as const;
export type Curio = keyof typeof CURIO_HALF;

/** Draws a curio by name, as a thing that answers a press. */
export function curio(kind: Curio, x: number, base: number, s: number, r: Rand): string {
  const drawn = drawCurio(kind, x, base, s, r);
  return kind === 'stack' || kind === 'candle' ? drawn : toy(kind, drawn);
}

function drawCurio(kind: Curio, x: number, base: number, s: number, r: Rand): string {
  switch (kind) {
    case 'bottle': return trinket(0, x, base, s, r, 1);
    case 'eyejar': return trinket(1, x, base, s, r, 1);
    case 'skull': return trinket(3, x, base, s, r, 1);
    case 'orb': return trinket(4, x, base, s, r, 1);
    case 'clock': return trinket(5, x, base, s, r, 1);
    case 'mask': return trinket(6, x, base, s, r, 1);
    case 'hourglass': return trinket(8, x, base, s, r, 1);
    case 'idol': return trinket(9, x, base, s, r, 1);
    case 'astrolabe': return trinket(10, x, base, s, r, 1);
    case 'morris': return trinket(11, x, base, s, r, 1);
    case 'jar': return jar(x, base, s, r);
    case 'specimen': return specimen(x, base, s, r);
    case 'flask': return flask(x, base, s, r);
    case 'retort': return retort(x - 14 * s, base, s * 0.8, r);
    case 'crystals': return crystals(x, base, s, r);
    case 'powders': return powders(x, base, s, r);
    case 'belljar': return bellJar(x, base, s, r);
    case 'scrolls': return scrolls(x, base, s, r);
    case 'chest': return chest(x, base, s, r);
    case 'stack': return bookStack(x, base, 2 + Math.floor(r() * 3), r, s * 0.9);
    case 'candle': return candle(x, base, s, r);
    case 'mandrake': return mandrake(x, base, s, r);
    case 'mortar': return mortar(x, base, s, r);
    case 'globe': return globe(x, base, s, r);
    case 'armillary': return armillary(x, base, s, r);
    case 'telescope': return telescope(x, base, s, r);
  }
}

/**
 * A shelf's load from x0 to x1: the curios named, each where it is put, and books filling every span
 * between them wide enough for a few.
 */
export function shelfLoad(x0: number, x1: number, base: number, maxH: number, r: Rand, things: readonly (readonly [number, Curio, number?])[], gaps: readonly (readonly [number, number])[] = []): string {
  let out = '';
  let cursor = x0 + 2;
  const stops = [
    ...things.map(([x, kind, scale = 1]) => ({ from: x - CURIO_HALF[kind] * scale - 4, to: x + CURIO_HALF[kind] * scale + 4, draw: () => curio(kind, x, base, scale, r) })),
    ...gaps.map(([from, to]) => ({ from, to, draw: () => '' })),
  ].sort((a, b) => a.from - b.from);
  for (const stop of stops) {
    if (stop.from - cursor > 16) out += bookRow(cursor, stop.from, base, maxH, r);
    out += stop.draw();
    cursor = Math.max(cursor, stop.to);
  }
  if (x1 - cursor > 16) out += bookRow(cursor, x1, base, maxH, r);
  return out;
}

/* ───────────── the room ───────────── */

/**
 * Where everything in the laboratory stands, in the den scene's 1600×900 units. The bookcase is behind
 * him, which is all a wide window shows of the room; the bench with its still to his left and the cabinet
 * of drawers to his right are what a narrow one shows, either side of him.
 */
export const LAB = {
  /** The bookcase: its outer sides, the top of its cornice and its shelves, top to bottom. */
  case: { x0: 540, x1: 1060, top: 100, shelves: [234, 342, 450, 558, 666, 774] as const, base: 786 },
  /** The shelves on the walls either side: [x0, x1, y]. */
  walls: [[24, 500, 336], [24, 500, 488], [1100, 1576, 336], [1100, 1576, 488]] as const,
  /** The bench's top, and the shelf beneath it. */
  bench: { x0: 10, x1: 528, top: 742, under: 846 },
  /** The cabinet of drawers, and the top things stand on. */
  drawers: { x0: 1092, x1: 1580, top: 722, stand: 710 },
  /** The floor. */
  floor: 886,
  /** His two lamps, hung either side of him close enough to light his face: where each flame stands. */
  lamps: [[640, 300], [960, 300]] as const,
  /** The other flames in the room: the burner under the still, and a candle on the drawers. */
  flames: [[150, 734], [1416, 664]] as const,
  /**
   * Spans of shelf left empty, [x0, x1, y], in the order the room's wear fills them, two a Measure: the
   * bookcase's upper shelves (which a wide window shows) first, interleaved with the walls and the lower
   * shelves (which a narrow one does).
   */
  gaps: [
    [700, 770, 234], [1244, 1330, 336], [748, 826, 342], [96, 214, 488], [922, 990, 234], [562, 660, 666], [636, 700, 450], [1300, 1398, 488],
    [934, 986, 450], [136, 262, 336], [940, 1038, 558], [562, 650, 558], [930, 986, 666], [640, 720, 774], [880, 966, 774],
  ] as const,
} as const;

/** The shelf height above each shelf's top, for the books that fill it. */
export function shelfRoom(y: number): number {
  if (LAB.walls.some(([, , wy]) => wy === y)) return 78;
  const i = LAB.case.shelves.indexOf(y as (typeof LAB.case.shelves)[number]);
  return i <= 0 ? y - LAB.case.top - 32 : y - LAB.case.shelves[i - 1] - 20;
}

/** The empty spans on the shelf at y between x0 and x1. */
export const gapsOn = (y: number, x0: number, x1: number) => LAB.gaps.filter(([a, b, gy]) => gy === y && a >= x0 && b <= x1).map(([a, b]) => [a, b] as const);
