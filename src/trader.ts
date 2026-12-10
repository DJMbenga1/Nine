import type { Tier } from './strain';

/**
 * What the trader says. He lives above the instrument, so he hears it:
 * the more strained the machine below, the more interested he gets.
 */

export const GREET: Record<Tier, string[]> = {
  0: ['Ah. A customer.', 'Mind the step. And the jar.', 'Everything has a price. Most of it is fair.', 'Back already?'],
  1: ['I heard you coming. The brass hums.', 'Your machine sounds warm today.', 'Shiny. Shinyyy.'],
  2: ['Something is rattling down there.', 'Your instrument woke the skull.', 'Loose rivets? I sell rivets. No I don\'t.'],
  3: ['WHAT is that noise?', 'It shakes my shelves, you know.', 'Whatever you\'re building, I want a piece.'],
  4: ['It is SINGING down there.', 'You\'ll break it. Buy something first.', 'I can see the glow through the floor.'],
};

export const BOUGHT = ['Mine now.', 'Pleasure.', 'Heh. Heh heh.', 'No refunds. Ever.', 'Lovely, lovely coin.', 'Into the coat it goes.', 'A fine choice. They all are.'];

export const FAREWELL = ['Mind the dark on the way down.', 'Come back richer.', 'Don\'t let it explode. Yet.', 'Off you go.'];

function pick(pool: string[], salt: number): string {
  return pool[((salt * 2654435761) >>> 0) % pool.length];
}

export function greeting(tier: Tier, salt: number): string {
  return pick(GREET[tier], salt);
}

export function thanks(salt: number): string {
  return pick(BOUGHT, salt);
}

export function farewell(salt: number): string {
  return pick(FAREWELL, salt);
}
