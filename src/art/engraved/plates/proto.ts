import type { Rand } from '../../rough';
import { fill, lines, n2 } from '../../ink';
import { PRINT } from '../kit';

/**
 * The prototype's own small hands (concepts/plate-world.ts), kept exactly, so a plate drawn from its
 * code and seed cuts every line as the prototype cut it.
 */

/** A ruled box as the prototype rules it: the fine inner rule is always 0.3. */
export function ruled(x: number, y: number, w: number, h: number, o: { double?: boolean; fill?: string; width?: number } = {}): string {
  let out = `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" fill="${o.fill ?? 'none'}" stroke="${PRINT}" stroke-width="${o.width ?? 0.7}"/>`;
  if (o.double) out += `<rect x="${n2(x + 1.7)}" y="${n2(y + 1.7)}" width="${n2(w - 3.4)}" height="${n2(h - 3.4)}" fill="none" stroke="${PRINT}" stroke-width="0.3"/>`;
  return out;
}

/** The shadow a slip or box casts, down and to the right, in close slanting lines. */
export function hatchShadow(x: number, y: number, w: number, h: number, r: Rand, off = 1.6): string {
  const inside = (px: number, py: number) => px > x + off && px < x + w + off && py > y + off && py < y + h + off && !(px < x + w && py < y + h);
  return lines(fill(inside, [x, y, w + off + 1, h + off + 1], 45, 0.62, { r }), 0.28, PRINT);
}
