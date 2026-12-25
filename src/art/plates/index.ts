import type { OmenId } from '../../game/types';
import { OMEN_DEFS, OMEN_IDS } from '../../game/omens';
import { PLATE_NOTES } from '../../lore';
import { unique } from '../ink';
import { leaf, type PlateDef } from './frame';
import { plate as shortMeasure } from './short-measure';
import { plate as missingPoints } from './missing-points';
import { plate as emptyHand } from './empty-hand';
import { plate as severance } from './severance';
import { plate as fading } from './fading';
import { plate as stillness } from './stillness';
import { plate as waning } from './waning';
import { plate as paleStone } from './pale-stone';
import { plate as dimmedInstrument } from './dimmed-instrument';
import { plate as brokenSerpent } from './broken-serpent';
import { plate as greatSilence } from './great-silence';
import { plate as erasure } from './erasure';
import { plate as closedEye } from './closed-eye';
import { plate as fixedForm } from './fixed-form';
import { plate as falseGeometry } from './false-geometry';
import { plate as unison } from './unison';
import { plate as brokenCircle } from './broken-circle';
import { plate as division } from './division';
import { plate as extinguished } from './extinguished';
import { plate as blackSun } from './black-sun';
import { plate as hollow } from './hollow';
import { plate as unwritten } from './unwritten';
import { plate as greatForgetting } from './great-forgetting';
import { plate as vanishing } from './vanishing';
import { plate as ninthSeal } from './ninth-seal';
import { plate as unchanging } from './unchanging';
import { plate as eclipse } from './eclipse';
import { plate as dissonance } from './dissonance';
import { plate as alchemistsFolly } from './alchemists-folly';
import { afterimage, borrowedShelf, unfinishedFigure } from './uncounted';
import { isSecretOmen, SECRET_OMENS } from '../../game/ash';

/**
 * Every Omen's plate, by Omen, one file each. A plate not yet engraved is null, and the caller draws
 * the Omen's old sign instead.
 */
export const PLATES: Record<OmenId, PlateDef | null> = {
  'short-measure': shortMeasure,
  'missing-points': missingPoints,
  'empty-hand': emptyHand,
  'severance': severance,
  'fading': fading,
  'stillness': stillness,
  'waning': waning,
  'pale-stone': paleStone,
  'dimmed-instrument': dimmedInstrument,
  'broken-serpent': brokenSerpent,
  'great-silence': greatSilence,
  'erasure': erasure,
  'closed-eye': closedEye,
  'fixed-form': fixedForm,
  'false-geometry': falseGeometry,
  'unison': unison,
  'broken-circle': brokenCircle,
  'division': division,
  'extinguished': extinguished,
  'black-sun': blackSun,
  'hollow': hollow,
  'unwritten': unwritten,
  'great-forgetting': greatForgetting,
  'vanishing': vanishing,
  'ninth-seal': ninthSeal,
  'unchanging': unchanging,
  'eclipse': eclipse,
  'dissonance': dissonance,
  'alchemists-folly': alchemistsFolly,
  afterimage,
  'borrowed-shelf': borrowedShelf,
  'unfinished-figure': unfinishedFigure,
};

const cache = new Map<OmenId, string>();

/**
 * The plate for an Omen, on its leaf; its number is the Omen's place in the book. It is engraved once
 * and kept; each copy on the page gets its own ids, and its class, so one engraving serves every size.
 */
export function omenPlate(id: OmenId, className = 'omen-plate'): string | null {
  const def = PLATES[id];
  if (!def) return null;
  let raw = cache.get(id);
  if (raw === undefined) {
    raw = leaf(def, isSecretOmen(id) ? -1 - SECRET_OMENS.indexOf(id) : OMEN_IDS.indexOf(id) + 1, PLATE_NOTES[id], `Plate: ${OMEN_DEFS[id].motif}`);
    cache.set(id, raw);
  }
  return unique(className === 'omen-plate' ? raw : raw.replace('<svg class="omen-plate"', `<svg class="${className}"`));
}
