import { describe, expect, it } from 'vitest';
import { BOARD_IDS, boardOf, completeMillIds, emptyBoard } from '../src/game/board';
import { AFFLICTION_DEFS, COLOR_KINDS, clearMeasure, colorCapFor, drawSchedule, introducedBy, prepareMeasure } from '../src/game/challenge';
import {
  alternationColor, effectiveColor, entryBlock, hasColorMarks, stainedWilds, tintBoard, type EntryContext,
} from '../src/game/color';
import {
  allStones,
  createRun,
  discardStone,
  editMeasure,
  hasLegalAction,
  moveEntryBlock,
  moveStone,
  moveTargets,
  placeBlock,
  placeStone,
  placementTargets,
  previewMove,
  previewPlace,
  restartRound,
} from '../src/game/game';
import { alternationWords, colorMarksLine, colorRule, pointNotes, prismaticCutNote } from '../src/omens';
import type { ActionResult, Color, GameState, MeasureChallenge, RelicId, Stone } from '../src/game/types';

/**
 * The four color Afflictions: Stained Glass lends a point's color to the stone on it; Color Lock,
 * Discord and Alternation decide which stones may enter a point. A stone's own color never changes,
 * and a wild stone passes every entry rule.
 */

function s(id: string, color: Color = 'red', patch: Partial<Stone> = {}): Stone {
  return { id, color, type: 'ordinary', baseValue: 10, intrinsic: 'stone', rarity: 'common', ...patch };
}

interface Table {
  hand: Stone[];
  bag?: Stone[];
  board?: Record<number, Stone>;
  relics?: RelicId[];
  actions?: number;
  marks?: Partial<MeasureChallenge>;
}

/** A Measure in play on the Classic board with exactly these stones and these color marks. */
function table(opts: Table): GameState {
  const run = createRun(11, { challenges: false });
  const geometry = boardOf(run.boardId);
  const board = emptyBoard(geometry);
  for (const [pos, stone] of Object.entries(opts.board ?? {})) board[Number(pos)] = stone;
  const state: GameState = {
    ...run,
    hand: opts.hand,
    bag: opts.bag ?? [s('bag-1', 'green'), s('bag-2', 'green'), s('bag-3', 'green'), s('bag-4', 'green')],
    discard: [],
    ashes: [],
    board,
    completedMills: completeMillIds(board, run.engravings, geometry),
    relics: opts.relics ?? [],
    relicsAcquired: opts.relics ?? [],
    actions: opts.actions ?? 10,
    target: 1_000_000_000,
    targetExact: '1000000000',
  };
  if (!opts.marks) return state;
  return editMeasure(state, (measure) => ({ ...measure, kind: 'affliction', severity: 'minor', ...opts.marks }));
}

function measure(state: GameState): MeasureChallenge {
  return state.challenge.measure!;
}

function ok(result: ActionResult): ActionResult {
  expect(result.ok, result.reason).toBe(true);
  return result;
}

function refused(state: GameState, result: ActionResult, reason: string) {
  expect(result.ok).toBe(false);
  expect(result.reason).toBe(reason);
  // A refusal spends nothing, draws nothing and turns nothing.
  expect(result.state).toBe(state);
}

function ctxOf(patch: Partial<MeasureChallenge>, board: (Stone | null)[] = Array(24).fill(null), extra: Partial<EntryContext> = {}): EntryContext {
  return { measure: { ...clearMeasure(4), ...patch }, board, engravings: undefined, wildIds: [], inscriptions: true, ...extra };
}

describe('a stone\'s color where it stands', () => {
  it('is its own color off the glass and the glass\'s color on it', () => {
    const stain = [{ pos: 3, color: 'green' as const }];
    expect(effectiveColor(s('a', 'red'), 2, stain)).toBe('red');
    expect(effectiveColor(s('a', 'red'), 3, stain)).toBe('green');
    expect(effectiveColor(s('a', 'red'), null, stain)).toBe('red');
    expect(effectiveColor(s('p', 'prismatic'), 3, stain)).toBe('green');
  });

  it('tints a copy with the same id and never the stone itself', () => {
    const blue = s('b', 'blue');
    const board: (Stone | null)[] = Array(24).fill(null);
    board[3] = blue;
    expect(tintBoard(board, [])).toBe(board);
    expect(tintBoard(board, [{ pos: 5, color: 'red' }])).toBe(board);
    const tinted = tintBoard(board, [{ pos: 3, color: 'red' }]);
    expect(tinted).not.toBe(board);
    expect(tinted[3]).toMatchObject({ id: 'b', color: 'red' });
    expect(blue.color).toBe('blue');
  });

  it('keeps a prismatic stone wild on the glass', () => {
    const board: (Stone | null)[] = Array(24).fill(null);
    board[3] = s('p', 'prismatic');
    board[4] = s('r', 'red');
    const stain = [{ pos: 3, color: 'green' as const }, { pos: 4, color: 'blue' as const }];
    expect(stainedWilds(board, stain)).toEqual(['p']);
  });

  it('turns Alternation red, blue, green and round', () => {
    expect([0, 1, 2, 3, 4, 5].map(alternationColor)).toEqual(['red', 'blue', 'green', 'red', 'blue', 'green']);
    expect(alternationWords(1)).toBe('Now blue. After your next action, green; then red.');
  });
});

describe('the entry rules, one at a time', () => {
  it('Color Lock admits its own color and wild stones only', () => {
    const ctx = ctxOf({ locked: [{ pos: 0, color: 'blue' }] });
    expect(entryBlock(ctx, s('r', 'red'), 0)).toMatchObject({ kind: 'locked', color: 'blue' });
    expect(entryBlock(ctx, s('b', 'blue'), 0)).toBeNull();
    expect(entryBlock(ctx, s('p', 'prismatic'), 0)).toBeNull();
    expect(entryBlock(ctx, s('r', 'red'), 1)).toBeNull();
  });

  it('counts every kind of wildness, and only while it is awake', () => {
    const lock = { locked: [{ pos: 0, color: 'blue' as const }] };
    const prism = s('r', 'red', { type: 'prism' });
    expect(entryBlock(ctxOf(lock), prism, 0)).toBeNull();
    // The Unread Marks silences inscriptions, so a Prism is only red.
    expect(entryBlock(ctxOf(lock, undefined, { inscriptions: false }), prism, 0)?.kind).toBe('locked');
    const engraved = Array.from({ length: 24 }, (_, pos) => (pos === 0 ? ['prismatic' as const] : []));
    expect(entryBlock(ctxOf(lock, undefined, { engravings: engraved }), s('r', 'red'), 0)).toBeNull();
    // Dormancy puts the engraving to sleep.
    expect(entryBlock(ctxOf({ ...lock, dormant: [0] }, undefined, { engravings: engraved }), s('r', 'red'), 0)?.kind).toBe('locked');
    // A stone made wild for the Measure passes too.
    expect(entryBlock(ctxOf(lock, undefined, { wildIds: ['r'] }), s('r', 'red'), 0)).toBeNull();
  });

  it('Alternation asks for the color of the turn', () => {
    const at = (steps: number) => ctxOf({ alternating: [0], steps });
    expect(entryBlock(at(0), s('r', 'red'), 0)).toBeNull();
    expect(entryBlock(at(1), s('r', 'red'), 0)).toMatchObject({ kind: 'alternation', color: 'blue' });
    expect(entryBlock(at(1), s('b', 'blue'), 0)).toBeNull();
    expect(entryBlock(at(2), s('p', 'prismatic'), 0)).toBeNull();
  });

  it('Discord refuses the same color across, by the color it stands in', () => {
    const board: (Stone | null)[] = Array(24).fill(null);
    board[0] = s('a', 'red');
    const discord = { discord: [[0, 1]] as [number, number][] };
    expect(entryBlock(ctxOf(discord, board), s('r', 'red'), 1)).toMatchObject({ kind: 'discord', color: 'red', across: 0 });
    expect(entryBlock(ctxOf(discord, board), s('b', 'blue'), 1)).toBeNull();
    expect(entryBlock(ctxOf(discord, board), s('p', 'prismatic'), 1)).toBeNull();
    // The stone across stands on blue glass: it is blue for Discord.
    const glass = { ...discord, stained: [{ pos: 0, color: 'blue' as const }] };
    expect(entryBlock(ctxOf(glass, board), s('r', 'red'), 1)).toBeNull();
    expect(entryBlock(ctxOf(glass, board), s('b', 'blue'), 1)?.kind).toBe('discord');
    // A wild stone across is exempt.
    board[0] = s('p', 'prismatic');
    expect(entryBlock(ctxOf(discord, board), s('r', 'red'), 1)).toBeNull();
  });

  it('lets a stone slide along its own Discord', () => {
    const board: (Stone | null)[] = Array(24).fill(null);
    board[0] = s('a', 'red');
    expect(entryBlock(ctxOf({ discord: [[0, 1]] }, board), board[0]!, 1, 0)).toBeNull();
  });

  it('reads a saved Measure from before the color marks as unmarked', () => {
    const old = { ...clearMeasure(4) } as Partial<MeasureChallenge>;
    delete old.stained; delete old.locked; delete old.discord; delete old.alternating;
    const ctx: EntryContext = { measure: old as MeasureChallenge, board: Array(24).fill(null), wildIds: [], inscriptions: true };
    expect(entryBlock(ctx, s('r', 'red'), 0)).toBeNull();
    expect(hasColorMarks(old as MeasureChallenge)).toBe(false);
  });
});

describe('placing and moving under the color marks', () => {
  it('refuses a locked point, changes nothing and offers it to the right stone', () => {
    const state = table({ hand: [s('r', 'red'), s('b', 'blue')], marks: { locked: [{ pos: 0, color: 'blue' }] } });
    refused(state, placeStone(state, 0, 0), 'locked');
    expect(placeBlock(state, 0, 0)?.text).toBe('Color Lock: blue or wild only');
    expect(placementTargets(state, 0)).not.toContain(0);
    expect(placementTargets(state, 1)).toContain(0);
    // Without a stone in mind, the point is open.
    expect(placementTargets(state)).toContain(0);
    const placed = ok(placeStone(state, 1, 0));
    expect(placed.state.board[0]?.id).toBe('b');
  });

  it('refuses a move into a lock; a stone already there stays and may leave', () => {
    const state = table({ hand: [], board: { 1: s('r', 'red'), 7: s('x', 'red') }, marks: { locked: [{ pos: 0, color: 'blue' }, { pos: 7, color: 'blue' }] } });
    refused(state, moveStone(state, 1, 0), 'locked');
    expect(moveEntryBlock(state, 1, 0)?.kind).toBe('locked');
    expect(moveTargets(state, 1)).not.toContain(0);
    // The red stone standing on the blue lock is not pushed off and can step out.
    expect(moveTargets(state, 7)).toContain(6);
    ok(moveStone(state, 7, 6));
  });

  it('refuses a Discord entry and allows a slide along it', () => {
    const state = table({ hand: [s('r', 'red'), s('b', 'blue')], board: { 0: s('a', 'red') }, marks: { discord: [[0, 1]] } });
    refused(state, placeStone(state, 0, 1), 'discord');
    ok(placeStone(state, 1, 1));
    const slid = ok(moveStone(state, 0, 1));
    expect(slid.state.board[1]?.id).toBe('a');
  });

  it('turns Alternation after every action, discards and free discards included, and never on a refusal', () => {
    const hand = [s('r1', 'red'), s('b1', 'blue'), s('g1', 'green'), s('r2', 'red'), s('b2', 'blue')];
    const bag = [s('k1', 'red'), s('k2', 'blue'), s('k3', 'green'), s('k4', 'red'), s('k5', 'blue'), s('k6', 'green')];
    let state = table({ hand, bag, marks: { alternating: [0, 1, 2, 3, 4, 5, 6, 7] } });
    expect(measure(state).steps).toBe(0);
    refused(state, placeStone(state, 1, 0), 'alternation');
    state = ok(placeStone(state, 0, 0)).state; // red
    expect(measure(state).steps).toBe(1);
    expect(placeBlock(state, 0, 1)?.text).toBe('Alternation: blue or wild now');
    const blue = state.hand.findIndex((stone) => stone.color === 'blue');
    state = ok(placeStone(state, blue, 1)).state;
    expect(measure(state).steps).toBe(2);
    state = ok(discardStone(state, 0)).state;
    expect(measure(state).steps).toBe(3);
    expect(alternationColor(measure(state).steps)).toBe('red');
    // A free discard is still an action for the turn.
    const free = table({ hand: [s('a', 'red'), s('b', 'red')], bag, relics: ['the-wastebasket'], marks: { alternating: [0] } });
    const after = ok(discardStone(free, 0)).state;
    expect(after.actions).toBe(free.actions);
    expect(measure(after).steps).toBe(1);
  });

  it('begins again at red on a restart', () => {
    const state = table({ hand: [s('a', 'red')], marks: { alternating: [0], steps: 2 } });
    expect(measure(restartRound(state)).steps).toBe(0);
  });

  it('lets a wild stone in anywhere', () => {
    const state = table({
      hand: [s('p', 'prismatic'), s('i', 'green', { type: 'prism' })],
      board: { 1: s('a', 'green') },
      marks: { locked: [{ pos: 0, color: 'blue' }], alternating: [2], discord: [[1, 2]], steps: 1 },
    });
    expect(placementTargets(state, 0)).toEqual(expect.arrayContaining([0, 2]));
    expect(placementTargets(state, 1)).toEqual(expect.arrayContaining([0, 2]));
  });

  it('finds a legal action stone by stone, and none when every stone is refused', () => {
    const everywhere = Array.from({ length: 24 }, (_, pos) => pos);
    const stuck = table({ hand: [s('g1', 'green'), s('g2', 'green')], bag: [], marks: { alternating: everywhere } });
    expect(hasLegalAction(stuck)).toBe(false);
    expect(hasLegalAction(table({ hand: [s('g1', 'green'), s('r1', 'red')], bag: [], marks: { alternating: everywhere } }))).toBe(true);
    // A discard is still open while the bag holds a stone.
    expect(hasLegalAction(table({ hand: [s('g1', 'green')], bag: [s('k', 'green')], marks: { alternating: everywhere } }))).toBe(true);
  });

  it('never loses or duplicates a stone through a refusal', () => {
    const state = table({ hand: [s('r', 'red'), s('b', 'blue')], board: { 0: s('a', 'red') }, marks: { locked: [{ pos: 2, color: 'green' }], discord: [[0, 1]] } });
    const before = allStones(state).map((stone) => stone.id).sort();
    for (const result of [placeStone(state, 0, 2), placeStone(state, 0, 1), moveStone(state, 0, 7)]) {
      expect(allStones(result.state).map((stone) => stone.id).sort()).toEqual(before);
    }
  });
});

describe('scoring reads the color where a stone stands', () => {
  it('completes a mill in the glass\'s color, and the preview says so first', () => {
    const plain = table({ hand: [s('b', 'blue')], board: { 0: s('r1', 'red'), 1: s('r2', 'red') } });
    expect(previewPlace(plain, 0, 2)?.mills.length ?? 0).toBe(0);
    const glass = table({ hand: [s('b', 'blue')], board: { 0: s('r1', 'red'), 1: s('r2', 'red') }, marks: { stained: [{ pos: 2, color: 'red' }] } });
    const preview = previewPlace(glass, 0, 2)!;
    expect(preview.mills.map((mill) => mill.color)).toEqual(['red']);
    const result = ok(placeStone(glass, 0, 2));
    expect(result.score?.points).toBe(preview.points);
    expect(result.state.completedMills).toContain(0);
    // The stone is still blue.
    expect(result.state.board[2]?.color).toBe('blue');
  });

  it('breaks a mill when the glass lends the wrong color', () => {
    const state = table({ hand: [s('r3', 'red')], board: { 0: s('r1', 'red'), 1: s('r2', 'red') }, marks: { stained: [{ pos: 1, color: 'green' }] } });
    expect(previewPlace(state, 0, 2)?.mills.length ?? 0).toBe(0);
  });

  it('keeps a prismatic stone wild on the glass', () => {
    const state = table({ hand: [s('r3', 'red')], board: { 0: s('r1', 'red'), 1: s('p', 'prismatic') }, marks: { stained: [{ pos: 1, color: 'green' }] } });
    expect(previewPlace(state, 0, 2)?.mills.map((mill) => mill.color)).toEqual(['red']);
  });

  it('returns a stone\'s own color when it steps off the glass', () => {
    // A blue stone on red glass at 1 steps to 2 and completes [2,3,4] with two blue stones: blue again.
    const state = table({ hand: [], board: { 1: s('b', 'blue'), 3: s('x', 'blue'), 4: s('y', 'blue') }, marks: { stained: [{ pos: 1, color: 'red' }] } });
    expect(previewMove(state, 1, 2)?.mills.map((mill) => mill.color)).toEqual(['blue']);
    const moved = ok(moveStone(state, 1, 2));
    expect(moved.state.board[2]?.color).toBe('blue');
    expect(moved.score?.mills.map((mill) => mill.color)).toEqual(['blue']);
  });

  it('opens a Crimson Seal with a mill made red by the glass', () => {
    const state = table({
      hand: [s('b', 'blue')],
      board: { 0: s('r1', 'red'), 1: s('r2', 'red') },
      marks: { stained: [{ pos: 2, color: 'red' }], seals: [{ pos: 10, kind: 'crimson', open: false }] },
    });
    const result = ok(placeStone(state, 0, 2));
    expect(measure(result.state).seals[0].open).toBe(true);
  });

  it('previews every placement and move exactly on stained boards', () => {
    const colors: Color[] = ['red', 'blue', 'green'];
    for (let seed = 1; seed <= 24; seed++) {
      const pick = (n: number) => colors[(seed * 7 + n * 13) % 3];
      const stain = [0, 3, 9, 14, 20].map((pos, n) => ({ pos, color: colors[(seed + n) % 3] as 'red' | 'blue' | 'green' }));
      let state = table({
        hand: [s(`h${seed}a`, pick(1)), s(`h${seed}b`, pick(2)), s(`h${seed}c`, pick(3))],
        bag: Array.from({ length: 10 }, (_, n) => s(`k${seed}-${n}`, pick(n + 4))),
        board: { 1: s(`b${seed}a`, pick(5)), 2: s(`b${seed}b`, pick(6)), 4: s(`b${seed}c`, pick(7)) },
        marks: { stained: stain },
      });
      for (let turn = 0; turn < 8 && state.phase === 'playing'; turn++) {
        let best: { result: ActionResult; points: number } | null = null;
        for (let index = 0; index < state.hand.length; index++) {
          for (const pos of placementTargets(state, index)) {
            const preview = previewPlace(state, index, pos);
            const result = placeStone(state, index, pos);
            expect(result.ok).toBe(true);
            expect(result.score?.points ?? 0, `seed ${seed} place ${index}->${pos}`).toBe(preview?.points ?? 0);
            if (!best || (preview?.points ?? 0) > best.points) best = { result, points: preview?.points ?? 0 };
          }
        }
        for (let from = 0; from < state.board.length; from++) {
          for (const to of moveTargets(state, from)) {
            const preview = previewMove(state, from, to);
            const result = moveStone(state, from, to);
            expect(result.score?.points ?? 0, `seed ${seed} move ${from}->${to}`).toBe(preview?.points ?? 0);
          }
        }
        if (!best) break;
        state = best.result.state;
      }
    }
  }, 30_000);
});

describe('the color marks in words', () => {
  it('explains a stone on glass, a lock, the turn and a Discord at a point', () => {
    const marks = { ...clearMeasure(4), kind: 'affliction' as const, stained: [{ pos: 2, color: 'red' as const }], locked: [{ pos: 5, color: 'green' as const }], alternating: [7], discord: [[0, 1]] as [number, number][], steps: 1 };
    const board: (Stone | null)[] = Array(24).fill(null);
    board[2] = s('b', 'blue');
    board[0] = s('r', 'red');
    expect(pointNotes(marks, 2, board).find((note) => note.name === 'Stained Glass')?.text).toMatch(/The blue stone here counts as red while it stands here\./);
    expect(pointNotes(marks, 5, board).find((note) => note.name === 'Color Lock')?.text).toBe(colorRule('locked', 'green'));
    expect(pointNotes(marks, 7, board).find((note) => note.name === 'Alternation')?.text).toMatch(/Now blue\. After your next action, green; then red\./);
    expect(pointNotes(marks, 1, board).find((note) => note.name === 'Discord')?.text).toMatch(/Across it now: red, so red stones cannot enter here unless wild\./);
    expect(colorMarksLine(marks, (pos) => String(pos + 1))).toBe('Stained Glass, red at 3 · Color Lock, green at 6 · Alternation at 8, now blue · Discord on 1–2');
    expect(prismaticCutNote(marks, 5)).toMatch(/past the Color Lock/);
    expect(prismaticCutNote(marks, 2)).toMatch(/stays wild under the glass/);
    expect(prismaticCutNote({ ...marks, dormant: [5] }, 5)).toContain('Dormancy disables The Prism Cut');
    expect(prismaticCutNote({ ...marks, omens: ['unwritten'] }, 5)).toBe('');
    expect(prismaticCutNote(marks, 12)).toBe('');
  });

  it('names every color Affliction', () => {
    for (const kind of COLOR_KINDS) expect(AFFLICTION_DEFS[kind].effect.length).toBeGreaterThan(40);
  });
});

describe('the color marks as they are drawn, over a thousand seeds', () => {
  it('keep every invariant, stay deterministic and fall in order of rarity', () => {
    const seen = { stained: 0, locked: 0, discord: 0, alternating: 0 };
    let measures = 0;
    for (let seed = 1; seed <= 1000; seed++) {
      const boardId = BOARD_IDS[seed % BOARD_IDS.length];
      const geometry = boardOf(boardId);
      const source = { seed, boardId, enabled: true, ...drawSchedule(seed), combinedFrom: null };
      for (let round = 2; round <= 9; round++) {
        const drawn = prepareMeasure(source, round);
        measures += 1;
        if (seed <= 50) expect(prepareMeasure(source, round)).toEqual(drawn);
        const where = `${boardId}/${seed}/${round}`;
        const stained = drawn.stained ?? [];
        const locked = drawn.locked ?? [];
        const alternating = drawn.alternating ?? [];
        const discord = drawn.discord ?? [];
        if (stained.length) seen.stained += 1;
        if (locked.length) seen.locked += 1;
        if (discord.length) seen.discord += 1;
        if (alternating.length) seen.alternating += 1;
        const fields: Partial<Record<keyof typeof AFFLICTION_DEFS, readonly unknown[]>> = {
          stained: stained.filter(p => !p.fading), fading: stained.filter(p => p.fading), locked, discord, alternating,
        };
        for (const kind of COLOR_KINDS) {
          if (fields[kind]?.length) expect(introducedBy(kind, round), `${where} ${kind}`).toBe(true);
        }
        if (!hasColorMarks(drawn)) continue;
        // One point carries at most one mark of any kind, and Discord stays clear of the closed and colored points.
        const points = [...stained.map((p) => p.pos), ...locked.map((p) => p.pos), ...alternating, ...drawn.sealed, ...drawn.seals.map((seal) => seal.pos)];
        expect(new Set(points).size, where).toBe(points.length);
        const marks = stained.length + locked.length;
        for (const color of ['red', 'blue', 'green'] as const) {
          expect([...stained, ...locked].filter((p) => p.color === color).length, where).toBeLessThanOrEqual(colorCapFor(marks));
        }
        for (const [a, b] of discord) {
          expect(geometry.neighbors[a], where).toContain(b);
          expect(drawn.severed.some(([x, y]) => x === a && y === b), where).toBe(false);
        }
        const report = drawn.report!;
        expect(report.opening ?? 1, where).toBeGreaterThanOrEqual(0.5);
        for (const color of ['red', 'blue', 'green'] as const) expect(report.colorMills?.[color] ?? 0, where).toBeGreaterThan(0);
      }
    }
    expect(measures).toBe(8000);
    expect(seen.stained).toBeGreaterThan(seen.locked);
    expect(seen.locked).toBeGreaterThan(seen.discord);
    expect(seen.discord).toBeGreaterThan(seen.alternating);
    expect(seen.alternating).toBeGreaterThan(0);
  }, 120_000);
});
