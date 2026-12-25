import { describe, expect, it } from 'vitest';
import { omenPlate } from '../src/art/plates';
import { marginNote } from '../src/art/plates/frame';
import { rand } from '../src/art/rough';
import { MAGUS, stageBack } from '../src/art/workshops';
import type { OmenId } from '../src/game/types';
import { PLATE_NOTES } from '../src/lore';

type Pt = { x: number; y: number };
const nums = (d: string) => (d.match(/-?\d*\.?\d+/g) ?? []).map(Number);

/** A path's pieces, each from its first point to its last. */
function subpaths(d: string): { start: Pt; end: Pt }[] {
  return d
    .split('M')
    .filter(Boolean)
    .map((piece) => {
      const n = nums(piece);
      return { start: { x: n[0], y: n[1] }, end: { x: n[n.length - 2], y: n[n.length - 1] } };
    });
}

// Engraving a whole plate takes a moment: more than vitest's 5 s default on a slow CI runner.
describe('K252: the Ninth Seal\'s seven broken spheres are open where the ladder goes through', { timeout: 60_000 }, () => {
  const svg = omenPlate('ninth-seal')!;
  // The ladder's foot and lean, as the plate sets them: how far a point lies across the ladder from its middle.
  const LEAN = (10 * Math.PI) / 180;
  const across = (p: Pt) => (p.x - 95.5) * Math.cos(LEAN) + (p.y - 198.2) * Math.sin(LEAN);
  /** Just outside a rail: the ladder's half-width at its foot, and a little more. */
  const RAIL = 5 + 0.6;

  it('breaks each broken sphere\'s rule, and its hairline, at the rails', () => {
    const m = svg.match(/<path d="([^"]+)"[^>]*stroke-width="0\.62"[^>]*\/><path d="([^"]+)"[^>]*stroke-width="0\.22"/);
    expect(m).not.toBeNull();
    const rules = subpaths(m![1]);
    const hairs = subpaths(m![2]);
    // Each sphere in two runs, one either side of the ladder: the Moon's has no hairline.
    expect(rules).toHaveLength(14);
    expect(hairs).toHaveLength(12);
    for (const runs of [rules, hairs]) {
      for (let k = 0; k < runs.length; k += 2) {
        const stop = across(runs[k].end);
        const resume = across(runs[k + 1].start);
        expect(Math.abs(Math.abs(stop) - RAIL), `run ${k} stops at a rail`).toBeLessThan(0.15);
        expect(Math.abs(Math.abs(resume) - RAIL), `run ${k + 1} starts at the other`).toBeLessThan(0.15);
        expect(Math.sign(stop)).toBe(-Math.sign(resume));
      }
    }
  });

  it('leaves the firmament\'s ring, whose seal is whole, unbroken', () => {
    const m = svg.match(/<path d="([^"]+)"[^>]*stroke-width="1\.2"[^>]*\/><path d="([^"]+)"[^>]*stroke-width="0\.3"/);
    expect(m).not.toBeNull();
    expect(subpaths(m![1])).toHaveLength(1);
    expect(subpaths(m![2])).toHaveLength(1);
  });
});

/**
 * Where Chromium sets each struck span of the plates' notes, in Caveat 400 at the notes' 7.4, from
 * the start of its row; and the row's whole width. Measured with getStartPositionOfChar,
 * getEndPositionOfChar and getComputedTextLength in the game's own copy of the font.
 */
const SET: Partial<Record<OmenId, { width: number; struck: [number, number][] }>> = {
  'empty-hand': { width: 61.11, struck: [[25.84, 33.23]] },
  'waning': { width: 47.17, struck: [[0, 8.59]] },
  'erasure': { width: 70.5, struck: [[0, 19.06]] },
  'closed-eye': { width: 68.89, struck: [[0, 19.02]] },
  'false-geometry': { width: 60.45, struck: [[0, 27.98]] },
  'extinguished': { width: 45.83, struck: [[0, 30.58]] },
  'black-sun': { width: 89.46, struck: [[0, 25.58]] },
  'vanishing': { width: 55.09, struck: [[0, 13.73]] },
  'ninth-seal': { width: 63.52, struck: [[0, 20.59]] },
  'unchanging': { width: 57.31, struck: [[0, 26.5]] },
  'eclipse': { width: 67.23, struck: [[0, 14.78]] },
  'dissonance': { width: 57.14, struck: [[0, 13.97]] },
  'alchemists-folly': { width: 85.67, struck: [[0, 41.62]] },
  'borrowed-shelf': { width: 26.77, struck: [[0, 12.19]] },
};

/** A note's strikes against the words they strike: each should start a pen's overhang before its word and end one after. */
function strikesOff(note: string, id: OmenId): number[] {
  const text = note.match(/<text x="([\d.-]+)" y="[\d.-]+" text-anchor="(start|middle|end)">/);
  const strikes = note.match(/<path d="([^"]*)" fill="none"/);
  expect(text, id).not.toBeNull();
  expect(strikes, id).not.toBeNull();
  const x = Number(text![1]);
  const anchor = text![2];
  const set = SET[id]!;
  const left = anchor === 'start' ? x : anchor === 'end' ? x - set.width : x - set.width / 2;
  const segs = [...strikes![1].matchAll(/M([\d.-]+) [\d.-]+Q[\d.-]+ [\d.-]+ ([\d.-]+) [\d.-]+/g)].map((m) => [Number(m[1]), Number(m[2])]);
  expect(segs, id).toHaveLength(set.struck.length);
  return segs.flatMap(([x0, x1], i) => [x0 - (left + set.struck[i][0] - 1), x1 - (left + set.struck[i][1] + 1)]);
}

describe('K253: a struck word in a margin note carries the strike, and only it does', { timeout: 60_000 }, () => {
  const struck = (Object.keys(PLATE_NOTES) as OmenId[]).filter((id) => PLATE_NOTES[id]!.includes('~~'));

  it('has the browser\'s measure of every struck note', () => {
    expect(struck.sort()).toEqual((Object.keys(SET) as OmenId[]).sort());
  });

  it('strikes each plate\'s correction from just before its first letter to just past its last', () => {
    for (const id of struck) {
      const note = omenPlate(id)!.match(/<g class="plate-note"[\s\S]*?<\/g>/)![0];
      for (const off of strikesOff(note, id)) expect(Math.abs(off), id).toBeLessThan(0.8);
    }
  });

  it('lays the strike on its words whichever way the note is anchored', () => {
    // Letter by letter, the font's kerning is left out: over a whole row it comes to under a unit, so the
    // strike still overhangs both ends of its words, and never reaches the next.
    for (const id of struck) {
      for (const anchor of ['start', 'middle', 'end'] as const) {
        const note = marginNote(PLATE_NOTES[id]!, 100, 20, rand(7), { anchor, rotate: 0 });
        for (const off of strikesOff(note, id)) expect(Math.abs(off), `${id} @${anchor}`).toBeLessThan(1);
      }
    }
  });
});

describe('K254: the Unchanging\'s gardener waters with a stream that never lands', { timeout: 60_000 }, () => {
  const svg = omenPlate('unchanging')!;
  // The urn stands at x 119 on the walk, its roses heaped on its lip: the top rose's crown is at y 190.8.
  const URN = { x0: 110, x1: 128, top: 190.8 };

  it('stops the stream in the air above the roses', () => {
    const bands = [...svg.matchAll(/<path d="([^"]+)" fill="#[0-9a-f]{6}" stroke="[^"]+" stroke-width="0\.34" stroke-linejoin="round"/g)].map((m) => {
      const n = nums(m[1]);
      const xs = n.filter((_, i) => i % 2 === 0);
      const ys = n.filter((_, i) => i % 2 === 1);
      return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    });
    // The gardener's is the stream that runs from his can, beside the urn; the fountain's stand far off in the basin.
    const stream = bands.filter((b) => b.x1 > URN.x1 && b.x0 < URN.x1 && b.y0 > 170);
    expect(stream).toHaveLength(1);
    expect(stream[0].y1).toBeLessThan(URN.top - 0.5);
  });

  it('throws up no splash at the urn: only the fountain\'s jets land', () => {
    const rings = [...svg.matchAll(/M([\d.-]+) ([\d.-]+)a([\d.]+) [\d.]+ 0 1 0 [\d.]+ 0(?!a)/g)].map((m) => ({ x: Number(m[1]) + Number(m[3]), y: Number(m[2]) }));
    expect(rings.length).toBeGreaterThan(0);
    for (const c of rings) expect(c.x > URN.x0 && c.x < URN.x1 && c.y > URN.top - 6 && c.y < URN.top + 8, `a splash at ${c.x}, ${c.y}`).toBe(false);
  });
});

// The rooms' layout as written: Vitest hands a stylesheet import over empty, and the project carries no Node types.
const { readFileSync } = await import('node:fs' as string);
const css: string = readFileSync(new URL('../src/workshops.css', import.meta.url), 'utf8');
/** A room's staged rule for a selector (the narrow window's stand dresses the same selectors earlier). */
function staged(selector: string): string {
  const wide = css.slice(css.indexOf('@media (min-width: 1061px)'));
  const at = wide.indexOf(`${selector} {`);
  expect(at, selector).toBeGreaterThan(-1);
  return wide.slice(at, wide.indexOf('}', at));
}
const px = (rule: string, prop: string) => Number(rule.match(new RegExp(`[{;\\s]${prop}:\\s*(-?[\\d.]+)px`))?.[1]);

type Box = { x0: number; y0: number; x1: number; y1: number };
const meets = (a: Box, b: Box) => Math.min(a.x1, b.x1) > Math.max(a.x0, b.x0) && Math.min(a.y1, b.y1) > Math.max(a.y0, b.y0);
/** The box round a local box carried by a translation and a turn. */
function carried(local: Box, tx: number, ty: number, deg: number): Box {
  const a = (deg * Math.PI) / 180;
  const pts = [[local.x0, local.y0], [local.x1, local.y0], [local.x0, local.y1], [local.x1, local.y1]].map(([x, y]) => ({ x: tx + x * Math.cos(a) - y * Math.sin(a), y: ty + x * Math.sin(a) + y * Math.cos(a) }));
  return { x0: Math.min(...pts.map((p) => p.x)), y0: Math.min(...pts.map((p) => p.y)), x1: Math.max(...pts.map((p) => p.x)), y1: Math.max(...pts.map((p) => p.y)) };
}
function oddOf(svg: string): string {
  const start = svg.indexOf('<g class="stage-odd">');
  let depth = 0;
  for (const m of svg.slice(start).matchAll(/<g[\s>]|<\/g>/g)) {
    depth += m[0] === '</g>' ? -1 : 1;
    if (depth === 0) return svg.slice(start, start + m.index! + 4);
  }
  return '';
}

describe('K255: each room\'s oddity stands where no card or key of the stand comes', () => {
  it('stands the Magus\'s boots between the cabinet and the ticket, over the crank', () => {
    const odd = oddOf(stageBack('automaton'));
    const boots = [...odd.matchAll(/<g transform="translate\(([\d.-]+) ([\d.-]+)\) rotate\(([\d.-]+)\)">/g)].map((m) =>
      // A boot, heel at its origin: the pull tab back past the heel and up, the toe forward.
      carried({ x0: -4, y0: -49, x1: 41, y1: 0 }, Number(m[1]), Number(m[2]), Number(m[3])),
    );
    expect(boots).toHaveLength(2);
    const ticket = staged('.den[data-theme="automaton"] .ware-detail');
    const left = px(ticket, 'left');
    const top = px(ticket, 'top');
    const width = px(ticket, 'width');
    const turn = (Number(ticket.match(/rotate:\s*([\d.-]+)deg/)?.[1]) * Math.PI) / 180;
    const crank = staged('.den[data-theme="automaton"] .key.restock-key');
    for (const boot of boots) {
      expect(boot.x0, 'clear of the cabinet').toBeGreaterThan(MAGUS.x + MAGUS.w + 3);
      // The ticket hangs from the middle of its head, turned: its left edge comes in a little as it falls.
      const edge = left + width / 2 - (width / 2) * Math.cos(turn) - (boot.y1 - top) * Math.sin(turn);
      expect(boot.x1, 'clear of the ticket, however long it grows').toBeLessThan(edge - 6);
      // The crank's handle stands up out of its key a little way: the boots are well above it.
      expect(boot.y1, 'clear of the crank').toBeLessThan(px(crank, 'top') - 20);
      expect(boot.x0, 'over the crank').toBeGreaterThan(px(crank, 'left'));
    }
  });

  it('puts the Grimoire\'s hare where neither the extra relic nor the trays are set out, nor any entry', () => {
    const odd = oddOf(stageBack('grimoire'));
    const turn = odd.match(/<g transform="matrix\(-1 0 0 1 ([\d.-]+) 0\)">/);
    const mirror = turn ? Number(turn[1]) : null;
    const page = (b: Box): Box => (mirror === null ? b : { x0: mirror - b.x1, y0: b.y0, x1: mirror - b.x0, y1: b.y1 });
    const hare = odd.match(/<g transform="translate\(([\d.-]+) ([\d.-]+)\)">/)!;
    const coin = odd.match(/<g transform="translate\(([\d.-]+) ([\d.-]+)\) rotate/)!;
    const stem = odd.match(/<path d="M([\d.]+) ([\d.]+)((?: C[\d. -]+)+)/)!;
    const ends = [...stem[3].matchAll(/C[\d.-]+ [\d.-]+ [\d.-]+ [\d.-]+ ([\d.-]+) /g)].map((m) => Number(m[1]));
    const [hx, hy, cx, cy, sx, sy] = [hare[1], hare[2], coin[1], coin[2], stem[1], stem[2]].map(Number);
    const parts = [
      page({ x0: hx - 41, y0: hy - 129, x1: hx + 49, y1: hy + 2 }),
      page({ x0: cx - 24, y0: cy - 24, x1: cx + 24, y1: cy + 24 }),
      // The vine, its waves and the curls at its ends, which turn in over it.
      page({ x0: sx - 2, y0: sy - 17, x1: Math.max(...ends) + 2, y1: sy + 5 }),
    ];
    const wares = staged('.den[data-theme="grimoire"] .wares');
    const bonus = staged('.den[data-theme="grimoire"] .den-bonus');
    const relics = staged('.den[data-theme="grimoire"] .den-relics');
    const detail = staged('.den[data-theme="grimoire"] .ware-detail');
    const trader = staged('.den[data-theme="grimoire"] .trader');
    const slots: [string, Box][] = [
      ['the price list', { x0: px(wares, 'left'), y0: px(wares, 'top'), x1: px(wares, 'left') + px(wares, 'width'), y1: 560 }],
      // The extra relic is set out under the list, and the trays stand on the leaf's foot above the till.
      ['the extra relic and the trays', { x0: px(bonus, 'left'), y0: px(bonus, 'top'), x1: px(bonus, 'left') + px(bonus, 'width'), y1: 900 - px(relics, 'bottom') }],
      ['the folio', { x0: 772 - 7, y0: 66 - 7, x1: 1010 + 7, y1: 304 + 7 }],
      ['the entry', { x0: px(detail, 'left'), y0: px(detail, 'top'), x1: px(detail, 'left') + px(detail, 'width'), y1: 818 }],
      ['him', { x0: px(trader, 'left'), y0: px(trader, 'top'), x1: px(trader, 'left') + px(trader, 'width'), y1: px(trader, 'top') + px(trader, 'height') }],
    ];
    for (const part of parts) for (const [name, slot] of slots) expect(meets(part, slot), `the drollery meets ${name}`).toBe(false);
  });
});
