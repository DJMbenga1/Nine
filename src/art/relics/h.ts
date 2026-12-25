import type { RelicId } from '../../game/types';
import { INK } from '../palette';
import type { RelicDraw } from './kit';

/**
 * Drawer H: gilded-lineage, redoubled, the-copper-crucible, the-retort, the-alchemical-marriage, the-great-transmutation, the-inverted-world, the-overflowing-chalice, communion, alchemists-eye, the-unfinished-work, scrap-metal.
 */

const n = (v: number) => Math.round(v * 10) / 10;
/** An ellipse as path data; `cw` 1 winds it the other way, to cut a hole in a part. */
const oval = (x: number, y: number, rx: number, ry = rx, cw = 0) => {
  const [a, b] = [n(rx), n(ry)];
  return `M${n(x - a)} ${n(y)}a${a} ${b} 0 1 ${cw} ${n(2 * a)} 0a${a} ${b} 0 1 ${cw} ${n(-2 * a)} 0Z`;
};
/** A stretch of a circle's rim, from angle a to angle b in degrees (0 is east, 90 south). */
const arc = (x: number, y: number, r: number, a: number, b: number) => {
  const p = (t: number) => `${n(x + r * Math.cos((t * Math.PI) / 180))} ${n(y + r * Math.sin((t * Math.PI) / 180))}`;
  return `M${p(a)}A${r} ${r} 0 0 1 ${p(b)}`;
};
/** A sliver of metal at (x, y), turned a degrees and grown z times: one filing. */
const sliver = (x: number, y: number, a: number, z = 1) => {
  const c = z * Math.cos((a * Math.PI) / 180);
  const s = z * Math.sin((a * Math.PI) / 180);
  const p = (u: number, v: number) => `${n(x + u * c - v * s)} ${n(y + u * s + v * c)}`;
  return `M${p(-1.6, -0.6)}L${p(1.6, -0.4)}L${p(1.4, 0.6)}L${p(-1.6, 0.5)}Z`;
};

export const DRAWINGS: Partial<Record<RelicId, RelicDraw>> = {
  // The Chrysopoeia. A bar of the alchemists' gold, poured in a sand mold and never stamped. The best
  // of them warned their students that gold was not the point, and this bar seems to have listened:
  // its far end is still lead, with a fleck or two of gold working through.
  'gilded-lineage': (k) => {
    const bar = 'M6 52H50L57 39.4L49.5 30.1H17.5L13.5 37.3Z';
    const top = 'M13.5 37.3H45.5L49.5 30.1H17.5Z';
    const end = 'M45.5 37.3L50 52L57 39.4L49.5 30.1Z';
    // Where the Work gave out: a ragged front back across the top and down the face.
    const front = 'M41.8 30.1C40.2 31.2 41 32.4 39.8 33.4C38.4 34.6 39.4 36 37.8 37.3C36.6 39.4 38.8 40.6 37.9 42.6C37.2 44.4 39.6 45.4 38.8 47.4C38.2 49 39.8 50.4 39.4 52';
    const lead = 'M41.8 30.1H49.5L57 39.4L50 52H39.4C39.8 50.4 38.2 49 38.8 47.4C39.6 45.4 37.2 44.4 37.9 42.6C38.8 40.6 36.6 39.4 37.8 37.3C39.4 36 38.4 34.6 39.8 33.4C41 32.4 40.2 31.2 41.8 30.1Z';
    return [
      k.part(bar, INK.brass),
      k.tone(end, INK.umber, 0.35),
      k.shade('M6 52H50L48.2 46H8.4Z', 30, 1.5, 0.3),
      k.inlay(top, INK.gilt, 0.8),
      k.tone('M21.4 37.3L29.4 30.1H35.4L27.4 37.3Z', INK.bone, 0.4),
      k.fine(`<path d="${oval(24, 34.6, 0.8, 0.4)}${oval(33.4, 32.6, 0.6, 0.3)}${oval(29, 31.4, 0.5, 0.3)}" fill="${INK.brass}"/>`),
      k.glint('M13.8 36.2L17.6 31.2M7.4 50.8L13 38.8', 0.9),
      k.glint('M15.4 38.7H36.4', 0.7),
      k.odd([
        k.tone(lead, INK.lapis, 1),
        k.tone(lead, INK.bone, 0.42),
        k.tone(lead, INK.umber, 0.14),
        k.tone(end, INK.lacquer, 0.3),
        k.shade(end, 65, 1.2, 0.45),
        k.line(front, 0.55, INK.lacquer, 0.85),
        k.line('M37.8 37.3H45.5L49.5 30.1M45.5 37.3L50 52', 0.9),
        k.line('M39.4 52H50L57 39.4L49.5 30.1H41.8', 1.3),
        k.line('M40.4 38.7H44.6M43.2 31.4H47.8', 0.7, INK.bone, 0.45),
        `<path d="M40.2 40.2l1.6-.5.5 1.2-1.5.6ZM40.9 45.3l1.3-.6.6 1.1-1.4.5ZM42.7 33l1.3-.4.4.9-1.3.5Z" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.35"/>`,
      ].join('')),
      k.pin(22, 33.4),
    ].join('');
  },

  // The Rubedo. A gold ring set with a red pearl, the last color of the Work. The pearl has grown twice
  // since it was set; the claws gave up, and the jeweler put it in a belt instead, and let it out twice.
  redoubled: (k) => {
    const band = oval(31, 44, 16.4, 13.4) + oval(31, 44.8, 11, 8.8, 1);
    const pearl = oval(31, 18, 11.6);
    const cup = 'M23.2 31C23.2 29.4 27 28.4 31 28.4C35 28.4 38.8 29.4 38.8 31L36.6 35.6C34.6 36.8 27.4 36.8 25.4 35.6Z';
    const belt = 'M19.2 15.6C26 17.8 36 17.8 42.8 15.6L43.2 20.4C36 22.8 26 22.8 18.8 20.4Z';
    return [
      k.part(band, INK.brass),
      k.tone('M14.8 46C14 37.6 21.4 30.6 31 30.6C35.4 30.6 39.2 32 42 34.4C38.8 34.4 35 36 31 36C25 36 20.2 40 20 45Z', INK.gilt, 0.75),
      k.shade('M38 33.2C44 34.6 47.4 39 47.4 44C47.4 51.4 40 57.4 31 57.4C40 56.6 43.6 50.6 42 44.8C41.2 41 39.6 37.6 36.4 35Z', 60, 1.3, 0.5),
      k.inlay('M20 44.8C20 50 25 53.6 31 53.6C37 53.6 42 50 42 44.8C41 49 36.6 51.6 31 51.6C25.4 51.6 21 49 20 44.8Z', INK.gilt, 0.7),
      k.glint('M17 41.6C17.8 36.4 21.6 32.6 26.4 31.4', 1.1),
      k.part('M24.8 29.8L15.8 25.6L16.6 23.8L26.6 28.6ZM37.2 29.8L46.2 25.6L45.4 23.8L35.4 28.6Z', INK.brass, 0.9),
      k.glint('M17.4 24.6L24 27.8', 0.5),
      k.part(cup, INK.brass, 1.1),
      k.tone('M23.2 31C23.2 29.6 26 28.8 29 28.5L28.6 36.4C27 36.3 26 36 25.4 35.6Z', INK.gilt, 0.7),
      k.shade('M34 28.6C36.6 28.9 38.8 29.6 38.8 31L36.6 35.6C35.8 36.1 34.6 36.4 33.4 36.6Z', 90, 1.1, 0.5),
      k.part(pearl, k.finish(INK.oxblood, 'ruby')),
      k.shade('M40.2 10.8A11.6 11.6 0 0 1 24.6 27.6A13.4 13.4 0 0 0 40.2 10.8Z', 50, 1.2, 0.5),
      k.tone(oval(26.4, 12.6, 4.4, 3.2), INK.bone, 0.2),
      k.line('M41 22.4C39.6 25.4 37 27.6 33.8 28.6', 0.6, INK.vellum, 0.6),
      k.glint('M22.4 13.6C23.8 10.2 27 8 30.4 7.8', 1.4),
      k.glint('M25 15.4l.4-.4', 1.3),
      k.odd([
        k.inlay(belt, INK.vellum, 0.8),
        k.fine(k.line('M20 16.8C26.4 18.8 35.6 18.8 42 16.8M19.8 19.4C26.4 21.6 35.6 21.6 42.2 19.4', 0.4, INK.umber, 0.8)),
        `<path d="${oval(29.4, 19.8, 0.7, 0.9)}${oval(26.6, 19.6, 0.7, 0.9)}" fill="${INK.lacquer}"/>`,
        k.line('M30.6 18.4C30.8 19.4 30.8 20.4 30.6 21.4M27.8 18.2C28 19.2 28 20.2 27.8 21.2', 0.4, INK.umber, 0.7),
        k.inlay('M33 16.2H38.8V23.6H33ZM34.3 17.5V22.3H37.5V17.5Z', INK.brass, 0.8),
        k.line('M34.2 19.9H37.8', 0.8, INK.brass),
        k.inlay('M38.8 17.4C40.6 17.2 41.8 17.4 42.6 17.8L42.8 20.4C41.8 21 40.4 21.2 38.8 21.4Z', INK.vellum, 0.6),
      ].join('')),
      k.pin(18.4, 47),
    ].join('');
  },

  // The Copper Alembic. The head of a still, beaten from one sheet of copper, green where the drips ran
  // and gold where it was rubbed. Somebody has bent its beak round into its own head, so that what it
  // distills goes round again; it no longer knows which came first.
  'the-copper-crucible': (k) => {
    const tube = 'M34 42.3L44.6 50.5C48 53.5 56 52.9 57.8 47.5C59.6 42.1 59.4 30.4 55.8 22.8C52.1 15.2 43.5 8.2 35.7 7.8C30.1 7.7 24.2 10.3 23.2 14.1L25.6 14.7C26.6 10.9 29.9 10.3 35.5 10.6C43.3 11 49.5 16.4 53 24C56.6 31.6 56.8 41.1 55 46.5C53.2 51.9 50 51.3 46.6 48.3L36.8 38.9Z';
    const dome = 'M19.6 44C12 41.6 8.6 35.4 10 29C11.6 21.6 17.4 17.4 24 15.6C30.6 17.4 36.4 21.6 38 29C39.4 35.4 36 41.6 28.4 44Z';
    const collar = 'M19.6 43.4V50C19.6 51.4 21.8 52.2 24 52.2C26.2 52.2 28.4 51.4 28.4 50V43.4Z';
    const socket = 'M21.8 18.2V14.8C21.8 13.8 26.2 13.8 26.2 14.8V18.2Z';
    const copper = (d: string) => k.tone(d, INK.oxblood, 0.42);
    return [
      k.odd([
        k.part(tube, INK.brass, 1.1),
        copper(tube),
        k.line('M54 26C56 32 56.6 38 56.2 44', 1.8, INK.verdigris, 0.8),
        k.line('M49.6 16C45.6 11.6 40.8 9.3 36 9.2', 1.6, INK.gilt, 0.9),
        k.shade('M44.6 50.5C48 53.5 56 52.9 57.8 47.5C59.6 42.1 59.4 30.4 55.8 22.8L54.4 23.4C57.6 31 57.8 41.6 56.4 47C54.6 51.6 48.6 51.8 45.6 49.4Z', 40, 1.1, 0.5),
        k.glint('M38.4 40.6L45.8 47.2', 0.6),
        k.glint('M31 8.7C33 8.2 35 8.1 37 8.3', 0.6),
      ].join('')),
      k.part(collar, INK.brass, 1.1),
      copper(collar),
      k.shade('M25 43.4H28.4V50C28.4 51.2 27 52 25 52.2Z', 90, 1.1, 0.5),
      k.part(dome, INK.brass),
      copper(dome),
      k.shade('M27 16.6C32.4 18.8 37 23 38 29C39.4 35.4 36 41.6 28.4 44H26.6C31.6 38 32.4 26 27 16.6Z', 60, 1.3, 0.5),
      k.tone('M12.4 38.2C12.8 40.4 14.6 42 17.4 43.2L18.4 39.6ZM33.4 39.4C33.6 41 32.6 42.4 30.6 43.4L29.6 39.8ZM22.2 18.6C21.6 21 21.8 23.4 22.6 25C23 23 23.2 20.8 23.4 18.4Z', INK.verdigris, 0.75),
      k.line('M10.8 36.4C15.6 39.4 32.4 39.4 37.2 36.4', 0.7, INK.lacquer, 0.6),
      k.fine(`<path d="${oval(13.6, 37.6, 0.5)}${oval(18.4, 38.6, 0.5)}${oval(24, 39, 0.5)}${oval(29.6, 38.6, 0.5)}${oval(34.4, 37.6, 0.5)}" fill="${INK.lacquer}" opacity="0.7"/>`),
      k.glint('M12.6 34C12 27.6 16.4 21.4 22.6 18.6', 1.2),
      k.part(socket, INK.brass, 0.9),
      copper(socket),
      k.pin(22.6, 48.2),
    ].join('');
  },

  // The Retort. A glass retort on its cork ring, a little blue still in the bulb. Whatever goes into it
  // comes back out a little changed, and what is coming out of it at the moment is square.
  'the-retort': (k) => {
    const glass = 'M14.4 28.1C13.2 20 17.6 13.4 23.4 13.8C27 14 29 15.6 31.2 17.4L56.6 40.6Q57.8 41.8 56.4 42.4L31.6 23.8C29.4 22.2 27.4 22 25.8 23C24 24.2 23.4 26.4 23.6 28.8A12.5 12.5 0 1 1 14.4 28.1Z';
    const liquid = 'M6.4 42H29.6A11.8 11.8 0 0 1 6.4 42Z';
    return [
      k.part(oval(18, 53.6, 10.4, 3.4), INK.umber, 1.1),
      k.part(glass, k.finish(INK.lacquer, 'glass'), 1.2),
      k.tone(glass, k.finish(INK.bone, 'glass'), 0.3),
      k.tone(liquid, INK.lapis, 0.9),
      k.line('M6.8 42H29.2', 0.6, INK.bone, 0.6),
      k.glint('M7.4 38C8 33.6 10.6 30.4 13.6 29.2', 1.4),
      k.glint('M17.4 17C19 15.2 21.2 14.6 23.4 14.8', 0.9),
      k.glint('M30.4 18.4L53.6 39.4', 0.7),
      k.glint('M10.6 45.4C11.4 47.6 13 49.2 15 50', 0.6),
      k.line('M27.4 48.2C25.6 50.4 22.8 51.8 19.8 52', 0.6, INK.vellum, 0.8),
      k.inlay('M7.6 53.6C7.6 55.5 12.3 57 18 57C23.7 57 28.4 55.5 28.4 53.6C28.4 54.8 23.7 55.6 18 55.6C12.3 55.6 7.6 54.8 7.6 53.6Z', INK.umber, 0.8),
      k.fine(`<path d="${oval(12, 54.8, 0.35)}${oval(16.4, 55.6, 0.35)}${oval(21.4, 55.4, 0.35)}${oval(25.6, 54.6, 0.35)}" fill="${INK.vellum}" opacity="0.7"/>`),
      k.odd([
        k.line('M57 42.3C57.2 42.9 57.2 43.4 57 44', 1, INK.lapis),
        k.inlay('M54.8 44.6H59.2V49H54.8Z', INK.lapis, 0.6),
        k.inlay('M54.8 44.6L55.9 43.5H60.3L59.2 44.6Z', INK.lapis, 0.5),
        k.tone('M54.8 44.6L55.9 43.5H60.3L59.2 44.6Z', INK.bone, 0.45),
        k.inlay('M59.2 44.6L60.3 43.5V47.9L59.2 49Z', INK.lapis, 0.5),
        k.shade('M59.2 44.6L60.3 43.5V47.9L59.2 49Z', 90, 0.8, 0.6),
        k.glint('M55.5 48.2V45.4', 0.6),
      ].join('')),
      k.pin(11.2, 53.4),
    ].join('');
  },

  // The Chymical Wedding. The bath from the old plates of the Work, in which the king and the queen are
  // dissolved together and brought back. Its author called the whole affair a jest; they are in it now.
  'the-alchemical-marriage': (k) => {
    const body = 'M12 30C12 39 15 46 19.4 47.6H44.6C49 46 52 39 52 30C52 33 43.4 35 32 35C20.6 35 12 33 12 30Z';
    const F = [7.2, -4.4, 0.2, -1.8, 0.6, -3.6, 1.2, -5, 0.4, -1, 1, -1.8, 1.8, -2, 0.6, -0.6, 1.6, -0.8, 2.2, -0.3, 0.7, 0.5, 0.9, 1.5, 0.5, 2.5, -0.5, 1.6, -0.5, 3.4, 0.1, 4.8, 0.6, 1.6, -0.2, 3, -1.6, 3.2, -1, 0.2, -1.8, 0.2, -2.4, 0.4, -6.6, 3.2];
    /** A leg over the rim, foot up; m -1 faces it the other way. */
    const foot = (x: number, y: number, m = 1) => {
      const p = F.map((v, i) => n(i % 2 ? v : v * m));
      return k.part(`M${x} ${y}l${p.slice(0, 2).join(' ')}c${p.slice(2, 44).join(' ')}l${p.slice(44).join(' ')}Z`, INK.vellum, 1);
    };
    const nail = (x: number, y: number) => k.fine(`<path d="${oval(x, y, 0.6, 0.45)}" fill="${INK.oxblood}"/>`);
    return [
      k.part('M24.6 46.4L24.2 50.6H27.2L27.6 46.4ZM39.4 46.4L39.8 50.6H36.8L36.4 46.4Z', INK.umber, 0.9),
      k.part('M17.6 46.4C17.4 49.4 16.6 51 15.6 52H21C20.2 50.8 20.4 48.6 21.2 46.8ZM46.4 46.4C46.6 49.4 47.4 51 48.4 52H43C43.8 50.8 43.6 48.6 42.8 46.8Z', INK.brass, 1),
      k.part(oval(18.3, 53, 2.9, 1.5) + oval(45.7, 53, 2.9, 1.5), INK.brass, 1),
      k.shade('M43 46.4H48.4V54.6H43Z', 70, 1, 0.45),
      k.part(body, INK.lapis),
      k.shade('M38 34.8C44 34.2 49 33 52 30C52 39 49 46 44.6 47.6H32C37.4 44 39.6 39 38 34.8Z', 60, 1.2, 0.55),
      k.fine(k.line('M13.4 35.2C18 37.8 24 39 32 39C40 39 46 37.8 50.6 35.2', 0.6, INK.gilt, 0.8)),
      k.glint('M13.8 34.4C14.4 39 16.2 42.8 18.8 45', 1.1),
      k.part(oval(32, 30, 20, 4.8) + oval(32, 30.4, 17.6, 3.4, 1), INK.gilt, 1.1),
      k.inlay(oval(32, 30.4, 17.6, 3.4), INK.umber, 0.8),
      k.tone(oval(32, 31, 16.4, 2.6), INK.lapis, 0.85),
      k.glint('M26 31.4H31M34 32.4H38', 0.6),
      k.glint('M14.6 28.4C18 26.6 24 25.6 30 25.4', 0.8),
      k.odd([
        foot(23.4, 28.4, -1),
        foot(19.8, 29.8, -1),
        k.fine(k.line('M17.6 28.4l-.4-1M16.2 27.5l-.4-1M14.8 26.6l-.4-1M19.6 26.2l-.4-1M18.2 25.3l-.4-1', 0.4, INK.umber, 0.9)),
        k.glint('M7.4 21C7.8 22.6 7.8 24 7.4 25.2M20.8 30.4C20 31.4 18.4 32.4 16.6 32.4M43.2 30.4C44 31.4 45.6 32.4 47.4 32.4', 0.6),
        foot(40.6, 28.4),
        nail(52.7, 17.3),
        k.moves(foot(44.2, 29.8) + k.glint('M56.6 21C56.2 22.6 56.2 24 56.6 25.2', 0.6) + nail(56.3, 18.7), 53, 27.4),
      ].join('')),
      k.pin(18.6, 40),
    ].join('');
  },

  // The Great Work. A chrysalis of the golden kind that gave chrysalises their name; the Work, said the
  // later Hermeticists, is the remaking of the practitioner. Someone is checking whether it is done yet.
  'the-great-transmutation': (k) => {
    const twig = 'M6 10.6C14 8.6 24 9.4 32 9C40 8.6 50 7 58 8.4L57.6 11.4C50 10.4 40 12 32 12.4C24 12.8 14 12 6.4 13.8Z';
    const pupa = 'M31 16.6C33 16.6 34.6 18 35.8 20.4C37.8 24.4 40.4 29.6 41.4 35C42.4 40.6 41.8 46.8 39 51.2C37 54.4 34 56.2 31 56.6C28 56.2 25 54.4 23 51.2C20.2 46.8 19.6 40.6 20.6 35C21.6 29.6 24.2 24.4 26.2 20.4C27.4 18 29 16.6 31 16.6Z';
    return [
      k.part('M44.6 9.6L48.8 3.8L50.4 4.8L46.8 10Z', INK.umber, 1),
      k.part(twig, INK.umber, 1.2),
      k.shade(twig, 0, 1.1, 0.5),
      k.glint('M8 10.4C16 8.8 26 9.6 32 9.4C40 9 48 7.6 56 8.6', 0.6),
      k.moves([
        k.inlay('M28.4 12.2C29.4 13.6 32.6 13.6 33.6 12.2Z', INK.bone, 0.6),
        k.part('M30 12.6H32L31.7 16.8H30.3Z', INK.lacquer, 0.8),
        k.part(pupa, INK.brass),
        k.tone('M31 16.6C26 24 19 34 21.6 48C23.4 53 27 56 31 56.6C27.6 50 26.4 30 31 16.6Z', INK.gilt, 0.8),
        k.shade('M33.4 17.6C38 24 43 34 41.4 45C40.4 51 36 55.6 31 56.6C35 52 37 46 36.8 39.6C37 31.6 35.6 23.6 33.4 17.6Z', 70, 1.2, 0.5),
        k.line('M27.4 21.4C29.8 22.2 32.2 22.2 34.6 21.4M25.4 25C29 26.2 33 26.2 36.6 25', 0.6, INK.lacquer, 0.55),
        k.line('M23.6 29.4C28.4 31.2 33.6 31.2 38.4 29.4', 1, INK.lacquer, 0.8),
        `<path d="${oval(25.4, 30, 0.65)}${oval(28.2, 30.6, 0.65)}${oval(31, 30.8, 0.65)}${oval(33.8, 30.6, 0.65)}${oval(36.6, 30, 0.65)}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.3"/>`,
        k.line('M22.8 34C22.2 41 24.4 48.4 30.6 53.4', 0.8, INK.lacquer, 0.6),
        k.glint('M21.8 36.4C21.4 41.4 22.2 46 24.4 49.6', 1.2),
        k.glint('M27.4 21C28.2 19.4 29.4 18.2 30.6 17.8', 0.9),
        k.odd([
          k.part('M44.6 35L43.8 34.2L40 38L40.8 38.8Z', INK.bone, 0.7),
          k.part('M44.4 32.2L46.8 34.6L45.4 36L43 33.6Z', INK.brass, 0.8),
          k.part(oval(50.6, 28.4, 7), INK.brass, 1.1),
          k.inlay(oval(50.6, 28.4, 5.4), INK.bone, 0.7),
          k.line(arc(50.6, 28.4, 3.9, 198, 268), 1.6, INK.lacquer),
          k.line(arc(50.6, 28.4, 3.9, 290, 342), 1.6, INK.oxblood),
          k.line('M50.6 28.4L54 25', 0.7),
          `<circle cx="50.6" cy="28.4" r="0.8" fill="${INK.lacquer}"/>`,
          k.glint(arc(50.6, 28.4, 6.2, 190, 250), 0.7),
        ].join('')),
      ].join(''), 31, 12.6),
      k.pin(13, 11.2),
    ].join('');
  },

  // The Smaragdine Tablet. An emerald, step-cut, with the old saying on it that what is below is like
  // what is above. Whoever hung it up took the saying at its word, and hung it from below.
  'the-inverted-world': (k) => {
    const slab = 'M17 6H47L52 11V39L47 44H17L12 39V11Z';
    const table = 'M19.6 10.4H44.4L47.6 13.6V36.4L44.4 39.6H19.6L16.4 36.4V13.6Z';
    return [
      k.part(slab, INK.verdigris),
      k.tone('M17 6H47L44.4 10.4H19.6L16.4 13.6V36.4L12 39V11Z', INK.bone, 0.3),
      k.shade('M52 11V39L47 44H17L19.6 39.6H44.4L47.6 36.4V13.6Z', 45, 1.1, 0.55),
      k.line('M17 6L19.6 10.4M47 6L44.4 10.4M52 11L47.6 13.6M52 39L47.6 36.4M47 44L44.4 39.6M17 44L19.6 39.6M12 39L16.4 36.4M12 11L16.4 13.6', 0.5, INK.lacquer, 0.6),
      k.inlay(table, INK.verdigris, 0.7),
      k.line('M25.6 14.6H38.4M20.8 18H30.4M31.8 18H43.2M20.8 21.2H26.6M28 21.2H43.2M20.8 24.4H34.6M36 24.4H43.2M20.8 27.6H24.4M25.8 27.6H43.2M20.8 30.8H31.2M32.6 30.8H43.2M20.8 34H38.6', 0.6, INK.lacquer, 0.55),
      k.glint('M13.4 38V11.6L17.4 7.4H40', 1.1),
      k.fine(k.glint('M38.6 22.6l1.2-.6M24.4 32.4l.8-.4', 0.5)),
      k.odd([
        k.line('M21.6 47.2L32 55.4L42.4 47.2', 2, INK.lacquer),
        k.line('M21.6 47.2L32 55.4L42.4 47.2', 1.1, INK.vellum),
        k.fine(k.line('M24.4 49.6l.5-.8M27.4 52l.5-.8M30 54l.5-.8M39.6 49.6l-.5-.8M36.6 52l-.5-.8M34 54l-.5-.8', 0.4, INK.umber, 0.9)),
        k.part(oval(21, 45.8, 1.7) + oval(21, 45.8, 0.7, 0.7, 1) + oval(43, 45.8, 1.7) + oval(43, 45.8, 0.7, 0.7, 1), INK.brass, 0.7),
        k.part(oval(32, 56.4, 2.2, 1.6), INK.brass, 0.9),
        k.shade(oval(32, 56.4, 2.2, 1.6), 60, 0.9, 0.5),
        k.glint('M30.6 55.8l1.2-.6', 0.8),
      ].join('')),
      k.pin(20.6, 34.4),
    ].join('');
  },

  // The Brimming Cup. Pewter, filled to the brim for each student who finished the rite. This one was
  // filled a little past the brim, and the wine has stood up over the rim ever since, waiting.
  'the-overflowing-chalice': (k) => {
    const wine = 'M15.8 26.6C13.2 25 12.6 21.4 14.8 18.8C17.8 15.4 24.4 13.8 32 13.8C39.6 13.8 46.2 15.4 49.2 18.8C51.4 21.4 50.8 25 48.2 26.6C43.6 28.4 20.4 28.4 15.8 26.6Z';
    const rim = 'M15.6 26C15.6 28 23 29.6 32 29.6C41 29.6 48.4 28 48.4 26C48.4 27 41 28.2 32 28.2C23 28.2 15.6 27 15.6 26Z';
    const grey = (d: string) => k.tone(d, INK.lacquer, 0.22);
    const pewter = (d: string, w = 1.3) => k.part(d, INK.bone, w) + grey(d);
    return [
      pewter('M19 55.6C19 53.4 24.6 52 32 52C39.4 52 45 53.4 45 55.6C45 57.6 39.4 58.6 32 58.6C24.6 58.6 19 57.6 19 55.6Z'),
      k.shade('M36 52.2C41 52.6 45 53.8 45 55.6C45 57.6 39.4 58.6 32 58.6C38 57.4 40 55 36 52.2Z', 70, 1.2, 0.5),
      pewter('M24.6 53.6C26 50.6 28.8 49 32 49C35.2 49 38 50.6 39.4 53.6ZM30.2 50V41.4H33.8V50Z', 1.1),
      pewter(oval(32, 45.4, 4.2, 2.6), 1.1),
      k.shade('M32.6 43H36.2V47.8H32.6ZM33.2 49H39.4L37 53.6H33.2Z', 90, 1.1, 0.5),
      pewter('M15.6 26C15.6 33 21 40 28.6 41.6H35.4C43 40 48.4 33 48.4 26Z'),
      k.shade('M36 27C40 27 44 26.8 48.4 26C48.4 33 43 40 35.4 41.6H32C38.4 37 40 31 36 27Z', 70, 1.2, 0.55),
      k.line('M16.4 30.6C21.6 33.2 42.4 33.2 47.6 30.6M17.4 32.6C22.6 35.2 41.4 35.2 46.6 32.6', 0.5, INK.lacquer, 0.6),
      k.glint('M18 29.6C19 33.4 21.6 36.8 25 39', 1.3),
      k.glint('M20.6 55C22.4 53.8 26 53.2 29.6 53', 0.8),
      k.odd([
        k.part(wine, INK.oxblood),
        k.line('M16.8 25.8C18.4 23.6 25 22.4 32 22.4C39 22.4 45.6 23.6 47.2 25.8', 0.6, INK.bone, 0.3),
        k.tone('M15.8 26.6C13.2 25 12.6 21.4 14.8 18.8C17.8 15.4 24.4 13.8 32 13.8C25 14.6 18.4 16.4 16.4 19.6C14.8 22 15 24.6 15.8 26.6Z', INK.bone, 0.25),
        k.shade('M40 14.4C44 15 47.4 16.6 49.2 18.8C51.4 21.4 50.8 25 48.2 26.6C46 27.4 42 27.8 38 28C43.4 24 43.6 18.2 40 14.4Z', 60, 1.3, 0.45),
        k.glint('M17.6 19.2C20.4 16.6 25.2 15.2 30.2 15', 1.4),
        k.glint('M36.6 15.6l2.6.4M38.8 17.6l1.6.3', 0.8),
      ].join('')),
      k.inlay(rim, INK.bone, 0.8),
      grey(rim),
      k.inlay('M45.8 27.4C46.6 31 45.4 33.6 44.4 35.6C43.6 37.4 44.6 38.4 44.2 39.4C43.6 40.4 42 39.6 42.2 37.8C42.4 35.6 43.8 32 43.6 28.4ZM19.4 28.4C20.4 30.6 19 32.4 19.8 34.4C20.2 35.4 19.2 36 18.6 35.2C18 34.2 18.8 31.6 18.2 29.2Z', INK.oxblood, 0.6),
      k.tone('M36 54.6C38.6 53.8 42 54 42.6 55.4C43 56.8 40 57.4 37.4 57C35.2 56.6 34.6 55.2 36 54.6Z', INK.oxblood, 0.6),
      k.pin(22.4, 55.4),
    ].join('');
  },

  // Communion. A wishbone from the refectory, passed from hand to hand at the night office and never
  // pulled, because nobody could agree how. It has three arms, and no two alike.
  communion: (k) => {
    const vee = 'M30.2 57.4L29.2 52.4C20.8 46.4 13.4 33 11 20.6C10.4 17.2 10.2 13.4 12.4 11.4C14.4 9.6 18 10.2 18.8 12.8C19.2 14.4 18.2 15.8 17.4 16.8C16.6 21.6 17.8 26.4 19.8 31.4C22.6 38.2 26.6 43.6 32 47.4C36.6 44 39.6 40.4 41.6 36.6C42.4 35.2 43.2 34.4 44.4 33.2C46.6 31 47.6 26.4 49 22.2C50 19 53 16.6 55.8 17.4C58.6 18.2 58.8 21.6 56.8 23.4C54.4 25.4 53 30 51.2 33.6C50.4 35.2 49 36.4 47.6 37.8C44.6 41 40.4 47.4 34.8 52.4L33.8 57.4C33.4 59 30.6 59 30.2 57.4Z';
    const third = 'M30.4 49C30.2 42.4 29.4 36.4 29.8 32.6C30 29.4 31.8 27.6 34 28C36.2 28.4 36.8 31 35.4 32.8C34.2 36.6 33.8 42.4 33.8 49Z';
    return [
      k.part(vee, INK.bone),
      k.tone('M17.4 16.8C16.6 21.6 17.8 26.4 19.8 31.4C22.6 38.2 26.6 43.6 30.4 46.4L29.6 47.4C24.4 43.4 20.4 37 18 30C16.4 25.2 15.8 20.4 17.4 16.8ZM56.8 23.4C54.4 25.4 53 30 51.2 33.6C50.4 35.2 49 36.4 47.6 37.8C44.6 41 40.4 47.4 34.8 52.4L35.2 49.8C39.6 45.6 43 40.6 45.4 37.4C47 35.6 48.6 34 49.6 32C51.8 27.6 52.8 24.6 56.8 23.4Z', INK.vellum, 0.9),
      k.glint('M12.2 20.8C14.4 31 19.4 41 26.6 47.4', 1),
      k.glint('M43 34.6C46 31.6 46.8 26.6 48.4 22.4', 0.8),
      k.glint('M12.4 14l.8-1.2M52.6 18.4l1.4-.4', 1),
      k.odd([
        k.part(third, INK.bone, 1.1),
        k.tone('M29.5 46.6L32 47.9L34.6 46.4V50H29.5Z', INK.bone, 1),
        k.tone('M33.6 31C34.6 31.4 35.4 32 35.4 32.8C34.2 36.6 33.8 42.4 33.8 46.4L32.6 46.8C32.6 41.4 32.8 35.6 33.6 31Z', INK.vellum, 0.9),
        k.glint('M31.2 45V34.2', 0.8),
        k.glint('M32 29.4l.8-.4', 0.8),
      ].join('')),
      k.shade('M27.4 49.8C29.4 51 30.6 51.6 32 51.8C33.6 51.4 35 50.8 36.4 49.8L34.8 52.4L33.8 57.4C33.4 59 30.6 59 30.2 57.4L29.2 52.4Z', 30, 1.2, 0.4),
      k.line('M32 52.6V57.6', 0.5, INK.vellum, 0.9),
      k.pin(14.2, 14.2),
    ].join('');
  },

  // Alchemist's Eye. A glass eye from an alchemist's workroom, said to have watched a stone become
  // something else. It has since been fitted with a monocle, so as not to miss anything next time.
  'alchemists-eye': (k) => {
    const shell = 'M9 33C9 22.4 18.4 16 30.4 16C42.4 16 51.4 22.6 51.4 32.4C51.4 42.2 42 48.4 30 48.4C18 48.4 9 43.4 9 33Z';
    const under = 'M51.4 32.4C51.4 42.2 42 48.4 30 48.4C18 48.4 9 43.4 9 33C12 41 20 45.4 30 45.4C40 45.4 48.6 41 51.4 32.4Z';
    const lens = oval(35.4, 28.6, 11);
    const iris = (x: number, y: number, r: number, w: number) =>
      [
        k.inlay(oval(x, y, r), INK.lapis, w),
        k.fine(k.line(`M${n(x - r * 0.9)} ${y}H${n(x - r * 0.45)}M${n(x + r * 0.45)} ${y}H${n(x + r * 0.9)}M${x} ${n(y - r * 0.9)}V${n(y - r * 0.45)}M${x} ${n(y + r * 0.45)}V${n(y + r * 0.9)}M${n(x - r * 0.64)} ${n(y - r * 0.64)}l${n(r * 0.32)} ${n(r * 0.32)}M${n(x + r * 0.64)} ${n(y + r * 0.64)}l${n(-r * 0.32)} ${n(-r * 0.32)}M${n(x + r * 0.64)} ${n(y - r * 0.64)}l${n(-r * 0.32)} ${n(r * 0.32)}M${n(x - r * 0.64)} ${n(y + r * 0.64)}l${n(r * 0.32)} ${n(-r * 0.32)}`, 0.4, INK.bone, 0.5)),
        `<path d="${oval(x, y, r * 0.42)}" fill="${INK.lacquer}"/>`,
      ].join('');
    return [
      k.part(shell, INK.bone),
      k.tone(under, INK.vellum, 0.75),
      k.shade(under, 60, 1.6, 0.22),
      k.fine(k.line('M11 30.4C13.6 31.4 15.4 30.2 18 31.6M12.8 39.4C15.4 38.4 17.4 39.4 19.8 37.8M14.6 23.4C16.6 25 18.4 24.4 20.4 26M44 44C42.4 42.2 40.6 42.6 39 41', 0.4, INK.oxblood, 0.75)),
      iris(31, 32, 8.4, 0.8),
      k.glint('M10.6 30C11.6 24.6 16.6 19.6 23.4 17.8', 1.2),
      k.glint('M13.6 36.4l.6-.5', 1),
      k.odd([
        `<clipPath id="§hlens"><path d="${lens}"/></clipPath><g clip-path="url(#§hlens)"><path d="${lens}" fill="${INK.bone}"/>`,
        iris(29.9, 32.9, 10.5, 1),
        '</g>',
        k.part(oval(35.4, 28.6, 12.4) + oval(35.4, 28.6, 11, 11, 1), INK.brass, 0.9),
        k.tone(lens, k.finish(INK.bone, 'glass'), 0.12),
        k.glint('M26.6 23.4C28.2 20.4 31.4 18.6 34.6 18.4', 1.3),
        k.glint('M44 33.6C43.2 35.6 41.6 37.2 39.6 38', 0.7),
        k.part(oval(46.6, 20.2, 1.3) + oval(46.6, 20.2, 0.6, 0.6, 1), INK.brass, 0.6),
        k.line('M47.6 19.4C53 17.2 58.6 21 57.6 28C56.8 33.6 52.4 37 52.8 43C53.2 48.6 57.6 51.2 58.4 56.4', 0.9),
      ].join('')),
      k.pin(16.6, 39.4),
    ].join('');
  },

  // The Unfinished Work. A carving left half out of its block in a cathedral yard. Its maker went to
  // fetch a finer chisel and did not come back; the hand has got tired of waiting and is getting on with it.
  'the-unfinished-work': (k) => {
    const top = 'M11 40.8L21 34.4L52.6 34.8L42.8 41.4Z';
    return [
      k.part('M8.6 42.2L11 40.8L21 34.4L52.6 34.8L54.2 36.4L54.6 50.6L44.2 57.6L42.4 58.4H10.2L8.6 56.8Z', INK.vellum),
      k.inlay(top, INK.vellum, 0.8),
      k.tone(top, INK.bone, 0.35),
      k.shade('M42.8 41.4L52.6 34.8L54.2 36.4L54.6 50.6L44.2 57.6Z', 60, 1.2, 0.55),
      k.shade('M8.6 42.2L42.8 41.4L44.2 57.6L42.4 58.4H10.2L8.6 56.8Z', 95, 2.2, 0.25),
      k.fine(k.line('M12.4 46.4l2 1.6M26.4 47.4l2.2 1M14.4 53l2 1M31.4 53.4l2 1M39.4 50.8l1.8 1.4M46.4 41.6l1.2 2M47.6 50.4l1.4 1.4', 0.5, INK.umber, 0.7)),
      k.glint('M10 41.4L20.6 35H40', 0.9),
      k.line('M27.4 38C31 40.6 39.4 40.6 43 38', 0.6, INK.umber, 0.8),
      k.part('M29.4 38.4C30 34.4 30.4 31 30.8 27.6H39.2C39.6 31 40 34.4 40.6 38.4C36.8 39.6 33.2 39.6 29.4 38.4Z', INK.bone, 1.1),
      k.shade('M29.4 38.4L30.2 32.6H39.8L40.6 38.4C36.8 39.6 33.2 39.6 29.4 38.4ZM36.4 27.6H39.2L40 32.6H37.4Z', 45, 1, 0.55),
      k.odd([
        k.part('M31.6 12L33.6 4.6C33.9 3.6 36.2 4 36.3 5.4L34.3 12.8Z', INK.umber, 0.9),
        k.part('M28.1 26.8L24.5 38.3L26.7 38.9L29.6 27.2Z', INK.lacquer, 0.8),
        k.glint('M28.2 28.4L25.6 36.6M33.4 8.4L34.4 5', 0.5),
        `<path d="M21 35.6l1.6-1.1.9 1.1-1.4.9ZM18.6 37.8l1.3-.6.6 1-1.2.6ZM22.4 32.6l1-.8.7.9-1 .6ZM17.2 33.8l1.1-.4.4 1-1.1.4ZM15.6 38l.9-.5.5.8-.9.4Z" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="0.4"/>`,
      ].join('')),
      k.part('M31.4 29C30 28 28.6 27.2 27.8 25.6C27 24 27.4 22.6 28.2 22C27.2 21 27.2 19.4 28 18.6C27 17.6 27.2 15.8 28.2 15.2C27.6 13.6 28.6 11.8 30.6 11.4C33 10.8 36.4 10.6 38.8 11.6C41.6 12.8 43 15.6 42.8 19C42.6 22.4 41.6 25.2 40 27C39.6 27.6 39.4 28.4 39.2 29Z', INK.bone),
      k.shade('M37.6 11.2C40.8 12 43 15 42.8 19C42.6 22.4 41.6 25.2 40 27L39.2 29H37.2C39.8 23.4 40.4 16.4 37.6 11.2Z', 70, 1.2, 0.45),
      k.line('M28.2 15.2C31.4 15.8 34.4 15.6 37 14.8M28 18.6C31.2 19.2 34.2 19 36.8 18.2M28.2 22C31.2 22.6 34 22.4 36.6 21.6M37 14.8C38 17 37.8 19.6 36.6 21.6C36 23.4 35 24.8 33.6 25.6', 0.6, INK.umber, 0.9),
      k.inlay('M27.6 15.4C26.4 12.6 29 10.6 32 10.8C34.4 11 36.6 11.8 36.2 13.6C35.8 15 31.4 14.6 29.6 15.6C28.8 16 28 16 27.6 15.4Z', INK.bone, 0.8),
      k.glint('M29.4 12.2C31 11.6 33 11.6 34.6 12', 0.8),
      k.pin(14, 51),
    ].join('');
  },

  // The Tinker's Filings. A tinker's hand balance, a heap of filings in each pan. The filings are
  // weighed on their own scale, and when it will not come level they see to it themselves.
  'scrap-metal': (k) => {
    const beam = 'M12.6 17L31 14.8C31.4 13.4 32.6 13.4 33 14.6L51.4 12.6L51.6 14.2L33 16.6C32.6 17.6 31.4 17.6 31 16.8L12.8 18.8Z';
    const pan = (x: number, y: number) =>
      `M${n(x - 7.8)} ${y}C${n(x - 7.8)} ${n(y + 4)} ${n(x - 4.4)} ${n(y + 6)} ${x} ${n(y + 6)}C${n(x + 4.4)} ${n(y + 6)} ${n(x + 7.8)} ${n(y + 4)} ${n(x + 7.8)} ${y}Z`;
    const heaps = 'M6.4 44.4C7.6 40.4 10.4 37 13 36.8C15.6 37 18.4 40.4 19.6 44.4ZM45.4 40.6C46.6 38.2 48.8 36.8 50.8 36.8C52.6 36.8 54.8 38.2 56 40.6Z';
    return [
      k.part(oval(32, 6.8, 3) + oval(32, 6.8, 1.6, 1.6, 1), INK.brass, 1),
      k.part('M30.2 9.4H33.8L33.4 14.6H30.6Z', INK.brass, 0.9),
      k.moves([
        k.line('M12.8 18.6L5.2 44.4M12.8 18.6L20.8 44.4M12.8 18.6L13 42.8', 0.6),
        k.line('M51.4 14L43.6 40.6M51.4 14L59.2 40.6M51.4 14L51.2 39', 0.6),
        k.part(heaps, INK.gilt, 0.9),
        k.shade(heaps, 60, 1.1, 0.4),
        k.fine(k.line('M9.6 42.6l1-.4M11.4 40.6l.8.5M13 38.8l.9-.3M14.8 41.2l.6.7M16.4 42.8l1-.2M12 43.2l.7-.6M15.4 39.6l.4.8M47.6 39.4l.9-.3M49.6 38l.7.4M51.6 39.6l.8-.4M53.4 38.8l.6.5', 0.4, INK.lacquer, 0.8)),
        k.part(pan(13, 44.4), INK.brass, 1.1),
        k.shade(pan(13, 44.4), 80, 1.1, 0.45),
        k.part(pan(51.4, 40.6), INK.brass, 1.1),
        k.shade(pan(51.4, 40.6), 80, 1.1, 0.45),
        k.glint('M7.4 45.6C8.4 47.6 10.2 48.8 12.4 49.2M45.8 41.8C46.8 43.8 48.6 45 50.8 45.4', 0.7),
        k.part(beam, INK.brass, 1.1),
        k.line('M32 14.6V9.8', 0.7),
        k.glint('M14 17.2L30.6 15.2M33.6 14.6L50.6 12.8', 0.5),
      ].join(''), 32, 15.4),
      k.odd(k.inlay([[17.6, 31.3, -23, 0.6], [21.4, 27, -83, 0.7], [25.3, 24, 30, 0.8], [29.6, 22.4, -30, 0.9], [33.9, 22.5, 92, 1], [37.9, 24, -21, 1.15], [41.6, 26.6, 61, 1.3], [44.9, 30.1, 114, 1.5]].map(([x, y, a, z]) => sliver(x, y, a, z)).join(''), INK.gilt, 0.5)),
      k.pin(32, 6.8),
    ].join('');
  },
};
