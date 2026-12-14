import { describe, expect, it } from 'vitest';
import { INK } from '../src/art/palette';
import { HAND_INK, PIGMENT, PRINT, leaf } from '../src/art/plates/frame';
import { PLATES, omenPlate } from '../src/art/plates';
import { fetchPlates, platesArrived, readyPlate } from '../src/art/plates/shelf';
import { OMEN_DEFS, OMEN_IDS } from '../src/game/omens';
import type { OmenId } from '../src/game/types';
import { PLATE_NOTES } from '../src/lore';

/** The leaf's own paper, its plate-mark, the mark's highlight, its edge and its foxing. */
const PAPER = ['#efe5ca', '#e9ddbf', '#f8f1de', '#b9a274', '#a9824f'];
const INKS = new Set([...Object.values(INK), ...Object.values(PIGMENT), PRINT, HAND_INK, ...PAPER].map((c) => c.toLowerCase()));
/** The papers a wash can be laid on. */
const GROUNDS = [INK.bone, ...PAPER.slice(0, 3)];

const drawn = OMEN_IDS.filter((id) => PLATES[id] !== null);

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** A color that is not an ink must be the plate's accent laid thinly on paper: a wash, mixed flat. */
function isWash(hex: string, accent: string): boolean {
  const c = rgb(hex);
  const a = rgb(accent);
  return GROUNDS.some((ground) => {
    const g = rgb(ground);
    const span = a.map((v, i) => v - g[i]);
    const i = span.reduce((best, v, j) => (Math.abs(v) > Math.abs(span[best]) ? j : best), 0);
    if (span[i] === 0) return false;
    const k = (c[i] - g[i]) / span[i];
    return k >= 0 && k <= 1 && c.every((v, j) => Math.abs(v - (g[j] + span[j] * k)) <= 2);
  });
}

// Engraving every plate, twice in one test, takes seconds: more than vitest's 5 s default on a slow CI runner.
describe('the Omen plates', { timeout: 60_000 }, () => {
  it('engraves a plate for every Omen, each with a note in its margin', () => {
    expect(drawn).toEqual([...OMEN_IDS]);
    for (const id of OMEN_IDS) expect(PLATE_NOTES[id], id).toBeTruthy();
  });

  it('prints each plate on its leaf, labelled for a reader who cannot see it', () => {
    for (const id of drawn) {
      const svg = omenPlate(id)!;
      expect(svg.startsWith('<svg class="omen-plate" viewBox="0 0 200 262" role="img"'), id).toBe(true);
      expect(svg, id).toContain(`aria-label="Plate: ${OMEN_DEFS[id].motif.replace(/&/g, '&amp;')}"`);
      expect(svg, id).toContain(`Pl. `);
      if (PLATE_NOTES[id]) expect(svg, id).toContain('class="plate-note"');
    }
  });

  it('draws in the inks and the accent, never a gradient, a filter or a borrowed picture', () => {
    for (const id of drawn) {
      const svg = omenPlate(id)!;
      expect(svg, id).not.toMatch(/NaN|undefined|Infinity|§/);
      expect(svg, id).not.toMatch(/gradient|<filter|filter=|<image|<foreignObject|<script|\son[a-z]+=/i);
      const accent = PIGMENT[PLATES[id]!.accent];
      const stray = [...new Set((svg.match(/#[0-9a-f]{6}\b/gi) ?? []).map((c) => c.toLowerCase()))].filter((c) => !INKS.has(c) && !isWash(c, accent));
      expect(stray, id).toEqual([]);
    }
  });

  it('points every reference at something on its own leaf', () => {
    for (const id of drawn) {
      const svg = omenPlate(id)!;
      const ids = new Set([...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
      const refs = [...svg.matchAll(/url\(#([^)]+)\)|href="#([^"]+)"/g)].map((m) => m[1] ?? m[2]);
      for (const ref of refs) expect(ids.has(ref), `${id} refers to #${ref}`).toBe(true);
    }
  });

  it('gives every copy on the page ids of its own', () => {
    for (const id of drawn.slice(0, 4)) {
      const own = (svg: string) => new Set([...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
      const a = own(omenPlate(id)!);
      const b = own(omenPlate(id, 'omen-plate small')!);
      expect(a.size, id).toBeGreaterThan(0);
      for (const one of a) expect(b.has(one), `${id} repeats #${one}`).toBe(false);
    }
  });

  it('stays light enough to engrave between two moments of play', () => {
    for (const id of drawn) expect(omenPlate(id)!.length, id).toBeLessThan(160_000);
  });

  it('engraves the same plate every time', () => {
    for (const id of drawn) {
      const def = PLATES[id]!;
      const no = OMEN_IDS.indexOf(id) + 1;
      expect(leaf(def, no, PLATE_NOTES[id], id), id).toBe(leaf(def, no, PLATE_NOTES[id], id));
    }
  });
});

describe('the plates on the shelf', () => {
  it('arrives after the game has started, and then has every plate ready', async () => {
    const id: OmenId = 'black-sun';
    expect(platesArrived()).toBe(false);
    expect(readyPlate(id)).toBeNull();
    await fetchPlates([id]);
    expect(platesArrived()).toBe(true);
    const svg = readyPlate(id, 'omen-plate small');
    expect(svg?.startsWith('<svg class="omen-plate small"')).toBe(true);
    expect(svg).toContain(`aria-label="Plate: ${OMEN_DEFS[id].motif}"`);
  });
});
