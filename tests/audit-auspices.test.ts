import { describe, expect, it } from 'vitest';
import { AUSPICE_CONFIG, drawAuspices } from '../src/game/auspices';
import { BOARD_IDS, boardOf, completeMillIds } from '../src/game/board';
import type { BoardGeometry } from '../src/game/boards';
import { affectedPoints, clearMeasure, closedPoints, drawSchedule, lineAccepts, suppressionFor } from '../src/game/challenge';
import { ORDINARY_COLORS } from '../src/game/color';
import { AUSPICE_DEFS } from '../src/game/defs';
import { challengeFor, chooseLiving, createRun, leaveShop, placeStone, restartRound, setSchedule, setTarget } from '../src/game/game';
import type { Auspice, BoardId, EngravingId, GameState, MeasureChallenge } from '../src/game/types';
import { asOrdinary, stone } from './helpers';

// The sources as written: the project carries no Node types.
const { readFileSync } = await import('node:fs' as string);
const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const classic = boardOf('classic');
const bare = (geometry: BoardGeometry): EngravingId[][] => geometry.points.map(() => []);
const planned = (round: number) => (round > 9 ? AUSPICE_CONFIG.endless : AUSPICE_CONFIG.counts[round - 1]);

/** The Measure as play draws it: the Attempt's own challenge and the Omens' rules. */
function draw(board: BoardId, seed: number, round: number, engravings?: EngravingId[][]) {
  const geometry = boardOf(board);
  const measure = challengeFor(setSchedule(createRun(seed, { board }), drawSchedule(seed).schedule), round);
  const rules = suppressionFor(measure);
  const auspices = drawAuspices({ seed, round, geometry, measure, engravings: engravings ?? bare(geometry), fixed: rules.fixed, division: rules.division });
  return { geometry, measure, auspices };
}

/** Every board, a spread of seeds, Measures I to XII. */
const samples = BOARD_IDS.flatMap((board) => Array.from({ length: 30 }, (_, i) => i + 1).flatMap((seed) => {
  const run = setSchedule(createRun(seed, { board }), drawSchedule(seed).schedule);
  const geometry = boardOf(board);
  return Array.from({ length: 12 }, (_, r) => r + 1).map((round) => {
    const measure = challengeFor(run, round);
    const rules = suppressionFor(measure);
    const auspices = drawAuspices({ seed, round, geometry, measure, engravings: bare(geometry), fixed: rules.fixed, division: rules.division });
    return { board, seed, round, geometry, measure, auspices };
  });
}));

/** Lines that can still be completed in this color with no wild stone. */
function openIn(geometry: BoardGeometry, measure: MeasureChallenge, id: number, color: (typeof ORDINARY_COLORS)[number]): boolean {
  const closed = closedPoints(measure, geometry.points.map(() => null));
  return geometry.mills[id].every((pos) => !closed.has(pos)) && lineAccepts(geometry, id, color, measure);
}

/** A stone that could slide onto `pos` from off an open line through it, and so complete that line. */
function slideSource(geometry: BoardGeometry, measure: MeasureChallenge, pos: number): boolean {
  const closed = closedPoints(measure, geometry.points.map(() => null));
  return geometry.millsAt[pos].some((id) => ORDINARY_COLORS.some((color) => openIn(geometry, measure, id, color)
    && geometry.neighbors[pos].some((n) => !geometry.mills[id].includes(n) && !closed.has(n) && !measure.bound.includes(n)
      && !measure.severed.some(([a, b]) => (a === pos && b === n) || (a === n && b === pos))
      && !(measure.locked ?? []).some((lock) => lock.pos === n && lock.color !== color))));
}

describe('a Current falls only where a slide can wake it (K42)', () => {
  it('has a stone that can slide in from off an open line through it, on every board', () => {
    const dead: string[] = [];
    for (const { board, seed, round, geometry, measure, auspices } of samples) {
      for (const auspice of auspices.filter((entry) => entry.kind === 'current')) {
        if (!slideSource(geometry, measure, auspice.pos)) dead.push(`${board} ${seed} M${round} at ${auspice.pos}`);
      }
    }
    expect(dead).toEqual([]);
  });

  it('seed 19, Measure V: no Current at 21, whose only open line is the one every slide in breaks', () => {
    const { geometry, measure, auspices } = draw('classic', 19, 5);
    expect(measure.sealed).toContain(13);
    expect(auspices.some((auspice) => auspice.pos === 21 && auspice.kind === 'current')).toBe(false);
    for (const auspice of auspices.filter((entry) => entry.kind === 'current')) expect(slideSource(geometry, measure, auspice.pos)).toBe(true);
    expect(auspices).toHaveLength(3);
  });

  it('turns a Current to a Lamp only when no arrangement lets it fall as a Current', () => {
    // Measures V and VII plan two Currents. An earlier sign once took the one point left for the
    // second, which fell as a Lamp, though another arrangement holds both.
    for (const [seed, round] of [[49, 5], [58, 7]]) {
      const { geometry, measure, auspices } = draw('ascetic', seed, round);
      const currents = auspices.filter((auspice) => auspice.kind === 'current');
      expect(currents, `ascetic ${seed} M${round}: ${JSON.stringify(auspices)}`).toHaveLength(2);
      for (const auspice of currents) expect(slideSource(geometry, measure, auspice.pos)).toBe(true);
      expect(auspices).toHaveLength(planned(round));
    }
  });

  it('a point whose only neighbors lie on its only line never takes a Current, but the Measure keeps its count', () => {
    // On the fractured board, points 1 and 21 touch only the two ends of their one line.
    const fractured = boardOf('fractured');
    for (let seed = 1; seed <= 150; seed++) {
      for (const round of [4, 5, 7]) {
        const drawn = drawAuspices({ seed, round, geometry: fractured, measure: null, engravings: bare(fractured) });
        expect(drawn.some((auspice) => auspice.kind === 'current' && (auspice.pos === 1 || auspice.pos === 21))).toBe(false);
        expect(drawn).toHaveLength(planned(round));
      }
    }
  });
});

describe('no Confluence under The Narrow Door (K43)', () => {
  it('spends the roll but never draws one, and leaves every other Measure as it was', () => {
    let rare = 0;
    for (let seed = 1; seed <= 300; seed++) {
      for (const round of [2, 6, 11]) {
        const input = { seed, round, geometry: classic, measure: null, engravings: bare(classic) };
        const open = drawAuspices(input);
        expect(drawAuspices({ ...input, division: false })).toEqual(open);
        if (open.some((auspice) => auspice.kind === 'confluence')) rare++;
        const narrow = drawAuspices({ ...input, division: true });
        expect(narrow.some((auspice) => auspice.kind === 'confluence')).toBe(false);
        expect(narrow).toHaveLength(open.length);
      }
    }
    expect(rare).toBeGreaterThan(50);
  });

  it('draws no Confluence when a Workshop sends the player into The Narrow Door', () => {
    let state = setSchedule(createRun(45, { board: 'classic' }), ['stillness', 'division', 'hollow']);
    while (state.round < 6) state = leaveShop(setTarget(state, 0));
    expect(state.challenge.measure?.omens).toContain('division');
    expect(state.auspices?.length).toBe(planned(6));
    expect(state.auspices?.some((auspice) => auspice.kind === 'confluence')).toBe(false);
  });
});

describe('a Confluence needs two lines one color can complete (K44)', () => {
  it('every Confluence drawn has an ordinary color two open lines through it accept', () => {
    const split: string[] = [];
    for (const { board, seed, round, geometry, measure, auspices } of samples) {
      for (const auspice of auspices.filter((entry) => entry.kind === 'confluence')) {
        const shared = ORDINARY_COLORS.some((color) => geometry.millsAt[auspice.pos].filter((id) => openIn(geometry, measure, id, color)).length >= 2);
        if (!shared) split.push(`${board} ${seed} M${round} at ${auspice.pos}`);
      }
    }
    expect(split).toEqual([]);
  });

  it('a green lock on one line and a blue lock on the other keep it off their crossing', () => {
    const measure = { ...clearMeasure(4), locked: [{ pos: 2, color: 'green' as const }, { pos: 11, color: 'blue' as const }] };
    let confluences = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const drawn = drawAuspices({ seed, round: 4, geometry: classic, measure, engravings: bare(classic) });
      expect(drawn.some((auspice) => auspice.pos === 3 && auspice.kind === 'confluence')).toBe(false);
      expect(drawn).toHaveLength(planned(4));
      if (drawn.some((auspice) => auspice.kind === 'confluence')) confluences++;
    }
    // Other crossings still take one.
    expect(confluences).toBeGreaterThan(20);
  });
});

describe('The Living Board: no sign under its standing mill (K45)', () => {
  /** The relics-180 scenario: red at 0 and 1, a red placed at 2 completes the Measure, and that mill is chosen. */
  function living(seed: number): GameState | null {
    const base = asOrdinary(createRun(seed, { keepsakes: false, challenges: false }));
    const state: GameState = {
      ...base, instrumentId: null as unknown as GameState['instrumentId'], relics: ['the-living-board'], relicsAcquired: ['the-living-board'],
      auspices: [], target: 10, targetExact: '10', actions: 20,
    };
    const board = state.board.slice();
    board[0] = stone({ id: 'b0', color: 'red' });
    board[1] = stone({ id: 'b1', color: 'red' });
    const hand = state.hand.map((entry, index) => (index === 0 ? { ...entry, color: 'red' as const } : entry));
    const ready = { ...state, board, hand, completedMills: completeMillIds(board, state.engravings, boardOf(state.boardId)) };
    const done = placeStone(ready, 0, 2).state;
    if (done.phase !== 'shop') return null;
    const option = done.living?.options.findIndex((entry) => entry.millId === 0) ?? -1;
    return option < 0 ? null : leaveShop(chooseLiving(done, option));
  }

  it('lays every Auspice on an empty point, keeps the count, and a restart finds them where they were', () => {
    let tried = 0;
    let near = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const next = living(seed);
      if (!next) continue;
      tried++;
      expect([0, 1, 2].every((pos) => next.board[pos])).toBe(true);
      const auspices = next.auspices ?? [];
      expect(auspices.filter((auspice) => next.board[auspice.pos])).toEqual([]);
      expect(auspices).toHaveLength(planned(next.round));
      expect(restartRound(next).auspices).toEqual(auspices);
      // The draw without the mill would have put one under it for some seeds.
      const plain = drawAuspices({ seed, round: next.round, geometry: classic, measure: next.challenge.measure, engravings: next.engravings });
      if (plain.some((auspice) => auspice.pos <= 2)) near++;
    }
    expect(tried).toBeGreaterThan(30);
    expect(near).toBeGreaterThan(0);
  });
});

describe('the first Auspice answers an engraving on a line that can still be completed (K46)', () => {
  it('with 22 sealed, the engraving at 20 draws a sign to 18 or 19, not to the dead line through 21', () => {
    const engravings: EngravingId[][] = classic.points.map((_, pos) => (pos === 20 ? ['empowered'] : []));
    const measure = { ...clearMeasure(2), sealed: [22] };
    for (let seed = 1; seed <= 60; seed++) {
      const drawn = drawAuspices({ seed, round: 2, geometry: classic, measure, engravings });
      expect(drawn.some((auspice) => auspice.pos === 18 || auspice.pos === 19), `seed ${seed}: ${JSON.stringify(drawn)}`).toBe(true);
    }
  });
});

describe('no Auspice on either end of a Discord (K47)', () => {
  it('keeps off Discord ends in play, on every board', () => {
    const on: string[] = [];
    for (const { board, seed, round, measure, auspices } of samples) {
      const ends = new Set(measure.discord.flat());
      for (const auspice of auspices) if (ends.has(auspice.pos)) on.push(`${board} ${seed} M${round} at ${auspice.pos}`);
    }
    expect(on).toEqual([]);
  });

  it('counts a Discord\'s ends among the points an Affliction touches, and still finds room for all three', () => {
    const measure = { ...clearMeasure(5), discord: [[0, 1], [9, 10], [19, 20]] as [number, number][] };
    expect(affectedPoints(measure)).toEqual([0, 1, 9, 10, 19, 20]);
    for (let seed = 1; seed <= 60; seed++) {
      const drawn = drawAuspices({ seed, round: 5, geometry: classic, measure, engravings: bare(classic) });
      expect(drawn.filter((auspice) => [0, 1, 9, 10, 19, 20].includes(auspice.pos))).toEqual([]);
      expect(drawn).toHaveLength(3);
    }
  });
});

describe('every planned Auspice falls when the board has room (K48)', () => {
  /** The most signs the board can take: quiet points with an open line, no two on one line. */
  function room(geometry: BoardGeometry, measure: MeasureChallenge): number {
    const closed = closedPoints(measure, geometry.points.map(() => null));
    const touched = new Set(affectedPoints(measure));
    const open = geometry.mills.map((_, id) => ORDINARY_COLORS.some((color) => openIn(geometry, measure, id, color)));
    const points = geometry.points.map((_, pos) => pos).filter((pos) => !touched.has(pos) && !closed.has(pos) && geometry.millsAt[pos].some((id) => open[id]));
    const share = (a: number, b: number) => geometry.millsAt[a].some((id) => geometry.mills[id].includes(b));
    let best = 0;
    const grow = (from: number, chosen: number[]) => {
      best = Math.max(best, chosen.length);
      for (let i = from; i < points.length && best < 3; i++) {
        if (!chosen.some((pos) => share(pos, points[i]))) grow(i + 1, [...chosen, points[i]]);
      }
    };
    grow(0, []);
    return best;
  }

  it('ascetic seed 1, Measure XVIII, and classic seed 125, Measure XXIX, show their signs', () => {
    expect(draw('ascetic', 1, 18).auspices.length).toBeGreaterThanOrEqual(2);
    expect(draw('classic', 125, 29).auspices).toHaveLength(3);
  });

  it('places as many as planned, or as many as the board can take, on every board and far Beyond the Ninth', () => {
    const short: string[] = [];
    for (const board of BOARD_IDS) {
      for (let seed = 1; seed <= 15; seed++) {
        for (let round = 1; round <= 30; round++) {
          const { geometry, measure, auspices } = draw(board, seed, round);
          const want = Math.min(planned(round), room(geometry, measure));
          if (auspices.length !== want) short.push(`${board} ${seed} M${round}: ${auspices.length} of ${want}`);
        }
      }
    }
    expect(short).toEqual([]);
  });

  it('leaves alone a draw whose signs all fell at the first try', () => {
    const at = (seed: number, round: number): Auspice[] => drawAuspices({ seed, round, geometry: classic, measure: null, engravings: bare(classic) });
    expect(at(1, 1)).toEqual([{ pos: 11, kind: 'lamp' }, { pos: 14, kind: 'tide' }]);
    expect(at(3, 5)).toEqual([{ pos: 10, kind: 'tide' }, { pos: 19, kind: 'tide' }, { pos: 22, kind: 'seed' }]);
    expect(at(4, 9)).toEqual([{ pos: 3, kind: 'current' }, { pos: 7, kind: 'tide' }, { pos: 13, kind: 'tide' }]);
    expect(at(5, 12)).toEqual([{ pos: 4, kind: 'lamp' }, { pos: 12, kind: 'purse' }, { pos: 15, kind: 'lamp' }]);
  });
});

describe('an engraved point takes a sign only when the board leaves nowhere else (K51)', () => {
  const engraved = (geometry: BoardGeometry, points: readonly number[]): EngravingId[][] =>
    geometry.points.map((_, pos) => (points.includes(pos) ? ['empowered'] : []));

  it('keeps off engraved points when another arrangement holds every sign', () => {
    // An earlier sign once took the plain point a later one needed and sent it onto an engraving.
    const cases: [BoardId, number, number, number[]][] = [['classic', 186, 9, [1, 8, 18]], ['ascetic', 57, 5, [5, 12]]];
    for (const [board, seed, round, points] of cases) {
      const { auspices } = draw(board, seed, round, engraved(boardOf(board), points));
      expect(auspices.filter((auspice) => points.includes(auspice.pos)), `${board} ${seed} M${round}: ${JSON.stringify(auspices)}`).toEqual([]);
      expect(auspices).toHaveLength(planned(round));
    }
  });

  it('on every board, a sign on an engraved point is one the plain points could not hold', () => {
    const avoidable: string[] = [];
    const kinds = (auspices: readonly Auspice[]) => auspices.map((auspice) => auspice.kind).sort().join();
    for (const { board, seed, round, geometry, measure } of samples) {
      const points = [0, 1, 2, 3].map((i) => (seed * 13 + i * 7) % geometry.points.length);
      const rules = suppressionFor(measure);
      const input = { seed, round, geometry, measure, engravings: engraved(geometry, points), fixed: rules.fixed, division: rules.division };
      const auspices = drawAuspices(input);
      if (!auspices.some((auspice) => points.includes(auspice.pos))) continue;
      const elsewhere = drawAuspices({ ...input, occupied: points });
      if (elsewhere.length >= auspices.length && kinds(elsewhere) === kinds(auspices)) avoidable.push(`${board} ${seed} M${round}`);
    }
    expect(avoidable).toEqual([]);
  });
});

describe('what the README and the Codex say of the Auspices (K50, K51, K52)', () => {
  const readme = read('README.md');
  const paragraph = readme.split('\n').find((line) => line.startsWith('**Auspices.**')) ?? '';

  it('says an engraving moves them, as it does', () => {
    expect(paragraph).not.toMatch(/seed alone/);
    expect(read('src/game/auspices.ts')).not.toMatch(/seed alone/);
    const engraved: EngravingId[][] = classic.points.map((_, pos) => (pos === 20 ? ['empowered'] : []));
    let moved = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const input = { seed, round: 3, geometry: classic, measure: null };
      if (JSON.stringify(drawAuspices({ ...input, engravings: bare(classic) })) !== JSON.stringify(drawAuspices({ ...input, engravings: engraved }))) moved++;
    }
    expect(moved).toBeGreaterThan(0);
    expect(paragraph).toMatch(/engraving bought in the Workshop moves/);
  });

  it('the Codex lets an Auspice fall on an engraved point when nowhere else is free, and names the condition', () => {
    const view = read('src/view.ts');
    expect(view).not.toMatch(/An Auspice never falls on an engraved point/);
    expect(view).toMatch(/use engraved points only if necessary/);
    expect(view).toMatch(/first mill through that point that meets its condition/);
  });

  it('names every Auspice as the game does', () => {
    for (const def of Object.values(AUSPICE_DEFS)) expect(paragraph, def.name).toContain(`**${def.name}**`);
    expect(paragraph).not.toContain('**Purse**');
  });
});
