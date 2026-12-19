/*
 * The reckoning as the table plays it: which beat a relic lights with, what a "Mastery increased"
 * float says, and the forecast's level beside the reckoning's. The staging itself (the Ninth Bell's
 * banner, Spectrum's figure, the debug panel's crescendo and challenges) lives in src/main.ts and was
 * checked in the browser; guards on its source keep each correction there.
 */
import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds, emptyBoard } from '../src/game/board';
import { FORMATION_DEFS, formationBonus } from '../src/game/defs';
import { createRun, forceChallenge, moveStone, moveTargets, placeStone, placementTargets, previewMove, previewPlace } from '../src/game/game';
import { emptyProgress, progressOf } from '../src/game/mastery';
import { toBig } from '../src/game/points';
import { readAction } from '../src/intensity';
import { rosettaDoubles } from '../src/omens';
import { cascadeOf, pointsOf, practiceToward, reckon, type Beat, type MasteryBeat } from '../src/reckoning';
import type { Color, GameState } from '../src/game/types';
import { stone } from './helpers';

// The sources as written: Vitest hands a stylesheet import over empty, and the project carries no Node types.
const { readFileSync } = await import('node:fs' as string);
const source = (path: string): string => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

const paint = (positions: number[], color: Color = 'red'): Record<number, Color> =>
  Object.fromEntries(positions.map((pos) => [pos, color]));

/** A Classic table laid by colour, plain stones only, a target out of reach. */
function table(board: Record<number, Color>, hand: Color[], patch: Partial<GameState> = {}): GameState {
  const run = createRun(7, { challenges: false, keepsakes: false, board: 'classic' });
  const geometry = boardOf(run.boardId);
  const cells = emptyBoard(geometry);
  for (const [pos, color] of Object.entries(board)) cells[Number(pos)] = stone({ id: `b${pos}`, color, intrinsic: 'stone', rarity: 'common' });
  return {
    ...run,
    board: cells,
    hand: hand.map((color, i) => stone({ id: `h${i}`, color, intrinsic: 'stone', rarity: 'common' })),
    bag: [...run.bag, ...run.hand].map((entry) => ({ ...entry, intrinsic: 'stone', rarity: 'common' })),
    completedMills: completeMillIds(cells, run.engravings, geometry),
    auspices: [],
    scoredLines: [],
    target: 1_000_000_000,
    targetExact: '1000000000',
    actions: 30,
    ...patch,
  };
}

const masteryOf = (beats: Beat[]): MasteryBeat => {
  const beat = beats.find((entry): entry is MasteryBeat => entry.kind === 'mastery');
  if (!beat) throw new Error('no mastery beat');
  return beat;
};

describe('a level a relic grants moves the practice line on with it (K104)', () => {
  it('counts a Bridge The Keystone raised from I to II toward III, its practice kept', () => {
    const state = table(paint([0, 1, 2, 4, 5, 6]), ['red'], { relics: ['the-keystone'], reflectionAwarded: true });
    const result = placeStone(state, 0, 3);
    const beat = masteryOf(reckon(result));
    // Bridge stays at I with one of three practice before The Keystone grants II.
    expect(beat.practice).toEqual([{ id: 'bridge', earned: 1, practice: 1, need: 3, from: 1, to: 1 }]);
    expect(beat.granted).toEqual([{ id: 'bridge', from: 1, to: 2, relic: 'the-keystone' }]);
    expect(result.state.mastery.bridge).toBe(2);
    expect(progressOf(result.state).practice.bridge).toBe(1);
    expect(practiceToward(beat, beat.practice[0])).toBe(3);
  });

  it('counts a formation the Threefold Pact raised toward the level after its new one', () => {
    const state = table({ ...paint([0, 1, 2]), ...paint([8, 9, 10], 'blue'), ...paint([16, 17, 19, 20], 'green') }, ['green'], {
      relics: ['threefold-pact'], reflectionAwarded: true,
    });
    // Spectrum claims one side. The other still scores Double Mill, the lowest Pact choice.
    state.mastery = { ...state.mastery, simple: 2 };
    const result = placeStone(state, 0, 18);
    expect(result.score?.mills.map(m => m.formation)).toEqual(['spectrum', 'double']);
    expect(reckon(result).filter(b => b.kind === 'mill').map(b => b.name)).toEqual(['Stone Score', 'Double Mill']);
    const beat = masteryOf(reckon(result));
    // The line the action made earned practice without a level of its own; the Pact raised it after.
    const quiet = beat.practice.filter((gain) => gain.to === gain.from && beat.granted.some((grant) => grant.id === gain.id));
    expect(quiet.length).toBeGreaterThan(0);
    for (const gain of quiet) {
      expect(practiceToward(beat, gain)).toBe(result.state.mastery[gain.id] + 1);
      expect(practiceToward(beat, gain)).toBe(gain.to + 2);
    }
    // Practice nothing granted still counts toward the level after its own.
    const spectrum = beat.practice.find((gain) => gain.id === 'spectrum');
    if (spectrum && spectrum.to === spectrum.from) expect(practiceToward(beat, spectrum)).toBe(spectrum.to + 1);
  });

  it('leaves a formation nothing granted counting toward the level after its own', () => {
    const state = table(paint([0, 1]), ['red']);
    const beat = masteryOf(reckon(placeStone(state, 0, 2)));
    expect(beat.granted).toEqual([]);
    expect(practiceToward(beat, beat.practice[0])).toBe(beat.practice[0].to + 1);
  });

  it('is the level the table\'s practice float and the reckoning sheet both name', () => {
    for (const file of ['main.ts', 'view.ts']) {
      const text = source(file);
      expect(text).not.toMatch(/toward \$\{roman\(gain\.to \+ 1\)\}/);
      expect(text).toMatch(/toward \$\{roman\(practiceToward\(beat, gain\)\)\}/);
    }
  });
});

describe('The Hollow silences the Corpus Hermeticum in the mastery float as in the Ledger (K88)', () => {
  const hollow = forceChallenge(createRun(7, { challenges: false, keepsakes: false, board: 'classic' }), { omens: ['hollow'] }).challenge.measure;

  it('doubles nothing while a relic-silencing Omen is in play, and again in the Workshop', () => {
    expect(hollow?.omens).toEqual(['hollow']);
    expect(rosettaDoubles(['the-rosetta-stone'], 'playing', hollow)).toBe(false);
    expect(rosettaDoubles(['the-rosetta-stone'], 'playing', { ...hollow!, omens: [] })).toBe(true);
    expect(rosettaDoubles(['the-rosetta-stone'], 'shop', hollow)).toBe(true);
    expect(rosettaDoubles([], 'playing', null)).toBe(false);
  });

  it('announces the bonus the next Simple Mill of the Measure is paid', () => {
    const progress = emptyProgress();
    progress.practice.simple = 4;
    const base = table(paint([0, 1, 8, 9]), ['red', 'red'], { relics: ['the-rosetta-stone'], progress });
    const state: GameState = { ...base, challenge: { ...base.challenge, measure: { ...hollow!, sealed: [], seals: [], fracture: [], dormant: [], bound: [], insulated: [], unstable: [], stained: [], locked: [], severed: [], discord: [], alternating: [] } } };
    const first = placeStone(state, 0, 2);
    expect(first.practice?.find((gain) => gain.id === 'simple')).toMatchObject({ from: 1, to: 2 });
    const rosetta = rosettaDoubles(first.state.relics, first.state.phase, first.state.challenge.measure);
    expect(rosetta).toBe(false);
    const second = placeStone(first.state, first.state.hand.findIndex((entry) => entry.id === 'h1'), 10);
    const paid = second.score?.mills[0]?.flats.find((flat) => flat.label === FORMATION_DEFS.simple.name)?.amount;
    // The float reads "+0 → +30", as the Ledger does, never the doubled "+60".
    expect(formationBonus('simple', 2, rosetta)).toBe(paid);
    expect(formationBonus('simple', 2, true)).not.toBe(paid);
  });

  it('is the one reading the Ledger and the "Mastery increased" float take', () => {
    const playMastery = source('main.ts').match(/async function playMastery[\s\S]*?\n}\n/)?.[0] ?? '';
    expect(playMastery).toMatch(/rosettaDoubles\(/);
    expect(playMastery).not.toMatch(/relics\.includes\('the-rosetta-stone'\)/);
    const standing = source('view.ts').match(/function standingOf[\s\S]*?\n}\n/)?.[0] ?? '';
    expect(standing).toMatch(/rosetta: rosettaDoubles\(/);
  });
});

describe('Crown of Rings lights with the Perfect Ring it multiplied (K89)', () => {
  it('rides the ring\'s beat, not the first line\'s, and the beats still add up', () => {
    const state = table(paint([0, 1, 2, 3, 4, 5, 6]), ['red'], { relics: ['crown-of-rings'], scoredLines: [0, 1, 2] });
    const result = placeStone(state, 0, 7);
    expect(result.score?.relics).toContain('crown-of-rings');
    const beats = reckon(result);
    const ring = beats.find((beat) => beat.kind === 'formation' && beat.id === 'perfect-ring');
    expect(ring?.relics).toContain('crown-of-rings');
    for (const beat of beats) if (beat.kind === 'mill') expect(beat.relics).not.toContain('crown-of-rings');
    const total = beats.reduce((sum, beat) => sum + pointsOf(beat), 0n);
    expect(total).toBe(toBig(result.score!.exact || result.score!.points));
  });

  it('stays away from a ring when it is not held', () => {
    const state = table(paint([0, 1, 2, 3, 4, 5, 6]), ['red'], { scoredLines: [0, 1, 2] });
    const ring = reckon(placeStone(state, 0, 7)).find((beat) => beat.kind === 'formation' && beat.id === 'perfect-ring');
    expect(ring?.relics).toEqual([]);
  });
});

describe('The Ninth Bell is played out on the line it multiplied (K92)', () => {
  it('is the line\'s ×4 with its relic, never a bonus of its own, which is what the table keys its bell on', () => {
    const state = table(paint([0, 1]), ['red'], { relics: ['the-ninth-bell'], actions: 1 });
    const beats = reckon(placeStone(state, 0, 2));
    expect(beats.some((beat) => beat.kind === 'bonus')).toBe(false);
    const mill = beats.find((beat) => beat.kind === 'mill');
    expect(mill?.kind === 'mill' && mill.multipliers.filter((mult) => mult.relic === 'the-ninth-bell')).toEqual([{ label: 'The Ninth Bell', factor: 4, relic: 'the-ninth-bell' }]);
    expect(mill?.relics).toContain('the-ninth-bell');
    // The line's cascade keeps the Bell's ×4 as a step of its own, carrying the relic the table rings on.
    const bell = mill?.kind === 'mill' ? cascadeOf(mill).filter((step) => step.relic === 'the-ninth-bell') : [];
    expect(bell).toHaveLength(1);
    expect(bell[0]).toMatchObject({ kind: 'factor', factor: 4, mark: '×4' });
    // The table no longer looks for a bonus beat by the Bell's name; it rings as that step is stamped.
    const main = source('main.ts');
    expect(main).not.toMatch(/beat\.label === RELIC_DEFS\['the-ninth-bell'\]/);
    const cascade = main.match(/async function playCascade[\s\S]*?\n}\n/)?.[0] ?? '';
    expect(cascade).toMatch(/step\.relic === 'the-ninth-bell'\) ringBell\(\)/);
    const ring = main.match(/function ringBell\(\)[\s\S]*?\n}\n/)?.[0] ?? '';
    expect(ring).toMatch(/RELIC_DEFS\['the-ninth-bell'\]\.name\.toUpperCase\(\)/);
  });
});

/*
 * The staging below lives in src/main.ts, which Vitest cannot import; it was checked in the browser.
 * These guards keep each correction in the source, so a merge that loses one is caught.
 */
describe('the table\'s own staging keeps its corrections (K106, K110, K113)', () => {
  const main = source('main.ts');
  const body = (head: RegExp): string => main.match(new RegExp(`${head.source}[\\s\\S]*?\\n}\\n`))?.[0] ?? '';

  it('runs Spectrum\'s figure over every line it gathered, worked out before the figure is drawn (K106)', () => {
    const play = body(/async function playBeat\(/);
    const formation = play.slice(play.indexOf("case 'formation':"), play.indexOf("case 'resonance':"));
    const gathered = formation.indexOf('const lines = ring ? [...ring] : beat.mills.length ? beat.mills');
    const glow = formation.indexOf('session.glow = beat.mills.map(');
    const figure = formation.indexOf('view.figure(beat.id, lines);');
    expect(gathered).toBeGreaterThan(0);
    expect(glow).toBeGreaterThan(gathered);
    expect(figure).toBeGreaterThan(glow);
    expect(formation).not.toMatch(/lines\.splice\(/);
  });

  it('gives the Attempt its own Crescendo back after the demonstration (K110)', () => {
    const demo = body(/async function crescendoDemo\(/);
    expect(demo).toContain('} finally {');
    const restore = demo.slice(demo.indexOf('} finally {'));
    for (const line of ['session.chain = kept.chain;', 'session.chainHeld = kept.held;', 'session.bestChain = kept.best;', 'session.hurry = false;', 'session.animating = false;']) {
      expect(restore).toContain(line);
    }
  });

  it('edits only the Measure in play, and a forced Measure has no last action (K113)', () => {
    const debug = body(/function debugChallenge\(/);
    expect(debug).toMatch(/const local = command\.kind === 'mark' \|\| command\.kind === 'sever' \|\| command\.kind === 'step' \|\| command\.kind === 'open-seals';\s+if \(local && game\.phase !== 'playing'\) return;/);
    const head = "if (command.kind === 'omen' || command.kind === 'affliction' || command.kind === 'clear') {";
    expect(debug).toContain(head);
    expect(debug.slice(debug.lastIndexOf(head))).toContain('resetMeasureReckoning();');
    const reset = body(/function resetMeasureReckoning\(/);
    expect(reset).toContain('session.bestReckoning = session.bestBeforeMeasure;');
    expect(reset).toContain('session.reckoning = null;');
    expect(reset).toContain('session.sheetOpen = false;');
  });
});

describe('the forecast reads the score alone (K112)', () => {
  it('may read below the reckoning only where the tag is drawn alike: what is kept lifts a reading to 3', () => {
    const state = table(paint([0, 1, 3]), ['red'], { relics: ['backstage'], target: 5000, targetExact: '5000' });
    const preview = previewMove(state, 3, 2);
    const result = moveStone(state, 3, 2);
    const kept = !!result.extraActions?.length || !!result.refunded || !!result.phoenix;
    expect(kept).toBe(true);
    const context = { target: 5000n, recent: [] as number[] };
    expect(readAction(preview, context).level).toBeLessThan(3);
    expect(readAction(result.score, context, { kept }).level).toBe(3);
    // The tag's levels 1 to 3 look the same: no stylesheet sets them apart.
    for (const sheet of ['style.css', 'workshops.css', 'press.css', 'bible.css']) {
      expect(source(sheet)).not.toMatch(/\.lv[123](?![\d\w-])/);
    }
  });

  it('never lifts a reading past 3 for what is kept, so the headline, factors and sparkle always agree', () => {
    for (const seed of [3, 41, 977]) {
      const run = createRun(seed, { board: 'classic', instrument: 'astrolabe' });
      for (const target of [40n, 400n, 5000n]) {
        const context = { target, recent: [] as number[] };
        const scores = [
          ...run.hand.flatMap((_, index) => placementTargets(run, index).map((pos) => previewPlace(run, index, pos))),
          ...run.board.flatMap((entry, from) => (entry ? moveTargets(run, from).map((to) => previewMove(run, from, to)) : [])),
        ];
        for (const score of scores) {
          const plain = readAction(score, context).level;
          const kept = readAction(score, context, { kept: true }).level;
          expect(kept === plain || (plain < 3 && kept === 3)).toBe(true);
        }
      }
    }
  });
});
