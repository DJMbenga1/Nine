import * as game from './game/game';
import type { ActionResult, GameState } from './game/types';
import { challenge } from './daily';

// The public protocol is deliberately smaller than the rules module. No debug,
// profile, grant, retry, tutorial, Endless or higher-Degree operations.
type Check = (value: unknown) => boolean;
const index: Check = v => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= 65535;
const id: Check = v => typeof v === 'string' && v.length > 0 && v.length <= 128;
const flag: Check = v => typeof v === 'boolean';
const optional = (check: Check): Check => v => v == null || check(v);
const list = (check: Check, max = 128): Check => v => Array.isArray(v) && v.length <= max && v.every(check);
const record = (fields: Record<string, Check>): Check => v =>
  !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).every(k => Object.hasOwn(fields,k))
  && Object.entries(fields).every(([k,f]) => f((v as Record<string,unknown>)[k]));
const color: Check = v => v === 'blue' || v === 'red' || v === 'green';
const pick: Check = v => v === 0 || v === 1;
const optionalIndex = optional(index);
const schema = {
  placeStone:[index,index], moveStone:[index,index], discardStone:[index,optional(record({pick}))],
  discardPockets:[list(index,3),list(pick,3)], endRound:[], leaveShop:[], restockShop:[],
  buyMastery:[index], buyStock:[index], buyRelic:[index,flag], buyStone:[index,id],
  buyEngraving:[index,index,optionalIndex], buyService:[index,optional(id),optional(color),optional(record({inscription:id,to:id}))],
  chooseNature:[list(id)], chooseLiving:[optionalIndex], relocateEngraving:[index,index,id],
  circlePlacement:[index], buyAction:[], pointNeedle:[id], arrangeBag:[list(index)],
  sacrificeStone:[index,index], unlockAffliction:[record({affliction:id,pos:optionalIndex,edge:optional(list(index,2))})],
  turnWheel:[record({ring:index,direction:v=>v===1||v===-1})], invertWorld:[],
  engraveCopy:[index,index,id], transmuteStone:[index,index], declineWhirlpool:[],
  chalcedonyStone:[index], springStone:[index], reverseStones:[index,index], chooseCopy:[optionalIndex],
  pullStone:[index], retortStone:[index], exchangeStone:[index,index], drawChalk:[index],
  placeVirtue:[record({kind:optional(v=>v==='virtue'),page:optionalIndex,
    relic:v=>v==='picos-chameleon'||v==='last-tessera'||v==='trestle',stoneId:id,color:optional(color),nature:optional(id)}),index],
  processionMove:[record({lead:index,follow:index,to:index})], returnRelic:[id],
} satisfies Partial<Record<keyof typeof game, Check[]>>;

export type Operation = keyof typeof schema;
export type Decision = { op: Operation; args: unknown[]; offerings?: [number,string][]; invest?: string[] };
export const operations = Object.keys(schema) as Operation[];
export type Recording = { ticket?: string; steps: Decision[] };
export const maxSteps = 2048;

function check(ok: unknown): asserts ok {
  if (!ok) throw Error('Invalid replay');
}

export function opening(day: string) {
  const { seed, board, instrument } = challenge(day);
  return { ...game.createRun(seed, { board, instrument }), pendingNatures: [] } as GameState;
}

export function advance(state: GameState, step: Decision): GameState {
  check(state.phase === 'playing' || state.phase === 'shop');
  check(step && typeof step.op === 'string' && Object.hasOwn(schema,step.op));
  check(Object.keys(step).every(k=>['op','args','offerings','invest'].includes(k)));
  const {op, args} = step;
  const fields = schema[op];
  check(Array.isArray(args) && (args.length === fields.length || (op==='discardStone' && args.length===1)) && fields.every((f,i)=>f(args[i])));
  if (game.pendingNature(state)) check(op === 'chooseNature');
  if (op === 'turnWheel') check(game.wheelTurns(state).some(t => {
    const turn = args[0] as game.WheelTurn;
    return t.ring === turn.ring && t.direction === turn.direction;
  }));
  // Undefined optional slots serialize to null inside arrays.
  const input = args.map((v,i) => v === null && (op==='discardStone' || op==='chooseCopy' || op==='buyEngraving' || (op==='buyService' && i===3)) ? undefined : v);
  const fn = game[op] as (s:GameState,...args:unknown[]) => ActionResult | GameState | null;
  const out = fn(state,...input);
  check(out && out !== state);
  if (!('ok' in out)) {
    check(!step.offerings && !step.invest);
    return out;
  }
  check(out.ok);
  let action = out;
  if (step.offerings) {
    check(Array.isArray(step.offerings) && step.offerings.length <= 64);
    for (const pair of step.offerings) {
      check(Array.isArray(pair) && pair.length===2 && index(pair[0]) && id(pair[1]) && action.pyre);
      check(action.pyre.lines.some(l=>l.millId===pair[0]) && action.pyre.stones.some(s=>s.id===pair[1]));
      action = action.pyre.sacrifice(...pair);
      check(action.ok);
    }
  }
  if (step.invest) {
    check(list(id)(step.invest) && new Set(step.invest).size===step.invest.length);
    const paid = action.investment?.invest(step.invest);
    check(paid?.ok);
    action = paid;
  }
  check(action.state !== state);
  return action.state;
}

export function verify(day: string, steps: Decision[]) {
  check(Array.isArray(steps) && steps.length > 0 && steps.length <= maxSteps);
  let state = opening(day);
  const scores: string[] = [];
  for (const step of steps) {
    const previous = state;
    state = advance(previous,step);
    if (previous.phase==='playing' && state.phase!=='playing') scores.push(state.scoreExact);
  }
  check(state.phase === 'defeat' || state.phase === 'victory');
  check(state.round === scores.length && (state.phase !== 'victory' || scores.length === 9));
  return { scores, victory: state.phase==='victory' };
}
