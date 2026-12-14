import type { RelicId } from '../../game/types';
import { INK } from '../palette';
import type { RelicDraw } from './kit';

/**
 * Drawer E: merchants-coin, the-dividend, the-mint, fools-gold, compound-interest, the-silver-purse, the-ashen-coin, penny-pincher, tax-rebate, the-pawnbroker, miser, ransom.
 */

const n = (v: number) => Math.round(v * 10) / 10;
/** A round part as path data: a coin, a ball. `cw` 1 winds it the other way, to cut a hole. */
const disc = (x: number, y: number, r: number, cw = 0) =>
  `M${n(x - r)} ${y}a${r} ${r} 0 1 ${cw} ${n(2 * r)} 0a${r} ${r} 0 1 ${cw} ${n(-2 * r)} 0Z`;
/** An ellipse turned `t` degrees. `cw` 1 winds it the other way, to cut a hole. */
const oval = (x: number, y: number, rx: number, ry: number, t = 0, cw = 0) => {
  const dx = n(rx * Math.cos((t * Math.PI) / 180));
  const dy = n(rx * Math.sin((t * Math.PI) / 180));
  return `M${n(x - dx)} ${n(y - dy)}A${rx} ${ry} ${t} 1 ${cw} ${n(x + dx)} ${n(y + dy)}A${rx} ${ry} ${t} 1 ${cw} ${n(x - dx)} ${n(y - dy)}Z`;
};
/** Points in a little frame of their own at (x, y), turned `t` degrees: for things set down askew. */
const at = (x: number, y: number, t: number) => {
  const c = Math.cos((t * Math.PI) / 180);
  const s = Math.sin((t * Math.PI) / 180);
  return (u: number, v: number) => `${n(x + u * c - v * s)} ${n(y + u * s + v * c)}`;
};
/** A five-pointed star, as cut in a die. */
const star = (x: number, y: number, r: number) => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const q = i % 2 ? r * 0.45 : r;
    d += `${i ? 'L' : 'M'}${n(x + Math.cos(a) * q)} ${n(y + Math.sin(a) * q)}`;
  }
  return `${d}Z`;
};
/** Running stitches along a seam. */
const stitch = (d: string, ink: string = INK.lacquer, w = 0.5) =>
  `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-dasharray="1.1 1" stroke-linecap="round" opacity="0.75"/>`;
/** An ear of wheat standing on (x, y), leaning `t` degrees: its husk, its grain and its whiskers. */
const ear = (x: number, y: number, t: number) => {
  const p = at(x, y, t);
  return {
    husk: `M${p(0, 0)}C${p(-2.1, -2.4)} ${p(-2.3, -7)} ${p(0, -11)}C${p(2.3, -7)} ${p(2.1, -2.4)} ${p(0, 0)}Z`,
    grain: `M${p(-1.5, -3.2)}L${p(0, -2.2)}L${p(1.5, -3.2)}M${p(-1.7, -5.6)}L${p(0, -4.6)}L${p(1.7, -5.6)}M${p(-1.4, -8)}L${p(0, -7)}L${p(1.4, -8)}`,
    awns: `M${p(-0.9, -8.6)}L${p(-2.8, -14)}M${p(0, -11)}L${p(0, -15.2)}M${p(0.9, -8.6)}L${p(2.8, -14)}`,
  };
};

export const DRAWINGS: Partial<Record<RelicId, RelicDraw>> = {
  // The Faithful Obol. A little silver obol, thick and lopsided as they were struck, both faces
  // rubbed blank by thumbs. Someone has wound a string around its edge, which is how it comes back.
  'merchants-coin': (k) => {
    const coin = 'M25.4 18.6 H31.4 C36 18 41 20.6 43.6 25.6 C45.4 29 46 33.4 45.8 37.6 C45.6 43.6 43.6 48.6 40 52.2 C37.6 54.6 34.6 55.8 31.6 55.6 H25.6 C20.4 55.2 16 51.6 13.8 46.6 C12.4 43.4 12 39.6 12.4 35.8 C13 27.4 18.4 19 25.4 18.6 Z';
    const rim = 'M25.4 18.6 C30 18 35 20.6 37.6 25.6 C39.4 29 40 33.4 39.8 37.6 C39.6 43.6 37.6 48.6 34 52.2 C31.6 54.6 28.6 55.8 25.6 55.6';
    const dark = 'M39.8 37.6 C39.6 43.6 37.6 48.6 34 52.2 C31.6 54.6 28.6 55.8 25.6 55.6 C21 55.2 17.2 52.6 15 48.8 C19 51.6 25 52.2 29.6 49.6 C34.4 46.8 37 40.6 36.6 33 C38.6 34 39.8 35.6 39.8 37.6 Z';
    const end = 'M33.6 18.6 C34.4 15 34.6 12 34.2 9.2';
    return [
      k.part(coin, INK.vellum),
      k.tone(coin, INK.lacquer, 0.35),
      k.shade(coin, 90, 1, 0.55),
      k.inlay(`${rim} C20.4 55.2 16 51.6 13.8 46.6 C12.4 43.4 12 39.6 12.4 35.8 C13 27.4 18.4 19 25.4 18.6 Z`, INK.bone, 1),
      k.tone(dark, INK.vellum, 0.9),
      k.shade(dark, 45, 1.5, 0.4),
      k.line(oval(25.9, 37, 11.2, 15.8, 6), 0.6, INK.lacquer, 0.55),
      k.fine(k.line('M19 45.6 C21.4 48.6 25.8 49.4 29.2 47.2 M19.6 31 C22 28.8 25.8 28.8 28.6 31', 0.4, INK.lacquer, 0.35)),
      k.glint('M14 36 C14.4 28.6 18.8 21.8 24.6 20.8', 1.3),
      k.fine(k.glint('M18.4 33.6 C19.2 30 21.4 27.6 24.4 27', 0.6)),
      // Three turns of string in the edge, and the loop for a finger.
      k.odd([
        [1.4, 3, 4.6].map((d) => `<g transform="translate(${d} 0)">${k.line(rim, 1.5)}${k.line(rim, 0.7, INK.oxblood)}</g>`).join(''),
        k.line(`${end}${oval(34, 6.4, 2.4, 2.8, 10)}`, 1.5),
        k.line(`${end}${oval(34, 6.4, 2.4, 2.8, 10)}`, 0.7, INK.oxblood),
        k.fine(k.line('M42.4 26 C43.4 28 43.9 30 44 32', 0.4, INK.bone, 0.7)),
      ].join('')),
      k.pin(18.8, 45.4),
    ].join('');
  },

  // The Piece of Eight. A Spanish dollar scored to be broken into bits, and broken. The bit its
  // owner set aside for later has been given a fork, like the last slice of a cake.
  'the-dividend': (k) => {
    const body = 'M6 29 A20 12 0 0 1 46 29 L46 32.6 A20 12 0 0 1 44.5 37.2 L29 33.4 L33.7 40.1 L33.7 43.7 A20 12 0 0 1 6 32.6 Z';
    const top = 'M26 29 L44.5 33.6 A20 12 0 1 0 33.7 40.1 Z';
    const cut = 'M26 29 L44.5 33.6 L44.5 37.2 L29 33.4 Z';
    const bit = 'M40.3 42.4 A20 12 0 0 1 55.7 42.4 L55.7 46 L48 57.1 L40.3 46 Z';
    const bitTop = 'M48 53.5 L40.3 42.4 A20 12 0 0 1 55.7 42.4 Z';
    const p = at(48, 48.6, 12);
    const fork = `M${p(-2.2, 0)}L${p(-2.2, -4)}C${p(-2.2, -5.4)} ${p(-0.8, -5.8)} ${p(-0.8, -7)}L${p(-0.9, -15)}C${p(-1, -20)} ${p(-1.7, -24)} ${p(-1.7, -26)}C${p(-1.7, -28.4)} ${p(1.7, -28.4)} ${p(1.7, -26)}C${p(1.7, -24)} ${p(1, -20)} ${p(0.9, -15)}L${p(0.8, -7)}C${p(0.8, -5.8)} ${p(2.2, -5.4)} ${p(2.2, -4)}L${p(2.2, 0)}Z`;
    const beads = (d: string) => `<path d="${d}" fill="none" stroke="${INK.lacquer}" stroke-width="0.8" stroke-dasharray="0.1 1.5" stroke-linecap="round" opacity="0.55"/>`;
    return [
      k.part(body, INK.vellum),
      k.shade(body, 90, 0.9, 0.45),
      k.inlay(cut, INK.bone, 0.7),
      k.shade(cut, 15, 1.6, 0.25),
      k.inlay(top, INK.bone, 0.9),
      k.fine(beads('M41.3 32.8 A16.6 10 0 1 0 32.4 38.2')),
      k.line('M26 29 L18.3 40.1 M26 29 L7.5 33.6 M26 29 L7.5 24.4 M26 29 L18.3 17.9 M26 29 L33.7 17.9 M26 29 L44.5 24.4', 0.5, INK.lacquer, 0.55),
      k.glint('M7.6 27 C9.4 22.4 15 19 22 17.6', 1),
      k.glint('M8.4 33.6 C11.6 38 18 40.6 25.4 41.2', 0.7),
      // The bit, set to one side.
      k.part(bit, INK.vellum),
      k.inlay('M40.3 42.4 L48 53.5 L48 57.1 L40.3 46 Z', INK.bone, 0.7),
      k.inlay('M55.7 42.4 L48 53.5 L48 57.1 L55.7 46 Z', INK.vellum, 0.7),
      k.shade('M55.7 42.4 L48 53.5 L48 57.1 L55.7 46 Z', 90, 1, 0.55),
      k.inlay(bitTop, INK.bone, 0.8),
      k.fine(beads('M41.7 44.3 A16.6 10 0 0 1 54.4 44.3')),
      k.odd([
        k.part(fork, INK.bone, 0.9),
        k.tone(`M${p(0.2, -7)}L${p(0.9, -15)}C${p(1, -20)} ${p(1.7, -24)} ${p(1.7, -26)}L${p(0.2, -26)}Z`, INK.vellum, 0.9),
        k.line(`M${p(-1.1, -0.4)}L${p(-1.1, -3.8)}M${p(0, -0.4)}L${p(0, -3.8)}M${p(1.1, -0.4)}L${p(1.1, -3.8)}`, 0.5),
        k.glint(`M${p(-1.2, -9)}L${p(-1.4, -23)}`, 0.5),
        k.line(`M${p(-2.6, 0.3)}L${p(2.6, 0.3)}`, 0.7, INK.lacquer, 0.6),
      ].join('')),
      k.pin(14, 27),
    ].join('');
  },

  // The Mint. An iron coining punch, its head spread by a thousand hammer blows, the three colored
  // stars still sharp on its face. The last thing it struck was a mint leaf.
  'the-mint': (k) => {
    const head = 'M40.6 21.4L41.9 24.4L44.3 27.2L44.4 29.4L45.3 32.3L42.4 31.8L41.3 33.2L38.9 33.1L36 30.5L33.1 28.9L31.2 26L28.7 23L29.6 21.1L28.8 18.5L30.7 17.9L32 16.5L35.1 18.6L37.7 19.3Z';
    const shaft = 'M15 39L30.7 20.8L41.2 31.3L23 47Z';
    const dark = 'M20.6 44.6L38.1 28.1L41.2 31.3L23 47Z';
    const leaf = 'M32 55 C33 49 36 45.6 39.6 45.4 C44.6 45 50 45.4 54 46 C50 49.6 48 55.6 44.2 56.5 C40 57.4 34.4 57 32 55 Z';
    return [
      k.part(head, INK.umber),
      k.shade(head, -45, 1.5, 0.4),
      k.fine(k.line('M30.4 19.6 L33.2 21.4 M33.6 17.6 L35.4 20.4 M43.2 29.6 L40.2 28.6 M41.6 32.4 L39.6 30.2', 0.4, INK.lacquer, 0.7)),
      k.glint('M29.8 22.4 L30.4 20.8 L29.8 19 L31.4 18.6 L32.4 17.6 L35 19.4 L37.6 20.2 L40 22', 0.8),
      k.part(shaft, INK.umber),
      k.tone('M15 39L30.7 20.8L33.9 23.9L17.4 41.4Z', INK.vellum, 0.3),
      k.tone(dark, INK.lacquer, 0.35),
      k.shade(dark, -45, 1, 0.6),
      k.line('M17.8 41.1L33.9 23.9M20.9 44.2L38.1 28.1', 0.6, INK.lacquer, 0.8),
      k.glint('M16.8 39.1L31.2 22.7', 1.1),
      k.part(oval(19, 43, 5.8, 4.4, 45), INK.vellum, 1.1),
      k.shade('M23.1 47.1 A5.8 4.4 45 0 1 14.9 38.9 A5.8 2.4 45 0 0 23.1 47.1 Z', 45, 0.9, 0.5),
      k.inlay(oval(19, 43, 4.4, 3.2, 45), INK.bone, 0.6),
      k.inlay(star(20.1, 45, 1.6), INK.oxblood, 0.4),
      k.inlay(star(17, 41.9, 1.6), INK.lapis, 0.4),
      k.inlay(star(20.3, 41.6, 1.6), INK.verdigris, 0.4),
      k.glint('M14.4 41 C14.4 39.4 15.6 38.2 17.2 37.8', 0.7),
      // The leaf, struck square in the middle.
      k.odd([
        k.part(leaf, INK.verdigris, 1.1),
        k.line('M32 55 L28.4 56.4', 1),
        k.line('M32.6 54.8 C39 51.4 46 48.4 53.2 46.2', 0.6, INK.lacquer, 0.8),
        k.fine(k.line('M36.6 52.8 L35.4 48.8 M36.8 53 L38.4 56.4 M47 48.6 L47.2 45.8 M47.2 48.6 L49 52.2', 0.4, INK.lacquer, 0.6)),
        k.line(oval(43, 51.2, 4.2, 3, -20), 0.6, INK.lacquer, 0.85),
        k.line('M39.4 52.2 C39.4 50 41 48.4 43.4 48.2', 0.5, INK.bone, 0.6),
        k.fine(k.line(`${star(41.6, 50.4, 0.9)}${star(44.4, 50, 0.9)}${star(43.2, 52.6, 0.9)}`, 0.35, INK.lacquer, 0.8)),
        k.glint('M33.6 52.6 C35 49 37.4 46.6 40.4 46', 0.6),
      ].join('')),
      k.pin(27.6, 33),
    ].join('');
  },

  // Fool's Gold. Pyrite, a knot of brassy cubes grown through one another in their slate. Some
  // apprentice tried it with his teeth, the way you try gold, and it bit back: it has kept one.
  'fools-gold': (k) => {
    const right = 'M30 29 L50 20 L50 24.4 A2.9 2.9 0 0 0 45.9 27.2 A2.9 2.9 0 0 0 44.4 31.6 A2.9 2.9 0 0 0 45.9 36 A2.9 2.9 0 0 0 50 38.8 L50 42 L30 51 Z';
    const rock = 'M5 49.6 L6.8 44 L10.6 41.2 L19.6 44.4 L24 45 L30 48.4 L40.4 44.6 L44 44.4 L50 39.6 L54.4 40.8 L57.6 46 L56.6 50.4 L57.8 56 L55.6 57.2 H8 L5.6 55 Z';
    const dark = (d: string, w = 1.1) => [k.part(d, INK.brass, w), k.tone(d, INK.umber, 0.42)].join('');
    return [
      k.part('M10 22 L30 29 L30 51 L10 44 Z', INK.brass),
      k.tone('M18 24.8 L22 26.2 L18 46.8 L14 45.4 Z', INK.gilt, 0.5),
      dark(right, 1.3),
      k.glint('M48.8 21.6 V23.4 M48.8 39.8 V41.6', 0.6),
      k.part('M10 22 L30 13 L50 20 L30 29 Z', INK.gilt),
      k.tone('M16 19.3 L19.6 17.7 L39.6 24.7 L36 26.3 Z', INK.bone, 0.45),
      k.glint('M11.6 21.6 L29.6 13.6', 1.1),
      k.glint('M28.8 30.6 V48.6', 0.9),
      // A second cube, grown out through the first at its own angle.
      dark('M37 20.2 L24.6 22.5 L24.6 12.3 L37 10.1 Z'),
      k.part('M24.6 22.5 L20.6 17.7 L20.6 7.6 L24.6 12.3 Z', INK.brass, 1.1),
      k.part('M37 10.1 L24.6 12.3 L20.6 7.6 L33 5.4 Z', INK.gilt, 1.1),
      k.glint('M21.8 7.4 L32.6 5.6 M23.6 13.4 V20.6', 0.7),
      k.part('M6 37 L13.8 40.4 L13.8 47.4 L6 44 Z', INK.brass, 1.1),
      dark('M13.8 40.4 L21.4 37 L21.4 44 L13.8 47.4 Z'),
      k.part('M6 37 L13.6 33.8 L21.4 37 L13.8 40.4 Z', INK.gilt, 1.1),
      k.glint('M7.4 36.8 L13.4 34.4', 0.8),
      k.part(rock, INK.umber),
      k.tone('M57.6 46 L56.6 50.4 L57.8 56 L55.6 57.2 H24 L44 50.4 Z', INK.lacquer, 0.4),
      k.line('M7.4 50.6 L18 50 L30 52.4 L44 49.6 L56.4 49.4 M8.6 54 L22 53.6 L36 55 L50 53.2 L56 53.4', 0.45, INK.lacquer, 0.6),
      k.glint('M6.4 48.6 L7.8 44.6 L10.6 42.6', 0.7),
      // The tooth, still in the bite.
      k.odd([
        k.inlay('M44.6 27.4C46.2 26.8 48.4 26.8 49.4 28C51.2 28.2 52.6 28.6 53.4 29.4C54 30 53.6 30.8 52.8 30.8C51.8 30.8 51 31.2 50.8 31.6C51 32 51.8 32.4 52.8 32.4C53.6 32.4 54 33.2 53.4 33.8C52.6 34.6 51.2 35 49.4 35.2C48.4 36.4 46.2 36.4 44.6 35.8C43.8 34.2 43.8 29 44.6 27.4Z', INK.bone, 0.9),
        k.line('M49.4 28C48.6 30.2 48.6 33 49.4 35.2', 0.45, INK.lacquer, 0.6),
        k.glint('M45.8 28C47 27.8 48.2 28.2 48.8 28.8', 0.6),
      ].join('')),
      k.pin(16.4, 30.8),
    ].join('');
  },

  // The Patient Purse. A chamois purse from a counting house, drawn tight on its cord, where it has
  // been waiting a long while for the interest to come in. Somebody is taking its temperature.
  'compound-interest': (k) => {
    const body = 'M22.6 23 C14 26 8.4 33.6 8.4 42.6 C8.4 51.4 17.6 57 31 57 C44.4 57 53.6 51.4 53.6 42.6 C53.6 33.6 48 26 39.4 23 Z';
    const frill = 'M23.4 23.6 C21.8 21.2 19.2 18.6 18.4 15.8 C20.6 16.6 21.4 14.4 23.6 15.4 C24.8 13.6 27.2 14.6 28.4 13.6 C29.8 14.6 32.2 13.2 33.4 14.4 C34.8 13.4 37.2 14.6 38.2 15.2 C40.4 14.6 41.4 16.2 43.2 15.8 C42 18.8 39.6 21.2 38.6 23.6 Z';
    const cord = 'M22.2 21.8 C26 24.2 36 24.2 39.8 21.8 L40.4 24.6 C36.4 27.2 25.6 27.2 21.6 24.6 Z';
    const glass = 'M30.5 14.9 L52.5 3.9 C53.6 3.4 54.6 5.6 53.5 6.1 L31.5 17.1 Z';
    let ticks = '';
    for (let s = 9; s <= 20; s += 1.5) ticks += `M${n(31 + 0.894 * s)} ${n(16 - 0.447 * s)}l0.4 0.8`;
    return [
      k.part(body, INK.vellum),
      k.shade('M53.6 42.6 C53.6 51.4 44.4 57 31 57 C24 57 18 55.4 14 52.6 C24 55 38 53.6 45 47 C49.6 42.4 50.6 35.4 48.6 29.6 C51.8 33.2 53.6 37.6 53.6 42.6 Z', 40, 1.5, 0.45),
      k.line('M25 26.6 C21.4 30 18.6 34.4 17.6 39 M28.6 27.4 C27.4 31.4 27 35 27.4 38.4 M33.6 27.4 C35 31 35.6 34.6 35.2 38 M37.4 26.6 C41 29.6 43.6 33 44.6 37', 0.6, INK.umber, 0.75),
      k.fine(stitch('M10.6 47.6 C15 53.6 24 55.8 31 55.8 C38 55.8 47 53.6 51.4 47.6', INK.umber)),
      k.glint('M12 38 C13.6 32.6 17.4 28.4 22 26.2', 1),
      k.part(frill, INK.vellum, 1.1),
      k.shade('M33 14.2 C35 13.6 37.4 14.6 38.2 15.2 C40.4 14.6 41.4 16.2 43.2 15.8 C42 18.8 39.6 21.2 38.6 23.6 H33 Z', 80, 1.4, 0.4),
      k.inlay('M24.6 16.6 C27 15.4 35 15.2 37.6 16.4 C35 18.2 27 18.4 24.6 16.6 Z', INK.lacquer, 0.5),
      k.odd([
        k.tone(glass, INK.bone, 0.4),
        k.line(glass, 0.8),
        k.line('M31.4 16 L45.6 8.9', 1.1, INK.oxblood),
        k.line(ticks, 0.4, INK.lacquer, 0.85),
        k.glint('M32.6 14.8 L52 5.1', 0.7),
      ].join('')),
      k.line('M24.6 16.8 C27.4 18.4 34.6 18.2 37.4 16.6', 0.8),
      k.part(cord, INK.oxblood, 1),
      k.line('M40 24.6 C42.2 28 43.4 31 43 34.4 M40.6 24 C44 26.4 46.2 29 47 32.2', 1.6),
      k.line('M40 24.6 C42.2 28 43.4 31 43 34.4 M40.6 24 C44 26.4 46.2 29 47 32.2', 0.8, INK.oxblood),
      k.inlay('M41.8 34.2 L44.2 34.2 L43.6 37.6 L42.4 37.6 Z M45.8 32.4 L48.2 31.6 L48.6 35 L47.4 35.4 Z', INK.brass, 0.6),
      k.pin(15.6, 44),
    ].join('');
  },

  // The Silver Purse. A little purse netted in silver thread, hung on a chain to be carried to the
  // night office, its clasp as easy as on the first day. Opened at last, it let out a moth.
  'the-silver-purse': (k) => {
    const body = 'M15 22.4 H45 C46.8 30 45.6 37.8 41.2 43.8 C37.8 48.4 33.6 51.4 30 53.8 C26.4 51.4 22.2 48.4 18.8 43.8 C14.4 37.8 13.2 30 15 22.4 Z';
    const chain = 'M28.6 9.6 L15.4 21.4 M31.4 9.6 L44.6 21.4';
    const beads = (d: string) => `<path d="${d}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="0.5"/>`;
    return [
      k.line(chain, 1.8),
      `<path d="${chain}" fill="none" stroke="${INK.bone}" stroke-width="0.9" stroke-dasharray="1.3 0.7"/>`,
      k.part(`${disc(30, 7.4, 3)}${disc(30, 7.4, 1.7, 1)}`, INK.bone, 1),
      k.part(body, INK.bone),
      k.shade(body, 60, 1.8, 0.42),
      k.shade(body, 120, 1.8, 0.42),
      k.tone('M45 24 C46.8 30 45.6 37.8 41.2 43.8 C37.8 48.4 33.6 51.4 30 53.8 C34 49 38 44 39.6 37 C40.6 32.4 40.6 28 39.4 25 Z', INK.lacquer, 0.3),
      k.glint('M16.6 28 C16.4 34 18.2 39.6 21.8 44.4', 1),
      k.part('M15 22.6 C20 20.4 40 20.4 45 22.6 L45 20.8 C40 18.6 20 18.6 15 20.8 Z', INK.bone, 1),
      k.inlay('M15 22.6 C20 20.4 40 20.4 45 22.6 C40 25.4 20 25.4 15 22.6 Z', INK.lacquer, 0.6),
      k.part('M15 22.6 C20 25.4 40 25.4 45 22.6 L45 24.6 C40 27.4 20 27.4 15 24.6 Z', INK.bone, 1),
      k.tone('M15 23.6 C20 26.4 40 26.4 45 23.6 L45 24.6 C40 27.4 20 27.4 15 24.6 Z', INK.vellum, 0.9),
      k.part(`${disc(30, 18.6, 1.6)}${disc(30, 25.6, 1.6)}`, INK.bone, 0.9),
      beads(`${disc(15, 22.6, 1.3)}${disc(45, 22.6, 1.3)}`),
      k.line('M30 53.8 V55.2 L28.2 58.2 M30 55.2 V58.8 M30 55.2 L31.8 58.2', 0.6),
      beads(disc(30, 55, 1)),
      // The moth, making for the lamp.
      k.odd([
        k.fine(`<path d="${disc(24.6, 20.8, 0.4)}${disc(21.6, 18.4, 0.35)}${disc(18.6, 16.4, 0.3)}" fill="${INK.vellum}"/>`),
        k.moves([
          k.inlay('M11.6 10.7C8 9.7 4.7 11.9 5.2 14.1C6.9 15.7 10.6 14.2 12.6 12.4ZM12.6 10.1C13.6 6.5 17.1 4.7 18.8 6.3C19.3 8.5 16.2 11 13.6 11.8Z', INK.vellum, 0.6),
          k.inlay('M12.5 12.2C10.8 13.7 9.5 16.3 10.7 17.2C12.3 16.7 13.3 14.5 13.3 13.2ZM13.5 11.6C15.6 10.9 18.5 11.1 18.7 12.6C17.5 13.7 15.1 13.5 13.9 12.8Z', INK.vellum, 0.5),
          `<path d="${disc(8.3, 12.1, 0.8)}${disc(15.5, 7.9, 0.8)}" fill="${INK.umber}"/>`,
          k.inlay('M11.3 9C12.7 9.4 14.8 13 14.5 14.5C13 14 10.9 10.4 11.3 9Z', INK.umber, 0.5),
          k.line('M11.1 9.3C9.8 8.5 8.4 8.4 7.7 8.8M11.7 9C11.6 7.5 12.2 6.2 12.9 5.8', 0.45),
        ].join(''), 12.8, 11.6),
      ].join('')),
      k.pin(37.4, 38.4),
    ].join('');
  },

  // The Ashen Coin. A bronze coin raked out of an old grate, sooty at the edge, its face burned
  // away. It is still so warm that a salamander has come out of the fire to sleep on it.
  'the-ashen-coin': (k) => {
    const rim = 'M51.5 30 A19.5 19.5 0 0 1 22 46.7 A17 17 0 0 0 47 20 A19.5 19.5 0 0 1 51.5 30 Z';
    const heap = 'M6.4 56.6 C7 52.4 9.6 49.4 13 48.6 C14.6 46.4 17.4 45.4 20 46 C22.4 44.2 25.6 44.6 27.4 45.6 C29.6 43.8 33 43.6 35 45 C37.6 43.2 41.4 43.6 43.2 45.6 C46 45 49 46.2 50.2 48.4 C53.8 48.8 57.4 52 58 56.6 Z';
    const lee = 'M58 56.6 C57.4 52 53.8 48.8 50.2 48.4 C49 46.2 46 45 43.2 45.6 C40 46.4 38.6 49.6 38.6 52.4 C38.6 54.4 39.2 55.6 40 56.6 Z';
    const newt = 'M13.8 17 C14.6 15.4 17.6 15 19.4 15.8 C21.4 16.6 22.4 18.4 24.6 19.2 C28 20.4 31.4 22.6 34 25.6 C36.6 28.6 38.4 32.6 41 36.6 C42.6 39.2 44.6 42.4 45.8 44.8 C43.6 43.2 40.6 40.2 38.4 37.8 C35.8 35 33.4 32.4 30.4 30.2 C27.8 28.4 24.8 27.2 22.6 25.2 C21.2 23.8 20.4 22.8 18.6 22.6 C16.4 22.4 15 21 14.8 19.4 C14.2 19 13.4 18.2 13.8 17 Z';
    const dots = (ds: number[][], ink: string) => `<path d="${ds.map(([x, y]) => disc(x, y, 0.4)).join('')}" fill="${ink}" opacity="0.75"/>`;
    return [
      k.part(disc(32, 30, 19.5), INK.brass),
      k.tone(rim, INK.umber, 0.55),
      k.shade(rim, 45, 1.2, 0.5),
      k.line(disc(32, 30, 16.6), 0.6, INK.lacquer, 0.55),
      k.tone(oval(33, 29, 7.4, 8.6), INK.umber, 0.3),
      k.glint('M13.6 26.4 C14.2 22.6 16 19.4 18.4 17', 1.2),
      k.odd([
        k.line('M23.2 19.6 L25.6 16.4 L28.6 17 M21.8 24.6 L20.4 28 L22.8 29.8 M33.8 26 L36.6 23.4 L35.6 20.4 M31.2 30.8 L28.4 33.4 L25.4 32.6', 1.3),
        k.inlay(newt, INK.lacquer, 0.6),
        k.inlay(`${disc(18.4, 18.4, 1.1)}${disc(25.2, 22.6, 1.2)}${disc(30.4, 26.4, 1.3)}${disc(35.6, 31.4, 1.1)}${disc(40, 37, 0.8)}`, INK.gilt, 0.3),
        k.line('M16.4 20.4 C16.9 21.2 17.8 21.4 18.4 21 M18.6 16.4 C19.4 16.2 20.2 16.6 20.4 17.4', 0.45, INK.bone, 0.85),
      ].join('')),
      k.part(heap, INK.bone),
      k.tone(heap, INK.lacquer, 0.3),
      k.tone(lee, INK.lacquer, 0.25),
      k.shade(lee, 120, 1.4, 0.3),
      k.fine(dots([[15, 52], [24, 49.4], [28, 54.4], [37, 48.4], [47.6, 51], [19.6, 55.4], [11, 54.4], [52.6, 54.8]], INK.lacquer)),
      k.fine(dots([[17.4, 49.6], [25.2, 47.2], [31.6, 46.6], [22, 53.4]], INK.bone)),
      k.inlay('M18.6 50.6 C19 49 21.6 48.6 22.6 49.8 C23.2 50.8 22 52 20.4 51.8 C19.4 51.8 18.6 51.4 18.6 50.6 Z M44 52.6 C44.4 51.4 46.2 51.2 46.6 52.4 C46.8 53.4 44.4 53.8 44 52.6 Z', INK.lacquer, 0.5),
      k.inlay('M29.6 52.8 C30 51 32.8 50.4 33.8 51.8 C34.6 53 33.2 54.6 31.6 54.4 C30.4 54.2 29.6 53.6 29.6 52.8 Z', INK.oxblood, 0.6),
      `<path d="${disc(31.4, 52.4, 0.6)}" fill="${INK.gilt}"/>`,
      k.pin(16.6, 38.6),
    ].join('');
  },

  // The Beggar's Bowl. A friar's bowl of turned beech, worn thin at the rim. It was the one thing
  // he owned, so it was his inkwell too.
  'penny-pincher': (k) => {
    const bowl = 'M6 33 A24 8.6 0 0 1 54 33 C54 44 44 52 30 52 C16 52 6 44 6 33 Z';
    const foot = 'M20.4 50.6 L21.4 55 H38.6 L39.6 50.6 Z';
    const vane = 'M39 29.4 C38.4 24 41.8 15.6 48.6 9.6 C51.6 7 54.6 5.4 57.4 4.8 C56.8 9.4 53.4 15.6 49 21.2 C46.4 24.8 43.2 27.8 40.2 30.2 Z';
    return [
      k.line('M9.6 35.8 C5.6 39.2 5 46.4 8.4 49 C11 51 13.4 47.6 12.4 42.6 C12 40.4 11 38.4 10.4 36.6', 1.6),
      k.line('M9.6 35.8 C5.6 39.2 5 46.4 8.4 49 C11 51 13.4 47.6 12.4 42.6 C12 40.4 11 38.4 10.4 36.6', 0.8, INK.oxblood),
      k.part(foot, INK.vellum, 1.1),
      k.shade(foot, 90, 1.1, 0.55),
      k.part(bowl, INK.vellum),
      k.shade('M54 33 C54 44 44 52 30 52 C38 50 46 45 48.4 37 C49 35 49 33.6 48.6 32.6 Z', 75, 1.3, 0.55),
      k.line('M8.6 38 C12 46 20 50.4 30 50.6 M12.6 38.6 C16.4 44.6 23 47.6 30 47.8 M36 47.6 C41 46.8 45.6 44 48.6 39.6', 0.45, INK.umber, 0.7),
      k.glint('M8.2 36.8 C10 42.6 15 47 21 49', 1),
      k.inlay(oval(30, 33.4, 21.6, 6.8), INK.vellum, 0.8),
      k.shade('M8.4 33.4 A21.6 6.8 0 0 1 51.6 33.4 C46 30.6 38 29.4 30 29.4 C22 29.4 14 30.6 8.4 33.4 Z', 100, 1.3, 0.4),
      k.inlay(oval(30, 35.2, 17, 4.4), INK.lacquer, 0.6),
      k.line('M17 34.4 C21 32.6 27 32 32 32.2', 0.5, INK.bone, 0.6),
      k.glint('M8.6 32.4 C11 28.6 20 26 30 25.8', 0.9),
      k.odd([
        k.line('M34.4 35.8 L39.6 28.6', 2),
        k.line('M35.3 34.4 L39.6 28.6', 1, INK.bone),
        k.inlay(vane, INK.bone, 0.8),
        k.tone('M57.4 4.8 C56.8 9.4 53.4 15.6 49 21.2 C46.4 24.8 43.2 27.8 40.2 30.2 L40 29.4 C45 24 51 15 57.4 4.8 Z', INK.vellum, 0.9),
        k.line('M39.6 29.6 C44 22 50 13 57.2 5', 0.6, INK.lacquer, 0.75),
        k.fine(k.line('M42.4 24.6 L40.2 22.4 M44.6 21.2 L42 18.4 M46.8 18 L44.4 14.4 M49.2 15 L47.6 11 M43.6 25.6 L46 24.6 M46 22.6 L48.8 21 M48.6 19 L51.2 17 M51 15.6 L53.6 13', 0.4, INK.lacquer, 0.6)),
        k.line('M47.4 11.4 L45.4 13.6', 0.7, INK.lacquer, 0.8),
        k.glint('M39.4 27.6 C39.6 22.6 42.6 16.4 47.4 11.6', 0.6),
      ].join('')),
      k.pin(9.8, 34.6),
    ].join('');
  },

  // The Returned Tithe. The tenth sheaf, bound with a twist of its own straw, as the tithe was
  // paid. A harvest mouse is putting one ear back.
  'tax-rebate': (k) => {
    const ring = (r: number, as: number[]) => as.map((a) => ear(n(32 + r * Math.sin((a * Math.PI) / 180)), n(37.6 - r * Math.cos((a * Math.PI) / 180)), a));
    const back = ring(11.6, [-47, -33, -20, -7, 7, 20, 33, 47]);
    const front = ring(14, [-40, -27, -14, 0, 14, 27, 40]);
    const band = 'M22.6 34.4 C28 36.6 36 36.6 41.4 34.4 L42.2 40 C36.2 42.2 27.8 42.2 21.8 40 Z';
    const carried = ear(43.6, 38.4, -27);
    return [
      k.part('M24.4 35.6 L20 26.4 C25 23 39 23 44 26.4 L39.6 35.6 Z', INK.brass, 1),
      k.line([0, 1, 2, 3, 4, 5].map((i) => `M${n(26 + 2.56 * i)} 35.6L${n(22.4 + 3.92 * i)} 24.8`).join(''), 0.5, INK.lacquer, 0.6),
      k.part(back.map((e) => e.husk).join(''), INK.brass, 0.6),
      k.fine(k.line(back.map((e) => e.awns).join(''), 0.4, INK.lacquer, 0.6)),
      k.part(front.map((e) => e.husk).join(''), INK.gilt, 0.7),
      k.line(front.map((e) => e.grain).join(''), 0.4, INK.lacquer, 0.6),
      k.line(front.map((e) => e.awns).join(''), 0.45, INK.lacquer, 0.85),
      k.part('M23.6 40.6 C21 46 17.6 52 15.8 57 H48.2 C46.4 52 43 46 40.4 40.6 Z', INK.brass),
      k.line([0, 1, 2, 3, 4, 5, 6].map((i) => `M${n(24.6 + 2.47 * i)} 41.4L${n(17.4 + 4.87 * i)} 56.8`).join(''), 0.5, INK.lacquer, 0.6),
      k.shade('M32 41.6 H40.4 C43 46 46.4 52 48.2 57 H32 Z', 75, 1.3, 0.45),
      k.fine(`<path d="${[18.4, 23, 27.6, 32.2, 36.8, 41.4, 46].map((x) => oval(x, 56.8, 1.4, 0.7)).join('')}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="0.4"/>`),
      k.part(band, INK.gilt, 1),
      k.shade(band, 60, 1.2, 0.5),
      k.line('M25.6 35.2 L24.6 41 M30 36 L29.2 41.6 M34.4 36 L33.8 41.6 M38.8 35.2 L38.4 41', 0.6, INK.lacquer, 0.7),
      // The mouse, with the ear it is putting back.
      k.odd([
        k.line('M43.6 38.4 L47.6 46.6', 0.8),
        k.inlay(carried.husk, INK.gilt, 0.7),
        k.line(`${carried.grain}${carried.awns}`, 0.4, INK.lacquer, 0.85),
        k.inlay(oval(51.4, 51, 4.8, 6.2, -10), INK.umber, 0.8),
        k.tone(oval(49.2, 51.4, 1.7, 4.4, -10), INK.vellum, 0.9),
        k.inlay('M44 41.4 C45 39.6 47.6 38.4 50.2 38.8 C52.8 39.2 54.2 41.4 53.6 43.6 C53 45.8 50.4 46.6 48.2 45.8 C46.4 45.2 45 43.4 44 41.4 Z', INK.umber, 0.8),
        k.inlay(disc(51.8, 38.8, 2), INK.vellum, 0.7),
        k.line('M49.6 46.6 L46.6 44.2 M50 48 L46.8 46.4 M48.4 56.8 L46.2 57.4 M52 57.2 L50.4 57.8 M55 55.6 C57.8 56.4 58.8 53.8 57.6 52', 0.85),
        `<path d="${disc(48.4, 41.4, 0.7)}" fill="${INK.lacquer}" stroke="${INK.vellum}" stroke-width="0.35"/>`,
      ].join('')),
      k.pin(26, 38.4),
    ].join('');
  },

  // The Pawnbroker. The three gilt balls from over a door in Lombard Street, on their iron bracket.
  // One of them is in pawn, and a boxwood pawn hangs in its place.
  'the-pawnbroker': (k) => {
    const arm = 'M11 7.8 H50.6 C52.4 7.8 53.6 8.6 53.6 9.6 C53.6 10.6 52.4 11.4 50.6 11.4 H11 Z';
    const ball = (x: number, y: number) => {
      const crescent = `M${n(x + 7.4)} ${y}A7.4 7.4 0 0 1 ${n(x - 5.2)} ${n(y + 5.2)}A6.4 6.4 0 0 0 ${n(x + 5.2)} ${n(y - 5.2)}A7.4 7.4 0 0 1 ${n(x + 7.4)} ${y}Z`;
      return [
        k.part(disc(x, y, 7.4), INK.gilt),
        k.tone(crescent, INK.brass, 0.95),
        k.shade(crescent, 45, 0.95, 0.6),
        k.fine(k.line(`M${n(x - 3.6)} ${n(y + 4.6)}A6 6 0 0 0 ${n(x + 4.6)} ${n(y - 3.6)}`, 0.5, INK.bone, 0.45)),
        k.glint(`M${n(x - 5.4)} ${n(y - 1)}A5.6 5.6 0 0 1 ${n(x - 1)} ${n(y - 5.4)}`, 1.2),
        k.line(`M${x} ${n(y - 7.4)}V${n(y - 8.6)}`, 1),
      ].join('');
    };
    const pawn = 'M33 33.4 C35.6 33.4 37.4 35.4 37.4 37.8 C37.4 39.6 36.4 40.8 35.2 41.4 H37.4 C38.2 41.4 38.2 43.2 37.4 43.2 H35.6 C35.6 46.4 37.6 49.6 40 51.6 H40.4 C41.4 51.6 41.4 53.4 40.4 53.4 H40.8 C41.6 53.4 41.6 56.4 40.8 56.4 H25.2 C24.4 56.4 24.4 53.4 25.2 53.4 H25.6 C24.6 53.4 24.6 51.6 25.6 51.6 H26 C28.4 49.6 30.4 46.4 30.4 43.2 H28.6 C27.8 43.2 27.8 41.4 28.6 41.4 H30.8 C29.6 40.8 28.6 39.6 28.6 37.8 C28.6 35.4 30.4 33.4 33 33.4 Z';
    return [
      k.line('M11 22 C13.4 22 15 20.4 14.4 18.8 C13.8 17.4 12 17.6 12.2 19 M11 22 C19 22 26.6 17.6 31.4 11.4', 1.6),
      k.part('M6 5.6 H11 V25 H6 Z', INK.umber, 1.1),
      `<path d="${disc(8.5, 8.6, 0.9)}${disc(8.5, 22, 0.9)}" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="0.4"/>`,
      k.part(arm, INK.umber, 1.1),
      k.glint('M12 8.8 H50', 0.6),
      k.part(disc(55.2, 9.6, 2.2), INK.umber, 1),
      k.line('M18 11.4 V16.6 M48 11.4 V16.6', 1.1),
      ball(18, 25.6),
      ball(48, 25.6),
      k.moves([
        k.line('M33 11.4 V32.6', 1.1),
        k.line(disc(33, 32.4, 1), 0.7),
        k.odd([
          k.part(pawn, INK.vellum, 1.1),
          k.shade('M33 33.4 C35.6 33.4 37.4 35.4 37.4 37.8 C37.4 39.6 36.4 40.8 35.2 41.4 H37.4 V43.2 H35.6 C35.6 46.4 37.6 49.6 40 51.6 H40.8 V56.4 H34.6 V33.4 Z', 80, 1.2, 0.5),
          k.line('M28.6 43.2 H37.4 M25.6 53.4 H40.4', 0.5, INK.lacquer, 0.7),
          k.glint('M29.8 36.4 C30.2 35.2 31 34.6 32 34.4 M29.8 50.4 C31.2 48.4 31.8 46 31.8 44', 0.8),
        ].join('')),
      ].join(''), 33, 11.4),
      k.pin(8.5, 15.4),
    ].join('');
  },

  // The Miser. A frame purse in red velvet, its kiss-lock rubbed bright by fingers that only ever
  // made sure it was shut. Open it, and it is set with a mousetrap, baited with a penny.
  miser: (k) => {
    const back = 'M10.6 30.6 C11.4 22.4 20 15.4 32 15.4 C44 15.4 52.6 22.4 53.4 30.6 C46 34.2 18 34.2 10.6 30.6 Z';
    const body = 'M10.6 30 C7.4 38 7.8 47.6 13.6 53.4 C17.6 57.2 46.4 57.2 50.4 53.4 C56.2 47.6 56.6 38 53.4 30 C46 33.6 18 33.6 10.6 30 Z';
    const backJaw = 'M10.4 31 C10.8 22 19.8 14.2 32 14.2 C44.2 14.2 53.2 22 53.6 31 L51.6 31 C51 23.6 43 16.8 32 16.8 C21 16.8 13 23.6 12.4 31 Z';
    const frontJaw = 'M10.2 30 C18 33.4 46 33.4 53.8 30 L53.6 32.4 C46 35.8 18 35.8 10.4 32.4 Z';
    const bar = 'M22.8 23.6 L22 20.4 H42 L41.2 23.6';
    return [
      k.part(back, INK.verdigris),
      k.shade(back, 100, 1.6, 0.35),
      k.part(backJaw, INK.brass, 1),
      k.glint('M12.6 26.4 C14.6 20.4 22 15.6 30 15.2', 0.7),
      k.part(`${disc(32, 11.8, 2.3)}M31.4 13.8 h1.2 v1 h-1.2 Z`, INK.gilt, 0.9),
      k.glint('M30.6 11 C31 10.2 31.8 10 32.4 10.2', 0.7),
      // The trap, set.
      k.odd([
        k.inlay('M20.4 19.2 H43.6 L47.4 30.6 H16.6 Z', INK.vellum, 0.8),
        k.fine(k.line('M19.4 22 H44.6 M18.4 25.2 H45.6 M17.4 28.4 H46.6', 0.4, INK.umber, 0.5)),
        k.line(bar, 1.7),
        k.line(bar, 0.6, INK.bone, 0.9),
        k.line(`${oval(22.8, 24.2, 1.7, 1.2)}${oval(41.2, 24.2, 1.7, 1.2)}M24.5 24.2 H39.5 M32 20.4 L32.4 25.6`, 0.7),
        k.inlay('M28.4 25.2 H35.6 L36 28.8 H28 Z', INK.vellum, 0.5),
        k.inlay(oval(32, 27, 2.8, 1.3), INK.gilt, 0.6),
        k.glint('M30.2 26.6 C30.8 26.1 31.8 25.9 32.8 26', 0.5),
      ].join('')),
      k.part(body, INK.oxblood),
      k.shade('M53.4 30 C56.6 38 56.2 47.6 50.4 53.4 C46.4 57.2 30 57.2 24 56.4 C38 54 47 46 48.2 36 C48.4 34 48.4 32.6 48 31.6 C50.4 31.2 52 30.8 53.4 30 Z', 30, 1.4, 0.5),
      k.glint('M12.4 36 C11.6 41 12.4 46 15 49.6', 1),
      k.fine(k.line('M16 35.6 C15.4 40 16.4 44.4 19 47.6 M48 35.6 C48.6 40 47.6 44.4 45 47.6', 0.45, INK.lacquer, 0.4)),
      k.part(frontJaw, INK.brass, 1),
      k.glint('M13.4 31.4 C20 33.2 28 33.6 34 33.4', 0.7),
      k.part(`${disc(32, 31.2, 2.3)}M31.4 33 h1.2 v1 h-1.2 Z`, INK.gilt, 0.9),
      k.glint('M30.6 30.4 C31 29.6 31.8 29.4 32.4 29.6', 0.7),
      `<path d="${disc(11.4, 31, 1.3)}${disc(52.6, 31, 1.3)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.6"/>`,
      k.pin(16, 46.4),
    ].join('');
  },

  // The Ransom. A gold ring whose stone has been taken out of its claws. In the empty seat someone
  // has left a note, made of snippets, and it names a price.
  ransom: (k) => {
    const band = `${oval(30, 41, 17, 15.5)}${oval(29, 42.4, 11.6, 10.4, 0, 1)}`;
    const p = at(25.4, 22.6, 14);
    const snip = (u1: number, v1: number, u2: number, v2: number) => `M${p(u1, v1)}L${p(u2, v1 + 0.2)}L${p(u2, v2)}L${p(u1, v2 - 0.1)}Z`;
    const claw = (x: number, lean: number) => `M${x} 22 C${n(x + lean * 0.4)} 20 ${n(x + lean)} 18.4 ${n(x + lean * 0.6)} 16.2`;
    const claws = (d: string) => [k.line(d, 2.2), k.line(d, 1, INK.gilt)].join('');
    return [
      claws(`${claw(27.2, 0.8)}${claw(32.8, -0.8)}`),
      k.part(band, INK.gilt),
      k.tone('M47 41 A17 15.5 0 0 1 18 52 A14 12 0 0 0 44 32 A17 15.5 0 0 1 47 41 Z', INK.brass, 0.9),
      k.shade('M47 41 A17 15.5 0 0 1 18 52 A14 12 0 0 0 44 32 A17 15.5 0 0 1 47 41 Z', 45, 1.2, 0.5),
      k.tone('M17.4 42.4 A11.6 10.4 0 0 1 40.6 42.4 A12 9 0 0 0 17.4 42.4 Z', INK.brass, 0.9),
      k.glint('M14.4 38 C15.6 31 21.4 26.6 28 25.8', 1.3),
      k.part('M25.2 21.6 L26.8 26 H33.2 L34.8 21.6 Z', INK.gilt, 1),
      k.shade('M30 21.6 H34.8 L33.2 26 H30 Z', 90, 1, 0.5),
      k.inlay(oval(30, 21.6, 4.8, 1.4), INK.lacquer, 0.7),
      k.odd([
        k.part(`M${p(0, 0)}L${p(11.6, 0)}L${p(11.6, -16)}L${p(0, -16)}Z`, INK.bone, 0.8),
        k.tone(`M${p(5.8, 0)}L${p(11.6, 0)}L${p(11.6, -16)}L${p(5.8, -16)}Z`, INK.vellum, 0.5),
        k.line(`M${p(5.8, 0)}L${p(5.8, -16)}`, 0.4, INK.lacquer, 0.5),
        k.inlay(`${snip(1, -14.4, 3.4, -12)}${snip(6.6, -14.6, 10.4, -12)}${snip(3, -10.4, 4.6, -8.2)}${snip(8, -10.6, 10.2, -8)}${snip(1.2, -6.6, 3.6, -4)}${snip(7.6, -6.4, 10.4, -4)}`, INK.vellum, 0.35),
        k.inlay(`${snip(4, -14.4, 5.6, -11.8)}${snip(5.6, -10.2, 7.4, -7.8)}${snip(4.4, -6.8, 6.8, -4)}`, INK.umber, 0.35),
        k.inlay(snip(1, -10.4, 2.6, -8), INK.oxblood, 0.35),
        k.fine(k.line(`M${p(1.6, -2)}L${p(9.6, -2)}`, 0.4, INK.lacquer, 0.5)),
      ].join('')),
      claws(`${claw(25.4, -0.9)}${claw(30, 0)}${claw(34.6, 0.9)}`),
      k.glint('M25.9 21.2 C25.5 19.8 25 18.6 24.9 17.4', 0.5),
      k.pin(17.4, 49.4),
    ].join('');
  },
};
