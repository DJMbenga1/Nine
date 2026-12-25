import type { RelicId } from '../../game/types';
import { INK } from '../palette';
import type { RelicDraw } from './kit';

/**
 * Drawer J: chromatic-bridge, monochrome, the-colorless-crown, the-chromatic-funeral, rainbow, painter, the-limners-brush, colorblind, crimson-harvest, blue-moon, the-collectors-eye, the-prodigy.
 */

const n = (v: number) => Math.round(v * 10) / 10;
/** A round part as path data: a pearl, a knob, a lens. `cw` 1 winds it the other way, to cut a hole. */
const disc = (x: number, y: number, r: number, cw = 0) =>
  `M${n(x - r)} ${y}a${r} ${r} 0 1 ${cw} ${n(2 * r)} 0a${r} ${r} 0 1 ${cw} ${n(-2 * r)} 0Z`;
/** An ellipse as path data: a cap, a mouth, a roll's end. */
const oval = (x: number, y: number, rx: number, ry: number) =>
  `M${n(x - rx)} ${y}a${rx} ${ry} 0 1 0 ${n(2 * rx)} 0a${rx} ${ry} 0 1 0 ${n(-2 * rx)} 0Z`;
/** The same outline seen in a looking-glass, for things that come in pairs. Points written as pairs. */
const mirror = (d: string) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_: string, x: string, y: string) => `${n(64 - Number(x))} ${y}`);
/** Path data drawn lying level, then turned about (32, 32) and moved, for the things that lie on a
 *  slant. Absolute M, L, C and Z only, every point written as a pair. */
const turn = (d: string, deg: number, dx = 0, dy = 0) => {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_: string, px: string, py: string) => {
    const x = Number(px) - 32;
    const y = Number(py) - 32;
    return `${n(32 + x * c - y * s + dx)} ${n(32 + x * s + y * c + dy)}`;
  });
};
/** Path data drawn small about (0, 0), then set down at (x, y) and scaled by s. Points as pairs. */
const at = (d: string, x: number, y: number, s: number) =>
  d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_: string, a: string, b: string) => `${n(x + Number(a) * s)} ${n(y + Number(b) * s)}`);
/** Twelve short strokes round a center: the pleats of a rosette, the months round a sky. */
const spokes = (x: number, y: number, r1: number, r2: number) => {
  let d = '';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    d += `M${n(x + Math.cos(a) * r1)} ${n(y + Math.sin(a) * r1)}L${n(x + Math.cos(a) * r2)} ${n(y + Math.sin(a) * r2)}`;
  }
  return d;
};

export const DRAWINGS: Partial<Record<RelicId, RelicDraw>> = {
  // The Painted Span. A humpbacked garden footbridge, painted red from one bank and green from the
  // other. Sound carries across it better than it should, by way of the speaking tube along its side.
  'chromatic-bridge': (k) => {
    const left = 'M9.6 45 C15.6 43 22 27 32 27 V37 C25 37 19 43.5 19 53 H10 Z';
    const right = 'M32 27 C42 27 48.4 43 54.4 45 L54 53 H45 C45 43.5 39 37 32 37 Z';
    const bank = 'M3.6 58 C3.2 55 4.6 52.8 7.8 52 C12 51.2 18 51.4 22.6 52.2 C24 54 24.4 56 24 58 Z';
    const post = 'M8.8 36 L11.2 36 L11.2 46 L8.8 46 Z';
    const knob = 'M10 31.6 C10.8 33 12 33.4 12 34.8 C12 35.8 11 36.2 10 36.2 C9 36.2 8 35.8 8 34.8 C8 33.4 9.2 33 10 31.6 Z';
    const rail = 'M10 38.5 C16 36.5 22 20.5 32 20.5';
    const tube = 'M10 47.6 C16 45.6 22 29.6 32 29.6 C42 29.6 48 45.6 54 47.6';
    const bell = 'M10.6 46.2 L8 45 C6.8 43.6 5 43.2 3.8 44 C3.2 45.8 3.2 49.4 3.8 51.2 C5 52 6.8 51.6 8 50.2 L10.6 49 Z';
    return [
      k.part(bank + mirror(bank), INK.vellum),
      k.shade('M14 51.4 C17 51.3 20 51.6 22.6 52.2 C24 54 24.4 56 24 58 H14 Z M50 51.3 C52.4 51.4 54.4 51.6 56.2 52 C59.4 52.8 60.8 55 60.4 58 H50 Z', 70, 1.5, 0.4),
      k.glint('M4.8 54.6 C5.4 53.2 6.6 52.4 8.4 52.2 M41 54.6 C41.2 53.6 41.6 52.8 42.4 52.4 M33.6 28.2 C37.4 28.6 40 30.6 42.2 33.8', 0.7),
      k.part(left, INK.oxblood),
      k.part(right, INK.verdigris),
      k.shade(right, 50, 1.5, 0.4),
      k.line('M17 53 C17 42.4 23.8 35 32 35 C40.2 35 47 42.4 47 53', 0.6, INK.lacquer, 0.7),
      k.glint('M11.4 43.8 C16.6 41 22.6 29.4 30.4 28.2', 0.9),
      k.line('M14.6 41.1V35 M19.5 35.1V29 M25.2 29.3V23.2 M32 26.8V20.7 M38.8 29.3V23.2 M44.5 35.1V29 M49.4 41.1V35', 0.9),
      k.line(rail + mirror(rail), 2.4),
      k.line(rail, 1.1, INK.oxblood),
      k.line(mirror(rail), 1.1, INK.verdigris),
      k.part(post, INK.oxblood, 1),
      k.part(mirror(post), INK.verdigris, 1),
      k.part(knob + mirror(knob), INK.brass, 0.9),
      k.odd([
        k.line(tube, 2.8),
        k.line(tube, 1.5, INK.brass),
        k.fine(k.line('M11.4 46.6 C17 44.4 22.4 29 30 28.8', 0.4, INK.bone, 0.8)),
        k.part(bell + mirror(bell), INK.brass, 0.9),
        k.inlay(oval(3.8, 47.6, 1, 3.6) + oval(60.2, 47.6, 1, 3.6), INK.lacquer, 0.6),
        k.glint('M5.4 44.6 L9.6 46.4 M54.4 46.4 L58.6 44.6', 0.6),
      ].join('')),
      k.pin(9.4, 55),
    ].join('');
  },

  // Monochrome. A pebble painted one blue, with great patience, many times over: so many times that
  // three of its drips reached the floor and set there, and it now stands on them.
  monochrome: (k) => {
    const body = 'M14.8 30.4 C13.8 23 19.6 16 28.6 15.2 C38 14.4 47.4 17.8 49 25.6 C49.8 29.6 48.4 33 46 35.4 C45 36.6 44 36.4 43.4 35.8 C42.4 37.6 40.6 38.6 39 37.8 C37.6 39.8 35 40.2 33.6 39 C31.8 40.4 29 40.2 27.6 38.6 C25.8 39.4 23.4 38.8 22.4 37.2 C20.4 37.6 18.2 36.6 17.4 35 C15.8 34.4 15 32.6 14.8 30.4 Z';
    const legs = [
      'M17.6 36 C17.6 40.6 16.4 44 15.8 47.4 C15.4 49.8 14 51.4 13.8 53.4 C13.6 55.2 14.4 56.4 15.6 56.4 C16.8 56.4 17.6 55.4 17.4 53.6 C17.2 51.6 17 50 17.4 47.8 C18 44.6 20.6 41 22.4 37.4 Z',
      'M28.4 39 C29.2 42.6 29.8 45.6 29.6 48.6 C29.4 50.8 28.6 52 28.6 53.8 C28.6 55.4 29.6 56.4 30.8 56.4 C32 56.4 33 55.4 32.8 53.8 C32.6 52 31.8 50.8 31.8 48.6 C31.8 45.6 32.6 42.4 33 39.2 Z',
      'M42.2 37 C43.8 40.4 45.2 43.6 45.8 47 C46.2 49.4 46 51 46.4 53.2 C46.8 55.2 48 56.4 49.2 56.2 C50.4 56 50.8 54.8 50.2 53.2 C49.6 51.6 48.8 50 48.4 47.6 C47.8 44 47.4 40 46.8 35.6 Z',
    ];
    const drips = 'M23.8 38.4 C24.4 40.4 23.8 42 24 43.6 C24.2 45 26.4 45 26.6 43.6 C26.8 42 26 40.4 26.6 38.6 Z M36.2 39.4 C36.8 41.6 36.2 43.6 36.4 45.6 C36.6 47.2 38.8 47.2 39 45.6 C39.2 43.6 38.6 41.6 39 39.4 Z';
    return [
      k.odd([
        ...legs.map((d) => k.part(d, INK.lapis, 1.1)),
        k.shade(legs[2], 0, 1.2, 0.5),
        k.glint('M16.8 44.4 C16.4 46.8 15.6 49.4 14.8 51.6 M30.4 44.4 V50 M44.6 42.4 C45.4 44.4 46 46.4 46.4 48.6', 0.6),
      ].join('')),
      k.part(drips, INK.lapis, 1),
      k.part(body, INK.lapis),
      k.shade('M49 25.6 C49.8 29.6 48.4 33 46 35.4 C45 36.6 44 36.4 43.4 35.8 C42.4 37.6 40.6 38.6 39 37.8 C37.6 39.8 35 40.2 33.6 39 C31.8 40.4 29 40.2 27.6 38.6 C25.8 39.4 23.4 38.8 22.4 37.2 C24 36.2 31 36.4 37 35.4 C42 34.4 46.6 30.8 49 25.6 Z', 45, 1.4, 0.5),
      // The tide lines of the coats, one over another.
      k.line('M20.4 32.8 C26 35.4 36.6 35.8 43 32', 0.45, INK.lacquer, 0.5),
      k.fine(k.line('M17 27.8 C17.4 22 23 18 30.2 17.6 C37.6 17.2 44 19.6 46.2 24.6 M18.6 30.4 C18.8 24.8 24 20.6 31 20.4', 0.45, INK.lacquer, 0.35)),
      k.glint('M19 26.4 C19.6 21.6 23.6 18 29 17.4', 1.6),
      k.glint('M32.6 17.4 L35.4 17.6 M24.8 36.6 C26.2 37.4 27.4 37.6 28.4 37.4', 1),
      k.pin(41.4, 22),
    ].join('');
  },

  // The Colorless Crown. One clear prism, which belonged to no house and suited all of them, because
  // its band takes up and lets out on a buckle, and there are spare holes.
  'the-colorless-crown': (k) => {
    const band = 'M10 31 A22 4.5 0 0 0 54 31 V40 A22 4.5 0 0 1 10 40 Z';
    const inside = oval(32, 31, 22, 4.5);
    const tine = (x: number, yb: number, w: number, yt: number) =>
      `M${n(x - w)} ${yb} C${n(x - w)} ${yb - 5} ${n(x - 1)} ${yt + 5} ${x} ${yt} C${n(x + 1)} ${yt + 5} ${n(x + w)} ${yb - 5} ${n(x + w)} ${yb} Z`;
    const back = tine(24, 29, 3.4, 12) + tine(40, 29, 3.4, 12);
    const front = [tine(12.6, 35, 2.8, 20), tine(21.6, 37, 3.6, 16.4), tine(42.4, 37, 3.6, 16.4), tine(51.4, 35, 2.8, 20)];
    const prism = 'M32 13 L35.4 17.6 L35.4 38.4 L32 42.6 L28.6 38.4 L28.6 17.6 Z';
    const pearls = [[24, 10.6], [40, 10.6], [12.6, 18.6], [21.6, 15], [42.4, 15], [51.4, 18.6]];
    return [
      k.part(back, INK.brass, 1),
      k.shade(back, 30, 1.1, 0.6),
      k.part(inside, INK.brass, 1),
      k.shade(inside, 0, 1.1, 0.75),
      k.part(front.join(''), INK.brass, 1.1),
      k.shade(front[2] + front[3], 70, 1.3, 0.5),
      k.inlay(pearls.map(([x, y]) => disc(x, y, 1.4)).join(''), INK.bone, 0.6),
      k.part(band, INK.brass),
      k.shade('M36 35.4 C43 35 49 34 54 31 L54 40 C49 43 43 44.2 36 44.4 Z', 80, 1.4, 0.5),
      k.line('M10.6 33.6 A22 4.5 0 0 0 53.4 33.6 M10.6 37.6 A22 4.5 0 0 0 53.4 37.6', 0.5, INK.lacquer, 0.6),
      k.glint('M11.6 35.8 C14 38.2 20 39.6 26 40', 0.9),
      k.part('M32 10.6 L37.2 16.6 L37.2 39.6 L32 45 L26.8 39.6 L26.8 16.6 Z', INK.gilt, 1),
      k.tone(prism, INK.lacquer, 0.6),
      k.tone(prism, INK.bone, 0.3),
      k.line('M32 13 V42.6 M28.6 17.6 L32 20.4 L35.4 17.6 M28.6 38.4 L32 35.6 L35.4 38.4', 0.5, INK.bone, 0.8),
      k.line(prism, 0.9),
      k.glint('M29.8 19.6 V36', 1.2),
      k.glint('M33.6 15.6 L34.6 17 M34 22 V33 M11.4 33 L12.4 22.6 M19.6 34.6 C19.8 27 20.6 21 21.4 17.8', 0.7),
      k.odd([
        k.inlay('M49.8 33.6 C51.6 33 53.2 32.2 54 31 L54 40 C53.2 41.2 51.6 42 49.8 42.6 Z', INK.umber, 0.8),
        k.part('M48.6 36.4 C53 36.8 57.4 39 59.6 42.8 C60.8 45 60 47.4 58 47.2 C56.6 47 56 45.8 55.4 44.6 C53.8 42 51.4 40.8 48.6 40.6 Z', INK.umber, 1),
        `<path d="${disc(52.6, 38.9, 0.7)}${disc(55.3, 40.9, 0.7)}${disc(57.6, 43.8, 0.7)}" fill="${INK.lacquer}"/>`,
        k.inlay('M41.4 34.8 L49.8 33.6 V43 L41.4 44.4 Z M42.8 36 V42.8 L48.4 42 V35.2 Z', INK.brass, 0.9),
        k.line('M42.8 39.4 L49.6 38.6', 1),
        k.glint('M42.2 35.8 V43', 0.6),
      ].join('')),
      k.pin(16.4, 39.4),
    ].join('');
  },

  // The Chromatic Funeral. A white urn banded in all three colors, dressed for the occasion as a mute,
  // in the tall hat and long crape weeper the undertaker's men wore behind the hearse.
  'the-chromatic-funeral': (k) => {
    const foot = 'M23 57.8 C23 56 25 55 27.6 54.6 L28.6 52.6 H35.4 L36.4 54.6 C39 55 41 56 41 57.8 Z';
    const body = 'M28.6 52.6 C22 50.6 17.4 45 17.6 38.4 C17.8 33.2 21 29.4 25.4 28 L26.4 25.6 H37.6 L38.6 28 C43 29.4 46.2 33.2 46.4 38.4 C46.6 45 42 50.6 35.4 52.6 Z';
    const handle = 'M25 30 C19.6 30.6 15.4 28.6 15.2 25 C15 22.2 17.6 20.6 20.4 21.4 C22.4 22 23.4 23.4 25.8 23.6 L25.8 25.4 C23 25.4 21.6 23.8 20 23.4 C18.4 23 17.2 24 17.2 25.2 C17.2 27.4 20.4 28.6 25 28.2 Z';
    const bands: [string, string][] = [
      ['M18.9 33.4 C26 35.6 38 35.6 45.1 33.4 L45.9 36.6 C38.4 38.8 25.6 38.8 18.1 36.6 Z', INK.oxblood],
      ['M17.6 38.6 C25 40.8 39 40.8 46.4 38.6 L46.2 41.8 C38.8 44 25.2 44 17.8 41.8 Z', INK.lapis],
      ['M18.6 43.8 C25.4 46 38.6 46 45.4 43.8 L44.2 46.8 C37.8 48.8 26.2 48.8 19.8 46.8 Z', INK.verdigris],
    ];
    return [
      k.part(handle + mirror(handle), INK.bone, 1.1),
      k.shade(mirror(handle), 60, 1.2, 0.5),
      k.part(foot, INK.bone, 1.1),
      k.shade('M32 52.6 H35.4 L36.4 54.6 C39 55 41 56 41 57.8 H32 Z', 70, 1.3, 0.45),
      k.part(body, INK.bone),
      ...bands.map(([d, ink]) => k.inlay(d, ink, 0.7)),
      k.shade('M38.6 28 C43 29.4 46.2 33.2 46.4 38.4 C46.6 45 42 50.6 35.4 52.6 L35 52.6 C39.8 47 41.4 40 40.6 33.6 C40.2 31 39.4 29.4 38.6 28 Z', 60, 1.3, 0.5),
      k.glint('M20 41.6 C19.4 36.6 21 32.4 24.4 30', 1.2),
      k.part('M25.6 25.8 C25.6 24.2 26.8 23 28.4 23 H35.6 C37.2 23 38.4 24.2 38.4 25.8 Z', INK.bone, 1),
      k.part('M27 23 C27 20 29.2 18 32 18 C34.8 18 37 20 37 23 Z', INK.bone, 1.1),
      k.shade('M33 18.2 C35.2 18.8 37 20.4 37 23 H33.6 Z', 70, 1.2, 0.5),
      k.odd(k.moves([
        k.part('M36.6 12.8 C42 12.2 47.6 13.6 50.6 17.6 C52.6 20.4 53 24.6 53.2 28.6 C53.4 32 54.4 35.4 56.2 37.6 L53.4 37.8 L52.6 40.6 C50.8 37.6 50.2 34 50.2 30.4 C50.2 26.4 49.8 22.8 48 20.2 C45.6 16.8 41.6 15.6 37 16.2 Z', INK.lacquer, 1),
        k.part(oval(32, 17.6, 7.4, 2), INK.lacquer, 1),
        k.part('M27.6 17.4 L26.8 7.6 A5.2 1.6 0 0 1 37.2 7.6 L36.4 17.4 A4.4 1.2 0 0 1 27.6 17.4 Z', INK.lacquer, 1),
        k.inlay('M27.4 14.6 A4.6 1.2 0 0 0 36.6 14.6 L36.8 12.6 A4.8 1.2 0 0 1 27.2 12.6 Z', INK.umber, 0.6),
        k.glint('M28.4 12 L28 8 M27 18 C28.6 18.6 30 18.8 31.4 18.8 M49 19.4 C50.4 21.6 51 24.4 51.2 27.4', 0.7),
      ].join(''), 25, 17.6)),
      k.pin(17.6, 26.4),
    ].join('');
  },

  // The Rainbow. A drop of cut glass from a chandelier, the kind that throws colors round a room of a
  // morning. A white thread goes in at the top, and every color it was made of comes out of the point.
  rainbow: (k) => {
    const T = (d: string) => turn(d, 38, 1, 1);
    const drop = T('M6.4 30.4 C6.8 28.8 8.8 27.8 10.6 27.4 C14.6 26 18.2 23.8 21.4 23.2 C29.2 24.6 39.6 29.2 47.6 32 C39.6 34.8 29.2 39.4 21.4 40.8 C18.2 40.2 14.6 38 10.6 36.6 C8.8 36.2 6.8 35.2 6.4 33.6 C6.2 32.6 6.2 31.4 6.4 30.4 Z');
    const thread = T('M-2.4 29.4 C1 30.2 5 31.2 9 32');
    const threads: [string, string][] = [
      ['M47.6 32 C51 30.2 54.6 28.6 58.1 27.3', INK.oxblood],
      ['M47.6 32 C51.4 31 55.2 30.4 59 30.4', INK.gilt],
      ['M47.6 32 C51.4 32.6 55.2 33.2 59 33.6', INK.verdigris],
      ['M47.6 32 C51 33.4 54.6 35.2 58.1 36.7', INK.lapis],
    ];
    return [
      k.part(drop, k.finish(INK.umber, 'glass'), 1.2),
      k.tone(drop, INK.bone, 0.2),
      k.tone(T('M10.6 27.4 L13 30 L21.4 26.6 L21.4 23.2 C18.2 23.8 14.6 26 10.6 27.4 Z'), INK.bone, 0.3),
      k.tone(T('M13 34 L21.4 37.4 L36 32 Z'), INK.lacquer, 0.4),
      k.line(T('M13 30 L21.4 26.6 L36 32 L21.4 37.4 L13 34 Z M13 30 L10.6 27.4 M21.4 26.6 L21.4 23.2 M36 32 L47.6 32 M21.4 37.4 L21.4 40.8 M13 34 L10.6 36.6 M13 30 L6.4 32 L13 34'), 0.5, INK.bone, 0.7),
      `<path d="${disc(14.9, 18.8, 0.8)}" fill="${INK.lacquer}"/>`,
      k.line(thread, 1.7),
      k.line(thread, 0.8, INK.bone),
      k.glint(T('M8 29.4 C10 28 13.6 26.8 17.4 25'), 1.3),
      k.glint(T('M23.6 24.4 C29 26 35 28.4 40 30.4'), 0.6),
      k.odd(k.moves(threads.map(([d, ink]) => k.line(T(d), 2.2) + k.line(T(d), 1.2, ink)).join(''), 45.3, 42.6)),
      k.pin(25.4, 31.4),
    ].join('');
  },

  // The Painter. A fat round brush from a painter's workroom, with paint still on it, as there always
  // is. There was enough left over for a portrait of itself, frame and all.
  painter: (k) => {
    const T = (d: string) => turn(d, -45);
    const bristles = T('M19.6 27.6 C15.6 26.6 11 27.6 7.6 29.8 C5.8 31 4.2 31.8 3.4 32 C4.2 32.2 5.8 33 7.6 34.2 C11 36.4 15.6 37.4 19.6 36.4 Z');
    const paint = T('M11.4 28.4 C9.6 28.8 8.4 29.4 7.6 29.8 C5.8 31 4.2 31.8 3.4 32 C4.2 32.2 5.8 33 7.6 34.2 C8.4 34.6 9.6 35.2 11.4 35.6 C12.4 33.6 12.6 30.4 11.4 28.4 Z');
    return [
      k.part(T('M31.2 28.6 C36 28 40 27.8 44 28.4 C50 29.2 56 30.6 59.6 31.2 C60.8 31.4 60.8 32.6 59.6 32.8 C56 33.4 50 34.8 44 35.6 C40 36.2 36 36 31.2 35.4 Z'), INK.verdigris, 1.2),
      k.shade(T('M31.2 32 L60.8 32 C60.6 32.4 60.2 32.7 59.6 32.8 C56 33.4 50 34.8 44 35.6 C40 36.2 36 36 31.2 35.4 Z'), 0, 1.2, 0.55),
      k.glint(T('M33 29.6 C40 29 48 29.8 56 31'), 0.8),
      `<path d="${disc(49.8, 14.2, 0.8)}" fill="${INK.lacquer}"/>`,
      k.part(T('M18.8 27 L30.6 27.8 C31.2 27.8 31.4 28.2 31.4 28.6 L31.4 35.4 C31.4 35.8 31.2 36.2 30.6 36.2 L18.8 37 C18.2 37 18 36.6 18 36.2 L18 27.8 C18 27.4 18.2 27 18.8 27 Z'), INK.brass, 1.1),
      k.shade(T('M18 32 L31.4 32 L31.4 35.4 C31.4 35.8 31.2 36.2 30.6 36.2 L18.8 37 C18.2 37 18 36.6 18 36.2 Z'), 0, 1.1, 0.55),
      k.line(T('M27.6 27.7 L27.6 36.3 M29.2 27.8 L29.2 36.2'), 0.5, INK.lacquer, 0.8),
      k.glint(T('M19.6 28.6 L26.4 28.8'), 0.9),
      k.part(bristles, INK.vellum, 1.1),
      k.fine(k.line(T('M18.6 29.4 C15 29 11.6 29.8 9 31 M18.6 32 C15 32 12 32 9.6 32 M18.6 34.6 C15 35 11.6 34.2 9 33'), 0.4, INK.umber, 0.7)),
      k.inlay(paint, INK.oxblood, 0.8),
      k.glint(T('M6.6 31 C8 30.2 9.6 29.6 11 29.2'), 0.6),
      // The portrait, painted straight on to the velvet, frame and all.
      k.odd([
        k.line('M38.6 35.6 L56.4 35 M56.6 35.2 L57 56.6 M56.8 56.8 L38.2 57 M38.4 56.8 L38.6 35.4', 1.4, INK.oxblood, 0.9),
        k.tone('M41 52.8 C41.4 50.7 42.1 49 43.3 47.8 L46 50.5 C44.8 51.7 43.1 52.4 41 52.8 Z M44 47.6 L46.2 49.8 L48.2 47.9 L46 45.6 Z', INK.oxblood, 1),
        k.line('M48.4 45.4 L53.7 40.1', 2, INK.oxblood),
      ].join('')),
      k.pin(49.8, 14.2),
    ].join('');
  },

  // The Limner's Brush. An illuminator's pencil in a goose quill bound with red thread, resting in a
  // mussel shell of shell gold. It painted seventy-eight cards in five years, with a single hair.
  'the-limners-brush': (k) => {
    const T = (d: string) => turn(d, -28, 4, 3);
    const shell = 'M7.4 51.6 C9.4 47.6 13.6 43.6 20 41 C24 39.4 28 38.6 31.4 37.2 C36.4 35.2 43.4 35 47.8 37 C51.8 38.8 52.6 42.4 50.2 45.4 C47 49.4 39.6 52.6 31 54.4 C22.4 56.2 14 55.8 10 53.8 C8.8 53.2 7.8 52.4 7.4 51.6 Z';
    const nacre = 'M11.4 51.2 C13.4 48 17 45 21.8 43 C25.6 41.4 29.4 40.6 32.6 39.4 C37 37.8 42.6 37.6 46 39 C48.8 40.2 49.2 42.4 47.4 44.6 C44.6 47.8 38.4 50.4 31 51.8 C23.6 53.2 16.6 53.2 13.2 52.4 C12.2 52.2 11.4 51.8 11.4 51.2 Z';
    const hair = 'M21.4 42.8 C17.6 44.2 13.6 43.8 11.8 40.6 C10.2 37.8 12.6 35.4 11.6 32.4 C10.8 30.2 12.4 28.6 14.4 28.2';
    const quill = T('M15.6 31.1 C20 30.6 26 30.2 32 30.2 L32 33.8 C26 33.8 20 33.4 15.6 32.9 C15.2 32.6 15.2 31.4 15.6 31.1 Z');
    return [
      k.part(shell, INK.lapis),
      k.shade('M50.2 45.4 C47 49.4 39.6 52.6 31 54.4 C22.4 56.2 14 55.8 10 53.8 C8.8 53.2 7.8 52.4 7.4 51.6 L11.4 51.2 C11.4 51.8 12.2 52.2 13.2 52.4 C16.6 53.2 23.6 53.2 31 51.8 C38.4 50.4 44.6 47.8 47.4 44.6 Z', 30, 1.1, 0.6),
      k.fine(k.line('M13.4 54 C20.4 54.6 27 54.2 33 53.2 C39.6 51.8 45.4 49.2 48.8 46.2 M33 37.4 C37.6 36 43 35.8 46.4 37.2', 0.4, INK.bone, 0.4)),
      k.inlay(nacre, INK.bone, 0.8),
      k.tone(nacre, INK.lapis, 0.2),
      k.inlay('M17.6 50.4 C20.6 47.8 27 46 33.6 45.6 C38.6 45.4 42.4 46 43 47 C40.8 48.8 36.2 50.2 30.6 50.8 C25.4 51.4 20 51.4 17.6 50.4 Z', INK.gilt, 0.6),
      k.fine(k.line('M21 49.8 C25 48.6 30 48 35 48.2 M21.4 51 C25 51 28.6 50.6 32 50', 0.4, INK.brass, 0.9)),
      k.glint('M14.2 48 C16.6 45.4 20.4 43.4 25 42.2', 0.9),
      k.part(T('M30.6 30.6 C38 30.4 46 30.6 54.6 31 C55.8 31.1 55.8 32.9 54.6 33 C46 33.4 38 33.6 30.6 33.4 Z'), INK.umber, 1),
      k.glint(T('M34 31 L53 31.4'), 0.5),
      k.part(quill, INK.vellum, 0.9),
      k.tone(quill, INK.bone, 0.5),
      k.glint(T('M20 30.9 L30.6 30.6'), 0.6),
      k.inlay(T('M16.4 31 L20.6 30.7 L20.6 33.3 L16.4 33 Z'), INK.oxblood, 0.5),
      k.fine(k.line(T('M17.6 30.9 L17.6 33.1 M19.2 30.8 L19.2 33.2'), 0.4, INK.lacquer, 0.6)),
      k.odd([
        k.line(hair, 1.4),
        k.line(hair, 0.6, INK.vellum),
        k.inlay(disc(14.4, 28.2, 1.4), INK.gilt, 0.6),
        k.glint('M13.8 27.6 L14.2 27.3', 0.5),
      ].join('')),
      k.pin(40, 42.2),
    ].join('');
  },

  // The Veil of Isis. A marble lady veiled from head to foot, as the goddess at Sais was said to be,
  // whose veil no mortal has lifted. To be quite certain of it, someone has padlocked the hem.
  colorblind: (k) => {
    const veil = 'M32 6.6 C36.4 6.6 38.8 10 38.6 14 C38.4 16.6 37.4 18.4 36 19.4 C39.4 20.4 42.4 22.8 43.4 26.8 C44.6 31.6 44.6 37 46 41.6 C46.8 44.2 48 46.4 48.6 47.6 H15.4 C16 46.4 17.2 44.2 18 41.6 C19.4 37 19.4 31.6 20.6 26.8 C21.6 22.8 24.6 20.4 28 19.4 C26.6 18.4 25.6 16.6 25.4 14 C25.2 10 27.6 6.6 32 6.6 Z';
    const plinth = 'M14 50.6 H50 L51 58 H13 Z';
    return [
      k.part(plinth, INK.umber),
      k.shade(plinth, 0, 1.3, 0.55),
      k.part('M11.8 47.4 H52.2 V50.8 H11.8 Z', INK.umber, 1.1),
      k.glint('M13 48.4 H40', 0.8),
      k.part(veil, INK.bone),
      k.shade('M36 19.4 C39.4 20.4 42.4 22.8 43.4 26.8 C44.6 31.6 44.6 37 46 41.6 C46.8 44.2 48 46.4 48.6 47.6 H38.6 C37.2 40 36.6 30 35 21 Z', 70, 1.5, 0.45),
      k.shade('M32.6 6.7 C36.4 6.8 38.8 10 38.6 14 C38.4 16.6 37.4 18.4 36 19.4 C35 15 34.6 10 32.6 6.7 Z', 70, 1.3, 0.45),
      k.line('M28.4 19.8 C25.6 25 23.6 33 21.6 41 C20.8 44 19.8 46 19 47.4 M35.6 19.8 C38.4 26 40 34 42.2 41.4 C43 44 43.8 46 44.6 47.4 M31.4 21 C30.6 30 31 39 30 47.4 M25.4 30.6 C29 33.4 35 33.4 38.6 30.6', 0.6, INK.lacquer, 0.6),
      k.fine(k.line('M29.4 8 C27.6 11 27.4 15 28.6 18.6 M24.6 39.6 C25 42.6 24.6 45 24 47.4 M36.4 38 C37.4 41.6 38 44.6 38.4 47.4', 0.45, INK.lacquer, 0.45)),
      k.glint('M27 12.4 C27.2 9.8 28.8 7.8 31 7.4', 1.1),
      k.glint('M21.6 26 C22.8 23.2 25 21.2 27.6 20.2', 0.9),
      k.odd([
        k.inlay(disc(32, 45.4, 1.1), INK.brass, 0.6),
        k.line('M30.4 48 V45.2 C30.4 42.8 33.6 42.8 33.6 45.2 V48', 1.7),
        k.line('M30.4 48 V45.2 C30.4 42.8 33.6 42.8 33.6 45.2 V48', 0.7, INK.brass),
        k.part('M28.8 48.6 C28.8 47.8 29.4 47.4 30.2 47.4 H33.8 C34.6 47.4 35.2 47.8 35.2 48.6 V52.6 C35.2 53.6 34.4 54.2 33.4 54.2 H30.6 C29.6 54.2 28.8 53.6 28.8 52.6 Z', INK.brass, 1),
        k.shade('M32.6 47.4 H35.2 V54.2 H32.6 Z', 90, 0.9, 0.5),
        `<path d="${disc(32, 50, 0.7)}M31.6 50.2 H32.4 L32.6 52.2 H31.4 Z" fill="${INK.lacquer}"/>`,
        k.glint('M29.8 48.8 V52.4', 0.6),
      ].join('')),
      k.pin(19.4, 54.2),
    ].join('');
  },

  // Crimson Harvest. A twig from the orchard that bears three garnets each autumn, cut with them still
  // on it. One of them has a worm in it, which has been making its way through since the spring.
  'crimson-harvest': (k) => {
    const twig = 'M6.4 15.6 C14 13.6 24 13.4 33 15 C40 16.2 48 17.4 56.8 16.4 C57.6 16.4 57.8 17.6 57 17.8 C48 19.6 40 19 32.6 17.8 C24 16.4 14 16.6 7.2 18.8 Z';
    // A briolette: three meridians, and a zigzag girdle round the belly.
    const garnet = (x: number, y: number, s: number, top: number) => {
      const g = (d: string) => at(d, x, y, s);
      const stalk = `M${n(x - 0.6)} ${top} C${n(x - 1.2)} ${n((top + y) / 2)} ${n(x + 0.4)} ${n(y - 2)} ${x} ${n(y + 0.6)}`;
      return [
        k.line(stalk, 1.7) + k.line(stalk, 0.7, INK.vellum),
        k.part(g('M0 0 C2 1 3 4 4.6 7 C6.6 10.6 5.4 15 0 15.4 C-5.4 15 -6.6 10.6 -4.6 7 C-3 4 -2 1 0 0 Z'), INK.oxblood, 1.1),
        k.shade(g('M0 0 C2 1 3 4 4.6 7 C6.6 10.6 5.4 15 0 15.4 Z'), 60, 1.2, 0.45),
        k.fine(k.line(g('M0 0 L0 15.4 M0 0 C-3 5 -3.6 11 -1.8 15.2 M0 0 C3 5 3.6 11 1.8 15.2 M-5.6 9.6 L-3.4 8 L-1.6 10.2 L0 8.4 L1.6 10.2 L3.4 8 L5.6 9.6'), 0.5, INK.lacquer, 0.7)),
        k.glint(g('M-4 10.4 C-4.2 8 -3 5.4 -1.4 3.4'), 1),
        k.fine(k.glint(g('M1.2 11 L2 13'), 0.6)),
      ].join('');
    };
    return [
      k.part(twig, INK.umber, 1.1),
      k.shade(twig, 10, 1.1, 0.6),
      k.part('M39.6 17.6 C41.6 14 44 11.4 47 9.6 L47.6 10.4 C45 12.4 43 15 41.6 18 Z', INK.umber, 0.9),
      k.inlay('M6.4 15.6 C5.6 16.4 6.2 18.4 7.2 18.8 C7.8 18 7.6 16.2 6.4 15.6 Z', INK.vellum, 0.6),
      k.part('M23 15 C24.4 10.6 28.4 7.6 33.6 7.6 C32.6 11.6 28.4 14.6 23 15 Z', INK.verdigris, 1),
      k.line('M23.4 14.6 C26.4 12.4 29.4 10.4 32.6 8.4', 0.45, INK.lacquer, 0.7),
      k.part('M47 9.6 C49.4 6 53.6 4.6 57.6 5.6 C55.6 9 51.4 10.8 47 9.6 Z', INK.verdigris, 1),
      k.line('M47.6 9.4 C50.6 8.2 53.6 7 56.6 6', 0.45, INK.lacquer, 0.7),
      k.moves(garnet(31, 33, 1.22, 17.4), 30.4, 17.4),
      garnet(20.6, 25, 1.32, 16.8),
      garnet(39, 24.4, 1.1, 18.6),
      k.odd([
        k.inlay(oval(14.9, 38.3, 0.9, 1.2), INK.lacquer, 0.4),
        k.inlay('M14.9 37.5 C12.3 36.3 9.9 37.7 9.9 40.3 C9.9 41.9 11.3 42.7 12.5 41.9 C11.9 40.7 12.3 39.3 13.7 39.3 C14.5 39.3 14.9 39.7 15.3 40.1 Z', INK.bone, 0.6),
        k.fine(k.line('M12.3 37.5 L12.5 38.7 M10.9 38.7 L11.9 39.5 M13.9 37.7 L13.7 38.9', 0.35, INK.lacquer, 0.6)),
      ].join('')),
      k.pin(10.6, 16.2),
    ].join('');
  },

  // Blue Moon. A star chart on a roll, with a table of the year's full moons down one side. Someone
  // has inked a second full moon into one month, and inked it in blue, and too wet.
  'blue-moon': (k) => {
    const sheet = 'M9.4 15.6 L49.6 14.6 L50.6 46.8 L10.4 47.8 Z';
    const roll = 'M48.8 13.6 C48.8 12.4 54 12.2 54 13.4 L55.6 47.4 C55.6 49 50.4 49.2 50.4 47.6 Z';
    const stars = [[20, 26], [23.6, 24], [27.4, 25.6], [30, 23.4], [22, 34.4], [26, 36.8], [29.6, 33.6], [18.6, 30.6], [25, 30], [31, 29]];
    const moons = [[45.6, 19], [44.2, 22.4], [42.8, 25.8], [41.4, 29.2], [40, 32.6], [46.6, 36], [45.2, 39.4], [43.8, 42.8]];
    return [
      k.part(roll, INK.vellum, 1.1),
      k.shade(roll, 80, 1.2, 0.5),
      k.part(sheet, INK.bone),
      k.line('M11.6 17.6 L47.6 16.7 L48.4 44.8 L12.4 45.7 Z', 0.4, INK.lacquer, 0.5),
      k.line(disc(24.6, 31.4, 11.6) + disc(24.6, 31.4, 10), 0.5, INK.lacquer, 0.8),
      k.line(spokes(24.6, 31.4, 10, 11.6), 0.4, INK.lacquer, 0.7),
      k.fine(k.line('M20 26 L23.6 24 L27.4 25.6 L30 23.4 M22 34.4 L26 36.8 L29.6 33.6', 0.35, INK.lacquer, 0.6)),
      `<path d="${stars.map(([x, y]) => disc(x, y, 0.6)).join('')}" fill="${INK.lacquer}"/>`,
      k.line('M38.4 20.6 H48.4 M38.4 24 H48.4 M38.4 27.4 H48.4 M38.4 30.8 H48.4 M38.4 34.2 H48.4 M38.4 37.6 H48.4 M38.4 41 H48.4 M38.6 17.4 V44.4', 0.35, INK.lacquer, 0.6),
      k.line(moons.map(([x, y]) => disc(x, y, 1.1)).join(''), 0.45),
      k.inlay(oval(51.4, 13.4, 2.6, 1.2), INK.vellum, 0.7),
      k.line(oval(51.4, 13.4, 1.3, 0.6), 0.4),
      k.inlay('M9.4 15.6 L15 15.4 C13.6 17.4 12.6 19.4 10.2 21.4 Z', INK.vellum, 0.7),
      k.glint('M11 46.4 L10.2 22', 0.6),
      k.odd([
        k.inlay('M44.8 32.6 C44.6 30.6 46.2 29.4 48 29.6 C49.8 29.8 50.6 31.4 50.2 33 C50 34 49.4 34.6 49.4 35.8 C49.4 38 49.8 40.6 49.4 42.6 C49.2 43.6 48.2 43.6 48.2 42.6 C48.2 40.4 48.4 37.8 47.8 36 C47.6 35.4 46.8 35.2 46.2 34.8 C45.4 34.4 44.8 33.6 44.8 32.6 Z', INK.lapis, 0.5),
        `<path d="${disc(51.6, 30.2, 0.5)}${disc(44, 30.8, 0.4)}${disc(51.4, 35.4, 0.4)}" fill="${INK.lapis}"/>`,
        k.glint('M46 31.6 C46.4 30.8 47 30.5 47.8 30.6', 0.6),
      ].join('')),
      k.pin(14.4, 43),
    ].join('');
  },

  // The Collector's Eye. A counting glass from an alchemist's workroom, a lens on a jointed arm over a
  // turned stand, for counting the marks on a stone. It has never lost count, because it keeps its
  // place with a ribbon, like a book.
  'the-collectors-eye': (k) => {
    const base = 'M17 51.4 C17 49.2 23.8 47.4 32 47.4 C40.2 47.4 47 49.2 47 51.4 V54.2 C47 56.4 40.2 58.2 32 58.2 C23.8 58.2 17 56.4 17 54.2 Z';
    const pebble = 'M32.4 50.6 C32 48.2 34.8 46.4 38.8 46.4 C42.8 46.4 45.4 47.8 45.2 50 C45 51.8 42.2 52.8 38.6 52.8 C35.2 52.8 32.6 52 32.4 50.6 Z';
    return [
      k.part(base, INK.umber),
      k.shade(base, 0, 1.3, 0.5),
      k.inlay('M17 51.4 C17 49.2 23.8 47.4 32 47.4 C40.2 47.4 47 49.2 47 51.4 C47 53.6 40.2 55.4 32 55.4 C23.8 55.4 17 53.6 17 51.4 Z', INK.umber, 0.8),
      k.glint('M18.6 50.6 C21 49 26 48.2 31 48', 0.9),
      k.part('M21.8 50.6 V29.4 H24.4 V50.6 Z', INK.brass, 1),
      k.shade('M23.4 29 H24.6 V51 H23.4 Z', 90, 0.8, 0.6),
      k.part('M20.2 51.2 C20.2 50 21 49.2 23.1 49.2 C25.2 49.2 26 50 26 51.2 Z', INK.brass, 0.9),
      k.part(pebble, INK.vellum, 1),
      k.shade('M45.2 50 C45 51.8 42.2 52.8 38.6 52.8 C35.6 52.8 33.4 52.2 32.6 51 C36 51.6 42 51.4 45.2 50 Z', 20, 1, 0.5),
      k.line('M35.6 49.6 h0 M37.8 48.4 h0 M40 49.8 h0 M42.2 48.6 h0 M38.6 51.2 h0', 0.9, INK.lacquer, 0.7),
      k.part('M22.4 27 L27.6 24.6 L28.6 26.6 L23.6 29.4 Z', INK.brass, 0.9),
      k.part(disc(23.1, 28.6, 2.3), INK.brass, 1),
      `<path d="${disc(23.1, 28.6, 0.7)}" fill="${INK.lacquer}"/>`,
      k.part(disc(37, 19.6, 11.2) + disc(37, 19.6, 8.6, 1), INK.brass, 1.1),
      k.shade('M44 12 A11.2 11.2 0 0 1 40 30.4 L39 28.4 A8.6 8.6 0 0 0 42.4 13.6 Z', 30, 1.1, 0.55),
      k.tone(disc(37, 19.6, 8.6), INK.bone, 0.14),
      k.glint('M30.4 17.4 C31.2 14 34 11.6 37.4 11.2', 1.4),
      k.glint('M28.8 15 C30 11.8 33 9.4 36.6 9', 0.6),
      `<path d="${disc(33.2, 14.8, 0.8)}" fill="${INK.bone}"/>`,
      k.odd([
        k.inlay('M35.6 32 C35.4 35.6 35.8 38.6 36.9 40.8 C36.6 43.2 37.6 46.6 39.6 48.8 C40.2 49.6 40.8 50.6 41.4 51.4 L42.4 50 L44.8 50.2 L43 48.6 C40.6 47.6 39 45.2 37.3 40.8 C37.6 38.4 37.4 35.4 36.8 32 Z', INK.oxblood, 0.7),
        k.inlay('M36.2 31.4 C34.2 29.4 31.6 30 31.8 31.8 C32 33.4 34.4 33.2 36.2 31.4 Z M36.2 31.4 C38.2 29.4 40.8 30 40.6 31.8 C40.4 33.4 38 33.2 36.2 31.4 Z', INK.oxblood, 0.7),
        k.inlay(disc(36.2, 31.6, 1), INK.oxblood, 0.6),
        k.glint('M36 33.6 C36 36.4 36.2 38.6 36.8 40.4', 0.45),
      ].join('')),
      k.pin(22.6, 54.6),
    ].join('');
  },

  // The Prodigy. The stone every other stone in the workroom is measured against: a plain wishing
  // stone under glass. Its owner would not sell it at any price, and its price tag says exactly that.
  'the-prodigy': (k) => {
    const base = 'M11.6 48.6 C11.6 46.2 20.8 44.4 32 44.4 C43.2 44.4 52.4 46.2 52.4 48.6 V52.8 C52.4 55.2 43.2 57 32 57 C20.8 57 11.6 55.2 11.6 52.8 Z';
    const dome = 'M15.4 47.2 V27 C15.4 16 22.8 9.6 32 9.6 C41.2 9.6 48.6 16 48.6 27 V47.2 C48.6 48.6 41.2 49.6 32 49.6 C22.8 49.6 15.4 48.6 15.4 47.2 Z';
    const knob = 'M29.4 10.2 C29 9.2 29.4 8.6 30 8.4 C29 7.6 29 5.6 30.4 4.8 C31.6 4.2 33 4.4 33.8 5.4 C34.6 6.6 34.4 7.8 33.6 8.4 C34.4 8.6 34.8 9.4 34.4 10.2 Z';
    const stone = 'M19.6 41.4 C19.4 37.4 24 34 31.4 33.6 C38.8 33.2 44.6 35.6 44.8 39.6 C45 43.6 40 46.4 32.6 46.8 C25.2 47.2 19.8 45.2 19.6 41.4 Z';
    return [
      k.part(base, INK.umber),
      k.shade(base, 0, 1.3, 0.55),
      k.glint('M13.4 48 C16 46.6 22 45.6 28 45.4', 0.9),
      k.part(knob, INK.lacquer, 1),
      k.part(dome, INK.lacquer, 1.2),
      k.inlay(stone, k.finish(INK.vellum, 'emerald'), 1.1),
      k.shade('M44.8 39.6 C45 43.6 40 46.4 32.6 46.8 C27.4 47 23.2 46.2 21.2 44.4 C28 45.4 39 44.6 44.8 39.6 Z', 50, 1.1, 0.6),
      k.line('M19.8 40.4 C25.6 43.2 36.4 43.4 44.8 39.8', 1.5, INK.bone, 0.9),
      k.glint('M22.4 38.6 C23.4 36.4 26.6 35 30.8 34.6', 1.2),
      k.glint('M39.6 45.4 C41.4 44.8 43 43.6 43.8 42.2', 0.5),
      k.tone(dome, INK.bone, 0.14),
      k.tone(knob, INK.bone, 0.2),
      k.line('M15.6 47 C15.6 45.6 23 44.6 32 44.6 C41 44.6 48.4 45.6 48.4 47', 0.5, INK.bone, 0.4),
      k.glint('M18.6 44 V27.4 C18.6 20.4 21.6 15.4 26.4 12.8', 1.4),
      k.glint('M45.6 30 V43', 0.6),
      k.glint('M30.4 6.6 C30.6 5.8 31.2 5.4 31.8 5.4', 0.6),
      // Its price.
      k.odd(k.moves([
        k.line('M33.8 7.4 C37 7.8 40.4 10.6 43.2 13.2', 0.45),
        k.inlay('M41 12.6 L44 9.6 L53.6 10.4 L53.2 17.4 L43.6 16.8 Z', INK.bone, 0.7),
        k.line('M44.6 15.8 L52.4 16.3', 0.35, INK.umber, 0.5),
        `<path d="${disc(43.3, 13.2, 0.7)}" fill="${INK.lacquer}"/>`,
        k.line('M45.6 13.4 C45.6 12 47.4 12 48.8 13.4 C50.2 14.8 52 14.8 52 13.4 C52 12 50.2 12 48.8 13.4 C47.4 14.8 45.6 14.8 45.6 13.4 Z', 0.65, INK.oxblood),
      ].join(''), 43.3, 13.2)),
      k.pin(17.2, 52.2),
    ].join('');
  },
};
