import { describe, expect, it } from 'vitest';
import { BOARD_IDS, boardOf, type BoardGeometry } from '../src/game/board';
import { closedPoints } from '../src/game/challenge';
import { BALANCE, relicPrice, ENGRAVING_DEFS, PRICES } from '../src/game/defs';
import {
  allStones,
  playGeometry,
  buyEngraving,
  buyMastery,
  buyRelic,
  continueEndless,
  createRun,
  discardStone,
  leaveShop,
  measureOf,
  moveStone,
  moveTargets,
  placeStone,
  placementTargets,
  previewMove,
  previewPlace,
} from '../src/game/game';
import { INSTRUMENT_IDS } from '../src/game/instruments';
import type { ActionResult, BoardId, GameState, InstrumentId, MeasureChallenge, Stone } from '../src/game/types';

/**
 * Whole Attempts played by a simple scripted practitioner on every board with every instrument,
 * with the challenges on and off, and on past the Ninth. These are automated runs, not playtests:
 * the practitioner is greedy and plain, and the figures describe it, not a person.
 *
 * Set NINEFOLD_SURVEY=1 for the long survey (more seeds, printed in full).
 */

const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const LONG = !!env.NINEFOLD_SURVEY;
const SEEDS = LONG ? [1, 2, 3, 5, 8, 13, 21, 34] : [3, 21];
const ENDLESS_TO = 24;

function millsAt(geometry: BoardGeometry): number[][] {
  const at: number[][] = geometry.points.map(() => []);
  geometry.mills.forEach((mill, id) => mill.forEach((pos) => at[pos].push(id)));
  return at;
}

function compatible(group: Stone[]): boolean {
  const anchors = group.filter((stone) => stone.color !== 'prismatic');
  return anchors.length === 0 || anchors.every((stone) => stone.color === anchors[0].color);
}

/** How promising a placement is for a later mill: same colours on open lines. */
function develop(state: GameState, geometry: BoardGeometry, at: number[][], stone: Stone, pos: number): number {
  let score = 0;
  for (const millId of at[pos]) {
    const others = geometry.mills[millId].filter((point) => point !== pos).map((point) => state.board[point]).filter((entry): entry is Stone => !!entry);
    if (others.length && !compatible([stone, ...others])) score -= 2;
    else score += others.length === 0 ? 1 : 8;
  }
  return score;
}

interface Choice {
  points: number;
  play: () => ActionResult;
}

function choose(state: GameState, geometry: BoardGeometry, at: number[][]): { result: ActionResult; predicted: number | null } | null {
  let best: Choice | null = null;
  for (let index = 0; index < state.hand.length; index++) {
    for (const pos of placementTargets(state, index)) {
      const points = previewPlace(state, index, pos)?.points ?? 0;
      if (!best || points > best.points) best = { points, play: () => placeStone(state, index, pos) };
    }
  }
  for (let from = 0; from < state.board.length; from++) {
    if (!state.board[from]) continue;
    for (const to of moveTargets(state, from)) {
      const points = previewMove(state, from, to)?.points ?? 0;
      if (!best || points > best.points) best = { points, play: () => moveStone(state, from, to) };
    }
  }
  if (best && best.points > 0) return { result: best.play(), predicted: best.points };
  let placement: { score: number; play: () => ActionResult } | null = null;
  for (let index = 0; index < state.hand.length; index++) {
    for (const pos of placementTargets(state, index)) {
      const score = develop(state, geometry, at, state.hand[index], pos);
      if (!placement || score > placement.score) placement = { score, play: () => placeStone(state, index, pos) };
    }
  }
  if (placement && placement.score > 0) return { result: placement.play(), predicted: null };
  if (state.bag.length > 0 && state.hand.length > 0) return { result: discardStone(state, 0), predicted: null };
  if (placement) return { result: placement.play(), predicted: null };
  if (best) return { result: best.play(), predicted: null };
  return null;
}

/** A plain shopper: a relic when it can, one study of Simple Mills, an engraving on the busiest point. */
function shop(state: GameState, at: number[][]): GameState {
  if (state.phase !== 'shop' || !state.shop) return state;
  for (let index = 0; index < (state.shop?.relics.length ?? 0); index++) {
    if (state.shop!.relics[index].sold || state.money < relicPrice(state.shop!.relics[index].id)) continue;
    const bought = buyRelic(state, index);
    if (bought.ok) state = bought.state;
  }
  const study = state.shop?.mastery.findIndex((offer) => !offer.sold) ?? -1;
  if (study >= 0 && state.money >= PRICES.mastery + 6) {
    const bought = buyMastery(state, study);
    if (bought.ok) state = bought.state;
  }
  const busiest = at.map((lines, pos) => ({ pos, lines: lines.length })).sort((a, b) => b.lines - a.lines || a.pos - b.pos);
  for (let index = 0; index < (state.shop?.engravings.length ?? 0); index++) {
    const offer = state.shop?.engravings[index];
    if (!offer || offer.sold || state.money < ENGRAVING_DEFS[offer.id].price + 4) continue;
    const spot = busiest.find(({ pos }) => !state.engravings[pos].includes(offer.id));
    if (!spot) continue;
    const bought = buyEngraving(state, index, spot.pos);
    if (bought.ok) state = bought.state;
  }
  return leaveShop(state);
}

interface Outcome {
  board: BoardId;
  instrument: InstrumentId;
  seed: number;
  challenges: boolean;
  /** Measure the first nine ended on (9 when the Ninth was kept). */
  reached: number;
  victory: boolean;
  /** How far past the Ninth the Attempt went, when it was kept. */
  endless: number;
  /** The challenge of the Measure the Attempt ended on. */
  fatal: string;
  omensKept: number[];
  mismatches: string[];
  violations: string[];
  actions: number;
  ms: number;
}

function label(measure: MeasureChallenge | null): string {
  if (!measure || measure.kind === 'clear') return 'clear';
  if (measure.kind === 'omen') return measure.omens.join('+');
  return `affliction:${measure.severity}`;
}

function attempt(board: BoardId, instrument: InstrumentId, seed: number, challenges: boolean, endless: boolean): Outcome {
  const geometry = boardOf(board);
  const at = millsAt(geometry);
  const started = performance.now();
  let state = createRun(seed, { board, instrument, challenges });
  const stones = allStones(state).length;
  const mismatches: string[] = [];
  const violations: string[] = [];
  let actions = 0;
  let reached = 0;
  let victory = false;
  let relics = 0;
  let marks = 0;
  for (let guard = 0; guard < 6000; guard++) {
    if (victory && state.round >= ENDLESS_TO && state.phase === 'shop') break;
    if (state.phase === 'victory') {
      if (!victory) {
        victory = true;
        reached = 9;
      }
      if (!endless || state.round >= ENDLESS_TO) break;
      state = continueEndless(state);
      continue;
    }
    if (state.phase === 'defeat') break;
    if (state.phase === 'shop') {
      state = shop(state, at);
      const owned = state.relics.length;
      const cut = state.engravings.reduce((sum, list) => sum + list.length, 0);
      if (owned < relics) violations.push(`relic lost at ${state.round}`);
      if (cut < marks) violations.push(`engraving lost at ${state.round}`);
      relics = owned;
      marks = cut;
      continue;
    }
    const chosen = choose(state, geometry, at);
    if (!chosen) {
      violations.push(`stuck at Measure ${state.round}`);
      break;
    }
    const { result, predicted } = chosen;
    if (!result.ok) {
      violations.push(`illegal action offered at Measure ${state.round}: ${result.reason ?? ''}`);
      break;
    }
    if (predicted != null && result.score && result.score.points !== predicted) {
      mismatches.push(`M${state.round} ${label(measureOf(state))}: preview ${predicted}, scored ${result.score.points}`);
    }
    state = result.state;
    actions += 1;
    // Instability alone can close under a stone. No closed point supports a mill.
    const measure = measureOf(state);
    if (measure) {
      const closed = closedPoints(measure, state.board);
      for (const pos of [...measure.sealed, ...measure.vanished]) if (state.board[pos]) violations.push(`stone on sealed point ${pos} at ${state.round}`);
      for (const seal of measure.seals) if (!seal.open && state.board[seal.pos]) violations.push(`stone on closed Seal ${seal.pos} at ${state.round}`);
      for (const pos of closed) {
        if (state.board[pos] && !measure.unstable.includes(pos)) violations.push(`stone on closed point ${pos} at ${state.round}`);
        if (state.completedMills.some(id => playGeometry(state).mills[id].includes(pos))) violations.push(`mill on closed point ${pos} at ${state.round}`);
      }
    }
    if (allStones(state).length !== stones) violations.push(`stones ${allStones(state).length} of ${stones} at ${state.round}`);
  }
  if (!victory) reached = state.round;
  return {
    board,
    instrument,
    seed,
    challenges,
    reached,
    victory,
    endless: victory ? state.round : 0,
    fatal: state.phase === 'defeat' ? label(measureOf(state)) : state.phase,
    omensKept: state.challenge?.overcome ?? [],
    mismatches,
    violations,
    actions,
    ms: performance.now() - started,
  };
}

describe('whole Attempts on every board and instrument', () => {
  const outcomes: Outcome[] = [];
  for (const board of BOARD_IDS) {
    for (const instrument of INSTRUMENT_IDS) {
      for (const seed of SEEDS) {
        outcomes.push(attempt(board, instrument, seed, true, true));
        outcomes.push(attempt(board, instrument, seed, false, false));
      }
    }
  }

  it('end every Attempt properly, never stranding a stone, a relic or an engraving', () => {
    for (const outcome of outcomes) {
      expect(outcome.violations, `${outcome.board}/${outcome.instrument}/${outcome.seed}`).toEqual([]);
      expect(outcome.reached).toBeGreaterThan(0);
    }
  });

  it('score exactly what the preview promised, under every challenge met', () => {
    const wrong = outcomes.flatMap((outcome) => outcome.mismatches.map((line) => `${outcome.board}/${outcome.instrument}/${outcome.seed}: ${line}`));
    expect(wrong).toEqual([]);
  });

  it('stay quick enough to play', () => {
    const slowest = Math.max(...outcomes.map((outcome) => outcome.ms / Math.max(1, outcome.actions)));
    // Per action, including every preview the scripted practitioner asks for.
    expect(slowest).toBeLessThan(250);
  });

  it('reports what happened', () => {
    const on = outcomes.filter((outcome) => outcome.challenges);
    const off = outcomes.filter((outcome) => !outcome.challenges);
    const rate = (list: Outcome[]) => `${list.filter((outcome) => outcome.victory).length}/${list.length}`;
    const lines: string[] = [];
    lines.push(`Ninth kept: with challenges ${rate(on)}, without ${rate(off)}`);
    for (const board of BOARD_IDS) {
      lines.push(`  ${board}: with ${rate(on.filter((o) => o.board === board))}, without ${rate(off.filter((o) => o.board === board))}`);
    }
    for (const instrument of INSTRUMENT_IDS) {
      lines.push(`  ${instrument}: with ${rate(on.filter((o) => o.instrument === instrument))}, without ${rate(off.filter((o) => o.instrument === instrument))}`);
    }
    const ends = new Map<string, number>();
    for (const outcome of on.filter((o) => !o.victory)) ends.set(`M${outcome.reached} ${outcome.fatal}`, (ends.get(`M${outcome.reached} ${outcome.fatal}`) ?? 0) + 1);
    lines.push(`Where Attempts ended (with challenges): ${[...ends].sort((a, b) => b[1] - a[1]).map(([key, n]) => `${key} ×${n}`).join(', ')}`);
    const beyond = on.filter((o) => o.victory);
    if (beyond.length) {
      const capped = beyond.filter((o) => o.fatal !== 'defeat' && o.endless >= ENDLESS_TO).length;
      lines.push(`Beyond the Ninth: average Measure reached ${(beyond.reduce((s, o) => s + o.endless, 0) / beyond.length).toFixed(1)}, ${capped}/${beyond.length} still going at ${ENDLESS_TO}`);
      const late = new Map<string, number>();
      for (const outcome of beyond.filter((o) => o.endless < ENDLESS_TO || o.fatal !== 'shop')) {
        const key = `M${outcome.endless} ${outcome.fatal}`;
        late.set(key, (late.get(key) ?? 0) + 1);
      }
      lines.push(`  ended at: ${[...late].sort((a, b) => b[1] - a[1]).map(([key, n]) => `${key} ×${n}`).join(', ')}`);
    }
    const kept = on.reduce((sum, o) => sum + o.omensKept.length, 0);
    lines.push(`Omen Measures kept: ${kept}`);
    const perAction = on.reduce((s, o) => s + o.ms, 0) / Math.max(1, on.reduce((s, o) => s + o.actions, 0));
    lines.push(`Average ${perAction.toFixed(2)} ms per action with challenges (bot previews included)`);
    console.log(lines.join('\n'));
    expect(on.length).toBe(off.length);
  });
});
