import type { RelicId } from '../../game/types';
import { INK } from '../palette';
import type { RelicDraw } from './kit';

/**
 * Drawer M: the-hermit, isolation, looking-glass, hall-of-mirrors, haunted-ground, last-rites, the-undertaker, the-sacrificial-altar, offering, devils-contract, double-or-nothing, gambler.
 */

const n = (v: number) => Math.round(v * 10) / 10;
/** A round part as path data: a knob, a pip, a bezel. */
const disc = (x: number, y: number, r: number) => `M${n(x - r)} ${y}a${r} ${r} 0 1 0 ${n(2 * r)} 0a${r} ${r} 0 1 0 ${n(-2 * r)} 0Z`;
/** A row of dots as one stroke: rivets, hobnails, grains of granite. */
const dots = (pts: number[][], w: number, ink: string, opacity = 1) =>
  `<path d="${pts.map(([x, y]) => `M${x} ${y}h0`).join('')}" stroke="${ink}" stroke-width="${w}" stroke-linecap="round"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;

export const DRAWINGS: Partial<Record<RelicId, RelicDraw>> = {
  // The Hermit. A horn lanthorn with a pierced iron cap, still alight, and nobody carrying it.
  // Through the horn you can make out why: the hermit lives in it, and is warming their hands at the
  // candle.
  'the-hermit': (k) => {
    const bail = 'M20.8 23C20.8 12.4 24.6 6 31 5.4H33C39.4 6 43.2 12.4 43.2 23H42C42 13.4 38.6 7.2 33 6.6H31C25.4 7.2 22 13.4 22 23Z';
    const grip = 'M27.6 4.4H36.4A1.6 1.6 0 0 1 36.4 7.6H27.6A1.6 1.6 0 0 1 27.6 4.4Z';
    const cap = 'M19.4 23.4C23.6 21 27 18 28.8 14.8H35.2C37 18 40.4 21 44.6 23.4Z';
    const hat = 'M27.8 15A4.2 3.4 0 0 1 36.2 15Z';
    const horn = 'M20.4 25.8H43.6V48.6H20.4Z';
    const flame = 'M32 45C29.8 44.2 29.4 41.2 30.6 38.8C31.4 37.2 31.8 35.6 31.8 33.6C33.6 35.4 34.8 38 34.6 40.8C34.4 43.2 33.4 44.6 32 45Z';
    return [
      k.part(bail, INK.brass, 0.8),
      k.glint('M21.6 20C21.6 13 24.4 8.4 28.4 6.8', 0.5),
      k.part(grip, INK.umber, 1),
      k.glint('M28 5.4H34', 0.6),
      k.part(horn, INK.vellum),
      k.tone('M26.4 25.8H37.6V48.6H26.4Z', INK.gilt, 0.5),
      // The hermit, seen through the horn behind the candle, warming their hands at it.
      k.odd(k.fine([
        k.tone('M32 27.4C30.4 28.2 29.4 30 29.6 32C28.6 33 28 35 27.9 37.6C27.6 41.4 27.4 45 27.3 48.6H36.7C36.6 45 36.4 41.4 36.1 37.6C36 35 35.4 33 34.4 32C34.6 30 33.6 28.2 32 27.4Z', INK.lacquer, 0.6),
        k.tone('M30.9 31C30.9 29.9 31.4 29.3 32 29.3C32.6 29.3 33.1 29.9 33.1 31C33.1 32.1 32.6 32.7 32 32.7C31.4 32.7 30.9 32.1 30.9 31Z', INK.lacquer, 0.85),
        k.tone('M29.2 43.4C29.8 42.6 30.8 42.8 31 43.6C30.8 44.4 29.8 44.6 29.2 43.9ZM34.8 43.4C34.2 42.6 33.2 42.8 33 43.6C33.2 44.4 34.2 44.6 34.8 43.9Z', INK.vellum, 0.95),
      ].join(''))),
      k.tone('M30.6 45H33.4V48.6H30.6Z', INK.bone, 0.8),
      k.moves([
        k.inlay(flame, INK.gilt, 0.5),
        k.tone('M32 44Q30.4 42 31.6 39.8Q33.4 42 32 44Z', INK.bone, 0.95),
      ].join(''), 32, 45),
      k.shade('M38 25.8H43.6V48.6H38Z', 90, 1.3, 0.55),
      k.part('M19.6 25.8h1.8V48.6h-1.8ZM25.4 25.8h1.8V48.6h-1.8ZM36.8 25.8h1.8V48.6h-1.8ZM42.6 25.8h1.8V48.6h-1.8Z', INK.umber, 1),
      k.glint('M20.5 27V47.4', 0.6),
      k.part(cap, INK.umber),
      k.shade('M32 14.8H35.2C37 18 40.4 21 44.6 23.4H32Z', 75, 1.3, 0.6),
      k.fine(dots([[24.6, 21.4], [28.4, 20.6], [32, 20.4], [35.6, 20.6], [39.4, 21.4], [29.6, 17.4], [32, 17.2], [34.4, 17.4]], 1.1, INK.gilt)),
      k.glint('M21.6 22.6C24.6 20.6 27 18.2 28.6 15.6', 0.8),
      k.part(hat, INK.umber, 1),
      k.part('M18.6 23.2H45.4V26.2H18.6ZM18.6 48.2H45.4V51.4H18.6Z', INK.umber, 1.1),
      k.part('M20 51.4H44L45.6 55.6H18.4Z', INK.umber, 1.1),
      k.shade('M32 51.4H44L45.6 55.6H32Z', 90, 1.2, 0.5),
      k.glint('M20.4 24.2H30M20.4 49.6H28', 0.7),
      dots([[21.4, 23.6], [42.6, 23.6]], 2.2, INK.brass),
      k.pin(23.4, 53.4),
    ].join('');
  },

  // The Anchorite's Cell. A flake of whitewash off the wall of a cell, with the square and its one
  // point drawn on it in charcoal. Someone has hung a little curtain over it, for the point's privacy.
  isolation: (k) => {
    const face = 'M9.3 16.9L13.6 13.4L19 14L22.3 10.3L28.5 11.6L33.6 9.1L38.6 11L43.6 9.5L48.1 13.2L53.7 14L54.7 20.4L52.6 24.8L55.3 30.4L53.9 37.2L55.9 42.7L51.8 48.1L46.2 48.9L42.5 53L35.3 51.4L30.6 54.3L24.4 52L19.2 53.3L15.1 49.1L10.3 47.1L11.4 40.7L8.1 35.3L10.1 29.7L7.9 23.9Z';
    const back = face.replace(/([\d.]+) ([\d.]+)/g, (_, x, y) => `${n(+x + 2.2)} ${n(+y + 3.2)}`);
    const curtain = 'M20.6 19.8L30.2 19.6C29.4 26 30.4 34 29.6 42.8C27.8 43.8 25.8 43 24 43.8C22.6 44.2 21.4 43.6 20.4 44Z';
    return [
      k.part(back, INK.vellum),
      k.shade(back, 60, 1.1, 0.5),
      k.fine(dots([[55.6, 22], [56.2, 35], [56.8, 44.4], [50, 51], [40, 55.2], [29, 56], [19.4, 55], [14.6, 51]], 0.9, INK.bone, 0.7)),
      k.part(face, INK.bone),
      k.tone('M10.4 41.6C13 38.6 17 38.4 18.6 41.6C20 44.6 17.6 48.6 14.2 48.6C11.6 48.4 9.8 44.4 10.4 41.6Z', INK.vellum, 0.45),
      k.tone('M44 41.6C46.6 40 50.4 40.6 51.6 43.2C52.2 45.4 49.6 47.2 46.8 46.8C44.6 46.4 43 43.8 44 41.6ZM12.4 22.4C14.2 21 16.8 21.6 17.2 23.6C17.4 25.2 15.6 26.2 13.8 25.8C12.4 25.4 11.6 23.8 12.4 22.4Z', INK.vellum, 0.9),
      k.line('M44 41.6C46.6 40 50.4 40.6 51.6 43.2M12.4 22.4C14.2 21 16.8 21.6 17.2 23.6', 0.5, INK.lacquer, 0.6),
      k.fine(dots([[47, 21], [50.4, 30], [46.6, 35.4], [14.6, 33.6], [12.6, 38.2], [36, 46.6], [26.4, 47.8], [40.4, 15.4]], 0.8, INK.umber, 0.6)),
      k.tone('M44 49.6C47 46.6 52 46 54.6 43.4L56.6 43L52.4 48.6L46.6 49.4L42.8 53.6Z', INK.vellum, 0.6),
      k.line('M22.6 22.8L41.4 22.2L42 40.8L22.8 41.6Z', 1.3, INK.lacquer, 0.85),
      k.fine(k.line('M22 23.4L41 22.6M41.8 22.8L42.4 40M41.2 41.2L23.4 41.8', 0.5, INK.lacquer, 0.4)),
      `<path d="${disc(32.8, 31.8, 1.5)}" fill="${INK.lacquer}" opacity="0.9"/>`,
      k.line('M10.2 17.4L13.8 14.4L19.2 15L22.6 11.4L28.5 12.6', 0.6, INK.vellum, 0.8),
      // The curtain, on its rod, half drawn.
      k.odd([
        k.tone('M30.2 20C29.4 26 30.4 34 29.6 43L31.4 43.4C32.2 34.6 31.2 26.6 32 20.2Z', INK.lacquer, 0.3),
        k.inlay(curtain, INK.oxblood, 0.8),
        k.shade('M20.6 19.8L24 19.8V44L20.4 44ZM26.4 19.8L28 19.8V43.4L26.4 43.4Z', 80, 1.1, 0.55),
        k.line('M24 20.4C23.6 28 24.2 36 23.8 43.6M27.2 20.4C26.8 28 27.6 36 27.2 43.2', 0.5, INK.lacquer, 0.6),
        k.inlay('M19.4 18.6L44.6 18V19.4L19.4 20Z', INK.brass, 0.6),
        `<path d="${disc(19.2, 19.3, 1.1)}${disc(44.8, 18.7, 1.1)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.5"/>`,
        k.glint('M21 19H30', 0.5),
      ].join('')),
      k.pin(50.2, 18.4),
    ].join('');
  },

  // Dee's Black Mirror. Aztec obsidian, polished black, swung in a brass yoke on a walnut foot.
  // Someone has screwed a barrel bolt to its face, and shot it home, from this side.
  'looking-glass': (k) => {
    const yoke = 'M11.6 23.4C11.6 38.4 20.2 47.4 32 47.4C43.8 47.4 52.4 38.4 52.4 23.4H49.6C49.6 36.6 42.2 44.6 32 44.6C21.8 44.6 14.4 36.6 14.4 23.4Z';
    const foot = 'M17.4 55.4C17.4 53.2 24 51.8 32 51.8C40 51.8 46.6 53.2 46.6 55.4C46.6 57.4 40 58.4 32 58.4C24 58.4 17.4 57.4 17.4 55.4Z';
    return [
      k.part(yoke, INK.brass, 1.1),
      k.shade('M32 44.6C42.2 44.6 49.6 36.6 49.6 23.4H52.4C52.4 38.4 43.8 47.4 32 47.4Z', 60, 1.1, 0.55),
      k.part(foot, INK.umber),
      k.shade(foot, 90, 1.3, 0.5),
      k.glint('M21 54.4C24 53.4 28 53 32 53', 0.7),
      k.part('M29.6 47H34.4V48.6C36.2 49.4 36.2 51.6 34.4 52.4H29.6C27.8 51.6 27.8 49.4 29.6 48.6Z', INK.umber, 1),
      k.moves([
        k.part(disc(32, 24.4, 17.2), INK.brass),
        k.shade('M49.2 24.4C49.2 33.9 41.5 41.6 32 41.6V39.2C40.2 39.2 46.8 32.6 46.8 24.4Z', 50, 1, 0.6),
        k.inlay(disc(32, 24.4, 14.8), INK.lacquer, 0.8),
        k.tone('M46.8 24.4C46.8 32.6 40.2 39.2 32 39.2C37 36 40.6 30.6 41.2 24.4Z', INK.umber, 0.8),
        k.tone('M20 15.2C23.4 11.8 27.6 10 32 9.8L21.8 31.4C18.8 26.4 18.4 20 20 15.2Z', INK.bone, 0.12),
        k.glint('M19.4 18.6C21.2 14 25.4 10.6 30.4 9.8', 1.2),
        k.glint('M44.6 30.4C43.2 34 40.4 36.8 37.2 38', 0.6),
        k.glint('M16.6 19C18 14.6 21.6 10.8 26 9', 0.6),
        // The bolt, shot into a keeper on the bezel.
        k.odd([
          k.inlay('M33.4 29.8H43.6V34.2H33.4Z', INK.brass, 0.7),
          k.inlay('M46.2 29.6H49.4V34.4H46.2Z', INK.brass, 0.7),
          k.inlay('M35.6 31H48.2V33H35.6Z', INK.gilt, 0.6),
          k.inlay('M39 31.2V27.8C39 27.2 40.4 27.2 40.4 27.8V31.2Z', INK.gilt, 0.5),
          `<path d="${disc(39.7, 27.4, 1.2)}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.5"/>`,
          dots([[34.5, 30.8], [34.5, 33.2], [42.5, 30.8], [42.5, 33.2], [47.8, 30.5], [47.8, 33.5]], 0.7, INK.lacquer),
          k.glint('M36 31.6H45', 0.4),
        ].join('')),
      ].join(''), 32, 24.4),
      `<path d="${disc(13, 24.4, 2.2)}${disc(51, 24.4, 2.2)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.9"/>`,
      k.glint('M13 27C13.4 36 18.6 43.6 26.6 45.6', 0.7),
      k.pin(22.4, 55.2),
    ].join('');
  },

  // Hall of Mirrors. A magus's folding glass in three leaves, each showing the others, smaller and
  // smaller. At the far end of the hall a candle is burning that was never in front of it.
  'hall-of-mirrors': (k) => {
    const center = 'M21.2 50.6V17.6C21.2 11 26 6.6 32 6.6C38 6.6 42.8 11 42.8 17.6V50.6Z';
    const glass = (s: number) => {
      const p = (x: number, y: number) => `${n(32 + (x - 32) * s)} ${n(31 + (y - 31) * s)}`;
      return `M${p(23.8, 48)} L${p(23.8, 17.8)} C${p(23.8, 12.6)} ${p(27.6, 9.2)} ${p(32, 9.2)} C${p(36.4, 9.2)} ${p(40.2, 12.6)} ${p(40.2, 17.8)} L${p(40.2, 48)} Z`;
    };
    const wingL = 'M8.4 55V25.4C8.4 21.4 10.4 18.2 13.8 17C16.2 16.2 18.6 15.8 20.6 16V50.8Z';
    const wingR = 'M55.6 55V25.4C55.6 21.4 53.6 18.2 50.2 17C47.8 16.2 45.4 15.8 43.4 16V50.8Z';
    const glassL = 'M10.6 51.8V25.8C10.6 22.8 12.2 20.4 14.8 19.6C16 19.2 17.2 19 18.4 19V48.6Z';
    const glassR = 'M53.4 51.8V25.8C53.4 22.8 51.8 20.4 49.2 19.6C48 19.2 46.8 19 45.6 19V48.6Z';
    const silver = (d: string) => k.inlay(d, INK.lapis, 0.7) + k.tone(d, INK.bone, 0.14);
    return [
      k.part('M8.6 54h4v2.6c0 1-4 1-4 0ZM51.4 54h4v2.6c0 1-4 1-4 0ZM22.8 50h4v2.8c0 1-4 1-4 0ZM37.2 50h4v2.8c0 1-4 1-4 0Z', INK.umber, 1),
      k.part(wingL, INK.umber),
      k.shade(wingL, 80, 1.5, 0.45),
      silver(glassL),
      k.line('M12.4 49.6V27.6C12.4 25.2 13.6 23.4 15.6 22.6C16.2 22.4 16.6 22.3 17 22.3V47.4', 0.5, INK.vellum, 0.5),
      k.glint('M11.6 33L17 25.4', 0.7),
      k.part(wingR, INK.umber),
      k.shade(wingR, 80, 1.1, 0.6),
      silver(glassR),
      k.line('M51.6 49.6V27.6C51.6 25.2 50.4 23.4 48.4 22.6C47.8 22.4 47.4 22.3 47 22.3V47.4', 0.5, INK.vellum, 0.5),
      k.glint('M47 35L52.4 27.4', 0.6),
      k.part(center, INK.umber),
      k.shade(center, 80, 1.5, 0.45),
      k.line('M22.5 49.4V17.7C22.5 11.8 26.8 7.9 32 7.9C37.2 7.9 41.5 11.8 41.5 17.7V49.4', 0.5, INK.gilt, 0.8),
      silver(glass(1)),
      k.line(glass(0.72) + glass(0.48), 0.5, INK.vellum, 0.55),
      k.fine(k.line(glass(0.3), 0.4, INK.vellum, 0.5)),
      k.glint('M25.4 24L31.4 15.4M25.4 30L34.6 17', 0.8),
      // The candle that nobody lit in front of it.
      k.odd([
        k.tone(disc(32, 30.4, 3.4), INK.gilt, 0.3),
        k.inlay('M31.5 31.4H32.5V35H31.5Z', INK.bone, 0.3),
        k.inlay('M32 31.2C31 30.4 30.9 29.2 31.6 28.2C31.8 27.8 32 27.4 32 26.8C32.8 27.6 33.2 28.8 33 29.8C32.9 30.6 32.6 31 32 31.2Z', INK.gilt, 0.35),
      ].join('')),
      k.fine(`<path d="M20.5 21.6 h1.4 v3 h-1.4Z M20.5 43 h1.4 v3 h-1.4Z M42.1 21.6 h1.4 v3 h-1.4Z M42.1 43 h1.4 v3 h-1.4Z" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.4"/>`),
      k.pin(53.8, 50.6),
    ].join('');
  },

  // Haunted Ground. A walking boot, hobnailed, its laces undone. Somebody drew round it in chalk to
  // see whether it would move in the night, and it has.
  'haunted-ground': (k) => {
    const instep = 'C6.2 45.4 8.6 44.2 12.6 43.2C17.4 42 21.4 40.2 23.4 36.6C24.4 34.8 24.6 32.4 24.8 30L25.6 15.6C25.7 14 26.8 13 28.4 13H';
    const heel = 'C43.6 21 42.4 27 42.6 32C42.8 36 44.6 39 45.8 43C46.6 45.8';
    const tab = 'C38.6 9.6 39.8 7.6 41.6 7.6C43.4 7.6 44.4 9.6 44.2 13.4';
    const back = `41.4C43 13 44.2 14 44 15.6${heel} 46.8 48.4 46.4 50.8`;
    const tread = 'V56.6H34.2V52.2C33.4 52.6 32.4 52.8 31 52.8';
    const outline = `M8.8 52.8C5.6 52.4 4.4 49.6 5.4 47.4${instep}38.6${tab}${heel} 47.2 48.4 47.2 51.6${tread}Z`;
    return [
      // Where it stood when the chalk went round it.
      k.odd(`<path d="${outline}" transform="translate(10.2 -2.4)" fill="none" stroke="${INK.bone}" stroke-width="0.8" stroke-dasharray="1.8 1.3" stroke-linecap="round" opacity="0.9"/>`),
      k.part(`M38.6 13.4${tab}Z`, INK.umber, 1),
      `<path d="${disc(41.5, 10.4, 1.1)}" fill="${INK.lacquer}"/>`,
      k.part('M25.6 15.8C25 13.4 24 11.8 22.8 11C24.4 10.4 26.6 11.2 27.6 13Z', INK.umber, 0.9),
      k.part(`M8.8 50.8C6.8 50.6 5.2 49.2 5.6 47.4${instep}${back}Z`, INK.umber),
      k.shade(`M35.6 13H${back}H34.6C35.6 44 36 38 36 32Z`, 70, 1.3, 0.55),
      k.line('M13.4 43C11.2 44.8 10.6 48 11.4 50.6M24.2 34.4C27.4 39.6 29.6 45 30 50.6M44.8 40.4C40.6 42.6 37.6 46.4 36.8 50.6', 0.6, INK.lacquer, 0.8),
      k.line('M20.6 40.8C21.8 42.2 22.4 44 22.2 46M17.8 42C18.8 43.4 19.2 45 19 46.8', 0.5, INK.lacquer, 0.6),
      k.fine(k.line('M14.6 42.6C12.6 44.6 12 47.6 12.6 50.4', 0.4, INK.vellum, 0.5)),
      k.glint('M6.6 47C8.4 45.2 11.4 44 14.4 43.2', 1.1),
      k.glint('M27.4 16.4L26.8 30', 0.7),
      k.glint('M43.4 42C44.4 44.6 44.8 47 44.6 49.4', 0.5),
      k.part('M5.4 47.4C4.4 49.6 5.6 52.4 8.8 52.8H31C32.4 52.8 33.4 52.6 34.2 52.2V56.6H47.2V51.6C47.2 51 46.8 50.6 46.2 50.6H9C7.4 50.6 6 49.4 5.4 47.4Z', INK.umber, 1.1),
      k.shade(`M9 50.6H46.2C46.8 50.6 47.2 51 47.2 51.6${tread}H8.8Z`, 90, 1.1, 0.55),
      k.line('M34.6 53.8H46.8M34.6 55.2H46.8', 0.4, INK.lacquer, 0.6),
      k.fine(dots([[10.4, 51.8], [13.4, 51.8], [16.4, 51.8], [19.4, 51.8], [22.4, 51.8], [25.4, 51.8], [28.4, 51.8], [36.4, 56], [39.4, 56], [42.4, 56], [45.4, 56]], 0.9, INK.bone, 0.85)),
      dots([[25, 29.6], [25.2, 25], [25.4, 20.4], [25.6, 16.4]], 1.4, INK.brass),
      k.line('M25 29.6L27 27L25.2 25L27.2 22.4L25.4 20.4L27.4 18L25.6 16.4', 0.6, INK.vellum),
      k.line('M25 29.6C21.4 34 18.4 39 17.2 44.4C16.4 48 14 50.4 10.4 51.6C8 52.4 5.6 53 3.8 54M25.2 29.8C24 35.4 24.2 41 25.8 47', 0.6, INK.vellum),
      k.pin(41.5, 10.4),
    ].join('');
  },

  // Last Rites. The book of the rite, gilt-edged, open at its end. Its last leaf has been turned back
  // over the whole book and stitched to the first, so that finishing it is starting it.
  'last-rites': (k) => {
    const boards = 'M4.4 46.8L7.6 24.4C15 22.6 25 22.8 32 26.4C39 22.8 49 22.6 56.4 24.4L59.6 46.8C51 45.2 40.4 46 32 50.2C23.6 46 13 45.2 4.4 46.8Z';
    const left = 'M7 45L9.6 25.6C17 24.2 26 24.8 32 28.4V48.4C25.6 44.6 15.6 43.8 7 45Z';
    const right = 'M57 45L54.4 25.6C47 24.2 38 24.8 32 28.4V48.4C38.4 44.6 48.4 43.8 57 45Z';
    const leaf = 'M32 28.4C30.8 19.4 24.8 13.4 18.6 13.6C13.2 13.8 9.8 18.8 9.6 25.6L7 45C7.2 38.6 9.6 33.4 14.4 32.6C20.6 31.6 28 37.2 32 48.4Z';
    const under = 'M32 48.4C28 37.2 20.6 31.6 14.4 32.6C9.6 33.4 7.2 38.6 7 45C15.6 43.8 25.6 44.6 32 48.4Z';
    return [
      k.part(boards, INK.lacquer),
      k.part(left, INK.bone, 1),
      k.part('M7 45C15.6 43.8 25.6 44.6 32 48.4V50C25.6 46.4 15.4 45.6 6.8 46.6Z', INK.gilt, 0.8),
      k.part(right, INK.vellum, 1),
      k.fine(k.line('M36 30.2C40 28 45 29.6 49 27.6M35.6 34C40.6 31.6 44 34 50.6 31.2M35.2 38.6C40 36 46 38.4 52 35.6M34.8 43C40 40.6 46.4 43 53.6 40.4', 0.5, INK.lapis, 0.55)),
      k.shade('M32 28.4C38 24.8 47 24.2 54.4 25.6L55 30C47 29 38 30 32 33Z', 0, 1.3, 0.3),
      k.part('M57 45C48.4 43.8 38.4 44.6 32 48.4V50C38.6 46.4 48.6 45.6 57.2 46.6Z', INK.gilt, 0.8),
      k.tone(under, INK.umber, 0.7),
      k.part(leaf, INK.bone),
      k.shade('M32 28.4C30.8 19.4 26.4 15.2 22.4 14.2C25.6 19.4 27.6 30 32 48.4Z', 20, 1.3, 0.45),
      k.fine(k.line('M14 22C16 18.4 19.6 17 22.6 17.6M13.2 25.6C15.4 21.8 19.4 20.6 23.2 21.4M12.6 29C14.8 25.6 19.4 24.4 23.8 25.4', 0.5, INK.lacquer, 0.4)),
      k.glint('M11.4 24C12 19 15 15.6 19 15.4', 1),
      `<path d="M31.4 49.4L30.4 56.4L31.8 55L33.2 56.6L33 49.6Z" fill="${INK.lapis}" stroke="${INK.lacquer}" stroke-width="0.7" stroke-linejoin="round"/>`,
      // The stitches joining the last leaf to the first.
      k.odd([
        k.line('M8 26.4L11 28.2M7.6 29.4L10.6 31.2M7.2 32.4L10.2 34.2M6.8 35.4L9.8 37.2M6.6 38.4L9.4 40.2M6.4 41.4L9 43.2', 0.9, INK.oxblood),
        k.line('M11 28.2L7.6 29.4M10.6 31.2L7.2 32.4M10.2 34.2L6.8 35.4M9.8 37.2L6.6 38.4M9.4 40.2L6.4 41.4', 0.4, INK.oxblood, 0.6),
        k.line('M9 43.2C7.4 45.4 6 47.8 4.6 51.8', 0.5, INK.oxblood),
        `<path d="${disc(4.5, 52.2, 0.7)}" fill="${INK.oxblood}"/>`,
      ].join('')),
      k.pin(51.6, 29.4),
    ].join('');
  },

  // The Undertaker. A small iron spade with an ash handle, for laying stones to rest and never for
  // burying them. It has brought a pillow of its own, buttoned, with a tassel at each corner.
  'the-undertaker': (k) => {
    const blade = 'M26 32.8L29.2 36L24.8 40.9L28 45.9C28.2 46.2 28.2 46.6 27.9 46.8L19.5 54.1C16.9 56.2 12.2 56.3 8.2 53.8C5.7 49.8 5.8 45.1 7.9 42.5L15.2 34.1C15.4 33.8 15.8 33.8 16.1 34L21.1 37.2Z';
    const grip = 'M41.4 18.3C41 14.5 41.8 11.1 44.5 9L45.6 7.9L54.1 16.4L53 17.5C50.9 20.2 47.5 21 43.7 20.6ZM44.5 17.5C43.7 14.7 43.9 12.7 45.5 11.1L50.9 16.5C49.3 18.1 47.3 18.3 44.5 17.5Z';
    const bar = 'M43.2 8.9L53.1 18.8C53.7 19.3 54.4 19.2 55 18.6L55.8 17.8C56.4 17.2 56.5 16.5 56 15.9L46.1 6C45.5 5.5 44.8 5.6 44.2 6.2L43.4 7C42.8 7.6 42.7 8.3 43.2 8.9Z';
    const pillow = 'M11.2 41.6C14 42.4 17.6 42.4 20.4 41.6C21.2 44.4 21.2 48 20.4 50.8C17.6 50 14 50 11.2 50.8C10.4 48 10.4 44.4 11.2 41.6Z';
    return [
      k.part('M26.2 33.6L41.7 18.1L43.9 20.3L28.4 35.8Z', INK.vellum, 1.1),
      k.shade('M27.3 34.7L42.8 19.2L43.9 20.3L28.4 35.8Z', 45, 0.9, 0.5),
      k.fine(k.line('M30.1 32.6L35 27.7M35.9 25.7L41 20.6', 0.4, INK.umber, 0.7)),
      k.glint('M28.5 32.5L41.2 19.8', 0.6),
      k.part(grip, INK.vellum, 1.1),
      k.part(bar, INK.vellum, 1.1),
      k.shade('M43.8 6.6L55.4 18.2L54 19.6L42.4 8Z', 45, 0.9, 0.55),
      k.glint('M46.2 7.3L52.6 13.7', 0.7),
      k.part(blade, INK.umber),
      k.shade('M21.4 42.3L26.9 47.8L19.5 54.1C16.9 56.2 12.2 56.3 8.2 53.8L9.1 54.6Z', 45, 1.2, 0.6),
      k.inlay('M15.2 34.1C15.7 33.6 16.1 33.7 16.4 34L28 45.6C28.3 45.9 28.4 46.3 27.9 46.8L26.9 47.8L14.2 35.1Z', INK.umber, 0.7),
      k.glint('M14.4 36.8L8.9 42', 0.9),
      k.line('M7.4 43.9C6.1 46.8 6.2 50.4 8.4 53.6C11.6 55.6 15.4 55.8 18.1 54.6', 0.8, INK.bone, 0.75),
      dots([[25.2, 36.8]], 1.1, INK.bone, 0.8),
      // Its pillow.
      k.odd([
        k.tone('M12.4 43C15.2 43.8 18.8 43.8 21.6 43C22.4 45.8 22.4 49.4 21.6 52.2C18.8 51.4 15.2 51.4 12.4 52.2Z', INK.lacquer, 0.4),
        k.inlay(pillow, INK.bone, 0.8),
        k.shade('M20.4 41.6C21.2 44.4 21.2 48 20.4 50.8C17.6 50 14 50 11.2 50.8Z', 45, 1, 0.4),
        k.line('M13.6 44L18 48.4M18 44L13.6 48.4', 0.45, INK.vellum),
        dots([[15.8, 46.2]], 1.6, INK.oxblood),
        k.line('M11.2 41.6L9.8 40.2M20.4 41.6L21.8 40.2M11.2 50.8L9.8 52.2M20.4 50.8L21.8 52.2', 0.8, INK.oxblood),
        dots([[9.5, 39.9], [22.1, 39.9], [9.5, 52.5], [22.1, 52.5]], 1.5, INK.oxblood),
        k.glint('M11.9 48.6C11.5 46.6 11.5 44.6 11.9 42.8', 0.6),
      ].join('')),
      k.pin(46, 9),
    ].join('');
  },

  // The Sacrificial Altar. A low slab of granite from a ruined temple, a groove worn across it, lichen
  // on its feet. Someone began to cut a name into one corner, thought better of it, and left the chisel.
  'the-sacrificial-altar': (k) => {
    const top = 'M6 30L46 30L57 20L17 20Z';
    const front = 'M6 30H46V40.4H6Z';
    const side = 'M46 30L57 20V30.4L46 40.4Z';
    const groove = 'M11.6 23.8C24 23 38 25.2 51.8 24L50.8 26.8C38 28 24 25.8 10.6 26.6Z';
    const feet = 'M19.6 40L24.4 35.6V48.6L19.6 53ZM42.6 40L47.4 35.6V48.6L42.6 53Z';
    const grain = [[20, 22.4], [27, 21.6], [35, 22.8], [44, 21.8], [50, 22.6], [14, 28.2], [24, 28.6], [33, 28.8], [41, 28.2], [9, 34], [17, 36.6], [26, 33.2], [31, 37.4], [39, 34.6], [45, 37.4], [12.6, 44], [15.4, 49], [37, 43], [40.4, 48.6], [21.6, 31.6], [47, 26]];
    return [
      k.part('M10.6 40H19.6V53H10.6ZM33.6 40H42.6V53H33.6Z', INK.vellum, 1.1),
      k.part(feet, INK.vellum, 1),
      k.shade(feet, 70, 1, 0.65),
      k.tone('M10.6 47H19.6V53H10.6ZM33.6 47H42.6V53H33.6Z', INK.umber, 0.25),
      k.tone('M34 48C36 46.4 39 47.4 40 49.6C41 51.6 42.6 52 42.6 53H33.6ZM43 47C44.6 45.6 46.4 44.6 47.4 45V48.6L43.4 52.4Z', INK.verdigris, 0.75),
      k.part(front, INK.vellum),
      k.tone('M6 37H46V40.4H6Z', INK.umber, 0.2),
      k.part(side, INK.vellum),
      k.shade(side, 70, 1.1, 0.6),
      k.tone('M50 36.4C52 33.6 54.6 31 57 30.4L46 40.4C47 39 48.4 37.8 50 36.4Z', INK.verdigris, 0.7),
      k.part(top, INK.bone),
      k.tone(groove, INK.umber, 0.6),
      k.shade(groove, 20, 0.9, 0.55),
      k.line(groove, 0.6, INK.lacquer, 0.8),
      k.glint('M11.6 27.2C24 26.4 38 28.6 50.6 27.4', 0.6),
      k.tone('M50.6 26.4L52.4 24.8L51.8 29Z', INK.lacquer, 0.6),
      k.fine(dots(grain, 0.8, INK.lacquer, 0.55)),
      k.fine(dots(grain.map(([x, y]) => [n(x + 2.6), n(y + 0.8)]), 0.7, INK.bone, 0.5)),
      k.glint('M7.6 30.8H44.8', 0.7),
      k.glint('M18 20.8H55', 0.6),
      // The chisel, left where the name was begun.
      k.odd([
        k.part('M12.8 28.8L15.8 27.8L10.8 13.4L7.8 14.4Z', INK.umber, 1.1),
        k.shade('M9.3 13.9L10.8 13.4L15.8 27.8L14.3 28.3Z', 70, 0.9, 0.6),
        k.part('M6 15.2L12.4 13L11.4 10.2C10.4 8.8 6.8 9.4 5.8 11Z', INK.umber, 1.1),
        k.glint('M8.8 15.2L13.2 27.6', 0.7),
        k.glint('M6.8 11.6C7.6 10.6 9.2 10.2 10.4 10.6', 0.6),
        k.inlay('M16.8 26.8L19.2 26L19 27.8ZM10.6 29.6L12.6 30.2L11 31.2ZM17.6 29.6L19.8 30L18.2 31Z', INK.bone, 0.4),
        k.line('M16 28.6C17 28.2 17.8 28.4 18.4 29', 0.8, INK.lacquer, 0.8),
      ].join('')),
      k.pin(41, 35.4),
    ].join('');
  },

  // The Offering. An empty plinth of veined marble from a chapel, with a little brass label and
  // nothing on it. The nothing is kept under a glass dome, so that it does not get dusty.
  offering: (k) => {
    const dome = 'M19.8 24.8C19.6 18.8 20.2 13.8 23.6 11.4C26.2 9.6 28.8 9 32 9C35.2 9 37.8 9.6 40.4 11.4C43.8 13.8 44.4 18.8 44.2 24.8C39.6 26.2 24.4 26.2 19.8 24.8Z';
    const die = 'M19 50.4V31.2H45V50.4Z';
    return [
      k.part('M12.4 56.6H51.6V52.6H12.4Z', INK.bone),
      k.shade('M38 52.6H51.6V56.6H38Z', 90, 1.2, 0.4),
      k.part('M15 52.6H49C49 51.2 48.2 50.4 47 50.4H17C15.8 50.4 15 51.2 15 52.6Z', INK.bone, 1),
      k.part(die, INK.bone),
      k.line('M20.6 34.2C23.2 36.8 25 40.4 29 42.4C31 43.4 31.8 46.4 31.4 50.4M38.6 31.6C37.4 35.4 40.4 38.8 39.4 43.6M42.8 41.4C41.6 44.4 43 47.2 42.2 50.4', 0.5, INK.vellum, 0.9),
      k.shade('M38.6 31.2H45V50.4H38.6Z', 90, 1.3, 0.4),
      k.inlay('M27.4 38.6H36.6V42.4H27.4Z', INK.brass, 0.7),
      dots([[28.6, 40.5], [35.4, 40.5]], 0.7, INK.lacquer),
      k.part('M15.6 31.2H48.4V28.8C48.4 27.8 47.6 27 46.6 27H17.4C16.4 27 15.6 27.8 15.6 28.8Z', INK.bone, 1.1),
      k.shade('M40 27H46.6C47.6 27 48.4 27.8 48.4 28.8V31.2H40Z', 90, 1.2, 0.4),
      k.part('M14.2 27L16.8 24H47.2L49.8 27Z', INK.vellum, 1),
      k.glint('M19.8 32.6V48.8', 0.6),
      k.glint('M16.6 52H30', 0.5),
      k.part('M18 25C18 23.8 24.4 23 32 23C39.6 23 46 23.8 46 25C46 26.2 39.6 27 32 27C24.4 27 18 26.2 18 25Z', INK.umber, 0.9),
      // The dome, over the nothing.
      k.odd([
        k.tone(dome, INK.bone, 0.1),
        k.line('M20 24.4C24.6 23.2 39.4 23.2 44 24.4', 0.4, INK.lacquer, 0.4),
        k.line(dome, 1.8, INK.vellum, 0.25),
        k.line(dome, 0.7),
        k.tone(disc(32, 7.4, 1.6), INK.bone, 0.35),
        k.line(disc(32, 7.4, 1.6), 0.6),
        k.glint('M22.2 22.6C21.8 18.4 22.2 15.2 23.4 13.2', 1.3),
        k.glint('M24.8 21.8C24.6 19 24.8 16.6 25.4 15', 0.5),
        k.glint('M25.6 11.2C27.4 10.2 29.2 9.8 31 9.6', 0.9),
        k.glint('M42.2 14.4C42.7 16.4 42.8 18.8 42.8 20.8', 0.7),
        k.glint('M31.2 6.8L31.8 6.4', 0.6),
      ].join('')),
      k.pin(17, 54.6),
    ].join('');
  },

  // Faust's Contract. Vellum, sealed and signed, with a scorch along one edge. The fine print runs
  // off the foot of the page and goes on, and on, and is still rolled up at the end.
  'devils-contract': (k) => {
    const sheet = 'M7.6 9.4L30.6 7.2C31.8 8.2 33 7.2 34.2 8C35.4 8.8 36.2 7.6 37.6 8.4C38.8 9.2 39 10.6 40.2 11.2C41.4 11.8 41 13.4 41.6 14.6C42 15.6 41.8 16.6 42.4 17.2L44 36.6L23.4 38.4C23.4 40.8 23.8 43 25.8 44.2C28.8 45.8 36 45.8 45 44.8V53.6C36 54.6 26 54.8 20.6 52.6C15 50.4 13.4 45 13.6 39.3L10 39.6Z';
    const roll = 'M44 45C44 43.6 45.2 43 46.6 43C48 43 49.2 43.6 49.2 45V53.6C49.2 55 48 55.6 46.6 55.6C45.2 55.6 44 55 44 53.6Z';
    return [
      k.part(sheet, INK.vellum),
      k.tone('M28.6 7.4L30.6 7.2C31.8 8.2 33 7.2 34.2 8C35.4 8.8 36.2 7.6 37.6 8.4C38.8 9.2 39 10.6 40.2 11.2C41.4 11.8 41 13.4 41.6 14.6C42 15.6 41.8 16.6 42.4 17.2L42.8 22C41 17.6 37.6 12.6 28.6 7.4Z', INK.umber, 0.6),
      k.line('M31 8.6C32 9.2 33.2 8.6 34 9.2C35.4 10 36.4 9 37.4 9.6C38.4 10.4 38.6 11.6 39.6 12.2C40.4 12.8 40.2 14.4 40.8 15.4', 0.6, INK.lacquer, 0.5),
      k.line('M12.8 14L26.6 12.8', 1.1, INK.lacquer, 0.8),
      k.line('M12 18.2L38.8 15.8M12.3 21.4L39.1 19M12.6 24.6L39.4 22.2M12.9 27.8L39.6 25.4M13.2 31L30 29.6', 0.5, INK.lacquer, 0.55),
      k.line('M24 35.4C26 33.2 27.4 34.4 28.6 35.8C30 33.8 31.8 33.2 33 35C34 36.2 36 34.8 37.2 34.2', 0.7),
      k.glint('M9 11L28 9.1', 0.8),
      `<path d="M38 36.8L36.6 42.6L38.2 41.6L39.2 43.2L40 37ZM40.8 36.6L41.6 42.4L42.6 41L44 41.8L42.6 36.4Z" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="0.6" stroke-linejoin="round"/>`,
      k.inlay(disc(40.4, 34.2, 3.2), INK.oxblood, 0.8),
      k.line(disc(40.4, 34.2, 1.8), 0.5, INK.lacquer, 0.6),
      k.glint('M38.4 32.6C39 31.8 40 31.4 41 31.6', 0.5),
      // The fine print, which runs on off the foot of the page.
      k.odd([
        k.shade('M15 39.4H22.2V44.6C19.6 45.2 16.8 45 15.2 44.6Z', 0, 1, 0.65),
        k.shade('M24.6 45.8C29 47.2 36 47.2 43.4 46.4V52.2C36 53.2 27 53.4 21.4 51.4C19.2 50.4 17.6 48.8 16.6 46.8Z', 90, 1, 0.65),
        k.part(roll, INK.vellum, 1),
        k.shade('M46.6 43C48 43 49.2 43.6 49.2 45V53.6C49.2 55 48 55.6 46.6 55.6Z', 90, 0.8, 0.6),
        k.line('M46.6 44C45.6 44 45.4 45.2 46.4 45.4C47.6 45.6 47.8 43.6 46.4 43.4', 0.4),
      ].join('')),
      k.pin(11.6, 12.6),
    ].join('');
  },

  // Crowley's Wager. A money pig in red slipware, broken in two for a stake of double or nothing.
  // There was nothing in it but a moth, which is leaving.
  'double-or-nothing': (k) => {
    const bl = 'L28.3 46.2L29.8 42.7L27.3 39.4L29.7 35.7L27.2 32.7L29.4 29.3';
    const br = 'L35.4 46L37.6 42.9L35.9 39.1L39 36L37.3 32.5L40.2 29.7';
    const left = `M27.6 26.4C21.6 26.9 15.9 29 13 32.5L11.1 34.7L6.3 35.8C5.1 36.1 4.6 37.9 4.8 39.4C5 41 5.9 42.6 7.1 42.6L12.3 42.5C14.3 45.6 18.1 47.6 22.1 48.2C24.6 48.4 27.2 48.3 29.6 48${bl}Z`;
    const right = `M39.1 26.4C46.3 27.2 52.6 30 54.6 34.5C55.7 37 55.3 40.4 54 42.7C51.5 47 45.1 48.7 36.2 48${br}Z`;
    return [
      k.part('M17.1 29.6C17 27.2 17.6 25 18.8 23.4C20.2 25.4 21.4 27.2 21.9 28.8ZM22.1 48L26.2 48.2L26.5 51.7L22.5 52ZM40.7 48L44.5 47.7L44.1 51.9L40.4 51.6Z', INK.oxblood, 1),
      k.part(left, INK.oxblood),
      k.shade('M12.3 42.5C14.3 45.6 18.1 47.6 22.1 48.2C24.6 48.4 27.2 48.3 29.6 48L28.3 46.2L28.9 43.1L12.1 41.1Z', 30, 1.2, 0.5),
      k.inlay('M6.7 35.8A2 3.4 0 0 1 6.7 42.6A2 3.4 0 0 1 6.7 35.8Z', INK.oxblood, 0.8),
      dots([[6.2, 38.2], [6.5, 40.4]], 0.8, INK.lacquer),
      dots([[13.9, 36.3]], 1.2, INK.lacquer),
      k.part('M12.7 32.9C11.6 29.9 11.5 27.4 12.2 25C14.6 26.3 16.7 28 18 30.2Z', INK.oxblood, 1),
      k.part(right, INK.oxblood),
      k.tone(`M36.2 48${br}L39.1 26.4L42.9 27.1L41.6 30.1L42.1 33L40.2 36.1L41.1 39.6L39.1 43L39.8 46.4L39.3 48.1Z`, INK.lacquer, 0.55),
      k.line(`M29.6 48${bl}L27.6 26.4M36.2 48${br}L39.1 26.4`, 1.4, INK.vellum),
      k.shade('M38.5 48.2C45.4 48.5 51.6 46.8 54 42.7C55.3 40.4 55.7 37 54.6 34.5L39.4 39.8Z', 30, 1.2, 0.5),
      k.part('M15.9 46.4Q18.2 47.6 20.5 47.3L21.1 52.8L16.6 53.2ZM46.1 47.2Q48.4 47 50.5 45.9L49.9 53.1L45.6 52.8Z', INK.oxblood, 1),
      k.fine(k.line('M12.7 40.3C16.7 43.1 22.1 44.4 27.6 44M40.2 44.4C45.6 44.6 50.3 43.2 53.4 40.4', 0.7, INK.bone, 0.75)),
      k.glint('M14.1 33.3C17.2 30.1 21.5 28.3 25.8 27.6M42.1 28C47 29 51.3 31.1 53.4 34.2', 1),
      k.line('M54.8 36.7C56.8 36.1 58.4 37.1 58.1 38.6C57.8 40 56.1 39.8 56.2 38.6C56.3 37.6 57.7 37.3 58.5 35.9', 0.9, INK.oxblood),
      k.line('M39.5 26.5L43.1 27.1', 1),
      // The moth.
      k.odd(k.moves([
        k.inlay('M32.4 15.8C29.4 16 26.8 17.6 27.4 19.6C29.2 20.4 31.6 18.6 32.6 16.8ZM33.6 15.8C36.6 16 39.2 17.6 38.6 19.6C36.8 20.4 34.4 18.6 33.4 16.8ZM32.4 13.6C29.6 10.4 25.6 9.4 23.8 10.6C23.4 13 26.4 15.8 32.2 15.6ZM33.6 13.6C36.4 10.4 40.4 9.4 42.2 10.6C42.6 13 39.6 15.8 33.8 15.6Z', INK.vellum, 0.6),
        k.line('M26.4 12.2C28 12.2 29.6 13 30.8 14.2M39.6 12.2C38 12.2 36.4 13 35.2 14.2', 0.5, INK.umber, 0.8),
        dots([[27.6, 11.4], [38.4, 11.4]], 1, INK.umber),
        k.line('M33 13.6V17.2', 1.8, INK.umber),
        k.line('M32.6 13C32 11.4 31 10.4 29.8 10M33.4 13C34 11.4 35 10.4 36.2 10', 0.4),
      ].join(''), 33, 15.4)),
      k.pin(47.6, 33.6),
    ].join('');
  },

  // Cardano's Dice. A pair in old bone, worn round at the corners by a lifetime at the tables. One of
  // them has come to rest on its corner, on the other, and stays there, which Cardano would have enjoyed.
  gambler: (k) => {
    const front = 'M16.1 52.4L16.1 33.4L33.9 39L33.9 58Z';
    const side = 'M45.9 49.6L33.9 58L33.9 39L45.9 30.7Z';
    const top = 'M28.1 25L45.9 30.7L33.9 39L16.1 33.4Z';
    const low = 'M31 32L20.3 27.2L30.8 22.5L41.5 27.3Z';
    const upL = 'M20.3 27.2L20.5 13.8L31 9.1L30.8 22.5Z';
    const upR = 'M41.5 27.3L30.8 22.5L31 9.1L41.7 13.9Z';
    const pip = (pts: number[][], r: number, ink: string = INK.lacquer) => `<path d="${pts.map(([x, y]) => disc(x, y, r)).join('')}" fill="${ink}"/>`;
    return [
      k.part(front, INK.bone),
      k.part(side, INK.vellum),
      k.shade(side, 75, 1.2, 0.5),
      k.part(top, INK.bone),
      pip([[20.5, 49], [20.5, 39.5], [29.4, 51.8], [29.4, 42.4]], 1.5),
      pip([[42.9, 47], [36.9, 41.7]], 1.4),
      `<ellipse cx="31" cy="32.4" rx="2.4" ry="1.4" fill="${INK.oxblood}"/>`,
      k.tone('M31.4 32.2C33.8 31.8 36.8 32.4 38 33.4C36 34.4 32.8 34.2 31.2 33.2Z', INK.lacquer, 0.4),
      k.glint('M17.2 34.6V51', 0.8),
      k.glint('M18.4 33.2L28.2 26.2', 0.8),
      // The other die, balanced on its corner.
      k.odd(k.moves([
        k.part(low, INK.vellum, 1.1),
        k.shade(low, 20, 1, 0.6),
        k.part(upL, INK.bone, 1.1),
        k.part(upR, INK.bone, 1.1),
        k.shade(upR, 75, 1.4, 0.35),
        pip([[30.9, 29.6], [30.8, 24.9]], 1.1),
        pip([[23, 22.6], [23.1, 15.9], [28.2, 20.3], [28.3, 13.6]], 1.1),
        pip([[36.2, 18.2]], 1.8, INK.oxblood),
        k.glint('M21.4 26V15', 0.7),
        k.glint('M22 13.2L30 9.8', 0.7),
      ].join(''), 31, 32)),
      k.pin(18.6, 46),
    ].join('');
  },
};
