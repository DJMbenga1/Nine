import { ENGRAVED } from '../../edition';
import type { RelicId } from '../../game/types';
import { INK } from '../palette';
import type { RelicDraw } from './kit';

/**
 * Drawer D: the-rosetta-stone, the-second-draft, the-open-book, the-palimpsest, undertome, historian, the-inkwell, tollbook, emerald-ledger, smuggler, the-last-word, the-chromatic-testament.
 */

const n = (v: number) => Math.round(v * 10) / 10;

export const DRAWINGS: Partial<Record<RelicId, RelicDraw>> = {
  // The Corpus Hermeticum. A fat Greek codex in red leather over wooden boards, brass-cornered and
  // clasped. Ficino was told to set Plato aside, and Plato has been shut inside it as a bookmark.
  'the-rosetta-stone': (k) => {
    const ys = [27.5, 34.5, 41.5, 48.5];
    return [
      k.part('M21 21 C18.2 20.9 13.4 19.9 12.1 18.2 V54.2 C13 55.6 17.6 57 21 57 Z', INK.oxblood),
      k.inlay(ys.map((y) => `M21 ${y} C18.2 ${n(y - 0.1)} 13.4 ${n(y - 1.1)} 12.1 ${n(y - 2.8)} V${n(y - 1.2)} C13.4 ${n(y + 0.5)} 18.2 ${n(y + 1.5)} 21 ${n(y + 1.6)}Z`).join(' '), INK.oxblood, 0.7),
      k.glint(ys.map((y) => `M13.4 ${n(y - 1.9)} C15.4 ${n(y - 0.3)} 18 ${n(y + 0.4)} 20.4 ${n(y + 0.7)}`).join(' '), 0.5),
      k.glint('M14.6 21.6 V23.4 M14.6 29 V30.6 M14.6 36 V37.6 M14.6 43 V44.6 M14.6 50 V52.4', 0.8),
      k.part('M21 21 H51 L45.5 17.1 H15.5 C13.6 17 12 17.6 12.1 18.2 C13.4 19.9 18.2 20.9 21 21 Z', INK.bone, 1.1),
      k.line('M14.6 18.2 H46.9 M16.4 19.2 H48.3 M18.6 20.1 H49.6', 0.4, INK.lacquer, 0.45),
      k.line('M15.4 17.1 H45.5', 1, INK.oxblood),
      // Plato, used as a bookmark.
      k.odd([
        k.part('M25.9 17.8 L29.8 4.4 L40.3 7.4 L42.8 9.2 L39.8 19.6 H28.4 Z', INK.lapis, 1),
        k.shade('M28.4 19.6 L32.3 6.2 L42.8 9.2 L39.8 19.6 Z', 60, 1.3, 0.4),
        k.inlay('M32.3 6.2 L42.8 9.2 L40.3 7.4 L29.8 4.4 Z', INK.bone, 0.6),
        k.line('M28.4 19.6 L32.3 6.2', 0.6),
        k.line('M29.6 15.6 L27.1 13.8 M30.7 11.6 L28.2 9.8 M31.7 8.2 L29.2 6.4', 0.6, INK.gilt),
        k.fine(k.line('M30.6 18.6 L33.6 8.2 L41.2 10.4 L38.8 18.6', 0.4, INK.gilt, 0.8)),
        k.glint('M26.8 16.4 L30.4 4.8', 0.6),
      ].join('')),
      k.part('M21 21 H51.2 V57 H21 Z', INK.oxblood),
      k.shade('M38 21 H51.2 V57 H31 Z', 65, 1.5, 0.35),
      k.fine(k.line('M24.2 24.2 H48 V53.8 H24.2 Z', 0.55, INK.gilt, 0.8)),
      k.line('M22.4 22 V56 M25.8 25.8 H46.4 V52.2 H25.8 Z', 0.45, INK.lacquer, 0.5),
      k.inlay('M21 21 H28.6 C27.4 23.8 24.8 26.4 21 27.6 Z M21 57 H28.6 C27.4 54.2 24.8 51.6 21 50.4 Z M51.2 21 H43.6 C44.8 23.8 47.4 26.4 51.2 27.6 Z M51.2 57 H43.6 C44.8 54.2 47.4 51.6 51.2 50.4 Z', INK.brass, 0.8),
      k.inlay('M36.1 32.4 L41.9 39 L36.1 45.6 L30.3 39 Z', INK.brass, 0.8),
      k.inlay('M36.1 37 L37.8 39 L36.1 41 L34.4 39 Z', INK.gilt, 0.5),
      k.part('M43.6 29.4 H54 V34 H43.6 Z M43.6 44 H54 V48.6 H43.6 Z', INK.brass, 1),
      k.line('M51.2 29.4 V34 M51.2 44 V48.6', 0.5),
      k.glint('M44.8 30.4 H50 M44.8 45 H50 M23.6 22.2 H40 M22.2 26 C23.8 25.4 25.4 24 26.4 22.2 M31.6 38.4 L35.6 33.8', 0.6),
      k.pin(27.4, 47.6),
    ].join('');
  },

  // The Second Draft. A page with one line struck out and written again beneath it. The new line is
  // so much better that it would not fit: it runs on along a pasted strip, off the edge of the page.
  'the-second-draft': (k) => {
    const page = 'M6.4 8.6 C17 8 27.6 7.4 37.8 6.8 C38.4 22.4 39 38.8 39.8 54.6 C29 55.2 18.4 55.8 8 56.4 C7.4 40.4 6.8 24.4 6.4 8.6 Z';
    const strip = 'M10.6 24.6 C22 24 33 23.4 44 22.8 C47.6 22.6 51 22.3 54.4 21.8 C56.6 21.6 58.2 22.6 58.2 24.4 C58.2 26.2 56.8 27 54.8 26.8 C51 27 47.6 27.2 44 27.4 C33 28 22 28.4 10.8 29 Z';
    return [
      k.part(page, INK.bone),
      k.tone('M37.8 6.8 C38.4 22.4 39 38.8 39.8 54.6 C29 55.2 18.4 55.8 8 56.4 L8 54.8 C18 54.2 28 53.6 37.8 53.2 C37.2 37.8 36.6 22.2 36 6.9 Z', INK.vellum, 0.6),
      k.line('M8.8 8.5 L10.4 56.2', 0.45, INK.oxblood, 0.7),
      k.line('M11.6 14.8 L35.6 13.4 M11.8 18.6 L34 17.3 M12.4 33 L36.2 31.6 M12.6 36.8 L36.4 35.4 M12.8 40.6 L33 39.4 M13 44.4 L36.6 43 M13.2 48.2 L36.8 46.8 M13.4 52 L24 51.4', 0.75, INK.umber, 0.7),
      // The line that was struck out.
      k.line('M12 22.4 L31.4 21.2', 0.8, INK.umber, 0.8),
      k.line('M10.8 23.8 C17 22.4 25 22 33 19.8', 1),
      k.glint('M7.6 9.6 L21 8.9', 0.7),
      // The line that replaced it, and the strip it needed.
      k.odd([
        k.part(strip, INK.bone, 0.8),
        k.tone('M38.6 23.3 C40.4 23.2 42.2 23 44 22.8 C47.6 22.6 51 22.3 54.4 21.8 L54.8 26.8 C51 27 47.6 27.2 44 27.4 C42.2 27.5 40.4 27.6 38.8 27.7 Z', INK.vellum, 0.45),
        k.line('M12.2 27 C17 26.4 21 27 25 26.3 S35 26 39 25.6 S47 25 52.4 24.6 C53.6 24.5 54 25.4 53.2 25.6', 0.8, INK.lacquer, 0.85),
        k.line('M11.4 29.4 L38.4 28', 0.4, INK.lacquer, 0.35),
        k.line('M55.2 23 C56.6 23 57.2 24 56.8 24.9 C56.4 25.6 55.4 25.4 55.4 24.6', 0.5, INK.lacquer, 0.8),
        k.glint('M40 23.6 L53.6 22.4', 0.5),
      ].join('')),
      k.pin(11.2, 11.6),
    ].join('');
  },

  // The Cipher Manuscript. Sixty leaves in a plain cipher, open in the middle. Someone has cut little
  // windows in the page, so that a reader can see what is coming before it comes.
  'the-open-book': (k) => {
    const cover = 'M3.8 20.4 C12.4 16.2 25 15.8 32 21.2 C39 15.8 51.6 16.2 60.2 20.4 V51.2 C51.6 47.8 39.4 47.4 32 52.4 C24.6 47.4 12.4 47.8 3.8 51.2 Z';
    const block = 'M5.4 19.4 C13 15.2 25 14.8 32 20.2 C39 14.8 51 15.2 58.6 19.4 V50 C51 46.6 39.2 46.2 32 51.2 C24.8 46.2 13 46.6 5.4 50 Z';
    const left = 'M6.2 18.6 C13.6 14.4 25 14 32 19.6 V49.4 C25 44.8 13.6 45.2 6.2 48.4 Z';
    const right = 'M57.8 18.6 C50.4 14.4 39 14 32 19.6 V49.4 C39 44.8 50.4 45.2 57.8 48.4 Z';
    const text = (d: string, ink: string = INK.umber) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="0.8" stroke-dasharray="2.6 1 1.4 1 3.4 1.2 1.8 1" opacity="0.8"/>`;
    const rows = [22, 25.4, 28.8, 32.2, 35.6, 39];
    return [
      k.part(cover, INK.umber),
      k.part(block, INK.vellum, 1),
      k.fine(k.line('M6 49.2 C13.4 46 25 45.6 31.6 50.4 M58 49.2 C50.6 46 39 45.6 32.4 50.4', 0.4, INK.lacquer, 0.6)),
      k.inlay(left, INK.bone, 0.9),
      ENGRAVED ? '<g class="book-leaf">' : '',
      k.inlay(right, INK.bone, 0.9),
      ENGRAVED ? '</g>' : '',
      text(rows.map((y) => `M9 ${y} C14 ${n(y - 1.8)} 24 ${n(y - 2)} 29.4 ${n(y + 0.4)}`).join(' ') + ' M9 42.4 C12 41.4 16 40.8 19 40.7'),
      ENGRAVED ? '<g class="book-leaf">' : '',
      text([...rows, 42.4].map((y) => `M55 ${y} C50 ${n(y - 1.8)} 40 ${n(y - 2)} 34.6 ${n(y + 0.4)}`).join(' ')),
      ENGRAVED ? '</g>' : '',
      k.shade('M24 16.6 C28 17.4 30.4 18.4 32 19.6 V49.4 C30.4 48.2 28 47.2 24 46.4 Z', 80, 1.3, 0.35),
      k.line('M32 19.6 V49.4', 0.8),
      ENGRAVED ? '<g class="book-leaf">' : '',
      // The windows, and the next leaf showing through them.
      k.odd([
        k.inlay('M36.6 21.8 L45.2 21.2 L45.4 26 L36.8 26.6 Z M46.2 28.6 L55.2 29 L55 33.8 L46.2 33.4 Z M37.8 35.6 L47.8 35.4 L47.8 40.2 L37.8 40.6 Z', INK.vellum, 0.5),
        k.tone('M36.6 21.8 L45.2 21.2 L45.3 23.2 L38.6 23.6 L38.7 26.5 L36.8 26.6 Z M46.2 28.6 L55.2 29 L55.1 31 L48.2 30.7 L48.2 33.5 L46.2 33.4 Z M37.8 35.6 L47.8 35.4 L47.8 37.4 L39.8 37.6 L39.8 40.5 L37.8 40.6 Z', INK.lacquer, 0.65),
        text('M39.6 25 L45 24.6 M49 32.2 L54.8 32.4 M41 38.9 L47.6 38.7', INK.oxblood),
        k.line('M37 26.6 L45.4 26 L45.2 21.4 M46.4 33.4 L55 33.8 L55.2 29.2 M38 40.6 L47.8 40.2 V35.6', 0.6, INK.bone),
      ].join('')),
      ENGRAVED ? '</g>' : '',
      k.part('M31 50.6 L33.6 50.4 C33.4 53 34.6 55 33.8 57.6 L32.8 56.4 L31.4 57.8 C31.6 55.4 30.8 53 31 50.6 Z', INK.lapis, 0.9),
      k.glint('M8 19.4 C13 16.8 20 16 26 16.8', 0.8),
      k.pin(10.4, 20.6),
    ].join('');
  },

  // The Scraped Leaf. Vellum scraped and written over so often that a sphere in its cylinder still
  // shows through, and one corner has come apart in layers like an onion, each in another ink.
  'the-palimpsest': (k) => {
    const leaf = 'M8 12.6 C17 11.4 26 13 35 11.8 C42.6 10.8 50.4 12 57.4 11.2 C58.4 18.6 57.6 25.4 58.2 31.4 L38.4 53.2 C28.6 53.8 17.6 52.6 7 53.8 C7.8 46 6.4 38 7.2 30 C7.6 24 7 18.2 8 12.6 Z';
    return [
      k.odd([
        k.part('M50 45 L58.8 45.2 L59 53.6 L50.4 53.8 Z', INK.vellum, 1),
        k.line('M53.6 49.4 H58.4 M52.4 52.2 H58.4', 0.8, INK.verdigris),
        k.part('M44 38.6 L58.6 38.4 L58.5 46.6 L57.2 47.4 L56.6 48.8 L55.2 49.4 L54.4 51 L52.2 53.4 L44.4 53.6 Z', INK.bone, 0.9),
        k.line('M50.4 41.4 H58 M47.6 44.4 H58 M47 47.4 H54.4 M47 50.4 H52.2', 0.8, INK.oxblood),
        k.part('M38 34 L58.4 32.4 L58.4 40.2 L57 41 L56.2 42.6 L54.6 43.4 L53.4 45.4 L51.6 46.4 L50.4 48.6 L48.4 50.2 L46.2 53.3 L38.4 53.6 Z', INK.vellum, 0.9),
        k.line('M53.4 36.2 H58 M50.4 39.4 H58 M47.4 42.6 H55.4 M44.4 45.8 H51.8 M41.4 49 H48.6 M40 52.2 H45.6', 0.8, INK.lapis),
        k.tone('M38.4 53.2 L58.2 31.4 L58.3 34.4 L41.4 53.2 Z', INK.lacquer, 0.4),
      ].join('')),
      k.part(leaf, INK.vellum),
      k.tone('M42 16.6 C45 15.6 49 16.2 50.6 18.4 C49.6 21 45 21.4 42.4 19.8 Z M13.4 44 C16 43 19.4 43.6 20.2 45.6 C18.6 47.4 14.6 47.2 13.4 44 Z', INK.umber, 0.12),
      k.line('M17.4 21.2 H38.6 V42.4 H17.4 Z M17.4 31.8 A10.6 10.6 0 1 1 38.6 31.8 A10.6 10.6 0 1 1 17.4 31.8 M17.4 31.8 H38.6 M42.4 18.6 L54 16.4 M42.6 22.4 L54.4 20.2 M42.8 26.2 L52 24.4 M10.6 46.4 L28 43.4 M11 50 L24.6 47.6', 0.9, INK.oxblood, 0.3),
      k.line('M12 17.4 H53 M12 20.8 H52 M12 24.2 H53.4 M12 27.6 H50 M12 31 H53 M12 34.4 H51.6 M12 37.8 H50.4 M12 41.2 H47 M12 44.6 H44 M12 48 H40 M12 51.4 H30', 0.7, INK.umber, 0.75),
      k.glint('M9.2 14 C17 12.8 26 14.4 34 13.2', 0.8),
      // The corner, peeling back.
      k.part('M38.4 53.2 C38.8 47.6 39.6 42 41.8 38.2 C46.6 36.4 53 34 58.2 31.4 Z', INK.bone, 1),
      k.shade('M38.4 53.2 C40.6 48 44.4 42.6 50.4 37 C53.4 35.2 56 33.4 58.2 31.4 Z', 50, 1.1, 0.5),
      k.glint('M39.6 49 C40 45 40.6 41.8 42.2 39.2 C46 37.8 50 36.4 53.6 34.6', 0.7),
      k.pin(12.6, 16.8),
    ].join('');
  },

  // The Undertome. A fat folio from the lowest shelf, still on its library chain, its spine to the
  // room. The damp has got into it, and a shelf fungus has taken to the shelf's oldest book.
  undertome: (k) => {
    const side = 'M37 12 L45 6 V50 L37 56 Z';
    const ys = [19, 27, 35, 43, 51];
    const at = [0, 1, 2, 3].map((i) => `M${n(45.1 + 2.3 * i)} ${n(12.9 + 10.1 * i)}`);
    const chain = at.map((m) => `${m} a2.4 1.3 77 1 1 1.1 4.7 a2.4 1.3 77 1 1 -1.1 -4.7Z m1.1 4.7 l1.2 5.4`).join(' ') + ' M50.8 51.6 A2.6 2.3 10 1 1 56 52.4 A2.6 2.3 10 1 1 50.8 51.6Z';
    return [
      k.part(side, INK.umber),
      k.shade(side, 120, 1.4, 0.6),
      k.part('M20 12 L28 6 H45 L37 12 C30.6 13.6 22.6 13.4 20 12 Z', INK.bone, 1.1),
      k.line('M24 11.6 L31.6 6 M27.6 12.6 L35.2 6 M31.2 12.8 L38.8 6 M34.6 12.4 L42.2 6', 0.4, INK.lacquer, 0.5),
      k.line('M21.2 11.4 L28.8 5.6 M36.2 12 L44 6', 1.2, INK.umber),
      k.part('M20 12 C22.6 13.4 30.6 13.6 37 12 V56 C30.6 57.6 22.6 57.4 20 56 Z', INK.umber),
      k.shade('M30 12 H37 V57 H30 Z', 90, 1.4, 0.45),
      k.inlay(ys.map((y) => `M20 ${y} C22.6 ${n(y + 1.4)} 30.6 ${n(y + 1.6)} 37 ${y} V${n(y + 1.8)} C30.6 ${n(y + 3.4)} 22.6 ${n(y + 3.2)} 20 ${n(y + 1.8)}Z`).join(' '), INK.umber, 0.7),
      k.glint(ys.map((y) => `M21 ${n(y + 0.6)} C22.4 ${n(y + 1.3)} 24 ${n(y + 1.7)} 26 ${n(y + 1.9)}`).join(' ') + ' M22.4 14.6 V17.6 M22.4 31.4 V33.4 M22.4 39.4 V41.4 M22.4 47.4 V49.4', 0.6),
      k.inlay('M21.8 22.8 C24 23.8 31 24 35.2 22.8 V25.6 C31 26.8 24 26.6 21.8 25.6 Z', INK.oxblood, 0.6),
      // The chain, and the ring that ran on the shelf rod.
      k.part('M42.4 9.6 L45 7.8 V13.8 L42.4 15.6 Z', INK.umber, 0.8),
      k.line(chain, 2.3),
      k.line(chain, 1, INK.umber),
      k.glint(at.map((m) => `${m} m-0.6 0.8 q0 -0.8 0.8 -0.6`).join(' ') + ' M51.2 50.8 C52 50 53.4 49.8 54.6 50.2', 0.5),
      // The shelf fungus.
      k.odd([
        k.part('M8 31 C8.4 33.6 12.6 34.4 20.6 33.6 V30 Z M12 39 C12.4 40.8 15.6 41.6 20.6 41.2 V38.6 Z', INK.bone, 0.7),
        k.part('M20.6 26.2 C15.6 25.2 9.4 26.4 6.2 29.8 C5.6 30.6 6 31.6 7.2 31.8 C8.6 32.4 10 31.6 11 32.2 C12.6 32.8 14 31.8 15.4 32.2 C17 32.6 18.6 31.8 20.6 32 Z M20.6 35.4 C17.4 34.6 12.8 35.4 10.4 37.8 C9.8 38.6 10.4 39.4 11.4 39.6 C12.6 40 13.6 39.4 14.6 39.8 C16 40.2 17.2 39.6 20.6 39.7 Z M20.6 45 C18.8 44.6 16.4 45.2 15.4 46.6 C15.2 47.4 16.4 47.8 20.6 47.4 Z', INK.vellum, 1),
        k.line('M20.4 27.6 C16.4 26.9 11 27.8 8.2 30.4 M20.4 29.4 C17.2 28.8 13.2 29.6 11 31.2 M20.4 36.8 C17.8 36.3 14.4 37 12.4 38.6', 0.5, INK.umber, 0.7),
        k.glint('M7.4 30.4 C9.8 28 14.6 27 19.8 27.2 M11.2 38.2 C13 36.6 16.2 35.8 19.8 36', 0.7),
      ].join('')),
      k.pin(53.4, 51.6),
    ].join('');
  },

  // The Historian. Six daybooks, alike in every way, each begun on the same date; and in each, at the
  // same page, the same sprig, pressed to keep the same day.
  historian: (k) => {
    const at = [[13.2, 50.8], [14.6, 44.6], [12.4, 38.4], [14, 32.2], [12.8, 26], [14.4, 19.8]];
    const book = ([x, y]: number[]) => `M${n(x + 2.4)} ${y} H${n(x + 33)} V${n(y + 6.2)} H${n(x + 2.4)} C${n(x + 0.6)} ${n(y + 6.2)} ${x} ${n(y + 4.6)} ${x} ${n(y + 3.1)} C${x} ${n(y + 1.6)} ${n(x + 0.6)} ${y} ${n(x + 2.4)} ${y} Z`;
    const block = ([x, y]: number[]) => `M${n(x + 3)} ${n(y + 1.3)} H${n(x + 32.3)} V${n(y + 4.9)} H${n(x + 3)} Z`;
    const cap = ([x, y]: number[]) => `M${n(x + 1.4)} ${n(y + 4.8)} C${n(x + 0.7)} ${n(y + 3.8)} ${n(x + 0.7)} ${n(y + 2.4)} ${n(x + 1.5)} ${n(y + 1.3)}`;
    const sprig = ([x, y]: number[]) => `M${n(x + 34.2)} ${n(y + 1.8)} c0.4 -1.4 1.5 -2.2 2.8 -2.3 c-0.1 1.3 -1.2 2.1 -2.8 2.3 z m1.8 -0.3 c0.5 1.4 1.7 1.9 3 1.8 c-0.5 -1.2 -1.6 -1.7 -3 -1.8 z m1.8 -0.3 c0.4 -1.4 1.5 -2.2 2.8 -2.3 c-0.1 1.3 -1.2 2.1 -2.8 2.3 z m1.6 -0.3 c0.5 1.4 1.7 1.9 3 1.8 c-0.5 -1.2 -1.6 -1.7 -3 -1.8 z m1.6 -0.3 c1 -0.8 2.6 -0.9 3.6 -0.3 c-1 0.8 -2.6 0.9 -3.6 0.3 z`;
    const stem = ([x, y]: number[]) => `M${n(x + 32.4)} ${n(y + 2.1)} l9.4 -1.6`;
    return [
      ...at.map((p) => k.part(book(p), INK.umber, 1.1)),
      k.inlay(at.map(block).join(' '), INK.bone, 0.6),
      k.fine(k.line(at.map(([x, y]) => `M${n(x + 4)} ${n(y + 3.1)} H${n(x + 31.6)}`).join(' '), 0.35, INK.lacquer, 0.4)),
      k.shade(at.map(([x, y]) => `M${n(x + 24)} ${y} H${n(x + 33)} V${n(y + 6.2)} H${n(x + 24)} Z`).join(' '), 60, 1.4, 0.4),
      k.glint(at.map(cap).join(' '), 0.7),
      k.part('M15.2 19.8 H47.4 L52 12.2 H19.8 C18.2 12.2 15.6 16.4 15.2 19.8 Z', INK.umber, 1.1),
      k.inlay('M27.6 17.6 L37.6 17.6 L39.6 14.4 L29.6 14.4 Z', INK.vellum, 0.6),
      k.line('M30.2 16 H37.4', 0.5, INK.umber, 0.8),
      k.inlay('M47.4 19.8 L52 12.2 L48.6 12.2 L44.4 19.8 Z', INK.brass, 0.6),
      k.glint('M16.6 19 C17.2 16.4 18.8 13.8 20.4 13 H34', 0.7),
      // The same sprig, at the same page, in every one.
      k.odd([
        k.line(at.map(stem).join(' '), 0.6, INK.umber),
        k.inlay(at.map(sprig).join(' '), INK.verdigris, 0.4),
      ].join('')),
      k.pin(23.4, 15.6),
    ].join('');
  },

  // The Inkwell. A cut-glass well, full to the neck. It has never been refilled and never run dry,
  // which is explained, more or less, by the little windlass and bucket over its mouth.
  'the-inkwell': (k) => {
    const body = 'M13 41 L17 37 H47 L51 41 V54.4 C51 55.4 50.4 56 49.4 56 H14.6 C13.6 56 13 55.4 13 54.4 Z';
    const ink = 'M16 42.4 L19 39.6 H45 L48 42.4 V52.6 C48 53.2 47.6 53.6 47 53.6 H17 C16.4 53.6 16 53.2 16 52.6 Z';
    const collar = 'M24.4 36 V31.8 C24.4 30.8 27.6 30.2 32 30.2 C36.4 30.2 39.6 30.8 39.6 31.8 V36 C39.6 37 36.4 37.4 32 37.4 C27.6 37.4 24.4 37 24.4 36 Z';
    return [
      k.part(body, INK.lacquer),
      k.tone(body, INK.bone, 0.3),
      k.tone(ink, INK.lacquer, 0.8),
      k.tone(ink, INK.lapis, 0.5),
      k.line('M19 39.6 H45 M13 41 L16 42.4 M17 37 L19 39.6 M47 37 L45 39.6 M51 41 L48 42.4 M13 54.6 L16 52.6 M51 54.6 L48 52.6', 0.45, INK.bone, 0.45),
      k.part('M17 37 L20.4 34.6 H43.6 L47 37 Z', INK.lacquer, 1),
      k.tone('M17 37 L20.4 34.6 H43.6 L47 37 Z', INK.bone, 0.45),
      k.glint('M14.2 52.4 V42 L17.6 38.2', 1.2),
      k.part(collar, INK.brass, 1),
      k.shade('M35.4 30.4 C38 30.6 39.6 31 39.6 31.8 V36 C39.6 36.6 38 37 35.4 37.2 Z', 90, 1.1, 0.5),
      k.inlay('M25.6 31.8 C25.6 31 28.4 30.6 32 30.6 C35.6 30.6 38.4 31 38.4 31.8 C38.4 32.6 35.6 33 32 33 C28.4 33 25.6 32.6 25.6 31.8 Z', INK.lacquer, 0.6),
      k.glint('M25.6 33.6 V36 M20.4 44 V50', 0.6),
      // The well-head.
      k.odd([
        k.part('M21 35.6 V14.6 H23.4 V35.6 Z M40.6 35.6 V14.6 H43 V35.6 Z', INK.brass, 0.9),
        k.part('M23.4 19.4 H40.6 V23.4 H23.4 Z', INK.umber, 0.9),
        k.inlay('M25.8 19.6 H36.6 V23.2 H25.8 Z', INK.vellum, 0.6),
        k.line('M26.8 19.8 L27.8 23 M28.6 19.8 L29.6 23 M30.4 19.8 L31.4 23 M32.2 19.8 L33.2 23 M34 19.8 L35 23 M35.6 19.8 L36.4 22.4', 0.4, INK.umber),
        k.part('M43 20.6 H46.6 V27.4 H45 V22.2 H43 Z', INK.brass, 0.8),
        k.part('M44.2 27 H47.8 V29.6 H44.2 Z', INK.umber, 0.8),
        k.part('M17.6 16.4 L32 6.6 L46.4 16.4 L44.2 17.4 L32 9.2 L19.8 17.4 Z', INK.umber, 1),
        k.shade('M32 6.6 L46.4 16.4 L44.2 17.4 L32 9.2 Z', 60, 1, 0.6),
        k.glint('M18.8 16 L31.6 7.4 M21.8 16 V34.6', 0.7),
        k.moves([
          k.line('M32 23.4 V26.6', 0.6, INK.vellum),
          k.line('M29.8 27.8 C30 25.8 34 25.8 34.2 27.8', 0.5),
          k.part('M29.6 27.6 H34.4 L33.8 31.2 H30.2 Z', INK.umber, 0.8),
          k.line('M29.9 29.2 H34.1', 0.6, INK.brass),
          k.inlay('M32 31.4 C32.5 32 32.6 32.5 32 32.7 C31.4 32.5 31.5 32 32 31.4 Z', INK.lacquer, 0.3),
        ].join(''), 32, 23.4),
      ].join('')),
      k.pin(14.6, 48.6),
    ].join('');
  },

  // Tollbook. A toll-keeper's receipt book, fat with stubs, in blue cloth and leather. Its clasp is a
  // turnpike, counterweight and all, and it will not open until it has been paid.
  tollbook: (k) => {
    const top = 'M11.6 34 H44.6 L54.6 24.6 H21.6 C19.6 24.6 18.4 25.4 17.4 26.6 Z';
    const front = 'M11.6 34 H44.6 V44.4 H11.6 C9.8 44.4 8.6 41.8 8.6 39.2 C8.6 36.6 9.8 34 11.6 34 Z';
    const fore = 'M44.6 34 L54.6 24.6 V35 L44.6 44.4 Z';
    return [
      k.part(fore, INK.lapis),
      k.inlay('M45.2 35.4 L54 27.2 V34.6 L45.2 42.8 Z', INK.bone, 0.6),
      k.fine(k.line('M45.2 37.2 L54 29 M45.2 39 L54 30.8 M45.2 40.8 L54 32.6', 0.35, INK.lacquer, 0.5)),
      k.shade(fore, 100, 1.2, 0.55),
      k.part(front, INK.lapis),
      k.inlay('M13.2 35.4 H44 V43 H13.2 Z', INK.bone, 0.6),
      k.line('M13.6 37.2 H43.6 M13.6 39 H43.6 M13.6 40.8 H43.6', 0.35, INK.lacquer, 0.45),
      k.inlay('M11.6 34 H14.2 C12.8 34 12 36.6 12 39.2 C12 41.8 12.8 44.4 14.2 44.4 H11.6 C9.8 44.4 8.6 41.8 8.6 39.2 C8.6 36.6 9.8 34 11.6 34 Z', INK.umber, 0.8),
      k.part(top, INK.lapis),
      k.inlay('M11.6 34 H17.4 L27 24.6 H21.6 C19.6 24.6 18.4 25.4 17.4 26.6 Z', INK.umber, 0.7),
      k.inlay('M44.6 34 H38.6 L46.6 26.6 L48.6 24.6 H54.6 Z', INK.umber, 0.7),
      k.fine(k.line('M20.6 32.4 H41.4 L48.4 26 H27.6 Z', 0.5, INK.gilt, 0.8)),
      k.glint('M11 35.6 C10.2 36.6 9.8 37.8 9.8 39.2 M18.4 33 L26.4 25.4 H40', 0.7),
      k.part('M50.4 26.4 H52.8 V22.2 H50.4 Z', INK.brass, 0.8),
      k.part('M10.8 33.4 V26.4 H13.2 V33.4 Z', INK.brass, 0.8),
      k.inlay('M9.8 33.8 L14.4 33.8 L14.8 32.6 L10.6 32.6 Z', INK.brass, 0.6),
      // The turnpike.
      k.odd(k.moves([
        k.part('M5.4 27 L56.4 18.3 C57.4 18.2 57.8 21.1 56.9 21.3 L5.9 30 Z', INK.bone, 1),
        k.inlay('M16.7 25.1 L20.6 24.4 L21.1 27.4 L17.2 28 Z M24.6 23.7 L28.5 23.1 L29 26 L25.1 26.7 Z M32.5 22.4 L36.4 21.7 L36.9 24.7 L33 25.4 Z M40.3 21 L44.3 20.4 L44.8 23.3 L40.8 24 Z M48.2 19.7 L52.2 19 L52.7 22 L48.7 22.7 Z', INK.oxblood, 0.5),
        k.glint('M7 27.4 L55.4 19.1', 0.6),
        k.part('M3.6 25.4 H8.8 V31.8 H3.6 Z', INK.umber, 0.9),
        k.shade('M6.4 25.4 H8.8 V31.8 H6.4 Z', 90, 0.9, 0.6),
        k.inlay('M10.8 27.4 A1.2 1.2 0 1 1 13.2 27.4 A1.2 1.2 0 1 1 10.8 27.4 Z', INK.brass, 0.6),
      ].join(''), 12, 27.4)),
      k.pin(25.4, 30.6),
    ].join('');
  },

  // The Green Ledger. A tall account book in green leather, brass at the corners, balanced on one
  // corner on a coiled spring. The book balances in spring.
  'emerald-ledger': (k) => {
    const cover = 'M32 41.2 L46.6 31.4 L32 9.4 L17.4 19.2 Z';
    const spine = 'M32 41.2 L17.4 19.2 L13.5 18 L28.1 40 Z';
    const coil = 'M37 54.6' + ' c0 1.2 -10 -0.3 -10 -1.5 m10 -1.4'.repeat(4);
    const back = 'M27 53.1' + ' c0 -1.2 10 -2.6 10 -1.4 m-10 -1.5'.repeat(4);
    return [
      k.part('M20 54.4 C20 53.3 25.4 52.4 32 52.4 C38.6 52.4 44 53.3 44 54.4 V56 C44 57.1 38.6 58 32 58 C25.4 58 20 57.1 20 56 Z', INK.umber, 1.1),
      k.tone('M20 54.4 C20 53.3 25.4 52.4 32 52.4 C38.6 52.4 44 53.3 44 54.4 C44 55.5 38.6 56.4 32 56.4 C25.4 56.4 20 55.5 20 54.4 Z', INK.vellum, 0.2),
      k.line('M20 54.4 C20 55.5 25.4 56.4 32 56.4 C38.6 56.4 44 55.5 44 54.4', 0.5),
      k.glint('M21.4 53.9 C22.8 53.2 25.4 52.9 28.4 52.8', 0.6),
      // The spring it balances on.
      k.odd([
        k.line(back, 1.5),
        k.line(back, 0.6, INK.umber),
        k.line(coil, 1.9),
        k.line(coil, 1, INK.brass),
        k.glint('M32.7 54.7' + ' q-2.5 -0.4 -4.5 -0.9 m4.5 -2'.repeat(4), 0.4),
        k.part('M27 41.6 C27 40.8 29.2 40.2 32 40.2 C34.8 40.2 37 40.8 37 41.6 V42.6 C37 43.4 34.8 44 32 44 C29.2 44 27 43.4 27 42.6 Z', INK.brass, 0.9),
        k.line('M27 41.6 C27 42.4 29.2 43 32 43 C34.8 43 37 42.4 37 41.6', 0.4),
      ].join('')),
      k.moves([
        k.part(spine, INK.verdigris),
        k.shade(spine, 40, 1.2, 0.45),
        k.inlay('M29.4 37.4 L28.7 36.2 L24.8 35 L25.6 36.2 Z M26.5 33 L25.8 31.9 L21.9 30.6 L22.7 31.8 Z M23.6 28.6 L22.8 27.5 L19 26.2 L19.8 27.4 Z M20.6 24.2 L19.9 23.1 L16 21.8 L16.8 23 Z', INK.verdigris, 0.6),
        k.part('M17.4 19.2 L32 9.4 L28.1 8.2 L13.5 18 Z', INK.bone, 1),
        k.line('M16.5 18.2 L30.2 9.1 M15.5 17.9 L29.3 8.7 M14.6 17.5 L28.3 8.4', 0.35, INK.lacquer, 0.5),
        k.part(cover, INK.verdigris),
        k.shade('M40.8 35.3 L46.6 31.4 L32 9.4 L29.1 11.5 Z', 60, 1.4, 0.4),
        k.fine(k.line('M32.5 38.7 L44.2 31 L31.5 11.9 L19.8 19.7 Z', 0.5, INK.gilt, 0.8)),
        k.inlay('M26 25.1 L34.1 19.7 L31.4 15.7 L23.4 21 Z', INK.vellum, 0.6),
        k.line('M25.8 22.3 L31.6 18.4', 0.5, INK.umber, 0.8),
        k.inlay('M32 41.2 L36 38.5 C33.6 38.7 31.6 38.3 29.3 37.2 Z M46.6 31.4 L42.6 34.2 C43.8 31.9 44.1 29.9 44 27.4 Z M32 9.4 L28 12.2 C30.4 12 32.4 12.3 34.6 13.5 Z M17.4 19.2 L21.4 16.6 C20.2 18.8 19.9 20.8 20 23.2 Z', INK.brass, 0.6),
        k.glint('M18.8 19 L25.8 14.4 M28.3 37.2 L17 20.3', 0.7),
      ].join(''), 32, 41.2),
      k.pin(40.6, 55.4),
    ].join('');
  },

  // The Mahatma Letters. A bundle of letters from Masters nobody met, tied up in red silk. They came
  // down through the ceiling, it was said, and here is the hook they came down on.
  smuggler: (k) => [
    k.part('M10.9 31.3 L50.1 23.7 L54.7 47.2 L15.5 54.9 Z', INK.vellum, 1),
    k.part('M10.9 25.4 L50.7 28.9 L48.6 52.8 L8.8 49.3 Z', INK.bone, 1),
    k.part('M10.2 27.8 L50.1 25 L51.8 49 L11.9 51.8 Z', INK.bone),
    k.line('M11.9 51.8 L30.8 34.9 L51.8 49', 0.5, INK.lacquer, 0.6),
    k.inlay('M10.2 27.8 L31.1 39.9 L50.1 25 Z', INK.bone, 0.7),
    k.tone('M10.2 27.8 L31.1 39.9 L50.1 25 L48 25.2 L31 37.4 L12.6 27.6 Z', INK.vellum, 0.7),
    k.shade('M41 25.6 L50.1 25 L51.8 49 L43 49.6 Z', 75, 1.6, 0.25),
    k.glint('M11.4 28.6 L28.4 27.2 M11 26.2 L22 27.2', 0.6),
    // The hook, and the line it came down on.
    k.odd([
      k.line('M32.8 11.4 V-2', 0.5, INK.bone, 0.9),
      k.line('M32.8 13.6 V25.6 C32.8 29 28.2 29.2 28 26 L28.2 22.4 L29.6 24.6', 1.8, INK.lacquer),
      k.line('M32.8 13.6 V25.6 C32.8 29 28.2 29.2 28 26 L28.2 22.4 L29.6 24.6', 0.8, INK.brass),
      k.line('M32.8 11.4 A1.1 1.1 0 1 1 32.8 13.6 A1.1 1.1 0 1 1 32.8 11.4', 0.9, INK.lacquer),
      k.glint('M32.4 15 V24', 0.4),
    ].join('')),
    k.inlay('M28.4 25.7 L31.8 25.4 L33.6 51.1 L30.2 51.4 Z', INK.oxblood, 0.7),
    k.inlay('M10 38.4 L51.7 35.4 L52 38.4 L10.3 41.4 Z', INK.oxblood, 0.7),
    k.inlay('M31 38.4 C28 35 23.4 33.8 22.6 36 C21.8 38.2 26.6 39.6 31 38.4 Z M31 38.4 C34.4 35.2 39 34.4 39.6 36.6 C40.2 38.8 35.4 39.8 31 38.4 Z', INK.oxblood, 0.7),
    k.inlay('M30.4 39 C29 41.6 27.4 44 25.4 45.6 L27.2 46.4 L27.6 44.6 C29.4 43 30.6 41 31.4 39.2 Z M31.6 39 C33 41.8 34.4 44.4 36.6 46 L34.8 46.8 L34.4 45 C32.8 43.2 31.4 41.2 30.8 39.4 Z', INK.oxblood, 0.7),
    k.line('M30.4 38 C27.6 36.6 25.2 36.2 24 36.6 M31.6 38 C34.4 36.8 36.8 36.4 38 36.8', 0.4, INK.lacquer, 0.6),
    k.inlay('M29.6 37.2 C29.6 36.6 32.4 36.6 32.4 37.2 V39.6 C32.4 40.2 29.6 40.2 29.6 39.6 Z', INK.oxblood, 0.6),
    k.glint('M29 26.6 L30.4 37', 0.4),
    k.pin(16.4, 45.2),
  ].join(''),

  // The Last Word. A long swan quill, reserved for endings, with a little brass speaking horn fitted to
  // its barrel. When it writes, the whole page is read aloud again.
  'the-last-word': (k) => {
    const vane = 'M18 47.8 C17.4 38 22 27 30 19.6 C38 12.2 47.6 7 56.2 5.6 C52.2 11.8 44.4 20.6 36.2 29.8 C28.4 38.6 22.4 45 18.9 47.8 Z';
    const horn = 'M17 50 C19.6 50.6 21.4 51 22.8 50.6 C25.6 49.8 28 47.4 29.6 44.8 C31.6 46.2 33.4 49.4 33.4 52 C33.4 54.6 31.6 57 29.8 57.6 C28 55.6 25.4 53.6 22.8 53.2 C21 52.9 19.2 52.8 17.4 52.4 Z';
    return [
      k.part(vane, INK.bone),
      k.shade('M18.4 47.6 C26 37.6 42 18.8 55.4 6.3 L56.2 5.6 C52.2 11.8 44.4 20.6 36.2 29.8 C28.4 38.6 22.4 45 18.9 47.8 Z', 30, 1.2, 0.45),
      k.line('M20.6 43.4 L20.1 36.9 M23 40.2 L21.7 32.9 M25.4 37 L23.5 29.2 M27.8 33.8 L25.8 25.9 M30.4 30.7 L28.2 22.7 M32.9 27.6 L30.9 19.7 M35.6 24.6 L33.8 17 M38.3 21.7 L36.9 14.3 M41.1 18.9 L40.3 12.1 M44 16 L43.9 9.9 M46.9 13.3 L47.9 8.1 M49.9 10.6 L52.2 6.6', 0.4, INK.vellum, 0.9),
      k.line('M27.9 21.9 L28.1 25.4 L28.8 21.1 M39.9 12.3 L39.9 15.4 L40.8 11.7', 0.5, INK.lacquer, 0.8),
      k.line('M18.2 47.8 C26 37.6 42 18.8 55.4 6.3', 0.9, INK.vellum),
      k.glint('M19.9 38.8 C21 34 24 28.4 27.6 24.1 C29.4 22 31.4 19.8 33 18.3', 0.8),
      k.part('M10.5 54.3 L17.9 45.6 L19.9 47.4 L12.3 55.9 Z', INK.vellum, 1),
      k.part('M10.8 54 L8.7 58.3 L12.6 55.6 Z', INK.vellum, 0.9),
      k.inlay('M11.8 53.8 C10.8 54.8 10 56.5 9.2 57.9 C10.7 56.8 11.9 55.6 12.7 54.6 Z', INK.lacquer, 0.4),
      k.glint('M11.8 53.6 L14.7 50.2', 0.7),
      k.inlay('M17.1 46.2 L18 44.9 L20.6 47.2 L19.6 48.5 Z', INK.gilt, 0.6),
      // The speaking horn.
      k.odd([
        k.part(horn, INK.brass, 1),
        k.shade('M17.4 52.4 C19.2 52.8 21 52.9 22.8 53.2 C25.4 53.6 28 55.6 29.8 57.6 L28 52 C26 51.6 21 51.8 17.2 51.2 Z', 0, 1.1, 0.5),
        k.inlay('M29.6 44.8 C32.4 45.6 33.6 49.4 33.4 52 C33.2 54.8 31.6 57.2 29.8 57.6 C28 56.6 27.4 53.6 27.6 51 C27.8 48.4 28.4 45.6 29.6 44.8 Z', INK.gilt, 0.7),
        k.inlay('M30 46.8 C31.6 47.6 32.2 49.8 32 52 C31.8 54.2 31 55.6 30.2 55.8 C29.2 55 28.8 53 29 51 C29.2 49 29.4 47.4 30 46.8 Z', INK.lacquer, 0.4),
        k.inlay('M14.5 49.3 L15.9 47.8 L18.2 49.9 L16.9 51.4 Z', INK.brass, 0.7),
        k.glint('M18.6 50.8 C20.6 51.2 22.4 51.2 24 50.4 C25.8 49.4 27.6 47.6 29 45.8', 0.6),
      ].join('')),
      k.pin(37.6, 17.6),
    ].join('');
  },

  // The Three Accounts. Three accounts of one evening, in three inks, in one hand, and all sworn to.
  // The pen they were written with has three nibs, which explains a good deal.
  'the-chromatic-testament': (k) => [
    k.part('M8.3 23.6 L32.4 13.9 L45.9 47.3 L21.8 57 Z', INK.vellum, 1.1),
    k.line('M13.7 27.9 L32.7 20.2 M15.1 31.3 L32.7 24.1 M16.4 34.6 L35.9 26.7 M17.8 37.9 L31.7 32.3 M19.1 41.3 L37.7 33.8 M20.5 44.6 L37.2 37.9 M21.8 47.9 L33 43.4', 0.7, INK.oxblood, 0.9),
    k.part('M17.9 17 L43.9 16.1 L45.2 52 L19.2 53 Z', INK.bone, 1.1),
    k.line('M21.5 22.9 L42 22.1 M21.7 26.4 L40.6 25.8 M21.8 30 L42.8 29.3 M21.9 33.6 L36.9 33.1 M22 37.2 L42 36.5 M22.2 40.8 L40.2 40.2 M22.3 44.4 L34.3 44', 0.7, INK.lapis, 0.9),
    k.part('M29.2 14 L53.9 22 L42.8 56.3 L18.1 48.2 Z', INK.bone, 1.1),
    k.line('M30.6 20.8 L50.1 27.1 M29.5 24.2 L47.6 30.1 M28.4 27.6 L48.3 34.1 M27.3 31 L41.5 35.7 M26.1 34.5 L45.2 40.6 M25 37.9 L42.2 43.4 M23.9 41.3 L35.3 45', 0.7, INK.verdigris, 0.9),
    k.shade('M47 20.4 L53.9 22 L42.8 56.3 L36.4 54.2 Z', 70, 1.6, 0.3),
    k.glint('M30.4 15.6 L52 22.6 M10 24 L30 16', 0.6),
    // The pen with three nibs.
    k.odd([
      k.part('M5.3 57.3 L29.3 50.1 L33.6 49.2 L34.5 52.5 L30.2 53.8 L5.9 59.5 C4.6 59.7 4.1 57.8 5.3 57.3 Z', INK.umber, 1),
      k.line('M25 51.4 L26 54.8 M26.4 51 L27.3 54.5 M27.8 50.7 L28.7 54.1', 0.4, INK.lacquer, 0.8),
      k.glint('M8.9 56.9 L28.5 51.1', 0.6),
      k.part('M37.3 46.4 C40.1 44.5 43 43.1 46.9 42.2 C44.1 45 41.4 46.8 38.4 48.3 Z M38.2 48.6 C41.4 47.5 44.6 46.9 48.5 47 C45.1 49 42.1 50.1 38.8 50.8 Z M39.1 50.8 C42.5 50.7 45.7 50.9 49.5 52 C45.7 53.1 42.5 53.3 39.1 53.1 Z', INK.gilt, 0.7),
      k.inlay('M44.3 43 L46.9 42.2 L44.9 43.9 Z', INK.oxblood, 0.3),
      k.inlay('M45.9 47.1 L48.5 47 L46.1 48.2 Z', INK.lapis, 0.3),
      k.inlay('M46.9 51.5 L49.5 52 L46.9 52.6 Z', INK.verdigris, 0.3),
      k.line('M41.7 45.2 L46.5 42.4 M42.7 48.5 L48.1 47.1 M43.5 52 L49.1 52', 0.45),
      `<path d="M40.7 45.5 a0.4 0.4 0 1 1 0.8 0 a0.4 0.4 0 1 1 -0.8 0 Z M41.7 48.7 a0.4 0.4 0 1 1 0.8 0 a0.4 0.4 0 1 1 -0.8 0 Z M42.5 52 a0.4 0.4 0 1 1 0.8 0 a0.4 0.4 0 1 1 -0.8 0 Z" fill="${INK.lacquer}"/>`,
      k.part('M33.1 49.1 L37.9 46.1 L39.8 53 L34.1 52.8 Z', INK.brass, 0.9),
      k.shade('M33.8 51.5 L39.2 50.9 L39.8 53 L34.1 52.8 Z', 0, 0.9, 0.6),
      k.glint('M33.7 49.5 L37.5 47', 0.6),
    ].join('')),
    k.pin(31.2, 43.2),
  ].join(''),
};
