import { lion } from './lion';
import { virtues } from './virtues';
import { stonework } from './stonework';
import { accounts } from './accounts';
import { ENGRAVED } from '../../edition';
import { ENGRAVED_COLORS } from './engraved-colors';
import { RELIC_DEFS } from '../../game/relics';
import type { RelicId } from '../../game/types';
import { hash } from '../rough';
import { takeAhead } from '../ahead';
import { DRAWINGS as A } from './a';
import { DRAWINGS as B } from './b';
import { DRAWINGS as C } from './c';
import { DRAWINGS as D } from './d';
import { DRAWINGS as E } from './e';
import { DRAWINGS as F } from './f';
import { DRAWINGS as G } from './g';
import { DRAWINGS as H } from './h';
import { DRAWINGS as I } from './i';
import { DRAWINGS as J } from './j';
import { DRAWINGS as K } from './k';
import { DRAWINGS as L } from './l';
import { DRAWINGS as M } from './m';
import { DRAWINGS as N } from './n';
import { DRAWINGS as O } from './o';
import { DRAWINGS as legacy } from './legacy';
import { DRAWINGS as formations } from './formations';
import { DRAWINGS as activators } from './activators';
import { DRAWINGS as builds } from './builds';
import { DRAWINGS as oldGame } from './old-game';
import { DRAWINGS as ledger } from './ledger';
import { DRAWINGS as chromatic } from './chromatic';
import { DRAWINGS as duplication } from './duplication';
import { drawRelic, relicMarkup, type RelicDraw } from './kit';

/** Every relic drawn so far, drawer by drawer. */
export const RELIC_DRAWINGS: Partial<Record<RelicId, RelicDraw>> = { ...A, ...B, ...C, ...D, ...E, ...F, ...G, ...H, ...I, ...J, ...K, ...L, ...M, ...N, ...O, ...chromatic, ...duplication, ...ledger, ...formations, ...activators, ...builds, ...oldGame, ...accounts, ...stonework, ...virtues, ...lion, ...legacy, ...(ENGRAVED ? ENGRAVED_COLORS : {}) };

const drawn = new Map<RelicId, string>();

/** The drawing inside a relic's object, from its own seed: the same every time. Null for one not drawn yet. */
export function drawRelicInner(id: RelicId): string | null {
  const draw = RELIC_DRAWINGS[id];
  return draw ? drawRelic(draw, hash(`relic:${id}`), RELIC_DEFS[id].rarity) : null;
}

/** Whether this relic has been drawn as an object yet. */
export function hasRelicObject(id: RelicId): boolean {
  return RELIC_DRAWINGS[id] !== undefined;
}

/**
 * The relic as an object. The seed only tilts it a little, the way a thing is never set down
 * twice at quite the same angle; the drawing itself is always the same.
 */
export function relicObject(id: RelicId, seed = 0): string {
  const draw = RELIC_DRAWINGS[id];
  if (!draw) return '';
  let inner = drawn.get(id);
  if (inner === undefined) {
    inner = takeAhead(`relic:${id}`) ?? drawRelicInner(id)!;
    drawn.set(id, inner);
  }
  const tilt = seed ? ((hash(`${id}:${seed}`) % 1000) / 1000 - 0.5) * 9 : 0;
  return relicMarkup(inner, RELIC_DEFS[id].rarity, tilt, id);
}
