import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds, emptyBoard } from '../src/game/board';
import { answeringRelics, createRun, discardStone, grantRelic, moveStone, moveTargets, placeStone, placementTargets, previewPlace } from '../src/game/game';
import { pointsOf, reckon, totalOf, type GrowthBeat } from '../src/reckoning';
import { toBig } from '../src/game/points';
import type { ActionResult, Color, GameState, InstrumentId, RelicId, Stone } from '../src/game/types';

function s(id: string, color: Color = 'red', patch: Partial<Stone> = {}): Stone {
  return { id, color, type: 'ordinary', baseValue: 10, intrinsic: 'stone', rarity: 'common', ...patch };
}

interface Table {
  hand: Stone[];
  bag: Stone[];
  board?: Record<number, Stone>;
  relics?: RelicId[];
  instrument?: InstrumentId;
}

/** A Measure in play with exactly these stones and relics, a target out of reach and no Auspices. */
function table(opts: Table): GameState {
  const run = createRun(7, { challenges: false, instrument: opts.instrument ?? 'astrolabe', keepsakes: false });
  const geometry = boardOf(run.boardId);
  const board = emptyBoard(geometry);
  for (const [pos, stone] of Object.entries(opts.board ?? {})) board[Number(pos)] = stone;
  return {
    ...run,
    hand: opts.hand,
    bag: opts.bag,
    discard: [],
    ashes: [],
    board,
    completedMills: completeMillIds(board, run.engravings, geometry),
    relics: opts.relics ?? [],
    relicsAcquired: opts.relics ?? [],
    relicGrowth: {},
    actions: 10,
    target: 1_000_000_000,
    targetExact: '1000000000',
    auspices: [],
  };
}

function ok(result: ActionResult): ActionResult {
  expect(result.ok, result.reason).toBe(true);
  return result;
}

/** The rack's foretelling for a placement, as the table reads it: the points' relics and those that give actions. */
function foretold(state: GameState, index: number, pos: number): RelicId[] {
  const score = previewPlace(state, index, pos);
  if (!score) return [];
  return [...new Set([...score.relics, ...answeringRelics(state, placeStone(state, index, pos))])];
}

describe('K227: the rack rings the relics that answer an action with more actions', () => {
  // Points 0, 1 and 2 are one line on the classic board.
  const moon = () => {
    const state = table({
      relics: ['blue-moon', 'the-cartographer'],
      hand: [s('u3', 'blue'), s('r1')],
      bag: [s('r2'), s('r3')],
      board: { 0: s('u1', 'blue'), 1: s('u2', 'blue') },
    });
    return { ...state, memory: { ...state.memory, colorsScored: { ...state.memory.colorsScored, blue: 2 } } };
  };

  it('foretells Blue Moon and The Cartographer before the third blue mill, as the action then gives them', () => {
    const state = moon();
    const before = JSON.stringify(state);
    const rung = foretold(state, 0, 2);
    // Reading it changed nothing, the seed's position included.
    expect(JSON.stringify(state)).toBe(before);
    expect(rung).toContain('blue-moon');
    expect(rung).toContain('the-cartographer');
    const played = ok(placeStone(state, 0, 2));
    expect(played.state.actions).toBe(state.actions - 1 + 2);
    const answered = (played.extraActions ?? []).map((bonus) => bonus.relic);
    expect(new Set(rung)).toEqual(new Set([...(played.score?.relics ?? []), ...answered]));
  });

  it('foretells nothing for a mill no relic answers', () => {
    const state = table({
      relics: ['blue-moon', 'the-cartographer'],
      hand: [s('r3')],
      bag: [s('r4')],
      board: { 0: s('r1'), 1: s('r2') },
    });
    // The Cartographer has charted twice already this Measure: it has no answer left to give.
    const spent = { ...state, memory: { ...state.memory, charted: 2 } };
    expect(foretold(spent, 0, 2)).toEqual([]);
    expect(ok(placeStone(spent, 0, 2)).extraActions).toBeUndefined();
  });

  it('never foretells The Accompanist on the strength of the stone that would be drawn', () => {
    // Under the Prism, the only stone left in hand is wild already: a grant can fall only on the stone drawn.
    const drawnDecides = table({
      instrument: 'prism',
      relics: ['the-accompanist'],
      hand: [s('r3'), s('w', 'prismatic')],
      bag: [s('x', 'blue')],
      board: { 0: s('r1'), 1: s('r2') },
    });
    const played = ok(placeStone(drawnDecides, 0, 2));
    expect(played.accompanied).toBe(true);
    expect(answeringRelics(drawnDecides, played)).not.toContain('the-accompanist');
    // A stone kept in hand can take the grant whatever is drawn: then it is foretold.
    const keptTakes = table({
      instrument: 'prism',
      relics: ['the-accompanist'],
      hand: [s('r3'), s('b', 'blue')],
      bag: [s('x', 'blue')],
      board: { 0: s('r1'), 1: s('r2') },
    });
    expect(ok(placeStone(keptTakes, 0, 2)).accompanied).toBe(true);
    expect(foretold(keptTakes, 0, 2)).toContain('the-accompanist');
  });
});

describe('K227: the foretelling is pure', () => {
  it('resolving every move on a copy leaves the state and its seed untouched, so play is identical with or without it', () => {
    const relics: RelicId[] = ['blue-moon', 'the-cartographer', 'backstage', 'understudy', 'threefold-pact', 'the-accompanist', 'apprentice', 'historian', 'pilgrim', 'compound-interest'];
    const runs: [number, InstrumentId][] = [[3, 'prism'], [41, 'automaton'], [977, 'reckoner']];
    for (const [seed, instrument] of runs) {
      const start = relics.reduce((state, id) => grantRelic(state, id), createRun(seed, { board: 'classic', instrument }));
      let looked = start;
      let blind = start;
      for (let turn = 0; turn < 10 && looked.phase === 'playing'; turn++) {
        const before = JSON.stringify(looked);
        let best: { index: number; pos: number; points: number } | null = null;
        for (let index = 0; index < looked.hand.length; index++) {
          for (const pos of placementTargets(looked, index)) {
            answeringRelics(looked, placeStone(looked, index, pos));
            const points = previewPlace(looked, index, pos)?.points ?? 0;
            if (!best || points > best.points) best = { index, pos, points };
          }
        }
        for (let from = 0; from < looked.board.length; from++) {
          if (!looked.board[from]) continue;
          for (const to of moveTargets(looked, from)) answeringRelics(looked, moveStone(looked, from, to));
        }
        // The rack's reading changed nothing, the seed's position included.
        expect(JSON.stringify(looked)).toBe(before);
        if (!best) break;
        const a = ok(placeStone(looked, best.index, best.pos));
        const b = ok(placeStone(blind, best.index, best.pos));
        expect(JSON.stringify(a.state)).toBe(JSON.stringify(b.state));
        looked = a.state;
        blind = b.state;
      }
    }
  });
});

describe('K228: relic growth from an action is reported, played and written', () => {
  it('a first Simple Mill grows The Apprentice and The Historian, and the reckoning says so without counting it', () => {
    const state = table({
      relics: ['apprentice', 'historian'],
      hand: [s('r3')],
      bag: [s('r4')],
      board: { 0: s('r1'), 1: s('r2') },
    });
    const result = ok(placeStone(state, 0, 2));
    expect(result.state.relicGrowth).toEqual({ apprentice: 4, historian: 5 });
    expect(result.relicGrowth).toEqual([
      { relic: 'apprentice', amount: 4, total: 4 },
      { relic: 'historian', amount: 5, total: 5 },
    ]);
    const beats = reckon(result);
    const growth = beats.find((beat): beat is GrowthBeat => beat.kind === 'growth' && !!beat.relicGains?.length);
    expect(growth?.relicGains).toEqual(result.relicGrowth);
    expect(growth?.relics).toEqual(['apprentice', 'historian']);
    expect(growth ? pointsOf(growth) : null).toBe(0n);
    expect(totalOf(beats)).toBe(toBig(result.score?.exact ?? '0'));
    // The relics it grows light as it plays, so they are rung in the rack before it, too.
    expect(foretold(state, 0, 2)).toEqual(expect.arrayContaining(['apprentice', 'historian']));
  });

  it('a later mill reports what was added to the total kept', () => {
    const state = { ...table({
      relics: ['apprentice'],
      hand: [s('r3')],
      bag: [s('r4')],
      board: { 0: s('r1'), 1: s('r2') },
    }), relicGrowth: { apprentice: 6 } };
    expect(ok(placeStone(state, 0, 2)).relicGrowth).toEqual([{ relic: 'apprentice', amount: 4, total: 10 }]);
  });

  it('an action that grows nothing reports nothing', () => {
    const state = table({ relics: ['apprentice'], hand: [s('r3')], bag: [s('r4')] });
    const quiet = ok(placeStone(state, 0, 5));
    expect(quiet.relicGrowth).toBeUndefined();
    expect(reckon(quiet).some((beat) => beat.kind === 'growth')).toBe(false);
  });

  it('a discard grows The Scavenger, and its beats carry it', () => {
    const state = table({ relics: ['scavenger'], hand: [s('a'), s('b', 'blue')], bag: [s('c')] });
    const result = ok(discardStone(state, 0));
    expect(result.relicGrowth).toEqual([{ relic: 'scavenger', amount: 5, total: 5 }]);
    const beats = reckon(result);
    const growth = beats.find((beat): beat is GrowthBeat => beat.kind === 'growth');
    expect(growth?.relicGains).toEqual([{ relic: 'scavenger', amount: 5, total: 5 }]);
    expect(growth?.relics).toEqual(['scavenger']);
    expect(totalOf(beats)).toBe(0n);
  });
});
