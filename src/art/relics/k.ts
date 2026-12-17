import { ENGRAVED } from '../../edition';
import type { RelicId } from '../../game/types';
import { INK } from '../palette';
import type { RelicDraw } from './kit';

/**
 * Drawer K: twin-crown, crown-of-rings, empty-throne, kings-decree, royal-blood, the-wild-court, the-empty-seat, trinity, threefold-pact, brotherhood, the-inheritance, accord, the-unadorned.
 */

const n = (v: number) => Math.round(v * 10) / 10;
const R = Math.PI / 180;
/** An ellipse in four curves, so that `turn` can turn it; `rev` winds it the other way, to cut a hole. */
const oval = (x: number, y: number, rx: number, ry = rx, rev = false) => {
  const a = rx * 0.552;
  const h = rev ? -ry : ry;
  const b = h * 0.552;
  const p = (...v: number[]) => v.map(n).join(' ');
  return `M${p(x + rx, y)}C${p(x + rx, y + b, x + a, y + h, x, y + h)}C${p(x - a, y + h, x - rx, y + b, x - rx, y)}C${p(x - rx, y - b, x - a, y - h, x, y - h)}C${p(x + a, y - h, x + rx, y - b, x + rx, y)}Z`;
};
const disc = (x: number, y: number, r: number, rev = false) => oval(x, y, r, r, rev);
/** A point turned about (cx, cy) by deg degrees, clockwise on the page. */
const spin = (x: number, y: number, deg: number, cx: number, cy: number) => {
  const c = Math.cos(deg * R);
  const s = Math.sin(deg * R);
  return [n(cx + (x - cx) * c - (y - cy) * s), n(cy + (x - cx) * s + (y - cy) * c)];
};
/** Path data turned the same way. Absolute M, L, C and Z only. */
const turn = (d: string, deg: number, cx: number, cy: number) => {
  let x = NaN;
  return d.replace(/-?\d*\.?\d+/g, (t) => {
    if (Number.isNaN(x)) {
      x = Number(t);
      return '';
    }
    const out = spin(x, Number(t), deg, cx, cy).join(' ');
    x = NaN;
    return out;
  });
};
/** The same outline seen in a looking-glass about x = 32. Absolute M, L, C, H and V only. */
const flip = (d: string) => {
  let c = '';
  let i = 0;
  return d.replace(/[A-Z]|-?\d*\.?\d+/g, (t) => {
    if (t >= 'A') {
      c = t;
      i = 0;
      return t;
    }
    return c === 'H' || (c !== 'V' && i++ % 2 === 0) ? String(n(64 - Number(t))) : t;
  });
};
const box = (x0: number, y0: number, x1: number, y1: number) => `M${x0} ${y0}L${x1} ${y0}L${x1} ${y1}L${x0} ${y1}Z`;
const pt = (x: number, y: number, r: number, t: number) => `${n(x + r * Math.cos(t * R))} ${n(y + r * Math.sin(t * R))}`;
/** A stretch of a circle's rim from angle a to b (degrees, 0 east, 90 south), as an open stroke. */
const arc = (x: number, y: number, r: number, a: number, b: number) => `M${pt(x, y, r, a)}A${r} ${r} 0 0 1 ${pt(x, y, r, b)}`;
/** A stretch of a ring's band, between radii r1 and r2, from angle a to b. */
const band = (x: number, y: number, r1: number, r2: number, a: number, b: number) =>
  `${arc(x, y, r2, a, b)}L${pt(x, y, r1, b)}A${r1} ${r1} 0 0 0 ${pt(x, y, r1, a)}Z`;

export const DRAWINGS: Partial<Record<RelicId, RelicDraw>> = {
  // The Twin Crown. Two crowns cast in one piece by two goldsmiths who began at either end and never
  // spoke. They met in the middle a good eighth of an inch apart, and somebody has bolted it together.
  'twin-crown': (k) => {
    const capA = 'M8.4 41.4C7.8 30.6 12.4 23.6 19 23.6C25.6 23.6 30.2 30.6 29.6 41.4Z';
    const capB = 'M34.4 45.4C33.8 35.6 38.4 29.4 45 29.4C51.6 29.4 56.2 35.6 55.6 45.4Z';
    const bandA = 'M6 40.5C12 42.6 26 42.6 32 40.5V50.5C26 52.6 12 52.6 6 50.5Z';
    const bandB = 'M32 44.5C38 46.6 52 46.6 58 44.5V54.5C52 56.6 38 56.6 32 54.5Z';
    const leaf = (x: number, y: number, r: number) => disc(x, y - r, r * 1.1) + disc(x - r, y, r) + disc(x + r, y, r) + box(x - 0.8, y, x + 0.8, y + 6.4);
    // Keep the original drawing order while allowing each side to pivot at the rivets.
    const left = ENGRAVED ? '<g class="left-crown">' : '';
    const end = ENGRAVED ? '</g>' : '';
    const right = ENGRAVED ? '</g><g class="right-crown">' : '';
    return [
      left,
      k.part(capA, INK.oxblood),
      k.shade('M19 23.6C25.6 23.6 30.2 30.6 29.6 41.4H20.6C21 34 20.6 28 19 23.6Z', 65, 1.2, 0.55),
      k.line('M19 24.4C16 28 14.6 34 14.4 41M19 24.4C22 28 23.4 34 23.6 41M19 24.4C18.2 30 18.2 36 18.6 41', 0.5, INK.lacquer, 0.55),
      k.glint('M10 36C10 30 12.6 26 16 24.6', 0.8),
      right,
      k.part(capB, INK.lapis),
      k.shade('M45 29.4C51.6 29.4 56.2 35.6 55.6 45.4H46.6C47 38 46.6 33 45 29.4Z', 65, 1.2, 0.55),
      k.line('M45 30.2C42 33.4 40.6 38.6 40.4 45M45 30.2C48 33.4 49.4 38.6 49.6 45', 0.5, INK.lacquer, 0.55),
      k.glint('M36 40C36 35 38.4 31.6 41.6 30.4', 0.8),
      end,
      // Their finials, as unlike as the men who made them: a thorn on a gilt button, and a plain ball.
      left,
      k.part('M19 16.4C20.2 18 20.4 19.4 19 20.8C17.6 19.4 17.8 18 19 16.4Z', INK.gilt, 0.9),
      k.part(disc(19, 22.4, 2), INK.gilt, 1),
      right,
      k.part(disc(45, 27.4, 2.8), INK.brass, 1.1),
      ENGRAVED ? k.glint('M43.2 26.6C43.6 25.6 44.4 25.2 45.4 25.2', 0.7) : k.glint('M17.6 21.8C17.9 21 18.5 20.6 19.2 20.6M43.2 26.6C43.6 25.6 44.4 25.2 45.4 25.2', 0.7),
      end,
      left,
      ENGRAVED ? k.glint('M17.6 21.8C17.9 21 18.5 20.6 19.2 20.6', 0.7) : '',
      k.part('M17.4 42.4L19 29.8L20.6 42.4ZM11.8 42L13.2 32.2L14.6 42ZM23.4 42L24.8 32.2L26.2 42ZM6.6 41.2L7.8 34.8L9 41.2ZM29 41.2L30.2 34.8L31.4 41.2Z', INK.brass, 0.9),
      k.inlay(disc(19, 29.2, 1.5) + disc(13.2, 31.6, 1.3) + disc(24.8, 31.6, 1.3) + disc(7.8, 34.2, 1.1) + disc(30.2, 34.2, 1.1), INK.bone, 0.6),
      right,
      k.part(leaf(45, 39, 2.1) + leaf(36.6, 40.6, 1.7) + leaf(53.4, 40.6, 1.7), INK.brass, 0.9),
      k.fine(k.line('M45 37.6V43M36.6 39.4V44.4M53.4 39.4V44.4', 0.4, INK.lacquer, 0.6)),
      k.inlay(disc(40.8, 43.4, 1.1) + disc(49.2, 43.4, 1.1), INK.oxblood, 0.5),
      end,
      left,
      k.part(bandA, INK.brass),
      k.shade('M24 42C27 41.7 30 41.2 32 40.5V50.5C30 51.2 27 51.7 24 52Z', 90, 1.2, 0.5),
      k.inlay('M12.6 44.4L14.8 47.2L12.6 50L10.4 47.2ZM25.4 44.4L27.6 47.2L25.4 50L23.2 47.2Z', INK.lapis, 0.7),
      k.line('M6.6 42.4C12 44.2 26 44.2 31.4 42.4M6.6 48.8C12 50.6 26 50.6 31.4 48.8', 0.5, INK.lacquer, 0.6),
      k.glint('M8 42.6C12 43.6 16 44 20 44', 0.8),
      right,
      k.part(bandB, INK.brass),
      k.shade('M50 46C53 45.7 56 45.2 58 44.5V54.5C56 55.2 53 55.7 50 56Z', 90, 1.2, 0.5),
      k.inlay(disc(43.8, 51.2, 2.1), INK.oxblood, 0.7),
      k.glint('M42.6 50.4C42.8 49.8 43.2 49.6 43.8 49.6', 0.6),
      k.line('M32.6 46.4C38 48.2 52 48.2 57.4 46.4M32.6 52.8C38 54.6 52 54.6 57.4 52.8', 0.5, INK.lacquer, 0.6),
      k.glint('M34 46.6C38 47.6 42 48 46 48', 0.8),
      end,
      // Where they missed: a plate across the step, four rivets and a run of solder.
      k.odd([
        k.part('M29.2 41L34.8 44V54.4L29.2 51.4Z', INK.brass, 0.9),
        k.shade('M32 42.5L34.8 44V54.4L32 52.9Z', 90, 1, 0.5),
        k.tone(disc(30.6, 43, 0.6) + disc(33.4, 44.6, 0.6) + disc(30.6, 49.8, 0.6) + disc(33.4, 51.4, 0.6), INK.lacquer, 1),
        k.inlay('M30.8 51.8C30.4 53.8 31 55.6 32 55.6C33 55.6 33.2 54 32.8 52.6Z', INK.brass, 0.6),
        k.glint('M29.8 42.4V50.2', 0.6),
      ].join('')),
      k.pin(52.4, 50.6),
    ].join('');
  },

  // The Crown of Rings. A circlet of finger rings, one soldered on by each owner since Alexandria and
  // none ever taken off. There has been no room on it for centuries, so the newer ones hang in a chain.
  'crown-of-rings': (k) => {
    const ring = (x: number, y: number, r: number, metal: string) => k.part(disc(x, y, r) + disc(x, y, r * 0.64, true), metal, 1);
    const front = 'M8 30C8 33.5 17.4 36.4 29 36.4C40.6 36.4 50 33.5 50 30L50 37.6C50 41.1 40.6 44 29 44C17.4 44 8 41.1 8 37.6Z';
    const link = (x: number, y: number, metal: string) => k.part(disc(x, y, 2.6) + disc(x, y, 1.4, true), metal, 0.9);
    const edge = (x: number, y: number, rx: number, ry: number) => k.part(oval(x, y, rx, ry), INK.brass, 0.9);
    return [
      // The rings at the back of the circlet.
      ring(19, 20.2, 4.8, INK.brass),
      ring(29, 19.4, 4.8, INK.gilt),
      ring(39, 20.2, 4.8, INK.brass),
      k.inlay(disc(19, 15.6, 1.5), INK.verdigris, 0.6),
      k.inlay(disc(39, 15.6, 1.3), INK.bone, 0.6),
      k.fine(k.line('M25.6 16.4L26.6 17.6M27.6 15L28.6 16.2M29.6 14.6L30.6 15.8M31.6 15.4L32.4 16.6', 0.4, INK.lacquer, 0.7)),
      // The inside: the far wall, and the dark below it.
      k.part(oval(29, 30, 21, 6.4), INK.umber),
      k.shade(oval(29, 30, 21, 6.4), 0, 1.1, 0.5),
      k.line('M9.6 28.6C11 25.8 19 23.8 29 23.8C39 23.8 47 25.8 48.4 28.6', 0.7, INK.brass, 0.9),
      k.inlay('M12.1 33.8C15.4 32 22 31.2 29 31.2C36 31.2 42.6 32 45.9 33.8C42.2 35.6 35.8 36.4 29 36.4C22.2 36.4 15.8 35.6 12.1 33.8Z', INK.lacquer, 0.6),
      k.part(front, INK.brass),
      k.shade('M38 35.9C44.4 35 50 32.6 50 30L50 37.6C50 40.2 44.4 42.6 38 43.5Z', 90, 1.2, 0.55),
      k.line('M8.6 39.6C10 41.6 18 43 29 43C40 43 48 41.6 49.4 39.6', 0.5, INK.lacquer, 0.6),
      k.glint('M9.4 33.2C12 35.4 18 36.8 24 37.2', 0.9),
      // The rings at the front: a sapphire, a signet, a pearl, and an iron ring with a garnet.
      ring(14.5, 29.8, 5.4, INK.gilt),
      ring(24.4, 31.4, 5.4, INK.brass),
      ring(33.6, 31.4, 5.4, INK.gilt),
      ring(43.5, 29.8, 5.4, INK.umber),
      k.part(disc(14.5, 24.6, 2.5), INK.brass, 0.8),
      k.inlay(disc(14.5, 24.6, 1.7), INK.lapis, 0.6),
      k.part(oval(24.4, 26.2, 3, 1.9), INK.brass, 0.9),
      k.fine(k.line('M23 26.2H25.8M24.4 25.1V27.3', 0.4, INK.lacquer, 0.7)),
      k.part(disc(33.6, 25.8, 2.2), INK.bone, 0.9),
      k.part(disc(43.5, 24.6, 2.2), INK.oxblood, 0.9),
      k.glint('M10.6 27.2C11.2 25.8 12.2 25 13.2 24.8M20.6 28.6C21.2 27.4 22.2 26.6 23.2 26.4M29.8 28.6C30.4 27.4 31.4 26.6 32.4 26.4', 0.7),
      k.glint('M32.6 25C32.9 24.6 33.4 24.4 33.8 24.4M42.6 23.8C42.9 23.4 43.3 23.2 43.7 23.2', 0.6),
      // The chain of later rings, hung where the last of the room ran out.
      k.odd([
        link(51.6, 40.4, INK.gilt),
        edge(52.2, 45, 1.2, 2.9),
        link(52.6, 49.6, INK.umber),
        edge(52.2, 54.2, 1.2, 2.8),
        link(50, 57.2, INK.gilt),
        edge(45.4, 57.6, 2.9, 1.2),
        link(41, 57.4, INK.brass),
        k.inlay(disc(51.6, 37.9, 0.8), INK.lapis, 0.4),
        k.glint('M49.6 39.4C50 38.6 50.6 38.2 51.2 38.2M51 48.6C51.4 47.8 52 47.4 52.6 47.4', 0.5),
      ].join('')),
      k.pin(14, 38.6),
    ].join('');
  },

  // The Empty Throne. A carved seat from a ruined fire temple, black with the soot of centuries. Whoever
  // sat in it has been carefully removed: cut out of the back along a chalk line, like a paper doll.
  'empty-throne': (k) => {
    // The back is wound one way and the sitter the other, so the sitter is a hole clean through it.
    const crest = 'C41 11.4 37.6 9.6 35.6 7.4C34.6 6.2 33.4 5.6 32 5.6C30.6 5.6 29.4 6.2 28.4 7.4C26.4 9.6 23 11.4 18.2 11.4';
    const back = `M18.2 11.4V38H45.8V11.4${crest}Z`;
    const doll = 'M25.4 36C25.6 33.6 25.8 30.8 25.6 28C25 29.4 24.4 32 24 33.8C23.2 35.4 21.4 34.2 21.8 32C22.4 29 23.4 25.6 24.4 24.2C25.6 22.8 28.4 22.6 30.5 22.6L30.5 21.2C28.8 20.5 27.6 18.9 27.6 17C27.6 14.6 29.6 12.6 32 12.6C34.4 12.6 36.4 14.6 36.4 17C36.4 18.9 35.2 20.5 33.5 21.2L33.5 22.6C35.6 22.6 38.4 22.8 39.6 24.2C40.6 25.6 41.6 29 42.2 32C42.6 34.2 40.8 35.4 40 33.8C39.6 32 39 29.4 38.4 28C38.2 30.8 38.4 33.6 38.6 36Z';
    // The far side of the cut, seen a little from above and to the left.
    let i = 0;
    const far = doll.replace(/-?\d*\.?\d+/g, (t) => String(n(Number(t) - (i++ % 2 ? 1.9 : 1.5))));
    const stile = 'M12.4 38V11.2C12.4 10.2 13.4 9.6 15.3 9.6C17.2 9.6 18.2 10.2 18.2 11.2V38Z';
    const post = 'M6.8 38V27C6.8 25.2 8 24 9.8 24H18.2V27.6H12.8V38Z';
    const apron = 'M8 37.4H56V45.4H46.4C42 48.2 22 48.2 17.6 45.4H8Z';
    const leg = 'M10.4 45H17.8V52C17.8 53.4 17.2 54.2 16.4 54.6H11.8C11 54.2 10.4 53.4 10.4 52Z';
    const foot = 'M9.6 54.2H18.6L19.2 57.8H9Z';
    const pair = (d: string) => d + flip(d);
    return [
      k.part(pair(stile), INK.umber),
      k.shade(flip(stile), 0, 1, 0.6),
      k.part(back + doll, INK.umber),
      k.tone(back + doll, INK.bone, 0.1),
      k.tone(`M45.8 11.4${crest}V12C25 12.2 39 12.2 45.8 12Z`, INK.lacquer, 0.35),
      k.shade('M43 12H45.8V38H43Z', 75, 1.4, 0.4),
      k.fine(k.line('M20.4 15V36M43.6 15V36M22.8 13.6V22M41.2 13.6V22', 0.5, INK.lacquer, 0.5)),
      k.line('M19.4 12.6C24 12.4 27.2 10.8 29.2 8.6C30 7.6 31 7 32 7C33 7 34 7.6 34.8 8.6C36.8 10.8 40 12.4 44.6 12.6', 0.6, INK.gilt, 0.8),
      k.glint('M18.8 36.6V12C23.6 11.6 26.6 10 28.6 7.8C29.6 6.6 30.8 6.2 32 6.2', 0.9),
      k.glint('M13.2 37V11.6', 0.9),
      // The cut: its fresh wood where the lamp finds the thickness of the back, and the chalk line round it.
      k.odd([
        `<clipPath id="§hdoll"><path d="${doll}"/></clipPath><path clip-path="url(#§hdoll)" d="M0 0H64V64H0Z${far}" fill-rule="evenodd" fill="${INK.vellum}"/>`,
        `<clipPath id="§hwood"><path d="M0 0H64V64H0Z${doll}" clip-rule="evenodd"/></clipPath><path clip-path="url(#§hwood)" d="${doll}" fill="none" stroke="${INK.bone}" stroke-width="2.8" stroke-dasharray="1.5 1.1" opacity="0.6"/>`,
        k.line(doll, 0.9),
      ].join('')),
      k.part(pair(post), INK.umber, 1.1),
      k.shade(flip(post), 0, 1, 0.6),
      k.part(apron, INK.umber),
      k.shade('M8 41.4H56V45.4H46.4C42 48.2 22 48.2 17.6 45.4H8Z', 0, 1.1, 0.5),
      k.inlay('M8 37.4H56V39.4H8Z', INK.brass, 0.8),
      k.glint('M9 38.1H40', 0.8),
      k.part(pair(leg), INK.umber, 1.1),
      k.shade(flip(leg), 0, 1, 0.6),
      k.part(pair(foot), INK.brass, 1),
      k.glint('M10.4 55.2H14.6M45.6 55.2H49.8', 0.7),
      k.part(pair('M11.6 9.6H19V11.4H11.6Z'), INK.brass, 0.9),
      k.part(pair(disc(15.3, 6.6, 2.9) + disc(9.8, 24.6, 2.6)), INK.gilt, 1),
      k.glint('M13.6 6C13.8 5 14.6 4.4 15.6 4.3M47 6C47.2 5 48 4.4 49 4.3M8.2 24C8.4 23.2 9 22.6 9.8 22.5M52.6 24C52.8 23.2 53.4 22.6 54.2 22.5', 0.7),
      k.glint('M7.6 28V37M11.6 24.7H17.6', 0.8),
      k.pin(53.6, 32.4),
    ].join('');
  },

  // The King's Decree. The sceptre Rudolf decreed with: a lapis orb on a rod made at Prague by the hands
  // that made his spyglasses. It draws out like one, a length further than it should, and the orb droops.
  'kings-decree': (k) => {
    // The spyglass part is drawn upright, pommel at the foot, and leant over to the right.
    const t = (d: string) => turn(d, 30, 11, 57);
    const draw = (x: number, y0: number, y1: number) => [
      k.part(t(box(11 - x, y0, 11 + x, y1)), INK.brass, 1.1),
      k.shade(t(box(11 + x * 0.3, y0, 11 + x, y1)), 120, 1.1, 0.55),
      k.glint(t(`M${n(11.7 - x)} ${y0 + 0.8}L${n(11.7 - x)} ${y1 - 0.8}`), 0.8),
    ].join('');
    const ring = (x: number, y: number) => [
      k.part(t(box(11 - x, y, 11 + x, y + 2.2)), INK.gilt, 1),
      k.glint(t(`M${n(11.8 - x)} ${y + 1.1}L${n(11 - x * 0.2)} ${y + 1.1}`), 0.8),
    ].join('');
    // The last draw, bent over: its upper edge out, and its under edge back.
    const [rim, under] = ['M29.7 21.4C35.7 11 38.6 6.7 44.4 16.7', 'L41.6 18.3C38.4 12.7 38.5 12.6 32.5 23Z'];
    const [ox, oy] = [48.6, 27.2];
    // The orb's fittings, drawn upright and turned with it.
    const o = (d: string) => turn(d, -30, ox, oy);
    const belt = o('M40.3 27.4C40.6 29 44 30 48.6 30C53.2 30 56.6 29 56.9 27.4');
    const rib = o('M48.6 30C50.4 32.2 50.4 34.2 48.6 36');
    return [
      k.part(t(disc(11, 54.3, 2.8)), INK.gilt, 1.1),
      k.part(t(box(8.4, 50.2, 13.6, 52)), INK.brass, 1),
      k.part(t(box(7, 37.4, 15, 50.2)), INK.oxblood, 1.2),
      k.fine(k.line(t('M7.4 40.4L14.6 40.4M7.4 47.4L14.6 47.4M9 41.6L13 46.2M13 41.6L9 46.2'), 0.5, INK.gilt, 0.8)),
      k.shade(t(box(12.6, 37.4, 15, 50.2)), 120, 1.1, 0.55),
      k.glint(t('M8 38.4L8 49.2'), 0.9),
      ring(4.8, 35.6),
      draw(3.4, 27.6, 35.6),
      ring(4, 25.8),
      draw(2.6, 18.6, 25.8),
      ring(3.2, 16.8),
      // The draw that should not be there, pulled out one length too far and wilting under the orb.
      k.odd([
        k.part(rim + under, INK.gilt, 1),
        k.shade('M31.1 22.2C37.1 11.8 38.5 9.7 43 17.5' + under, 45, 0.9, 0.5),
        k.glint('M31.4 20.2C33 16.8 35.4 13 38.6 12', 0.7),
        k.fine(k.line('M33.2 16.8L35.2 17.8M36 12.6L37.6 14.2', 0.45, INK.lacquer, 0.6)),
      ].join('')),
      k.part(o(box(46, 16.2, 51.2, 19)), INK.gilt, 1),
      k.part(disc(ox, oy, 8.8), INK.lapis, 1.3),
      k.shade(`M${pt(ox, oy, 8.8, -30)}A8.8 8.8 0 0 1 ${pt(ox, oy, 8.8, 150)}A11 11 0 0 0 ${pt(ox, oy, 8.8, -30)}Z`, 45, 1.1, 0.5),
      // A gilt band round the middle and another up to the finial, which now points at the floor.
      k.line(belt, 3.2),
      k.line(belt, 1.9, INK.gilt),
      k.line(rib, 2.8),
      k.line(rib, 1.6, INK.gilt),
      k.part(o(box(47.5, 35.6, 49.7, 37.6)), INK.gilt, 0.8),
      k.part(o(disc(48.6, 39, 1.9)), INK.gilt, 0.9),
      k.glint(arc(ox, oy, 6.6, 195, 245), 1.4),
      k.glint('M45.2 22.8l0.1 0', 1.6),
      k.pin(23.4, 35.4),
    ].join('');
  },

  // The Split Pearl. A pearl cut in two in an alchemist's workroom, each half showing its rings and the
  // grain it grew around. They have not forgotten: a strand of nacre still runs from one to the other.
  'royal-blood': (k) => {
    const left = 'M22 16A15 15 0 0 0 22 46A5.6 15 0 0 0 22 16Z';
    const right = 'M42 20A15 15 0 0 1 42 50A5.6 15 0 0 1 42 20Z';
    const rings = (x: number, y: number) => oval(x, y, 3.7, 10) + oval(x, y, 1.9, 5.4);
    const strand = 'M26.8 29.2C30 31.4 33.6 32.4 37.4 33.4';
    const thread = 'M27.2 35.8C30.2 39.4 34 40.2 37.2 39';
    return [
      k.part(left, INK.bone),
      k.tone(left, INK.vellum, 0.4),
      k.tone('M22 46A15 15 0 0 1 8.6 37.6C12 41.6 16.6 43.6 22 43.4Z', INK.vellum, 0.7),
      k.tone('M8.6 37.6C12 41.6 16.6 43.6 22 43.4V44.6C16.4 44.8 11.4 42.4 8.6 37.6Z', INK.lapis, 0.25),
      k.tone('M9.6 28.4C10.4 23 14.4 18.6 19.6 17.4C16 20.4 13.8 24 13 28.4C12.4 31.4 10 32.2 9.6 28.4Z', INK.bone, 1),
      k.inlay(oval(22, 31, 5.6, 15), INK.vellum, 1),
      k.tone(oval(22, 31, 3.7, 10), INK.lapis, 0.12),
      k.tone(oval(22, 31, 1.9, 5.4), INK.gilt, 0.4),
      k.line(rings(22, 31), 0.4, INK.bone, 0.6),
      k.inlay(disc(22, 31, 0.8), INK.umber, 0.4),
      k.part(right, INK.bone),
      k.tone(right, INK.vellum, 0.45),
      k.tone('M52.6 24.4A15 15 0 0 1 42 50C48.6 47.6 53.4 42 54.6 35.6C55.4 31.4 54.6 27.6 52.6 24.4Z', INK.vellum, 0.7),
      k.fine(k.shade('M52.6 24.4A15 15 0 0 1 42 50C48.6 47.6 53.4 42 54.6 35.6C55.4 31.4 54.6 27.6 52.6 24.4Z', 45, 1.4, 0.3)),
      k.tone('M54.6 26.8C56.4 29.6 57.2 33 56.8 36.4C56.2 33.6 55.4 31 54.2 28.8Z', INK.lapis, 0.3),
      k.tone('M44.4 22.4C47.4 21.4 50.6 22.4 52.6 24.8C49.8 24 47 24.2 44.8 25.2Z', INK.bone, 1),
      k.inlay(oval(42, 35, 5.6, 15), INK.bone, 1),
      k.tone(oval(42, 35, 3.7, 10), INK.gilt, 0.22),
      k.tone(oval(42, 35, 1.9, 5.4), INK.lapis, 0.1),
      k.line(rings(42, 35), 0.4, INK.vellum, 0.8),
      k.inlay(disc(42, 35, 0.8), INK.umber, 0.4),
      // The strand that never let go, gathering a drop as it sags.
      k.odd([
        k.line(strand, 1.7),
        k.line(strand, 0.8, INK.bone),
        k.inlay('M31.6 32C30.8 33.6 31.2 35.2 32.2 35.2C33.2 35.2 33.4 33.6 32.6 32.2Z', INK.bone, 0.5),
        k.line(thread, 1),
        k.line(thread, 0.45, INK.bone),
      ].join('')),
      k.pin(51.6, 41.6),
    ].join('');
  },

  // The Wild Court. A jack-in-the-box, its fool sprung out in red with blue bells. A second fool is
  // peeping over the rim, dressed as the first the other way about, and nobody packed him.
  'the-wild-court': (k) => {
    const front = 'M11 36H37V58H11Z';
    const side = 'M37 36L46 30V52L37 58Z';
    const lid = 'M20 30L23 12H49L46 30Z';
    const body = 'M26.4 38C25.8 33 27.6 29.6 26.8 25.6C26.4 23.4 27.6 21.6 29.8 21.6H33.8C36 21.6 37 23.4 36.6 25.6C35.8 29.6 37.4 33 36.8 38Z';
    const hornL = 'M26.4 12.4C26.2 9.6 28 7.8 30.4 7.6C27.6 6 23.6 5 20.6 7C19.4 7.8 19 9.4 19.6 10.6C20.8 9.4 23 9.4 24.6 10.6C25.4 11.2 26 11.8 26.4 12.4Z';
    const hornR = 'M37.2 12.4C37.4 9.6 35.6 7.8 33.2 7.6C36 6 40 5 43 7C44.2 7.8 44.6 9.4 44 10.6C42.8 9.4 40.6 9.4 39 10.6C38.2 11.2 37.6 11.8 37.2 12.4Z';
    return [
      k.part(lid, INK.umber),
      k.inlay('M22.4 27.8L24.6 14.2H46.8L44.6 27.8Z', INK.oxblood, 0.7),
      k.shade('M35 14.2H46.8L44.6 27.8H35Z', 75, 1.3, 0.5),
      k.glint('M23.4 13.2H40', 0.8),
      k.part('M11 36L20 30H46L37 36Z', INK.lacquer),
      k.moves([
        k.part(body, INK.oxblood),
        k.inlay('M28.4 27.6L30 25L31.6 27.6L30 30.2ZM31.8 33.6L33.4 31L35 33.6L33.4 36.2Z', INK.lapis, 0.5),
        k.shade('M33 21.6H33.8C36 21.6 37 23.4 36.6 25.6C35.8 29.6 37.4 33 36.8 38H33Z', 80, 1.2, 0.5),
        k.part('M25.4 22.6L26.8 19.6L28.6 21.8L30.4 19.2L32 21.6L33.6 19.2L35.4 21.8L37.2 19.6L38.4 22.6C35 24.2 28.8 24.2 25.4 22.6Z', INK.bone, 0.9),
        k.part(disc(31.8, 14.6, 5.4), INK.bone, 1.1),
        // The face of the court fool, carved like a mask on a misericord.
        ENGRAVED ? [
          k.line('M27.7 13.4Q29 12.4 31 13.4L30.7 15.6L32 15.7M32.6 13.3Q34.2 12.4 35.8 13.5M30.4 17.1Q31.8 16.6 33.2 17.2', .58),
          k.tone('M28 14Q29 13.6 30.6 14.4Q29.1 15.5 28 14ZM32.9 14.4Q34.5 13.6 35.5 14Q34.4 15.5 32.9 14.4Z', INK.lacquer, 1),
          k.fine(k.line('M33.9 15.5L35.9 14.9M34.2 16.4L36.1 15.5M34.1 17.3L35.5 16.6M33.5 18.4L34.7 17.7M30.7 18.5H32.2', .37)),
        ].join('') : [
          k.tone(disc(28.8, 16.4, 1.1) + disc(34.8, 16.4, 1.1), INK.oxblood, 0.45),
          k.line('M29.2 16.8C30.6 18.4 33 18.4 34.4 16.8', 0.6),
          k.tone(disc(29.8, 14.2, 0.6) + disc(33.8, 14.2, 0.6), INK.lacquer, 1),
          k.inlay(disc(31.8, 15.8, 0.8), INK.oxblood, 0.4),
        ].join(''),
        k.part(hornL + hornR, INK.oxblood, 0.9),
        k.part('M26.4 12.6C26.4 9 28.8 7.4 31.8 7.4C34.8 7.4 37.2 9 37.2 12.6C35.4 11.6 33.6 11.2 31.8 11.2C30 11.2 28.2 11.6 26.4 12.6Z', INK.oxblood, 0.9),
        k.part(disc(19.6, 11.2, 1.5) + disc(44, 11.2, 1.5), INK.lapis, 0.8),
        k.glint('M27.6 11C28 9.4 29.6 8.4 31 8.4', 0.6),
      ].join(''), 31.8, 37),
      k.part(front, INK.umber),
      k.inlay('M14 39H34V55H14Z', INK.lapis, 0.7),
      k.inlay('M24 40L32 47L24 54L16 47Z', INK.gilt, 0.7),
      k.inlay('M24 40L16 47H24ZM32 47L24 54V47Z', INK.oxblood, 0.5),
      k.fine(k.inlay('M14 39H17.4L14 42ZM34 39H30.6L34 42ZM14 55H17.4L14 52ZM34 55H30.6L34 52Z', INK.gilt, 0.4)),
      k.glint('M11.8 37H36', 0.8),
      k.part(side, INK.umber),
      k.inlay('M39.4 37.4L43.6 34.6V50.4L39.4 53.2Z', INK.oxblood, 0.6),
      k.shade(side, 70, 1.2, 0.6),
      k.part(disc(41.6, 43.6, 1.4), INK.brass, 0.9),
      k.part('M41.4 42.6L50.6 45.4L50.2 47.2L41 44.4Z', INK.brass, 0.9),
      k.part(disc(51.2, 46.6, 1.8), INK.umber, 1),
      // The fool nobody packed, in blue with red bells, looking up at the other.
      k.odd([
        k.part('M13.8 36C13.8 33.2 15.4 31.6 17.4 31.6C19.4 31.6 21 33.2 21 36Z', INK.bone, 0.8),
        k.part('M13.8 33.6C14 31.2 15.6 30.2 17.4 30.2C19.2 30.2 20.8 31.2 21 33.6C19.8 32.8 18.6 32.6 17.4 32.6C16.2 32.6 15 32.8 13.8 33.6ZM14.4 31.6C13.4 30.4 11.6 30.4 10.8 31.6C11.8 31.4 12.8 31.8 13.4 32.6ZM20.4 31.6C21.4 30.4 23.2 30.4 24 31.6C23 31.4 22 31.8 21.4 32.6Z', INK.lapis, 0.7),
        k.part(disc(10.8, 32.2, 1) + disc(24, 32.2, 1), INK.oxblood, 0.6),
        k.tone(disc(16.4, 34.4, 0.5) + disc(18.8, 34.2, 0.5), INK.lacquer, 1),
        k.part(oval(13.6, 36, 1.3, 1) + oval(21.4, 36, 1.3, 1), INK.bone, 0.6),
      ].join('')),
      k.pin(41.4, 37.4),
    ].join('');
  },

  // The Empty Seat. A folding chair with a velvet cushion, left free at every rite for the student who
  // had not arrived yet. The school's cat has been keeping it warm for him since about 1700.
  'the-empty-seat': (k) => {
    const leg = 'M11 34.8H16.2C22 37 28 41.6 32 44.4C36.4 47.4 43 50.4 49.8 52.4C51 52.8 52 53.3 52.6 54H43.6C39.6 52.4 35.6 50.2 32 48C27 45.2 18.6 40.4 11 34.8Z';
    const shoe = 'M6 56.2C6 55 6.8 54 8.6 54H10.4V58.4H8.6C6.8 58.4 6 57.4 6 56.2Z';
    const cushion = 'M10 27.8C10 24.6 12 23.4 16 23.4H48C52 23.4 54 24.6 54 27.8C54 31 52 32.2 48 32.2H16C12 32.2 10 31 10 27.8Z';
    const cat = 'M22.6 25.8C18.6 25.8 16.2 23.4 16.2 19.8C16.2 17.4 17 15.4 18.2 14.2L17.6 9.6L21.4 12.4C22.4 12 23.6 11.9 24.6 12.2L27.8 9.4L28 13.6C30.4 14 33.2 13.2 36.2 13.2C42.6 13.2 47.4 16.8 47.4 21.2C47.4 24 45.6 25.8 43 25.8Z';
    const tail = 'M45.2 23.4C49.4 24.2 51.2 27.6 50.4 32C50 34.4 48.4 36 46.8 35.8C48 33.8 48.4 31 47.4 28.4C46.8 26.8 45.8 26 44.4 25.8Z';
    return [
      k.part(flip(leg), INK.brass, 1.2),
      k.shade(flip(leg), 0, 1.1, 0.6),
      k.part(leg, INK.brass, 1.2),
      k.shade('M11 34.8H13.4C20 39.6 27 43.6 32 46.2C36 48.4 40.4 50.8 46.4 54H43.6C39.6 52.4 35.6 50.2 32 48C27 45.2 18.6 40.4 11 34.8Z', 90, 1.1, 0.5),
      k.glint('M17.2 35.6C23 38 28 41.8 32 44.4M36 47C41 49.8 45 51.4 49 52.8', 0.8),
      k.part('M10.4 54H53.6V58.4H10.4Z', INK.umber, 1.2),
      k.shade('M10.4 56.4H53.6V58.4H10.4Z', 0, 0.9, 0.6),
      k.line('M11 55.2H53', 0.5, INK.vellum, 0.6),
      k.part(shoe + flip(shoe), INK.brass, 1),
      k.glint('M7 55.8C7.2 55.2 7.8 54.8 8.6 54.8', 0.6),
      k.part('M8.6 31H55.4V34.8H8.6Z', INK.umber, 1.1),
      k.shade('M8.6 33H55.4V34.8H8.6Z', 0, 0.9, 0.6),
      k.part('M8.6 31H6.8C5.8 31 5.2 31.8 5.2 32.9C5.2 34 5.8 34.8 6.8 34.8H8.6Z' + flip('M8.6 31H6.8C5.8 31 5.2 31.8 5.2 32.9C5.2 34 5.8 34.8 6.8 34.8H8.6Z'), INK.brass, 1),
      k.part(cushion, INK.verdigris),
      k.shade('M10 27.8C10 31 12 32.2 16 32.2H48C52 32.2 54 31 54 27.8C50 29.6 14 29.6 10 27.8Z', 70, 1.1, 0.5),
      k.line('M12.4 31.4H51.6', 0.6, INK.gilt, 0.8),
      k.part('M12.2 31.2H14.2L15.4 37.8H11Z', INK.gilt, 0.8),
      k.part('M49.8 31.2H51.8L53 37.8H48.6Z', INK.gilt, 0.8),
      k.fine(k.line('M12.4 34V37.6M13.2 34V37.6M14 34V37.6M50 34V37.6M50.8 34V37.6M51.6 34V37.6', 0.3, INK.lacquer, 0.6)),
      k.part(disc(32, 44.4, 2.6), INK.gilt, 1),
      // The cat, asleep, who considers the matter settled.
      k.odd([
        k.part(tail, INK.umber, 1),
        k.part(cat, ENGRAVED ? INK.lacquer : INK.umber, 1.1),
        ENGRAVED ? k.fine(k.line('M27.6 15Q31 18 27 23M32.4 22C32.4 15 40 14.5 44 18.6M31.2 21Q31.3 17 34.6 15M34.3 23.5Q39 22 42.7 23M19 23L18 22M26 22.6L25 23.4', .49, INK.vellum)) : '',
        k.shade('M47.4 21.2C47.4 24 45.6 25.8 43 25.8H22.6C20 25.8 18 24.8 17 23.2C24 24.4 38 24 47.2 19.6Z', 30, 1, 0.6),
        k.tone('M18.4 10.8L20.6 12.6L18.6 13.6ZM27.2 10.6L27 13.2L25.2 12.4Z', INK.oxblood, 0.6),
        k.inlay('M19.4 25.8C19.4 24.2 21.4 23.6 23.2 24C24.6 24.4 25.2 25.2 24.8 25.8Z', INK.umber, 0.6),
        k.line('M18.4 18C19 18.6 19.8 18.6 20.4 18M22 17.8C22.6 18.4 23.4 18.4 24 17.8', 0.55, INK.bone),
        k.inlay(disc(21.2, 20, 0.5), INK.oxblood, 0.3),
        k.fine(k.line('M18.6 20.6L14.2 19.8M18.6 21.4L14.4 22.2M23.8 20.6L27.6 20M23.8 21.4L27.4 21.8', 0.3, INK.bone, 0.8)),
        k.glint('M29 14.4C33 13.8 38 13.8 41.6 15.2M17.2 16.6C17.4 15.6 17.8 14.8 18.4 14.4M46 25.2C47.6 26.6 48 29 47.8 31', 0.7),
      ].join('')),
      k.pin(32, 44.4),
    ].join('');
  },

  // Trinity. Three rings enameled red, blue and green, joined so that no one of them can be taken away.
  // Somebody has tried, with a jeweler's saw, and the saw is now stuck fast in the green one.
  trinity: (k) => {
    // Each ring is a broad band of enamel in a gilt setting. Red lies over blue, blue over green and
    // green over red, so no two of them are linked and yet none of the three can come away.
    const [O, I, g] = [15, 9, 1.1];
    const ring = (x: number, y: number) => disc(x, y, O) + disc(x, y, I, true);
    const enamel = (x: number, y: number) => disc(x, y, O - g) + disc(x, y, I + g, true);
    const dress = (x: number, y: number, ink: string) => [
      k.part(ring(x, y), INK.gilt),
      k.inlay(enamel(x, y), ink, 0.6),
      k.fine(k.shade(band(x, y, I + g, O - g, -15, 135), 45, 1.2, 0.5)),
      k.glint(arc(x, y, O - 3, 200, 248), 1.5),
      k.glint(arc(x, y, I + 0.8, 20, 70), 0.8),
    ].join('');
    // A stretch of a ring laid back over another, its cut ends left without a line.
    const over = (x: number, y: number, ink: string, a: number, b: number) => [
      k.tone(band(x, y, I, O, a, b), INK.gilt, 1),
      k.tone(band(x, y, I + g, O - g, a, b), ink, 1),
      k.line(arc(x, y, O, a, b) + arc(x, y, I, a, b), 1.3),
      k.line(arc(x, y, O - g, a, b) + arc(x, y, I + g, a, b), 0.6),
    ].join('');
    const s = (d: string) => turn(d, 32, 30, 35);
    return [
      dress(30, 35, INK.verdigris),
      dress(37.5, 22, INK.lapis),
      dress(22.5, 22, INK.oxblood),
      over(30, 35, INK.verdigris, 164, 210),
      over(30, 35, INK.verdigris, 271, 315),
      k.glint(arc(30, 35, O - 3, 200, 210), 1.5),
      // The saw, drawn level and turned: its blade in the cut it made and no further, its frame over the band.
      k.odd([
        k.line(s('M38.6 35L45.4 35'), 2.2),
        k.part(s('M34.2 33.7L34.2 43.6C34.2 44.6 35 45.4 36 45.4L48 45.4C49 45.4 49.8 44.6 49.8 43.6L49.8 33.7L48 33.7L48 43.6L36 43.6L36 33.7Z'), INK.brass, 1),
        k.shade(s('M34.2 44.5L49.8 44.5L49.8 45.4L34.2 45.4Z'), 120, 0.7, 0.6),
        k.glint(s('M35.1 36.6L35.1 43.4'), 0.6),
        k.line(s('M35 35L49 35'), 1.1),
        k.line(s('M35 35L49 35'), 0.45, INK.bone),
        k.part(s(box(33.4, 33, 36.8, 36.4) + box(47.2, 33, 50.6, 36.4)), INK.brass, 0.9),
        k.part(s('M50.6 33.8L52.6 33.8L52.6 36.2L50.6 36.2Z'), INK.brass, 0.9),
        k.part(s('M52.6 33.6C54.6 32.6 57 32.8 60 33.2C61.4 33.4 61.4 36.6 60 36.8C57 37.2 54.6 37.4 52.6 36.4Z'), INK.vellum, 1.1),
        k.shade(s('M52.6 35.4L61 35.4L61 37.4L52.6 37.4Z'), 30, 0.8, 0.55),
        k.glint(s('M53.6 34.2C55.6 33.6 57.6 33.8 59.4 34'), 0.6),
      ].join('')),
      k.pin(13.4, 13.6),
    ].join('');
  },

  // The Threefold Pact. Three phials of colored glass, salt, sulfur and mercury, tied at the neck to lean
  // together. Paracelsus made bodies of the three; one has been, and sits underneath out of the draft.
  'threefold-pact': (k) => {
    const vial = (x: number, top: number, bot: number, w: number) => {
      const [a, b] = [x - w / 2, x + w / 2];
      return `M${a - 0.7} ${top}L${b + 0.7} ${top}L${b + 0.7} ${top + 1.8}L${b} ${top + 1.8}L${b} ${bot - w / 2}C${b} ${n(bot + w * 0.16)} ${a} ${n(bot + w * 0.16)} ${a} ${bot - w / 2}L${a} ${top + 1.8}L${a - 0.7} ${top + 1.8}Z`;
    };
    const cork = (x: number, top: number) => box(x - 2.8, top - 4.4, x + 2.8, top + 0.4);
    const L = (d: string) => turn(d, 22, 14, 56);
    const Rt = (d: string) => turn(d, -22, 50, 56);
    const man = 'M28.4 55.6C27.4 52.4 27.6 49 29.4 46.8C28.2 45.8 27.8 44 28.4 42.4C29.2 40.4 31.8 39.8 33.4 41C34.2 41.6 34.4 42.6 34.3 43.2L35.2 44L34.3 44.4C34.2 45.2 33.8 45.6 33.2 45.8L35.4 46.2C36.6 46.4 37 47.4 36.8 48.4L36.6 52.8L37.8 54.4C38.2 55 37.8 55.6 37.2 55.6Z';
    const cord = 'M25.6 21.6C29 23 35 23 38.4 21.6M25.8 24C29.2 25.4 34.8 25.4 38.2 24M31.6 25C30.4 27.6 29.4 30 28.6 32.4M32.6 25C33.6 27.8 34.4 30.2 35.4 32.2';
    return [
      k.part(vial(32, 11, 51, 7), INK.lapis, 1.1),
      k.tone(box(28.5, 12.8, 35.5, 41), INK.bone, 0.28),
      k.line('M28.6 41C30 40 34 40 35.4 41', 0.6, INK.bone, 0.9),
      k.glint('M29.8 15V47', 0.9),
      k.part(cork(32, 11), INK.vellum, 1),
      k.part(L(vial(14, 15, 56, 7.6)), INK.oxblood, 1.1),
      k.tone(L(box(10.2, 16.8, 17.8, 38)), INK.bone, 0.28),
      k.line(L('M10.2 38C12 38.8 16 38.8 17.8 38'), 0.6, INK.bone, 0.8),
      k.fine(k.shade(L(box(14.6, 38, 17.8, 55)), 112, 1.2, 0.4)),
      k.glint(L('M11.6 19L11.6 51'), 1),
      k.part(L(cork(14, 15)), INK.vellum, 1),
      k.part(Rt(vial(50, 15, 56, 7.6)), INK.verdigris, 1.1),
      k.tone(Rt(box(46.2, 16.8, 53.8, 40)), INK.bone, 0.28),
      k.line(Rt('M46.2 40C48 40.8 52 40.8 53.8 40'), 0.6, INK.bone, 0.8),
      k.fine(k.tone(Rt('M48 43L49.4 43L49.4 44.4L48 44.4ZM50.6 45.4L52 45.4L52 46.8L50.6 46.8ZM48.4 48L49.6 48L49.6 49.2L48.4 49.2ZM51 50.8L52.2 50.8L52.2 52L51 52Z'), INK.bone, 0.7)),
      k.fine(k.shade(Rt(box(50.6, 40, 53.8, 55)), 68, 1.2, 0.4)),
      k.glint(Rt('M47.6 19L47.6 51'), 1),
      k.part(Rt(cork(50, 15)), INK.vellum, 1),
      k.fine(k.tone(disc(30.4, 9, 0.4) + disc(33, 7.6, 0.4) + disc(31.6, 10.4, 0.3), INK.umber, 1)),
      // The cord of the pact, twice round all three and knotted.
      k.line(cord, 1.6),
      k.line(cord, 0.75, INK.vellum),
      k.part(oval(32.1, 24.6, 1.5, 1.2), INK.vellum, 0.7),
      // The body the three of them make, hugging its knees out of the draft.
      k.odd([
        k.part(man, INK.bone, 0.9),
        k.tone('M33.6 46C35 46 37.2 46.4 36.8 48.4L36.6 52.8L37.8 54.4C38.2 55 37.8 55.6 37.2 55.6H34.8C35.8 52.4 35.6 48.6 33.6 46Z', INK.vellum, 0.8),
        k.line('M30 47.8C31.4 49.8 33.8 50.6 36 50.2', 1.7),
        k.line('M30 47.8C31.4 49.8 33.8 50.6 36 50.2', 0.8, INK.bone),
        k.part(disc(36.4, 50.1, 0.9), INK.bone, 0.5),
        k.tone(disc(32.8, 42.9, 0.45), INK.lacquer, 1),
        k.glint('M28.6 52C28.4 49.6 28.8 47.8 29.8 46.6', 0.5),
      ].join('')),
      k.pin(28.6, 32.2),
    ].join('');
  },

  // Brotherhood. Three brothers carved in ivory, arm in arm, their names worn off the plinth. The middle
  // one has had a long night: the other two are holding him up, and his feet do not reach the ground.
  brotherhood: (k) => {
    const side = 'M16.4 12C20.2 12 22.4 14.8 22.2 18.6C22 20.6 21.4 22 20.6 23C22.6 24.4 23.6 27 23.6 31L25 48.8H8.2L9.6 31C9.8 27 11 24.4 12.4 23C11 21.4 10.6 19.6 10.6 17.8C10.6 14.6 12.8 12 16.4 12Z';
    const hood = 'M16.6 15C18.6 16 19.6 17.6 19.4 19.6C19.2 21.2 18 22.2 16.6 22.2C15.2 22.2 14 21.2 13.8 19.6C13.6 17.6 14.6 16 16.6 15Z';
    const mid = 'M32 9.4C36 9.4 38.4 12.2 38.2 16C38.2 17.8 37.6 19.2 36.8 20.2C38.6 21.6 39.6 24.4 39.6 28L40.4 41.4H23.6L24.4 28C24.4 24.4 25.4 21.6 27.2 20.2C26.4 19 25.8 17.6 25.8 15.8C25.8 12.2 28 9.4 32 9.4Z';
    const sleeve = 'M27.6 21C25 20 22.2 19.8 19.8 20.6C18.8 21 18.6 22.4 19.4 23C21.8 24.4 25 25 27.8 24.6Z';
    const hand = 'M19.6 22.4C18.6 23.4 18.6 25.4 19.6 26C20.4 26.4 21 25.4 20.8 24Z';
    const hug = 'M22.8 29.6C25.2 30.6 27.8 31.4 30.4 31.6C31 31.6 31.2 32.8 30.6 33.2C27.8 34.2 24.8 33.8 22.4 32.6Z';
    const shade = 'M20.6 23C22.6 24.4 23.6 27 23.6 31L25 48.8H19.4C20.2 40 19.8 30 18.2 23.4Z';
    const shade2 = flip('M12.4 23C11 24.4 10 27 9.8 31L8.4 48.8H15.4C14.4 40 14.8 30 15.6 23.4Z');
    return [
      k.part('M7 48.6H57V58H7Z', INK.umber),
      k.shade('M7 50.6H57V58H7Z', 0, 1.3, 0.5),
      k.line('M7 50.6H57', 0.7, INK.vellum, 0.7),
      k.line('M10.6 53.6H13.4M15.4 53.6H21.6M11.6 55.8H19M26.6 53.6H31M33.4 53.6H37.4M28 55.8H30.4M33.2 55.8H36.2M42.4 53.6H44.6M47 53.6H53.4M44 55.8H51.6', 0.6, INK.vellum, 0.7),
      k.glint('M7.6 49.4H40', 0.8),
      k.part(mid, INK.bone),
      k.tone('M36.8 20.2C38.6 21.6 39.6 24.4 39.6 28L40.4 41.4H35.2C36 34 35.8 26 34.2 21.2Z', INK.vellum, 0.85),
      k.line('M32 9.8C31.2 12.6 31.2 16 32 19.8', 0.5, INK.vellum, 0.9),
      k.line('M28 30V41M32 29V41M36 30V41', 0.5, INK.vellum, 0.9),
      k.part(side, INK.bone),
      k.tone(shade, INK.vellum, 0.85),
      k.fine(k.shade(shade, 100, 1.4, 0.3)),
      k.part(flip(side), INK.bone),
      k.tone(shade2, INK.vellum, 0.85),
      k.fine(k.shade(shade2, 100, 1.4, 0.3)),
      k.tone(hood + flip(hood), INK.umber, 0.75),
      k.shade(hood + flip(hood), 60, 1, 0.55),
      k.line(hood + flip(hood), 0.6, INK.vellum),
      k.line('M12.6 36V48.6M16.6 35V48.6M20.4 36V48.6', 0.5, INK.vellum, 0.9),
      k.line(flip('M12.6 36V48.6M16.6 35V48.6M20.4 36V48.6'), 0.5, INK.vellum, 0.9),
      k.inlay(hug + flip(hug), INK.bone, 0.8),
      k.inlay(sleeve + flip(sleeve), INK.bone, 0.8),
      k.inlay(hand + flip(hand), INK.bone, 0.6),
      k.line('M10.2 31.8C12.6 32.8 16 33 18.4 32.6M53.8 31.8C51.4 32.8 48 33 45.6 32.6', 0.6, INK.umber, 0.8),
      k.glint('M11.4 16.4C11.8 13.8 13.8 12.6 16 12.6M26.4 14.4C26.8 11.8 28.6 10.2 31 10M42.6 16.4C43 13.8 45 12.6 47.2 12.6', 0.8),
      // His feet, dangling clear of the plinth.
      k.odd(k.part('M28.8 41C28.6 43.4 29 45 30 45.4C31 45.8 31.6 44.6 31.4 43L31.2 41ZM35.2 41C35.4 43.4 35 45 34 45.4C33 45.8 32.4 44.6 32.6 43L32.8 41Z', INK.bone, 0.8)),
      k.pin(52, 53.6),
    ].join('');
  },

  // The Inheritance. A house key of brass with a heart in its bow, rubbed bright where hands have held it,
  // handed down from one owner to the next. It is wearing a band of black crepe for the last of them.
  'the-inheritance': (k) => {
    const t = (d: string) => turn(d, 12, 32, 32);
    const heart = 'M14 37.4C17 35 19.4 32.6 19.2 30.2C19 28.2 17.4 27.2 16 27.4C15 27.6 14.4 28.2 14 29C13.6 28.2 13 27.6 12 27.4C10.6 27.2 9 28.2 8.8 30.2C8.6 32.6 11 35 14 37.4Z';
    const bow = t(oval(14, 32, 8.6, 9.6) + heart);
    const [kx, ky] = spin(36, 29.2, 12, 32, 32);
    const [px, py] = spin(9.6, 38.6, 12, 32, 32);
    return [
      k.part(t(box(27, 30.3, 54, 33.7)), INK.brass, 1.1),
      k.shade(t(box(27, 32.2, 54, 33.7)), 12, 1, 0.55),
      k.glint(t('M28 31L44 31'), 0.7),
      k.part(t('M44.6 33.7L53 33.7L53 43.4L50.4 43.4L50.4 40.2L48.4 40.2L48.4 43.4L44.6 43.4Z'), INK.brass, 1.1),
      k.shade(t('M49 33.7L53 33.7L53 43.4L50.4 43.4L50.4 40.2L49 40.2Z'), 102, 1, 0.5),
      k.line(t('M46.4 35.6L46.4 41.6'), 0.5, INK.lacquer, 0.7),
      k.part(t('M54 30.2L55.8 30.8L55.8 33.2L54 33.8Z'), INK.brass, 0.9),
      k.part(t(box(21.6, 28.8, 27.4, 35.2)), INK.brass, 1.1),
      k.part(t(box(23.2, 27.8, 25.2, 36.2)), INK.brass, 1),
      k.shade(t(box(21.6, 33, 27.4, 35.2)), 12, 0.9, 0.55),
      k.part(bow, INK.brass, 1.2),
      k.shade(t('M22.6 32C22.6 37.6 18.6 41.6 14 41.6C11.4 41.6 9 40.4 7.6 38.4C12 39.4 17 37.6 19.2 33.4Z'), 30, 1.1, 0.55),
      k.glint(t('M6.6 30C7 25.6 10.4 22.8 14 22.6M9.8 29C10.6 27.6 11.6 27.4 12.6 27.8'), 0.9),
      // The crepe, tied round the shank in a bow, its ends cut in swallowtails.
      k.odd([
        k.part(t(box(33.4, 29.1, 38.6, 34.9)), INK.lacquer, 1),
        k.part(`M${kx - 0.6} ${ky}L${kx - 3.4} ${ky + 10.6}L${kx - 2} ${ky + 9.6}L${kx - 1.4} ${ky + 11}L${kx + 0.8} ${ky + 0.6}ZM${kx + 0.4} ${ky}L${kx + 2.8} ${ky + 10.2}L${kx + 3.6} ${ky + 8.8}L${kx + 4.6} ${ky + 9.8}L${kx + 1.6} ${ky - 0.4}Z`, INK.lacquer, 0.9),
        k.part(t('M36 29.6C33.6 26.8 30.4 26 29.6 27.6C28.8 29.2 31.8 30.4 36 29.8ZM36 29.6C38.4 26.8 41.6 26 42.4 27.6C43.2 29.2 40.2 30.4 36 29.8Z'), INK.lacquer, 0.9),
        k.part(disc(kx, ky, 1.3), INK.lacquer, 0.8),
        k.line(t('M34.4 29.6L34.6 34.4M36 29.6L36.2 34.4M37.4 29.6L37.6 34.4'), 0.3, INK.bone, 0.45),
        k.glint(t('M30.6 27.4C31.8 27 33.6 27.6 35 28.8M37.4 28.2C38.6 27.4 40.4 26.8 41.6 27.4'), 0.5),
      ].join('')),
      k.pin(px, py),
    ].join('');
  },

  // Accord. Two chased wings carry the smaller bells. The middle one hangs
  // from the eyelid of the sun, with a star punched through its clapper.
  accord: (k) => {
    const { lacquer, brass, gilt, umber, bone, oxblood, lapis, verdigris } = INK;
    const wing = (d: string) => d + flip(d);
    const feathers = wing('M27 16C19 17 17 10 6 12C8 13 10 15 12 16L4 16C5 19 8 21 11 21L6 22C9 26 13 26 17 24C20 22 22 21 27 22Z');
    const scroll = wing('M32 20C23 29 23 14 15 17C9 19 12 26 17 24C20 23 19 20 17 20C15 20 15 22 16 22C13 22 14 18 18 19C22 20 22 31 32 26Z');
    const rays = Array.from({ length: 13 }, (_, i) => {
      const a = 180 + i * 15;
      return `M${pt(32, 17, 7, a-9)}L${pt(32, 17, i % 2 ? 10 : 13, a)}L${pt(32, 17, 7, a+9)}Z`;
    }).join('');
    const pearls = Array.from({ length: 18 }, (_, i) =>
      `M${pt(32, 17, 7.6, i*20)}l.01 0`).join('');
    const bell = (x: number, y: number, angle: number, scale: number, enamel: string) => {
      // Put every contour in plate coordinates so the drawer cuts the same
      // tilted silhouette as the bell and the hatched shadow follows it.
      const p = (d: string) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) =>
        spin(x + scale * Number(a), y + scale * Number(b), angle, x, y).join(' '));
      const body = p('M-10 23C-4 17 -9 7 0 5C9 7 4 17 10 23C7 26 -7 26 -10 23Z');
      const dark = p('M1 6C9 8 4 17 10 23L3 22C1 19 4 11 1 6Z');
      const lips = p('M-10.5 23C-10 20 10 20 10.5 23C12 28 -12 28 -10.5 23Z');
      const ribs = p('M-3 8C-6 12 -3 17 -7 21M3 8C6 12 3 17 7 21M-5 10C-2 9 2 9 5 10M-6 19C-2 18 2 18 6 19');
      const heart = p('M0 9C0 11 3 13 4 14C2 15 1 17 0 19C-1 17 -2 15 -4 14C-3 13 0 11 0 9Z');
      return [
        k.part(p(oval(0, 3, 2.5, 3.6) + oval(0, 3, 1, 2, true)), brass, .85),
        k.part(body, gilt, 1.3),
        k.tone(dark, umber, .62),
        k.shade(dark, angle + 30, 1.2, .65),
        k.line(ribs, .65),
        k.fine(k.line(p('M-1 7C-3 12 -1 17 -3 20M1 7C3 12 1 17 3 20M-7 20C-2 18.8 2 18.8 7 20'), .38, umber)),
        k.glint(p('M-3.5 9C-5.4 12 -3.8 16 -6.9 20'), 1.2),
        k.inlay(p(oval(0, 6.3, 3.6, 1.4)), brass, .8),
        k.inlay(heart, enamel, .85),
        k.tone(p('M0 10L3.4 14L0 13.7ZM0 18L-3.4 14L0 14Z'), bone, .26),
        k.tone(p('M0 18L3.4 14L0 14Z'), lacquer, .44),
        k.glint(p('M-1.8 14L-.2 12'), .8),
        k.fine(k.line(p('M-4 20L-3 19.9M-1 19.8L1 19.8M3 19.9L4 20M-1.5 7.9L1.5 7.9'), .68)),
        k.fine(k.line(p('M-5.6 17L-4.6 16M-5.8 18L-4.8 17M4.5 14L5.3 13'), .4, umber)),
        k.part(lips, brass, .95),
        k.inlay(p(oval(0, 24, 9, 1.65)), lacquer, .45),
        k.glint(p('M-9 22.8C-6 21.3 -2 21.6 1 21.6'), .85),
        k.moves([
          k.line(p('M0 24L0 27'), 1.9, gilt),
          k.part(p(disc(0, 27.5, 2.6)), gilt, 1),
          k.inlay(p('M0 25.4L.6 27L2 27.5L.6 28L0 29.6L-.6 28L-2 27.5L-.6 27Z'), enamel, .35),
        ].join(''), x, y),
      ].join('');
    };
    return [
      k.part(feathers, verdigris, 1.05),
      k.line(wing('M9 13C14 14 18 19 25 18M6 17C9 19 16 20 21 19M9 23L14 21'), .85, gilt),
      k.fine(k.line(wing('M11 16L15 18M8 20L13 21M16 14L20 17'), .5)),
      k.part(scroll, brass, 1),
      k.glint(wing('M13 21C12 17 18 15 22 20C25 24 27 25 30 23'), .8),
      bell(16, 22, 12, .79, oxblood),
      bell(48, 22, -12, .79, verdigris),
      k.part(rays, gilt, .8),
      k.part(disc(32, 17, 8.4), brass, 1.1),
      k.inlay(disc(32, 17, 6.9), lapis, .8),
      k.fine(k.line(pearls, .76, gilt)),
      k.glint(arc(32, 17, 7.6, 206, 268), .55),
      k.odd([
        k.inlay('M25.4 17C29 12 35 12 38.6 17C35 22 29 22 25.4 17Z', bone, .9),
        k.line('M28.5 13.3L27.7 12M30.2 12.6L29.8 11.3M32 12.4V10.8M33.8 12.6L34.2 11.3M35.5 13.3L36.3 12', .52, gilt),
        k.inlay(disc(32, 17, 2.8), oxblood, .7),
        k.inlay(disc(32, 17, 1.4), lacquer, .5),
        k.tone(disc(31.2, 16, .8), bone, 1),
        k.line('M29 21L28 22M32 21.6V23M35 21L36 22', .65, gilt),
      ].join('')),
      bell(32, 24, 0, 1.16, lapis),
      k.pin(32, 25),
    ].join('');
  },

  // The Unadorned. A plain frame of pale deal with nothing in it, made that way on purpose. A bluebottle
  // has settled in the middle of the nothing, and seems quite comfortable there.
  'the-unadorned': (k) => {
    const frame = 'M12 17H52V58H12ZM19 24V51H45V24Z';
    const wings = 'M33.5 37C30.3 38.3 28 41.3 28.8 42.5C29.5 43.5 32.5 41.8 34.3 38ZM34.5 37C37.7 38.3 40 41.3 39.2 42.5C38.5 43.5 35.5 41.8 33.7 38Z';
    return [
      k.line('M20 15.4L32 7.4L44 15.4', 1.4),
      k.line('M20 15.4L32 7.4L44 15.4', 0.6, INK.vellum),
      k.part('M30.4 5.4H33.6V8.4C33.6 9.8 30.4 9.8 30.4 8.4Z', INK.brass, 0.9),
      k.part(disc(20, 16, 1.4) + disc(20, 16, 0.6, true) + disc(44, 16, 1.4) + disc(44, 16, 0.6, true), INK.brass, 0.7),
      k.part(frame, INK.vellum),
      k.tone('M19 24L17.4 22.4H46.6L45 24ZM19 24L17.4 22.4V52.6L19 51Z', INK.umber, 0.55),
      k.shade('M52 17V58H12L19 51H45V24Z', 50, 1.4, 0.45),
      k.line('M12 17L19 24M52 17L45 24M52 58L45 51M12 58L19 51', 0.6, INK.lacquer, 0.7),
      k.line('M17.4 22.4H46.6V52.6H17.4Z', 0.4, INK.lacquer, 0.5),
      k.fine(k.line('M15 19.6C24 19.2 34 20.2 49 19.6M15 55.2C26 55.6 38 54.8 49 55.4M14.6 22C15 32 14.4 44 15 54M49.4 22C49 34 49.6 44 49.2 54M24 20.8C28 21.2 33 20.6 38 21', 0.4, INK.umber, 0.6)),
      k.glint('M12.8 56.6V17.8H50.8', 0.9),
      k.glint('M45.6 24.6V50.6H19.6', 0.6),
      // The fly on the nothing, a bluebottle by the look of him.
      k.odd([
        k.tone(wings, INK.bone, 0.55),
        k.line(wings, 0.35, INK.lacquer, 0.7),
        k.line('M32.8 35.8L30.5 34L29.5 35.3M32.8 36.8L29.8 37.8M33 37.5L31.3 40M35.2 35.8L37.5 34L38.5 35.3M35.2 36.8L38.2 37.8M35 37.5L36.7 40', 0.4),
        k.inlay(oval(34, 39.8, 1.8, 3), INK.lapis, 0.5),
        k.inlay(oval(34, 36, 2, 1.8), INK.lacquer, 0.5),
        k.inlay(disc(34, 33.5, 1.4), INK.lacquer, 0.4),
        k.tone(disc(33.3, 33.3, 0.6) + disc(34.7, 33.3, 0.6), INK.oxblood, 1),
        k.glint('M33.3 38.5C33.5 38 34 37.8 34.5 38', 0.45),
      ].join('')),
      k.pin(15.6, 54.4),
    ].join('');
  },
};
