import { hash, rand, type Pt, type Rand } from '../../rough';
import { EVEN, TAPER, arcPts, curve, dots, fill, inEllipse, inPoly, lines, n2, pen, poly, pt, quad, rowsBetween, smooth, solid, stipple, toneLines, toneRows } from '../../ink';
import { roman } from '../../notebook';
import { book, candle, millBoard, posed, smoke, sub } from '../../motifs';
import { FONT, LEAF, MARK, PIGMENT, PLATE_EDGE, PRINT, diamond, figLabel, hatchShadow, looseLeaf, manicule, marginNote, openBook, plate, plateLeaf, ruled, tissueGuard, txt } from '../kit';
import { leafAhead } from '../../ahead';

/**
 * Pages the prototype's plates never drew, drawn after them (concepts/plate-world.ts) in their
 * vocabulary.
 *
 * The opening is the book's frontispiece with its title page facing, a book open across the leaf as
 * plate IV is: on the left page the frontispiece, a plate tipped in under a tissue guard half turned back,
 * showing the last school's manuscripts come to the study in a crate, with the board leaning on it and
 * the stair going up to a lit door where somebody is already waiting; on the right the title page, its
 * running head, the title's line and rule, and a printer's fist at the key. A note in the hand under the
 * frontispiece.
 *
 * The page after the Ninth is plate IX: a running head and a title, and as its figure the stair with its
 * nine steps numbered, the last manuscript left open on the ninth, and the stair going on above it into
 * the lamp's light, its steps no longer numbered. A fist at the key; a note in the hand.
 *
 * The pause is a loose leaf laid over plate II, as the bag opened is: a ruled leaf raised by its hatched
 * shadow, a running head, a figure of a candle with its snuffer set down beside it, a fist at the key that
 * resumes, and a note in the hand. The question before leaving is a leaf the same, its candle with the
 * snuffer raised over it, its fist at the key that stays.
 *
 * Each leaf is the picture; the page sets its type, its emblem and its keys over it, in the plate's units
 * (src/engraved/pages-sheet.css), where `PAGES` puts them.
 */

const SH = 300;

/** Where the pages' parts lie, in plate units. */
export const PAGES = {
  opening: {
    /** The gutter of the open book. */
    gutter: 240,
    /** The frontispiece, tipped in on the left page: a plate's leaf of 200 × 262, set at this scale. */
    front: { x: 30, y: 24, s: 0.9 },
    /** The title page's type, on the right page. */
    column: { x: 256, w: 194 },
    key: { x: 348, y: 256, w: 102, h: 18 },
  },
  beyond: {
    figure: { x: 252, y: 58, w: 198, h: 176 },
    key: { x: 330, y: 256, w: 120, h: 18 },
  },
  leave: {
    w: 236,
    h: 118,
    figure: { x: 176, y: 30, w: 46, h: 60 },
    keys: { y: 76, h: 16, first: { x: 30, w: 54 }, second: { x: 92, w: 74 } },
  },
  /** The pause itself, the leaf the other two are opened from: as wide and as deep, its three keys one under another. */
  pause: {
    w: 236,
    h: 118,
    figure: { x: 176, y: 30, w: 46, h: 60 },
    keys: { x: 30, w: 112, h: 16, y: [26, 44, 62, 80] },
  },
} as const;

/** The leaf every plate is printed on: the paper, its spots, the plate's impression and its number. */
const leafOf = (className: string, number: string, body: string, foot: string, seed: string) => plateLeaf(className, number, body, foot, rand(hash(seed)));

/* ───────────── the frontispiece ───────────── */

/** The frontispiece's picture, inside its border, in the plate's own 200 × 262 units. */
const IMG = { x: 14, y: 20, w: 172, h: 200 } as const;
const FLOOR = 186;
/** The stair: its foot against the wall, nine steps, and the landing at the top. */
const STAIR = { x: 72, y: FLOOR, run: 8.4, rise: 10.2, steps: 9 } as const;
/** The Workshop's door, on the landing at the top of the stair. */
const DOOR = { x: 146, w: 21 } as const;

/** The candle on the crate's corner: the near light. */
const FLAME = pt(38, 128);

/** Where the stair's nosing is at a given x: the line a hand would run along. */
const stairTop = (x: number) => STAIR.y - ((x - STAIR.x) / STAIR.run) * STAIR.rise;

/** The stair's profile: the steps' sawtooth, from the foot to the landing. */
function stairProfile(): Pt[] {
  const pts: Pt[] = [pt(STAIR.x, STAIR.y)];
  for (let i = 0; i < STAIR.steps; i++) {
    const x = STAIR.x + i * STAIR.run;
    const y = STAIR.y - (i + 1) * STAIR.rise;
    pts.push(pt(x, y), pt(x + STAIR.run, y));
  }
  return pts;
}

/**
 * The last school's manuscripts, come to the study: a crate stencilled THIS WAY UP and packed with
 * scrolls and bundles, a candle stuck on its corner, the board leaning on it, and the stair going up
 * along the wall to the Workshop's door, open and lit, where somebody in a tall hat is already waiting.
 */
function arrival(r: Rand): string {
  const landingY = STAIR.y - STAIR.steps * STAIR.rise;
  const topX = STAIR.x + STAIR.steps * STAIR.run;
  const doorTop = landingY - 38;
  const door = [pt(DOOR.x, landingY), pt(DOOR.x, doorTop), pt(DOOR.x + DOOR.w, doorTop), pt(DOOR.x + DOOR.w, landingY)];
  const inDoor = inPoly(door);
  const glow = pt(DOOR.x + DOOR.w / 2, landingY - 18);

  // The crate, its board and the candle, in the near ground.
  const C = { x: 20, y: 146, w: 52, h: 50, dx: 9, dy: -7 };
  const front = [pt(C.x, C.y), pt(C.x + C.w, C.y), pt(C.x + C.w, C.y + C.h), pt(C.x, C.y + C.h)];
  const side = [pt(C.x + C.w, C.y), pt(C.x + C.w + C.dx, C.y + C.dy), pt(C.x + C.w + C.dx, C.y + C.h + C.dy), pt(C.x + C.w, C.y + C.h)];
  const top = [pt(C.x, C.y), pt(C.x + C.dx, C.y + C.dy), pt(C.x + C.w + C.dx, C.y + C.dy), pt(C.x + C.w, C.y)];
  const inCrate = (x: number, y: number) => inPoly(front)(x, y) || inPoly(side)(x, y) || inPoly(top)(x, y) || (x > C.x && x < C.x + C.w + C.dx && y > C.y - 26 && y < C.y);
  const B = [pt(84, 160), pt(116, 165), pt(110, 202), pt(78, 197)];
  const inBoard = inPoly(B);

  // The stair's mass: from the floor up to the nosings, and its rail above.
  const profile = stairProfile();
  const under = [...profile, pt(topX, landingY), pt(IMG.x + IMG.w + 2, landingY), pt(IMG.x + IMG.w + 2, FLOOR)];
  const inStair = inPoly(under);

  // A window on the left, arched, onto the night.
  const WIN = { cx: 46, top: 44, w: 30, bottom: 102 };
  const arch: Pt[] = [...arcPts(WIN.cx, WIN.top + WIN.w / 2, WIN.w / 2, WIN.w / 2, 180, 360, 20), pt(WIN.cx + WIN.w / 2, WIN.bottom), pt(WIN.cx - WIN.w / 2, WIN.bottom)];
  const archOuter: Pt[] = [...arcPts(WIN.cx, WIN.top + WIN.w / 2, WIN.w / 2 + 3, WIN.w / 2 + 3, 180, 360, 20), pt(WIN.cx + WIN.w / 2 + 3, WIN.bottom + 2), pt(WIN.cx - WIN.w / 2 - 3, WIN.bottom + 2)];
  const inArch = inPoly(archOuter);
  const inWindow = (x: number, y: number) => inArch(x, y) || (y > WIN.bottom && y < WIN.bottom + 5 && Math.abs(x - WIN.cx) < WIN.w / 2 + 7);
  const light = (x: number, y: number) => {
    const near = smooth(10, 120, Math.hypot((x - FLAME.x) * 0.85, (y - FLAME.y) * 1.1));
    const far = smooth(6, 70, Math.hypot(x - glow.x, (y - glow.y) * 1.2));
    return Math.min(near, 0.35 + 0.65 * far);
  };

  let out = '';
  // The wall: upright lines, darkening away from the candle and the open door, darkest under the ceiling.
  const wallTone = (x: number, y: number) => {
    if (inDoor(x, y) || inStair(x, y) || inWindow(x, y)) return 0;
    return (0.42 + 0.3 * (1 - smooth(IMG.y, IMG.y + 60, y))) * (0.25 + 0.75 * light(x, y));
  };
  out += toneLines([IMG.x - 1, IMG.y - 1, IMG.w + 2, FLOOR - IMG.y + 1], 90, 1.35, wallTone, { r: sub(r), wave: 0.12 });
  // The paper's moths, printed in rows, as in the study.
  let moths = '';
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 9; col++) {
      const x = IMG.x + 10 + col * 21 + (row % 2) * 10.5;
      const y = IMG.y + 12 + row * 19;
      if (inDoor(x, y) || inWindow(x, y) || inWindow(x - 3, y + 3) || inWindow(x + 3, y + 3) || inStair(x, y + 4) || inStair(x - 4, y + 4) || inCrate(x, y + 6) || y > FLOOR - 10 || Math.hypot(x - FLAME.x, y - FLAME.y) < 16) continue;
      const s = 1.9;
      moths += `M${n2(x)} ${n2(y)}l${-s} ${-s * 0.7}l${-s * 0.3} ${s * 0.9}z M${n2(x)} ${n2(y)}l${s} ${-s * 0.7}l${s * 0.3} ${s * 0.9}z M${n2(x)} ${n2(y)}l${-s * 0.7} ${s * 0.8}l${s * 0.3} ${s * 0.2}z M${n2(x)} ${n2(y)}l${s * 0.7} ${s * 0.8}l${-s * 0.3} ${s * 0.2}z`;
    }
  }
  out += solid(moths, PRINT, ' opacity="0.42"');
  // A window on the left, arched, onto the night: the moon up, a few stars.
  out += `<path d="${poly(archOuter, true)}" fill="${MARK}"/>`;
  const moonAt = pt(WIN.cx + 6, WIN.top + 16);
  out += toneRows(rowsBetween(WIN.top - 1, WIN.bottom, 1.05, 1.5, sub(r)), WIN.cx - WIN.w / 2, WIN.cx + WIN.w / 2, (x, y) => (inPoly(arch)(x, y) && Math.hypot(x - moonAt.x, y - moonAt.y) > 5.6 ? 0.92 - 0.2 * smooth(WIN.top, WIN.bottom, y) : 0), { r: sub(r), step: 0.6 });
  out += solid(pen(arcPts(moonAt.x, moonAt.y, 4.4, 4.4, 0, 360, 24), 0.45, { profile: EVEN, min: 0.8, r }), PRINT);
  // Its dark side in close level lines, as the night is; the lit side bare.
  out += toneRows(rowsBetween(moonAt.y - 4, moonAt.y + 4, 0.72, 0.72), moonAt.x - 4.2, moonAt.x + 4.2, (x, y) => (Math.hypot(x - moonAt.x, y - moonAt.y) < 3.9 && Math.hypot(x - moonAt.x - 1.7, y - moonAt.y) > 3.7 ? 0.85 : 0), { r: rand(hash('pw-moon')), step: 0.3 });
  for (const [sx, sy, ss] of [[WIN.cx - 8, WIN.top + 10, 1.4], [WIN.cx - 4, WIN.top + 30, 1.1], [WIN.cx + 9, WIN.top + 38, 1.2]] as const) {
    out += solid(`M${sx} ${sy - ss}L${sx + ss * 0.3} ${sy}L${sx} ${sy + ss}L${sx - ss * 0.3} ${sy}zM${sx - ss} ${sy}L${sx} ${sy + ss * 0.3}L${sx + ss} ${sy}L${sx} ${sy - ss * 0.3}z`, MARK);
  }
  out += lines(`M${WIN.cx} ${WIN.top}V${WIN.bottom}M${WIN.cx - WIN.w / 2} ${WIN.top + 30}H${WIN.cx + WIN.w / 2}`, 1.1, PRINT);
  out += solid(pen([...arch, arch[0]], 1.2, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
  out += lines(poly([...archOuter, archOuter[0]]), 0.45, PRINT);
  out += solid(pen([pt(WIN.cx - WIN.w / 2 - 6, WIN.bottom + 3), pt(WIN.cx + WIN.w / 2 + 6, WIN.bottom + 3)], 2.6, { profile: EVEN, straight: true, r }), PRINT);
  // A picture rail under the ceiling, and the skirting along the floor.
  out += lines(`M${IMG.x} ${IMG.y + 5}H${IMG.x + IMG.w}`, 0.5, PRINT);
  out += solid(pen([pt(IMG.x - 1, FLOOR), pt(STAIR.x, FLOOR)], 1.4, { profile: EVEN, straight: true, r }), PRINT);
  out += lines(`M${IMG.x} ${FLOOR - 4}H${STAIR.x}`, 0.4, PRINT);

  // The floor: boards running across, darker away from the candle.
  out += toneRows(rowsBetween(FLOOR + 1, IMG.y + IMG.h + 1, 0.95, 1.7, sub(r)), IMG.x - 1, IMG.x + IMG.w + 1, (x, y) => {
    if (inCrate(x, y) || inBoard(x, y)) return 0;
    return (0.3 + 0.55 * (1 - light(x, y))) * (0.8 + 0.2 * smooth(FLOOR, IMG.y + IMG.h, y));
  }, { r: sub(r), step: 0.8, wave: 0.4 });
  out += lines(`M${IMG.x} 204H${IMG.x + IMG.w}`, 0.4, PRINT);

  // ── The open door at the top of the stair: bare paper inside, its light fanned out over the wall.
  let rays = '';
  for (let i = 0; i < 26; i++) {
    const a = 150 + (i / 25) * 140;
    const rad = (a * Math.PI) / 180;
    const r0 = 16;
    const r1 = i % 2 ? 34 : 54;
    const run: Pt[] = [];
    for (let k = 0; k <= 14; k++) {
      const rr = r0 + ((r1 - r0) * k) / 14;
      const p = pt(glow.x + Math.cos(rad) * rr, glow.y + Math.sin(rad) * rr * 0.9);
      if (inDoor(p.x, p.y) || inStair(p.x, p.y) || p.y > landingY + 2) break;
      run.push(p);
    }
    if (run.length > 1) rays += pen(run, i % 2 ? 0.5 : 0.75, { profile: TAPER, min: 0.05, straight: true, r });
  }
  out += solid(rays, PRINT, ' opacity="0.5"');
  // The door itself, swung in, and its frame.
  const leafDoor = [pt(DOOR.x, landingY), pt(DOOR.x, doorTop), pt(DOOR.x + 6, doorTop + 3), pt(DOOR.x + 6, landingY - 1)];
  out += `<path d="${poly(leafDoor, true)}" fill="${MARK}"/>` + toneLines([DOOR.x - 1, doorTop - 1, 8, landingY - doorTop + 2], 90, 0.7, (x, y) => (inPoly(leafDoor)(x, y) ? 0.72 : 0), { r: sub(r) });
  out += solid(pen([pt(DOOR.x - 1.4, landingY), pt(DOOR.x - 1.4, doorTop - 1.4), pt(DOOR.x + DOOR.w + 1.4, doorTop - 1.4), pt(DOOR.x + DOOR.w + 1.4, landingY)], 1.6, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
  out += lines(poly(leafDoor, true), 0.5, PRINT);
  out += `<circle cx="${DOOR.x + 4.6}" cy="${n2(landingY - 17)}" r="0.7" fill="${PRINT}"/>`;
  // In the doorway, against the light: a tall hat, two long ears, a lamp raised. He was expecting you.
  const who = posed({ x: DOOR.x + 13, y: landingY - 0.3, h: 26, face: -1, hat: 'top', coat: 'long', light: 1, near: [pt(0.1, 0.02), pt(0.15, -0.14)], far: [pt(0.02, 0.15), pt(0.05, 0.28)] }, sub(r));
  out += who.markup;
  // His ears, long and pointed, out from under the hat; the lamp in his raised hand.
  const hd = who.head;
  out += solid(`M${n2(hd.x - 1.4)} ${n2(hd.y - 0.6)}l-3.4 -1.8l2.6 3.2zM${n2(hd.x + 1.4)} ${n2(hd.y - 0.6)}l3.4 -1.8l-2.6 3.2z`, PRINT);
  const lampAt = who.near;
  out += lines(`M${n2(lampAt.x)} ${n2(lampAt.y)}v-1.6`, 0.5, PRINT);
  out += `<rect x="${n2(lampAt.x - 1.8)}" y="${n2(lampAt.y - 6.4)}" width="3.6" height="4.8" fill="${MARK}" stroke="${PRINT}" stroke-width="0.6"/>` + lines(`M${n2(lampAt.x - 2.2)} ${n2(lampAt.y - 6.6)}h4.4`, 0.6, PRINT);
  out += `<path d="M${n2(lampAt.x)} ${n2(lampAt.y - 2.4)}q-1 -1.2 0 -2.6q1 1.4 0 2.6z" fill="${PIGMENT.gilt}" opacity="0.7"/>`;

  // ── The stair, its ends to the viewer: nine steps against the wall, dark beneath.
  out += `<path d="${poly(under, true)}" fill="${MARK}"/>`;
  const stringer = (x: number, y: number) => y < stairTop(x) + 5 && y > stairTop(x) - STAIR.rise;
  out += toneLines([STAIR.x - 1, landingY - 1, IMG.x + IMG.w - STAIR.x + 3, FLOOR - landingY + 2], 45, 0.85, (x, y) => {
    if (!inStair(x, y)) return 0;
    if (stringer(x, y)) return 0.18;
    return 0.66 + 0.2 * smooth(STAIR.x, IMG.x + IMG.w, x);
  }, { r: sub(r) });
  // The landing's edge, the stringer's lower line, and the steps' profile.
  out += lines(`M${STAIR.x} ${STAIR.y + 5}L${topX} ${landingY + 5}H${IMG.x + IMG.w + 2}`, 0.5, PRINT);
  out += solid(pen([...profile, pt(IMG.x + IMG.w + 2, landingY)], 0.9, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
  // The rail, its balusters up to it from every tread, and the newel at the foot.
  const railLift = 17;
  const r0 = pt(STAIR.x + 2, STAIR.y - railLift - 3);
  const r1 = pt(topX - 1, landingY - railLift - 1.6);
  const railAt = (x: number) => r0.y + ((x - r0.x) * (r1.y - r0.y)) / (r1.x - r0.x);
  let balusters = '';
  let bare = '';
  for (let i = 0; i < STAIR.steps; i++) {
    const x = STAIR.x + i * STAIR.run + STAIR.run * 0.5;
    const y = STAIR.y - (i + 1) * STAIR.rise;
    balusters += `M${n2(x)} ${n2(y)}V${n2(railAt(x))}`;
    bare += `M${n2(x)} ${n2(y - 1.2)}V${n2(railAt(x) + 1.2)}`;
  }
  out += lines(bare, 1.5, MARK) + lines(balusters, 0.45, PRINT);
  out += solid(pen([r0, r1], 1.3, { profile: EVEN, straight: true, min: 0.8, r }), PRINT);
  out += solid(pen([pt(topX - 1, landingY), pt(topX - 1, landingY - railLift - 3)], 1.6, { profile: EVEN, straight: true, r }), PRINT);
  out += solid(pen([pt(STAIR.x + 2, FLOOR), pt(STAIR.x + 2, STAIR.y - railLift - 3)], 2.2, { profile: EVEN, straight: true, r }), PRINT);
  out += `<circle cx="${STAIR.x + 2}" cy="${STAIR.y - railLift - 5}" r="2.1" fill="${PRINT}"/>`;

  // ── The crate: rough boards, battens at the corners, the lid gone, the papers standing up out of it.
  out += lines(fill((x, y) => inEllipse(C.x + C.w + 16, C.y + C.h + 2, 22, 3.6)(x, y) && !inCrate(x, y) && !inBoard(x, y), [C.x + 20, C.y + C.h - 3, 60, 10], 0, 0.6, { r }), 0.3, PRINT);
  out += `<path d="${poly(front, true)}" fill="${MARK}"/><path d="${poly(side, true)}" fill="${MARK}"/>`;
  // The front's grain, left bare across the plank the stencil is painted on.
  const inFront = inPoly(front);
  const stencil = (x: number, y: number) => y > C.y + 15.4 && y < C.y + 22.8 && x > C.x + 4.4 && x < C.x + C.w - 4.4;
  out += toneLines([C.x, C.y, C.w, C.h], 0, 1.05, (x, y) => (inFront(x, y) && !stencil(x, y) ? 0.12 + 0.18 * smooth(C.x, C.x + C.w, x) + 0.2 * smooth(C.y, C.y + C.h, y) : 0), { r: sub(r), wave: 0.15 });
  out += toneLines([C.x + C.w - 1, C.y + C.dy - 1, C.dx + 2, C.h + 2], 90, 0.7, (x, y) => (inPoly(side)(x, y) ? 0.72 : 0), { r: sub(r) });
  let planks = '';
  for (const py of [C.y + 12.5, C.y + 25, C.y + 37.5]) planks += `M${C.x} ${py}H${C.x + C.w}M${C.x + C.w} ${py}l${C.dx} ${C.dy}`;
  out += lines(planks, 0.45, PRINT);
  for (const bx of [C.x + 1.6, C.x + C.w - 1.6]) out += solid(pen([pt(bx, C.y + 0.5), pt(bx, C.y + C.h - 0.5)], 3, { profile: EVEN, straight: true, min: 0.9, r }), PRINT);
  out += `<rect x="${C.x + 3.4}" y="${C.y + 0.5}" width="0.9" height="${C.h - 1}" fill="${MARK}"/><rect x="${C.x + C.w - 4.3}" y="${C.y + 0.5}" width="0.9" height="${C.h - 1}" fill="${MARK}"/>`;
  // The stencil, and its arrow pointing up the stair.
  out += txt(C.x + C.w / 2, C.y + 21, 'THIS WAY UP', { font: FONT.fellSc, size: 5.2, anchor: 'middle', ls: 0.3, knock: 1.2 });
  const ax = C.x + C.w / 2;
  out += lines(`M${ax - 1} ${C.y + 38}L${ax + 15} ${C.y + 29}`, 0.8, PRINT, ' stroke-dasharray="1.6 0.9"') + lines(`M${ax + 15} ${C.y + 29}l-3.2 0.1M${ax + 15} ${C.y + 29}l-1.5 2.8`, 0.8, PRINT);
  out += solid(pen([...front, front[0]], 0.9, { profile: EVEN, straight: true, min: 0.85, r }) + pen([front[1], side[1], side[2], side[3]], 0.7, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
  // A carrier's label, tied on, the address turned to the wall.
  out += `<path d="M${C.x + 6} ${C.y + 38}l9 -2l1.6 7l-9 2z" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/>` + lines(`M${C.x + 8.6} ${C.y + 40.4}q-3 -4 -5 -7`, 0.35, PRINT) + lines(`M${C.x + 9} ${C.y + 41.6}l5 -1.1M${C.x + 9.4} ${C.y + 43.2}l3.6 -0.8`, 0.3, PRINT);

  // What stands up out of it: rolled manuscripts, a tied bundle, a book on its end.
  const back = C.y + C.dy * 0.5;
  const scroll = (x: number, y0: number, h: number, w: number, lean: number) => {
    const a = pt(x, y0);
    const b = pt(x + lean, y0 - h);
    let s = `<path d="M${n2(a.x - w / 2)} ${n2(a.y)}L${n2(b.x - w / 2)} ${n2(b.y)}L${n2(b.x + w / 2)} ${n2(b.y)}L${n2(a.x + w / 2)} ${n2(a.y)}z" fill="${MARK}"/>`;
    s += toneLines([Math.min(a.x, b.x) - w, b.y, Math.abs(lean) + 2 * w, h], 90 + lean * 2, 0.7, (px, py) => {
      const t = (a.y - py) / h;
      const cx = a.x + lean * t;
      return Math.abs(px - cx) < w / 2 && px > cx + w * 0.05 ? 0.5 : 0;
    }, { r: sub(r) });
    s += lines(`M${n2(a.x - w / 2)} ${n2(a.y)}L${n2(b.x - w / 2)} ${n2(b.y)}M${n2(a.x + w / 2)} ${n2(a.y)}L${n2(b.x + w / 2)} ${n2(b.y)}`, 0.55, PRINT);
    s += `<ellipse cx="${n2(b.x)}" cy="${n2(b.y)}" rx="${n2(w / 2)}" ry="${n2(w * 0.22)}" fill="${MARK}" stroke="${PRINT}" stroke-width="0.5"/>`;
    s += lines(curve(arcPts(b.x, b.y, w * 0.22, w * 0.08, 0, 300, 8)), 0.3, PRINT);
    return s;
  };
  out += scroll(C.x + 12, back + 2, 22, 5.2, -3.4);
  out += scroll(C.x + 44, back + 2, 19, 4.6, 2.2);
  out += scroll(C.x + 51, back + 3, 13, 4, 5);
  // A book on its end, and the bundle tied with string, leaning together.
  out += book(C.x + 18, back + 3, 9, 17, sub(r), { standing: true, bands: 2, lean: -1.5 });
  const bundle = [pt(C.x + 28, back + 3), pt(C.x + 29.5, back - 14), pt(C.x + 41, back - 13), pt(C.x + 40, back + 3)];
  out += `<path d="${poly(bundle, true)}" fill="${MARK}"/>`;
  let leaves = '';
  for (let i = 1; i < 9; i++) leaves += `M${n2(C.x + 28.2 + i * 0.16)} ${n2(back + 3 - i * 1.9)}L${n2(C.x + 40.1 + i * 0.1)} ${n2(back + 3 - i * 1.9 + 0.3)}`;
  out += lines(leaves, 0.3, PRINT) + lines(poly(bundle, true), 0.6, PRINT);
  out += lines(`M${C.x + 34.5} ${back + 3}L${C.x + 35.2} ${back - 13.6}M${C.x + 28.6} ${back - 5}L${C.x + 40.6} ${back - 4.6}`, 0.7, PRINT);
  out += lines(curve([pt(C.x + 35.2, back - 13.6), pt(C.x + 32.6, back - 17.4), pt(C.x + 34.6, back - 18.6), pt(C.x + 36.2, back - 15.2)]), 0.5, PRINT);
  // The crate's near rim, over the papers' feet.
  out += solid(pen([front[0], front[1]], 1.3, { profile: EVEN, straight: true, r }), PRINT);
  out += lines(poly([top[0], top[1], top[2], top[3]]), 0.5, PRINT);

  // ── The candle stuck on the crate's corner in its own wax, the one near light.
  const cnd = candle(FLAME.x, C.y - 0.4, 14, 4.2, sub(r), { flame: true, drips: 3 });
  out += `<path d="M${n2(FLAME.x - 2.1)} ${n2(C.y)}V${n2(C.y - 14)}h4.2V${n2(C.y)}z" fill="${MARK}"/>` + cnd.ink;
  out += `<path d="${cnd.flame}" fill="${PIGMENT.gilt}" opacity="0.55"/>`;
  out += `<path d="M${n2(FLAME.x - 4)} ${n2(C.y + 0.4)}q4 -2.2 8 0q-1 1.6 -4 1.4q-3 0.2 -4 -1.4z" fill="${MARK}" stroke="${PRINT}" stroke-width="0.4"/>`;

  // ── The board, leaning on the crate: its three squares cut into it, seen at a slant.
  const inner = (u: number, v: number) => quad(B, u, v);
  out += lines(fill((x, y) => inPoly([pt(B[1].x, B[1].y), pt(B[1].x + 6, B[1].y + 6), pt(B[2].x + 7, B[2].y + 2), pt(B[2].x, B[2].y)])(x, y), [B[1].x - 2, B[1].y - 2, 16, 44], 45, 0.62, { r }), 0.3, PRINT);
  out += `<path d="${poly(B, true)}" fill="${MARK}"/>`;
  out += toneLines([B[3].x - 1, B[0].y - 1, B[1].x - B[3].x + 3, B[2].y - B[0].y + 3], 0, 0.85, (x, y) => {
    if (!inBoard(x, y)) return 0;
    const g = inPoly([inner(0.08, 0.08), inner(0.92, 0.08), inner(0.92, 0.92), inner(0.08, 0.92)]);
    return g(x, y) ? 0.06 : 0.5;
  }, { r: sub(r) });
  const mb = millBoard(0, 0, 1);
  const P = mb.points.map((p) => inner(0.5 + p.x * 0.36, 0.5 + p.y * 0.36));
  let grooves = '';
  for (const [a, b] of mb.lines) grooves += `M${n2(P[a].x)} ${n2(P[a].y)}L${n2(P[b].x)} ${n2(P[b].y)}`;
  out += lines(grooves, 0.5, PRINT);
  for (const p of P) out += `<circle cx="${n2(p.x)}" cy="${n2(p.y)}" r="0.75" fill="${PRINT}"/>`;
  out += solid(pen([...B, B[0], B[1]], 0.9, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
  // A stone left on it, and one fallen out on the floor.
  out += `<circle cx="${n2(P[0].x)}" cy="${n2(P[0].y)}" r="2" fill="${MARK}" stroke="${PRINT}" stroke-width="0.8"/>`;
  out += `<ellipse cx="128" cy="207" rx="2.8" ry="1.5" fill="${MARK}" stroke="${PRINT}" stroke-width="0.8"/>` + lines(fill(inEllipse(129.5, 208.6, 3.4, 1.4), [125, 206, 9, 5], 0, 0.55, { r, keep: (x, y) => !inEllipse(128, 207, 2.8, 1.5)(x, y) }), 0.28, PRINT);
  return out;
}

/** The frontispiece: a plate's leaf, its picture in a border, its caption, and somebody's dust. */
function frontispiece(r: Rand): string {
  const paper = rand(hash('pw-front-leaf'));
  let spots = '';
  for (let i = 0; i < 3; i++) spots += stipple(paper() < 0.5 ? 4 + paper() * 8 : 188 + paper() * 8, 10 + paper() * 240, 1.2 + paper() * 2, 1 + paper() * 2, 6 + Math.floor(paper() * 8), paper, 1.8);
  return `<rect width="200" height="262" fill="${LEAF}"/>${dots(spots, 0.55, '#a9824f', ' opacity="0.35"')}
<g transform="rotate(-0.12 100 131)">
<rect x="6" y="6" width="188" height="250" rx="2.4" fill="${MARK}" stroke="${PLATE_EDGE}" stroke-width="0.55"/>
<path d="M7.2 254.6V8.6Q7.2 7.2 8.6 7.2H192.6" fill="none" stroke="#f8f1de" stroke-width="0.7" opacity="0.9"/>
<defs><clipPath id="§front"><rect x="${IMG.x}" y="${IMG.y}" width="${IMG.w}" height="${IMG.h}"/></clipPath></defs>
<g clip-path="url(#§front)" color="${PRINT}">${arrival(r)}</g>
<rect x="${IMG.x}" y="${IMG.y}" width="${IMG.w}" height="${IMG.h}" fill="none" stroke="${PRINT}" stroke-width="0.85"/>
${txt(100, IMG.y + IMG.h + 14, 'The manuscripts arrive.', { italic: true, size: 7.4, anchor: 'middle' })}
</g>`;
}

let openingDrawn = '';

/**
 * The leaf under the opening: the book open at its frontispiece, the title page facing. The page sets
 * the running head's words, the title, the opening's lines, the emblem and the key on the right page.
 */
export function egOpeningPlate(): string {
  openingDrawn ||= leafAhead('opening') ?? '';
  if (openingDrawn) return openingDrawn;
  const r = rand(hash('pw-opening'));
  const { gutter: G, front: F, column: col, key } = PAGES.opening;
  let out = '';
  // The book open across the leaf: the gutter down the middle.
  out += openBook(G, r);

  // The left page: the frontispiece tipped in, raised a little off the page by its shadow.
  const pw = 200 * F.s;
  const ph = 262 * F.s;
  out += hatchShadow(F.x, F.y, pw, ph, r, 1.4);
  out += `<svg x="${F.x}" y="${F.y}" width="${n2(pw)}" height="${n2(ph)}" viewBox="0 0 200 262">${frontispiece(sub(r))}</svg>`;
  // Its tissue guard, bound in at the gutter, lying over the right of the plate, its free edge curling back.
  out += tissueGuard({ x: F.x, y: F.y, w: pw, h: ph }, 'right', r, { at: 0.9, bow: 5 });
  // Through the tissue, the line printed on its other side, backwards.
  out += `<text transform="translate(${n2(F.x + pw * 0.95)} ${n2(F.y + ph * 0.5)}) rotate(90) scale(-1 1)" font-family="${FONT.fell}" font-style="italic" font-size="5" fill="${PRINT}" opacity="0.32" text-anchor="middle">The last school, as it was left.</text>`;

  // The right page: the running head's own words and its rules; under the title, its line and a rule.
  const cx = col.x + col.w / 2;
  out += txt(col.x + col.w, 40, 'The Opening', { font: FONT.fellSc, size: 6, ls: 0.6, anchor: 'end' });
  out += lines(`M${col.x} 45H${col.x + col.w}`, 0.8, PRINT) + lines(`M${col.x} 47H${col.x + col.w}`, 0.3, PRINT);
  out += txt(cx, 81.5, 'being a solitaire of mills, in nine Measures', { italic: true, size: 5.6, anchor: 'middle' });
  out += lines(`M${cx - 62} 87H${cx - 5}M${cx + 5} 87H${cx + 62}`, 0.4, PRINT) + diamond(cx, 87, 1.6);
  // The fist at the key.
  out += manicule(key.x - 4, key.y + key.h / 2, 11, sub(r));

  const foot = marginNote('The crate was addressed to ~~nobody~~ me.', 30, SH - 16, rand(hash('pw-opening-note')), { size: 7, rotate: -1 });
  openingDrawn = leafOf('opening-plate', 'Frontispiece.', out, foot, 'pw-opening-leaf');
  return openingDrawn;
}

/* ───────────── plate IX: beyond the Ninth ───────────── */

/**
 * The stair, nine steps numbered on their risers, the last manuscript left open on the ninth, and the
 * stair going on above it into the light of the lamp at the top, its steps no longer numbered and its
 * lines thinning to nothing. Drawn in the figure's own units, 198 × 186.
 */
function beyondStair(r: Rand, W: number, H: number): string {
  const run = 15.2;
  const rise = 15;
  const foot = pt(8, H - 12);
  const lamp = pt(W - 6, -6);
  const stepAt = (i: number) => pt(foot.x + i * run, foot.y - i * rise);
  // How lit a place is: the lamp's light, falling off down the stair.
  const lit = (x: number, y: number) => 1 - smooth(20, 150, Math.hypot((x - lamp.x) * 0.9, y - lamp.y));
  // The profile of every step, the nine and those beyond, until the stair leaves the picture.
  const pts: Pt[] = [foot];
  for (let i = 0; i < 14; i++) {
    const s = stepAt(i);
    pts.push(pt(s.x, s.y - rise), pt(s.x + run, s.y - rise));
  }
  const last = pts[pts.length - 1];
  const under = [...pts, pt(W + 4, last.y), pt(W + 4, H + 2), pt(foot.x, H + 2)];
  const inUnder = inPoly(under);
  const nosing = (x: number) => foot.y - ((x - foot.x) / run) * rise;
  let out = '';
  // How far up the stair a place is, along its slope: the underside pales the higher it goes.
  const along = (x: number, y: number) => ((x - foot.x) * run + (foot.y - y) * rise) / Math.hypot(run, rise);
  const litUnder = (x: number, y: number) => smooth(110, 260, along(x, y));
  // The wall of the stairwell: upright lines, dark away from the lamp, opening into its light toward the top.
  out += toneLines([-1, -1, W + 2, H + 2], 90, 1.3, (x, y) => (inUnder(x, y) ? 0 : 0.8 * (1 - lit(x, y))), { r: sub(r), wave: 0.12 });
  // The lamp's rays, fanned down the stair from the top corner.
  let rays = '';
  for (let i = 0; i < 30; i++) {
    const a = 92 + (i / 29) * 88;
    const rad = (a * Math.PI) / 180;
    const len = i % 2 ? 70 : 110;
    const run2: Pt[] = [];
    for (let k = 0; k <= 16; k++) {
      const rr = 18 + ((len - 18) * k) / 16;
      const p = pt(lamp.x + Math.cos(rad) * rr, lamp.y + Math.sin(rad) * rr);
      if (inUnder(p.x, p.y)) break;
      run2.push(p);
    }
    if (run2.length > 1) rays += pen(run2, i % 2 ? 0.5 : 0.8, { profile: TAPER, min: 0.05, straight: true, r });
  }
  out += solid(rays, PRINT, ' opacity="0.45"');
  // The underside: a close slanting hatch, heavy at the foot, thinning to nothing up in the light. Each
  // line runs across the slope, so it is cut the one weight along its length and the next a little finer.
  out += `<path d="${poly(under, true)}" fill="${MARK}"/>`;
  out += toneLines([-1, -1, W + 6, H + 4], 45, 0.85, (x, y) => {
    if (!inUnder(x, y)) return 0;
    if (y < nosing(x) + 6 && y > nosing(x) - rise) return 0.14 * (1 - litUnder(x, y));
    return 0.74 * (1 - litUnder(x, y) * 0.95);
  }, { r: sub(r), floor: 0.06 });
  // The steps' profile, cut heavy at the nine and lighter above, until the lines give out in the light.
  for (let i = 0; i < 14; i++) {
    const s = stepAt(i);
    const seg = [pt(s.x, s.y), pt(s.x, s.y - rise), pt(s.x + run, s.y - rise)];
    const weight = i < 9 ? 1 : Math.max(0, 1 - (i - 8) * 0.24);
    if (weight <= 0) continue;
    out += solid(pen(seg, 0.95 * weight + 0.1, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
  }
  out += lines(`M${foot.x} ${foot.y + 6}L${n2(foot.x + 9 * run)} ${n2(foot.y - 9 * rise + 6)}`, 0.5, PRINT);
  // The rail, the same height over every nosing: its balusters to the ninth step, the newel standing on the
  // floor before the first, and past the ninth the rail only marked, as far as the picture goes.
  const railLift = 18;
  const rail = (x: number) => pt(x, nosing(x) - railLift);
  const newel = foot.x - 3.4;
  let balusters = '';
  let bare = '';
  for (let i = 0; i < 9; i++) {
    const x = foot.x + i * run + run * 0.5;
    const tread = foot.y - (i + 1) * rise;
    balusters += `M${n2(x)} ${n2(tread)}V${n2(rail(x).y)}`;
    bare += `M${n2(x)} ${n2(tread - 1.4)}V${n2(rail(x).y + 1.4)}`;
  }
  // Each baluster cut with the paper left bare either side of it, so it stands clear of the wall's lines.
  out += lines(bare, 1.7, MARK) + lines(balusters, 0.5, PRINT);
  const ninth = foot.x + 9 * run;
  out += solid(pen([rail(newel), rail(ninth)], 1.4, { profile: EVEN, straight: true, min: 0.8, r }), PRINT);
  out += lines(`M${n2(ninth)} ${n2(rail(ninth).y)}L${n2(ninth + 2 * run)} ${n2(rail(ninth + 2 * run).y)}`, 0.5, PRINT, ' stroke-dasharray="2 1.6"');
  out += solid(pen([pt(newel, H + 2), rail(newel)], 2.4, { profile: EVEN, straight: true, r }), PRINT);
  out += `<circle cx="${n2(newel)}" cy="${n2(rail(newel).y - 2.4)}" r="2.4" fill="${PRINT}"/>`;
  // Each of the nine risers numbered, as the Measures are.
  for (let i = 0; i < 9; i++) {
    const s = stepAt(i);
    out += txt(s.x + 3.4, s.y - rise * 0.32, roman(i + 1), { font: FONT.fellSc, size: 5, knock: 1.4 });
  }
  // Somebody on the seventh step, going up, a candle carried before them.
  const s7 = stepAt(6);
  const climber = posed({ x: s7.x + run * 0.55, y: s7.y - rise, h: 34, face: 1, lean: 8, stance: 'walk', hat: 'brim', coat: 'long', light: 1, near: [pt(0.12, 0.1), pt(0.22, 0.06)], far: [pt(0.04, 0.16), pt(0.1, 0.28)] }, sub(r));
  out += climber.markup;
  const c = climber.near;
  out += `<path d="M${n2(c.x - 0.9)} ${n2(c.y)}V${n2(c.y - 4.4)}h1.8V${n2(c.y)}z" fill="${MARK}" stroke="${PRINT}" stroke-width="0.4"/>`;
  out += `<path d="M${n2(c.x)} ${n2(c.y - 4.6)}q-1.2 -1.6 0 -3.6q1.2 2 0 3.6z" fill="${PIGMENT.gilt}" opacity="0.7" stroke="${PRINT}" stroke-width="0.3"/>`;
  // On the ninth step, the last of the manuscripts, left open.
  const s9 = stepAt(8);
  const bx = s9.x + 3.2;
  const by = s9.y - rise;
  const left = [pt(bx, by), pt(bx + 1, by - 4.6), pt(bx + 5.8, by - 5.4), pt(bx + 6.2, by - 0.8)];
  const right = [pt(bx + 6.2, by - 0.8), pt(bx + 5.8, by - 5.4), pt(bx + 10.8, by - 4.8), pt(bx + 11.8, by)];
  out += `<path d="${poly(left, true)}" fill="${LEAF}" stroke="${PRINT}" stroke-width="0.5"/><path d="${poly(right, true)}" fill="${LEAF}" stroke="${PRINT}" stroke-width="0.5"/>`;
  out += lines(`M${n2(bx + 1.6)} ${n2(by - 3.4)}l3.6 -0.5M${n2(bx + 1.8)} ${n2(by - 2.2)}l3.6 -0.4M${n2(bx + 2)} ${n2(by - 1)}l2.4 -0.3`, 0.28, PRINT);
  out += lines(`M${n2(bx)} ${n2(by + 0.5)}H${n2(bx + 12)}`, 0.6, PRINT);
  return out;
}

let beyondDrawn = '';

/** The leaf under the page after the Ninth: plate IX. The page sets the type, the emblem and the key. */
export function egBeyondPlate(): string {
  if (beyondDrawn) return beyondDrawn;
  const r = rand(hash('pw-beyond'));
  const { figure: f, key } = PAGES.beyond;
  let out = '';
  out += txt(450, 40, 'Beyond Measure IX', { font: FONT.fellSc, size: 6, ls: 0.6, anchor: 'end' });
  out += lines('M30 45H450', 0.8, PRINT) + lines('M30 47H450', 0.3, PRINT);
  // The figure: the stair, in a ruled panel raised by its shadow.
  out += hatchShadow(f.x, f.y, f.w, f.h, r, 1.6);
  out += `<rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" fill="${MARK}"/>`;
  out += `<svg x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" viewBox="0 0 ${f.w} ${f.h}" color="${PRINT}">${beyondStair(sub(r), f.w, f.h)}</svg>`;
  out += ruled(f.x, f.y, f.w, f.h, { width: 0.9 });
  out += figLabel(f.x + f.w - 2, f.y - 2, '1');
  out += txt(f.x + f.w / 2, f.y + f.h + 8.6, 'The stair, beyond the ninth step.', { italic: true, size: 5.2, anchor: 'middle' });
  // Under the line and the aside, a fine rule; under the board's emblem, the word a book ends on.
  out += lines('M30 128.5H220', 0.3, PRINT);
  out += txt(130, 230, 'Measure X', { font: FONT.fellSc, size: 7, ls: 1.4, anchor: 'middle' });
  out += lines('M92 227.6H112M148 227.6H168', 0.4, PRINT) + diamond(88, 227.6, 1.2) + diamond(172, 227.6, 1.2);
  // The fist at the key.
  out += manicule(key.x - 4, key.y + key.h / 2, 11, sub(r));
  const foot = marginNote('Nine steps. I climbed ~~nine~~ ten.', 30, SH - 16, rand(hash('pw-beyond-note')), { size: 7, rotate: -1 });
  beyondDrawn = leafOf('beyond-plate', 'Pl. IX.', out, foot, 'pw-beyond-leaf');
  return beyondDrawn;
}

/* ───────────── the pause, and the question before leaving ───────────── */

/**
 * A candle in its stick, still lit, and its snuffer: raised over the flame on its long handle, not yet
 * lowered, or set down in the dish beside it, its handle leaning up to the right.
 */
function snuffer(x: number, y: number, w: number, h: number, r: Rand, raised = true): string {
  const cx = x + w * 0.42;
  const base = y + h - 6;
  let out = '';
  // The stick's dish and its shadow, cut to the right.
  out += lines(fill((px, py) => inEllipse(cx + 5, base + 1.4, 12, 2.2)(px, py) && !inEllipse(cx, base, 9, 2.2)(px, py), [cx - 8, base - 2, 30, 6], 45, 0.6, { r }), 0.28, PRINT);
  out += `<ellipse cx="${n2(cx)}" cy="${n2(base)}" rx="9" ry="2.2" fill="${MARK}" stroke="${PRINT}" stroke-width="0.7"/>`;
  out += lines(fill(inEllipse(cx, base, 9, 2.2), [cx - 9, base - 2.2, 18, 4.4], 0, 0.6, { r, keep: (px, py) => py > base && px > cx - 3 }), 0.28, PRINT);
  // A ring for the finger.
  out += `<ellipse cx="${n2(cx + 10.6)}" cy="${n2(base - 0.6)}" rx="2.4" ry="1.8" fill="none" stroke="${PRINT}" stroke-width="0.6"/>`;
  const cnd = candle(cx, base - 0.6, 22, 4.6, sub(r), { flame: true, drips: 2 });
  out += `<path d="M${n2(cx - 2.3)} ${n2(base - 0.6)}V${n2(base - 23)}h4.6V${n2(base - 0.6)}z" fill="${MARK}"/>` + cnd.ink;
  out += `<path d="${cnd.flame}" fill="${PIGMENT.gilt}" opacity="0.55"/>`;
  // The snuffer: a little cone on a long handle, raised over the flame, or standing on its mouth in the dish.
  const tip = raised ? pt(cx + 1, y + 8) : pt(cx + 5.8, base - 7);
  const cone = raised
    ? [pt(tip.x - 3.6, tip.y + 7.4), pt(tip.x, tip.y), pt(tip.x + 3.6, tip.y + 7.4)]
    : [pt(tip.x - 3.1, base - 0.2), pt(tip.x, tip.y), pt(tip.x + 3.1, base - 0.2)];
  const end = raised ? pt(x + w - 2, y + 2.4) : pt(x + w - 3, base - 24);
  out += `<path d="${poly(cone, true)}" fill="${MARK}"/>`;
  out += toneLines([tip.x - 4, tip.y - 1, 8, 9], 90, 0.6, (px, py) => (inPoly(cone)(px, py) && px > tip.x - 0.6 ? 0.7 : 0), { r: sub(r) });
  out += solid(pen([...cone, cone[0]], 0.6, { profile: EVEN, straight: true, min: 0.85, r }), PRINT);
  out += solid(pen([raised ? pt(tip.x + 2, tip.y + 4) : pt(tip.x + 1.4, tip.y + 2.6), end], 0.9, { profile: EVEN, straight: true, min: 0.7, r }), PRINT);
  out += `<circle cx="${n2(end.x)}" cy="${n2(end.y)}" r="1.4" fill="none" stroke="${PRINT}" stroke-width="0.6"/>`;
  out += smoke(cx + 0.4, base - 30, 3.4, sub(r), 0.3).replace(/fill="[^"]+"/, `fill="${PRINT}" opacity="0.5"`);
  return out;
}

let pauseDrawn = '';

/**
 * The loose leaf the pause is printed on, the leaf the question before leaving and Settings are opened
 * from: a running head the page sets ("Paused"), the candle lit with its snuffer set down beside it, a
 * fist at the key that resumes, and a note in the hand. The page sets its three keys.
 */
export function egPauseLeaf(): string {
  pauseDrawn ||= leafAhead('pause') ?? '';
  if (pauseDrawn) return pauseDrawn;
  const { w: W, h: H, figure: f, keys: k } = PAGES.pause;
  const r = rand(hash('pw-pause'));
  let out = looseLeaf(0, 0, W, H, r, rand(hash('pw-pause-leaf')), 4);
  out += lines(`M14 19H${W - 14}`, 0.8, PRINT) + lines(`M14 21H${W - 14}`, 0.3, PRINT);
  out += ruled(f.x, f.y, f.w, f.h, { width: 0.7, fill: LEAF });
  out += `<svg x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" viewBox="0 0 ${f.w} ${f.h}">${snuffer(0, 0, f.w, f.h, sub(r), false)}</svg>`;
  out += figLabel(f.x + f.w - 2, f.y - 2, '1', 4.4);
  out += manicule(k.x - 4, k.y[0] + k.h / 2, 10, sub(r));
  out += marginNote('The wick needs ~~trimming~~ admiring.', 14, H - 12, rand(hash('pw-pause-note')), { size: 6.6, rotate: -1 });
  pauseDrawn = plate(W + 4, H + 4, out, { className: 'pause-plate', preserve: 'none' });
  return pauseDrawn;
}

let leaveDrawn = '';

/** The loose leaf the question before leaving is printed on. The page sets its title, its line and its keys. */
export function egLeaveLeaf(): string {
  leaveDrawn ||= leafAhead('leave') ?? '';
  if (leaveDrawn) return leaveDrawn;
  const { w: W, h: H, figure: f, keys: k } = PAGES.leave;
  const r = rand(hash('pw-leave'));
  let out = looseLeaf(0, 0, W, H, r, rand(hash('pw-leave-leaf')), 4);
  // The running head: the pause on the left, as on the other leaves the pause opens.
  out += txt(14, 15, 'Paused', { font: FONT.fellSc, size: 5.4, ls: 0.5 });
  out += lines(`M14 19H${W - 14}`, 0.8, PRINT) + lines(`M14 21H${W - 14}`, 0.3, PRINT);
  // The figure: the candle and the snuffer, in a ruled box.
  out += ruled(f.x, f.y, f.w, f.h, { width: 0.7, fill: LEAF });
  out += `<svg x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" viewBox="0 0 ${f.w} ${f.h}">${snuffer(0, 0, f.w, f.h, sub(r))}</svg>`;
  out += figLabel(f.x + f.w - 2, f.y - 2, '1', 4.4);
  // A fine rule over the keys; the fist at the one that stays.
  out += lines(`M14 ${k.y - 9.5}H${f.x - 10}`, 0.3, PRINT);
  out += manicule(k.first.x - 4, k.y + k.h / 2, 10, sub(r));
  out += marginNote('Snuffed at ~~ten~~ a quarter to three.', 14, H - 12, rand(hash('pw-leave-note')), { size: 6.6, rotate: -1 });
  leaveDrawn = plate(W + 4, H + 4, out, { className: 'leave-plate', preserve: 'none' });
  return leaveDrawn;
}
