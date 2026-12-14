import { INK } from '../palette';
import { jit, type Pt, type Rand } from '../rough';
import { EVEN, SWELL, TAPER, arcPts, curve, inEllipse, inPoly, lines, n2, pen, poly, pt, rowsBetween, smooth, solid, spline, toneLines, toneRows } from '../ink';
import { candle, candlestick, hourglass, posed, smoke, sub } from '../motifs';
import { IMG, IMG_B, IMG_R, type PlateDef } from './frame';

/**
 * The Short Night. Supper is over and so is the candle, burned down into its socket. The glass on the
 * table has run out while nobody watched it, and the practitioner is only now reaching to turn it.
 * Through the window it is still night at the top of the sky and already dawn at the bottom: the
 * moon has not had time to leave. The clock on the wall has no nine, ten or eleven.
 */

const WALL_FOOT = 166;
const WIN = { x: 25, y: 33, w: 56, h: 82 };
const CLOCK = pt(150, 60);
const PAPER = INK.bone;

export const plate: PlateDef | null = {
  accent: 'rose',
  note: { x: IMG_R - 2, y: IMG_B + 14, anchor: 'end', rotate: 1.4 },
  draw(r: Rand, accent: string) {
    let out = '';
    const sill = WIN.y + WIN.h;

    // Dawn first, under the ink: low in the window and on the wall where the light falls.
    out += `<rect x="${WIN.x + 2}" y="${WIN.y + WIN.h * 0.45}" width="${WIN.w - 4}" height="${WIN.h * 0.55}" fill="${accent}" opacity="0.42"/>`;
    out += `<path d="${poly([pt(WIN.x + WIN.w, sill + 6), pt(WIN.x + WIN.w + 40, WALL_FOOT + 4), pt(WIN.x + WIN.w + 64, WALL_FOOT + 4), pt(WIN.x + WIN.w + 12, sill + 6)], true)}" fill="${accent}" opacity="0.16"/>`;

    // The wall: upright lines, pale beside the window where the dawn reaches, darkening into the
    // corners and under the ceiling.
    const inWin = (x: number, y: number) => x > WIN.x - 3 && x < WIN.x + WIN.w + 3 && y > WIN.y - 3 && y < sill + 5;
    const wallTone = (x: number, y: number) => {
      if (y > WALL_FOOT || inWin(x, y)) return 0;
      const fromWin = Math.hypot((x - (WIN.x + WIN.w / 2)) * 0.9, (y - (WIN.y + WIN.h * 0.7)) * 1.2);
      let v = 0.1 + 0.4 * smooth(34, 150, fromWin) + 0.2 * (1 - smooth(IMG.y, IMG.y + 22, y));
      // The window's own light on the wall to its right, falling down and away.
      const lit = inPoly([pt(WIN.x + WIN.w, sill + 6), pt(WIN.x + WIN.w + 40, WALL_FOOT + 4), pt(WIN.x + WIN.w + 64, WALL_FOOT + 4), pt(WIN.x + WIN.w + 12, sill + 6)])(x, y);
      if (lit) v *= 0.35;
      // The clock's shadow on the wall, down and to the right.
      if (inEllipse(CLOCK.x + 3, CLOCK.y + 4, 15.5, 15.5)(x, y)) v = Math.max(v, 0.72);
      if (x > CLOCK.x - 4 && x < CLOCK.x + 9 && y > CLOCK.y + 10 && y < CLOCK.y + 62) v = Math.max(v, 0.66);
      return v;
    };
    out += toneLines([IMG.x - 1, IMG.y - 1, IMG.w + 2, WALL_FOOT - IMG.y + 1], 90, 1.45, wallTone, { r: sub(r), wave: 0.15 });
    // A rail along the wall at the height of the sill, and the skirting at its foot.
    out += solid(pen([pt(IMG.x - 1, WALL_FOOT - 1), pt(IMG_R + 1, WALL_FOOT - 1)], 1.1, { profile: EVEN, straight: true, r }));
    out += lines(`M${IMG.x - 1} ${WALL_FOOT - 4.5}H${IMG_R + 1}`, 0.4);

    // ── The window: a deep reveal, a sill, a mullion and transom, and through it the end of the night.
    const inner = { x: WIN.x + 3, y: WIN.y + 3, w: WIN.w - 6, h: WIN.h - 6 };
    const ib = inner.y + inner.h;
    // The sky: night at the top in close lines, thinning to bare paper as it comes down to the dawn.
    const skyTone = (x: number, y: number) => {
      const t = (y - inner.y) / inner.h;
      const v = 0.62 * (1 - smooth(0.05, 0.62, t));
      if (Math.hypot(x - (inner.x + 13), y - (inner.y + 15)) < 7) return 0;
      return v;
    };
    out += toneRows(rowsBetween(inner.y + 0.6, ib - 18, 1.1, 1.9, sub(r)), inner.x, inner.x + inner.w, skyTone, { r: sub(r), step: 0.6 });
    // The moon, still up.
    const moonC = pt(inner.x + 13, inner.y + 15);
    out += solid(pen(arcPts(moonC.x, moonC.y, 4.2, 4.2, 100, 290, 10), 1.6, { profile: SWELL, min: 0.05, r }));
    out += lines(curve([pt(moonC.x - 0.6, moonC.y - 4), pt(moonC.x + 1.6, moonC.y), pt(moonC.x - 0.6, moonC.y + 4)]), 0.3);
    // The sun, already half over the roofs, with its rays drawn the old way.
    const sunC = pt(inner.x + inner.w * 0.66, ib - 13);
    let rays = '';
    for (let i = 0; i < 15; i++) {
      const a = 192 + (i / 14) * 156;
      const rad = (a * Math.PI) / 180;
      const len = i % 2 ? 7 : 11;
      rays += pen([pt(sunC.x + Math.cos(rad) * 8.4, sunC.y + Math.sin(rad) * 8.4), pt(sunC.x + Math.cos(rad) * (8.4 + len), sunC.y + Math.sin(rad) * (8.4 + len))], 1.0, { profile: TAPER, min: 0.04, straight: true, r });
    }
    out += solid(rays);
    out += solid(pen(arcPts(sunC.x, sunC.y, 7.2, 7.2, 180, 360, 14), 0.8, { profile: EVEN, r }));
    // The roofs: gables and chimneys in silhouette, one with its smoke still going.
    const roofs: Pt[] = [
      pt(inner.x - 1, ib - 9), pt(inner.x + 6, ib - 9), pt(inner.x + 6, ib - 15), pt(inner.x + 8, ib - 15), pt(inner.x + 8, ib - 11), pt(inner.x + 13, ib - 17),
      pt(inner.x + 19, ib - 11), pt(inner.x + 24, ib - 11), pt(inner.x + 24, ib - 8), pt(inner.x + 30, ib - 13), pt(inner.x + 33, ib - 13), pt(inner.x + 33, ib - 18),
      pt(inner.x + 35, ib - 18), pt(inner.x + 35, ib - 14), pt(inner.x + 41, ib - 7), pt(inner.x + inner.w + 1, ib - 7), pt(inner.x + inner.w + 1, ib + 1), pt(inner.x - 1, ib + 1),
    ];
    out += solid(poly(roofs, true));
    out += `<rect x="${n2(inner.x + 26.5)}" y="${n2(ib - 6)}" width="2" height="2.6" fill="${accent}"/>`;
    out += smoke(inner.x + 34, ib - 19, 12, sub(r), 0.6);
    // The frame: mullion and transom heavy, the panes' leading fine.
    let lead = '';
    for (let i = 1; i < 4; i++) lead += `M${n2(inner.x + (inner.w * i) / 4)} ${inner.y}V${ib}`;
    for (let i = 1; i < 6; i++) lead += `M${inner.x} ${n2(inner.y + (inner.h * i) / 6)}H${inner.x + inner.w}`;
    out += lines(lead, 0.3);
    const frame = pen([pt(inner.x + inner.w / 2, inner.y), pt(inner.x + inner.w / 2, ib)], 1.8, { profile: EVEN, straight: true, r }) +
      pen([pt(inner.x, inner.y + inner.h * 0.38), pt(inner.x + inner.w, inner.y + inner.h * 0.38)], 1.6, { profile: EVEN, straight: true, r });
    out += solid(frame);
    out += solid(pen([pt(inner.x, inner.y), pt(inner.x + inner.w, inner.y), pt(inner.x + inner.w, ib), pt(inner.x, ib), pt(inner.x, inner.y)], 1.2, { profile: EVEN, straight: true, min: 0.8, r }));
    // The reveal: the wall's thickness, shaded on the side away from the light.
    const reveal = [pt(WIN.x + WIN.w, WIN.y), pt(inner.x + inner.w, inner.y), pt(inner.x + inner.w, ib), pt(WIN.x + WIN.w, sill)];
    out += toneLines([WIN.x + WIN.w - 4, WIN.y - 1, 6, WIN.h + 2], 90, 0.8, (x, y) => (inPoly(reveal)(x, y) ? 0.78 : 0), { r: sub(r) });
    out += lines(poly([pt(WIN.x, WIN.y), pt(WIN.x + WIN.w, WIN.y), pt(WIN.x + WIN.w, sill), pt(WIN.x, sill), pt(WIN.x, WIN.y)]), 0.6);
    // The sill, with a pot on it that has given up.
    out += solid(pen([pt(WIN.x - 3, sill + 0.5), pt(WIN.x + WIN.w + 3, sill + 0.5)], 2.4, { profile: EVEN, straight: true, r }));
    out += toneLines([WIN.x - 3, sill + 1.5, WIN.w + 6, 4], 0, 0.7, (x, y) => (y < sill + 4.5 ? 0.7 : 0), { r: sub(r) });
    const pot = [pt(WIN.x + 6, sill - 0.6), pt(WIN.x + 5, sill - 7), pt(WIN.x + 13, sill - 7), pt(WIN.x + 12, sill - 0.6)];
    out += toneLines([WIN.x + 4, sill - 8, 10, 8], 90, 0.7, (x, y) => (inPoly(pot)(x, y) ? 0.3 + 0.5 * smooth(WIN.x + 7, WIN.x + 12, x) : 0), { r: sub(r) });
    out += solid(pen([...pot, pot[0]], 0.6, { profile: EVEN, straight: true, min: 0.7, r }));
    out += solid(pen([pt(WIN.x + 9, sill - 7), pt(WIN.x + 10, sill - 13), pt(WIN.x + 15, sill - 15), pt(WIN.x + 17, sill - 12)], 0.6, { profile: TAPER, min: 0.2, r }));

    // ── The clock, a plain wall regulator, with no nine, ten or eleven on its face.
    const ring = arcPts(CLOCK.x, CLOCK.y, 14, 14, 0, 360, 36);
    out += `<circle cx="${CLOCK.x}" cy="${CLOCK.y}" r="13.6" fill="${PAPER}"/>`;
    out += solid(pen(ring, 1.6, { profile: EVEN, min: 0.7, r }));
    out += lines(curve(arcPts(CLOCK.x, CLOCK.y, 11.4, 11.4, 0, 360, 30)), 0.35);
    let ticks = '';
    for (let h = 0; h < 12; h++) {
      if (h >= 9 && h <= 11) continue; // the missing hours
      const a = ((h * 30 - 90) * Math.PI) / 180;
      const long = h % 3 === 0;
      ticks += pen([pt(CLOCK.x + Math.cos(a) * 11.2, CLOCK.y + Math.sin(a) * 11.2), pt(CLOCK.x + Math.cos(a) * (long ? 8.4 : 9.6), CLOCK.y + Math.sin(a) * (long ? 8.4 : 9.6))], long ? 1.1 : 0.7, { profile: EVEN, straight: true, r });
    }
    out += solid(ticks);
    // Where the three hours should be, the face is bare but for a faint scratch.
    out += lines(curve(arcPts(CLOCK.x, CLOCK.y, 9.8, 9.8, 182, 238, 6)), 0.22, INK.lacquer, ' opacity="0.55" stroke-dasharray="0.6 1.2"');
    out += `<text x="${CLOCK.x}" y="${CLOCK.y - 5.4}" text-anchor="middle" font-family="IM Fell English, serif" font-size="3.6" fill="${INK.lacquer}">XII</text>`;
    // Hands at a minute to twelve; the minute hand a little bent.
    out += solid(pen([pt(CLOCK.x, CLOCK.y + 1.6), pt(CLOCK.x - 0.4, CLOCK.y - 6.2)], 1.3, { profile: (t) => 1 - t * 0.6, min: 0.3, straight: true, r }));
    out += solid(pen([pt(CLOCK.x + 0.2, CLOCK.y + 2.2), pt(CLOCK.x - 0.6, CLOCK.y - 5), pt(CLOCK.x - 1.6, CLOCK.y - 9.6)], 0.8, { profile: (t) => 1 - t * 0.7, min: 0.25, r }));
    out += `<circle cx="${CLOCK.x}" cy="${CLOCK.y}" r="1.1" fill="${INK.lacquer}"/>`;
    // The trunk below with its pendulum at the end of its swing.
    const trunk = [pt(CLOCK.x - 5, CLOCK.y + 13), pt(CLOCK.x - 5, CLOCK.y + 56), pt(CLOCK.x + 5, CLOCK.y + 56), pt(CLOCK.x + 5, CLOCK.y + 13)];
    out += toneLines([CLOCK.x - 6, CLOCK.y + 12, 12, 46], 90, 0.75, (x, y) => (inPoly(trunk)(x, y) ? 0.35 + 0.5 * smooth(CLOCK.x - 2, CLOCK.x + 5, x) : 0), { r: sub(r) });
    out += `<path d="${poly([pt(CLOCK.x - 2.6, CLOCK.y + 18), pt(CLOCK.x + 2.6, CLOCK.y + 18), pt(CLOCK.x + 2.6, CLOCK.y + 50), pt(CLOCK.x - 2.6, CLOCK.y + 50)], true)}" fill="${PAPER}"/>`;
    out += solid(pen([...trunk, pt(CLOCK.x - 5, CLOCK.y + 56)], 0.8, { profile: EVEN, straight: true, min: 0.8, r }));
    out += lines(`M${CLOCK.x} ${CLOCK.y + 18}L${CLOCK.x + 1.8} ${CLOCK.y + 44}`, 0.35);
    out += `<circle cx="${CLOCK.x + 1.9}" cy="${CLOCK.y + 45.5}" r="2" fill="${INK.lacquer}"/>`;
    out += solid(pen([pt(CLOCK.x - 6.5, CLOCK.y + 57), pt(CLOCK.x + 6.5, CLOCK.y + 57)], 1.6, { profile: EVEN, straight: true, r }));

    // ── The floor: boards running away toward the wall, darker under the table.
    const floorTone = (x: number, y: number) => {
      let v = 0.06 + 0.22 * smooth(WALL_FOOT + 20, IMG_B, y);
      if (inEllipse(104, 200, 70, 8)(x, y)) v += 0.5; // the table's shadow
      return v;
    };
    out += toneRows(rowsBetween(WALL_FOOT + 1, IMG_B + 1, 1.1, 2.2, sub(r)), IMG.x - 1, IMG_R + 1, floorTone, { r: sub(r), step: 0.8 });
    let boards = '';
    for (let i = -6; i <= 10; i++) {
      const top = 100 + i * 9;
      boards += `M${n2(top)} ${WALL_FOOT}L${n2(100 + i * 21)} ${IMG_B + 1}`;
    }
    out += lines(boards, 0.3);

    // ── The table, its cloth hanging in folds, and on it what is left of supper.
    const top = 148;
    const tl = 32;
    const tr = 142;
    const cloth: Pt[] = [pt(tl - 2, top), pt(tr + 2, top), pt(tr + 4, top + 6), pt(tr + 5, top + 38), pt(tr - 6, top + 41), pt(tr - 22, top + 38), pt(tr - 40, top + 41), pt(tr - 58, top + 38), pt(tr - 76, top + 42), pt(tr - 94, top + 38), pt(tl - 4, top + 40), pt(tl - 5, top + 6)];
    const inCloth = inPoly(spline([...cloth, cloth[0]], 3));
    // Folds: the cloth shaded in vertical runs, dark in each fold's hollow, bare on each crest.
    const folds = [tl + 8, tl + 26, tl + 44, tl + 62, tl + 80, tl + 98];
    const clothTone = (x: number, y: number) => {
      if (!inCloth(x, y) || y < top + 3) return 0;
      const fold = Math.min(...folds.map((f) => Math.abs(x - f - (y - top) * 0.06)));
      return 0.08 + 0.62 * (1 - smooth(1, 7, fold)) * smooth(top + 4, top + 16, y) + 0.2 * smooth(tr - 30, tr + 4, x);
    };
    // The legs under the cloth.
    out += solid(pen([pt(tl + 6, top + 40), pt(tl + 6, WALL_FOOT + 30)], 2.2, { profile: EVEN, straight: true, r }) + pen([pt(tr - 4, top + 40), pt(tr - 4, WALL_FOOT + 28)], 2.4, { profile: EVEN, straight: true, r }));
    out += `<path d="${poly(spline([...cloth, cloth[0]], 3), true)}" fill="${PAPER}"/>`;
    out += toneLines([tl - 6, top, tr - tl + 12, 44], 90, 0.95, clothTone, { r: sub(r), wave: 0.3 });
    out += solid(pen(spline([...cloth.slice(1), cloth[0]], 3), 0.9, { profile: EVEN, min: 0.55, r }));
    out += solid(pen([pt(tl - 3, top - 0.4), pt(tr + 3, top - 0.4)], 1.4, { profile: EVEN, straight: true, r }));

    // The candlestick and its candle, gone down into the socket and out; its smoke still going.
    const stick = candlestick(46, top - 1, 21, sub(r), 13);
    out += stick.ink;
    const stub = candle(46, stick.lip + 1, 3.2, 3.6, sub(r), { flame: false, smoke: true, drips: 3 });
    out += stub.ink;
    // A puddle of wax that ran over the dish.
    out += solid(poly(spline([pt(40, top - 2.4), pt(43, top - 3.6), pt(50, top - 3.3), pt(53, top - 1.8), pt(49, top - 1.2)], 3), true), INK.lacquer, ' opacity="0.2"');

    // The plate: a fish, eaten to its bones.
    out += `<ellipse cx="74" cy="${top - 2.4}" rx="12" ry="2.8" fill="${PAPER}" stroke="${INK.lacquer}" stroke-width="0.7"/>`;
    out += lines(curve(arcPts(74, top - 2.4, 9, 1.9, 200, 340, 8)), 0.3);
    let bones = `M66 ${top - 2.6}L81 ${top - 2.2}`;
    for (let i = 0; i < 8; i++) bones += `M${n2(68 + i * 1.6)} ${n2(top - 2.6)}l${n2(0.6)} ${n2(-1.3)}M${n2(68 + i * 1.6)} ${n2(top - 2.4)}l${n2(0.6)} ${n2(1.1)}`;
    out += lines(bones, 0.3);
    out += solid(poly([pt(80.5, top - 2.2), pt(84, top - 4), pt(83, top - 2.2), pt(84, top - 0.6)], true));
    out += solid(poly(spline([pt(64, top - 2.4), pt(66.5, top - 3.8), pt(68, top - 2.4), pt(66.5, top - 1.2)], 3), true));

    // The goblet, on its side; the last of the wine has found the cloth.
    out += `<ellipse cx="102" cy="${top + 1.6}" rx="6" ry="1.3" fill="${INK.lacquer}" opacity="0.5"/>`;
    const cup = [pt(93, top - 3), pt(100.5, top - 5.6), pt(101.5, top - 1.4), pt(94, top - 0.6)];
    out += toneLines([92, top - 7, 11, 8], 20, 0.65, (x, y) => (inPoly(cup)(x, y) ? 0.3 + 0.4 * smooth(top - 4, top - 1, y) : 0), { r: sub(r) });
    out += solid(pen([...cup, cup[0]], 0.55, { profile: EVEN, straight: true, min: 0.8, r }));
    out += solid(pen([pt(94, top - 1.8), pt(88.5, top - 1.6)], 0.8, { profile: EVEN, straight: true, r }) + pen([pt(88.6, top - 4.4), pt(88.2, top + 0.6)], 0.9, { profile: EVEN, straight: true, r }));

    // The hourglass, run out. All the sand is below; a few grains are still deciding.
    out += hourglass(118, top - 0.6, 25, sub(r), 0.02, 0.94);

    // ── The practitioner, at the end of the table, reaching to turn the glass.
    // The chair: a plain ladder-back, drawn behind the sitter.
    const seat = WALL_FOOT + 32 - 30;
    const chairPath = pen([pt(170, seat), pt(171, seat - 46)], 2.2, { profile: EVEN, straight: true, r }) +
      pen([pt(146, seat), pt(172, seat)], 2.4, { profile: EVEN, straight: true, r }) +
      pen([pt(148, seat), pt(147, WALL_FOOT + 33)], 1.8, { profile: EVEN, straight: true, r }) +
      pen([pt(170, seat), pt(171, WALL_FOOT + 32)], 1.8, { profile: EVEN, straight: true, r }) +
      pen([pt(171, seat - 40), pt(177, seat - 41)], 1.3, { profile: EVEN, straight: true, r }) + pen([pt(171, seat - 30), pt(177, seat - 31)], 1.3, { profile: EVEN, straight: true, r });
    out += solid(chairPath);
    const who = posed({ x: 162, y: WALL_FOOT + 32, h: 96, face: -1, stance: 'sit', lean: 10, hat: 'cap', light: -1, near: [pt(0.14, 0.09), pt(0.31, 0.02)], far: [pt(0.1, 0.19), pt(0.2, 0.26)] }, sub(r));
    out += who.markup;

    // A cat, asleep on the floor in the last of the warmth, who has not noticed anything.
    const cat = spline([pt(160, 212), pt(166, 205.5), pt(176, 204.6), pt(183, 208), pt(182, 213), pt(162, 213.5)], 3);
    out += solid(poly([...cat, cat[0]], true));
    out += solid(poly([pt(165, 206.6), pt(166, 202.6), pt(168.4, 205.6)], true) + poly([pt(168.6, 205.2), pt(170.6, 202), pt(171.4, 205.4)], true));
    out += solid(pen([pt(182, 211), pt(186, 208), pt(184, 203)], 1.4, { profile: TAPER, min: 0.3, r }));
    out += lines(`M166.5 208.4q1.2 0.8 2.4 0`, 0.35, PAPER);
    void jit;
    return out;
  },
};
