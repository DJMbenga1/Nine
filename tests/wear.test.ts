import { describe, expect, it } from 'vitest';
import { ASH_MAX, NOTE_MAX, WEAR_FULL, boardWear, denWear, frameWear, wearOf } from '../src/art/wear';
import { BOARD_IDS, boardOf } from '../src/game/board';

const CLEAN = /NaN|undefined|Infinity|null/;
const count = (html: string, pattern: RegExp) => (html.match(pattern) ?? []).length;

describe('wear', () => {
  it('measures completed Measures: worn through the first nine, ash beyond them, both capped', () => {
    expect(wearOf(0)).toEqual({ done: 0, worn: 0, ash: 0 });
    expect(wearOf(4).worn).toBe(0.5);
    expect(wearOf(WEAR_FULL)).toEqual({ done: WEAR_FULL, worn: 1, ash: 0 });
    expect(wearOf(WEAR_FULL + 3)).toEqual({ done: WEAR_FULL + 3, worn: 1, ash: 3 });
    expect(wearOf(200).ash).toBe(ASH_MAX);
    expect(wearOf(-3)).toEqual({ done: 0, worn: 0, ash: 0 });
    expect(wearOf(Number.NaN).done).toBe(0);
  });

  it('leaves a new board untouched', () => {
    const geometry = boardOf('classic');
    expect(boardWear(geometry, 21, 0)).toBe('');
    expect(frameWear(21, 0)).toBe('');
    expect(denWear(21, 0)).not.toMatch(/class="den-note"|<path|<circle/);
  });

  it('only ever adds: each Measure\'s marks follow the last, and an Attempt keeps its own', () => {
    for (const id of BOARD_IDS) {
      const geometry = boardOf(id);
      let previous = '';
      for (let done = 0; done <= WEAR_FULL + ASH_MAX + 2; done++) {
        const now = boardWear(geometry, 7, done);
        expect(now.startsWith(previous), `${id} at ${done}`).toBe(true);
        expect(now).not.toMatch(CLEAN);
        expect(boardWear(geometry, 7, done)).toBe(now);
        previous = now;
      }
      expect(boardWear(geometry, 7, 6)).not.toBe(boardWear(geometry, 8, 6));
    }
  });

  it('scuffs the face through the first nine and lays ash only beyond them', () => {
    const geometry = boardOf('classic');
    const ninth = boardWear(geometry, 3, WEAR_FULL);
    expect(count(ninth, /class="scuff"/g)).toBe(WEAR_FULL * 3);
    expect(ninth).not.toMatch(/ash-/);
    const beyond = boardWear(geometry, 3, WEAR_FULL + 6);
    expect(count(beyond, /class="scuff"/g)).toBe(WEAR_FULL * 3);
    expect(count(beyond, /class="ash-(mark|smear)/g)).toBeGreaterThan(3);
    expect(boardWear(geometry, 3, 100)).toBe(boardWear(geometry, 3, WEAR_FULL + ASH_MAX));
  });

  it('keeps ash clear of every point', () => {
    for (const id of BOARD_IDS) {
      const geometry = boardOf(id);
      const html = boardWear(geometry, 11, WEAR_FULL + ASH_MAX);
      const starts = [...html.matchAll(/class="ash-[^"]*" d="M([\d.-]+) ([\d.-]+)/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]) }));
      for (const at of starts) {
        const nearest = Math.min(...geometry.points.map((point) => Math.hypot(point.x - at.x, point.y - at.y)));
        expect(nearest, `${id}`).toBeGreaterThan(2.5);
      }
    }
  });

  it('scratches one tally mark per completed Measure into the frame, in ash past the Ninth', () => {
    expect(count(frameWear(5, 4), /class="scratch/g)).toBe(4);
    expect(count(frameWear(5, 9), /class="scratch ash/g)).toBe(0);
    expect(count(frameWear(5, 12), /class="scratch ash/g)).toBe(3);
    expect(count(frameWear(5, 2), /class="patina"/g)).toBe(0);
    expect(count(frameWear(5, WEAR_FULL), /class="patina"/g)).toBe(WEAR_FULL - 2);
    expect(frameWear(5, 30)).not.toMatch(CLEAN);
  });

  it('pins a note in the Workshop after every visit, in ash past the Ninth, until the wall is full', () => {
    expect(count(denWear(9, 1), /class="den-note"/g)).toBe(1);
    expect(count(denWear(9, WEAR_FULL), /class="den-note"/g)).toBe(WEAR_FULL);
    expect(count(denWear(9, 40), /class="den-note"/g)).toBe(NOTE_MAX);
    expect(denWear(9, WEAR_FULL)).not.toContain('#74677f');
    expect(denWear(9, WEAR_FULL + 2)).toContain('#74677f');
    expect(denWear(9, 30)).not.toMatch(CLEAN);
  });
});
