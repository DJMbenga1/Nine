/** A winning certificate is a seed, preparation and decisions. No states or random draws as input. */
import type { PairedRole } from './paired';
import * as game from '../../../src/game/game';
import { openingTarget, validDegree } from '../../../src/game/degrees';
import { BALANCE, balanceId } from '../../../src/game/defs';
import { BOARD_IDS } from '../../../src/game/board';
import { INSTRUMENT_IDS } from '../../../src/game/instruments';
import type { ActionResult, BoardId, GameState, InstrumentId, OrdinaryColor } from '../../../src/game/types';

export type Move =
  | ['place' | 'move', number, number]
  | ['discard' | 'return' | 'spring' | 'retort' | 'chalk' | 'pull', number]
  | ['swap', number, number]
  | ['restock' | 'leave' | 'end' | 'action' | 'invert']
  | ['relic' | 'bonus' | 'study' | 'stock', number]
  | ['engrave', number, number]
  | ['cut', number, string]
  | ['service', number, string, OrdinaryColor | null];
export interface Step {
  move: Move;
  invest?: string[];
  offerings?: [number, string][];
}
export interface Setup {
  board: BoardId;
  instrument: InstrumentId;
  degree?: number;
}
export const fixed: Setup = { board: 'labyrinth', instrument: 'reckoner' };
export interface Route extends Setup {
  banned?: PairedRole;
  seed: number;
  steps: Step[];
}

function operation(s: GameState, m: Move): ActionResult {
  switch (m[0]) {
    case 'place':
      return game.placeStone(s, m[1], m[2]);
    case 'move':
      return game.moveStone(s, m[1], m[2]);
    case 'discard':
      return game.discardStone(s, m[1]);
    case 'return':
      return game.chalcedonyStone(s, m[1]);
    case 'spring':
      return game.springStone(s, m[1]);
    case 'retort':
      return game.retortStone(s, m[1]);
    case 'chalk':
      return game.drawChalk(s, m[1]);
    case 'pull':
      return game.pullStone(s, m[1]);
    case 'swap':
      return game.reverseStones(s, m[1], m[2]);
    case 'action':
      return game.buyAction(s);
    case 'invert':
      return game.invertWorld(s);
    case 'relic':
    case 'bonus':
      return game.buyRelic(s, m[1], m[0] === 'bonus');
    case 'study':
      return game.buyMastery(s, m[1]);
    case 'stock':
      return game.buyStock(s, m[1]);
    case 'engrave':
      return game.buyEngraving(s, m[1], m[2]);
    case 'cut':
      return game.buyStone(s, m[1], m[2]);
    case 'service':
      return game.buyService(s, m[1], m[2], m[3]);
    case 'restock':
      return game.restockShop(s);
    case 'leave':
    case 'end': {
      const state = m[0] === 'leave' ? game.leaveShop(s) : game.endRound(s);
      return { state, ok: state !== s };
    }
    default:
      throw new Error('Unknown decision');
  }
}

export function apply(s: GameState, step: Step): ActionResult {
  let result = operation(s, step.move);
  for (const [line, stone] of step.offerings ?? []) {
    if (!result.ok || !result.pyre) throw new Error('No Pyre offer');
    result = result.pyre.sacrifice(line, stone);
  }
  if (step.invest) {
    const paid = result.investment?.invest(step.invest);
    if (!result.ok || !paid) throw new Error('Invalid Malachite investment');
    result = paid;
  }
  return result;
}

export function start({ seed, board, instrument, degree = 0 }: Setup & { seed: number }) {
  if (
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 0xffffffff ||
    !validDegree(degree) ||
    !BOARD_IDS.includes(board) ||
    !INSTRUMENT_IDS.includes(instrument)
  )
    throw new Error('Invalid preparation');
  return game.createRun(seed, { board, instrument, degree });
}

// Reject malformed indices and colors before passing untyped JSON to the engine.
function checkMove(m: Move) {
  const index = (v: unknown) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
  if (!Array.isArray(m)) throw new Error('Invalid decision');
  switch (m[0]) {
    case 'service':
      if (
        m.length === 4 &&
        index(m[1]) &&
        typeof m[2] === 'string' &&
        (m[3] === null || ['red', 'green', 'blue'].includes(m[3]))
      )
        return;
      break;
    case 'cut':
      if (m.length === 3 && index(m[1]) && typeof m[2] === 'string') return;
      break;
    case 'place':
    case 'move':
    case 'engrave':
    case 'swap':
      if (m.length === 3 && index(m[1]) && index(m[2])) return;
      break;
    case 'restock':
    case 'leave':
    case 'end':
    case 'action':
    case 'invert':
      if (m.length === 1) return;
      break;
    default:
      if (m.length === 2 && index(m[1])) return;
  }
  throw new Error('Invalid decision');
}

export function describeStep(s: GameState, step: Step) {
  const m = step.move;
  const hand = (i: number) => {
    const stone = s.hand[i];
    return 'hand ' + (i + 1) + ' (' + [stone.id, stone.color, stone.intrinsic ?? 'stone'].join(' ') + ')';
  };
  const shop = s.shop!;
  function description() {
    switch (m[0]) {
      case 'place':
        return 'Place ' + hand(m[1]) + ' on point ' + (m[2] + 1);
      case 'discard':
        return 'Discard ' + hand(m[1]);
      case 'move':
      case 'swap':
        return m[0] + ' ' + (m[1] + 1) + ' → ' + (m[2] + 1);
      case 'study':
        return 'Study ' + shop.mastery[m[1]].id + ' (' + shop.mastery[m[1]].type + ')';
      case 'stock': {
        const stone = shop.stock[m[1]].stone;
        return 'Buy stock ' + (m[1] + 1) + ' (' + stone.color + ' ' + (stone.intrinsic ?? 'stone') + ')';
      }
      case 'relic':
        return 'Buy ' + shop.relics[m[1]].id;
      case 'bonus':
        return 'Buy bonus ' + shop.bonus![m[1]].id;
      case 'engrave':
        return 'Engrave ' + shop.engravings[m[1]].id + ' on point ' + (m[2] + 1);
      case 'cut':
        return 'Apply ' + shop.stones[m[1]].type + ' to ' + m[2];
      case 'service':
        return [shop.services[m[1]].id, m[2], m[3]].filter(Boolean).join(' ');
      case 'return':
      case 'spring':
      case 'retort':
      case 'chalk':
      case 'pull':
        return m[0] + ' at point ' + (m[1] + 1);
      case 'action':
        return 'Buy action';
      default:
        return m[0];
    }
  }
  return [
    description(),
    ...(step.offerings ?? []).map(([line, id]) => 'offer ' + id + ' on line ' + (line + 1)),
    step.invest && 'invest in ' + step.invest.join(', '),
  ]
    .filter(Boolean)
    .join(' · ');
}

/** Inspect the action itself too. Last Rites can reset a Measure's running counters. */
export function usedDouble(before: GameState, result: ActionResult) {
  return (
    !!result.score?.double ||
    !!result.score?.mills.some((m) => m.formation === 'double') ||
    result.state.totalDoubles > before.totalDoubles
  );
}

// Check the scoring event as well as lifetime totals. Last Rites may erase
// a completion from the state on the very action that earned it.
export function usedFormation(before: GameState, result: ActionResult, banned: PairedRole) {
  if (result.state.formationCounts[banned] > before.formationCounts[banned]) return true;
  return banned === 'bridge'
    ? !!result.score?.mills.some((mill) => mill.formation === 'bridge')
    : !!result.score?.achievements.some((award) => award.id === 'reflection');
}

type Observer = (before: GameState, step: Step, after: GameState, result: ActionResult) => void;

function playRoute(route: Route, observe: Observer | undefined, noDoubles: boolean) {
  let state = start(route);
  const measures: {
    round: number;
    score: string;
    target: string;
    left: number;
    omens: string[];
    doubles: number;
  }[] = [];
  for (const [index, step] of route.steps.entries()) {
    if (state.phase === 'victory' || state.phase === 'defeat') throw new Error('Decision after the end');
    checkMove(step.move);
    const result = apply(state, step);
    if (!result.ok) throw new Error('Illegal decision ' + index + ' ' + JSON.stringify(step));
    if (route.banned && usedFormation(state, result, route.banned))
      throw new Error('Banned ' + route.banned + ' on decision ' + index);
    if ((noDoubles || route.banned) && usedDouble(state, result)) throw new Error('Double Mill on decision ' + index);
    if (state.phase === 'playing' && (result.state.phase === 'shop' || result.state.phase === 'victory')) {
      const m = result.state.lastMeasure!;
      if (
        m.round !== measures.length + 1 ||
        m.target !== openingTarget(m.round, state.degree, result.state.scoredLines.length) ||
        BigInt(m.score) < BigInt(m.target)
      ) {
        throw new Error('Missing Measure or incorrect target');
      }
      measures.push({
        round: m.round,
        score: m.score,
        target: m.target,
        left: m.actionsLeft,
        omens: m.measure?.omens ?? [],
        doubles: m.doubles,
      });
    }
    observe?.(state, step, result.state, result);
    state = result.state;
  }
  return { state, measures };
}

/** Verify a diagnostic sample independently. It can never be accepted as a win. */
export function replayMiss(route: Route, furthest: number, closest: number, observe?: Observer) {
  const { state, measures } = playRoute(route, observe, true);
  if (
    (state.phase !== 'defeat' && state.phase !== 'playing') ||
    game.targetReached(state) ||
    state.round !== furthest ||
    measures.length !== furthest - 1 ||
    state.score !== closest
  ) {
    throw new Error('Invalid unresolved route');
  }
  return state;
}

export function replay(route: Route, observe?: Observer, noDoubles = false) {
  const { state, measures } = playRoute(route, observe, noDoubles);
  if (state.phase !== 'victory' || state.endless || state.round !== 9 || measures.length !== 9) {
    throw new Error('No Ninth victory');
  }
  return { balance: balanceId, targets: BALANCE.targets, measures, score: state.runExact, relics: state.relics };
}
