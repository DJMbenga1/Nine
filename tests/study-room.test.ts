import { describe, expect, it } from 'vitest';
import { roomShelf, roomWall, roomWindow } from '../src/art/studyroom';
import { deskBlotter, deskTop, notebook } from '../src/art/studydesk';
import { studyScene } from '../src/art/study';
import { INK } from '../src/art/palette';
import { rand } from '../src/art/rough';

const toys = (svg: string) => [...svg.matchAll(/data-toy="([a-z]+)"/g)].map((m) => m[1]);

describe('the study, lived in', () => {
  const room = studyScene('astrolabe', 7);

  it('still offers every thing on the shelf, the sill and the desk to the hand', () => {
    const kinds = toys(room);
    expect(kinds.filter((kind) => kind === 'book')).toHaveLength(8);
    for (const kind of ['jar', 'hourglass', 'candle', 'armillary', 'window']) expect(kinds, kind).toContain(kind);
    expect(room).toContain('class="sky-fx"');
    expect(room).not.toMatch(/NaN|undefined|Infinity/);
  });

  it('is drawn the same way every time for the same device and seed, with ids of its own each time', () => {
    const plain = (svg: string) => svg.replace(/(id="|url\(#|href="#)[^")]+/g, '$1');
    expect(plain(studyScene('astrolabe', 7))).toBe(plain(room));
  });

  it('paints the room itself in the nine inks, with no ash in it', () => {
    const allowed = new Set<string>(Object.values(INK).filter((color) => color !== INK.ash));
    for (const part of [roomWall, roomShelf, roomWindow, deskTop, deskBlotter, notebook]) {
      for (const color of part(rand(5)).match(/#[0-9a-f]{6}/gi) ?? []) expect(allowed.has(color.toLowerCase()), `${part.name} ${color}`).toBe(true);
    }
  });

  it('writes no words on the wall or in the notebook for the eye to stumble on', () => {
    for (const part of [roomWall, roomShelf, roomWindow, notebook]) expect(part(rand(5)), part.name).not.toContain('<text');
  });

  it('stays within the weight a title screen can carry, whatever device stands on the desk', () => {
    for (const device of ['astrolabe', 'carillon', 'balance', 'automaton', 'prism', 'reckoner'] as const) {
      expect(studyScene(device, 7).length, device).toBeLessThan(400_000);
    }
  });
});
