// npx vite-node scripts/check-discards.ts
// Sweep each relic and inscription in a final-action discard with a forced Sundial payout.
import { deepStrictEqual, equal } from 'node:assert/strict';
import { RELIC_IDS, SPECIAL_TYPES, repeatCut } from '../src/game/defs';
import { allStones, createRun, discardPockets, discardStone, previewDiscard, setTarget } from '../src/game/game';
import { reckon, totalOf } from '../src/reckoning';

const initial = setTarget(createRun(137, { challenges: false, keepsakes: false }), 60);
initial.auspices = [];
initial.actions = 1;
initial.interestRemainder = 9;
initial.memory = { ...initial.memory, actionNumber: 3, sundial: { start: 1, exact: '60' } };
initial.relics = ['sundial', 'survivor', 'three-pockets', 'the-pelican', 'the-inkwell',
  'the-pawnbroker', 'compound-interest', 'scavenger', 'the-phoenix'];
initial.hand[0].color = 'green';
initial.hand[1].color = 'red';
initial.hand[2].color = 'blue';

let cases = 0;
for (const relic of RELIC_IDS) for (const type of SPECIAL_TYPES) for (const triple of [false, true]) {
  const game = structuredClone(initial);
  game.relics.push(relic);
  Object.assign(game.hand[0], { baseValue: 17, type, enhancements: repeatCut(type) ? [type] : [] });
  // Empty the bag on the last draw so a Pelican return can also meet a Phoenix revival.
  game.bag.length = triple ? 3 : 1;
  const before = JSON.stringify(game);
  try {
    const result = triple ? discardPockets(game, [0, 1, 2]) : discardStone(game, 0);
    equal(result.ok, true);
    if (!triple) deepStrictEqual(previewDiscard(game, 0), result);
    equal(JSON.stringify(game), before);
    equal(result.outcome, 'win');
    equal(result.state.relicGrowth?.survivor, relic === 'survivor' ? 100 : 50);
    equal(result.state.relicGrowth?.scavenger, (triple ? 15 : 5) * (relic === 'scavenger' ? 2 : 1));
    const beats = reckon(result);
    equal(totalOf(beats), BigInt(result.score!.exact));
    const stones = allStones(result.state);
    deepStrictEqual(stones.map(s => s.id).sort(), allStones(game).map(s => s.id).sort());
    const grown = beats.flatMap(b => b.kind === 'growth' ? b.stones : []);
    equal(grown.length, triple ? 4 : 2);
    for (const gain of grown) {
      equal(gain.before, allStones(game).find(s => s.id === gain.stoneId)?.baseValue);
      equal(gain.after, stones.find(s => s.id === gain.stoneId)?.baseValue);
    }
  } catch (error) {
    console.error({ relic, type, triple });
    throw error;
  }
  cases++;
}
console.log(`${cases} discard fixtures passed across ${RELIC_IDS.length} relics and ${SPECIAL_TYPES.length} inscriptions.`);
