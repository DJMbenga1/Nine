import { boardPlate, engravingMark, instrumentArt, relicMedallion, stoneSvg } from './art';
import { egDevice } from './art/engraved/devices';
import { ENGRAVED } from './edition';
import { BOARD_IDS, boardOf } from './game/board';
import { ENGRAVING_DEFS, STONE_DEFS, availableRelic } from './game/defs';
import { INSTRUMENT_DEFS, INSTRUMENT_IDS } from './game/instruments';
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

/** How long one card stays: longer than a Breakthrough's, as there is more to read. */
export const UNLOCK_CARD_MS = 4600;

/** What a deed opened, on the card a Breakthrough is announced with: its pieces pressed in, then its name turned over. */
export function unlockCard(rung: Rung): string {
  const drawers = (rung.drawers ?? []).map(({ school, relics }) => ({ school, wares: relics.filter(availableRelic) }));
  const pieces = [
    ...(rung.board ? [plateArt(rung.board)] : []),
    ...(rung.device ? [deviceArt(rung.device)] : []),
    ...drawers.map(({ wares }) => relicMedallion(wares[wares.length - 1])),
    ...(rung.inscriptions ?? []).map(type => stoneSvg({ id: `unlock-${type}`, color: 'red', type })),
    ...(rung.engravings ?? []).map(id => engravingMark(id)),
    ...(rung.painted ? [relicMedallion('painter')] : []),
  ];
  const names = [
    ...(rung.board ? [boardOf(rung.board).name] : []),
    ...(rung.device ? [INSTRUMENT_DEFS[rung.device].name] : []),
    ...(rung.painted ? ['The painted edition'] : []),
  ];
  const notes = [
    ...drawers.map(({ school, wares }) => `${wares.length} relics from ${school}`),
    [...(rung.inscriptions ?? []).map(type => STONE_DEFS[type].name),
      ...(rung.engravings ?? []).map(id => ENGRAVING_DEFS[id].name)].join(', '),
    rung.painted ? 'Open it from Settings' : '',
  ].filter(Boolean);
  return `<span class="unlock-pieces" aria-hidden="true">${pieces.map((art, i) =>
    `<span class="learned-seal" style="--i:${i}">${art}</span>`).join('')}</span>
    <p class="learned-name">Opened to you</p>
    <p class="learned-change"><b>${names.join(' &amp; ')}</b></p>
    ${notes.map(note => `<p class="learned-note">${note}</p>`).join('')}`;
}

/** Lay the card over the page for a moment. It takes no clicks, so nothing waits for it. */
export function showUnlock(rung: Rung): HTMLElement {
  const card = document.createElement('div');
  card.className = 'learned breakthrough unlocked';
  card.setAttribute('role', 'status');
  card.style.animationDuration = `${UNLOCK_CARD_MS}ms`;
  card.innerHTML = unlockCard(rung);
  document.body.append(card);
  return card;
}
