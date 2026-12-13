import type { BoardGeometry } from '../game/boards';
import { LAB, bookRow, bookStack, curio, herbs, shelfRoom, type Curio } from './lab';
import { INK } from './palette';
import { hash, jit, rand, roughArc, roughCircle, roughLine, roughPoly, type Pt, type Rand } from './rough';

/**
 * Wear: the things of an Attempt grow a little older with every Measure it completes.
 *
 * Through the first nine the board is handled: scuffs gather beside its points where stones are
 * slid, fingers rub the face, the grooves darken as the gilt is worn from their edges, a tally is
 * scratched into the brass and verdigris creeps over it. The Workshop fills up: after each visit he
 * shelves more books in the gaps, sets more things out along the shelves' edges, stacks tomes on the
 * floor and hangs more up to dry; a note is tied to a shelf, dust settles and webs are spun, and his
 * lamps burn lower.
 *
 * Beyond the Ninth nothing more wears. Instead, faint marks in ash begin to appear that nobody made:
 * on the face, in the tally, over the Workshop's shelves and on the notes tied there.
 *
 * Every mark is seeded by the Attempt and the Measure that laid it, so an Attempt keeps its own
 * marks, and each Measure only adds to what was there. Nothing here touches a rule.
 */

/** Completed Measures by which the first nine have worn the board as far as it will wear. */
export const WEAR_FULL = 8;
/** Completed Measures Beyond the Ninth after which no further ash appears. */
export const ASH_MAX = 18;
/** Notes the Workshop wall has room for. */
export const NOTE_MAX = 12;

export interface Wear {
  /** Measures completed in this Attempt. */
  done: number;
  /** How worn the first nine have left things, 0 to 1. */
  worn: number;
  /** Ash marks laid Beyond the Ninth. */
  ash: number;
}

export function wearOf(done: number): Wear {
  const d = Math.max(0, Math.floor(Number.isFinite(done) ? done : 0));
  return { done: d, worn: Math.min(d, WEAR_FULL) / WEAR_FULL, ash: Math.min(Math.max(0, d - WEAR_FULL), ASH_MAX) };
}

/** The random source for one kind of mark laid by one Measure of one Attempt. */
function stream(seed: number, what: string, k: number): Rand {
  return rand(hash(`${seed}:${what}:${k}`));
}

const f = (n: number) => (Math.round(n * 100) / 100).toString();

/* ───────────── the board ───────────── */

/**
 * Scuffs where stones are set down and slid away: short worn arcs just outside a point's ring, and
 * now and then a drag mark beside a groove. Never on a groove, never inside a point.
 */
function scuffs(geometry: BoardGeometry, seed: number, k: number): string {
  const r = stream(seed, 'scuff', k);
  let out = '';
  for (let i = 0; i < 3; i++) {
    const pos = Math.floor(r() * geometry.points.length);
    const point = geometry.points[pos];
    if (r() < 0.72) {
      const rad = 4 + r() * 1.3;
      const a0 = r() * 360;
      out += `<path class="scuff" d="${roughArc(point.x, point.y, rad, a0, a0 + 20 + r() * 34, r, 0.05)}"/>`;
      continue;
    }
    const near = geometry.neighbors[pos] ?? [];
    const toward = near.length ? geometry.points[near[Math.floor(r() * near.length)]] : { x: 50, y: 50 };
    const dx = toward.x - point.x;
    const dy = toward.y - point.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const side = r() < 0.5 ? -1 : 1;
    const along = 4.6 + r() * 2.4;
    const off = side * (1.2 + r() * 0.8);
    const x = point.x + ux * along - uy * off;
    const y = point.y + uy * along + ux * off;
    const l = 0.8 + r() * 1.6;
    const bend = jit(r) * 0.12;
    out += `<path class="scuff" d="${roughLine(x - (ux + bend) * l / 2, y - (uy - bend) * l / 2, x + (ux - bend) * l / 2, y + (uy + bend) * l / 2, r, 0.08, 2)}"/>`;
  }
  // Where fingers rest, the face is rubbed a shade darker.
  const pos = Math.floor(r() * geometry.points.length);
  const p = geometry.points[pos];
  out += `<path class="rub" d="${roughCircle(p.x + jit(r) * 1.4, p.y + jit(r) * 1.4, 3.6 + r() * 1.8, r, 0.5, 12)}"/>`;
  return out;
}

/** A place on the face clear of every point and of the medallion, for a mark nobody made. */
function clearSpot(geometry: BoardGeometry, r: Rand): Pt | null {
  for (let tries = 0; tries < 40; tries++) {
    const x = 4 + r() * 92;
    const y = 4 + r() * 92;
    if (Math.hypot(x - 50, y - 50) < 14) continue;
    if (geometry.points.every((point) => Math.hypot(point.x - x, point.y - y) >= 6)) return { x, y };
  }
  return null;
}

/** A faint mark in ash: a thumbprint, a smear, or part of a sign. */
function ashMark(geometry: BoardGeometry, seed: number, k: number): string {
  const r = stream(seed, 'ash', k);
  const at = clearSpot(geometry, r);
  if (!at) return '';
  const kind = Math.floor(r() * 3);
  const turn = r() * 360;
  if (kind === 0) {
    let d = '';
    for (let ring = 0; ring < 4; ring++) {
      const rad = 0.7 + ring * 0.55;
      const from = r() * 60;
      d += roughArc(at.x, at.y, rad, from, from + 230 + r() * 90, r, 0.06);
    }
    return `<path class="ash-mark print" d="${d}" transform="rotate(${f(turn)} ${f(at.x)} ${f(at.y)})"/>`;
  }
  if (kind === 1) {
    const w = 2.4 + r() * 2.4;
    const h = 0.9 + r() * 0.9;
    const blob = roughPoly([
      { x: at.x - w, y: at.y - h * 0.4 }, { x: at.x - w * 0.2, y: at.y - h }, { x: at.x + w, y: at.y - h * 0.2 },
      { x: at.x + w * 0.4, y: at.y + h }, { x: at.x - w * 0.6, y: at.y + h * 0.7 },
    ], r, 0.35);
    return `<path class="ash-smear" d="${blob}" transform="rotate(${f(turn)} ${f(at.x)} ${f(at.y)})"/>`;
  }
  const rad = 1.6 + r() * 1.2;
  const start = r() * 360;
  const arc = roughArc(at.x, at.y, rad, start, start + 200 + r() * 110, r, 0.08);
  const stroke = roughLine(at.x - rad * 1.2, at.y + jit(r) * rad * 0.5, at.x + rad * 1.2, at.y + jit(r) * rad * 0.5, r, 0.1, 3);
  return `<path class="ash-mark sign" d="${arc}${stroke}"/>`;
}

/**
 * The marks Measures have left on the face, drawn in the board's 0–100 space under its grooves.
 * Each completed Measure adds its own group after the last, so an earlier state is always a prefix.
 */
export function boardWear(geometry: BoardGeometry, seed: number, done: number): string {
  const wear = wearOf(done);
  let out = '';
  const last = Math.min(wear.done, WEAR_FULL + ASH_MAX);
  for (let k = 1; k <= last; k++) {
    out += `<g class="wear-m" data-m="${k}">${k <= WEAR_FULL ? scuffs(geometry, seed, k) : ashMark(geometry, seed, k)}</g>`;
  }
  return out;
}

/* ───────────── the brass frame ───────────── */

/** The strokes of a tally gated in fives, one path each, so each can take its own ink. */
function tallyStrokes(count: number, h: number, r: Rand): string[] {
  const out: string[] = [];
  const gap = 3.4;
  let cursor = 1.5;
  for (let i = 0; i < count; i++) {
    if (i % 5 === 4) {
      const start = cursor - gap * 4 - gap * 0.4;
      out.push(roughLine(start, h * 0.8, cursor - gap * 0.3, h * 0.2, r, 0.25, 3));
      cursor += gap * 1.8;
    } else {
      const lean = jit(r) * 0.6;
      out.push(roughLine(cursor + lean, 1, cursor - lean, h - 1, r, 0.2, 2));
      cursor += gap;
    }
  }
  return out;
}

/** A spot of verdigris on the brass, for one completed Measure. */
function patina(seed: number, k: number): string {
  const r = stream(seed, 'patina', k);
  const band = Math.floor(r() * 4);
  // Clear of the rivets at the corners and the middles, and of the tally at the lower left.
  let along = 8 + r() * 84;
  if (Math.abs(along - 50) < 5) along += along < 50 ? -6 : 6;
  if (band === 2 && along < 34) along += 34;
  const inset = 3 + r() * 5;
  const w = 10 + r() * 12;
  const h = 5 + r() * 5;
  const vertical = band === 1 || band === 3;
  const place = band === 0 ? `left:${f(along)}%;top:${f(inset)}px`
    : band === 1 ? `top:${f(along)}%;right:${f(inset)}px`
      : band === 2 ? `left:${f(along)}%;bottom:${f(inset)}px`
        : `top:${f(along)}%;left:${f(inset)}px`;
  const size = vertical ? `width:${f(h)}px;height:${f(w)}px;margin-top:${f(-w / 2)}px` : `width:${f(w)}px;height:${f(h)}px;margin-left:${f(-w / 2)}px`;
  const vw = vertical ? h : w;
  const vh = vertical ? w : h;
  const blob = roughPoly([
    { x: vw * 0.08, y: vh * 0.45 }, { x: vw * 0.3, y: vh * 0.1 }, { x: vw * 0.7, y: vh * 0.15 },
    { x: vw * 0.95, y: vh * 0.5 }, { x: vw * 0.65, y: vh * 0.92 }, { x: vw * 0.25, y: vh * 0.85 },
  ], r, 0.8);
  let specks = '';
  for (let i = 0; i < 4; i++) specks += `<circle cx="${f(r() * vw)}" cy="${f(r() * vh)}" r="${f(0.5 + r() * 0.8)}"/>`;
  return `<svg class="patina" style="${place};${size}" viewBox="0 0 ${f(vw)} ${f(vh)}" aria-hidden="true"><path class="patina-bloom" d="${blob}"/><g class="patina-specks">${specks}</g></svg>`;
}

/**
 * The frame's wear, laid over its brass in pixels: a tally scratched for every completed Measure
 * (in ash past the Ninth) and a spot of verdigris for each from the third on.
 */
export function frameWear(seed: number, done: number): string {
  const wear = wearOf(done);
  const count = Math.min(wear.done, 9 + ASH_MAX);
  const r = stream(seed, 'tally', 0);
  const strokes = tallyStrokes(count, 13, r);
  const width = count ? 4 + Math.ceil(count / 5) * 3.4 * 5.4 : 0;
  const tally = strokes.length
    ? `<svg class="measure-tally" viewBox="0 0 ${f(width)} 13" style="width:${f(width)}px" aria-hidden="true">${strokes.map((d, i) => {
      const ash = i >= 9 ? ' ash' : '';
      return `<path class="gleam${ash}" d="${d}" transform="translate(0.6 0.7)"/><path class="scratch${ash}" d="${d}"/>`;
    }).join('')}</svg>`
    : '';
  let spots = '';
  for (let k = 3; k <= Math.min(wear.done, WEAR_FULL + 1); k++) spots += patina(seed, k);
  return `${spots}${tally}`;
}

/* ───────────── the Workshop ───────────── */

/** Where notes are tied to the shelves' edges, in the scene's units: where a wide window shows them first. */
const NOTE_SPOTS: readonly Pt[] = [
  { x: 870, y: 262 }, { x: 604, y: 262 }, { x: 1000, y: 262 }, { x: 742, y: 370 },
  { x: 700, y: 262 }, { x: 884, y: 370 }, { x: 590, y: 370 }, { x: 1012, y: 370 },
  { x: 586, y: 478 }, { x: 1016, y: 478 }, { x: 586, y: 586 }, { x: 1016, y: 586 },
];

/** Every shelf in the room, [x0, x1, y], for the dust. */
const SHELVES: readonly [number, number, number][] = [
  ...LAB.case.shelves.map((y) => [LAB.case.x0 + 20, LAB.case.x1 - 20, y] as [number, number, number]),
  ...LAB.walls.map(([x0, x1, y]) => [x0 + 6, x1 - 6, y] as [number, number, number]),
];

/**
 * Where something more is set out after a Measure, along the front of a shelf and over what is shelved
 * there: on the bookcase's upper shelves first, clear of his lamps.
 */
const FRONT_SPOTS: readonly Pt[] = [
  { x: 590, y: 234 }, { x: 850, y: 342 }, { x: 760, y: 234 }, { x: 700, y: 450 },
  { x: 1012, y: 342 }, { x: 576, y: 558 }, { x: 930, y: 234 }, { x: 860, y: 450 },
];
/** What can be set out along a shelf's front, small. */
const FRONT: readonly Curio[] = ['candle', 'skull', 'hourglass', 'jar', 'scrolls', 'crystals', 'stack', 'bottle', 'flask', 'mortar', 'orb', 'chest'];
/** What can stand in a gap among new books. */
const SHELVED: readonly Curio[] = ['jar', 'specimen', 'flask', 'skull', 'powders', 'crystals', 'bottle', 'eyejar', 'clock', 'belljar', 'orb', 'mandrake'];
/** Piles on the floor, beside the furniture: [x, y]. */
const PILES: readonly Pt[] = [{ x: 520, y: LAB.floor }, { x: 1078, y: LAB.floor }, { x: 60, y: LAB.floor }, { x: 1560, y: LAB.floor }];
/** Where more is hung to dry from the bookcase's cornice and the beam. */
const HANGS: readonly Pt[] = [{ x: 598, y: 122 }, { x: 1000, y: 122 }, { x: 330, y: 38 }, { x: 1420, y: 38 }];

/** A note tied to a shelf after one visit: a scrap of paper, a few lines in a hurried hand, a pin. */
function note(seed: number, k: number, at: Pt): string {
  const r = stream(seed, 'note', k);
  const ink = k > 9 ? INK.ash : INK.umber;
  const w = 30 + r() * 8;
  const h = 38 + r() * 8;
  const turn = jit(r) * 9;
  const x = at.x - w / 2;
  const y = at.y - h / 2;
  const paper = roughPoly([{ x, y }, { x: x + w, y: y + jit(r) }, { x: x + w + jit(r), y: y + h }, { x: x + jit(r), y: y + h + jit(r) }], r, 0.9);
  const fold = roughPoly([{ x: x + w - 8, y: y + h }, { x: x + w, y: y + h - 8 }, { x: x + w - 6, y: y + h - 6 }], r, 0.4);
  let lines = '';
  const rows = 3 + Math.floor(r() * 3);
  for (let i = 0; i < rows; i++) {
    const ly = y + 11 + i * ((h - 16) / rows);
    lines += roughLine(x + 5, ly, x + 6 + (w - 12) * (0.45 + r() * 0.5), ly + jit(r) * 0.8, r, 0.7, 4);
  }
  // Now and then a little diagram instead of a line: a ring and a cross, as if working something out.
  const sketch = r() < 0.35 ? `<path d="${roughCircle(x + w * 0.7, y + h * 0.62, 4.5, r, 0.4, 9)}${roughLine(x + w * 0.7 - 6, y + h * 0.62, x + w * 0.7 + 6, y + h * 0.62, r, 0.3, 2)}" fill="none" stroke="${ink}" stroke-width="1" opacity="0.7"/>` : '';
  return `<g data-toy="note" style="transform-box:view-box;transform-origin:${f(at.x)}px ${f(y - 22)}px"><g class="den-note" transform="rotate(${f(turn)} ${f(at.x)} ${f(y)})">
    <path d="M${f(at.x)} ${f(y - 22)}L${f(at.x)} ${f(y + 3)}" stroke="${INK.vellum}" stroke-width="1" opacity="0.7"/>
    <path d="${paper}" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="1.4"/>
    <path d="${fold}" fill="${INK.umber}" opacity="0.45"/>
    <path d="${lines}" fill="none" stroke="${ink}" stroke-width="1.3" stroke-linecap="round" opacity="0.75"/>
    ${sketch}
    <circle cx="${f(at.x + jit(r) * 3)}" cy="${f(y + 4)}" r="3.2" fill="${k > 9 ? INK.ash : INK.oxblood}" stroke="${INK.lacquer}" stroke-width="1"/>
  </g></g>`;
}

/** Dust settling on the shelves, a little more each visit. */
function dust(seed: number, k: number): string {
  const r = stream(seed, 'dust', k);
  let d = '';
  for (const [x0, x1, y] of SHELVES) {
    for (let i = 0; i < 4; i++) {
      const x = x0 + 10 + r() * (x1 - x0 - 20);
      d += `M${f(x)} ${f(y + 1 + r() * 2)}h${f(1.5 + r() * 4)}`;
    }
  }
  return `<path class="den-dust" d="${d}" stroke="${INK.vellum}" stroke-width="2" stroke-linecap="round" opacity="0.35"/>`;
}

/** A small web strung into the corner of a shelf. */
function smallWeb(x: number, y: number, sx: 1 | -1, size: number, r: Rand): string {
  let d = '';
  const spokes = 4;
  for (let i = 0; i < spokes; i++) {
    const a = (i / (spokes - 1)) * (Math.PI / 2);
    d += roughLine(x, y, x + Math.cos(a) * size * sx, y + Math.sin(a) * size, r, 0.8, 3);
  }
  for (let ring = 1; ring <= 2; ring++) {
    const rad = (size * ring) / 3;
    d += roughArc(x, y, rad, sx > 0 ? 0 : 90, sx > 0 ? 90 : 180, r, 0.6);
  }
  return `<path d="${d}" fill="none" stroke="${INK.vellum}" stroke-width="1" opacity="0.3"/>`;
}

/** One gap on the shelves filled: with books, mostly, and now and then a thing among them. */
function shelveGap(seed: number, i: number): string {
  const gap = LAB.gaps[i];
  if (!gap) return '';
  const [x0, x1, y] = gap;
  const r = stream(seed, 'gap', i);
  const room = shelfRoom(y);
  const roll = r();
  if (roll < 0.55 || x1 - x0 < 60) return bookRow(x0, x1, y, room, r);
  const kind = SHELVED[Math.floor(r() * SHELVED.length)];
  const scale = y === 234 || y === 342 ? 1.1 : 1;
  const at = roll < 0.8 ? x0 + 30 : x1 - 30;
  const half = 24 * scale;
  return (at - half - x0 > 16 ? bookRow(x0, at - half, y, room, r) : '') + curio(kind, at, y, scale, r) + (x1 - at - half > 16 ? bookRow(at + half, x1, y, room, r, false) : '');
}

/** What one Measure adds to the room: two gaps shelved, something set out, and on some visits a pile, a bundle or a web. */
function crowd(seed: number, k: number): string {
  const r = stream(seed, 'crowd', k);
  let out = shelveGap(seed, (k - 1) * 2) + shelveGap(seed, (k - 1) * 2 + 1);
  const front = FRONT_SPOTS[k - 1];
  if (front) out += curio(FRONT[Math.floor(r() * FRONT.length)], front.x + jit(r) * 8, front.y, 0.72, r);
  if (k % 2 === 1) {
    const pile = PILES[(k - 1) / 2];
    if (pile) out += bookStack(pile.x, pile.y, 3 + Math.floor(r() * 4), r, 0.85);
  } else {
    const hang = HANGS[k / 2 - 1];
    if (hang) out += `<path d="M${hang.x} ${hang.y}v${f(10 + r() * 14)}" stroke="${INK.vellum}" stroke-width="1.2" opacity="0.6"/>` + herbs(hang.x, hang.y + 10, 0.8, r);
  }
  if (k === 3) out += smallWeb(LAB.case.x0 + 18, LAB.case.top + 22, 1, 40, stream(seed, 'web', k));
  if (k === 6) out += smallWeb(LAB.case.x1 - 18, LAB.case.shelves[0] + 12, -1, 34, stream(seed, 'web', k));
  if (k === 8) out += smallWeb(LAB.case.x0 + 18, LAB.case.shelves[1] + 12, 1, 30, stream(seed, 'web', k));
  return out;
}

/** A mark in ash over the shelves, Beyond the Ninth: a smeared hand, or a sign half rubbed out. */
function wallAsh(seed: number, k: number): string {
  const r = stream(seed, 'wall-ash', k);
  const left = r() < 0.5;
  const x = left ? 580 + r() * 160 : 860 + r() * 160;
  const y = 130 + r() * 250;
  if (r() < 0.5) {
    const palm = roughCircle(x, y, 11 + r() * 4, r, 2.5, 10);
    let fingers = '';
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI / 2 + (i - 1.5) * 0.32 + jit(r) * 0.08;
      fingers += roughLine(x + Math.cos(a) * 12, y + Math.sin(a) * 12, x + Math.cos(a) * (26 + r() * 6), y + Math.sin(a) * (26 + r() * 6), r, 1, 3);
    }
    return `<g opacity="0.3" transform="rotate(${f(jit(r) * 30)} ${f(x)} ${f(y)})"><path d="${palm}" fill="${INK.ash}"/><path d="${fingers}" stroke="${INK.ash}" stroke-width="6" stroke-linecap="round" fill="none"/></g>`;
  }
  const rad = 14 + r() * 8;
  const start = r() * 360;
  const ring = roughArc(x, y, rad, start, start + 215 + r() * 90, r, 1);
  const tri = roughPoly([{ x, y: y - rad * 0.7 }, { x: x + rad * 0.6, y: y + rad * 0.4 }, { x: x - rad * 0.6, y: y + rad * 0.4 }], r, 1, false);
  return `<path d="${ring}${tri}" fill="none" stroke="${INK.ash}" stroke-width="2.6" stroke-linecap="round" opacity="0.4"/>`;
}

/**
 * The Workshop's wear, drawn in the den scene's 1600×900 units: through the first nine, after each
 * completed Measure, two of the shelves' gaps filled, something set out along a shelf, a pile of books
 * or a bundle hung to dry, dust, and now and then a web; Beyond them, ash over the shelves. A note is tied
 * to a shelf after every visit until there is nowhere left to tie one.
 */
export function denWear(seed: number, done: number): string {
  const wear = wearOf(done);
  let back = '';
  let notes = '';
  for (let k = 1; k <= Math.min(wear.done, WEAR_FULL + ASH_MAX); k++) {
    back += k <= WEAR_FULL ? crowd(seed, k) + dust(seed, k) : wallAsh(seed, k);
    if (k <= NOTE_MAX) notes += note(seed, k, NOTE_SPOTS[k - 1]);
  }
  return `<g class="den-wear-back">${back}</g><g class="den-notes">${notes}</g>`;
}
