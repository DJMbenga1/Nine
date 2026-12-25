/**
 * Cues: which sound answers what was just done, read from what the rules already resolved. At the table,
 * whether a stone slid and what came into the hand with it; in the Workshop, the work heard after a
 * purchase. Nothing here plays, decides or scores anything: main.ts plays what it reads.
 */
import type { ServiceSound } from './audio';
import { intrinsicOf, rarityOf } from './game/intrinsic';
import type { ActionResult, GameState, Motion, Rarity, Shop } from './game/types';
import type { WareKind } from './view';

/**
 * A stone slid across the board to its point: a move, a step of The Procession, a Magnetic stone's pull.
 * Each is heard as a glide and given a glide's settle before anything scores.
 */
export function slides(kind: Motion['kind']): boolean {
  return kind === 'move' || kind === 'wheel' || kind === 'procession' || kind === 'pull';
}

/**
 * The rarest stone that came into the hand with this action, if any did. The stone played is not one, nor
 * The Lodestone's stone, which comes to the hand from the board: nothing is drawn for it.
 */
export function drawnRarity(prior: GameState | null, result: ActionResult): Rarity | null {
  if (!prior || !result.snapshot) return null;
  const held = new Set(prior.hand.map((stone) => stone.id));
  const order: Rarity[] = ['common', 'uncommon', 'rare', 'legendary'];
  let best: Rarity | null = null;
  for (const stone of result.snapshot.hand) {
    if (held.has(stone.id) || stone.id === result.motion?.stoneId || stone.id === result.motion?.partnerId) continue;
    const rarity = stone.rarity ?? rarityOf(intrinsicOf(stone));
    if (!best || order.indexOf(rarity) > order.indexOf(best)) best = rarity;
  }
  return best;
}

/** A Workshop service's own sound. The cull is the snatch alone. */
function serviceSound(id: string | undefined): ServiceSound | null {
  return id === 'carve' ? 'carve' : id === 'dye' ? 'dye' : id === 'replicate' ? 'replicate' : id === 'polish' ? 'polish' : null;
}

/**
 * The work heard after a purchase answered by its work rather than by a rarity: a study's page, an
 * inscription's punch and burin, a service's own. An engraving's cut is heard as it is made (`engrave`),
 * a breakthrough by its own seal, and the cull by the snatch alone.
 */
export function purchaseWork(kind: WareKind, shop: Shop | null | undefined, offer: number): ServiceSound | null {
  if (kind === 'mastery') return shop?.mastery[offer]?.type === 'breakthrough' ? null : 'study';
  if (kind === 'stone') return 'inscribe';
  if (kind === 'service') return serviceSound(shop?.services[offer]?.id);
  return null;
}
