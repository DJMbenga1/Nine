import { boardPlate, instrumentArt } from './art';
import { egDevice } from './art/engraved/devices';
import { ENGRAVED } from './edition';
import { BOARD_IDS, boardOf } from './game/board';
import { INSTRUMENT_IDS } from './game/instruments';
import { LADDER, type Rung } from './game/unlocks';
import type { BoardId, InstrumentId } from './game/types';

const deviceArt = (id: InstrumentId) => ENGRAVED ? egDevice(id) : instrumentArt(id, INSTRUMENT_IDS.indexOf(id) + 3);
const plateArt = (id: BoardId) => boardPlate(boardOf(id), BOARD_IDS.indexOf(id) + 2);

/** The way to a locked piece, or undefined when nothing should be said of it. */
export function hintFor(find: (rung: Rung) => boolean | undefined): string | undefined {
  return LADDER.find(find)?.hint;
}

/** A silhouette in the cabinet, where a locked board or device will lie. Empty if it is not to be listed. */
export function lockedSlot(piece: { board: BoardId } | { device: InstrumentId }, i: number): string {
  const board = 'board' in piece;
  const hint = hintFor(rung => board ? rung.board === piece.board : rung.device === piece.device);
  if (!hint) return '';
  return `<button type="button" class="slot ${board ? 'plate' : 'tool'}-slot locked" disabled aria-label="Locked ${board ? 'board' : 'device'}. ${hint}." style="--i:${i}">
      <span class="slot-art" aria-hidden="true">${board ? plateArt(piece.board) : deviceArt(piece.device)}</span>
      <b>${hint}</b>
    </button>`;
}
