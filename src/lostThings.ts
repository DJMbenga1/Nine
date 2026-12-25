import { RELIC_IDS, SPECIAL_TYPES, enhancementsOf } from './game/defs';
import { INTRINSIC_IDS } from './game/intrinsic';
import type { BoardId, GameState, InstrumentId, RelicId, Shop, Stone, StoneType } from './game/types';
import { storage } from './storage';

/**
 * The Cabinet of Lost Things, downstairs: relics offered and left behind, stones culled, inscriptions
 * that went with a stone, and the racks of finished Attempts. It is filled from the first Attempt,
 * whether or not the stair has been found, so the drawers are not empty when it is.
 */

export interface LostRack {
  relics: RelicId[];
  board: BoardId;
  device: InstrumentId;
  round: number;
  won: boolean;
}

export interface LostThings {
  /** Times each relic was offered and left. */
  offered: Partial<Record<RelicId, number>>;
  /** Every stone ever culled, by count, and the latest of them as they were. */
  culled: number;
  stones: Stone[];
  inscriptions: Partial<Record<StoneType, number>>;
  racks: LostRack[];
}

const KEY = 'ninefold-lost-things-v1';
/** The drawers hold the latest of what would otherwise grow without end. */
export const STONES_SHOWN = 27;
export const RACKS_SHOWN = 9;

const empty = (): LostThings => ({ offered: {}, culled: 0, stones: [], inscriptions: {}, racks: [] });
const count = (value: unknown): number => (Number.isSafeInteger(value) && (value as number) > 0 ? value as number : 0);

function counts<T extends string>(value: unknown, ids: readonly T[]): Partial<Record<T, number>> {
  const out: Partial<Record<T, number>> = {};
  for (const id of ids) {
    const n = count((value as Record<string, unknown> | undefined)?.[id]);
    if (n) out[id] = n;
  }
  return out;
}

const readable = (stone: Stone): boolean => !!stone && ['red', 'blue', 'green', 'prismatic'].includes(stone.color)
  && Number.isInteger(stone.baseValue) && (stone.intrinsic === undefined || INTRINSIC_IDS.includes(stone.intrinsic))
  && (stone.type === 'ordinary' || SPECIAL_TYPES.includes(stone.type))
  && (stone.enhancements === undefined || (Array.isArray(stone.enhancements) && stone.enhancements.every((type) => SPECIAL_TYPES.includes(type))));

export function lostThings(): LostThings {
  try {
    const saved = JSON.parse(storage().getItem(KEY) ?? 'null');
    if (!saved || typeof saved !== 'object') return empty();
    return {
      offered: counts(saved.offered, RELIC_IDS),
      culled: count(saved.culled),
      stones: Array.isArray(saved.stones) ? saved.stones.filter(readable) : [],
      inscriptions: counts(saved.inscriptions, SPECIAL_TYPES),
      racks: Array.isArray(saved.racks) ? saved.racks.filter((rack: LostRack) => Array.isArray(rack?.relics) && Number.isInteger(rack.round)
        && rack.relics.every((id) => RELIC_IDS.includes(id)) && typeof rack.board === 'string' && typeof rack.device === 'string') : [],
    };
  } catch {
    return empty();
  }
}

function change(edit: (lost: LostThings) => void): void {
  const lost = lostThings();
  edit(lost);
  try {
    storage().setItem(KEY, JSON.stringify(lost));
  } catch { /* A cabinet that cannot be written to stays as it was. */ }
}

/** The relics on a stand as it is cleared, by a restock or by going on. One set apart has not been left. */
export function noteLeft(shop: Shop | null, restock = false): void {
  // An extra relic stays through a restock, and so does a reserved one: neither is left until the visit ends.
  const laid = restock && shop?.laid?.kind === 'relic' ? shop.laid.offer : -1;
  const left = [...(shop?.relics ?? []).filter((_, i) => i !== laid), ...(restock ? [] : shop?.bonus ?? [])].filter((offer) => !offer.sold);
  if (left.length) change((lost) => { for (const { id } of left) lost.offered[id] = (lost.offered[id] ?? 0) + 1; });
}

const owned = (state: GameState): Stone[] =>
  [...state.board.filter((stone): stone is Stone => !!stone), ...state.hand, ...state.bag, ...state.discard, ...state.ashes].filter((stone) => !stone.spectral);

/** Compare what was owned before and after: a stone gone takes its inscriptions with it, less any passed on. */
export function noteGone(before: GameState, after: GameState, cull = false, saved?: StoneType): void {
  const here = new Set(owned(after).map((stone) => stone.id));
  const gone = owned(before).filter((stone) => !here.has(stone.id));
  if (!gone.length) return;
  change((lost) => {
    for (const stone of gone) {
      const cuts = [...enhancementsOf(stone)];
      if (saved && cuts.includes(saved)) cuts.splice(cuts.indexOf(saved), 1);
      for (const type of cuts) lost.inscriptions[type] = (lost.inscriptions[type] ?? 0) + 1;
      if (!cull) continue;
      lost.culled++;
      const { id, color, intrinsic, rarity, type, baseValue, enhancements } = stone;
      lost.stones = [{ id, color, intrinsic, rarity, type, baseValue, enhancements }, ...lost.stones].slice(0, STONES_SHOWN);
    }
  });
}

export function noteRack(game: GameState): void {
  if (!game.relics.length) return;
  const rack: LostRack = { relics: [...game.relics], board: game.boardId, device: game.instrumentId, round: game.round, won: game.phase === 'victory' || game.endless };
  change((lost) => { lost.racks = [rack, ...lost.racks].slice(0, RACKS_SHOWN); });
}
