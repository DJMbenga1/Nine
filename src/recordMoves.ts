// Associate decisions with returned states, never with clicks. Only the state
// actually committed to the save survives. Hover previews and cancelled offers
// can therefore use the same functions without adding phantom moves.
import * as game from './game/game';
import type { GameState, ActionResult } from './game/types';
import { operations, type Decision, type Operation, type Recording } from './replay';
export * from './game/game';

const recordings = new WeakMap<GameState,Recording>();
export function track(state:GameState, recording:Recording) { recordings.set(state,recording); }
export const recordingOf = (state:GameState) => recordings.get(state);

function attach(before:Recording, step:Decision, action:ActionResult):ActionResult {
  if (!action.ok) return action;
  track(action.state, { ticket:before.ticket, steps:[...before.steps,step] });
  const { pyre, investment } = action;
  if (!pyre && !investment) return action;
  return {
    ...action,
    pyre: pyre && { ...pyre, sacrifice(line,stone) {
      return attach(before,{...step,offerings:[...(step.offerings??[]),[line,stone]]},pyre.sacrifice(line,stone));
    }},
    investment: investment && { ...investment, invest(ids) {
      const next = investment.invest(ids);
      return next && attach(before,{...step,invest:[...ids]},next);
    }},
  };
}

function wrap(op:Operation) {
  const fn = game[op] as (s:GameState,...args:unknown[])=> GameState | ActionResult | null;
  return (state:GameState,...args:unknown[]) => {
    const out = fn(state,...args);
    const before = recordingOf(state);
    if (!before || !out || out === state) return out;
    const step = { op, args:structuredClone(args) };
    if ('ok' in out) return attach(before,step,out);
    track(out,{ticket:before.ticket,steps:[...before.steps,step]});
    return out;
  };
}
const recorded = Object.fromEntries(operations.map(op=>[op,wrap(op)])) as Pick<typeof game,Operation>;
export const {
  continueEndless, placeStone, moveStone, discardStone, discardPockets, endRound,
  leaveShop, restockShop, buyMastery, buyStock, buyRelic,
  buyStone, buyEngraving, buyService, chooseNature, chooseLiving,
  relocateEngraving, circlePlacement, buyAction, pointNeedle, arrangeBag,
  sacrificeStone, unlockAffliction, turnWheel, invertWorld, engraveCopy,
  transmuteStone, declineWhirlpool, chalcedonyStone, springStone, reverseStones,
  chooseCopy, pullStone, retortStone, exchangeStone, drawChalk,
  placeVirtue, processionMove, returnRelic,
} = recorded;
