import type { RelicId } from '../../game/types';
import { INK } from '../palette';
import type { RelicDraw, RelicKit } from './kit';

/**
 * Drawer O: architects-seal, the-grand-design, the-tripod, the-unremarkable, the-unplayed, the-wastebasket, understudy, bookends, backstage, architect, the-broken-circle, the-living-board.
 */

type Pt = [number, number];
const n = (v: number) => Math.round(v * 10) / 10;
const R = Math.PI / 180;
/** A round part as path data; `cw` 1 winds it the other way, to cut a hole. */
const disc = (x: number, y: number, r: number, cw = 0) =>
  `M${n(x - r)} ${n(y)}a${r} ${r} 0 1 ${cw} ${n(2 * r)} 0a${r} ${r} 0 1 ${cw} ${n(-2 * r)} 0Z`;
/** A closed outline through the points. */
const poly = (...p: Pt[]) => `M${p.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`;
/** Absolute path data carried through f: the same shape turned, mirrored or set down elsewhere. M, L, C and Q only. */
const via = (d: string, f: (x: number, y: number) => Pt) =>
  d.replace(/([MLCQ])([^A-Za-z]+)/g, (_, c: string, a: string) => {
    const v = a.trim().split(/[\s,]+/).map(Number);
    const out: number[] = [];
    for (let i = 0; i + 1 < v.length; i += 2) out.push(...f(v[i], v[i + 1]));
    return c + out.map(n).join(' ');
  });
/** Turning by deg degrees, clockwise on the page, about (cx, cy); then moving by (dx, dy). */
const spin = (deg: number, cx: number, cy: number, dx = 0, dy = 0) => (x: number, y: number): Pt => {
  const c = Math.cos(deg * R);
  const s = Math.sin(deg * R);
  return [cx + dx + (x - cx) * c - (y - cy) * s, cy + dy + (x - cx) * s + (y - cy) * c];
};
/** A cord or stem: a dark line with a colored one laid along it. */
const cord = (k: RelicKit, d: string, w = 1.5, ink: string = INK.oxblood) => k.line(d, w) + k.line(d, n(w / 2), ink);
/** A leaf, l long, springing from (x, y) at deg degrees. */
const leaf = (x: number, y: number, deg: number, l: number) =>
  via(`M${x} ${y}Q${x + l / 2} ${y - l * 0.38} ${x + l} ${y}Q${x + l / 2} ${y + l * 0.38} ${x} ${y}Z`, spin(deg, x, y));

export const DRAWINGS: Partial<Record<RelicId, RelicDraw>> = {
  // The Natal Chart. The heavens for the hour of a first game, hung on its rod and inked as each line
  // rang. By morning there was more ink than chart, and it is still running off the bottom.
  'architects-seal': (k) => {
    const edge = 'L50.4 47.6Q46.6 49 43 48.2Q38.4 47.4 34.4 48.8Q29.4 50.2 25 48.8Q20.4 47.4 16.6 48.8Q14.6 49.4 13.6 48.2Z';
    const drip = (x: number, y: number, l: number) => `M${n(x - 1.3)} ${y}q0.5 ${n(l * 0.55)}-0.1 ${n(l - 1.3)}q0 1.4 1.4 1.4q1.4 0 1.4-1.4q-0.6-${n(l * 0.45 - 1.3)}-0.1-${n(l - 1.3)}z`;
    let spokes = '';
    for (let i = 0; i < 12; i++) {
      const c = Math.cos(i * 30 * R);
      const s = Math.sin(i * 30 * R);
      spokes += `M${n(32 + c * 4.4)} ${n(29 + s * 4.4)}L${n(32 + c * 11.6)} ${n(29 + s * 11.6)}`;
    }
    return [
      cord(k, 'M12.6 13.2L32 5.4L51.4 13.2'),
      k.part(disc(32, 5.2, 1.7) + disc(32, 5.2, 0.7, 1), INK.brass, 0.8),
      k.part('M13.2 15.4L50.8 15.4' + edge, INK.vellum),
      k.shade('M47.4 15.4L50.8 15.4L50.6 40L47.4 40Z', 90, 1.2, 0.35),
      k.line('M15.2 17.4H48.8M15.2 17.4V38M48.8 17.4V38', 0.5, INK.umber),
      k.line(disc(32, 29, 11.6) + disc(32, 29, 4.4), 0.7),
      k.line(disc(32, 29, 9.4) + spokes, 0.45),
      k.line('M24.6 24.6L40.6 31.6M25 33.6L37.8 21.8M28.2 20.6L36.4 37.2M22.8 30.2L41.2 27.4M26.6 22.4L34.6 37.8M29.6 37.6L40.4 24.6M23.6 25.8L37 36.4', 0.5),
      k.fine(k.line('M42.6 19.6H47M43.6 21.2H47', 0.45, INK.umber)),
      `<path d="${disc(42.2, 25.6, 0.7)}${disc(25.4, 20.2, 0.7)}${disc(39.6, 20.6, 0.7)}" fill="${INK.lacquer}"/>`,
      k.part('M10.6 12.6H53.4V16.2H10.6Z', INK.umber, 1.1),
      k.shade('M10.6 14.4H53.4V16.2H10.6Z', 0, 0.9, 0.6),
      k.glint('M13 13.6H31', 0.7),
      k.part(disc(10.4, 14.4, 2.3) + disc(53.6, 14.4, 2.3), INK.brass, 1),
      k.glint('M8.9 13.6Q9.4 12.6 10.4 12.4M52.1 13.6Q52.6 12.6 53.6 12.4', 0.6),
      // The ink, running down and off.
      k.odd([
        k.tone('M13.5 43.4Q16 41.8 18.6 42.8T23.4 42.6T28 41.8T32.6 42.4T37 42T41.6 42.4T46.6 42.2T50.5 42.6' + edge, INK.lacquer, 0.85),
        k.line('M21.2 33.6Q21.8 37.6 21 42.4M43 33.8Q42.4 38 43.2 42.4M34.8 38.2Q35.2 40.4 34.6 42.6', 1.3, INK.lacquer, 0.85),
        k.line('M18 38.8Q17.6 40.8 18.2 42.8M27 39.6Q27.4 41 26.8 42.4M38.8 39.4Q38.4 41.2 39 42.4M46.8 37.8Q47.2 40.2 46.6 42.4M24.8 34.6Q25.2 36.2 24.8 37.6M30.8 37.2Q31 38.2 30.8 39.2', 0.8, INK.lacquer, 0.85),
        `<path d="${disc(24.8, 38, 0.8)}${disc(30.8, 39.5, 0.7)}" fill="${INK.lacquer}" opacity="0.85"/>`,
        k.part(drip(18.6, 47.6, 6.2) + drip(27, 48.8, 8.4) + drip(38.4, 47.4, 4.4) + drip(45.8, 48, 7), INK.lacquer, 0.8),
        k.part(disc(38.4, 55.4, 0.9), INK.lacquer, 0.6),
        k.glint('M17.9 53.3Q17.9 52.6 18.3 52.3M26.3 56.7Q26.3 56 26.7 55.7M37.7 51.3Q37.7 50.6 38.1 50.3M45.1 54.5Q45.1 53.8 45.5 53.5', 0.5),
      ].join('')),
      k.pin(16.8, 19.6),
    ].join('');
  },

  // The Grand Design. Every known formation drawn small on one sheet and folded into a pocket case.
  // Unfolded, it is wider than the case and five times as long, and it has never gone back in.
  'the-grand-design': (k) => {
    const w = [6.3, 7.4, 8.3, 9, 9.6, 10, 10.4];
    const L: Pt[] = [];
    const Rt: Pt[] = [];
    for (let i = 0; i < 7; i++) {
      const cx = 15.8 + 4.6 * i;
      const cy = 19.7 + 5.75 * i - (i % 2) * 3;
      L.push([cx - 0.979 * w[i], cy + 0.205 * w[i]]);
      Rt.push([cx + 0.979 * w[i], cy - 0.205 * w[i]]);
    }
    const panel = (i: number) => poly(L[i], Rt[i], Rt[i + 1], L[i + 1]);
    const at = (i: number, u: number, v: number) => {
      const x = (L[i][0] + (Rt[i][0] - L[i][0]) * u) * (1 - v) + (L[i + 1][0] + (Rt[i + 1][0] - L[i + 1][0]) * u) * v;
      const y = (L[i][1] + (Rt[i][1] - L[i][1]) * u) * (1 - v) + (L[i + 1][1] + (Rt[i + 1][1] - L[i + 1][1]) * u) * v;
      return `M${n(x)} ${n(y)}`;
    };
    // Formations, drawn small: a squared one, a triangle, a hexagon, a diamond, a dog-leg, a kite, a step.
    const sq = 'h2.4v2.4h-2.4zl2.4 2.4';
    const tri = 'l2.8 0l-1.4 2.4z';
    const hex = 'l1.3-0.8l1.3 0.8v1.5l-1.3 0.8l-1.3-0.8z';
    const dia = 'l1.4-1.4l1.4 1.4l-1.4 1.4z';
    const leg = 'h2.4v1.2h-1.2v1.2h-1.2z';
    const kite = 'l1.2-1.6l1.2 1.6l-1.2 2.4z';
    const step = 'h2.4v1.2h1.2v1.2h-2.4v-1.2h-1.2z';
    const dark = panel(0) + panel(2) + panel(4);
    const kase = poly([7.6, 10.2], [20, 7.6], [22, 18.4], [9.6, 21]);
    return [
      // The sheet, which cannot have come out of that.
      k.odd([
        k.part(poly(...L, ...Rt.slice().reverse()), INK.bone),
        k.inlay(dark, INK.vellum, 0.6),
        k.shade(dark, -35, 1.1, 0.5),
        k.fine(k.line([
          at(1, 0.1, 0.25) + sq, at(1, 0.42, 0.2) + tri, at(1, 0.72, 0.42) + hex, at(1, 0.3, 0.68) + leg,
          at(3, 0.08, 0.38) + dia, at(3, 0.36, 0.2) + step, at(3, 0.68, 0.24) + kite, at(3, 0.36, 0.7) + hex,
          at(5, 0.1, 0.3) + tri, at(5, 0.36, 0.22) + leg, at(5, 0.64, 0.3) + sq, at(5, 0.3, 0.66) + dia, at(5, 0.62, 0.7) + step,
        ].join(''), 0.45, INK.umber)),
        k.line(`${at(1, 0.06, 0.94)}L${at(1, 0.94, 0.94).slice(1)}${at(3, 0.06, 0.94)}L${at(3, 0.94, 0.94).slice(1)}`, 0.4, INK.umber, 0.7),
      ].join('')),
      k.part(kase, INK.oxblood, 1.2),
      k.shade(poly([16, 8.5], [20, 7.6], [22, 18.4], [17.8, 19.3]), 80, 1.1, 0.5),
      k.line(poly([9.4, 11.6], [18.8, 9.6], [20.4, 17.2], [11, 19.2]), 0.5, INK.gilt),
      k.fine(k.line('M12.2 14.2L17.4 13.1L17.9 15.6L12.7 16.7Z', 0.45, INK.gilt)),
      k.line('M9.6 21L22 18.4', 1.2),
      k.glint('M8.4 10.6L19 8.4', 0.7),
      k.pin(9.4, 11),
    ].join('');
  },

  // The Delphic Tripod. A bronze cauldron on three legs, green in its crevices, that stands level on
  // any floor. A fourth leg was fitted once and it rocked; it is still there, well short of the floor.
  'the-tripod': (k) => {
    const rim = 'M11.6 20.4C11.6 16.8 52.4 16.8 52.4 20.4C52.4 24 11.6 24 11.6 20.4Z';
    const bowl = 'M11.6 20.4C11.8 29 19.6 34.8 32 34.8C44.4 34.8 52.2 29 52.4 20.4Z';
    // A lion's foot, four toes to it.
    const paw = (x: number, y: number) => `M${n(x - 3)} ${n(y + 2.6)}q-0.2-3 3-3.4q3.2 0.4 3 3.4q-0.6 1-1.5 0.4q-0.7 0.8-1.5 0q-0.8 0.8-1.5 0q-0.9 0.6-1.5-0.4z`;
    return [
      k.part('M14.8 25.4L18.4 27.6L11.6 53.4L8.8 52.6ZM49.2 25.4L45.6 27.6L52.4 53.4L55.2 52.6ZM30.4 33.6L33.6 33.6L33.2 54.2L30.8 54.2Z', INK.brass, 1.1),
      k.shade('M49.2 25.4L45.6 27.6L52.4 53.4L55.2 52.6ZM32 33.6L33.6 33.6L33.2 54.2L32 54.2Z', 80, 1, 0.55),
      k.glint('M15.6 28L10.4 50.6M31.4 36V52', 0.6),
      k.part(paw(10.2, 53) + paw(32, 54.4) + paw(53.8, 53), INK.brass, 1),
      // The fourth leg, which does not reach.
      k.odd(k.moves([
        k.part('M39.4 32.8L42.4 32L43.2 43.6L40.6 43.8Z', INK.brass, 1.1),
        k.part(paw(41.9, 43.8), INK.brass, 1),
        k.shade('M41.6 32.2L42.4 32L43.2 43.6L42 43.7Z', 80, 1, 0.5),
        k.glint('M40.4 34.4L41.2 42', 0.5),
      ].join(''), 40.9, 32.4)),
      k.part(bowl, INK.brass),
      k.shade('M38 34.2C46.6 32.4 52.2 27.6 52.4 20.4C50 22.6 45 23.4 40 23.8C42 27.4 41.6 31.4 38 34.2Z', 70, 1.3, 0.5),
      k.tone('M15.6 28.4C20.4 32.6 26 34 32 34C38 34 43.6 32.6 48.4 28.4C44 33.2 38.4 34.8 32 34.8C25.6 34.8 20 33.2 15.6 28.4Z', INK.verdigris, 0.7),
      k.line('M13.6 25.6C19.6 29.6 44.4 29.6 50.4 25.6', 0.6),
      k.fine(k.line('M16.4 27.2l1.4 1.1l1.4-0.9l1.4 1.2l1.4-0.8l1.4 1.1l1.4-0.6l1.4 1l1.4-0.5l1.4 0.9l1.4-0.5l1.4 0.8l1.4-0.6l1.4 0.8l1.4-0.8l1.4 0.8l1.4-0.9l1.4 0.8l1.4-1.1l1.4 0.6', 0.4, INK.lacquer, 0.7)),
      k.glint('M13.4 23.6C14.4 27.4 17 30 20.4 31.6', 1),
      k.part(rim, INK.brass, 1.1),
      k.inlay('M14.4 20.2C14.4 18.2 49.6 18.2 49.6 20.2C49.6 22.2 14.4 22.2 14.4 20.2Z', INK.umber, 0.6),
      k.tone('M16 20.6C20 21.8 44 21.8 48 20.6C44 21.4 20 21.4 16 20.6Z', INK.verdigris, 0.7),
      k.glint('M15 19.2C20 17.8 30 17.6 36 17.8', 0.8),
      k.part('M18.4 16.2L19.4 18.6H22.6L23.6 16.2ZM40.4 16.2L41.4 18.6H44.6L45.6 16.2Z', INK.brass, 0.8),
      k.part(disc(21, 11.4, 5.2) + disc(21, 11.4, 3.3, 1) + disc(43, 11.4, 5.2) + disc(43, 11.4, 3.3, 1), INK.brass, 1.1),
      k.shade('M24.6 8.4A5.2 5.2 0 0 1 22 16.5L21.6 14.7A3.3 3.3 0 0 0 23.6 10ZM46.6 8.4A5.2 5.2 0 0 1 44 16.5L43.6 14.7A3.3 3.3 0 0 0 45.6 10Z', 60, 0.9, 0.55),
      k.glint('M16.6 9.6Q17.6 7 20.4 6.4M38.6 9.6Q39.6 7 42.4 6.4', 0.8),
      k.pin(17, 8),
    ].join('');
  },

  // The Unremarkable. A plain gray stone from a riverbed in a velvet box made to its measure, because
  // its owners have always insisted it was the best of them. It has been awarded first prize.
  'the-unremarkable': (k) => {
    const lid = 'M13.6 30.4L11.8 9.6Q11.8 8.4 13 8.4H51Q52.2 8.4 52.2 9.6L50.4 30.4Z';
    const front = 'M10.4 36.4H53.6V52.8Q53.6 54.6 51.8 54.6H12.2Q10.4 54.6 10.4 52.8Z';
    const stone = 'M24.2 31.8C23.6 28 27.6 25.2 32.4 25.4C37.4 25.6 40.8 28 40.2 31.4C39.6 34.2 36 35.4 31.8 35.2C27.8 35 24.6 34.2 24.2 31.8Z';
    const lip = 'M10.4 36.4L11.4 34.4Q18 33.4 23.4 33.8Q32 37.4 40.8 33.8Q46 33.4 52.6 34.4L53.6 36.4Z';
    let ros = '';
    let pleats = '';
    for (let i = 0; i < 12; i++) {
      const a = i * 30 * R;
      const p = (r: number, t: number) => `${n(42.4 + Math.cos(t) * r)} ${n(16.4 + Math.sin(t) * r)}`;
      ros += `${i ? 'L' : 'M'}${p(4, a)}Q${p(5.8, a + 15 * R)} ${p(4, a + 30 * R)}`;
      pleats += `M${p(2.4, a)}L${p(4, a)}`;
    }
    return [
      k.part(lid, INK.oxblood),
      k.inlay('M16.2 28.6L14.8 11.6H49.2L47.8 28.6Z', INK.bone, 0.7),
      k.tone('M16.2 28.6L15.6 21.6Q32 24.6 48.4 21.6L47.8 28.6Z', INK.vellum, 0.6),
      k.fine(k.line('M15.4 17.6Q32 19.8 48.6 17.6M15.8 23Q32 25.2 48.2 23M24.4 11.8L25.2 28.4M32 11.8V28.4M39.6 11.8L38.8 28.4', 0.4, INK.vellum)),
      k.glint('M13 10.2L14.6 29', 0.8),
      k.part(front, INK.oxblood),
      k.shade('M36 36.4H53.6V52.8Q53.6 54.6 51.8 54.6H36Z', 90, 1.3, 0.45),
      k.line('M12.4 39.4H51.6M12.4 51.8H51.6', 0.5, INK.gilt, 0.8),
      k.glint('M11.6 38V52.4', 0.8),
      k.part('M29.8 43.4Q32 41.8 34.2 43.4V47.4Q32 49 29.8 47.4Z', INK.brass, 0.8),
      k.line('M32 44.2V46.6', 1, INK.lacquer),
      k.inlay('M10.4 36.4L13.6 30.4H50.4L53.6 36.4Z', INK.oxblood, 0.8),
      k.shade('M10.4 36.4L13.6 30.4H50.4L53.6 36.4Z', 0, 0.9, 0.6),
      k.part(stone, INK.bone, 1.1),
      k.tone(stone, INK.lacquer, 0.3),
      k.shade('M40.2 31.4C39.6 34.2 36 35.4 31.8 35.2C27.8 35 25.4 34.4 24.6 33C29.8 34 35.8 33 38.4 27.6C39.8 28.4 40.4 29.8 40.2 31.4Z', 45, 1.1, 0.5),
      k.fine(k.line('M29.2 30Q30.8 29.2 32.2 29.8M34.6 31.8L35.4 31.6', 0.4, INK.lacquer, 0.6)),
      k.glint('M26.2 29.2C27.4 27.2 29.8 26.4 32.2 26.4', 0.9),
      k.inlay(lip, INK.oxblood, 0.9),
      k.shade(lip, 0, 0.9, 0.45),
      k.glint('M12.4 35.2Q18 34.4 22.8 34.8', 0.5),
      // The rosette.
      k.odd([
        k.inlay('M40.6 18.6L38 27.4L39.7 26.4L40.7 28L43 19.4ZM44.2 18.6L46.8 27.2L45.1 26.2L44.1 27.8L41.8 19.4Z', INK.lapis, 0.6),
        k.inlay(ros + 'Z', INK.lapis, 0.7),
        k.fine(k.line(pleats, 0.4, INK.bone, 0.8)),
        k.inlay(disc(42.4, 16.4, 2.2), INK.gilt, 0.6),
        k.glint('M41.2 15.6Q41.6 15 42.2 14.9', 0.5),
      ].join('')),
      k.pin(14.4, 44),
    ].join('');
  },

  // The Unplayed. A hand of five cards that was never played and never will be: someone has riveted it
  // at the corner, threaded a ribbon through it and hung a tassel from the rivet, and keeps it for a fan.
  'the-unplayed': (k) => {
    const card = 'M25.8 17L38.2 17Q40 17 40 18.8L40 45.2Q40 47 38.2 47L25.8 47Q24 47 24 45.2L24 18.8Q24 17 25.8 17Z';
    const back = 'M26.2 19.2L37.8 19.2L37.8 44.8L26.2 44.8Z';
    const loz = 'M32 23.4L35.4 32L32 40.6L28.6 32ZM27 20L37 20L37 44L27 44Z';
    const cards: string[] = [];
    for (const a of [-40, -20, 0, 20, 40]) {
      const f = spin(a, 32, 44);
      cards.push(k.part(via(card, f), INK.bone, 1), k.inlay(via(back, f), INK.lapis, 0.5), k.fine(k.line(via(loz, f), 0.45, INK.bone, 0.85)), k.glint(via('M25 19L25 28', f), 0.6));
    }
    const p = (r: number, t: number) => `${n(32 + Math.cos(t * R) * r)} ${n(44 + Math.sin(t * R) * r)}`;
    return [
      ...cards,
      // Made into a fan.
      k.odd([
        k.inlay(`M${p(22.4, -148)}A22.4 22.4 0 0 1 ${p(22.4, -32)}L${p(20.4, -32)}A20.4 20.4 0 0 0 ${p(20.4, -148)}Z`, INK.oxblood, 0.6),
        k.glint(`M${p(21.4, -140)}A21.4 21.4 0 0 1 ${p(21.4, -112)}`, 0.5),
        cord(k, 'M32 45.6Q31.4 47.6 32.2 49.8', 1.7),
        k.part('M30.4 52.2L34 52.2L36 58.4Q32.2 59.4 28.4 58.4Z', INK.oxblood, 1),
        k.fine(k.line('M30.6 53.6L29.8 58.2M32.2 53.6V58.8M33.8 53.6L34.6 58.2', 0.45, INK.lacquer, 0.6)),
        k.part('M29.8 50.4Q32.2 48.6 34.6 50.4L34 52.6H30.4Z', INK.gilt, 0.9),
        k.glint('M30.8 50.6Q31.6 50 32.4 49.9', 0.5),
        k.part(disc(32, 44, 2.1), INK.brass, 0.9),
        k.glint('M30.9 43.4Q31.3 42.7 32 42.6', 0.5),
      ].join('')),
      k.pin(12.8, 29),
    ].join('');
  },

  // The Reed Basket. A wastepaper basket woven from reed, with the evening's spoiled sheets in it.
  // Whatever is thrown in lands more gently than expected, and the latest is coming down by parachute.
  'the-wastebasket': (k) => {
    const xl = (y: number) => n(14.4 + (y - 30) * 0.21);
    const xr = (y: number) => n(49.6 - (y - 30) * 0.21);
    const ys = [33.6, 37.6, 41.6, 45.6, 49.6, 53.6];
    const rows = ys.map((y) => `M${xl(y)} ${y}Q32 ${n(y + 3.4)} ${xr(y)} ${y}`);
    const bands: string[] = [];
    for (let j = 0; j < 5; j++) {
      const [a, b] = [ys[j], ys[j + 1]];
      bands.push(k.shade(`M${xl(a)} ${a}Q32 ${n(a + 3.4)} ${xr(a)} ${a}L${xr(b)} ${b}Q32 ${n(b + 3.4)} ${xl(b)} ${b}Z`, j % 2 ? 62 : 118, 1.2, 0.45));
    }
    let stakes = '';
    for (let s = 0; s < 7; s++) stakes += `M${n(17 + s * 5)} 31.4L${n(21.4 + s * 3.5)} 56.4`;
    const body = 'M14.4 30L19.6 54.6C20 57.8 44 57.8 44.4 54.6L49.6 30Z';
    const lip = 'M13.2 30C13.2 36 50.8 36 50.8 30L48.4 30C48.4 34 15.6 34 15.6 30Z';
    return [
      k.part(body, INK.vellum),
      ...bands,
      k.line(rows.join(''), 0.6, INK.umber),
      k.line(stakes, 0.4, INK.umber, 0.5),
      k.tone('M41 31L49.6 30L44.4 54.6C43.4 56.2 40.6 56.8 38 57Z', INK.lacquer, 0.25),
      k.glint('M15.6 33.4L19.8 52.6', 0.8),
      k.part('M13.2 30C13.2 24 50.8 24 50.8 30C50.8 36 13.2 36 13.2 30Z', INK.brass, 1.1),
      k.inlay('M15.6 30C15.6 26 48.4 26 48.4 30C48.4 34 15.6 34 15.6 30Z', INK.umber, 0.6),
      k.inlay('M33.6 30.6L35.4 21.2L44 23L42.8 31Z', INK.vellum, 0.7),
      k.fine(k.line('M36.2 23.6L42.6 25M35.8 25.8L42.2 27.2M35.4 28L41.6 29.4', 0.4, INK.umber, 0.7)),
      k.inlay('M20.4 29.4C19 26.6 21.2 23.4 24.4 23.8C26.4 22.4 29.6 23.6 29.4 26.4C30.6 28.6 28.4 30.8 25.6 30.2C23.6 31.4 21.2 31 20.4 29.4Z', INK.bone, 0.8),
      k.line('M22 26.4L24.6 27.4L26.4 25.4M24.6 27.4L25 29.6M27.4 27.6L28.6 26.6', 0.4, INK.lacquer, 0.7),
      k.inlay(lip, INK.brass, 0.8),
      k.fine(k.shade(lip, 60, 1.3, 0.5)),
      k.glint('M14.4 28.4C16 26 22 25 28 24.8', 0.8),
      // The parachute.
      k.odd(k.moves([
        k.line('M33.4 14.6L41.8 19.8L37.7 14.8M46.3 14.8L41.8 19.8L50.6 14.6', 0.4),
        k.part('M33.4 14.6C33.2 3.8 50.8 3.8 50.6 14.6Q48.6 13.4 46.3 14.8Q44.2 13.6 42 14.8Q39.8 13.6 37.7 14.8Q35.4 13.4 33.4 14.6Z', INK.bone, 0.9),
        k.inlay('M33.4 14.6C33.4 9.4 37.4 6.6 42 6.5Q38.4 8.4 37.7 14.8Q35.4 13.4 33.4 14.6ZM42 6.5Q45.6 8.4 46.3 14.8Q44.2 13.6 42 14.8Z', INK.lapis, 0.5),
        k.line('M42 6.5V14.8', 0.4),
        k.glint('M35 11.6Q35.6 8.6 38.4 7.4', 0.6),
        k.part('M38.6 22.2C38 19.8 40.2 18.4 42 19C44 18.4 45.8 20 45.2 22.2C45.6 24.4 43.4 25.6 41.8 25C40 25.6 38.2 24.2 38.6 22.2Z', INK.bone, 0.8),
        k.line('M39.8 21.4L41.8 22.4L43.6 21M41.8 22.4L42 24.4M40.2 23.6L40.8 23M43.4 23.6L44.2 23', 0.4, INK.lacquer, 0.7),
      ].join(''), 41.8, 22)),
      k.pin(18.4, 39.6),
    ].join('');
  },

  // The Understudy. Two masks from a guild's midwinter play, hung from a single iron hook. Only one face
  // was ever made: the understudy is the same mask, tied up by the chin to play it the other way up.
  understudy: (k) => {
    const face = 'M12.6 30C12.4 25.4 16.6 23.4 21.5 23.4C26.4 23.4 30.6 25.4 30.4 30C30.2 35 29.4 39.6 27.4 43C25.8 45.8 23.6 47 21.5 47C19.4 47 17.2 45.8 15.6 43C13.6 39.6 12.8 35 12.6 30Z';
    const hair = 'M12.8 28.8Q12 25.4 14 23.8Q14.4 21.4 16.8 21.6Q18.2 19.6 20.6 20.6Q22.4 19.2 24.4 20.6Q26.8 19.8 27.6 22Q30 22.4 29.6 24.8Q31.2 26.6 30.2 28.8Q29 26.6 26.8 26Q24.4 25.4 21.5 25.4Q18.6 25.4 16.2 26Q14 26.6 12.8 28.8Z';
    const holes = 'M15 32Q17.6 29 20.2 32Q17.6 30.8 15 32ZM22.8 32Q25.4 29 28 32Q25.4 30.8 22.8 32ZM16.2 38.6Q21.5 44.6 26.8 38.6Q21.5 41.4 16.2 38.6Z';
    const brows = 'M14.6 29.8Q17.4 26.6 20.8 29Q17.6 28.2 14.6 29.8ZM22.2 29Q25.6 26.6 28.4 29.8Q25.4 28.2 22.2 29Z';
    const side = 'M12.6 30C12.4 25.4 16.6 23.4 21.5 23.4C17.6 25 15.6 29 15.8 34C16 38 17.4 41.6 21.5 47C19.4 47 17.2 45.8 15.6 43C13.6 39.6 12.8 35 12.6 30Z';
    const up = (x: number, y: number): Pt => [x, y + 2];
    const inv = (x: number, y: number): Pt => [64.5 - x, 69.8 - y];
    const mask = (f: (x: number, y: number) => Pt, shadow: string, glint: string) => [
      k.part(via(face, f), INK.bone, 1.2),
      k.tone([f(16.4, 36), f(26.6, 36)].map(([x, y]) => disc(x, y, 1.8)).join(''), INK.oxblood, 0.3),
      k.shade(shadow, 60, 1.2, 0.45),
      k.inlay(via(holes, f), INK.lacquer, 0.6),
      k.inlay(via(brows, f), INK.umber, 0.5),
      k.line(via('M21.5 31.6Q20.4 35.4 20.2 36.4Q21.5 37.4 22.8 36.4', f), 0.7),
      k.glint(glint, 0.9),
      k.part(via(hair, f), INK.umber, 1),
      k.fine(k.line(via('M15.4 24.6Q15.6 23 17.2 22.8M19.2 23.2Q19.8 21.8 21.4 21.8M23.2 23Q24.2 21.8 25.6 22.4M26.6 24.2Q27.8 23.4 28.6 24.6', f), 0.45, INK.vellum, 0.7)),
    ].join('');
    return [
      cord(k, 'M13.8 31.6L33.4 18.6L29.2 31.6'),
      k.part('M30.4 4.6Q30.4 3.2 32 3.2Q33.6 3.2 33.6 4.6V11.6Q33.6 13 32 13Q30.4 13 30.4 11.6Z', INK.umber, 1),
      k.part('M31.2 11.6L31.2 16C31.2 19.6 36.6 19.6 36.6 16L36.6 14.6L35 14.6L35 16C35 17.8 32.8 17.8 32.8 16L32.8 11.6Z', INK.umber, 0.9),
      k.glint('M31.6 12.6V16.4', 0.5),
      mask(up, via(side, (x, y) => [43 - x, y + 2]), 'M14 30.6C14.6 27.8 17.4 26.6 20.6 26.4'),
      // The same mask, the other way up.
      k.odd([
        cord(k, 'M33.8 18.6L42.2 22.8M34.2 18.6L43.8 22.8'),
        mask(inv, via(side, inv), via('M29.8 36.6C29.2 39.6 28.4 41.4 27.2 43.2', inv)),
        k.inlay('M39.2 24.8Q43 23 46.8 24.8L46.4 26.2Q43 24.6 39.6 26.2Z', INK.oxblood, 0.6),
        k.inlay('M43 23.6Q40 20.4 39.2 22.6Q39.6 24.6 43 23.9Q46.4 24.6 46.8 22.6Q46 20.4 43 23.6Z', INK.oxblood, 0.6),
        k.inlay(disc(43, 23.7, 0.8), INK.oxblood, 0.5),
      ].join('')),
      k.pin(32, 5.4),
    ].join('');
  },

  // Bookends. A matched pair in cast brass, scrolled like the arms of a good chair, holding one fat
  // volume between them as well as they can. It is an unruly book, and one of its leaves has got out.
  bookends: (k) => {
    const end = 'M22.2 52.8L7.4 52.8Q6 52.8 6 51.4Q6 47 9.4 44.6Q12 42.6 12 38.6Q12 35.6 10 33.6Q7.6 31 8.8 27.4Q10.6 22.6 16 22.4Q20.8 22.6 22.2 27Z';
    const curl = 'M17.4 27.8Q17 25.4 14.8 25.6Q12.6 26 12.8 28.4Q13.2 30.4 15.6 30.2M8.6 50.6Q9.2 48.6 11.2 49M14.6 36Q15.6 41 13.4 45.4';
    const mirror = (x: number, y: number): Pt => [64 - x, y];
    const spine = 'M22.2 17.8Q32 15.6 41.8 17.8L42.2 52Q32 54 21.8 52Z';
    return [
      k.part(spine, INK.oxblood),
      k.inlay('M22.4 17.8Q32 15.6 41.6 17.8L41.4 15.8Q32 13.8 22.6 15.8Z', INK.bone, 0.7),
      k.shade('M35.4 16.4Q39 16.8 41.8 17.8L42.2 52Q39 52.8 35.4 53.2Z', 90, 1.2, 0.5),
      k.line('M22.2 22.4Q32 20.6 41.8 22.4M22.2 24Q32 22.2 41.8 24M22.1 40.4Q32 38.6 41.9 40.4M22.1 42Q32 40.2 41.9 42M22 48Q32 46.2 42 48', 0.6, INK.gilt, 0.9),
      k.inlay('M24.6 28.8Q32 27.6 39.4 28.8L39.6 35.6Q32 34.4 24.4 35.6Z', INK.umber, 0.6),
      k.fine(k.line('M26.6 31.2Q32 30.4 37.4 31.2M27.6 33.2Q32 32.4 36.4 33.2', 0.5, INK.gilt, 0.8)),
      k.glint('M24 19.4V50', 0.8),
      k.part(end, INK.brass),
      k.shade('M14.6 36Q15.6 41 13.4 45.4Q16 47.4 22.2 47.6L22.2 30Q17 31.6 14.6 36Z', 70, 1.2, 0.45),
      k.line(curl, 0.6),
      k.glint('M9.4 31.6Q8.6 27.4 11.6 24.6M7 50.6Q7.4 47.4 9.8 45.6', 0.8),
      k.part(via(end, mirror), INK.brass),
      k.shade(via('M6 52.8L22.2 52.8L22.2 47.6Q16 47.4 13.4 45.4Q15.6 41 14.6 36Q17 31.6 22.2 30L22.2 27Q20.8 22.6 16 22.4Q10.6 22.6 8.8 27.4Q7.6 31 10 33.6Q12 35.6 12 38.6Q12 42.6 9.4 44.6Q6 47 6 51.4Z', mirror), 70, 1.2, 0.45),
      k.line(via(curl, mirror), 0.6),
      k.glint('M46.4 23.4Q49 22.6 51 23.6', 0.7),
      // The leaf that got out.
      k.odd(((f) => [
        k.inlay(via('M34.6 13.6L33.8 11Q30.6 8.4 26.4 8.6L27.2 11.4Q31 11.2 34.6 13.6Z', f), INK.vellum, 0.7),
        k.inlay(via('M34.6 13.6L35.4 11Q39 7.6 43.8 6.2L43.2 9.2Q38.8 10 34.6 13.6Z', f), INK.bone, 0.7),
        k.fine(k.line(via('M36.6 10.6Q39.4 8.4 42.6 7.6M36.6 12Q39.4 10 42.6 9M28.4 9.8Q31.2 9.8 33 11.4', f), 0.4, INK.umber, 0.8)),
      ].join(''))(spin(-14, 34.6, 13.6, 3.4, -1.2))),
      k.pin(14.8, 40.6),
    ].join('');
  },

  // The Stage Door. A toy theater for the midwinter play, a gilt proscenium and a red curtain, small
  // enough to stand on a desk. The curtain is down, and under its hem somebody's shoes are waiting.
  backstage: (k) => {
    const frame = 'M10.4 50L10.4 16.4Q10.4 13.4 13.4 13.4L22.6 13.4Q25.6 6.6 32 6.4Q38.4 6.6 41.4 13.4L50.6 13.4Q53.6 13.4 53.6 16.4L53.6 50Z';
    const curtain = 'M17 21L47 21L47 42.6Q32 44 17 42.6Z';
    return [
      k.part(frame, INK.gilt),
      k.shade('M47 13.4L50.6 13.4Q53.6 13.4 53.6 16.4L53.6 50L47 50Z', 90, 1.1, 0.45),
      k.inlay('M12.6 21.4H15V47H12.6ZM49 21.4H51.4V47H49Z', INK.lapis, 0.5),
      k.line('M13 16H51M22.8 14.6Q26 8.6 32 8.4Q38 8.6 41.2 14.6', 0.5, INK.lacquer, 0.6),
      k.fine(k.line('M32 13.2L32 9.4M32 13.2L28.6 10.6M32 13.2L35.4 10.6M32 13.2L26.8 12.4M32 13.2L37.2 12.4', 0.45, INK.lacquer, 0.7)),
      k.glint('M11.4 47V16.6Q11.6 14.4 13.6 14.4H22', 0.8),
      k.part(disc(12.4, 12.2, 1.8) + disc(51.6, 12.2, 1.8), INK.gilt, 0.9),
      k.part('M17 47.6L17 21.4Q17 19.6 18.8 19.6L45.2 19.6Q47 19.6 47 21.4L47 47.6Z', INK.umber, 1),
      k.inlay('M17 41.4H47V47.6H17Z', INK.vellum, 0.7),
      k.line('M17 44.4H47', 0.45, INK.umber, 0.8),
      k.fine(k.line('M21 41.4V44.4M33 41.4V44.4M43 41.4V44.4M18.6 44.4V47.6M27 44.4V47.6M45 44.4V47.6', 0.4, INK.umber, 0.6)),
      // Somebody waiting.
      k.odd(((shoe) => [
        k.part(shoe + via(shoe, (x, y) => [64.8 - x, y]), INK.lacquer, 0.8),
        k.line('M24.8 46.8H31.4M33.4 46.8H40', 0.5, INK.vellum, 0.8),
        k.inlay('M27.6 43.8L29.4 43.4L29.6 44.6L27.8 45ZM37.2 43.8L35.4 43.4L35.2 44.6L37 45Z', INK.gilt, 0.4),
        k.glint('M24.8 45.6Q25.4 44.6 27 44.2M40 45.6Q39.4 44.6 37.8 44.2', 0.6),
      ].join(''))('M31.6 42.6L31.6 47.4L26 47.4Q23.8 47.4 24 46Q24.2 44.6 26.4 44.2Q28.8 43.6 30 42.4Z')),
      k.part(curtain, INK.oxblood, 1),
      k.shade('M20.4 21.4L24 21.4L24 43.2L20.4 42.9ZM27.6 21.4L31.2 21.4L31.2 43.4L27.6 43.4ZM34.8 21.4L38.4 21.4L38.4 43.4L34.8 43.4ZM42 21.4L45.6 21.4L45.6 42.9L42 43.1Z', 90, 1, 0.5),
      k.line('M20.4 26V42.8M24 26V43.2M27.6 26V43.4M31.2 26V43.6M34.8 26V43.6M38.4 26V43.4M42 26V43.2M45.6 26V42.8', 0.45, INK.lacquer, 0.6),
      k.inlay('M17 21L47 21L47 25Q43.2 28 39.6 25Q35.8 28 32 25Q28.2 28 24.4 25Q20.6 28 17 25Z', INK.oxblood, 0.8),
      k.line('M17 25.6Q20.6 28.6 24.4 25.6Q28.2 28.6 32 25.6Q35.8 28.6 39.6 25.6Q43.2 28.6 47 25.6', 0.8, INK.gilt),
      k.glint('M18.4 23Q19.2 25.4 21 26', 0.6),
      k.part('M7.6 49.6L56.4 49.6L58 55.4L6 55.4Z', INK.umber, 1.1),
      k.line('M7.2 52.4H56.8', 0.5, INK.lacquer, 0.6),
      k.glint('M8.6 50.6H50', 0.7),
      k.pin(13.4, 17.4),
    ].join('');
  },

  // The Architect. A model of one arch of the cloister, every stone cut by hand. Its keystone has been
  // taken out and laid at its foot, and the arch has gone on standing anyway.
  architect: (k) => {
    // Each stone, and its back face set off by d to give the model its thickness.
    const p = (r: number, a: number, d: number) => `${n(32 + d + r * Math.cos(a * R))} ${n(31 - d * 0.8 - r * Math.sin(a * R))}`;
    const block = (a: number, b: number, d = 0) => `M${p(11, a, d)}L${p(21, a, d)}A21 21 0 0 1 ${p(21, b, d)}L${p(11, b, d)}A11 11 0 0 0 ${p(11, a, d)}Z`;
    const piers = (d: number) => `M${11.4 + d} ${32 - d * 0.8}h9.2v17h-9.2zM${43.4 + d} ${32 - d * 0.8}h9.2v17h-9.2zM${9.6 + d} ${29.6 - d * 0.8}h12.8v2.8h-12.8zM${41.6 + d} ${29.6 - d * 0.8}h12.8v2.8h-12.8z`;
    const back = block(180, 100, 2) + block(80, 0, 2) + piers(2);
    const stones: string[] = [];
    [180, 160, 140, 120, 80, 60, 40, 20].forEach((a, i) => {
      stones.push(k.part(block(a, a - 20), i % 2 ? INK.vellum : INK.bone, 1.1));
      if (i > 3) stones.push(k.shade(block(a, a - 20), 50, 1.3, 0.35));
    });
    return [
      k.part('M8.6 48H55.4L57.4 50.6H6.6Z', INK.brass, 1),
      k.part('M6.6 50.6H57.4V56H6.6Z', INK.umber, 1.1),
      k.shade('M6.6 50.6H57.4V56H6.6Z', 0, 1, 0.5),
      k.glint('M7.6 51.4H40', 0.6),
      k.part(back, INK.vellum, 1),
      k.shade(back, 50, 1.1, 0.55),
      k.part(piers(0), INK.bone, 1.1),
      k.shade('M43.4 32H52.6V49H43.4Z', 50, 1.3, 0.4),
      k.line('M11.4 37.6H20.6M11.4 43.2H20.6M43.4 37.6H52.6M43.4 43.2H52.6M16 32.4V37.6M14 37.6V43.2M17.6 43.2V49M48 32.4V37.6M46 37.6V43.2M49.6 43.2V49', 0.6, INK.lacquer, 0.7),
      k.glint('M12.4 33.4V48M10.6 30.6H21', 0.7),
      ...stones,
      k.glint(`M${p(19.8, 175, 0)}A19.8 19.8 0 0 1 ${p(19.8, 105, 0)}`, 0.8),
      // The keystone, out.
      k.odd([
        k.part('M42.6 49.4L53.2 49.4L53.2 42L42.6 45.6Z', INK.vellum, 1),
        k.shade('M42.6 49.4L53.2 49.4L53.2 42L42.6 45.6Z', 50, 1.1, 0.55),
        k.part('M40.6 51L51.2 51L51.2 43.6L40.6 47.2Z', INK.bone, 1.1),
        k.glint('M41.6 47.6L50.2 44.6', 0.6),
      ].join('')),
      k.pin(16, 40.4),
    ].join('');
  },

  // The Broken Circle. A ring of bronze links with one link missing. The missing link has turned up in
  // three different schools; in this one it is a monkey in a red coat, holding the two ends together.
  'the-broken-circle': (k) => {
    const face = 'M29.5 28L34.5 28C36.7 28 38.5 29.8 38.5 32C38.5 34.2 36.7 36 34.5 36L29.5 36C27.3 36 25.5 34.2 25.5 32C25.5 29.8 27.3 28 29.5 28ZM29.6 30.4C28.7 30.4 28 31.1 28 32C28 32.9 28.7 33.6 29.6 33.6L34.4 33.6C35.3 33.6 36 32.9 36 32C36 31.1 35.3 30.4 34.4 30.4Z';
    const edge = 'M27 30.2L37 30.2C38 30.2 38.8 31 38.8 32C38.8 33 38 33.8 37 33.8L27 33.8C26 33.8 25.2 33 25.2 32C25.2 31 26 30.2 27 30.2Z';
    const flat: string[] = [];
    const open: string[] = [];
    for (let i = 1; i < 12; i++) {
      const a = -90 + i * 30;
      const f = spin(a + 90, 32, 32, Math.cos(a * R) * 18.5, 2 + Math.sin(a * R) * 18.5);
      const lit = a > 150;
      if (i % 2) {
        open.push(k.part(via(face, f), INK.brass, 1.1), lit ? k.glint(via('M28.8 29.2L35 29.2', f), 0.7) : k.shade(via(face, f), 45, 1.2, 0.5));
      } else {
        flat.push(k.part(via(edge, f), INK.brass, 1), k.line(via('M27.2 32L36.8 32', f), 0.5, INK.lacquer, 0.7), k.tone(via('M27 32.6L37 32.6L36.6 33.6L27.4 33.6Z', f), INK.verdigris, 0.7));
      }
    }
    return [
      ...flat,
      ...open,
      // The missing link.
      k.odd([
        cord(k, 'M33.4 30.6Q38 31.4 38.6 35.6Q39 39.2 36.4 39.2Q34.4 39 35.2 37', 1.9, INK.umber),
        k.part('M29.8 30L28.8 34.6L30.4 34.8L31.4 30.8ZM34.2 30L35.2 34.6L33.6 34.8L32.6 30.8Z', INK.umber, 0.8),
        k.part('M28.2 35.4Q28.2 34.4 29.6 34.4Q30.8 34.6 30.6 35.4Q30 36 28.2 35.4ZM35.8 35.4Q35.8 34.4 34.4 34.4Q33.2 34.6 33.4 35.4Q34 36 35.8 35.4Z', INK.vellum, 0.6),
        k.part('M29.2 24.4Q26.4 21 26.8 16.2L28.6 16Q28.6 20.2 31 23.4ZM34.8 24.4Q37.6 21 37.2 16.2L35.4 16Q35.4 20.2 33 23.4Z', INK.umber, 0.9),
        k.part('M28.8 25.2Q28.6 22.6 32 22.6Q35.4 22.6 35.2 25.2Q35.8 30.2 32 31.2Q28.2 30.2 28.8 25.2Z', INK.oxblood, 1),
        k.shade('M33 22.8Q35.4 23 35.2 25.2Q35.8 30.2 32 31.2Q34.2 28 33 22.8Z', 70, 1, 0.5),
        `<path d="${disc(32, 25.2, 0.55)}${disc(32, 27.8, 0.55)}" fill="${INK.gilt}"/>`,
        k.part(disc(28.9, 19, 1.2) + disc(35.1, 19, 1.2) + disc(32, 19.2, 3.1), INK.umber, 1),
        k.inlay('M29.8 19.6Q29.8 17.4 32 18Q34.2 17.4 34.2 19.6Q34.2 22.2 32 22.4Q29.8 22.2 29.8 19.6Z', INK.vellum, 0.5),
        `<path d="${disc(31.2, 19.6, 0.45)}${disc(32.8, 19.6, 0.45)}" fill="${INK.lacquer}"/>`,
        k.line('M31.3 21.2Q32 21.7 32.7 21.2', 0.4),
        k.inlay('M29.8 16.8L30.2 14.6H33.8L34.2 16.8Q32 16 29.8 16.8Z', INK.oxblood, 0.6),
        k.line('M33.8 14.8Q35.4 15 35.6 16.6', 0.5, INK.gilt),
        k.part(disc(27.6, 15.4, 1.2) + disc(36.4, 15.4, 1.2), INK.vellum, 0.7),
        k.glint('M29.6 17.4Q30.4 16.6 31.4 16.4', 0.5),
      ].join('')),
      k.pin(22.8, 50),
    ].join('');
  },

  // The Living Board. A board of green wood that has put out shoots along its lines and still leans
  // toward the east. Somebody has given it a pot.
  'the-living-board': (k) => {
    const f = spin(13, 33, 26);
    const sq = (h: number) => `M${33 - h} ${26 - h}L${33 + h} ${26 - h}L${33 + h} ${26 + h}L${33 - h} ${26 + h}Z`;
    const board = via(sq(13), f);
    const grid = via(sq(10.4) + sq(6.9) + sq(3.4) + 'M33 15.6L33 22.6M33 29.4L33 36.4M22.6 26L29.6 26M36.4 26L43.4 26', f);
    const stems = 'M27.2 14Q25.6 9 30.4 6.2M35.3 15.9Q35.6 10.6 40.6 8.2M45.5 18.2Q49 16.6 51.6 11.8M43.1 28.3Q48.6 28.8 53.4 24.8';
    return [
      cord(k, stems, 1.7, INK.verdigris),
      k.part(board, INK.vellum),
      k.tone(board, INK.verdigris, 0.22),
      k.fine(k.line(via('M21 18Q30 17.4 45 19M21 31Q32 30 45 32.4M24 37Q34 36.4 44 38', f), 0.4, INK.umber, 0.6)),
      k.line(grid, 0.8, INK.umber),
      k.shade(via('M42 13L46 13L46 39L42 39Z', f), 80, 1.2, 0.4),
      k.glint(via('M20.6 37.6L20.6 14.4Q20.6 13.6 21.4 13.6L44 13.6', f), 0.8),
      cord(k, 'M33.8 22.7Q34.4 20.6 36.4 19.6M29.7 25.2Q29.6 23.2 31.2 22', 1.6, INK.verdigris),
      k.part(leaf(30.4, 6.2, -12, 6.4) + leaf(26.4, 10.6, 205, 5) + leaf(40.6, 8.2, -38, 6.4) + leaf(35.6, 12.2, 190, 4.6) + leaf(51.6, 11.8, -62, 6) + leaf(48.2, 16.4, 10, 4.8) + leaf(53.4, 24.8, -36, 6) + leaf(48.8, 28.4, 40, 4.6) + leaf(36.4, 19.6, -30, 3.6) + leaf(31.2, 22, -50, 3.4), INK.verdigris, 0.8),
      k.fine(k.line('M30.8 6.2L36 5.2M41 8L45 4.8M52 11.6L54.4 6.6M53.8 24.6L58 21.4', 0.4, INK.lacquer, 0.5)),
      // The pot it has been given.
      k.odd([
        k.part('M19.4 41.6L44.6 41.6L42 56.2Q41.8 57.8 40.2 57.8L23.8 57.8Q22.2 57.8 22 56.2Z', INK.oxblood),
        k.shade('M36 41.6L44.6 41.6L42 56.2Q41.8 57.8 40.2 57.8L35 57.8Z', 80, 1.2, 0.5),
        k.glint('M22 43.4L24.2 55.4', 0.8),
        k.part('M17.6 37.4L46.4 37.4Q47.4 37.4 47.4 38.4L47.4 41Q47.4 42 46.4 42L17.6 42Q16.6 42 16.6 41L16.6 38.4Q16.6 37.4 17.6 37.4Z', INK.oxblood, 1.1),
        k.shade('M40 37.4L46.4 37.4Q47.4 37.4 47.4 38.4L47.4 41Q47.4 42 46.4 42L40 42Z', 80, 1.1, 0.5),
        k.glint('M18 38.6H38', 0.7),
      ].join('')),
      k.pin(24.6, 13.4),
    ].join('');
  },
};
