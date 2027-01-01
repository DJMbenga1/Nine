import { DEPTH_IDS, type DepthId } from './depths';
import { RECEIPT_RELICS } from './relics';
import type { ActionResult, GameState, RelicId } from './types';

export const pressKey = 'receipt:pressed';
export const paidKey = 'receipt:paid';
export const halfKey = (id: DepthId) => 'receipt:' + id;
export type Half = Exclude<DepthId, 'counter'>;

// Each torn edge joins a row on one table to a column on another.
export const RECEIPTS: { title: string; left: Half; right: Half; hole: number; line: string }[] = [
  { title: 'Sand', left: 'hourglass', right: 'observatory', hole: 5,
    line: 'One seat, paid in advance. The date is a century before the chair was made.' },
  { title: 'Rain', left: 'garden', right: 'flood', hole: 1,
    line: 'The ink has run. Six different hands have gone over the same word. “Next.”' },
  { title: 'Silver', left: 'mirror', right: 'chess', hole: 6,
    line: 'The name on the back is yours. He has spelled it correctly on the second try.' },
  { title: 'Wax', left: 'altars', right: 'cathedral', hole: 2,
    line: 'A thumbprint in the wax. Under it, in very small letters, “I was taught here for nothing.”' },
  { title: 'Slate', left: 'stair', right: 'serpent', hole: 3,
    line: 'A column of fees. Each pupil has paid the fee on the line below their own.' },
  { title: 'Soot', left: 'lantern', right: 'furnace', hole: 7,
    line: '“One seat still owing,” says the oldest hand. “Keep the lamp lit.”' },
];

export const HINTS: Record<Half, string> = {
  hourglass: 'Let the first turn of the glass find a stone waiting at the waist.',
  garden: 'Plant the flower before the first vine. Let four vines grow around it.',
  mirror: 'Bring a stone to the silver divide. Slide it away to give it a twin.',
  altars: 'Leave an offering at the heart of each altar at the same time.',
  stair: 'Slide along the lowest step. There is chalk between the stones.',
  lantern: 'Light the four corners of the little square you begin with. A stone in each will do.',
  observatory: 'Leave one stone on each of the three rings.',
  furnace: 'At the third stroke, feed the heart and leave another stone for the fire.',
  flood: 'Let the first flood take a stone. Keep another on dry ground.',
  cathedral: 'Walk up the central aisle. Slide a stone into the altar from below.',
  serpent: 'Begin on the outer wheel. Let the same stone ride through the third turn.',
  chess: 'Slide to a pale point. Leave the stone there for the first change of shade.',
};

export function receiptRelics(known: ReadonlySet<string>): RelicId[] {
  return RECEIPT_RELICS.filter((_,i) => {
    const pair = RECEIPTS[i];
    return pair ? known.has(halfKey(pair.left)) && known.has(halfKey(pair.right))
      : known.has(i === RECEIPTS.length ? pressKey : paidKey);
  });
}

export function account(known: ReadonlySet<string>) {
  const halves = DEPTH_IDS.filter(id => known.has(halfKey(id))).length;
  const pairs = RECEIPTS.filter(r => known.has(halfKey(r.left)) && known.has(halfKey(r.right))).length;
  return { halves, pairs, pocket: pairs >= 3 ? 3 : pairs >= 1 ? 1 : 0,
    pressed: known.has(pressKey), paid: known.has(paidKey) };
}

export function fitsPress(known: ReadonlySet<string>, holes: ReadonlySet<number>) {
  return account(known).pairs === RECEIPTS.length && holes.size === RECEIPTS.length &&
    RECEIPTS.every(r => holes.has(r.hole));
}

export function tablesFor(g: GameState, known: ReadonlySet<string>): DepthId[] {
  if (!g.wager || g.wager.outcome || g.descent || g.phase !== 'shop') return [];
  const { halves, pressed } = account(known);
  if (!halves) return [g.wager.id];
  if (g.round === 3) return DEPTH_IDS.slice(0,6);
  return [...DEPTH_IDS.slice(6), ...(pressed ? ['counter' as const] : [])];
}

// Called only on a committed action. Hover forecasts must never reveal a slip.
export function discovery(before: GameState, result: ActionResult): string | undefined {
  const { state: after, motion } = result;
  const d = after.depths, prev = before.depths;
  if (!result.ok || !prev || !d || prev.id !== d.id) return;
  if (d.id === 'counter') return after.phase === 'victory' ? paidKey : undefined;
  const occupied = (p:number) => !!after.board[p];
  const slide = motion?.kind === 'move' && motion.from != null && motion.to != null;
  let found = false;
  switch (d.id) {
    case 'hourglass':
    case 'flood': found = !prev.imprint && !!d.imprint; break;
    case 'garden': found = d.turn === 2 && d.closed.length >= 4 && !!before.board[13] && occupied(13); break;
    case 'mirror': found = slide && [9,22].includes(motion.from!) && ![9,22].includes(motion.to!); break;
    case 'altars': found = [4,13,22].every(occupied); break;
    case 'stair': found = slide && motion.from! >= 22 && motion.to! >= 22; break;
    case 'lantern': found = [4,6,14,16].every(occupied); break;
    case 'observatory': found = [0,8,16].every(i => after.board.slice(i,i+8).some(Boolean)); break;
    case 'furnace': found = d.turn === 3 && motion?.to === 11 && d.consumed - prev.consumed >= 2; break;
    case 'cathedral': found = slide && motion.from === 28 && motion.to === 19; break;
    case 'serpent': found = d.turn === 3 && prev.turn === 2 && !!d.rider; break;
    case 'chess': found = d.turn === 5 && prev.turn === 4 && after.board.some((s,i) => i%2 && s && d.pale?.includes(s.id)); break;
  }
  return found ? halfKey(d.id) : undefined;
}

// This opening exchange never shuffles the bag or advances the board's clock.
export function pocket(g: GameState, hand: number, bag: number, known: ReadonlySet<string>): GameState {
  if (g.phase !== 'playing' || !g.depths || g.depths.turn || g.depths.exchanged ||
      !g.hand[hand] || !g.bag[bag] || bag >= account(known).pocket) return g;
  const held = g.hand.slice(), drawn = g.bag.slice();
  [held[hand], drawn[bag]] = [drawn[bag], held[hand]];
  return { ...g, hand:held, bag:drawn, depths:{ ...g.depths, exchanged:true } };
}
