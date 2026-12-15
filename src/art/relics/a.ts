import type { RelicId } from '../../game/types';
import { INK } from '../palette';
import type { RelicDraw } from './kit';

/**
 * Drawer A: opening-move, perpetuity, spirit-lantern, second-life, the-phoenix, night-shift, first-light, the-tallow-candle, furnace, bellows, the-second-sun, ashes-to-ashes.
 */

const n = (v: number) => Math.round(v * 10) / 10;
/** A round part as path data: a ball, a coin, a bubble. `cw` 1 winds it the other way, to cut a hole. */
const disc = (x: number, y: number, r: number, cw = 0) =>
  `M${n(x - r)} ${y}a${r} ${r} 0 1 ${cw} ${n(2 * r)} 0a${r} ${r} 0 1 ${cw} ${n(-2 * r)} 0Z`;
/** The same outline seen in a looking-glass, for the things that come in pairs: hands, wings.
 *  Absolute M, L, C, Q, H and V only. */
const flip = (d: string) => {
  let c = '';
  let i = 0;
  return d.replace(/[A-Z]|[\d.]+/g, (t) => {
    if (t >= 'A') {
      c = t;
      i = 0;
      return t;
    }
    return c === 'H' || (c !== 'V' && i++ % 2 === 0) ? String(n(64 - Number(t))) : t;
  });
};
/** The rays round a sun, as strokes from r1 out to r2 and r3 by turns. */
const spokes = (x: number, y: number, r1: number, r2: number, r3: number, count: number) => {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? r3 : r2;
    d += `M${n(x + Math.cos(a) * r1)} ${n(y + Math.sin(a) * r1)}L${n(x + Math.cos(a) * r)} ${n(y + Math.sin(a) * r)}`;
  }
  return d;
};
export const DRAWINGS: Partial<Record<RelicId, RelicDraw>> = {
  // The First Ember. An iron strike-a-light with curled ends and its honey-colored flint. Every
  // first fire of the night was struck off this flint, and it has been given a sticking plaster.
  'opening-move': (k) => {
    const steel = 'M16 32Q14.4 32.4 13.2 33.8Q13.1 36.4 15 38.4Q17.8 39.3 20.6 37.7Q22.9 35.3 22.9 31.7Q22 28.2 18.7 26.2Q14.9 25 11 26.6Q7.5 28.7 6 32.9Q4.5 37.1 5.6 41.7Q6.7 46.5 10.6 49.6Q15.5 51.9 21.7 52.2Q26.9 52.8 32 52.7Q37.1 52.8 42.3 52.2Q48.5 51.9 53.4 49.6Q57.3 46.5 58.4 41.7Q59.5 37.1 58 32.9Q56.5 28.7 53 26.6Q49.1 25 45.3 26.2Q42 28.2 41.1 31.7Q41 35.3 43.4 37.7Q46.2 39.3 49 38.4Q50.9 36.4 50.8 33.8Q49.5 32.4 48 32L47.2 33.2Q48.2 33.5 48.8 34.2Q48.8 35.2 47.8 36Q46.7 36.4 45.4 35.5Q44.4 34.2 44.5 32.3Q44.9 30.6 46.7 29.8Q48.8 29.2 51 30.2Q52.8 31.6 53.6 34.3Q54.3 37.3 53.6 40.3Q53.2 43.2 50.6 44.8Q47 45.8 41.7 45.8Q36.9 46.1 32 46.1Q27.2 46.1 22.3 45.8Q17 45.8 13.4 44.8Q10.8 43.2 10.4 40.3Q9.7 37.3 10.4 34.3Q11.2 31.6 13 30.2Q15.2 29.2 17.3 29.8Q19.1 30.6 19.5 32.3Q19.6 34.2 18.6 35.5Q17.3 36.4 16.2 36Q15.2 35.2 15.2 34.2Q15.9 33.5 16.8 33.2Z';
    const flint = 'M22.1 44Q20.9 40.2 22.7 36.7Q23.3 33.1 26.4 31.1Q28.8 28.3 32.4 28.3Q35.8 27.8 38.2 30.2Q40.9 32 40.9 35.3Q41.9 38.9 40 42Q39.2 45.8 35.9 48Q28.8 46.8 22.1 44Z';
    return [
      k.part(steel, k.finish(INK.umber, 'silver')),
      k.shade(steel, 35, 1.3, 0.55),
      k.glint('M6.6 38Q6.7 29.7 14 27.2M44.4 29Q48.2 26.3 53 28.4', 1),
      k.line('M14 51.4Q32 53.2 50 51.4', 0.7, INK.bone, 0.6),
      // The sparks off the strike.
      k.line('M40.6 45.4L45.6 42.8M41.2 47L47.6 46.2M40.6 43.4L43.6 40.6', 0.9, INK.gilt),
      `<path d="${disc(48.4, 42.4, 0.7)}${disc(50.6, 45.4, 0.6)}${disc(46.2, 39.2, 0.6)}" fill="${INK.gilt}"/>`,
      k.moves([
        k.part(flint, INK.vellum),
        k.inlay('M22.7 36.7Q23.3 33.1 26.4 31.1Q28.8 28.3 32.4 28.3L34 29.6Q29.6 30.4 27.4 33Q25.4 35.4 24.2 37.6Z', INK.bone, 0.5),
        k.shade('M38.2 30.2Q40.9 32 40.9 35.3Q41.9 38.9 40 42Q39.2 45.8 35.9 48L31.3 46.7L36.3 38.1Z', 85, 1.3, 0.45),
        k.fine(k.line('M24.7 41.9Q29.2 41.1 33.8 43.9M25.3 44.3Q29.6 43.5 33.5 46.1M29.7 30.9Q33.6 30.3 36.3 32.6', 0.45)),
        k.glint('M24.2 35.5L27 31.6L31.8 29.3', 0.9),
        // The plaster.
        k.odd([
          k.inlay('M26.2 41.1L40.4 34.4L38.7 30.9L24.5 37.6Z', INK.bone, 0.6),
          k.inlay('M30 35.6L33.8 33.9L34.9 36.3L31.1 38.2Z', INK.vellum, 0.4),
        ].join('')),
      ].join(''), 35.9, 48),
      k.pin(12.4, 48.8),
    ].join('');
  },

  // Rosenkreutz's Lamp. A gilt hanging lamp of the kind found burning in the founder's vault after
  // a hundred and twenty years. Nobody has had to tend it since, and a spider has noticed.
  perpetuity: (k) => {
    const body = 'M12 38Q12.8 31.7 30 31.4Q43.5 31.7 48 35L54.4 33.4Q57.1 34.2 55 36.4L48.6 40.6Q44.1 46.3 30 46.4C21 46.4 12 43 12 38Z';
    const flame = 'M55.2 33.2Q51.8 29.2 55 24.4Q55.9 22.9 55.6 21.2Q59.4 24.4 58.8 29.4Q58 32.8 56 33.4Z';
    return [
      k.part(disc(30, 6.6, 3.4) + disc(30, 6.6, 1.7, 1), INK.gilt, 1.1),
      k.part('M27.1 14.4L15.3 33.8L13.9 33L25.7 13.6Z', INK.brass, 0.8),
      k.part('M32.9 14.4L44.7 33.8L46.1 33L34.3 13.6Z', INK.brass, 0.8),
      k.part('M29.2 13H30.8V30H29.2Z', INK.brass, 0.8),
      k.fine(`<path d="M26.4 14L14.6 33.4M33.6 14L45.4 33.4M30 14V30" fill="none" stroke="${INK.lacquer}" stroke-width="2.4" stroke-dasharray="0.5 1.7"/>`),
      k.part('M24.4 14.4Q24.9 9.8 30 9.6Q35.1 9.8 35.6 14.4Z', INK.gilt, 1.1),
      k.part(body, INK.brass),
      k.shade(body, 25, 1.5, 0.45),
      k.inlay('M12.6 40Q20.9 43.6 30 43.4Q40.4 43.4 48.4 40.2L47.6 42.4Q39.1 45.5 30 45.4Q20.3 45.4 13.6 42.4Z', INK.lapis, 0.6),
      `<path d="${disc(22, 43.9, 0.6)}${disc(30, 44.4, 0.6)}${disc(38, 43.9, 0.6)}" fill="${INK.gilt}"/>`,
      k.inlay('M23 32Q23.6 29.5 30 29.4Q36.3 29.5 37 32Q36.3 33.9 30 34Q23.6 33.9 23 32Z', INK.gilt, 0.8),
      k.glint('M15 36.6Q19.1 32.8 26.6 32.6', 1),
      k.part('M26.4 46Q28.1 50.4 29.2 53.6H30.8Q31.9 50.4 33.6 46Z', INK.brass, 1),
      k.part(disc(30, 55.4, 1.8), INK.gilt, 0.9),
      k.line('M54.6 34.6L55.4 33', 0.8),
      k.moves([
        k.inlay(flame, INK.gilt, 0.9),
        k.inlay('M55.8 32.2Q54.1 29.4 56 26.6Q57.7 29.6 55.8 32.2Z', INK.bone, 0.4),
      ].join(''), 55.6, 33.4),
      // The cobweb between the chains, and its tenant.
      k.odd([
        k.line('M22.3 20.8L24.6 24.8L18.1 27.6M29.2 18.4L24.6 24.8L29.2 27.6M24.6 24.8L24.4 30.4', 0.4, INK.bone, 0.9),
        k.line('M26.7 21.9Q25 22.8 23.6 23Q22.9 24.8 21.7 26.1Q23.4 26 24.5 27.3Q25.4 26 26.7 26.1Q25.9 24 26.7 21.9M28.3 19.7Q25.2 21.2 22.8 21.6Q21.6 24.6 19.4 27Q22.4 27.4 24.4 29.3Q26 27.4 28.3 27Q27 23.4 28.3 19.7', 0.4, INK.bone, 0.9),
        k.line('M25.4 23.8L23.4 21.8M25.2 24.4L22.8 24M25.4 25.2L23.2 26.8M25.8 25.8L24.6 28M26.6 23.6L28.4 21.6M26.8 24.2L29.2 23.6M27.2 25L29.4 26M26.8 25.8L27.8 28', 0.5, INK.lacquer),
        `<path d="${disc(26.4, 25.2, 1.6)}${disc(25.7, 23.3, 0.9)}" fill="${INK.lacquer}" stroke="${INK.bone}" stroke-width="0.35"/>`,
      ].join('')),
      k.pin(17, 38.6),
    ].join('');
  },

  // Spirit Lantern. A brass hand lantern with a pale flame. There is no candle in it: the flame
  // keeps a little chair instead, and sits in it, so that this seat at least is never empty.
  'spirit-lantern': (k) => {
    const glass = 'M20.6 23.4 H43.4 V46.4 H20.6 Z';
    const flame = 'M27.4 40.6 C26.4 37 27.6 33 29.8 30 C31 28.4 31.6 26.6 31.4 24.8 C34.4 27 36.6 30.6 36.4 34.6 C36.2 36.6 35.8 38.2 36.4 39.6 C37.2 40.2 37.8 41 37.6 42 C37.2 43 35.6 43 34.4 42.4 C32.4 42.8 29.6 42.6 28 42 C27.2 41.6 27 41 27.4 40.6 Z';
    return [
      k.part(disc(32, 6, 3.8) + disc(32, 6, 2, 1), INK.brass, 1.1),
      k.part('M30 9.2 H34 L33.4 11.6 H30.6 Z', INK.brass, 0.9),
      k.part('M16.6 20.6 C21.6 18.4 26.4 14.6 29.6 11.8 C30.8 10.8 33.2 10.8 34.4 11.8 C37.6 14.6 42.4 18.4 47.4 20.6 Z', INK.brass),
      k.shade('M32 11 L47.4 20.6 H32 Z', 70, 1.3, 0.5),
      k.fine(`<path d="${disc(24.6, 18.4, 0.6)}${disc(28.4, 16.8, 0.6)}${disc(32, 16.2, 0.6)}${disc(35.6, 16.8, 0.6)}${disc(39.4, 18.4, 0.6)}" fill="${INK.lacquer}"/>`),
      k.glint('M20.4 19.4 C24.6 17 27.8 14.2 30.2 12.2', 0.9),
      k.tone(glass, k.finish(INK.bone, 'glass'), 0.15),
      // The chair.
      k.inlay('M25.6 29.4 H27 V45.8 H25.6 Z M37 29.4 H38.4 V45.8 H37 Z', INK.gilt, 0.6),
      k.inlay('M25 29.8 C25 28.6 39 28.6 39 29.8 V31.8 H25 Z', INK.gilt, 0.6),
      k.inlay('M27 34.4 H37 V35.8 H27 Z', INK.gilt, 0.6),
      k.inlay('M25 39.4 H39 L40.6 42 H23.4 Z', INK.gilt, 0.6),
      k.inlay('M23.4 42 H40.6 V43.2 H23.4 Z M23.8 43.2 H25.4 V46.2 H23.8 Z M38.6 43.2 H40.2 V46.2 H38.6 Z', INK.brass, 0.6),
      // Its sitter.
      k.odd(k.moves([
        k.tone(flame, INK.bone, 0.92),
        k.tone('M31 39.6 C29.8 37 30.4 33.6 32 31.6 C33.4 33.6 34 36.6 33 39.6 Z', INK.verdigris, 0.55),
        k.line(flame, 0.7, INK.verdigris),
      ].join(''), 32, 42)),
      k.line(glass, 0.9),
      k.glint('M22.4 25.6 V38', 1.1),
      k.part('M15.4 20 H48.6 V23.4 H15.4 Z', INK.brass, 1.1),
      k.line('M16 21.7 H48', 0.5, INK.lacquer, 0.6),
      k.part('M17.4 23.4 H20.6 V46.4 H17.4 Z', INK.brass, 1),
      k.part('M43.4 23.4 H46.6 V46.4 H43.4 Z', INK.brass, 1),
      k.shade('M43.4 23.4 H46.6 V46.4 H43.4 Z', 0, 1, 0.6),
      k.glint('M18.4 25 V45', 0.6),
      k.part('M15.4 46.4 H48.6 V50.6 H15.4 Z', INK.brass, 1.1),
      k.shade('M32 46.4 H48.6 V50.6 H32 Z', 80, 1.4, 0.4),
      k.part('M18 50.6 H46 L44.4 54.6 H19.6 Z', INK.umber, 1.1),
      k.pin(21, 48.6),
    ].join('');
  },

  // The Rekindling. A pair of porcelain hands, of the kind a palmist keeps, cupped around an ember
  // someone carried home. The ember was not finished yet: it has put out a green shoot.
  'second-life': (k) => {
    const outer = 'M22.4 52.4Q21.3 47 17.8 43.8Q14 40 13.2 33.8L13 30.8Q14.3 27.7 16.1 30.6L16.6 33.8Q17.6 36.4 18.8 34.6L19 18.6Q20.4 15.3 21.8 18.6L22 28';
    const left = outer + 'L22.2 16.6C22.2 14.4 25.2 14.4 25.2 16.6L25.4 28.4L25.6 18.4C25.6 16.2 28.4 16.2 28.4 18.4L28.6 29L28.8 22.6C28.8 20.6 31.4 20.6 31.4 22.6L31.8 30.4V44L31.4 52.4Z';
    const lip = 'M23.4 40.6Q32 43.3 40.6 40.6L41.4 44.4H22.6Z';
    const palms = 'M19.4 30.6Q24.8 31.6 31.4 31.6M19.6 33.4Q24.1 36.4 22.8 46M25.6 21.6H28.2M22.4 20.4H25M19.2 22.2H21.6M28.8 25.4H31.4M25.6 24.6H28.4M22.2 23.8H25.2M19 25.6H21.8';
    return [
      k.part('M15 52H49V58H15Z', INK.umber),
      k.shade('M15 52H49V58H15Z', 90, 1.3, 0.5),
      k.line('M16 53.8H48', 0.6, INK.gilt, 0.8),
      k.part(left, INK.bone, 1.2),
      k.part(flip(left), INK.bone, 1.2),
      k.shade(flip(outer + 'L24.4 52.4Z'), 60, 1.4, 0.4),
      k.shade('M18 33.6C22 31.4 42 31.4 46 33.6Q44.2 44.9 32 45Q19.8 44.9 18 33.6Z', 30, 1.6, 0.3),
      k.fine(k.line(palms + flip(palms), 0.45, INK.lacquer, 0.7)),
      k.glint('M13.8 32.6Q14.6 39.1 18.4 42.6M19.8 17.4Q20.5 16.8 21.2 17.4M23 15.4Q23.7 14.8 24.4 15.4', 0.8),
      // The ember, still glowing in the cracks.
      k.part('M24 39.4Q23.7 33.1 29.8 32.8Q32.6 31 35.4 32.8Q41.3 33.4 40.6 39.4Q39.1 43.1 32 43Q25.1 43.1 24 39.4Z', INK.oxblood, 1),
      k.inlay('M25.4 37.4Q27.7 33.1 31 35.2Q28.6 37.5 25.4 37.4ZM33 34.4Q37.6 33 39.2 37.4Q35.5 37 33 34.4ZM27.6 40.8Q32.6 38.8 37.6 40.8Q32.5 42.6 27.6 40.8Z', INK.lacquer, 0.5),
      k.line('M27.6 38.6Q31.2 37.8 36.4 37.8', 0.8, INK.gilt),
      // The heels of the palms, in front of the ember.
      k.tone(lip, INK.bone, 1),
      k.line('M23.4 40.6Q32 43.3 40.6 40.6M32 41.8V52', 0.8),
      // The shoot.
      k.odd([
        k.line('M32 32.6C32.6 28 30.4 24 31.4 17.6', 1.2, INK.verdigris),
        k.inlay('M31 25.2Q25.5 20.5 21.8 23.8Q26.5 27.6 31 25.2ZM31.4 20.6Q36 14.7 40.8 17.2Q37.4 22.3 31.4 20.6ZM31.4 17.8Q29.8 14.2 31.8 12.2Q33.9 14.6 31.4 17.8Z', INK.verdigris, 0.6),
        k.line('M30.4 24.8Q26.8 23.6 23.4 24.2M32.2 20Q35.8 18.2 39.4 17.6', 0.4, INK.bone, 0.6),
      ].join('')),
      k.pin(44.4, 55.6),
    ].join('');
  },

  // The Phoenix. A gilt phoenix rising from the fire in its nest, cast to be held in the hand. It
  // has brought its own match, in case the fire needs help getting started.
  'the-phoenix': (k) => {
    const wing = 'M30 28.6Q20.9 22.5 6.6 9.4Q8.1 15.6 12.6 19.4Q8.8 20 6.4 19Q9.2 24.9 15.4 26.4Q12.1 27.9 9.4 27Q13.8 33 21.4 32.8Q18.9 34.6 16.4 34Q22.8 38.9 29.4 36.6Z';
    const nest = 'M15.6 45.4L18.6 46.6L17.6 44.2L21.4 47.2L22.4 44.8L25.4 47.8H38.6L41.6 44.8L42.6 47.2L46.4 44.2L45.4 46.6L48.4 45.4Q46.2 52.8 32 52.6Q17.8 52.7 15.6 45.4Z';
    const fire = 'M17.4 47.4Q16 41.6 18.6 37.6Q19.9 40.9 21.4 43.6Q21.3 38.1 24.6 34.4Q25.5 39.5 27.2 43.6Q28.6 40.5 31.4 38.8Q31.9 42 32 47.4Z';
    const heart = 'M19.4 47Q19.2 43.4 20.2 41.6Q21.4 43.9 22.6 47ZM23.6 47Q23.6 41.4 25 38.6Q26 42.5 27.4 47Z';
    return [
      k.part('M14 52H50V58H14Z', INK.umber),
      k.shade('M14 52H50V58H14Z', 90, 1.3, 0.55),
      k.part('M38 41Q48.9 40.3 57.4 48.6Q51.8 47.6 48.6 49.4Q53.8 51 55.8 55.8Q49.2 52.3 42 53Z', INK.gilt, 1.1),
      k.part(wing, INK.gilt),
      k.part(flip(wing), INK.gilt),
      k.shade(flip(wing), 60, 1.4, 0.45),
      k.glint('M8.6 11.2Q16.4 18.1 27.8 26.6', 1),
      k.part('M27.4 46Q24.6 36.6 29 30.4L27 28.6L29.8 27.8L27.4 25L30 24.4L28 21.2L30.4 21L29.4 17.6L31.4 18.2Q30.8 13.8 35.4 12.4Q38.9 11.9 40 14.6L38.2 16.6Q36.4 17.9 36 20.6Q35.8 24.7 40.2 29.8Q43.8 36.4 40.2 46Z', INK.gilt),
      k.shade('M36 20.6Q35.8 24.7 40.2 29.8Q43.8 36.4 40.2 46H36Q39.3 32.9 36 20.6Z', 80, 1.3, 0.45),
      k.glint('M28.6 36Q29.2 32.4 31.6 30', 0.9),
      // The crest, the hooked beak and a stern eye.
      k.inlay('M31.6 14.6Q27.7 9.8 23.2 10.4Q27.4 12.2 29.4 15.8ZM33 13Q31.4 7.5 27 5.8Q29.9 9 30.4 13.6ZM35 12.2Q35.3 7 32 4.2Q33.1 7.8 32.8 12.6Z', INK.oxblood, 0.6),
      k.inlay('M39.4 13Q43.8 12.2 44.6 16.2Q44.6 17.5 43.6 17.8Q43.3 16.2 41.8 16.2L38.4 16.6Z', INK.brass, 0.7),
      `<path d="${disc(37, 14.8, 0.65)}" fill="${INK.lacquer}"/>`,
      k.part(nest, INK.brass),
      k.shade(nest, 30, 1.3, 0.45),
      k.inlay(fire + flip(fire), INK.oxblood, 0.7),
      k.inlay(heart + flip(heart), INK.gilt, 0.4),
      // The match.
      k.odd([
        k.inlay('M41.6 15.4L49.4 11.2L49.9 12.1L42.1 16.3Z', INK.vellum, 0.5),
        k.inlay(disc(50.2, 11.4, 1.3), INK.oxblood, 0.6),
        k.moves(k.inlay('M50.8 10.2Q48.2 7.2 51 3.4Q54.6 7.3 50.8 10.2Z', INK.gilt, 0.7) + k.inlay('M51 9.2Q50.1 7.5 51.2 6.2Q52.1 7.9 51 9.2Z', INK.bone, 0.3), 50.6, 10.6),
      ].join('')),
      k.pin(17.6, 55),
    ].join('');
  },

  // The Midnight Oil. A japanned lamp-filler, the color of the hour it is used at, with a long
  // spout for topping up the lamp without getting up. What comes out of the spout is midnight.
  'night-shift': (k) => {
    const body = 'M12 38.6 C12 34.4 17.6 32 24.4 32 C31.2 32 36.8 34.4 36.8 38.6 V51.6 C36.8 54.6 31.2 56.4 24.4 56.4 C17.6 56.4 12 54.6 12 51.6 Z';
    const spout = 'M35.4 48.4 L50.6 15.4 L52.2 16.2 L39.6 50.6 Z';
    const nozzle = 'M50.4 15.8 C50.6 13.2 54 12.2 55.4 14.4 C56.1 15.6 56 17.3 55.6 18.8 L53.8 18.6 C54 17.6 54 16.8 53.6 16.2 C53.2 15.6 52.6 15.6 52.2 16.2 Z';
    const drop = 'M54.7 19.2 C55.7 20.9 57.4 22.2 57.4 24.3 C57.4 26 56.2 27.1 54.7 27.1 C53.2 27.1 52 26 52 24.3 C52 22.2 53.7 20.9 54.7 19.2 Z';
    const fall = 'M54.6 30 C55.5 31 56.4 31.9 56.4 33 C56.4 34.1 55.6 34.8 54.6 34.8 C53.6 34.8 52.8 34.1 52.8 33 C52.8 31.9 53.7 31 54.6 30 Z';
    const star = (x: number, y: number, r: number) => `M${x} ${n(y - r)}L${n(x + r / 4)} ${n(y - r / 4)}L${n(x + r)} ${y}L${n(x + r / 4)} ${n(y + r / 4)}L${x} ${n(y + r)}L${n(x - r / 4)} ${n(y + r / 4)}L${n(x - r)} ${y}L${n(x - r / 4)} ${n(y - r / 4)}Z`;
    return [
      k.part(spout, INK.brass, 1.1),
      k.shade('M38.2 49.8 L51.6 15.9 L52.2 16.2 L39.6 50.6 Z', 30, 0.8, 0.5),
      k.glint('M37.4 46 L50.6 16.6', 0.6),
      k.part(nozzle, INK.brass, 1),
      k.glint('M51.4 14.8 C52.4 13.6 54 13.4 54.8 14.4', 0.6),
      k.part('M13 36.6 C6.4 35.4 4.6 47.4 12 49.6 L12.4 46.8 C8.4 45.6 9 38.8 13.2 39.6 Z', INK.brass, 1.1),
      k.part(body, INK.lapis),
      k.shade('M30 33 C34 34.4 36.8 36 36.8 38.6 V51.6 C36.8 54 33.4 55.6 30 56.2 Z', 80, 1.2, 0.55),
      k.line('M12.4 38.6 C14 40.6 34.8 40.6 36.4 38.6', 0.7, INK.lacquer, 0.6),
      k.line('M12.4 43.4 C16 45.4 33 45.4 36.4 43.4 M12.4 50.4 C16 52.4 33 52.4 36.4 50.4', 0.6, INK.gilt),
      k.part('M19.8 33.6 C19.8 31 21.8 29.6 24.4 29.6 C27 29.6 29 31 29 33.6 C29 34.6 19.8 34.6 19.8 33.6 Z', INK.brass, 1),
      k.part(disc(24.4, 28.6, 1.4), INK.brass, 0.8),
      k.glint('M14.6 41.6 V50.4', 1),
      k.glint('M21 32.4 C21.4 31.4 22.4 30.8 23.4 30.6', 0.7),
      // A drop of midnight leaving the spout, and the one before it on its way down, with the stars in.
      k.odd([
        k.part(drop + fall, INK.lapis, 0.8),
        k.tone('M52 24 C53.4 25.4 56 25.4 57.4 24 C57.4 26 56.2 27.1 54.7 27.1 C53.2 27.1 52 26 52 24 Z M52.9 32.7 C53.8 33.6 55.4 33.6 56.3 32.7 C56.4 34.1 55.6 34.8 54.6 34.8 C53.6 34.8 52.8 34.1 52.9 32.7 Z', INK.lacquer, 0.7),
        k.glint('M53 23.2 C53.2 22.2 53.8 21.4 54.3 20.7 M53.6 31.8 C53.8 31.3 54.1 30.9 54.4 30.6', 0.6),
        `<path d="${star(55.6, 23.2, 1.3) + star(54, 25.3, 0.8) + star(55.1, 33, 0.9)}" fill="${INK.gilt}"/>`,
      ].join('')),
      k.pin(17.4, 46),
    ].join('');
  },

  // First Light. A cast-iron money box made like a cottage, green shutters open and two coins
  // shining in the window. The early bird is on the roof, pulling another out of the slot.
  'first-light': (k) => {
    const roof = 'M8 34.6L17.4 17H46.6L56 34.6Z';
    const coin = 'M27.2 12a4 4 0 0 1 8 0a4 4 0 0 1-8 0Z';
    return [
      k.part('M9 52.4H55V57.6H9Z', INK.umber),
      k.shade('M9 52.4H55V57.6H9Z', 90, 1.3, 0.5),
      k.part('M13 33H51V52.4H13Z', INK.vellum),
      k.shade('M13 34.6H51V37.6H13Z', 0, 1.2, 0.45),
      k.shade('M40 37.6H51V52.4H40Z', 70, 1.6, 0.25),
      k.part('M40.4 17.4V9.4H46.4V17.4Z', INK.umber, 1.1),
      k.part('M39.4 10.4H47.4V7.8H39.4Z', INK.umber, 1),
      k.part(coin, INK.gilt, 1),
      k.line('M28.4 12a2.8 2.8 0 0 1 5.6 0', 0.45, INK.lacquer, 0.6),
      k.glint('M28.6 10.8Q29.2 9 31 8.6', 0.6),
      k.part(roof, INK.oxblood),
      k.shade('M32 17H46.6L56 34.6H32Z', 75, 1.5, 0.35),
      k.fine(k.line('M14.2 23H49.8M11 29H53', 0.5, INK.lacquer, 0.6)),
      k.glint('M9.6 33.2L17.8 18', 0.9),
      // The slot on the ridge.
      k.part('M24.4 17.4V15.8Q24.4 14.9 25.4 14.8H37Q38 14.9 38 15.8V17.4Z', INK.brass, 0.9),
      k.line('M26.4 16H36', 1),
      // The window, shutters open, and the two coins in it.
      k.inlay('M17.6 37.6H26.4V46.6H17.6Z', INK.lacquer, 0.8),
      k.inlay('M18.6 44.4V42.6a3.4 1.4 0 0 1 6.8 0V44.4a3.4 1.4 0 0 1-6.8 0Z', INK.gilt, 0.6),
      k.line('M18.6 42.6a3.4 1.4 0 0 0 6.8 0M18.6 43.6a3.4 1.4 0 0 0 6.8 0', 0.4, INK.lacquer, 0.7),
      k.inlay('M16.4 46.4H27.6V48.2H16.4Z', INK.vellum, 0.8),
      k.inlay('M14 37.2H17.4V47H14ZM26.6 37.2H30V47H26.6Z', INK.verdigris, 0.8),
      k.fine(k.line('M14.6 39.4H16.8M14.6 41.6H16.8M14.6 43.8H16.8M27.2 39.4H29.4M27.2 41.6H29.4M27.2 43.8H29.4', 0.5)),
      k.inlay('M37 52.4V43Q37.3 39.2 41 39Q44.7 39.2 45 43V52.4Z', INK.umber, 0.9),
      `<path d="${disc(43.4, 46.6, 0.6)}" fill="${INK.gilt}"/>`,
      k.glint('M14.4 35V50.6', 0.8),
      // The early bird, at the coin like a worm.
      k.odd(k.moves([
        k.inlay('M19 16Q16.7 15.5 13.8 16.8Q15.7 14.2 17.6 13Q18.2 9 22 8.4Q25.8 8.3 26 11.6Q25.8 15.1 22 16.2Q20.4 16.5 19 16Z', INK.lacquer, 0.6),
        k.inlay('M25.4 10L28.6 10.6L25.6 11.8Z', INK.gilt, 0.5),
        k.line('M20.4 16.2L19.8 17.2M22 16L22.4 17.2', 0.5),
        `<path d="${disc(23.8, 10.4, 0.45)}" fill="${INK.bone}"/>`,
      ].join(''), 21, 17)),
      k.pin(51.6, 55),
    ].join('');
  },

  // The Tallow Candle. A short stub in a brass chamberstick, guttered down one side, smoking a
  // little. Its flame is tied to the handle with a thread, which may be why it never goes out early.
  'the-tallow-candle': (k) => {
    const dish = 'M7 47.6 C7 44.4 17 42.6 30 42.6 C43 42.6 53 44.4 53 47.6 C53 51.4 43 53.6 30 53.6 C17 53.6 7 51.4 7 47.6 Z';
    const rim = 'M9.6 47.4 C9.6 45.4 18.4 44.4 30 44.4 C41.6 44.4 50.4 45.4 50.4 47.4 C50.4 49.4 41.6 50.6 30 50.6 C18.4 50.6 9.6 49.4 9.6 47.4 Z';
    const ring = 'M50.6 46.2 C55.6 42.4 61 44.6 60.6 48.8 C60.2 52.6 55 53.4 51.6 50.8 L52.8 49.2 C55 50.6 58.2 50.4 58.4 48.6 C58.6 46.4 55.4 45.4 52.6 47.8 Z';
    const cup = 'M21.4 46.8 V43.2 C21.4 41.6 38.6 41.6 38.6 43.2 V46.8 C38.6 48.4 21.4 48.4 21.4 46.8 Z';
    const candle = 'M23.2 43.6 V28.4 C23.2 26.8 25.4 25.8 27.6 26.2 C29.2 26.6 30.2 27.4 31.8 26.6 C33.4 25.8 36.8 26.2 36.8 28.4 V43.6 C36.8 45 23.2 45 23.2 43.6 Z';
    const drip = 'M33.6 27 C35 29.4 35.4 32.6 34.6 35.6 C34 37.6 34.4 39.2 35.2 40.2 C36 41.2 35.6 42.6 34.4 42.4 C33.4 42.2 33.2 40.8 33.4 39.6 C33.8 36.6 33 32.2 31.6 28.8 Z';
    const flame = 'M29.8 24.6 C27 21.8 27 17.4 29.4 14.2 C30 13.4 30.2 12 30 10.8 C32.6 13 34.4 16.4 33.8 20.2 C33.4 22.6 32.2 24.2 30.8 24.8 C30.4 25 30.1 24.9 29.8 24.6 Z';
    return [
      k.part(ring, INK.brass, 1),
      k.part(dish, INK.brass),
      k.shade(dish, 20, 1.6, 0.45),
      k.inlay(rim, INK.brass, 0.7),
      k.glint('M13 47 C16 45.8 22 45.2 28 45', 0.9),
      k.part(cup, INK.brass, 1),
      k.shade('M31 41 H39 V49 H31 Z', 90, 1.1, 0.5),
      k.part(candle, INK.bone),
      k.tone('M32.6 28 C33.6 33 33.4 39 34.4 44 L36.8 43.6 V28.4 C36.8 27.2 35.4 26.6 34 26.8 Z', INK.vellum, 0.9),
      k.fine(k.shade('M31.6 28 H37 V44 H31.6 Z', 70, 1.6, 0.25)),
      k.inlay(drip, INK.bone, 0.8),
      k.glint('M25.2 30 V41', 1),
      k.line('M30 26.8 C30.2 25.8 30 25.2 30.4 24.6', 0.9),
      k.moves([
        k.inlay(flame, INK.gilt, 0.9),
        k.inlay('M30.4 23.4 C29.2 21.8 29.4 19.4 30.6 17.8 C31.6 19.6 31.8 21.8 30.4 23.4 Z', INK.bone, 0.4),
      ].join(''), 30.4, 24.8),
      // A curl of smoke from the tip, as it does.
      k.fine(k.line('M30.4 10.6 C29 8.6 31 7 30 5 C29.4 3.8 30.2 2.6 31 2', 0.6, INK.vellum, 0.8)),
      // The thread tying the flame to the handle.
      k.odd([
        k.line('M30.6 13.4 C38 16 48 22 55.6 44.8', 0.45, INK.bone),
        k.line('M29.8 13.2 C30.4 12.2 31.4 12.6 31.2 13.6 C31 14.2 30.2 14.2 29.8 13.2', 0.5, INK.lacquer),
      ].join('')),
      k.pin(12.6, 47.6),
    ].join('');
  },

  // The Furnace. A brick athanor, the alchemists' slow furnace, which keeps a gentle heat for weeks
  // on one filling. It has kept the philosophical egg on top warm for so long that it has hatched.
  furnace: (k) => {
    const tower = 'M13 54Q13.3 39.3 19 31Q22.5 25 32 24.6Q41.5 25 45 31Q50.7 39.3 51 54Z';
    const plinth = 'M10 54H54V58.6H10Z';
    return [
      k.part(plinth, INK.umber),
      k.shade(plinth, 90, 1.3, 0.5),
      k.part(tower, INK.oxblood),
      k.fine(k.line('M13.2 49.6Q32 51 50.8 49.6M13.8 44.6Q32 46 50.2 44.6M15.2 39.6Q32 41 48.8 39.6M17.6 34.6Q32 36 46.4 34.6M21 30.2Q32 31.4 43 30.2M18 50.2V54M26 45.2V50M42 45.2V50M47 50.2V54M21 40.2V45M43 40.2V45M24 35.2V40M40 35.2V40M28 30.8V35.4M36 30.8V35.4', 0.5, INK.lacquer, 0.55)),
      k.shade('M38 25Q43.8 27.4 45 31Q50.7 39.3 51 54H41Q41.5 35.8 38 25Z', 70, 1.3, 0.5),
      k.glint('M15.6 46Q16.2 37.1 20.6 30.6', 1),
      k.inlay('M23.4 54V45.2Q24.1 37.5 32 37Q39.9 37.5 40.6 45.2V54Z', INK.brass, 0.8),
      k.inlay('M25 54V45.4Q25.5 39 32 38.6Q38.5 39 39 45.4V54Z', INK.lacquer, 0.8),
      k.moves([
        k.inlay('M26.6 54Q26.6 49.1 28.6 45.8Q30.4 48.5 30.4 51.2Q32.1 48.9 32.4 44.2Q36 48.1 36 52.2Q37 51 37.4 49.2Q38.7 52 38 54Z', INK.oxblood, 0.6),
        k.inlay('M29 54Q29.2 51.4 30.6 49.6Q31.7 52 32.2 50Q34.5 52.1 34.4 54Z', INK.gilt, 0.5),
      ].join(''), 32, 54),
      k.inlay(disc(32, 33.4, 2.4), INK.brass, 0.8),
      k.inlay(disc(32, 33.4, 1.3), INK.gilt, 0.5),
      k.part('M22.6 27.4Q32 24.7 41.4 27.4L40.6 29.4Q32 27 23.4 29.4Z', INK.brass, 1),
      k.part('M24.6 26.4Q25.2 19.7 32 19.4Q38.9 19.7 39.4 26.4Z', INK.umber),
      k.shade('M32 19.4Q38.9 19.7 39.4 26.4H32Z', 80, 1.1, 0.5),
      k.glint('M26.4 24.6Q27.1 21.5 30 20.8', 0.8),
      k.part('M28.8 19.8C28.8 18.2 35.2 18.2 35.2 19.8L34.4 21H29.6Z', INK.brass, 0.9),
      // The egg on top, hatching.
      k.odd([
        k.part(disc(32, 11.8, 3.4), INK.gilt, 0.9),
        `<path d="${disc(33.2, 11, 0.55)}" fill="${INK.lacquer}"/>`,
        k.inlay('M35.2 11.4L38 12.2L35.2 13.2Z', INK.brass, 0.6),
        k.part('M27.4 14.2L28.8 12.6L30.4 14.2L32 12.6L33.6 14.2L35.2 12.6L36.6 14.2Q36.3 19.3 32 19.6Q27.7 19.3 27.4 14.2Z', INK.bone, 1),
        k.part('M27.8 8.6L29.4 9.4L30.8 8.4L32.2 9.2L33.4 7.8Q32.4 4.3 29.4 4.8Q26.8 5.7 27.8 8.6Z', INK.bone, 0.9),
        k.glint('M28.6 15.6Q28.9 17.5 30.4 18.4', 0.7),
      ].join('')),
      k.pin(14.4, 56.2),
    ].join('');
  },

  // Bellows. Walnut boards, oxblood leather and a brass nozzle, from a puffer who worked the fire
  // for gold and then learned better. These days they blow soap bubbles.
  bellows: (k) => {
    const board = 'M16.7 38.4C20.8 34 20.8 25.4 30.5 18.4C35.7 14.6 42.8 15.7 46.6 20.9C50.4 26.1 49.2 33.2 44.1 37C34.3 44 26.2 41.4 20.7 43.9Z';
    const leather = 'M20.7 43.9C26.2 41.4 34.3 44 44.1 37C49.2 33.2 50.4 26.1 46.6 20.9L49.5 24.5C53.9 30.5 52.3 38.1 47.4 41.6C37.7 48.6 28.4 44.7 22.1 45.9Z';
    const bubble = (x: number, y: number, r: number) => [
      k.tone(disc(x, y, r), INK.bone, 0.15),
      k.line(disc(x, y, r), 0.5, INK.bone, 0.8),
      k.glint(`M${n(x - r * 0.7)} ${n(y - r * 0.1)}C${n(x - r * 0.7)} ${n(y - r * 0.5)} ${n(x - r * 0.4)} ${n(y - r * 0.7)} ${n(x)} ${n(y - r * 0.7)}`, 0.7),
    ].join('');
    return [
      k.part('M22.1 45.9C28.4 44.7 37.7 48.6 47.4 41.6C52.3 38.1 53.9 30.5 49.5 24.5L50.9 25.7C55.2 31.5 53.6 39.3 48.5 43.1C38.4 50.3 29.1 46.3 23.2 47.3Z', INK.umber, 1.1),
      k.part('M49.7 26.1L57.9 23.4C59.7 22.8 60.6 25.1 58.9 25.8L51.2 28.7Z', INK.umber, 1.1),
      k.part(leather, INK.oxblood, 1.1),
      k.shade(leather, 50, 1.6, 0.35),
      k.line('M28.4 43.3L29.6 46.4M33.7 43.1L35.7 46.6M38 41.3L40.6 45.1M41.7 38.8L45 43.1M45.3 36L48.9 40.3M48 32.2L52 36.3', 0.6, INK.lacquer, 0.75),
      k.fine(k.line('M22.3 44.5C28.1 43 36.4 46.1 45.8 39.3C50.6 35.8 52.4 28.8 48.3 22.9', 0.5, INK.bone, 0.45)),
      k.part('M8.2 49.6L18.2 39.6L22.6 45.5L10 52Z', INK.brass, 1.1),
      k.shade('M9.1 50.8L20.4 42.5L22.6 45.5L10 52Z', 0, 1, 0.5),
      k.glint('M9.1 49.4L17.9 40.5', 0.6),
      k.part('M16 40.2L18.7 37.8L24.4 45.7L21.3 47.5Z', INK.brass, 1),
      k.part('M44.5 19.5L52 14.5C53.7 13.4 55.9 16.5 54.3 17.8L47.3 23.4Z', INK.umber, 1.2),
      k.part(board, INK.umber),
      k.shade(board, -36, 1.5, 0.4),
      k.line('M20.5 37.6C24.1 33.3 23.9 26.3 32 20.4C36.1 17.5 41.6 18.3 44.6 22.4C47.5 26.4 46.6 32 42.6 35C34.5 40.8 27.9 38.5 22.7 40.5', 0.8, INK.brass, 0.9),
      k.inlay(disc(38.4, 26.9, 2.2), INK.brass, 0.7),
      k.inlay(disc(38.4, 26.9, 0.9), INK.gilt, 0.4),
      `<path d="${disc(25.5, 42, 0.5)}${disc(31.8, 42.1, 0.5)}${disc(37.2, 41, 0.5)}${disc(41.6, 38.7, 0.5)}${disc(45.7, 35.7, 0.5)}${disc(48.3, 31.6, 0.5)}" fill="${INK.gilt}"/>`,
      k.glint('M19.7 35.8C22.8 31.5 23.4 25.6 30.2 20.3', 1),
      // The bubbles.
      k.odd([bubble(9.6, 42.2, 2.4), bubble(12.8, 32.6, 4), bubble(9.6, 22.2, 2.6), bubble(15.8, 15.4, 1.5)].join('')),
      k.pin(52.2, 16.9),
    ].join('');
  },

  // The Second Sun. A brass orrery on a mahogany foot, its sun on the center post and the earth on
  // its arm. On the other arm, where a planet ought to be, there is another sun.
  'the-second-sun': (k) => {
    const foot = 'M15 54.2 C15 51.6 22.6 50.2 32 50.2 C41.4 50.2 49 51.6 49 54.2 V55.6 C49 57.4 41.4 58.6 32 58.6 C22.6 58.6 15 57.4 15 55.6 Z';
    const dial = 'M14.6 35.4 C14.6 33 22.4 31.4 32 31.4 C41.6 31.4 49.4 33 49.4 35.4 V37 C49.4 39.4 41.6 41 32 41 C22.4 41 14.6 39.4 14.6 37 Z';
    const sun = (x: number, y: number, r: number, l: number) => [
      k.line(spokes(x, y, r, r + l, r + l * 0.6, 16), 1.9),
      k.line(spokes(x, y, r, r + l, r + l * 0.6, 16), 0.9, INK.gilt),
      k.part(disc(x, y, r), INK.gilt, 1.1),
      k.glint(`M${n(x - r * 0.75)} ${n(y - r * 0.1)}C${n(x - r * 0.7)} ${n(y - r * 0.6)} ${n(x - r * 0.3)} ${n(y - r * 0.8)} ${n(x + r * 0.05)} ${n(y - r * 0.85)}`, 0.9),
    ].join('');
    return [
      k.part(foot, INK.umber),
      k.shade(foot, 90, 1.3, 0.5),
      k.line('M15.4 54.2 C17 56 47 56 48.6 54.2', 0.6, INK.lacquer, 0.6),
      k.glint('M18 52.6 C22 51.4 27 51 31 51', 0.8),
      k.part('M30.4 50.6 V40 H33.6 V50.6 Z', INK.brass, 1),
      k.shade('M32.2 40 H33.6 V50.6 H32.2 Z', 0, 0.9, 0.6),
      k.part('M29 46 C29 44.6 35 44.6 35 46 C35 47.4 29 47.4 29 46 Z', INK.brass, 0.9),
      k.part('M16 37.2 H9.4 V38.8 H16 Z M9.4 38.6 V30.4 H11 V38.6 Z', INK.brass, 0.9),
      k.part('M48 37.2 H51.6 V38.8 H48 Z M50 38.6 V30.4 H51.6 V38.6 Z', INK.brass, 0.9),
      k.line('M10.2 27.4 L14.4 23.4', 0.6, INK.brass),
      k.part(disc(10.2, 27.4, 3.2), INK.lapis, 1),
      k.glint('M8 26.6 C8.2 25.6 9 24.8 10 24.6', 0.7),
      k.part(disc(14.8, 23, 1.3), INK.bone, 0.8),
      k.part(dial, INK.brass),
      k.shade('M14.6 35.4 C14.6 37.8 22.4 39.4 32 39.4 C41.6 39.4 49.4 37.8 49.4 35.4 V37 C49.4 39.4 41.6 41 32 41 C22.4 41 14.6 39.4 14.6 37 Z', 90, 1, 0.6),
      k.line('M14.6 35.4 C14.6 37.8 22.4 39.4 32 39.4 C41.6 39.4 49.4 37.8 49.4 35.4', 0.6, INK.lacquer, 0.7),
      k.line('M18.4 35.4 C18.4 33.8 24.4 32.8 32 32.8 C39.6 32.8 45.6 33.8 45.6 35.4 C45.6 37 39.6 38 32 38 C24.4 38 18.4 37 18.4 35.4 Z', 0.5, INK.lacquer, 0.6),
      k.fine(k.line('M20 36.6 L19.4 37.4 M24 37.4 L23.6 38.4 M28 37.8 V38.8 M32 38 V39 M36 37.8 V38.8 M40 37.4 L40.4 38.4 M44 36.6 L44.6 37.4', 0.45)),
      k.glint('M17.4 34 C20 32.8 25 32.2 29 32.1', 0.8),
      k.part('M31.2 32.4 V24 H32.8 V32.4 Z', INK.brass, 0.9),
      sun(32, 18.4, 6, 3.8),
      // The other sun.
      k.odd(sun(50.8, 24.6, 4.2, 3)),
      k.pin(19.4, 54.6),
    ].join('');
  },

  // Ashes to Ashes. A roll of names, every one struck through in charcoal, and the stick of willow
  // charcoal that did it, made from the ashes of an old fire. Someone has struck it out too, in chalk.
  'ashes-to-ashes': (k) => {
    const stick = 'M18.9 53.5L20.3 50.7L28.1 47.1C28.6 46.2 29.5 45.8 30.3 46.1L41.8 41.1C42.3 40.2 43.4 39.7 44.2 40L53.6 36.1L55.4 36.2L54.9 37.5L56 38.1L45.6 43.1C45.3 43.9 44.2 44.4 43.2 44.2L31.7 49.4C31.4 50.2 30.5 50.6 29.6 50.4L21.7 53.8Z';
    return [
      k.part('M9.5 16.8L42.2 11L48 44.3L15.3 50Z', INK.vellum),
      k.shade('M37.2 11.9L42.2 11L48 44.3L43.1 45.2Z', 80, 1.4, 0.35),
      k.line('M15.1 22.3L20.4 21.3M21.8 21.1L25.5 20.4M26.9 20.2L34.8 18.8M15.9 27L19.5 26.4M20.9 26.1L28.7 24.7M30.1 24.5L33.3 23.9M16.8 31.7L23.7 30.5M25 30.3L28.2 29.7M29.6 29.5L38.4 27.9M17.6 36.4L21.9 35.7M23.3 35.4L32.4 33.8M18.4 41.2L21.2 40.7M22.6 40.4L29.3 39.3M30.6 39L37.7 37.8M19.3 45.9L25.2 44.9M26.6 44.6L36.4 42.9', 0.7, INK.umber, 0.75),
      k.line('M13.9 23.4L36.2 17.7M14.9 27.8L34.5 23.1M15.4 33L39.7 26.9M16.5 37.3L33.9 33.1M17.2 42.2L39.2 36.9M18.2 46.8L37.9 42', 1.1, INK.lacquer, 0.9),
      k.part('M6.4 15.3C5.9 12.9 7.7 11.4 9.7 11L40 5.7C42 5.3 44.1 6.2 44.6 8.5C45 10.9 43.2 12.4 41.2 12.8L10.9 18.1C8.9 18.5 6.8 17.6 6.4 15.3Z', INK.vellum),
      k.shade('M6.6 15.6L44.6 9C44.9 10.9 43.2 12.4 41.2 12.8L10.9 18.1C8.9 18.5 6.8 17.6 6.6 15.6Z', 80, 1.1, 0.45),
      k.line('M9.9 12.4C8.5 12.7 8.1 13.8 8.3 14.9C8.5 16.1 9.6 16.6 10.6 16.3C11.3 15.9 11.4 15 10.7 14.7', 0.5),
      k.glint('M11 11.6L39 6.6', 0.8),
      k.part('M14.5 53.2C14.1 51.3 15.3 49.7 17.2 49.3L46 44.2C48 43.9 49.6 45 49.9 47C50.3 49 49.1 50.6 47.2 50.9L18.4 56C16.4 56.4 14.8 55.2 14.5 53.2Z', INK.vellum),
      k.shade('M14.6 53.6L49.9 47.4C50.2 49.1 49.1 50.6 47.2 50.9L18.4 56C16.6 56.3 15 55.3 14.6 53.6Z', 80, 1.1, 0.4),
      k.line('M17.5 51.1C16.2 51.3 15.9 52.3 16 53C16.2 54 17.1 54.4 18.1 54', 0.5),
      k.part(stick, INK.lacquer, 1),
      k.glint('M21.1 51.1L28 47.9M31.1 46.5L41.7 41.9M44.9 40.5L53.2 37', 0.6),
      // The charcoal, struck out in chalk.
      k.odd(k.line('M44.4 34L53 45.2', 1.7, INK.bone, 0.95) + k.line('M46 34.6L53.6 44.2', 0.5, INK.bone, 0.7)),
      k.pin(9.3, 14.8),
    ].join('');
  },
};
