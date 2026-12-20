// Run with npx vite-node scripts/check-formation-effects.ts.
// Exercise combined effects on a shared, supporting or closing stone. A
// movement-only ability may be present without triggering in these fixtures.
import { deepStrictEqual, equal, ok } from 'node:assert/strict';
import { boardOf } from '../src/game/board';
import { ENGRAVING_DEFS, STONE_TYPES } from '../src/game/defs';
import { INTRINSIC_IDS } from '../src/game/intrinsic';
import { allStones, createRun, moveStone, placeStone, previewMove, previewPlace } from '../src/game/game';
import type { EngravingId, FormationId } from '../src/game/types';
import { reckon, totalOf } from '../src/reckoning';
import { arrange, asOrdinary } from '../tests/helpers';

const setups: Record<FormationId, { points: number[]; to: number; test: number; from?: number }> = {
  simple: { points: [0, 1], to: 2, test: 2 },
  restoration: { points: [0, 1], to: 2, test: 1 },
  linked: { points: [0, 1, 2, 3], to: 4, test: 1 },
  double: { points: [0, 1, 3, 4], to: 2, test: 2 },
  reflection: { points: [0, 1, 2, 4, 5], to: 6, test: 1 },
  bridge: { points: [6, 7, 0, 22, 23, 16], to: 15, test: 7 },
  spectrum: { points: [0, 1, 2, 8, 9, 10, 16, 17], to: 18, test: 9 },
  'perfect-ring': { points: [0, 1, 2, 3, 4, 5, 6], to: 7, test: 2 },
  exchange: { points: [0, 1, 2, 8, 10], from: 1, to: 9, test: 8 },
};

const marks = Object.keys(ENGRAVING_DEFS) as EngravingId[];
const initial = asOrdinary(createRun(17, { challenges: false, keepsakes: false }));
let checked = 0;
for (const [formation, { points, to, from, test }] of Object.entries(setups)) {
  for (const intrinsic of INTRINSIC_IDS) for (const type of STONE_TYPES) for (const mark of marks) {
    const run = structuredClone(initial);
    const pieces = allStones(run);
    const positions = [...points, to];
    const subject = pieces[positions.indexOf(test)];
    for (const [i, point] of positions.entries()) {
      pieces[i].color = formation !== 'spectrum' ? 'red' : point < 8 ? 'green' : point < 16 ? 'blue' : 'red';
      pieces[i].intrinsic = point === (from ?? to) && point !== test ? 'eternal' : 'stone';
    }
    Object.assign(subject, { intrinsic, type, baseValue: 30 });
    const state = arrange(run, {
      hand: [pieces[points.length].id],
      board: Object.fromEntries(points.map((p, i) => [p, pieces[i].id])),
      relics: [], target: 999999, firstMillScored: true,
    });
    state.scoredLines = formation === 'restoration' ? [0] : state.completedMills.slice();
    state.engravings[test] = [mark];
    try {
      const preview = from == null ? previewPlace(state, 0, to) : previewMove(state, from, to);
      const result = from == null ? placeStone(state, 0, to) : moveStone(state, from, to);
      ok(preview && result.ok);
      deepStrictEqual(result.score, preview);
      equal(totalOf(reckon(result)), BigInt(preview.exact));
      ok(preview.mills.some(m => m.formation === formation));
      // The test stone is either shared, on the closing line, or an older
      // partner of a closing Eternal. Only a direct score wakes Echo.
      const direct = preview.mills.some(m => boardOf(run.boardId).mills[m.millId].includes(test));
      const burns = intrinsic === 'ember' ? 3 : 1;
      const repeat = test !== (from ?? to) ? 1 : 0;
      const count = burns + (mark === 'echo' && direct ? 2 : 0) + repeat;
      equal(preview.mills.flatMap(m => m.parts).filter(p => p.stoneId === subject.id).length, count);
      const paid = (source: string) => preview.money.filter(g => g.source === source && g.stoneId === subject.id)
        .reduce((sum, g) => sum + g.amount, 0);
      const placed = from == null && test === to;
      equal(paid('Gold'), intrinsic === 'gold' ? count + (placed ? 2 : 0) : 0);
      equal(paid('Gilded'), type === 'golden' ? count + (placed ? 1 : 0) : 0);
      equal(paid('Coffer'), mark === 'gilded' ? 2 * count : 0);
      const growth = preview.rubyGains.filter(g => g.stoneId === subject.id && (!g.label || g.label === 'Pearl'));
      equal(growth.reduce((sum, g) => sum + g.amount, 0),
        count * ((intrinsic === 'ruby' ? 10 : 0) + (type === 'ruby' ? 10 : 0)));
      checked++;
    } catch (error) {
      console.error({ formation, intrinsic, type, mark });
      throw error;
    }
  }
  console.log(formation, checked);
}
