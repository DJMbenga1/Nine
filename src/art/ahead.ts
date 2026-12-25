/**
 * Drawings drawn ahead, off the page's own thread, while the game opens (src/art/drawer.ts): the
 * pictures in the books, the relics as objects, the devices. Each is kept under the name its seed is
 * drawn from (`codex:head-opening`, `relic:the-black-key`, `device:astrolabe`), as the drawing inside
 * it, its ids still marked §, exactly as the page would have drawn it itself. A drawing not drawn ahead
 * yet is drawn on the page when it is first wanted, as it always was.
 */
export const drawnAhead = new Map<string, string>();

/**
 * A leaf of the engraved edition drawn ahead (`plate:preparation`, `plate:settings:true` for Settings with music), whole and
 * with its ids already given, or null if it has not come yet and the page is to draw it itself.
 */
export function leafAhead(key: string): string | null {
  return drawnAhead.get(`plate:${key}`) ?? null;
}
