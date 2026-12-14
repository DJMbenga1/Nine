import type { RelicId } from '../../game/types';
import { INK } from '../palette';
import type { RelicDraw } from './kit';

/**
 * Drawer G: scarlet-seal, indigo-seal, jade-seal, the-wax-seal, the-black-key, secret-passage, the-unclosed-door, vault, event-horizon, cabinet, the-keystone, courier.
 */

const n = (v: number) => Math.round(v * 10) / 10;
/** A round part as path data: a knob, a coin, a rivet. */
const disc = (x: number, y: number, r: number) => `M${n(x - r)} ${y}a${r} ${r} 0 1 0 ${n(2 * r)} 0a${r} ${r} 0 1 0 ${n(-2 * r)} 0Z`;

export const DRAWINGS: Partial<Record<RelicId, RelicDraw>> = {
  // Scarlet Wax. A love letter, written in blue as the verse requires and sealed in red, and its
  // sender has pressed the wax with a kiss instead of a crest.
  'scarlet-seal': (k) => {
    const env = 'M6.5 19.7L54.2 14.7L57.5 45.5L9.8 50.5Z';
    const seal = 'M23.8 38.1C23 33.1 26.4 28.6 31.6 28.3C35.6 27.9 39.7 29.8 40.9 34.3C42 38.3 40.7 42.5 37 44.8C35 46 31.3 46.3 29.2 45.7C28.2 47.2 25.7 47.6 25.8 46C25.9 45.1 26.8 44.7 26.8 44.3C25 42.9 24.1 40.7 23.8 38.1Z';
    return [
      k.part(env, INK.bone),
      k.tone('M9.8 50.5L32.2 34.6L57.5 45.5Z', INK.vellum, 0.6),
      k.line('M9.8 50.5L29.7 35.3M57.5 45.5L34.8 34.7', 0.5, INK.lacquer, 0.7),
      k.line('M10.5 49.5L56.6 44.7L53.5 15.5', 0.6, INK.vellum),
      k.fine(k.line('M26.9 41.4L31.5 40.9M32.7 40.8L38.2 40.2M22.8 44.2L29.1 43.6M30.3 43.4L34.9 43M36.1 42.8L42.7 42.1M19.8 47L25.6 46.3M26.8 46.2L36.3 45.2M37.5 45.1L45.3 44.3', 0.6, INK.lapis)),
      k.shade('M54.2 14.7L57.5 45.5L34.5 35Z', 60, 1.5, 0.22),
      k.line('M8 20.8L30.1 37.2M53 16.1L34.8 36.7', 1.4, INK.lacquer, 0.18),
      k.inlay('M6.5 19.7L54.2 14.7L35.3 35.5Q32.6 38.2 29.4 36.1Z', INK.bone, 0.8),
      k.inlay(seal, INK.oxblood, 1),
      k.shade('M37.5 29.5C41.8 32.6 42.5 39.3 37 44.8C35 46 31.3 46.3 29.2 45.7C35 43.8 39.1 39.1 37.5 29.5Z', 45, 1.2, 0.45),
      k.line('M26.4 37.6C26 34.3 28.5 31.3 31.8 30.9C35.1 30.6 38.2 33.1 38.5 36.3C38.9 39.6 36.4 42.7 33.1 43C29.8 43.4 26.7 40.9 26.4 37.6Z', 0.55, INK.lacquer, 0.75),
      k.glint('M37.7 37.8L37.3 39.1L36.6 40.4L35.5 41.3L34.4 41.9', 0.6),
      k.glint('M25.5 33.9L26.2 32.5L27.3 31.5L28.5 30.6L29.7 29.8', 0.9),
      // The kiss.
      k.odd([
        k.inlay('M26.6 37.2C27.9 35.8 29.2 33.4 30.7 33.2C31.5 33.2 32 33.9 32.2 34.2C32.2 33.9 32.6 33 33.4 33C34.9 32.8 36.7 34.9 38.2 36C35.4 37.3 29.6 37.9 26.6 37.2Z', INK.oxblood, 0.5),
        k.inlay('M26.6 37.2C29.6 37.9 35.4 37.3 38.2 36C37.1 39 35.1 40.3 32.8 40.6C30.5 40.8 28.3 39.9 26.6 37.2Z', INK.oxblood, 0.5),
        k.glint('M28.5 35.2C29.3 34.2 30.1 34 30.7 34M30.4 39.5C31.8 39.8 33.6 39.6 34.7 39.1', 0.5),
      ].join('')),
      k.pin(12.2, 22.2),
    ].join('');
  },

  // Indigo Wax. A stick of blue sealing wax wrapped in a leaf of green paper, and an inchworm has
  // taken the leaf at its word.
  'indigo-seal': (k) => {
    const stick = 'M11.5 39.9L52.2 14.5L57.5 22.9L20.4 46.2C20 47.2 20.6 48.4 20.6 49.6C20.6 50.9 19.8 51.6 19 51.4C18.1 51.2 17.9 50.2 18.4 49.4C18.8 48.6 18.7 47.9 18.6 47.3L16.8 48.4C14.8 49.6 11.4 49.4 10 47.2C8.6 45 9.2 41.4 11.5 39.9Z';
    const wrap = 'M33.2 25.5L36.3 23.6Q37.4 25.4 39.4 25.3Q40.9 25.9 41.8 24.6Q43.5 24.2 43.4 22.6Q44 20.9 42.9 19.5L49.3 15.4L52 18.9L55.4 25.1L39.3 35.2L35.8 29Z';
    return [
      k.part(stick, INK.lapis),
      k.shade('M13.4 42.9L54.2 17.5L57.5 22.9L16.8 48.4Z', -32, 1.3, 0.55),
      k.line('M13.4 42.9L35.5 29.2M51.6 19.1L54.2 17.5', 0.6, INK.lacquer, 0.6),
      k.glint('M15.7 39L31.8 29', 0.9),
      k.tone('M11.5 39.9C9.2 41.4 8.6 45 10 47.2C11.4 49.4 14.8 49.6 16.8 48.4C15.4 46.6 14.4 44.4 13.6 42.6Z', INK.lacquer, 0.6),
      k.shade('M19.8 46.6L20.4 46.2C20 47.2 20.6 48.4 20.6 49.6C20.6 50.9 19.8 51.6 19 51.4C19.8 50.4 19.8 48.4 19.8 46.6Z', 60, 1.2, 0.5),
      k.glint('M10.2 45C10.2 43.2 11 41.8 12.2 41.2M18.8 50.4L18.8 49.6', 0.8),
      k.part(wrap, INK.verdigris, 0.9),
      k.shade('M35.8 29L52 18.9L55.4 25.1L39.3 35.2Z', -32, 1.4, 0.45),
      k.line('M35.8 29L52 18.9', 0.5, INK.lacquer, 0.6),
      k.line('M35.8 23.9Q37.1 25.9 39.4 25.8Q41 26.5 42.1 25Q44 24.6 44 22.7Q44.5 20.8 43.3 19.2', 0.5, INK.bone, 0.7),
      k.glint('M44.5 19.8L49.1 16.9', 0.7),
      // The inchworm, at its lunch.
      k.odd([
        k.line('M49.2 17L48.6 18.2M50.8 17.2L50.6 18.4M40.6 17.4L39.4 17.2M40.4 15.6L39.2 15.2M40.6 13.8L39.4 13.2', 0.6),
        k.part('M50.2 15.8Q53 14.8 51.8 13.5Q52.7 11.9 51.2 10.6Q51.5 8.4 49.1 7.9Q47.8 6 45.8 7.2Q43.4 6.7 42.7 8.9Q40.9 9.7 41.3 11.4Q39.8 12.6 40.5 14.2Q39.3 15.3 40.2 16.7Q39.1 18 40.2 19.4L43 19.4Q44 18.1 43.1 16.9Q44.2 15.9 43.4 14.7Q44.5 13.9 44 12.5Q45.2 12 44.9 10.8Q46.1 11 46.2 10.1Q46.9 11 47.6 10.3Q47.4 11.3 48.5 11.6Q47.8 12.7 48.9 13.6Q47.8 14.4 50.2 15.8Z', INK.vellum, 0.9),
        k.line('M51.2 10.6L48.5 11.6M45.8 7.2L46.2 10.1M41.3 11.4L44 12.5M40.2 16.7L43.1 16.9', 0.5, INK.umber, 0.9),
        k.glint('M50.9 11.6L49.4 8.9L46.4 7.8L43.4 9.2L41.9 11.7L41.2 14.3', 0.6),
        k.part(disc(41.6, 20.2, 2.5), INK.umber, 0.9),
        k.glint('M40.2 18.8C40.6 18.2 41.2 18 41.8 18', 0.5),
        `<path d="${disc(40.6, 19.6, 0.4)}" fill="${INK.bone}"/>`,
        k.line('M39.4 21.4L40.4 21.9', 0.6),
      ].join('')),
      k.pin(22.2, 36.2),
    ].join('');
  },

  // Jade Wax. A jade desk seal, lifted a moment too soon from green wax over a red signature, and
  // the wax is still coming up after it.
  'jade-seal': (k) => {
    const scrap = 'M9 45.6L55.4 44L57.6 48.6L56.2 50L58.2 56.4L7.6 58L8.6 52.4L6.8 50.6Z';
    const handle = 'M35.6 6.8C37.3 7 38.4 8.5 38.2 10.2C38 11.6 36.9 12.6 36.2 12.8L35.8 15.7C38.2 17.5 38.7 20.7 38.2 22.9C37.6 25.9 35.6 28.4 34.7 29.7L30.1 29.1C29.5 27.5 28.3 24.6 28.6 21.6C28.7 19.2 30 16.3 32.9 15.3L33.3 12.4C32.6 12 31.9 10.8 32.1 9.4C32.3 7.7 33.9 6.5 35.6 6.8Z';
    return [
      k.part(scrap, INK.vellum),
      k.line('M17 55C17.6 51.4 20.2 50.2 20.4 52.4C20.6 54.4 18.4 55.4 18.6 54C19 52 21.8 51 23.6 52M40.8 50.4C43.2 48.8 45.2 49.8 44.8 51.6C44.4 53.4 46.8 53.6 48.8 51.2C50.2 49.6 51.8 49.2 53.2 50M17.6 56.6C27 55.8 40 56.8 54.4 55.4', 0.8, INK.oxblood),
      k.inlay('M22.4 50.8C22 48.4 25.6 46.4 31 46.2C36.6 46 41.6 47.4 41.8 50C42 52.6 37.6 54.8 32.6 55C27.4 55.2 22.8 53.6 22.4 50.8Z', INK.verdigris, 0.9),
      k.line('M25 50.5a6.6 2.7 0 1 0 13.2 0a6.6 2.7 0 1 0 -13.2 0', 0.5, INK.lacquer, 0.6),
      k.part('M29.5 28.4L35.4 29.3L34.9 33L33.9 32.9L33.5 35.4C34.4 37.1 35.7 38.2 37.2 38.7L37.1 40.1L24.9 38.3L25.1 37C26.8 37 28.3 36.3 29.6 34.8L30 32.3L29 32.2Z', INK.brass, 1),
      k.shade('M33.5 29L35.4 29.3L34.9 33L33.9 32.9L33.5 35.4C34.4 37.1 35.7 38.2 37.2 38.7L37.1 40.1L33 39.5L33 32.8Z', 90, 1.1, 0.5),
      k.line('M29.3 29.7L35.2 30.5M29.2 30.9L35 31.8M25.1 37L37.2 38.7M30 32.3L33.9 32.9', 0.45, INK.lacquer, 0.7),
      k.glint('M30.1 29.1L29.7 31.7M25.9 37.8L29.9 38.3M24.2 49.4C25.2 47.8 27.6 47.1 30 46.9M35.4 52.6C36.8 52.2 37.8 51.4 38 50.6', 0.6),
      k.part(handle, INK.verdigris),
      k.shade('M35.3 16.2C38.1 18.4 38.8 25.2 34.7 29.7L33.1 29.5C35 26 36.2 20.5 35.3 16.2Z', 70, 1.2, 0.55),
      k.part('M32 13.9L37 14.6L36.8 16L31.8 15.3Z', INK.verdigris, 0.8),
      k.glint('M33.4 8.1C34 7.4 34.8 7.2 35.5 7.3M29.8 19C29.2 21.1 29.1 24 29.9 26.3', 0.9),
      // The wax, coming up after it.
      k.odd([
        k.part('M25.4 38.4L36.6 40C36.6 41.8 34 42.4 32.6 43.4C31.8 44 31.8 45.6 31.9 47.6C33.4 47.8 34.6 48.6 33.8 49.4C33 50.2 30.4 50.2 29.6 49.4C28.8 48.6 29.8 47.8 31.1 47.6C31.2 45.6 31 44 30.2 43.2C28.6 41.8 25.4 41 25.4 38.4Z', INK.verdigris, 0.8),
        k.shade('M32.4 39.8L36.6 40C36.6 41.8 34 42.4 32.6 43.4C33.4 42.2 33.4 41 32.4 39.8Z', 60, 1, 0.4),
        k.part('M35.4 43.2C36.4 44.6 36.8 46.4 35.4 46.4C34 46.4 34.4 44.6 35.4 43.2Z', INK.verdigris, 0.6),
        k.glint('M26.6 40C27.2 40.8 28.2 41.4 29.2 41.8M31.4 44.6L31.4 46.6M34.9 45.1L34.9 45.7', 0.5),
      ].join('')),
      k.pin(11.6, 48.6),
    ].join('');
  },

  // The Letter Opener. A bone knife for slipping under seals without breaking them, and tied to it
  // a wishbone that every hopeful correspondent has wished on and nobody has pulled.
  'the-wax-seal': (k) => {
    const blade = 'M26 31.4L30.3 27.8C32.9 29.6 37.1 34.4 40.7 39.2C44.9 44.9 48.8 50.7 51.2 55.8C51.6 56.7 50.8 57.4 49.9 56.8C45.4 53.6 40.3 48.7 35.5 43.6C31.3 39.3 27.3 34.2 26 31.4Z';
    const cord = 'M17.1 16.5C15.5 19.9 19.9 22.1 25.9 17.7';
    const bs = 'M28.4 29.4L30.3 27.8C32.9 29.6 37.1 34.4 40.7 39.2C44.9 44.9 48.8 50.7 51.2 55.8C51.4 56.4 51.3 56.7 50.9 56.2Z';
    const hs = 'M15.8 14C18.6 12.6 21 15.5 20.2 17.3C22.3 18.6 26.5 23.2 28.8 25.7L27.1 27.1C25.3 24.7 22.8 21.6 19.5 18.1C19.7 16.7 17.6 14.2 15.8 14Z';
    const knot = 'M26.2 16C25.2 17 25.9 18.7 27.3 18.8M25.5 17.9C24.3 17.7 23.4 16.9 22.6 16.4M25.5 17.9C24.9 18.9 24.2 19.5 23.3 19.7';
    return [
      k.part(blade, INK.bone),
      k.tone(bs, INK.vellum, 0.8),
      k.shade(bs, 70, 1.6, 0.3),
      k.line('M29.2 30.4L49.5 54.6', 0.4, INK.lacquer, 0.5),
      k.glint('M28 33.4C30.6 37.2 33.8 41.1 37.4 44.6', 0.7),
      k.part('M15.3 14.3C16.6 13.2 18.4 13.4 19.5 14.7C20.3 15.6 20.4 16.6 20.2 17.3C21.7 18.1 24 20.1 25.4 22C26.6 23.6 27.2 24.9 28.8 25.7L24.2 29.6C23.7 27.9 22.5 27.1 21.1 25.6C19.5 23.8 18 21.2 17.4 19.6C16.7 19.7 15.7 19.5 14.9 18.5C13.9 17.2 14 15.4 15.3 14.3Z', INK.bone),
      k.tone(hs, INK.vellum, 0.9),
      k.shade(hs, 70, 1.2, 0.4),
      k.line('M18.4 21.4Q20.5 20.4 21.8 18.6M19 22.9Q21.5 21.7 23.2 19.5M23 27.5Q25.3 26.3 26.9 24.1', 0.45, INK.lacquer, 0.8),
      k.glint('M14.7 16.9C14.5 16.1 14.9 15.3 15.3 14.9M20.2 23.8C21.2 25 22.2 26.1 22.9 26.5M25 29.7L25.9 30.8', 0.6),
      `<path d="${disc(17.1, 16.5, 0.9)}" fill="${INK.lacquer}"/>`,
      k.part('M24 29.7L29 25.6L30.6 27.6L25.7 31.7Z', INK.brass, 1),
      k.shade('M27.4 26.9L29 25.6L30.6 27.6L29.1 28.9Z', 90, 1, 0.5),
      k.line('M24.9 30.7L29.8 26.6', 0.45, INK.lacquer, 0.7),
      k.line(cord, 1.3, INK.lacquer),
      k.line(cord, 0.6, INK.oxblood),
      // The wishbone, whole.
      k.odd([
        k.part('M25.2 18C24.4 15.9 30.6 10.3 35.5 8.6C37.5 7.8 38.5 5.5 40 5.9C41.2 6.5 39.7 8.4 36.8 9.5C32.8 10.9 29 15 29 16.6C30 17.8 35.6 18.5 39.5 17.1C42.5 16 44.8 16.5 44.3 17.7C43.4 19 41.2 17.8 39.1 18.6C34.3 20.4 26 20.1 25.2 18Z', INK.vellum, 1),
        k.line('M28.9 18C32.3 18.7 36.1 18.9 39.8 17.7', 1, INK.lacquer, 0.3),
        k.glint('M29.2 14C31 11.9 33.1 10.2 35.9 9.1', 0.7),
        k.line(knot, 1.1, INK.lacquer),
        k.line(knot, 0.5, INK.oxblood),
      ].join('')),
      k.pin(33.2, 35.6),
    ].join('');
  },

  // The Black Key. Iron, blackened by handling and bright only where thumbs have rubbed it, and
  // somebody, at some time, has tied a knot in it.
  'the-black-key': (k) => {
    const bow = 'M8.6 18.4 C5.4 13.6 7.2 7 12.8 5.4 C16.6 4.4 19.4 6.4 21 8.2 C22.8 6.4 26.4 5.6 29 7.6 C33 10.6 32.6 16.6 28.6 19.4 C27 20.6 25 21 23.6 20.8 L24 24 H18 L18.4 20.8 C14.4 21.6 10.8 21.6 8.6 18.4 Z';
    const holeL = 'M12.4 16.4 C10.6 14.4 11.4 10.6 14.2 9.8 C16.6 9.2 18.6 11 18.6 13.4 C18.6 16.4 14.6 18.6 12.4 16.4 Z';
    const holeR = 'M23.4 15.8 C22.4 13.4 23.8 10.6 26.4 10.4 C28.6 10.4 29.6 12.8 28.6 14.8 C27.6 16.8 24.4 17.8 23.4 15.8 Z';
    const collar = 'M17 24 H25 V27.4 H17 Z';
    // The shank comes down, goes round once in a knot, and carries on to the bit.
    const shank1 = 'M19.2 27.4 H22.8 V33 C26.6 33.2 29.6 35.8 29.4 39.6 C29.2 43.6 25.4 45.4 22.2 44.2 C20.6 43.6 19.4 42.4 19 41 L22 40 C22.4 41.2 23.6 41.8 24.8 41.6 C26.4 41.2 26.8 39.6 26.4 38.4 C25.8 36.6 23.6 35.8 21.4 36 C19.8 36.2 19.2 34.8 19.2 33.4 Z';
    const shank2 = 'M15.4 36.4 C16.6 34.4 19.6 33.6 21.4 34.6 L20.4 37.6 C19.2 37 17.8 37.4 17.4 38.4 C17 39.6 17.8 41 19.2 41.8 C20.8 42.8 22.8 43.2 22.8 45.4 V59 H19.2 V46.4 C16.4 45 14 41.4 15.4 36.4 Z';
    const bit = 'M22.8 49.4 H32.6 V52.2 H29.8 V54.2 H32.6 V59 H22.8 Z';
    return [
      k.part(bow, INK.umber),
      k.shade(bow, 30, 1.4, 0.7),
      `<path d="${holeL}${holeR}" fill="#17120d"/>`,
      k.line(holeL + holeR, 0.9),
      k.glint('M9.8 15.6 C8.6 12 10 8.4 13.6 7.2', 1.2),
      k.glint('M22.6 8.6 C24.4 7.6 26.8 7.8 28.2 9.2', 0.9),
      k.part(collar, INK.umber, 1.1),
      k.shade(collar, 90, 1.1, 0.6),
      k.odd([
        k.part(shank2, INK.umber, 1.1),
        k.shade(shank2, 10, 1.3, 0.6),
        k.part(shank1, INK.umber, 1.1),
        k.shade(shank1, 10, 1.3, 0.6),
        k.glint('M20.4 28.6 V32.6 M24.6 34.6 C26.6 35.2 27.8 36.8 27.6 38.8', 0.8),
        k.glint('M16.6 38 C16.8 36.6 17.8 35.6 19 35.4', 0.7),
      ].join('')),
      k.glint('M20.4 47.2 V57.6', 0.8),
      k.part(bit, INK.umber, 1.1),
      k.shade(bit, 0, 1.2, 0.6),
      k.fine(k.line('M24.8 51.2 V57.2 M27.2 51.2 V57.2', 0.45, INK.vellum, 0.6)),
      k.pin(14.6, 13),
    ].join('');
  },

  // Secret Passage. A map of a cloister, folded exactly in half, and in the crease a trapdoor that
  // nobody drew, propped open on a stair going down into the paper.
  'secret-passage': (k) => {
    const map = 'M16.4 8.4L51.5 11.4L51.1 34.5L51 48.5L42.7 56.6L8.8 53.7L12.8 31.1Z';
    return [
      k.part(map, INK.vellum),
      k.tone('M16.4 8.4L51.5 11.4L51.1 34.5L12.8 31.1Z', INK.bone, 0.7),
      k.fine(k.line('M26.5 14.7L27.1 14.7M31.9 15.1L32.5 15.2M37.3 15.6L37.9 15.6M26.3 17.2L26.9 17.3M31.7 17.7L32.3 17.8M37 18.2L37.6 18.2', 0.5, INK.umber)),
      k.line('M21.7 12.2L43.6 14.1C45.6 14.3 46.9 15.8 46.7 17.7C46.6 19.6 45 20.9 43 20.7L21.1 18.8ZM18.2 11.3L21.8 11.6L21.4 15.2L17.9 14.9ZM16.6 20.6L27.3 21.6L26.6 29.9L15.8 29ZM38.9 22.4L47.5 23.1L49 26.5L46.9 29.7L38.3 28.9ZM14.3 34.7L26.3 35.7L25.8 41.3L13.8 40.2ZM36.7 36L49.2 37.1L48.8 44.5L36 43.4ZM42.7 36.5L42 43.9', 0.5, INK.umber),
      k.fine(k.line('M26.9 25.7L38.5 26.7M21.2 29.4L20.7 35.2M43.3 29.4L42.7 36.5M13.3 46.2C20.9 44.9 28.4 50.4 38.6 49', 0.4, INK.umber, 0.6)),
      k.line('M9.8 49.9C15.5 48.6 20.2 52.8 26.3 51.6C30.4 50.7 34.2 53.3 38.6 52.9', 0.6, INK.lapis),
      k.fine(k.line('M19.4 26Q18.4 23.5 21.1 23.4Q22.7 22.1 23.7 24.6Q24.7 26.7 22 26.8Q20.5 27.6 19.4 26ZM15.5 44.9Q14.8 42.9 16.9 42.9Q18.2 41.8 19 43.8Q19.8 45.6 17.7 45.6Q16.4 46.2 15.5 44.9ZM24.7 45.1Q24 43.1 26.1 43.1Q27.4 42 28.3 44Q29 45.8 26.9 45.8Q25.6 46.4 24.7 45.1Z', 0.4, INK.umber)),
      k.shade('M12.8 31.1L27.6 32.4L27.1 35.2L12.4 33.9ZM36.3 33.2L51.1 34.5L51 37.3L36.3 36Z', 0, 0.9, 0.3),
      k.line('M12.8 31.1L27.6 32.4M36.3 33.2L51.1 34.5', 0.7, INK.lacquer, 0.7),
      k.glint('M13.7 30.2L27.1 31.4M37 32.2L50 33.4', 0.6),
      k.tone('M51 48.5L42.2 48.3L41.2 49Q46.1 50.3 51 48.5Z', INK.lacquer, 0.25),
      k.inlay('M51 48.5Q46.2 49.1 42.2 48.3Q42.1 52.6 42.7 56.6Z', INK.bone, 0.7),
      // The door that nobody drew.
      k.odd([
        k.inlay('M27.8 29.6L36.6 30.4L36.4 38.2L26.6 37.4Z', INK.lacquer, 0.6),
        k.inlay('M27.8 35.2L35.6 35.9L35.7 37.3L27.5 36.6ZM28.8 32.1L35.2 32.7L35.1 34.1L28.6 33.5Z', INK.vellum, 0.4),
        k.part('M27.8 29.6L36.6 30.4L37 20.6L29.1 19.9Z', INK.vellum, 0.8),
        k.shade('M33.2 30.1L36.6 30.4L37 20.6L33.8 20.3Z', 90, 1.1, 0.45),
        k.fine(k.line('M30.8 29.5L31.7 20.5M33.6 29.7L34.3 20.8M29.1 22.3L36.6 23M28.4 27.3L36.4 28', 0.4, INK.lacquer, 0.6)),
        k.glint('M28.5 28.9L29.6 20.7', 0.6),
      ].join('')),
      k.pin(20.1, 11.9),
    ].join('');
  },

  // The Unclosed Door. A door hung to swing both ways, standing ajar on whatever lies past the
  // Ninth, and a cat on the far side who cannot decide which side it wants.
  'the-unclosed-door': (k) => {
    const frame = 'M12.6 5.6H49.4V55H12.6Z';
    const leaf = 'M17 9.8L34.2 7.4V57.6L17 55Z';
    return [
      k.part('M9.6 55H52.4L54 58.6H8Z', INK.vellum, 1.1),
      k.part(frame, INK.umber),
      k.shade('M44.8 9.8H49.4V55H44.8Z', 90, 1.1, 0.6),
      k.shade('M12.6 5.6H49.4V9.8H12.6Z', 0, 1.1, 0.4),
      k.glint('M13.6 54V6.8H48', 0.8),
      k.inlay('M17 9.8H44.8V55H17Z', INK.gilt, 0.8),
      k.shade('M17 9.8H44.8V16H17Z', 90, 1.6, 0.25),
      k.tone('M36.6 55H44.8L47.4 58.6H37.4Z', INK.gilt, 0.7),
      // The cat, who has not made up its mind.
      k.odd([
        k.part('M37.5 55C37.3 53 37.7 51 38.6 49.7C39 49.2 39 48.3 38.6 47.7C38 47.2 37.7 46.1 38.1 45.1L38.2 43.6L38.5 41.6L39.8 42.9C40.3 42.8 40.8 42.8 41.3 42.9L42.6 41.6L42.9 43.6L43 45.1C43.4 46.1 43.1 47.2 42.5 47.7C42.1 48.3 42.1 49.2 42.5 49.7C43.4 51 43.8 53 43.6 55Z', INK.lacquer, 1),
        k.line('M42.7 45.5C42.8 46.6 42.5 47.4 42.1 48M42.7 50.4C43.1 51.5 43.4 53 43.2 54.3M38.4 45.5C38.3 46.6 38.6 47.4 39 48M38.4 50.4C38 51.5 37.7 53 37.8 54.3', 0.5, INK.gilt, 0.8),
        k.line('M39.7 50.2L39.7 54.7M41.4 50.2L41.4 54.7', 0.4, INK.umber),
        k.inlay('M39 45.4C39 45.2 39.2 45 39.6 45C40 45 40.3 45.2 40.3 45.4C40.3 45.7 40 45.9 39.6 45.9C39.2 45.9 39 45.7 39 45.4ZM40.8 45.4C40.8 45.2 41.1 45 41.5 45C41.8 45 42.1 45.2 42.1 45.4C42.1 45.7 41.8 45.9 41.5 45.9C41.1 45.9 40.8 45.7 40.8 45.4Z', INK.gilt, 0.3),
        k.line('M39.6 45L39.6 45.9M41.5 45L41.5 45.9', 0.35, INK.lacquer),
        k.moves(k.line('M43 54.3C44.1 56 46.3 56.2 47.4 54.8', 1.9, INK.lacquer), 43, 54.3),
      ].join('')),
      k.part(leaf, INK.oxblood),
      k.part('M34.2 7.4L36.6 8.1V57L34.2 57.6Z', INK.umber, 1),
      k.line('M35.5 9.4V56', 0.7, INK.gilt, 0.9),
      k.inlay('M20 13L31.4 11.5V30.2L20 30.4Z', INK.oxblood, 0.6),
      k.inlay('M20 34.1L31.4 34.2V53.6L20 52Z', INK.oxblood, 0.6),
      k.shade('M28.6 11.9L31.4 11.5V30.2L28.6 30.2ZM28.6 34.2L31.4 34.2V53.6L28.6 53.2Z', 90, 1, 0.5),
      k.glint('M20.8 29.4V13.8L30.4 12.6M20.8 51V34.9H30.4', 0.6),
      k.part('M17 14.6L25.4 13.6V15.4L17 16.4ZM17 48.6L25.4 49.2V51L17 50.4Z', INK.umber, 0.6),
      k.part(disc(31.8, 33.2, 1.7), INK.brass, 0.8),
      k.glint('M30.8 32.6L31.4 32', 0.5),
      k.inlay('M31.4 35.6H32.2L32.5 37.6H31.1Z', INK.lacquer, 0.3),
      k.pin(44.6, 7.6),
    ].join('');
  },

  // The Vault. A goldsmith's strongbox, brass-bound and padlocked, and the interest, one coin,
  // padlocked separately to the handle.
  vault: (k) => {
    const front = 'M8 24H45V52H8Z';
    const side = 'M45 24L55 16.4V44.4L45 52Z';
    const ring = 'M48.2 29.2A2.2 3.4 0 1 0 52.6 29.2A2.2 3.4 0 1 0 48.2 29.2';
    const top = 'M8 24L18 16.4H55L45 24Z';
    const lock = 'M21.4 40.6H32.6C33.6 40.6 34 41.4 34 42.4V48.6C34 51.6 31 53.8 27 53.8C23 53.8 20 51.6 20 48.6V42.4C20 41.4 20.4 40.6 21.4 40.6Z';
    return [
      k.part(top, INK.umber),
      k.tone(top, INK.bone, 0.14),
      k.part(front, INK.umber),
      k.part(side, INK.umber),
      k.shade(side, 70, 1.3, 0.5),
      k.shade('M8 30H45V52H8Z', 0, 1.8, 0.25),
      k.inlay('M14 24H18V52H14ZM35 24H39V52H35ZM14 24L24 16.4H28L18 24ZM35 24L45 16.4H49L39 24Z', INK.brass, 0.6),
      k.inlay('M8 48.4H45V52H8ZM45 48.4L55 40.8V44.4L45 52Z', INK.brass, 0.6),
      k.shade('M45 48.4L55 40.8V44.4L45 52Z', 70, 1, 0.5),
      k.line('M8 30H45L55 22.4', 0.7, INK.lacquer, 0.8),
      k.glint('M9 23.6L18.4 17.2H54M15 28V47M36 28V47M25.2 25.6V34', 0.6),
      k.fine(`<path d="${disc(16, 27, 0.6)}${disc(16, 41, 0.6)}${disc(37, 27, 0.6)}${disc(37, 41, 0.6)}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.3"/>`),
      k.part('M24.4 24.6H29.6V34.8C29.6 36.2 24.4 36.2 24.4 34.8Z', INK.umber, 0.8),
      k.part('M23.6 41V37.6C23.6 33.8 30.4 33.8 30.4 37.6V41H28.8V37.8C28.8 35.8 25.2 35.8 25.2 37.8V41Z', INK.umber, 0.8),
      k.part(lock, INK.brass),
      k.shade('M29.6 40.6H32.6C33.6 40.6 34 41.4 34 42.4V48.6C34 51.6 31 53.8 27 53.8H29.6Z', 90, 1.1, 0.5),
      k.glint('M21.2 42.4V48.4C21.2 50 22 51.2 23.4 52', 0.8),
      k.inlay('M26 45.2C26 44.4 28 44.4 28 45.2C28 45.8 27.6 46 27.4 46.2L27.8 48.6H26.2L26.6 46.2C26.4 46 26 45.8 26 45.2Z', INK.lacquer, 0.3),
      k.inlay('M49.4 24.4L51.6 23V24.8L49.4 26.2Z', INK.brass, 0.5),
      k.line(ring, 1.8, INK.lacquer),
      k.line(ring, 0.8, INK.brass),
      // The interest, under its own lock.
      k.odd([
        k.part(disc(54.2, 36.8, 3.8), INK.gilt, 0.9),
        k.line(disc(54.2, 36.8, 2.7), 0.4, INK.brass),
        `<path d="${disc(51.9, 34.8, 0.6)}" fill="${INK.lacquer}"/>`,
        k.line('M49.4 36.2V34.2C49.4 31.8 51.8 31.8 51.8 34.2V36.2', 0.9, INK.lacquer),
        k.inlay('M48.4 35.8H52.8V38.8C52.8 40 51.8 40.6 50.6 40.6C49.4 40.6 48.4 40 48.4 38.8Z', INK.brass, 0.6),
        `<path d="${disc(50.6, 37.8, 0.5)}" fill="${INK.lacquer}"/>`,
        k.glint('M52.2 34.2C52.8 33.6 53.8 33.4 54.6 33.6M49.2 36.8V38.4', 0.5),
      ].join('')),
      k.pin(11.4, 27.4),
    ].join('');
  },

  // The Bottomless Drawer. A drawer from an instrument-maker's cabinet, with nothing at the bottom
  // of it, and a fourth ruler going in after the other three, on a string this time.
  'event-horizon': (k) => {
    const ruler = 'M24.7 6L28.1 4.8L37.3 29.4L33.9 30.6Z';
    const string = 'M26.6 7.2C24.6 12 21 24 20.6 34C20.4 38 21.6 39.6 21.4 40.4C21.6 42.4 23 44.4 23.6 45.2';
    return [
      k.part('M7 40L22 18H56L41 40Z', INK.vellum),
      k.part('M41 40L56 18V31.4L41 53.4Z', INK.vellum),
      k.shade('M41 40L56 18V31.4L41 53.4Z', 75, 1.2, 0.55),
      k.part('M7 40H41V53.4H7Z', INK.vellum),
      k.fine(k.line('M9 43.2C16 42.6 30 43.8 39 43M9 50.6C18 51.2 28 50 39 50.8M43 44.6L54 28.6', 0.4, INK.umber, 0.6)),
      k.inlay('M9.6 38.6L22.9 19.4H53.6L40.2 38.6Z', INK.lacquer, 0.6),
      k.inlay('M9.6 38.6L22.9 19.4H53.6L52.2 21.4H24.6L12.4 38.6Z', INK.umber, 0.5),
      k.shade('M9.6 38.6L22.9 19.4H53.6L52.2 21.4H24.6L12.4 38.6Z', 90, 0.9, 0.7),
      k.glint('M8.2 39.4L21.6 19.6M23 18.7H54.4', 0.7),
      k.glint('M8 41V52.4', 0.6),
      k.part(disc(24, 46.7, 2.2), INK.brass, 0.9),
      k.glint('M22.8 45.8C23.2 45.2 23.8 45 24.4 45', 0.6),
      // The ruler, tied on.
      k.odd([
        k.part(ruler, INK.bone, 0.8),
        k.line('M28.9 6.9L28 7.2M29.6 8.9L28.2 9.4M30.4 11L29.6 11.3M31.2 13L29.8 13.6M32 15.1L31.1 15.4M32.7 17.2L31.3 17.7M33.5 19.2L32.7 19.5M34.3 21.3L32.9 21.8', 0.4, INK.lacquer, 0.8),
        `<path d="${disc(26.6, 7.2, 0.7)}" fill="${INK.lacquer}"/>`,
        k.shade('M31.6 22.6L35 21.4L37.3 29.4L33.9 30.6Z', 160, 0.8, 0.85),
        k.tone('M32.8 26.6L36.2 25.4L37.3 29.4L33.9 30.6Z', INK.lacquer, 0.85),
        k.line(string, 1, INK.lacquer),
        k.line(string, 0.5, INK.bone),
        k.line('M23 45C22.2 44 23.6 43.6 24 44.6', 0.5, INK.bone),
      ].join('')),
      k.pin(10.6, 44),
    ].join('');
  },

  // The Magi's Cabinet. A cabinet of curiosities carried west on someone's back, and every drawer
  // has a false bottom with another drawer in it, and that one another.
  cabinet: (k) => {
    const front = 'M15 12.6H42V51H15Z';
    const side = 'M42 12.6L50.6 8.2V46.6L42 51Z';
    const cornice = 'M43.2 9.4L52 5V8.2L43.2 12.6Z';
    const s1 = 'M27 32L33.4 28.6V37.4L27 40.8Z';
    const s2 = 'M20 37.1L24.6 34.6V39.6L20 42.1Z';
    return [
      k.part(front, INK.umber),
      k.part(side, INK.umber),
      k.shade(side, 75, 1, 0.7),
      k.part('M13.6 9.4L22.4 5H52L43.2 9.4ZM13.6 9.4H43.2V12.6H13.6Z', INK.brass, 1),
      k.part(cornice, INK.brass, 1),
      k.shade(cornice, 75, 1, 0.5),
      k.glint('M14.6 10.2H42.4M15 9L22.8 5.8H50', 0.6),
      k.part('M14 50.4H43V53.6H14ZM43 50.4L51.6 46V49.2L43 53.6Z', INK.brass, 1),
      k.part('M15.4 53.6H19.4V55C19.4 56.4 15.4 56.4 15.4 55ZM37.6 53.6H41.6V55C41.6 56.4 37.6 56.4 37.6 55Z', INK.brass, 0.8),
      k.inlay('M17 14.6H28.2V21H17ZM28.8 14.6H40V21H28.8ZM17 21.6H40V28H17ZM34 28.6H40V37.4H34ZM17 38H24.6V43H17ZM25.2 38H40V43H25.2ZM17 43.6H40V49.6H17Z', INK.umber, 0.6),
      k.fine(k.glint('M17.6 15.2H27.6M29.4 15.2H39.4M17.6 22.2H39.4M34.6 29.2H39.4M17.6 38.6H24M25.8 38.6H39.4M17.6 44.2H39.4', 0.4)),
      `<path d="${disc(22.6, 17.8, 0.9)}${disc(34.4, 17.8, 0.9)}${disc(28.5, 24.8, 0.9)}${disc(37, 33, 0.9)}${disc(20.8, 40.5, 0.9)}${disc(32.6, 40.5, 0.9)}${disc(28.5, 46.6, 0.9)}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.4"/>`,
      k.inlay('M17 28.6H33.4V37.4H17Z', INK.lacquer, 0.6),
      // The drawer, and the drawer in its false bottom, and the drawer in that.
      k.odd([
        k.part('M10.6 32L17 28.6H33.4L27 32Z', INK.lacquer, 0.8),
        k.part(s1, INK.umber, 0.8),
        k.shade(s1, 75, 1, 0.6),
        k.part('M10.6 32H27V40.8H10.6Z', INK.umber, 0.9),
        k.glint('M11.4 32.8H26.2', 0.5),
        k.inlay('M13 34.6H24.6V39.6H13Z', INK.lacquer, 0.5),
        k.part('M8.4 37.1L13 34.6H24.6L20 37.1Z', INK.lacquer, 0.7),
        k.part(s2, INK.umber, 0.7),
        k.shade(s2, 75, 0.9, 0.6),
        k.part('M8.4 37.1H20V42.1H8.4Z', INK.umber, 0.8),
        k.glint('M9 37.7H19.4', 0.45),
        k.inlay('M10.6 38.8H17.8V41.4H10.6Z', INK.lacquer, 0.4),
        k.part('M7.4 40.5L10.6 38.8H17.8L14.6 40.5Z', INK.lacquer, 0.6),
        k.part('M14.6 40.5L17.8 38.8V41.4L14.6 43.1Z', INK.umber, 0.6),
        k.part('M7.4 40.5H14.6V43.1H7.4Z', INK.umber, 0.7),
        `<path d="${disc(11, 41.8, 0.55)}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.3"/>`,
      ].join('')),
      k.pin(46.2, 21.6),
    ].join('');
  },

  // The Keystone. Two halves of an arch that were never meant to meet, one of brick and one of
  // stone, and the keystone a mason cut afterward to join them, like a piece of a puzzle.
  'the-keystone': (k) => {
    const left = 'M7.4 51.4A23.6 23.6 0 0 1 25.7 28.4L28.2 39.1A12.6 12.6 0 0 0 18.4 51.4Z';
    const right = 'M58.6 49.4A25.6 25.6 0 0 0 38.8 24.5L36.1 36.1A13.6 13.6 0 0 1 46.6 49.4Z';
    const key = 'M24.5 23L39.5 21.2L35.8 37.1Q32.1 39 28.4 40.1Z';
    return [
      k.part('M7.4 51.4L18.4 51.4L18.4 57.6L7.4 57.6Z', INK.oxblood, 1.1),
      k.line('M7.4 53.4L18.4 53.4M7.4 55.5L18.4 55.5M12.6 51.4L12.6 53.4M15.6 53.4L15.6 55.5M10.6 53.4L10.6 55.5M12.6 55.5L12.6 57.6M16.4 55.5L16.4 57.6', 0.6, INK.bone, 0.7),
      k.part('M46.6 49.4L58.6 49.4L58.6 57.6L46.6 57.6Z', INK.vellum, 1.1),
      k.shade('M52.6 49.4L58.6 49.4L58.6 57.6L52.6 57.6Z', 60, 1.3, 0.45),
      k.line('M46.6 53.6L58.6 53.6M52.4 53.6L52.4 57.6', 0.6, INK.lacquer, 0.6),
      k.part(left, INK.oxblood),
      k.line('M18.5 49.6L13.1 48.9M19.5 46.3L14.5 44M21.3 43.3L17.1 39.8M24 41L20.9 36.4M27.1 39.4L25.4 34.2M13.6 46.4L8.3 44.9M15.7 41.8L11 38.9M18.9 37.9L15.2 33.9M23.1 35.1L20.7 30.2M12.9 51.4A18.1 18.1 0 0 1 26.9 33.8', 0.6, INK.bone, 0.7),
      k.glint('M8.6 48.3A22.6 22.6 0 0 1 18 32.9', 0.8),
      k.part(right, INK.vellum),
      k.shade('M58.6 49.4A25.6 25.6 0 0 0 52.9 33.3L43.6 40.8A13.6 13.6 0 0 1 46.6 49.4Z', 60, 1.3, 0.45),
      k.line('M45.8 44.9L57.1 40.9M43.6 40.8L52.9 33.3M40.1 37.8L46.4 27.6', 0.7, INK.lacquer, 0.8),
      k.glint('M39.8 25.8A24.6 24.6 0 0 0 50.4 32', 0.8),
      k.part(key, INK.bone),
      k.shade('M34.6 22.1L39.5 21.2L35.8 37.1L33.3 38.6Z', 80, 1.4, 0.3),
      k.line('M26.1 24.4L38.1 22.6', 0.45, INK.lacquer, 0.45),
      // The jigsaw tabs.
      k.odd([
        k.tone('M27.3 31.3L25.3 31.8A2.4 2.4 0 1 0 25.8 33.9L27.8 33.5ZM37 27.9L39.1 28.3A2.4 2.4 0 1 1 38.6 30.5L36.6 30Z', INK.bone, 1),
        k.line('M26.4 31.5L25.3 31.8A2.4 2.4 0 1 0 25.8 33.9L26.9 33.7M37.9 28.1L39.1 28.3A2.4 2.4 0 1 1 38.6 30.5L37.4 30.2', 0.85),
      ].join('')),
      k.pin(12.4, 53.6),
    ].join('');
  },

  // The Courier. A letter folded into a crane, which has arrived on the feet of a carrier pigeon.
  courier: (k) => {
    const wing = 'M27.6 35.8L47.4 5.6L41.4 37.2Z';
    const toes = 'M30.2 55L25.6 56.2M30.2 55L26.8 57.4M30.2 55L29 58M30.2 55L33.2 56.4M37.5 54.6L34.1 56M37.5 54.6L35.3 57.4M37.5 54.6L37.1 57.8M37.5 54.6L40.5 55.8';
    return [
      k.part('M30.4 33L27.4 6.6L37.4 32.8Z', INK.vellum, 1),
      k.shade('M30.4 33L27.4 6.6L37.4 32.8Z', 70, 1.4, 0.35),
      k.part('M39.2 41.4L58.2 16.6L44.2 37.4Z', INK.bone, 1),
      k.shade('M41 40L58.2 16.6L44.2 37.4Z', 70, 1.3, 0.35),
      k.part('M22.4 38.4L32.6 30.6L44.2 37.4L34 45.2Z', INK.bone),
      k.tone('M22.4 38.4L44.2 37.4L34 45.2Z', INK.vellum, 0.9),
      k.shade('M22.4 38.4L44.2 37.4L34 45.2Z', 70, 1.4, 0.3),
      k.part('M23.6 39.4L10.6 14.6L29.4 41.8Z', INK.bone, 1),
      k.tone('M10.6 14.6L26.6 40.6L29.4 41.8Z', INK.vellum, 0.9),
      k.line('M10.6 14.6L26.6 40.6', 0.4, INK.lacquer, 0.6),
      k.part('M10.6 14.6L5.4 19.8L12.4 18.2Z', INK.vellum, 0.9),
      k.part(wing, INK.bone),
      k.tone('M47.4 5.6L34.6 36.6L41.4 37.2Z', INK.vellum, 0.9),
      k.line('M47.4 5.6L34.6 36.6', 0.45, INK.lacquer, 0.7),
      k.glint('M28.8 34.2L46.2 7.6', 0.6),
      k.fine(k.line('M31.6 31.2L33.4 31M34 30.9L36.2 30.6M34.2 27.2L37.8 26.8M36.8 23.2L39.6 22.9M39.4 19.2L41.2 19', 0.5, INK.lapis)),
      // The feet, which are not paper.
      k.odd([
        k.part('M31.8 44L33 44.2L31.6 50.4L30.9 55L29.6 54.8L30.4 50.2Z', INK.oxblood, 0.7),
        k.part('M35.4 43.8L36.6 43.6L37.9 49.6L38.2 54.6L36.9 54.6L36.7 49.8Z', INK.oxblood, 0.7),
        k.line(toes, 1.6, INK.lacquer),
        k.line(toes, 0.7, INK.oxblood),
        k.fine(k.line('M30.9 46.2L32.1 46.4M30.6 48.2L31.8 48.4M30.6 50.6L31.6 50.8M36.1 46.2L37.3 46M36.5 48.2L37.5 48M36.9 50.4L37.9 50.2', 0.3, INK.bone, 0.7)),
      ].join('')),
      k.pin(42.2, 14.6),
    ].join('');
  },
};
