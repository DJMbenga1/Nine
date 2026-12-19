// Run with npx vite-node scripts/check-interactions.ts. This sweeps pairs in a
// scoring fixture, not every condition needed to trigger every relic.
import { deepStrictEqual, equal } from 'node:assert/strict';
import { BOARD_IDS, boardOf } from '../src/game/boards';
import type { GameState } from '../src/game/types';
import { ENGRAVING_IDS, RELIC_IDS, SPECIAL_TYPES, repeatCut, repeatMark, uniqueRelics } from '../src/game/defs';
import { allStones, createRun, editMeasure, moveStone, placeStone, previewMove, previewPlace, setTarget } from '../src/game/game';
import { INTRINSIC_IDS } from '../src/game/intrinsic';
import { reckon, totalOf } from '../src/reckoning';

function check(game: GameState, to: number, from?: number) {
  const before = JSON.stringify(game);
  const ids = allStones(game).map(s => s.id).sort();
  const preview = from === undefined ? previewPlace(game, 0, to) : previewMove(game, from, to);
  const result = from === undefined ? placeStone(game, 0, to) : moveStone(game, from, to);
  equal(result.ok, true);
  equal(JSON.stringify(game), before, 'input mutated');
  deepStrictEqual(result.score, preview);
  equal(totalOf(reckon(result)), BigInt(result.score!.exact));
  // Only Unstable can permanently remove a stone in these fixtures.
  // The Black Testament keeps even shattered stones in the collection.
  const lost = game.relics.includes('black-testament') ? [] : result.score!.shattered ?? [];
  deepStrictEqual(allStones(result.state).map(s => s.id).sort(), ids.filter(id => !lost.includes(id)));
}

const initial = setTarget(createRun(137, { challenges: false, keepsakes: false }), Number.MAX_SAFE_INTEGER);
initial.auspices = [];
let cases = 0;
for (const [index, first] of RELIC_IDS.entries()) {
  for (const second of RELIC_IDS.slice(index)) {
    if (first === second && uniqueRelics.has(first)) continue;
    const game = structuredClone(initial);
    game.relics = [first, second];
    for (const [i, pos] of [0, 2, 9, 17, 1].entries()) {
      const piece = pos === 1 ? game.hand[0] : game.bag.pop()!;
      if (pos !== 1) game.board[pos] = piece;
      const type = SPECIAL_TYPES[(cases + i) % SPECIAL_TYPES.length];
      const intrinsic = INTRINSIC_IDS[(cases + 3 * i) % INTRINSIC_IDS.length];
      const mark = ENGRAVING_IDS[(cases + 5 * i) % ENGRAVING_IDS.length];
      Object.assign(piece, { color: 'red', intrinsic, type, enhancements: repeatCut(type) ? [type] : [] });
      game.engravings[pos] = repeatMark(mark) ? [mark, mark] : [mark];
    }
    try {
      check(game, 1);
    } catch (error) {
      console.error({ cases, first, second });
      throw error;
    }
    cases++;
  }
}
console.log(`${cases} scoring fixtures passed across ${RELIC_IDS.length} relics, ${INTRINSIC_IDS.length} natures, ${SPECIAL_TYPES.length} inscriptions and ${ENGRAVING_IDS.length} engravings.`);

// Every inscription and engraving combination also gets a slide under a large
// rack. Rotate the Omen and use two active partners so a Prism can form a mill.
let slides = 0;
for (const board of BOARD_IDS) {
  const geometry = boardOf(board);
  const [a, to, b] = geometry.mills.find(line => geometry.neighbors[line[1]].some(pos => !line.includes(pos)))!;
  const from = geometry.neighbors[to].find(pos => pos !== a && pos !== b)!;
  for (const type of SPECIAL_TYPES) for (const mark of ENGRAVING_IDS) {
    const game = setTarget(createRun(137, { board, challenges: false, keepsakes: false }), Number.MAX_SAFE_INTEGER);
    game.relics = ['the-alchemical-marriage', 'the-last-word', 'the-last-word', 'hall-of-mirrors',
      'the-collectors-eye', 'the-collectors-eye', 'accord', 'accord', 'the-red-king', 'master-mason',
      'looking-glass', 'redoubled', 'the-single-cut', 'the-rosetta-stone', 'sympathetic-cut'];
    for (const [pos, intrinsic] of [[a, 'eternal'], [b, 'ruby'], [from, 'mirror']] as const) {
      const piece = game.bag.pop()!;
      game.board[pos] = { ...piece, color: 'red', intrinsic, type: pos === from ? type : 'sapphire',
        enhancements: pos === from && repeatCut(type) ? [type] : [] };
    }
    game.engravings[to] = repeatMark(mark) ? [mark, mark] : [mark];
    const omen = (['closed-eye', 'black-sun', 'unwritten', 'eclipse', null] as const)[slides % 5];
    try {
      check(omen ? editMeasure(game, m => ({ ...m, omens: [omen] })) : game, to, from);
    } catch (error) {
      console.error({ board, type, mark, omen });
      throw error;
    }
    slides++;
  }
}
console.log(`${slides} stacked slide fixtures passed across ${BOARD_IDS.length} boards.`);
