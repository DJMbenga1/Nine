import type { InstrumentId } from '../../game/types';
import { hash } from '../rough';
import { takeAhead } from '../ahead';
import { draw as astrolabe } from './astrolabe';
import { draw as automaton } from './automaton';
import { draw as balance } from './balance';
import { draw as carillon } from './carillon';
import { draw as prism } from './prism';
import { draw as reckoner } from './reckoner';
import { draw as scribe } from './scribe';
import { deviceMarkup, drawDevice, type DeviceDraw } from './kit';

const DEVICES: Record<InstrumentId, DeviceDraw | null> = { astrolabe, carillon, balance, automaton, prism, reckoner, scribe };
const drawn = new Map<InstrumentId, string>();

/** The drawing inside a device, from its own seed: the same every time. Null for one not drawn yet. */
export function drawDeviceInner(id: InstrumentId): string | null {
  const draw = DEVICES[id];
  return draw ? drawDevice(draw, hash(`device:${id}`)) : null;
}

export function hasDevice(id: InstrumentId): boolean {
  return DEVICES[id] !== null;
}

/** The device as the instrument it is, in the new look. Its drawing is the same every time. */
export function deviceArt(id: InstrumentId, className = 'instrument-art'): string {
  const draw = DEVICES[id];
  if (!draw) return '';
  let inner = drawn.get(id);
  if (inner === undefined) {
    inner = takeAhead(`device:${id}`) ?? drawDevice(draw, hash(`device:${id}`));
    drawn.set(id, inner);
  }
  return deviceMarkup(inner, id, className);
}
