import { INK } from '../palette';
import type { DeviceDraw } from './kit';

/**
 * The Prism: a bar of glass in a brass cradle on a turned pillar, screwed to a walnut board. The
 * lamp's light goes in at the left and falls to the board in three colors, as it should; but here
 * the colors do not stop where they land: they pool on the board and run over its edge.
 */
export const draw: DeviceDraw | null = (k) => {
  const { lacquer: L, brass: B, umber: U, bone: N, oxblood: R, verdigris: V, lapis: P } = INK;
  const top = 'M14.6 78 H94.6 L88 84.6 H8 Z';
  const front = 'M8 84.6 H88 V92.4 H8 Z';
  const end = 'M88 84.6 L94.6 78 V85.8 L88 92.4 Z';
  const plate = 'M23 81.4 C23 79.8 27 78.6 32 78.6 C37 78.6 41 79.8 41 81.4 C41 83 37 84.2 32 84.2 C27 84.2 23 83 23 81.4 Z';
  const foot = 'M27.4 81.4 C28.6 80 29.8 78 30.2 75.2 C29 74.6 28.8 73.2 30.4 72.4 H33.6 C35.2 73.2 35 74.6 33.8 75.2 C34.2 78 35.4 80 36.6 81.4 Z';
  const pillar = 'M30.4 56 H33.6 V72.4 H30.4 Z';
  const knuckle = 'M28.6 52 A3.4 3.4 0 1 1 35.4 52 A3.4 3.4 0 1 1 28.6 52 Z';
  const cradle = 'M14.2 46.6 H53.8 L52.4 49.6 H35.4 L34.4 51 H29.6 L28.6 49.6 H15.6 Z';
  const side = 'M34 11 L40 7 L60 43 L54 47 Z';
  const far = 'M40 7 L20 43 L60 43 M20 43 L14 47';
  const ray = (n: number, d: string, ink: string) =>
    `<path d="${d}" fill="${N}" opacity="0.9"/><path class="ray r${n}" d="${d}" fill="${ink}" fill-opacity="0.8" stroke="${L}" stroke-width="0.5" stroke-linejoin="round"/>`;
  return [
    // The board: walnut, the grain along it, its end in shadow.
    k.part(front, U),
    k.shade(front, 0, 1.6, 0.4),
    k.part(end, U),
    k.part(top, U),
    k.fine(k.line('M18 79.6 H60 M12.6 82.8 H42 M48 81.2 H90', 0.5, N, 0.22)),
    k.glint('M15.4 78.8 H44', 0.8),
    k.glint('M9 85.6 H30', 0.6),
    // The pillar, turned, with its foot screwed to the board.
    k.part(plate, B, 1.2),
    k.fine(`<g fill="${L}"><circle cx="25.6" cy="81.6" r="0.5"/><circle cx="38.4" cy="81.6" r="0.5"/></g>`),
    k.part(foot, B, 1.2),
    k.part(pillar, B, 1.2),
    k.part('M29.4 63.6 H34.6 V66 H29.4 Z', B, 1),
    k.part('M29 54 H35 V56.4 H29 Z', B, 1),
    k.glint('M31.2 57.6 V71', 0.7),
    // The knuckle and its thumbscrew.
    k.part('M22.6 49.6 H27 V54.4 H22.6 Z', B, 1),
    k.fine(k.line('M23.7 49.9 V54.1 M24.8 49.9 V54.1 M25.9 49.9 V54.1', 0.4)),
    k.part('M26.8 51.2 H28.8 V52.8 H26.8 Z', B, 0.8),
    k.part(knuckle, B, 1.2),
    `<circle cx="32" cy="52" r="0.9" fill="${L}"/>`,
    k.part(cradle, B, 1.2),
    k.glint('M16 47.4 H40', 0.6),
    // The glass: hardly there, but for its edges and what the light does in it.
    k.tone(side, L, 0.1),
    k.tone(side, N, 0.12),
    k.line(far, 0.5, L, 0.3),
    k.line(far, 0.5, N, 0.3),
    k.line('M44 14.6 L55.6 35.4', 1.4, N, 0.3),
    k.line('M23.6 37.6 L29.4 27 M26.2 38.6 L30.4 30.8', 0.6, N, 0.55),
    // The lamp's light, coming in.
    k.tone('M4 10.6 L27.2 23.6 L23.2 30.8 L4 19.6 Z', N, 0.55),
    k.line('M4 15.1 L25.2 27.2', 0.5, N, 0.7),
    k.fine(k.line('M4 12.6 L26.2 25.4 M4 17.6 L24.2 29', 0.4, N, 0.45)),
    k.tone('M27.2 23.6 L46.6 26.1 L50.2 32.6 L23.2 30.8 Z', N, 0.45),
    k.line('M14 47 L34 11 L40 7 L60 43 L54 47 Z', 1.5),
    k.line('M34 11 L54 47', 1),
    k.glint('M16.6 43.6 L32.4 15.2', 1.3),
    k.glint('M35.4 10.2 L39 7.9', 1),
    k.glint('M41.6 10.4 L52.4 29.8', 0.6),
    // The cradle's two jaws, screwed down on the glass.
    k.part('M11.8 44.4 H16.6 V49.4 H11.8 Z M51.4 44.4 H56.2 V49.4 H51.4 Z', B, 1),
    `<circle cx="13.8" cy="46.6" r="0.7" fill="${L}"/><circle cx="53.4" cy="46.6" r="0.7" fill="${L}"/>`,
    k.glint('M12.6 45.4 V48.4 M52.2 45.4 V48.4', 0.5),
    // The shadow side of every brass part, and the end of the board.
    k.shade(`${end} M32 78.6 C37 78.6 41 79.8 41 81.4 C41 83 37 84.2 32 84.2 Z M32.6 72.4 H33.6 C35.2 73.2 35 74.6 33.8 75.2 C34.2 78 35.4 80 36.6 81.4 H32.6 Z M32.4 56 H33.6 V72.4 H32.4 Z M32 48.6 A3.4 3.4 0 0 1 32 55.4 Z M14.2 48.4 H53.8 V51 H14.2 Z M14.6 44.4 H16.6 V49.4 H14.6 Z M54.2 44.4 H56.2 V49.4 H54.2 Z`, 90, 0.8, 0.6),
    // The three colors, leaving the far face and falling.
    ray(1, 'M46.6 26.1 L91.6 80.4 L85 80.4 L47.8 28.3 Z', R),
    ray(2, 'M47.8 28.3 L83 81.4 L76.8 81.4 L49 30.4 Z', V),
    ray(3, 'M49 30.4 L74.4 82.4 L68.4 82.4 L50.2 32.6 Z', P),
    k.line('M46.6 26.1 L50.2 32.6', 0.8, N, 0.8),
    // Where they land, they do not stop.
    k.odd([
      k.inlay('M83.6 81 C85.4 79.6 90 79.6 92 80.4 C93.6 81 91.2 82.6 88.6 82.8 C88 83.4 87.6 84 87.6 84.6 C87.6 87.4 87.2 89.6 86.2 90.8 C85.4 91.6 84.4 91.2 84.6 90 C84.8 88.4 84.8 86.4 84.4 85 C82.4 84.2 82 82 83.6 81 Z', R, 0.6),
      k.inlay('M75.4 82 C77.2 80.6 81.6 80.6 83.4 81.4 C84.6 82 82.6 83.4 80.4 83.8 C80 84 79.8 84.4 79.8 84.6 C80 88 79.8 90.6 78.8 91.8 C78 92.6 77 92.2 77.2 91 C77.4 89.4 77.4 86.6 76.8 84.8 C75 84.2 73.8 83 75.4 82 Z', V, 0.6),
      k.inlay('M67 82.8 C68.8 81.6 73 81.6 74.8 82.4 C75.8 83 74 84.2 71.8 84.4 C72 86 71.8 87.4 71 88.2 C70.4 88.8 69.6 88.4 69.8 87.4 C70 86.4 70 85.4 69.6 84.6 C67.6 84.4 65.8 83.6 67 82.8 Z', P, 0.6),
      k.inlay('M70.4 92.6 C71.2 93.8 71.6 94.6 71.6 95.2 C71.6 96 71 96.4 70.4 96.4 C69.8 96.4 69.2 96 69.2 95.2 C69.2 94.6 69.6 93.8 70.4 92.6 Z', INK.gilt, 0.5),
      k.glint('M85.2 80.8 C86.8 80.4 89 80.4 90.4 80.8', 0.7),
      k.glint('M77.2 81.8 C78.6 81.4 80.6 81.4 82 81.8', 0.7),
      k.glint('M68.6 82.8 C69.8 82.4 71.6 82.4 73 82.8', 0.6),
    ].join('')),
  ].join('');
};
