import { describe, expect, it, vi } from 'vitest';
import { BOARD_IDS, HIDDEN_BOARD_IDS, boardOf, completeMillIds, emptyBoard } from '../src/game/board';
import { MARK_DEGREE, canSacrifice, drawSchedule, prepareMeasure } from '../src/game/challenge';
import { NO_SUPPRESSION, OMEN_DEFS, suppressionOf } from '../src/game/omens';
import {
  closedNow, createRun, discardStone, editMeasure, keyTargets, moveStone, moveTargets,
  placeStone, placementTargets, previewMove, previewPlace, unlockAffliction,
} from '../src/game/game';
import type { GameState, MeasureChallenge, Stone } from '../src/game/types';
import { boardLayer, layerKey, legend } from '../src/omenview';
import { pointNotes } from '../src/omens';
import { stone } from './helpers';
import { createPlaylog } from '../src/playlog';
import { saveAttempt, loadAttempt } from '../src/attempt';

const geometry = boardOf('classic');
const red = (id: string) => stone({ id, intrinsic: 'stone' });
const ember = stone({ id: 'fire', intrinsic: 'ember' });
function table(marks: Partial<MeasureChallenge>, positions: number[], hand = red('hand')): GameState {
  const run = createRun(11, { challenges: false, keepsakes: false });
  const board = emptyBoard(geometry);
  for (const p of positions) board[p] = red('s' + p);
  return editMeasure({
    ...run, board, hand: [hand], bag: [red('next'), red('later')], auspices: [],
    completedMills: completeMillIds(board, run.engravings, geometry), actions: 20, target: 1000000, targetExact: '1000000',
  }, m => ({ ...m, kind: 'affliction', severity: 'minor', ...marks }));
}

describe('marks on the Degree ladder', () => {
  it('draws each rule from its own Degree and keeps it in the pool, on every board', () => {
    expect(new Set(Object.values(MARK_DEGREE)).size).toBe(10);
    for (const boardId of [...BOARD_IDS, ...HIDDEN_BOARD_IDS]) {
      const first = new Map<string, number>();
      const final = new Set<string>();
      for (const degree of [0, ...Object.values(MARK_DEGREE)] as number[]) {
        for (let seed = 1; seed <= 115; seed++) {
          const source = { boardId, degree, seed, enabled: true, ...drawSchedule(seed), stones: [ember], combinedFrom: null };
          const m = prepareMeasure(source, 8);
          const ids = [...m.afflictions, ...m.seals.map(s => s.kind)];
          for (const id of ids) {
            if (!first.has(id)) first.set(id, degree);
            if (degree === 18) final.add(id);
          }
          if (m.report.opening! < 0.5 || !m.afflictions.length || m.afflictions.length > 3) throw new Error(JSON.stringify(m));
          if (seed === 1) expect(prepareMeasure(source, 8)).toEqual(m);
        }
      }
      for (const [kind, degree] of Object.entries(MARK_DEGREE)) {
        expect(first.get(kind), boardId + ' ' + kind).toBe(degree);
        expect(final.has(kind), boardId + ' ' + kind).toBe(true);
      }
    }
  }, 30000);

  it('excludes marks disabled by an Omen and never asks an ordinary bag for a sacrifice', () => {
    for (let seed = 1; seed <= 150; seed++) {
      for (const id of ['fixed-form', 'great-silence'] as const) {
        const source = { seed, degree: 18, boardId: 'classic' as const, enabled: true, ...drawSchedule(seed), combinedFrom: null, schedule: [id, id, id] };
        const m = prepareMeasure(source, 6);
        expect(m.omens).toContain(id);
        expect(m.seals.some(s => s.kind === 'sacrificial')).toBe(false);
        if (OMEN_DEFS[id].rules.fixed) {
          expect(m.afflictions.some(k => ['undercroft', 'ratchet', 'ash'].includes(k))).toBe(false);
          expect(m.seals.some(s => s.kind === 'pilgrim')).toBe(false);
        } else expect(m.afflictions).not.toContain('weir');
      }
    }
    expect(canSacrifice([ember], suppressionOf(['pale-stone'], 'ember'))).toBe(false);
    expect(canSacrifice([stone({ id:'u', type:'unstable', enhancements:[] })], NO_SUPPRESSION)).toBe(true);
  });
});

describe('the new marks in play', () => {
  it('a Capstone requires a mill through the destination after vacating the origin', () => {
    const g = table({ capstone: [1] }, [0, 2, 9]);
    expect(moveTargets(g, 0)).not.toContain(1);
    expect(moveStone(g, 0, 1).ok).toBe(false);
    expect(moveTargets(g, 9)).toContain(1);
    expect(previewMove(g, 9, 1)?.mills).toHaveLength(1);
    expect(previewPlace(g, 0, 1)?.mills).toHaveLength(1);
    const bad = table({ capstone: [1] }, [0, 2], stone({ id:'blue', color:'blue' }));
    expect(placementTargets(bad, 0)).not.toContain(1);
    expect(placeStone(bad, 0, 1).reason).toBe('capstone');
  });

  it('an Undercroft accepts a slide, including its preview, but never a hand stone', () => {
    const g = table({ undercroft: [1] }, [0, 2, 9]);
    expect(previewPlace(g, 0, 1)).toBeNull();
    expect(placeStone(g, 0, 1).reason).toBe('undercroft');
    expect(moveStone(g, 9, 1).score).toEqual(previewMove(g, 9, 1));
  });

  it('Wet Ash dries after one intervening action, and one discard opens every bowl', () => {
    const g = table({ ash: [1], offering: [4, 5] }, [0, 1, 2]);
    const left = moveStone(g, 1, 9).state;
    expect(moveTargets(left, 9)).not.toContain(1);
    expect(closedNow(left)).toEqual(new Set([1, 4, 5]));
    const dry = discardStone(left, 0).state;
    expect(closedNow(dry).size).toBe(0);
    expect(moveStone(dry, 9, 1).ok).toBe(true);
    expect(closedNow(g)).toEqual(new Set([4, 5]));
  });

  it('Vigil silences the arrival alone, including its nature, then allows it to score', () => {
    const g = table({ vigil: [0] }, [1, 2], ember);
    const action = placeStone(g, 0, 0);
    expect(action.score).toEqual(previewPlace(g, 0, 0));
    expect(action.score?.mills[0].parts.find(p => p.position === 0)?.amount).toBe(0);
    expect(action.state.board[0]?.id).toBe('fire');
    const out = moveStone(action.state, 1, 9).state;
    expect(moveStone(out, 9, 1).score?.burnt).toContain('fire');
  });

  it('a wild stone on Vigil can still form a mill on its first action', () => {
    const g = table({ vigil: [2] }, [0, 1], stone({ id:'blue', color:'blue' }));
    g.engravings[2] = ['prismatic'];
    const action = placeStone(g, 0, 2);
    expect(action.score?.mills[0].color).toBe('red');
    expect(action.score?.mills[0].parts.find(p => p.position === 2)?.amount).toBe(0);
  });

  it('the Weir passes a pulse only toward its designated standing line', () => {
    for (const to of [0, 1]) {
      const g = table({ weir: [{ pos: 2, to }] }, [0, 1, 2, 3]);
      const action = placeStone(g, 0, 4);
      expect(action.score?.resonance.map(r => r.millId)).toEqual(to === 0 ? [0] : []);
    }
  });

  it('the Ratchet reverses on forming a mill, with no change on preview', () => {
    const g = table({ ratchet: [[0, 1]] }, [0, 1]);
    const before = layerKey(g.challenge.measure, g.board);
    previewPlace(g, 0, 2);
    expect(g.challenge.measure.ratchet).toEqual([[0, 1]]);
    const made = placeStone(g, 0, 2).state;
    expect(made.challenge.measure.ratchet).toEqual([[1, 0]]);
    expect(layerKey(made.challenge.measure, made.board)).not.toEqual(before);
    const out = moveStone(made, 1, 9).state;
    expect(moveTargets(out, 0)).not.toContain(1);
    expect(moveStone(out, 0, 1).ok).toBe(false);
    expect(moveTargets(table({ ratchet: [[1, 0]] }, [1]), 1)).toContain(0);
  });

  it('centres the Ratchet between the Labyrinth’s closest sockets and turns it with the groove', () => {
    const labyrinth = boardOf('labyrinth');
    const draw = (a: number, b: number) => boardLayer(
      table({ ratchet: [[a, b]] }, []).challenge.measure, labyrinth, emptyBoard(labyrinth),
    );
    expect(draw(24, 25)).toContain('translate(46.5 43) scale(0.5)');
    expect(draw(25, 24)).toContain('translate(46.5 43) rotate(180) scale(0.5)');
  });

  it('Fading Glass resolves the mill first, then changes the standing lines without dyeing the stone', () => {
    const g = table({ stained: [{ pos: 1, color: 'red', fading: true }] }, [0, 2], stone({ id:'jade', color:'green' }));
    const action = placeStone(g, 0, 1);
    expect(action.score).toEqual(previewPlace(g, 0, 1));
    expect(action.score?.mills[0].color).toBe('red');
    expect(action.state.board[1]?.color).toBe('green');
    expect(action.state.challenge.measure.stained[0].color).toBe('blue');
    expect(action.state.completedMills).toEqual([]);
    expect(g.challenge.measure.stained[0].color).toBe('red');
  });

  it('turns Fading Glass twice after a Double Mill and scores both in the original color', () => {
    const g = table({ stained: [{ pos: 2, color: 'red', fading: true }] }, [0, 1, 3, 4]);
    const result = placeStone(g, 0, 2);
    expect(result.score?.mills.map(m => m.color)).toEqual(['red', 'red']);
    expect(result.state.challenge.measure.stained[0].color).toBe('green');
    expect(result.state.completedMills).toEqual([]);
  });

  it('Pilgrim counts distinct stones even on quiet slides', () => {
    const g = table({ seals: [{ pos: 7, kind: 'pilgrim', open: false }] }, [1, 3, 5]);
    let moving = g;
    const artwork = (game: GameState) => {
      const m = game.challenge.measure;
      return [layerKey(m, game.board), boardLayer(m, geometry, game.board), legend(m)[0].icon];
    };
    for (const [a, b, distinct] of [[1, 9, true], [9, 1, false], [3, 11, true]] as const) {
      const before = artwork(moving);
      moving = moveStone(moving, a, b).state;
      artwork(moving).forEach((value, i) => expect(value !== before[i]).toBe(distinct));
    }
    expect(closedNow(moving).has(7)).toBe(true);
    expect(moving.challenge.measure.pilgrims).toEqual(['s1','s3']);
    const last = moveStone(moving, 5, 13);
    expect(last.opened?.[0].kind).toBe('pilgrim');
    expect(closedNow(last.state).has(7)).toBe(false);
  });

  it('Sacrificial requires burnout, shattering or absorption, not a discard or a protected Ember', () => {
    const g = table({ seals: [{ pos: 7, kind: 'sacrificial', open: false }] }, [0, 1], ember);
    expect(closedNow(discardStone(g, 0).state).has(7)).toBe(true);
    expect(placeStone(g, 0, 2).opened?.[0].kind).toBe('sacrificial');
    g.engravings[2] = ['sanctuary'];
    expect(placeStone(g, 0, 2).opened).toBeUndefined();
  });

  it('opens for shattering and for absorption', () => {
    for (const stoneInHand of [stone({ id: 'u', type: 'unstable' }), stone({ id: 'e', intrinsic: 'eclipse' })]) {
      const g = table({ seals: [{ pos: 7, kind: 'sacrificial', open: false }] }, [0, 1], stoneInHand);
      const action = placeStone(g, 0, 2);
      expect(action.score?.removed.length).toBeGreaterThan(0);
      expect(action.opened?.[0].kind).toBe('sacrificial');
    }
  });

  it('saves a wet point, a moving arrow, a tinted pane and Pilgrim progress', () => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
    });
    try {
      const run = createRun(42, { degree: 18, keepsakes: false, challenges: false });
      const game = editMeasure(run, m => ({ ...m, kind: 'affliction', ash: [0], wet: [0],
        stained: [{ pos: 2, color: 'green', fading: true }], weir: [{ pos: 6, to: 2 }], ratchet: [[5, 4]],
        seals: [{ pos: 3, kind: 'pilgrim', open: false }], pilgrims: [run.hand[0].id],
      }));
      expect(saveAttempt({ game, playlog: createPlaylog(), chain: 0, chainHeld: false, bestChain: 0, actionCount: 1, purchases: 0 })).toBe(true);
      expect(loadAttempt()?.game.challenge.measure).toEqual(game.challenge.measure);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('shows each mark and lets the Black Key remove it', () => {
    const g = table({ vigil:[0], ash:[1], wet:[1], undercroft:[2], offering:[3], capstone:[4],
      weir:[{pos:6,to:2}], ratchet:[[7,0]], stained:[{ pos:8, fading:true, color:'red' }] }, []);
    g.relics = ['the-black-key'];
    const m = g.challenge.measure;
    expect(legend(m)).toHaveLength(8);
    expect(boardLayer(m, geometry, g.board)).not.toMatch(/NaN|undefined/);
    expect(keyTargets(g)).toHaveLength(8);
    for (const target of keyTargets(g)) {
      expect(pointNotes(m, target.pos ?? 7, g.board).length).toBeGreaterThan(0);
      const action = unlockAffliction(g, target);
      expect(action.ok).toBe(true);
      expect(legend(action.state.challenge.measure)).toHaveLength(7);
    }
  });
});
