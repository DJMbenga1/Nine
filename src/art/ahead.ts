/**
 * Drawings drawn ahead, off the page's own thread, while the game opens (src/art/drawer.ts): the
 * pictures in the books, the relics as objects, the devices. Each is kept under the name its seed is
 * drawn from (`codex:head-opening`, `relic:the-black-key`, `device:astrolabe`), as the drawing inside
 * it, its ids still marked §, exactly as the page would have drawn it itself. A drawing not drawn ahead
 * yet is drawn on the page when it is first wanted, as it always was.
 *
 * Each is wanted once: the page keeps what it takes in a cache of its own. So a drawing is let go as it
 * is taken, and one the page has already taken, or drawn for itself, or will never want, is not kept
 * when its copy comes.
 */
const drawnAhead = new Map<string, string>();
const settled = new Set<string>();

/** Keeps a drawing sent from the drawer, unless the page has no more use for it. */
export function keepAhead(key: string, inner: string): void {
  if (!settled.has(key) && !drawnAhead.has(key)) drawnAhead.set(key, inner);
}

/** Takes the drawing kept under `key`, if it has come; either way the page will not ask for it again. */
export function takeAhead(key: string): string | null {
  settled.add(key);
  const inner = drawnAhead.get(key) ?? null;
  drawnAhead.delete(key);
  return inner;
}

/** Says a drawing will never be wanted: any copy kept is let go, and one still to come is not kept. */
export function settleAhead(key: string): void {
  settled.add(key);
  drawnAhead.delete(key);
}

/**
 * A leaf of the engraved edition drawn ahead (`plate:preparation`, or `plate:settings:true:edition` for Settings
 * with music and an edition to choose), whole and with its ids already given, or null if it has not come yet
 * and the page is to draw it itself.
 */
export function leafAhead(key: string): string | null {
  return takeAhead(`plate:${key}`);
}
