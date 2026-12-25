// npx vite-node scripts/balance/flat-audit.ts > /tmp/ninefold.csv
// Paired single-action comparisons. No shop rolls, acquisition effects or future value.
import { BOARD_IDS, boardOf, emptyBoard } from '../../src/game/board';
import { ENGRAVING_DEFS, ENGRAVING_IDS, FORMATION_DEFS, FORMATION_IDS, PRICES, RELIC_DEFS, RELIC_IDS, SPECIAL_TYPES, STONE_DEFS, inscriptionPrice, relicPrice } from '../../src/game/defs';
import { INSTRUMENT_DEFS, INSTRUMENT_IDS } from '../../src/game/instruments';
import { INTRINSIC_DEFS, INTRINSIC_IDS, SHOP_RARITY_WEIGHTS } from '../../src/game/intrinsic';
import { evaluateTransition, type ScoreQuery } from '../../src/game/scoring';
import type { Stone } from '../../src/game/types';

function fixture(points: number[], previous: number[], patch: Partial<ScoreQuery> = {}): ScoreQuery {
  const board = emptyBoard();
  for (const p of points) board[p] = { id: 's' + p, baseValue: 10, type: 'ordinary', color: p >= 8 && p < 11 ? 'blue' : 'red' };
  return { board, previousCompleted: previous, scoredLines: previous, relics: [], millUpgrade: 0,
    firstMillScored: !!previous.length, action: 'place', placedStoneId: 's' + points[points.length-1], movedStoneId: null, ...patch };
}

const three = [0,1,2,8,9,10,16,17,18];
const stack: Partial<ScoreQuery> = {
  mastery: {simple: 3}, breakthroughs: {simple: 1}, relics: ['glass-house','the-tripod'],
};
const spectrum = fixture(three, [0,4]);
const rich = fixture([0,1,2], []);
const junction = fixture([0,1,2,3,4],[0]);
const scenarios = {
  Simple: fixture([0,1,2], []),
  Linked: fixture([0,1,2,3,4], [0]),
  Double: fixture([1,2,6,7,0], []),
  Restoration: fixture([0,1,2], [], { scoredLines: [0], firstMillScored: true }),
  Exchange: fixture([0,1,11,19,3], [0], {action: 'move', movedFrom: 2, movedStoneId: 's3', placedStoneId: null}),
  Bridge: fixture([0,1,2,4,5,6,3], [0,2], { reflectionAwarded: true }),
  Spectrum: { ...spectrum, board: spectrum.board.map((s,i) => s && i >= 16 ? { ...s, color: 'green' as const } : s) },
  Reflection: fixture([0,1,2,4,5,6],[0]),
  Ring: fixture([0,1,2,3,4,5,6,7],[0,1,2], { reflectionAwarded: true }),
  Junction: junction,
  HighJunction: {...junction, mastery: {linked: 5}, breakthroughs: {linked: 1}},
  Base50: {...rich, ...change(rich,2,{baseValue:50})},
  First: fixture([0,1,2], [], stack),
  Second: fixture(three.slice(0,6), [0], stack),
  Third: fixture(three, [0,4], stack),
};


// On an empty board, give every printed line and every possible finishing point equal weight.
// Report mean raw gains separately so uncommon geometries cannot hide a weak Classic result.
for (const id of BOARD_IDS) {
  const geometry = boardOf(id);
  const totals = [0,0,0,0];
  let count = 0;
  for (const line of geometry.mills) {
    for (const end of line) {
      const board = emptyBoard(geometry);
      for (const p of line) board[p] = { id: 's'+p, color: 'red', type: 'ordinary', baseValue: 10 };
      const q = { ...fixture([],[]), board, geometry, placedStoneId: 's'+end };
      const before = evaluateTransition(q).points;
      const cases: Partial<ScoreQuery>[] = [{relics:['master-mason']}, {relics:['crossroads']}, {relics:['mortar']}, change(q,end,{type:'emerald'})];
      cases.forEach((patch,i) => totals[i] += evaluateTransition({...q,...patch}).points - before);
      count++;
    }
  }
  console.error(id, count, 'finishes. Mason, Crossroads, Mortar, Emerald:', ...totals.map(t => (t/count).toFixed(1)));
}

const values = Object.values(scenarios);
const base = values.map(q => evaluateTransition(q).points);
function row(...items: (number|string)[]) {
  console.log(items.map(v => typeof v === 'number' ? v : '"' + v.replaceAll('"','""') + '"').join(','));
}
row('Source','Item','Price','Rule',...Object.keys(scenarios));
row('Control','Total points','','All other rows show changes in action points',...base);
function compare(kind: string, name: string, price: string|number, rule: string, patch: (q: ScoreQuery, p: number) => Partial<ScoreQuery>) {
  row(kind,name,price,rule,...values.map((q,i) => {
    const p = q === scenarios.Junction || q === scenarios.HighJunction ? 2 : q.board.findIndex(s => s?.id === (q.placedStoneId ?? q.movedStoneId));
    return evaluateTransition({...q,...patch(q,p)}).points - base[i];
  }));
}
function change(q: ScoreQuery, p: number, add: Partial<Stone>) {
  return {board: q.board.map((s,i) => s && i === p ? {...s,...add} : s)};
}
for (const id of RELIC_IDS) {
  const d = RELIC_DEFS[id];
  compare('Relic',d.name,relicPrice(id),d.effect,q => ({relics:[...new Set([...q.relics,id])]}));
}
for (const id of ENGRAVING_IDS) {
  const d = ENGRAVING_DEFS[id];
  compare('Engraving',d.name,d.price,d.effect,(q,p) => ({engravings:q.board.map((_,i) => i === p ? [id] : [])}));
}
for (const type of SPECIAL_TYPES) {
  const d = STONE_DEFS[type];
  compare('Inscription',d.name,inscriptionPrice(type),d.ability,(q,p) => change(q,p,{type}));
}
for (const intrinsic of INTRINSIC_IDS) {
  const d = INTRINSIC_DEFS[intrinsic];
  compare('Nature',d.name,SHOP_RARITY_WEIGHTS.find(r => r.rarity === d.rarity)!.price,d.ability,(q,p) => change(q,p,{intrinsic}));
}
compare('Service','Polish',PRICES.polish,'+10 base value',(q,p) => change(q,p,{baseValue:q.board[p]!.baseValue + 10}));
for (const id of FORMATION_IDS) {
  compare('Study',FORMATION_DEFS[id].name,PRICES.mastery,'One extra mastery level',q => ({mastery:{...q.mastery,[id]:(q.mastery?.[id] ?? 1)+1}}));
}
for (const id of INSTRUMENT_IDS) {
  const d = INSTRUMENT_DEFS[id];
  compare('Device',d.name,'',d.ability,q => ({instrument:{id,discovery:q.scoredLines.length*15,chimes:2,knowledge:0,wildIds:[]}}));
}
