import { describe, expect, it } from 'vitest';
import { wordmark } from '../src/art/lettering';
import { STUDY_STONES, boardPoint, meteor, plateArt, plateJewel, standingMills, studyMills, studyScene } from '../src/art/study';
import { INSTRUMENT_IDS } from '../src/game/instruments';
import { DOOR } from '../src/fourthBell';
import { JAR_SHAKES, moveStudyStone, nearestPoint, resetStudy, shakeStoneJar, studyLayout, studyLit } from '../src/study-toys';

describe('the study and its title', () => {
  it('sets the chosen device on the table, with every coordinate a number', () => {
    for (const id of INSTRUMENT_IDS) {
      const svg = studyScene(id);
      expect(svg).toContain(`inst-${id}`);
      expect(svg).not.toMatch(/NaN|undefined|Infinity/);
    }
  });

  it('gives each plate a jewel told by its shape, not its color alone', () => {
    const outline = (svg: string) => svg.match(/<path d="([^"]+)" fill="#(?:8e2c22|24466f|2f6b57)"/)?.[1];
    const shapes = (['red', 'blue', 'green'] as const).map((color) => outline(plateJewel(color, 1)));
    expect(shapes.every(Boolean)).toBe(true);
    expect(new Set(shapes).size).toBe(3);
  });

  it('draws the plates and the title lettering cleanly', () => {
    for (const tone of ['night', 'garnet', 'forest'] as const) expect(plateArt(180, 62, tone, 3, true)).not.toMatch(/NaN|undefined/);
    const title = wordmark('NINEFOLD', 9, 'wordmark', true);
    expect(title).toContain('aria-label="Ninefold"');
    expect(title.match(/class="letter"/g)).toHaveLength(8);
    expect(title).not.toMatch(/NaN|undefined/);
  });
});

describe('the study answers the hand', () => {
  it('draws each stone left on the old board as a piece that can be taken up, at its point', () => {
    const svg = studyScene('astrolabe', 7, [[2, 'red'], [13, 'blue']]);
    expect(svg).toContain('data-toy="stone" data-at="2" data-color="red"');
    expect(svg).toContain('data-toy="stone" data-at="13" data-color="blue"');
    expect(svg.match(/class="study-stone"/g)).toHaveLength(2);
    for (const toy of ['window', 'candle', 'board', 'book', 'hourglass', 'armillary', 'jar']) expect(svg).toContain(`data-toy="${toy}"`);
    expect(svg.match(/data-toy="book"/g)).toHaveLength(8);
    expect(svg).toContain('class="sky-fx"');
    expect(svg).toContain('class="flame-gust"');
  });

  it('finds the point a stone is let go over, and none far from the board', () => {
    for (let i = 0; i < 24; i++) {
      const p = boardPoint(i);
      expect(nearestPoint({ x: p.x + 6, y: p.y - 4 })).toBe(i);
    }
    expect(nearestPoint({ x: 200, y: 300 })).toBeNull();
  });

  it('moves a stone only to a free point, and tells which mills the move made', () => {
    resetStudy();
    expect(standingMills(studyLayout())).toEqual([]);
    expect(moveStudyStone(20, 1)).toBeNull(); // taken
    expect(moveStudyStone(5, 6)).toBeNull(); // no stone there
    expect(moveStudyStone(20, 20)).toBeNull();
    expect(moveStudyStone(20, 2)).toEqual([0]); // the reds across the top: mill 0
    expect(standingMills(studyLayout())).toEqual([0]);
    expect(moveStudyStone(2, 3)).toEqual([]); // and broken again
    expect(standingMills(studyLayout())).toEqual([]);
    resetStudy();
    expect(studyLayout()).toEqual([...STUDY_STONES]);
    expect(studyLit()).toBe(false);
  });

  it('breaks the jar at the fiftieth shake, and gives six stones with no green one', () => {
    // As the room is found, and with the door's figure begun.
    for (const moves of [[], [[1, 7], [9, 2], [12, 3]]]) {
      resetStudy();
      for (const [from, to] of moves) moveStudyStone(from, to);
      const before = studyLayout();
      for (let i = 1; i < JAR_SHAKES; i++) expect(shakeStoneJar()).toBeNull();
      expect(studyLayout()).toEqual(before);
      const spilled = shakeStoneJar()!;
      expect(spilled.map(([, color]) => color).sort()).toEqual(['blue', 'blue', 'blue', 'red', 'red', 'red']);
      expect(studyLayout()).toHaveLength(before.length + 6);
      expect(standingMills(studyLayout())).toEqual([]);
      const door = DOOR.flatMap(({ points }) => points);
      expect(spilled.filter(([point]) => door.includes(point))).toEqual([]);
      expect(shakeStoneJar()).toBeNull();
      expect(studyLayout()).toHaveLength(before.length + 6);
    }
    resetStudy();
  });

  it('lights a standing mill along its groove, and a falling star crosses the window cleanly', () => {
    const lit = studyMills([0, 14], [14]);
    expect(lit.match(/class="study-mill/g)).toHaveLength(2);
    expect(lit.match(/study-mill fresh/g)).toHaveLength(1);
    expect(lit).not.toMatch(/NaN|undefined/);
    const star = meteor({ x: 1300, y: 90 }, { x: 1180, y: 160 });
    expect(star.match(/data-dash="/g)).toHaveLength(3);
    expect(star).not.toMatch(/NaN|undefined/);
  });

  it('keeps a light behind each letter of the sign, for when it is lit', () => {
    expect(wordmark('NINEFOLD', 9, 'wordmark', true).match(/class="wr-halo"/g)).toHaveLength(8);
    expect(wordmark('NINEFOLD', 9, 'wordmark', false)).not.toContain('wr-halo');
  });
});
