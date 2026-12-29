// Cross-check independent winning certificates from the existing balance solver.
import assert from 'node:assert/strict';
import { engine } from '../scripts/balance/solver/engine.mjs';
import { challenge, utcDay } from '../src/daily.ts';
import { verify } from '../.balance/verifier.mjs';
const verbs = {
  place:'placeStone',move:'moveStone',discard:'discardStone',return:'chalcedonyStone',
  spring:'springStone',retort:'retortStone',chalk:'drawChalk',pull:'pullStone',swap:'reverseStones',
  action:'buyAction',invert:'invertWorld',relic:'buyRelic',bonus:'buyRelic',study:'buyMastery',
  stock:'buyStock',engrave:'buyEngraving',cut:'buyStone',service:'buyService',restock:'restockShop',
  leave:'leaveShop',end:'endRound',
};
export function translate({move, ...extras}) {
  const [verb,...args]=move;
  if (verb==='bonus'||verb==='relic') args.push(verb==='bonus');
  if (verb==='engrave'||verb==='service') args.push(null);
  return {op:verbs[verb],args,...extras};
}
export function solveDay(day,budget=12) {
  const {seed,board,instrument} = challenge(day);
  const solved = engine.solve(seed,budget,{board,instrument});
  if (!solved.route) return;
  const steps = solved.route.steps.map(translate);
  const outcome = verify(day,steps);
  assert.ok(outcome.victory);
  assert.equal(outcome.scores.reduce((n,s)=>n+BigInt(s),0n).toString(),String(solved.report.score));
  return {steps,...outcome};
}
if (process.argv[1]?.endsWith('/solver-check.mjs')) {
  let checked = 0;
  for(let i=0;i<45 && checked<3;i++){
    const day = utcDay(new Date(Date.UTC(2026,11,29+i)));
    const route = solveDay(day);
    if(route) { checked++; console.log(day,route.steps.length,'decisions verified'); }
  }
  assert.ok(checked);
}
