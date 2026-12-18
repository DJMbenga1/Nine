// Standalone sensitivity check. Never change a search worker's formation values.
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { FORMATION_DEFS } from '../../../src/game/defs';
import type { GameState } from '../../../src/game/types';
import { pairedRoles } from './paired';
import { apply, replayMiss, usedDouble, type Step } from './replay';

const file = process.argv[2];
assert(file, 'Pass the path to a verified specialist archive');
const panel = JSON.parse(gunzipSync(readFileSync(file)).toString());
assert(panel.noDoubles && panel.roles?.some((role: string) => role === 'reflection' || role === 'bridge'));

function finish(first: GameState, steps: Step[]) {
  let state = first;
  for (const step of steps) {
    const result = apply(state, step);
    assert(result.ok && !usedDouble(state, result));
    state = result.state;
    if (state.phase === 'victory') break;
  }
  return state;
}

for (const role of pairedRoles) {
  if (!panel.roles.includes(role)) continue;
  const def = FORMATION_DEFS[role];
  const { base, perLevel } = def;
  const counts = { role, missedIX: 0, scoredFormation: 0, improved: 0, converted: 0 };
  for (const row of panel.results) {
    const run = row[role];
    if (run.status !== 'unresolved' || run.furthest !== 9) continue;
    counts.missedIX++;
    let first: GameState | undefined;
    const steps: Step[] = [];
    const end = replayMiss(run.nearMiss, 9, run.closest, (before, step) => {
      if (before.round !== 9) return;
      first ??= before;
      steps.push(step);
    });
    if (!end.roundFormationCounts[role]) continue;
    counts.scoredFormation++;
    assert(first && finish(first, steps).score === run.closest);
    try {
      def.base = Math.round(base * 1.2);
      def.perLevel = Math.round(perLevel * 1.2);
      const boosted = finish(first, steps);
      if (boosted.score > run.closest) counts.improved++;
      if (boosted.phase === 'victory') counts.converted++;
    } finally {
      Object.assign(def, { base, perLevel });
    }
  }
  console.log(counts);
}
