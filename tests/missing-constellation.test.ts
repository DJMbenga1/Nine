import { beforeEach, describe, expect, it, vi } from 'vitest';
import { astrolabeArt, celestialWall, chartArt, discArt, starMark, windowArt, windowSky } from '../src/art/skywork';
import { pieces, studyHands } from '../src/bellView';
import {
  FIRST_TURNS, RAYS, SKY, SKY_STONES, SKY_WAY, STARS, allLit, drawChart, emptyLine, filledLines, hangStars, layChart, newStars, noteStars,
  placeOfStar, resetSky, seeStars, skyFinds, touchStone,
} from '../src/constellation';
import { skyButton, skyNews, skyWords, turnedWords } from '../src/constellationView';
import { bestMark } from '../src/degrees';
import { catalog } from '../src/folios';
import { cabinetIds, foundBoards } from '../src/found';
import { boardOf, turnedRings } from '../src/game/board';
import { FORMATION_IDS, FORMATION_ROWS } from '../src/game/defs';

const KEY = 'ninefold-missing-constellation-v1';
const kept = new Map<string, string>();
beforeEach(() => {
  kept.clear();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) });
  resetSky(true);
});
const light = () => noteStars(FORMATION_IDS);
const solve = () => { light(); [5, 2, 3].forEach((n, ring) => { for (let i = 0; i < n; i++) touchStone(SKY_STONES[ring]); }); };

describe('the nine stars', () => {
  it('are the nine formations, three to a circle, in the order of the Ledger', () => {
    expect(SKY).toEqual(FORMATION_ROWS);
    expect(new Set(STARS.map(({ id }) => id))).toEqual(new Set(FORMATION_IDS));
  });

  it('light the first time a formation scores, once each, and are kept', () => {
    expect(noteStars(['simple', 'simple'])).toEqual(['simple']);
    expect(noteStars(['simple', 'exchange'])).toEqual(['exchange']);
    expect(newStars()).toBe(2);
    expect(skyNews()).toContain('two stars');
    seeStars();
    expect(skyNews()).toBe('');
    resetSky();
    expect(skyFinds().stars).toEqual(['simple', 'exchange']);
    expect(newStars()).toBe(0);
  });

  it('are named only once they are lit', () => {
    expect(windowSky()).not.toContain('sky-star');
    noteStars(['bridge']);
    expect(windowSky().match(/sky-star/g)).toHaveLength(1);
    expect(astrolabeArt('').match(/sky-star/g)).toHaveLength(1);
    expect(starMark('bridge')).toContain('six-pointed star, on the middle circle');
    expect(skyWords()).toBe('One star is brighter than the rest.');
  });
});

describe('the turning sky', () => {
  it('answers no stone until all nine are lit', () => {
    noteStars(FORMATION_IDS.slice(1));
    expect(touchStone('red')).toBeNull();
    expect(skyButton()).toBe('');
    light();
    expect(allLit()).toBe(true);
    expect(touchStone('prismatic')).toBeNull();
    expect(touchStone('red')).toMatchObject({ ring: 0, solved: false });
  });

  it('turns the same circle the same way as the board does', () => {
    SKY_STONES.forEach((_, ring) => {
      const turns = turnedRings([0, 0, 0], ring);
      expect(turns[ring]).toBe((SKY_WAY[ring] + 8) % 8);
    });
  });

  it('starts out of line, and has one answer in all 512, which any order of touches reaches', () => {
    expect(filledLines(FIRST_TURNS)).toEqual([]);
    const right: number[][] = [];
    const threes: number[][] = [];
    for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) for (let c = 0; c < 8; c++) {
      if (emptyLine([a, b, c])) threes.push([a, b, c]);
      if (emptyLine([a, b, c]) === 'south') right.push([a, b, c]);
    }
    expect(right).toEqual([[0, 0, 0]]);
    // Without the compass there would be four.
    expect(threes).toHaveLength(4);
    light();
    for (const color of ['green', 'red', 'blue', 'red', 'green', 'red', 'red', 'blue', 'green']) expect(touchStone(color)!.solved).toBe(false);
    const last = touchStone('red')!;
    expect(last.solved).toBe(true);
    expect(turnedWords(last)).toContain('To the south, nothing.');
    expect(touchStone('red')).toBeNull();
  });

  it('puts three alike on each line when it is right', () => {
    for (const place of [6, 0, 2]) expect(new Set(STARS.filter((star) => placeOfStar(star, [0, 0, 0]) === place).map(({ rays }) => rays)).size).toBe(1);
    expect(STARS.some((star) => placeOfStar(star, [0, 0, 0]) === 4)).toBe(false);
    expect(new Set(RAYS).size).toBe(3);
  });

  it('says which side is empty when the sky is whole but turned', () => {
    light();
    kept.set(KEY, JSON.stringify({ ...skyFinds(), turns: [1, 2, 2] }));
    resetSky();
    const turned = touchStone('red')!;
    expect(turned).toMatchObject({ solved: false, empty: 'west' });
    expect(turnedWords(turned)).toContain('The empty one is to the west. The compass still points south.');
  });
});

describe('the chart and the disc', () => {
  it('open the seventh board, and only in order', () => {
    light();
    expect(drawChart()).toBe(false);
    expect(layChart(0)).toBe(false);
    solve();
    expect(layChart(0)).toBe(false);
    expect(drawChart()).toBe(true);
    expect(pieces().map(({ id }) => id)).toContain('chart');
    expect([1, 2, 3].map(layChart)).toEqual([false, false, false]);
    expect(cabinetIds('').boards).toHaveLength(6);
    expect(layChart(4)).toBe(true);
    expect(cabinetIds('').boards.at(-1)).toBe('firmament');
    expect(cabinetIds('').devices).toHaveLength(6);
    resetSky();
    expect(foundBoards()).toEqual(['firmament']);
  });

  it('put The Firmament in the Codex and the Degrees', () => {
    const names = () => catalog([]).boards.entries.map(({ name }) => name);
    expect(names()).not.toContain('The Firmament');
    solve(); drawChart(); layChart(0);
    expect(names()).toContain('The Firmament');
    expect(bestMark({ marks: { 'firmament/astrolabe': 4 }, unlocked: 5 })).toBe(4);
  });

  it('draws the empty line where it says it is, and the board keeps the same four lines', () => {
    expect(chartArt()).toContain('The empty line points south.');
    expect(discArt()).toContain('The line at the bottom has no pins.');
    expect(boardOf('firmament').millNames.filter((name) => name.includes('meridian'))).toHaveLength(4);
  });
});

describe('the Celestial Study', () => {
  it('can be hung and taken down, but not before the board is found', () => {
    light();
    hangStars(true);
    expect(skyFinds().celestial).toBe(false);
    solve(); drawChart(); layChart(0);
    hangStars(true);
    expect(celestialWall()).toContain('<rect');
    hangStars(false);
    expect(celestialWall()).not.toContain('<rect');
  });
});

describe('what was saved', () => {
  it('reads nonsense as nothing', () => {
    for (const bad of ['{', '[]', '7', '{"stars":["tenth"],"turns":[9,0,0],"seen":-4}']) {
      kept.set(KEY, bad);
      resetSky();
      expect(skyFinds()).toMatchObject({ stars: [], turns: FIRST_TURNS, solved: false, opened: false });
    }
  });

  it('everything can be done from the keyboard', () => {
    expect(studyHands([])).not.toContain('data-act="sky"');
    light();
    expect(studyHands([])).toContain('data-act="sky"');
    expect(skyButton()).toContain('data-act="sky"');
    expect(windowArt('x')).toContain('role="img"');
  });
});
