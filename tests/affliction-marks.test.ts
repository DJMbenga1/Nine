import { describe, expect, it } from 'vitest';
import { alternationMark, bindingMark, discordMark, dormantMark, fractureMark, insulatedMark, lockMark, sealMark, sealedMark, severanceMark, stainedMark, unstableMark, vanishedMark } from '../src/art/afflictions';
import { afflictionMark, sealShape } from '../src/art/omens';
import { INK } from '../src/art/palette';
import { POINT_MARKS, SEAL_KINDS } from '../src/game/challenge';
import type { OrdinaryColor } from '../src/game/types';

const INKS = new Set<string>(Object.values(INK));
const COLORS: OrdinaryColor[] = ['red', 'blue', 'green'];

/** Every color a drawing names, from its fill and stroke styles. */
function colorsOf(svg: string): string[] {
  return [...svg.matchAll(/(?:fill|stroke):(#[0-9a-f]{6})/gi)].map((m) => m[1].toLowerCase());
}

const all = (): [string, string][] => [
  ['sealed', sealedMark(50, 50, 3)],
  ['vanished', vanishedMark(50, 50, 3)],
  ['dormant', dormantMark(50, 50, 3)],
  ['binding', bindingMark(50, 50, 3)],
  ['insulated', insulatedMark(50, 50, 3)],
  ['fracture', fractureMark(50, 50, {}, 3)],
  ['fracture cracked', fractureMark(50, 50, { cracked: true }, 3)],
  ['fracture cracked occupied', fractureMark(50, 50, { cracked: true, occupied: true }, 3)],
  ['fracture closed', fractureMark(50, 50, { cracked: true, closed: true }, 3)],
  ['unstable', unstableMark(50, 50, {}, 3)],
  ['unstable closed', unstableMark(50, 50, { closed: true }, 3)],
  ['unstable pending', unstableMark(50, 50, { pending: true }, 3)],
  ...COLORS.map((color): [string, string] => [`stained ${color}`, stainedMark(color, 50, 50, 3)]),
  ...COLORS.map((color): [string, string] => [`locked ${color}`, lockMark(color, 50, 50, 3)]),
  ...[0, 1, 2].map((steps): [string, string] => [`alternating ${steps}`, alternationMark(50, 50, steps, 3)]),
  ['severance', severanceMark(40, 50, 60, 50, 3)],
  ['discord', discordMark(40, 50, 60, 50, 3)],
  ...POINT_MARKS.map((kind): [string, string] => [kind, afflictionMark(kind, 50, 50, {}, 3)]),
  ['ash closed', afflictionMark('ash', 50, 50, { closed: true }, 3)],
  ['weir', afflictionMark('weir', 50, 50)],
  ['ratchet', afflictionMark('ratchet', 50, 50)],
  ...COLORS.map((color): [string, string] => [`fading ${color}`, afflictionMark('fading', 50, 50, { color }, 3)]),
  ...SEAL_KINDS.map((kind): [string, string] => [`seal ${kind}`, sealMark(kind, 50, 50, false, 3, sealShape(kind))]),
  ...SEAL_KINDS.map((kind): [string, string] => [`seal ${kind} open`, sealMark(kind, 50, 50, true, 3, sealShape(kind))]),
];

describe('the Afflictions as things done to the board', () => {
  it('draws every mark and state cleanly, each one different', () => {
    const marks = all();
    for (const [name, svg] of marks) {
      expect(svg, name).not.toMatch(/NaN|undefined|Infinity|null/);
      expect(svg, name).toMatch(/^<g class="aff /);
    }
    expect(new Set(marks.map(([, svg]) => svg)).size).toBe(marks.length);
  });

  it('keeps to the nine inks and the tenth, and keeps no ids that two copies could share', () => {
    for (const [name, svg] of all()) {
      for (const color of colorsOf(svg)) expect(INKS.has(color), `${name}: ${color}`).toBe(true);
      expect(svg, name).not.toMatch(/\bid="/);
    }
  });

  it('draws the same mark the same way every time, and a different seed a little differently', () => {
    expect(dormantMark(30, 40, 7)).toBe(dormantMark(30, 40, 7));
    expect(dormantMark(30, 40, 7)).not.toBe(dormantMark(30, 40, 8));
    expect(sealedMark(30, 40, 7)).not.toBe(sealedMark(30, 40, 8));
    for (const kind of ['vigil', 'ash', 'capstone'] as const) {
      const draw = (seed: number) => afflictionMark(kind, 30, 40, {}, seed);
      expect(draw(7)).toBe(draw(7));
      expect(draw(7)).not.toBe(draw(8));
    }
  });

  it('keeps the current pane and shows the next color in the lower bulb', () => {
    for (const [i, color] of COLORS.entries()) {
      const fading = afflictionMark('fading', 50, 50, { color }, 3);
      expect(fading).toContain(stainedMark(color, 0, 0, 3));
      expect([...fading.matchAll(/data-tint="(\w+)"/g)].map(m => m[1])).toEqual([color, COLORS[(i + 1) % COLORS.length]]);
    }
  });

  it('marks a color by its ink and its shape, so no mark depends on telling the colors apart', () => {
    for (const color of COLORS) {
      const glass = stainedMark(color, 50, 50, 1);
      const lock = lockMark(color, 50, 50, 1);
      const tint = { red: INK.oxblood, blue: INK.lapis, green: INK.verdigris }[color];
      expect(glass).toContain(tint);
      expect(lock).toContain(tint);
    }
    // Round, chamfered square, hexagon: the red pane is cut with arcs, the others with straight sides.
    expect(stainedMark('red', 50, 50, 1)).toMatch(/a5\.75 5\.75/);
    expect(stainedMark('blue', 50, 50, 1)).not.toMatch(/a5\.75 5\.75/);
    // The dial's ring takes the shape and ink of the color asked for now.
    expect(alternationMark(50, 50, 0, 1)).toContain('now-red');
    expect(alternationMark(50, 50, 1, 1)).toContain('now-blue');
    expect(alternationMark(50, 50, 2, 1)).toContain('now-green');
  });

  it('keeps the color Seals in their wax and the others in lead', () => {
    expect(sealMark('crimson', 50, 50, false, 1, sealShape('crimson'))).toContain(INK.oxblood);
    expect(sealMark('azure', 50, 50, false, 1, sealShape('azure'))).toContain(INK.lapis);
    expect(sealMark('jade', 50, 50, false, 1, sealShape('jade'))).toContain(INK.verdigris);
    for (const kind of ['harmonic', 'royal', 'ancient', 'celestial', 'resonant', 'pilgrim', 'sacrificial'] as const) {
      expect(sealMark(kind, 50, 50, false, 1, sealShape(kind))).toContain(INK.ash);
    }
  });
});
