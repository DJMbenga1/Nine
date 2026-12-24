import { BOARD_IDS, HIDDEN_BOARD_IDS } from './game/boards';
import { HIDDEN_INSTRUMENT_IDS, INSTRUMENT_IDS } from './game/instruments';
import type { BoardId, InstrumentId } from './game/types';

/**
 * What the cabinet shows. The Firmament and The Scribe have no way of being found yet, so they are left
 * out of it, and out of the Codex and the Degrees. `?found` in the address sets them out with the
 * others, to be tried. An Attempt begun with them can be continued without it.
 */
export function cabinetIds(search = typeof location === 'undefined' ? '' : location.search): { boards: readonly BoardId[]; devices: readonly InstrumentId[] } {
  const found = new URLSearchParams(search).has('found');
  return {
    boards: found ? [...BOARD_IDS, ...HIDDEN_BOARD_IDS] : BOARD_IDS,
    devices: found ? [...INSTRUMENT_IDS, ...HIDDEN_INSTRUMENT_IDS] : INSTRUMENT_IDS,
  };
}

/** Closed on the ladder (src/game/unlocks.ts). What `?found` sets out is not on the ladder, so it never is. */
export function isLocked(open: readonly (BoardId | InstrumentId)[] | undefined, id: BoardId | InstrumentId): boolean {
  const hidden: readonly string[] = [...HIDDEN_BOARD_IDS, ...HIDDEN_INSTRUMENT_IDS];
  return !!open && !open.includes(id) && !hidden.includes(id);
}
