import { boardPlate, instrumentArt } from './art';
import { egDevice } from './art/engraved/devices';
import { ENGRAVED } from './edition';
import { BOARD_IDS, boardOf } from './game/board';
import { INSTRUMENT_IDS } from './game/instruments';
import { LADDER } from './game/unlocks';
import type { BoardId, InstrumentId } from './game/types';

const deviceArt = (id: InstrumentId) => ENGRAVED ? egDevice(id) : instrumentArt(id, INSTRUMENT_IDS.indexOf(id) + 3);
const plateArt = (id: BoardId) => boardPlate(boardOf(id), BOARD_IDS.indexOf(id) + 2);

/** All the game says of something still locked. */
export const UNKNOWN = '???';

/** A silhouette in the cabinet, where a locked board or device will lie. Empty if it is not to be listed. */
export function lockedSlot(piece: { board: BoardId } | { device: InstrumentId }, i: number): string {
  const board = 'board' in piece;
  if (LADDER.some(rung => rung.unlisted && (board ? rung.board === piece.board : rung.device === piece.device))) return '';
  return `<button type="button" class="slot ${board ? 'plate' : 'tool'}-slot locked" disabled aria-label="Locked ${board ? 'board' : 'device'}" style="--i:${i}">
      <span class="slot-art" aria-hidden="true">${board ? plateArt(piece.board) : deviceArt(piece.device)}</span>
      <b>${UNKNOWN}</b>
    </button>`;
}
