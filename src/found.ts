import { automatonFinds } from './automaton';
import { allLit, skyFinds } from './constellation';
import type { Opened } from './game/unlocks';
import { BOARD_IDS, HIDDEN_BOARD_IDS } from './game/boards';
import { HIDDEN_INSTRUMENT_IDS, INSTRUMENT_IDS } from './game/instruments';
import type { BoardId, InstrumentId } from './game/types';
import { switches } from './desktop';

/**
 * What the cabinet shows. The Firmament joins the others once The Missing Constellation is solved
 * (constellation.ts), and The Scribe once The Sleeping Automaton is (automaton.ts). `?found` in the address
 * sets out both, to be tried. An Attempt begun with them can be continued without it.
 */
export function cabinetIds(search = switches()): { boards: readonly BoardId[]; devices: readonly InstrumentId[] } {
  const found = new URLSearchParams(search).has('found');
  return {
    boards: found ? [...BOARD_IDS, ...HIDDEN_BOARD_IDS] : [...BOARD_IDS, ...foundBoards()],
    devices: found ? [...INSTRUMENT_IDS, ...HIDDEN_INSTRUMENT_IDS] : [...INSTRUMENT_IDS, ...foundDevices()],
  };
}

/** The boards found by solving something, in this player's game. */
export const foundBoards = (): readonly BoardId[] => (skyFinds().opened ? ['firmament'] : []);
/** The devices, likewise. */
export const foundDevices = (): readonly InstrumentId[] => (automatonFinds().opened ? ['scribe'] : []);

/** Closed on the ladder (src/game/unlocks.ts). What `?found` sets out is not on the ladder, so it never is. */
export function isLocked(open: readonly (BoardId | InstrumentId)[] | undefined, id: BoardId | InstrumentId): boolean {
  const hidden: readonly string[] = [...HIDDEN_BOARD_IDS, ...HIDDEN_INSTRUMENT_IDS];
  return !!open && !open.includes(id) && !hidden.includes(id);
}

/** Keep preparation available for additional Degrees and for the constellation puzzle. */
export function classicOnly(open: Opened | undefined, unlocked = 0): boolean {
  if (!open || unlocked || open.boards.length !== 1 || open.devices.length !== 1 || allLit()) return false;
  const { boards, devices } = cabinetIds();
  return boards.every(id => id === 'classic' || isLocked(open.boards, id)) &&
    devices.every(id => id === 'astrolabe' || isLocked(open.devices, id));
}
