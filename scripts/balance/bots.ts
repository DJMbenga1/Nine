/**
 * Scripted practitioners for the balance lab. They play through the real rules (src/game), never a
 * copy of them, so whatever the game does, they do.
 *
 * - greedy: looks one action ahead, as a casual player might. It never sees the bag. It values a
 *   discard from the same forecast the player sees: the discard relics' payments and refunds.
 * - beam: searches whole Measures, keeping the best few lines of play at every step. It plays on the
 *   real state, so it knows the order of the bag: treat it as an upper bound on skill, not a person.
 * - shop: rates every ware on the counter by playing the next Measure with and without it, then
 *   buys the best value for money while it helps.
 * - restock: when nothing in the case is worth buying, and the fee leaves a little in the purse, the
 *   case is restocked and looked over again, a few times a visit at most.
 */
import type { BoardGeometry } from '../../src/game/board';
import { BALANCE, DISCARD_VALUES, ENGRAVING_DEFS, enhancementsOf, hasEnhancement, repeatMark, pairedEngraving, repeatCut, canOwn, inscriptionPrice, relicPrice, stoneSignature, targetForRound } from '../../src/game/defs';
import {
  chooseCopy, copySources, reverseStones, reversalSteps, springStone, springTargets, chalcedonyStone, chalcedonyTargets, wormholeSeats,
  chalkTargets, drawChalk, pointNeedle, pocketsReady, pocketOffer, discardPockets,
  pullTargets, pullStone, wheelTurns, turnWheel, type WheelTurn, retortTargets, retortStone,
  actionPrice,
  activeRelics,
  allStones,
  altarTargets,
  arrangeBag,
  buyAction,
  endRound,
  engraveCopy,
  exchangeStone,
  exchangeTargets,
  holdsMeasure,
  invertWorld,
  keyTargets,
  openPages,
  previewAltar,
  previewInvert,
  previewTransmute,
  processionMove,
  processionSteps,
  relicReady,
  sacrificeStone,
  targetReached,
  transmuteStone,
  unlockAffliction,
  type ProcessionStep,
  buyEngraving,
  buyMastery,
  buyRelic,
  buyService,
  buyStock,
  buyStone,
  discardStone,
  leaveShop,
  moveStone,
  moveTargets,
  peekReplacements,
  placeStone,
  placementTargets,
  previewDiscard,
  previewMove,
  boardNow,
  previewPlace,
  restockShop,
  servicePrice,
  setHoldRound,
  setTarget,
} from '../../src/game/game';
import { restockCost, studyPrice, visitOf } from '../../src/game/workshop';
import type { ActionResult, ActionScore, Auspice, Color, GameState, OrdinaryColor, Stone } from '../../src/game/types';

/* ───────────── reading the board ───────────── */

/** The board as it stands: The Firmament's rings turn, and its geometry with them. */
const geometryOf: (state: GameState) => BoardGeometry = boardNow;

function wild(stone: Stone): boolean {
  return stone.color === 'prismatic' || hasEnhancement(stone, 'prism');
}

/**
 * How promising a board is, in rough points: a standing mill, two stones of a color with the third
 * point open, one stone as a start.
 */
export function potential(board: readonly (Stone | null)[], geometry: BoardGeometry, auspices: readonly Auspice[] = []): number {
  let total = 0;
  // Lines through an Auspice still waiting are worth building toward.
  const favored = new Set<number>();
  for (const auspice of auspices) if (!auspice.spent) for (const id of geometry.millsAt[auspice.pos] ?? []) favored.add(id);
  for (let id = 0; id < geometry.mills.length; id++) {
    const line = geometry.mills[id];
    let count = 0;
    let color: string | null = null;
    let clash = false;
    for (const pos of line) {
      const stone = board[pos];
      if (!stone) continue;
      count += 1;
      if (wild(stone)) continue;
      if (color && color !== stone.color) clash = true;
      color = stone.color;
    }
    if (clash) continue;
    if (count === 3) total += 12;
    else if (count === 2) total += favored.has(id) ? 14 : 8;
    else if (count === 1) total += favored.has(id) ? 4 : 2;
  }
  return total + forks(board, geometry);
}

/**
 * Open points where two lines of one color each wait for their third stone: a single stone there
 * completes both at once.
 */
function forks(board: readonly (Stone | null)[], geometry: BoardGeometry): number {
  let total = 0;
  for (let pos = 0; pos < board.length; pos++) {
    if (board[pos]) continue;
    const colors: string[] = [];
    for (const id of geometry.millsAt[pos] ?? []) {
      let color: string | null = null;
      let count = 0;
      let clash = false;
      for (const at of geometry.mills[id]) {
        if (at === pos) continue;
        const stone = board[at];
        if (!stone) break;
        count += 1;
        if (wild(stone)) continue;
        if (color && color !== stone.color) clash = true;
        color = stone.color;
      }
      if (count === 2 && !clash) colors.push(color ?? '*');
    }
    if (colors.length < 2) continue;
    const named = colors.filter((color) => color !== '*');
    // Two lines of one color, or a wild line beside any: one stone completes both.
    if (new Set(named).size <= 1) total += 18;
  }
  return total;
}

/**
 * What an action's side effects are worth in points: actions given back, money, permanent growth.
 * The same rough rates the discard reader uses.
 */
export function sideValue(state: GameState, score: ActionScore | null | undefined): number {
  if (!score) return 0;
  const target = Math.max(state.target, targetForRound(state.round));
  const perAction = Math.max(10, target / Math.max(1, state.openingActions));
  const actions = (score.boons ?? []).reduce((sum, boon) => sum + boon.actions, 0);
  const money = score.money.reduce((sum, gain) => sum + gain.amount, 0);
  const growth = [...score.rubyGains, ...score.infusionGains, ...(score.orchardGains ?? [])].reduce((sum, gain) => sum + gain.amount, 0);
  return actions * perAction + money * 6 + growth * 1.5;
}

/** Whether the stone at `pos` stands in a formed mill. */
function inMill(board: readonly (Stone | null)[], geometry: BoardGeometry, pos: number): boolean {
  return geometry.mills.some((line) => {
    if (!line.includes(pos)) return false;
    let color: string | null = null;
    for (const at of line) {
      const stone = board[at];
      if (!stone) return false;
      if (wild(stone)) continue;
      if (color && color !== stone.color) return false;
      color = stone.color;
    }
    return true;
  });
}

/**
 * The lab's observer: told of every action a practitioner actually commits, in order, and of nothing
 * a search merely tried or a rollout imagined. Null when nobody is listening.
 */
let recorder: ((result: ActionResult) => void) | null = null;

export function setRecorder(next: ((result: ActionResult) => void) | null): void {
  recorder = next;
}

const stoneKey = (stone: Stone) => `${stone.color}|${stone.intrinsic ?? 'stone'}|${stone.baseValue}|${stoneSignature(stone)}`;

/* ───────────── playing a Measure ───────────── */

type Act = { kind: 'place'; hand: number; pos: number } | { kind: 'move'; from: number; to: number } | { kind: 'discard'; hand: number; pick?: number; batch?: number[] }
  | { kind: 'wheel'; turn: WheelTurn }
  | { kind: 'exchange'; hand: number; pos: number } | { kind: 'procession'; step: ProcessionStep };

function legal(state: GameState): Act[] {
  const acts: Act[] = [];
  const seen = new Set<string>();
  // The Curator offers two stones: each choice is its own action.
  const picks = peekReplacements(state).length === 2 ? [0, 1] : [0];
  state.hand.forEach((stone, hand) => {
    const key = stoneKey(stone);
    if (seen.has(key)) return;
    seen.add(key);
    // Each stone's own targets: the color rules may take one stone and refuse another.
    for (const pos of placementTargets(state, hand)) acts.push({ kind: 'place', hand, pos });
    if (state.actions > 0 && state.bag.length > 0) for (const pick of picks) acts.push({ kind: 'discard', hand, pick });
    // The Lodestone: trade this stone for one on the board, for an action.
    for (const pos of exchangeTargets(state, hand)) acts.push({ kind: 'exchange', hand, pos });
  });
  for (let from = 0; from < state.board.length; from++) {
    if (!state.board[from]) continue;
    for (const to of moveTargets(state, from)) acts.push({ kind: 'move', from, to });
  }
  for (const turn of wheelTurns(state)) acts.push({ kind: 'wheel', turn });
  if (pocketsReady(state)) {
    // Preserve strong duplicates unless The Pelican will return the strongest doubled.
    const pelican = activeRelics(state).includes('the-pelican') && !state.memory.discards?.length;
    const slots = state.hand.map((_, i) => i).sort((a,b) => state.hand[a].baseValue - state.hand[b].baseValue);
    const prisms = slots.filter(i => state.hand[i].color === 'prismatic');
    const batch = COLORS.map(color => slots.find(i => state.hand[i].color === color) ?? prisms.shift()!);
    if (pelican) {
      const first = slots[slots.length - 1];
      const replace = batch.includes(first) ? batch.indexOf(first)
        : batch.findIndex(i => state.hand[i].color === state.hand[first].color);
      batch.splice(replace < 0 ? 0 : replace, 1);
      batch.unshift(first);
    }
    acts.push({ kind: 'discard', hand: batch[0], batch });
  }
  // The Procession: two stones slide together along their line.
  for (const step of processionSteps(state)) acts.push({ kind: 'procession', step });
  return acts;
}

function apply(state: GameState, act: Act): ActionResult {
  if (act.kind === 'place') return placeStone(state, act.hand, act.pos);
  if (act.kind === 'move') return moveStone(state, act.from, act.to);
  if (act.kind === 'exchange') return exchangeStone(state, act.hand, act.pos);
  if (act.kind === 'procession') return processionMove(state, act.step);
  if (act.kind === 'wheel') return turnWheel(state, act.turn);
  if (act.batch) {
    const picks: number[] = [];
    for (const _ of act.batch) {
      const pair = pocketOffer(state, picks);
      if (pair.length < 2) break;
      const worth = (stone: Stone) => fit(stone, state.board, geometryOf(state)) + stone.baseValue;
      picks.push(worth(pair[1]) > worth(pair[0]) ? 1 : 0);
    }
    return discardPockets(state, act.batch, picks);
  }
  return discardStone(state, act.hand, { pick: act.pick ?? 0 });
}

/** A Color Lock can refuse the strongest face. Try smaller faces, then the stone itself.
 * Engraved points can also change which slides are legal when the hand is empty. */
function choosePlayableCopy(state: GameState): GameState {
  const faces = copySources(state).sort((a, b) => state.board[b]!.baseValue - state.board[a]!.baseValue);
  if (!faces.length && state.memory.copyFrom == null) return state;
  const plain = state.memory.copyFrom == null ? state : chooseCopy(state, undefined);
  const canPlace = (s: GameState) => s.hand.some((_, hand) => placementTargets(s, hand).length > 0);
  for (const face of faces) {
    const candidate = chooseCopy(state, face);
    if (canPlace(candidate)) return candidate;
  }
  if (canPlace(plain) || legal(plain).length) return plain;
  for (const face of faces) {
    const candidate = chooseCopy(state, face);
    if (legal(candidate).length) return candidate;
  }
  return plain;
}

/**
 * The relics a practitioner uses between actions, for nothing or for money, by plain habit rather
 * than search: lift an Affliction with The Black Key, take a mill's offers (The Self-Cutting Burin,
 * The Great Work), score again at The Sacrificial Altar, turn The Smaragdine Tablet when it pays
 * well or time is short, put the bag in a good order with The Cipher Manuscript, buy an action with The
 * Silver Purse on the last action while short of the target, and close a Measure The Unclosed Door
 * holds open once three actions remain (the most the clear reward pays for). The Retort, The Living
 * Board's choice and The Wandering Sigil are left to people: the habits here would only guess.
 * `heard` is told of each use.
 */
export function useRelics(state: GameState, heard?: (result: ActionResult) => void): GameState {
  let current = state;
  const take = (result: ActionResult | null) => {
    if (!result?.ok || result.state === current) return false;
    current = result.state;
    heard?.(result);
    return true;
  };
  for (let guard = 0; guard < 8 && current.phase === 'playing'; guard++) {
    // Use a free swap for an immediate mill. Prefer a free return when it
    // improves the next score. A copy borrows the largest visible base.
    const swap = reversalSteps(current).map(({from, to}) => reverseStones(current, from, to))
      .sort((a, b) => (b.score?.points ?? 0) - (a.score?.points ?? 0))[0];
    if (swap?.score?.points && take(swap)) continue;
    const pull = pullTargets(current).map(from => pullStone(current, from))
      .sort((a,b) => (b.score?.points ?? 0) - (a.score?.points ?? 0))[0];
    if (pull && (pull.score?.points || !current.actions || !legal(current).length) && take(pull)) continue;
    const returns = [
      ...chalcedonyTargets(current).map(pos => chalcedonyStone(current, pos)),
      ...springTargets(current).map(pos => springStone(current, pos)),
    ];
    if (returns.length) {
      const value = (s: GameState) => greedyAct(s)?.score?.points ?? 0;
      let best = value(current);
      let choice: ActionResult | null = null;
      for (const result of returns) {
        const points = value(result.state);
        if (points > best) { best = points; choice = result; }
      }
      if (take(choice)) continue;
    }
    current = choosePlayableCopy(current);
    const held = activeRelics(current);
    if (!held.length) break;
    if (held.includes('chalk') && current.board.filter(Boolean).length >= 2) {
      const chalk = chalkTargets(current).map(pos => drawChalk(current, pos))
        .sort((a,b) => (b.score?.points ?? 0) - (a.score?.points ?? 0))[0];
      if (chalk?.score?.points && take(chalk)) continue;
    }
    const keys = keyTargets(current);
    if (keys.length && take(unlockAffliction(current, keys[0]))) continue;
    const burin = current.memory.burin;
    if (burin && relicReady(current, 'the-self-cutting-burin')) {
      const from = burin.from.find((pos) => (current.engravings[pos]?.length ?? 0) > 0);
      if (from != null && burin.to.length && take(engraveCopy(current, from, burin.to[0]))) continue;
    }
    let turn: { index: number; pos: number; points: number } | null = null;
    (current.memory.transmute ?? []).forEach((offer, index) => {
      for (const pos of offer.targets) {
        const points = previewTransmute(current, index, pos)?.points ?? 0;
        if (points > 0 && (!turn || points > turn.points)) turn = { index, pos, points };
      }
    });
    const chosen = turn as { index: number; pos: number; points: number } | null;
    if (chosen && take(transmuteStone(current, chosen.index, chosen.pos))) continue;
    if (relicReady(current, 'the-sacrificial-altar')) {
      let altar: { hand: number; mill: number; points: number } | null = null;
      current.hand.forEach((_, hand) => {
        for (const mill of altarTargets(current, hand)) {
          const points = previewAltar(current, hand, mill)?.points ?? 0;
          if (points > 0 && (!altar || points > altar.points)) altar = { hand, mill, points };
        }
      });
      const best = altar as { hand: number; mill: number; points: number } | null;
      if (best && take(sacrificeStone(current, best.hand, best.mill))) continue;
    }
    const inverted = held.includes('the-inverted-world') ? previewInvert(current) : null;
    if (inverted?.score && !inverted.reason && inverted.score.points > 0) {
      const short = Math.max(0, Number(current.target) - points(current));
      if ((current.actions <= 2 || inverted.score.points * 3 >= short) && take(invertWorld(current))) continue;
    }
    const pages = held.includes('the-open-book') && relicReady(current, 'the-open-book') ? openPages(current) : [];
    if (pages.length > 1) {
      const geometry = geometryOf(current);
      const order = pages.map((stone, index) => ({ index, fit: fit(stone, current.board, geometry) })).sort((a, b) => b.fit - a.fit).map((entry) => entry.index);
      if (order.some((index, at) => index !== at) && take(arrangeBag(current, order))) continue;
    }
    if (current.bag.length && relicReady(current, 'needle')) {
      // The Needle exposes the collection, never its order. Break ties independently of the shuffle.
      const worth = (stone: Stone) => fit(stone, current.board, geometryOf(current)) * 3
        + stone.baseValue + (wild(stone) ? 12 : 0) + (stone.enhancements?.length ?? 0) * 4;
      const target = [...current.bag].sort((a,b) => worth(b) - worth(a) || a.id.localeCompare(b.id))[0];
      if (take(pointNeedle(current, target.id))) continue;
    }
    const price = actionPrice(current);
    if (price != null && current.actions === 1 && current.money >= price && !targetReached(current) && take(buyAction(current))) continue;
    if (holdsMeasure(current) && !current.holdRound && targetReached(current) && current.actions <= 3) {
      const ended = endRound(current);
      if (ended !== current) {
        current = ended;
        break;
      }
    }
    break;
  }
  return current;
}

/**
 * Once the bag is empty nothing more will be drawn, and spare actions are best spent breaking a mill
 * to form it again. A move that breaks one is credited half of what sliding back would score, the
 * other half belonging to the action that does it. Before then, placing stones builds the bigger
 * mills, and the credit would only tempt a player away from them.
 */
function reformCredit(state: GameState, act: Act, next: GameState, geometry: BoardGeometry): number {
  if (act.kind !== 'move' || state.bag.length > 0 || next.phase !== 'playing' || next.actions < 1) return 0;
  if (!inMill(state.board, geometry, act.from)) return 0;
  const back = previewMove(next, act.to, act.from);
  return back ? back.points / 2 : 0;
}

/**
 * How well a stone fits the board: lines it would complete or extend, in rough points. Read only for
 * stones the practitioner can see: the hand, and the Curator's two.
 */
function fit(stone: Stone, board: readonly (Stone | null)[], geometry: BoardGeometry): number {
  let best = 0;
  for (const line of geometry.mills) {
    let empty = 0;
    let match = 0;
    let clash = false;
    for (const pos of line) {
      const at = board[pos];
      if (!at) empty += 1;
      else if (wild(at) || wild(stone) || at.color === stone.color) match += 1;
      else clash = true;
    }
    if (clash || empty === 0) continue;
    best = Math.max(best, match === 2 ? 12 : match === 1 ? 3 : 1);
  }
  return best;
}

/**
 * What a discard is worth, from the forecast the player sees (never the stone drawn).
 *
 * Paid now: actions given back or not spent, money, growth, a wild, the Phoenix's rise.
 * Paid later, in points over the rest of the Measure: the Funeral's share of later mills, the
 * Undertaker's flat on each, the Kaleidoscope's progress toward its refund. A placement's own
 * later worth is not in its value (only the shape it leaves), so a discard that costs an action has
 * one action's worth of points taken from what it pays later; the rest is what tempts the player.
 * With `aware`, also how badly the discarded stone fits the board and, with the Curator, how well
 * the stone chosen does.
 */
function discardValue(state: GameState, act: Extract<Act, { kind: 'discard' }>, here: number, geometry: BoardGeometry, aware: boolean): number {
  let value = here - 6;
  const result = act.batch ? apply(state, act) : previewDiscard(state, act.hand, { pick: act.pick ?? 0 });
  const outcome = result?.discard;
  if (!result || !outcome) return value;
  // Points an action is worth in this Measure: the target spread over the actions it began with. A
  // ceiling run sets the target to nothing, so the Measure's own target stands in for it there.
  const target = Math.max(state.target, targetForRound(state.round));
  const perAction = Math.max(10, target / Math.max(1, state.openingActions));
  const left = Math.max(0, result.state.actions);
  // Direct mills still to come, at the rate a one-action player forms them.
  const millsAhead = Math.max(0, left - 1) / 4;
  const batch = [outcome, ...(result.additionalDiscards ?? [])];
  const refund = batch.reduce((sum, step) => sum + step.refund, 0);
  value += (1 - outcome.cost + refund) * perAction + (result.score?.points ?? 0);
  for (const step of batch) {
    value += step.money.reduce((sum, gain) => sum + gain.amount, 0) * 6;
    value += step.growth.reduce((sum, gain) => sum + gain.amount, 0) * 1.5;
    if (step.wild) value += 10;
    if (left && step.relics.includes('the-pelican')) value += state.hand[step.slot].baseValue * 2;
  }
  if (result.phoenix) value += result.phoenix.returned.length * (DISCARD_VALUES.phoenix * 0.6 + 3);
  const relics = activeRelics(state);
  let later = 0;
  if (left && relics.includes('the-censer')) {
    later += batch.reduce((sum, step) => sum + state.hand[step.slot].baseValue, 0);
  }
  if (relics.includes('the-chromatic-funeral')) {
    const before = new Set((state.memory.discards ?? []).map((entry) => entry.color).filter((color) => color !== 'prismatic')).size;
    later += (batch[batch.length - 1].colors.length - before) * (DISCARD_VALUES.funeral / 100) * perAction * left * 0.8;
  }
  if (relics.includes('the-undertaker')) later += DISCARD_VALUES.undertaker * millsAhead * batch.length;
  if (relics.includes('the-kaleidoscope') && !state.memory.kaleidoscope && !refund) {
    const before = new Set((state.memory.discards ?? []).map((entry) => entry.color));
    const color = state.hand[act.hand].color;
    // A step toward the three colors: a third of the refund, if the Measure lasts to collect them.
    if (color !== 'prismatic' && !before.has(color) && left >= 3) later += (DISCARD_VALUES.kaleidoscope * perAction) / 3;
  }
  value += Math.max(0, later - outcome.cost * perAction);
  if (aware) {
    value -= fit(state.hand[act.hand], state.board, geometry);
    const offer = peekReplacements(state);
    if (!act.batch && offer.length === 2) value += fit(offer[act.pick ?? 0], state.board, geometry);
  }
  return value;
}

/**
 * One action, chosen by its preview: points now, plus what it leaves on the board. Sees nothing of the
 * bag. With `discards`, the practitioner also weighs how well each stone fits before setting it aside.
 */
export function greedyAct(state: GameState, discards = false): ActionResult | null {
  const geometry = geometryOf(state);
  const here = potential(state.board, geometry, state.auspices);
  let best: { act: Act; value: number } | null = null;
  for (const act of legal(state)) {
    let value: number;
    if (act.kind === 'discard') {
      // A discard spends an action to change the hand: worth it when nothing else helps, or a relic pays for it.
      value = discardValue(state, act, here, geometry, discards);
    } else {
      if (act.kind !== 'place' || state.turns || state.board.some(stone => stone?.spectral)) {
        // Swaps, appearances, fading ghosts and turning rings change more than one point.
        const read = actValue(state, act, geometry);
        if (!read) continue;
        value = read.value;
      } else {
        const preview = previewPlace(state, act.hand, act.pos);
        if (!preview) continue;
        const board = state.board.slice();
        board[act.pos] = state.hand[act.hand];
        value = preview.points + sideValue(state, preview) + potential(board, geometry, state.auspices);
      }
    }
    if (!best || value > best.value) best = { act, value };
  }
  if (!best) {
    // A quiet board can still have a free ability keeping it open.
    const pos = chalkTargets(state)[0];
    if (pos != null) return drawChalk(state, pos);
    const recall = chalcedonyTargets(state)[0];
    if (recall != null) return chalcedonyStone(state, recall);
    const back = retortTargets(state)[0];
    if (back != null) return retortStone(state, back);
    return null;
  }
  const result = apply(state, best.act);
  return result.ok ? result : null;
}

/** The greedy reading of one action: points, side effects and the shape it leaves. Null when illegal. */
function actValue(state: GameState, act: Act, geometry: BoardGeometry): { value: number; result: ActionResult } | null {
  if (act.kind === 'discard') return null;
  const result = apply(state, act);
  if (!result.ok) return null;
  const score = result.score;
  const value = (score?.points ?? 0) + sideValue(state, score) + potential(result.state.board, geometryOf(result.state), result.state.auspices)
    + reformCredit(state, act, result.state, geometry);
  return { value, result };
}

/**
 * The planner: looks two actions ahead with what the player can see. It reads its best few first
 * actions, then, for each, the best second action with the stones it already held (never the one the
 * first action drew), and plays the first action of the best pair. It weighs ending the Measure, and
 * it discards as the greedy practitioner does when nothing on the board helps.
 */
export function planAct(state: GameState, breadth = 8): ActionResult | null {
  const geometry = geometryOf(state);
  const firsts: { act: Act; value: number; result: ActionResult }[] = [];
  for (const act of legal(state)) {
    const read = actValue(state, act, geometry);
    if (read) firsts.push({ act, ...read });
  }
  if (firsts.length === 0) return greedyAct(state);
  firsts.sort((a, b) => b.value - a.value);
  let best: { result: ActionResult; value: number } | null = null;
  for (const first of firsts.slice(0, breadth)) {
    const next = first.result.state;
    let value = first.value;
    if (next.phase === 'playing' && next.actions > 0) {
      const drawn = next.hand.findIndex((stone) => !state.hand.some((held) => held.id === stone.id));
      let second = 0;
      for (const act of legal(next)) {
        if (act.kind === 'discard' || ((act.kind === 'place' || act.kind === 'exchange') && act.hand === drawn)) continue;
        const read = actValue(next, act, geometry);
        if (read && read.value > second) second = read.value;
      }
      // The second action's own worth, less the shape the first one already counted.
      const shape = potential(next.board, geometryOf(next), next.auspices);
      value = (first.result.score?.points ?? 0) + sideValue(state, first.result.score) + Math.max(shape, second * 0.9);
    } else if (next.phase === 'shop' || next.phase === 'victory') {
      value += 1000 + next.actions * 10;
    }
    if (!best || value > best.value) best = { result: first.result, value };
  }
  // Nothing on the board helps at all: let the greedy reading weigh a discard.
  const greedy = greedyAct(state);
  if (greedy?.motion?.kind === 'discard' && (best?.value ?? 0) <= potential(state.board, geometry, state.auspices)) return greedy;
  return best?.result ?? greedy;
}

/** Play the Measure in hand to its end with the planner. */
export function playPlanner(state: GameState, trail?: number[]): GameState {
  let current = state;
  for (let guard = 0; guard < 80 && current.phase === 'playing'; guard++) {
    current = useRelics(current, recorder ?? undefined);
    if (current.phase !== 'playing') break;
    const result = planAct(current);
    if (!result) break;
    current = result.state;
    trail?.push(points(current));
    recorder?.(result);
  }
  return current;
}

/** A small seeded generator, so random practitioners repeat on the same seed. */
function randomSource(seed: number): () => number {
  let r = seed >>> 0 || 1;
  return () => {
    r = (Math.imul(r, 1664525) + 1013904223) >>> 0;
    return r / 4294967296;
  };
}

/** Play the Measure in hand to its end with any legal action, chosen at random. */
export function playRandom(state: GameState, salt = 1, trail?: number[]): GameState {
  const next = randomSource((state.seed * 2654435761) ^ (state.round * 40503) ^ salt);
  let current = state;
  for (let guard = 0; guard < 80 && current.phase === 'playing'; guard++) {
    current = useRelics(current, recorder ?? undefined);
    if (current.phase !== 'playing') break;
    const acts = legal(current);
    if (!acts.length) break;
    let moved = false;
    for (let tries = 0; tries < 8 && !moved; tries++) {
      const result = apply(current, acts[Math.floor(next() * acts.length)]);
      if (result.ok) {
        current = result.state;
        moved = true;
        trail?.push(points(current));
        recorder?.(result);
      }
    }
    if (!moved) break;
  }
  return current;
}

/** Play the Measure in hand to its end with the greedy practitioner; with `discards`, the discard-minded one. */
export function playGreedy(state: GameState, trail?: number[], discards = false): GameState {
  let current = state;
  for (let guard = 0; guard < 80 && current.phase === 'playing'; guard++) {
    current = useRelics(current, recorder ?? undefined);
    if (current.phase !== 'playing') break;
    const result = greedyAct(current, discards);
    if (!result) break;
    current = result.state;
    trail?.push(points(current));
    recorder?.(result);
  }
  return current;
}

function keyOf(state: GameState): string {
  return `${state.board.map((stone) => (stone ? stoneKey(stone) : '.')).join(',')}#${state.hand.map(stoneKey).sort().join(',')}#${state.scoreExact}#${state.actions}#${state.turns ?? ''}#${state.instrument.strokes ?? ''}`;
}

const points = (state: GameState) => Number(state.scoreExact || state.score);

/**
 * Search the Measure in hand, keeping the `width` most promising lines of play at each step. Returns
 * the state at the Measure's end: kept as soon as the target is reached, or with every action spent.
 */
export function playBeam(state: GameState, width: number, trail?: number[]): GameState {
  if (state.phase !== 'playing') return state;
  const geometry = geometryOf(state);
  const credit = new Map<GameState, number>();
  // Each line's previous position, so the line chosen can be read back as a score after each action.
  const parent = new Map<GameState, GameState>();
  // The action that led to each line, kept only while the lab is listening.
  const listening = recorder;
  const done = new Map<GameState, ActionResult>();
  const track = !!trail || !!listening;
  const value = (node: GameState) => points(node) + node.actions * 4 + node.money * 3 + potential(node.board, geometryOf(node), node.auspices) + (credit.get(node) ?? 0);
  let frontier: GameState[] = [useRelics(state)];
  let kept: GameState | null = null;
  let lost: GameState | null = null;
  for (let depth = 0; depth < 60 && frontier.length && !kept; depth++) {
    const next: GameState[] = [];
    const keys = new Set<string>();
    for (const node of frontier) {
      for (const act of legal(node)) {
        const result = apply(node, act);
        if (!result.ok) continue;
        // The free relic habits ride along with the action that made room for them.
        const child = useRelics(result.state);
        if (child.phase === 'shop' || child.phase === 'victory') {
          // Kept: the sooner the better (more money), then the higher.
          if (!kept || child.money > kept.money || (child.money === kept.money && points(child) > points(kept))) {
            kept = child;
            if (track) parent.set(child, node);
            if (listening) done.set(child, result);
          }
        } else if (child.phase === 'defeat') {
          if (!lost || points(child) > points(lost)) {
            lost = child;
            if (track) parent.set(child, node);
            if (listening) done.set(child, result);
          }
        } else {
          const key = keyOf(child);
          if (keys.has(key)) continue;
          keys.add(key);
          const bonus = reformCredit(node, act, child, geometry);
          if (bonus) credit.set(child, bonus);
          if (track) parent.set(child, node);
          if (listening) done.set(child, result);
          next.push(child);
        }
      }
    }
    next.sort((a, b) => value(b) - value(a));
    frontier = next.slice(0, width);
  }
  const line = (end: GameState) => {
    const path: GameState[] = [];
    for (let node: GameState | undefined = end; node && node !== state; node = parent.get(node)) path.push(node);
    path.reverse();
    trail?.push(...path.map(points));
    if (listening) for (const node of path) { const result = done.get(node); if (result) listening(result); }
  };
  const end = kept ?? lost;
  if (end) {
    line(end);
    return end;
  }
  const from = frontier[0] ?? state;
  line(from);
  return playGreedy(from, trail);
}

/* ───────────── the Workshop ───────────── */

interface Purchase {
  label: string;
  kind: string;
  /** The ware itself: a relic, inscription, nature, engraving, formation or service id. */
  id: string;
  price: number;
  buy: (state: GameState) => ActionResult;
}

const COLORS: readonly OrdinaryColor[] = ['red', 'blue', 'green'];

function colorCounts(state: GameState): Record<OrdinaryColor, number> {
  const counts: Record<OrdinaryColor, number> = { red: 0, blue: 0, green: 0 };
  for (const stone of allStones(state)) if (stone.color !== 'prismatic') counts[stone.color] += 1;
  return counts;
}

/** The wares worth considering, each with the stone, point or color a sensible practitioner would choose. */
export function purchases(state: GameState, preferred?: OrdinaryColor, spread = false): Purchase[] {
  const shop = state.shop;
  if (state.phase !== 'shop' || !shop) return [];
  const out: Purchase[] = [];
  const stones = allStones(state);
  const counts = colorCounts(state);
  const ranked = [...COLORS].sort((a, b) => counts[b] - counts[a]);
  const major = preferred ?? ranked[0];
  const minor = [...ranked].reverse().find(color => color !== major && counts[color]) ?? ranked[2];
  const best = (pool: Stone[]) => pool.slice().sort((a, b) => b.baseValue - a.baseValue || (b.enhancements?.length ?? 0) - (a.enhancements?.length ?? 0))[0];
  const geometry = geometryOf(state);
  // Points where most lines meet, for engravings.
  const junctions = geometry.points.map((point) => point.id).sort((a, b) => (geometry.millsAt[b]?.length ?? 0) - (geometry.millsAt[a]?.length ?? 0));

  shop.relics.forEach((offer, index) => {
    if (offer.sold || !canOwn(state.relics, offer.id)) return;
    out.push({ label: `relic ${offer.id}`, kind: 'relic', id: offer.id, price: relicPrice(offer.id, state.degree), buy: (s) => buyRelic(s, index) });
  });
  shop.bonus?.forEach((offer, index) => {
    if (offer.sold || !canOwn(state.relics, offer.id)) return;
    out.push({ label: `relic ${offer.id} (Omen)`, kind: 'relic', id: offer.id, price: relicPrice(offer.id, state.degree), buy: (s) => buyRelic(s, index, true) });
  });
  shop.stones.forEach((offer, index) => {
    if (offer.sold) return;
    // Prisms make a minority stone useful; everything else goes on a strong stone of the main color.
    const pool = stones.filter((stone) => (repeatCut(offer.type) || !hasEnhancement(stone, offer.type)) && stone.color !== 'prismatic');
    if (!pool.length) return;
    const same = pool.filter(stone => stone.color === (offer.type === 'prism' ? minor : major));
    const group = same.length ? same : pool;
    // In the matched audit only, break ties on color by fewest cuts before strength.
    const fewest = spread ? Math.min(...group.map(stone => enhancementsOf(stone).length)) : 0;
    const target = best(spread ? group.filter(stone => enhancementsOf(stone).length === fewest) : group);
    out.push({ label: `inscribe ${offer.type}`, kind: 'inscription', id: offer.type, price: inscriptionPrice(offer.type), buy: (s) => buyStone(s, index, target.id) });
  });
  shop.stock.forEach((offer, index) => {
    if (offer.sold) return;
    out.push({ label: `stone ${offer.stone.intrinsic ?? 'stone'} ${offer.stone.color}`, kind: 'stone', id: offer.stone.intrinsic ?? 'stone', price: offer.price, buy: (s) => buyStock(s, index) });
  });
  shop.engravings.forEach((offer, index) => {
    if (offer.sold) return;
    const spots = junctions.filter((pos) => repeatMark(offer.id) || !state.engravings[pos].includes(offer.id)).slice(0, 2);
    for (const pos of spots) {
      const pair = pairedEngraving(offer.id)
        ? wormholeSeats(state, pos).sort((a,b) => {
          const dist = (i: number) => Math.hypot(geometry.points[i].x - geometry.points[pos].x, geometry.points[i].y - geometry.points[pos].y);
          return dist(b) - dist(a);
        })[0] : undefined;
      if (pairedEngraving(offer.id) && pair == null) continue;
      out.push({ label: `engrave ${offer.id} @${pos}`, kind: 'engraving', id: offer.id, price: ENGRAVING_DEFS[offer.id].price, buy: (s) => buyEngraving(s, index, pos, pair) });
    }
  });
  // One study or breakthrough a visit, a restock notwithstanding; a breakthrough only once its mastery is reached.
  if (!visitOf(shop).studied && !shop.mastery.some((offer) => offer.sold)) {
    shop.mastery.forEach((offer, index) => {
      const price = studyPrice(state, offer);
      if (price == null) return;
      const type = offer.type ?? 'study';
      out.push({ label: `${type} ${offer.id}`, kind: 'study', id: type === 'study' ? offer.id : `${offer.id}:${type}`, price, buy: (s) => buyMastery(s, index) });
    });
  }
  shop.services.forEach((offer, index) => {
    if (offer.sold) return;
    const price = servicePrice(state, offer.id);
    const weakest = stones.filter((stone) => stone.color === minor).sort((a, b) => a.baseValue - b.baseValue)[0];
    const strongest = best(stones.filter((stone) => stone.color === major));
    if (offer.id === 'cull' && weakest) out.push({ label: `cull a ${minor}`, kind: 'service', id: 'cull', price, buy: (s) => buyService(s, index, weakest.id, null) });
    if (offer.id === 'dye' && weakest) out.push({ label: `dye a ${minor} ${major}`, kind: 'service', id: 'dye', price, buy: (s) => buyService(s, index, weakest.id, major as Color) });
    if (offer.id === 'polish' && strongest) out.push({ label: 'polish', kind: 'service', id: 'polish', price, buy: (s) => buyService(s, index, strongest.id, null) });
    if (offer.id === 'replicate' && strongest) out.push({ label: 'replicate', kind: 'service', id: 'replicate', price, buy: (s) => buyService(s, index, strongest.id, null) });
    if (offer.id === 'carve') out.push({ label: `carve ${major}`, kind: 'service', id: 'carve', price, buy: (s) => buyService(s, index, null, major as Color) });
  });
  return out.filter((entry) => entry.price <= state.money);
}

/** The next Measure's score, played in full by the greedy practitioner, over a few shuffles of the bag. */
function outlook(state: GameState, rollouts: number, salt: number): number {
  let total = 0;
  // A rollout is imagined, not played: the lab does not count it.
  const listening = recorder;
  recorder = null;
  try {
    for (let k = 0; k < rollouts; k++) {
      let next = leaveShop({ ...state, rng: { state: (salt * 7919 + k * 104729 + 17) >>> 0 } });
      // Held, so the whole Measure is played whatever its target.
      next = setTarget(setHoldRound(next, true), 0);
      total += points(playGreedy(next));
    }
  } finally {
    recorder = listening;
  }
  return total / rollouts;
}

export interface Appraisal {
  kind: string;
  id: string;
  price: number;
  /** Points the ware added to the next Measure, on average over the shuffles. */
  gain: number;
}

/** How a practitioner restocks: at most `most` times a visit, and only while `reserve` stays in the purse after the fee. */
export interface RestockHabit {
  most: number;
  reserve: number;
}

/** The case restocked, if the habit allows it now; null otherwise. */
function restocked(state: GameState, habit: RestockHabit): GameState | null {
  if (!state.shop || visitOf(state.shop).restocks >= habit.most) return null;
  if (state.money - restockCost(state.shop, state.relics, state.boardId, state.degree) < habit.reserve) return null;
  const result = restockShop(state);
  return result.ok ? result.state : null;
}

export interface ShopLog {
  round: number;
  money: number;
  bought: { label: string; kind: string; id: string; price: number; gain: number }[];
  /** Every ware rated on arrival, before anything was bought, and the next Measure's score without any. */
  appraisals: Appraisal[];
  outlook: number;
}

/**
 * Buy what most improves the next Measure for its price, one ware at a time, while a ware still
 * helps by at least `threshold` of the Measure's score. Leaves the Workshop afterwards.
 */
export function shopByOutlook(
  state: GameState,
  opts: { rollouts: number; picks: number; threshold: number; restock?: RestockHabit },
): { state: GameState; log: ShopLog } {
  const log: ShopLog = { round: state.round, money: state.money, bought: [], appraisals: [], outlook: 0 };
  let current = state;
  const salt = (state.seed ^ (state.round * 2654435761)) >>> 0;
  for (let pick = 0; pick < opts.picks; pick++) {
    const base = outlook(current, opts.rollouts, salt);
    if (pick === 0) log.outlook = Math.round(base);
    let chosen: { purchase: Purchase; state: GameState; gain: number; rate: number } | null = null;
    for (const purchase of purchases(current)) {
      const bought = purchase.buy(current);
      if (!bought.ok) continue;
      const gain = outlook(bought.state, opts.rollouts, salt) - base;
      if (pick === 0) log.appraisals.push({ kind: purchase.kind, id: purchase.id, price: purchase.price, gain: Math.round(gain) });
      const rate = gain / Math.max(1, purchase.price);
      const floor = Math.max(1, base * opts.threshold);
      if (gain > floor && (!chosen || rate > chosen.rate)) chosen = { purchase, state: bought.state, gain, rate };
    }
    if (!chosen) {
      // Nothing here is worth it: look at a fresh case, if the habit allows. A restock is not a pick.
      const fresh = opts.restock ? restocked(current, opts.restock) : null;
      if (!fresh) break;
      log.bought.push({ label: 'restock', kind: 'restock', id: 'restock', price: current.money - fresh.money, gain: 0 });
      current = fresh;
      pick -= 1;
      continue;
    }
    log.bought.push({ label: chosen.purchase.label, kind: chosen.purchase.kind, id: chosen.purchase.id, price: chosen.purchase.price, gain: Math.round(chosen.gain) });
    current = chosen.state;
  }
  return { state: current, log };
}

/**
 * Shop without a thought: any ware the purse allows, at random, until the purse or the picks run out.
 * With a restock habit, a bare case is restocked before giving up.
 */
export function shopRandomly(state: GameState, picks: number, restock?: RestockHabit): { state: GameState; log: ShopLog } {
  const log: ShopLog = { round: state.round, money: state.money, bought: [], appraisals: [], outlook: 0 };
  const next = randomSource((state.seed * 40503) ^ (state.round * 2654435761) ^ 7);
  let current = state;
  for (let pick = 0; pick < picks; pick++) {
    const wares = purchases(current);
    if (!wares.length) {
      const fresh = restock ? restocked(current, restock) : null;
      if (!fresh) break;
      log.bought.push({ label: 'restock', kind: 'restock', id: 'restock', price: current.money - fresh.money, gain: 0 });
      current = fresh;
      pick -= 1;
      continue;
    }
    const ware = wares[Math.floor(next() * wares.length)];
    const result = ware.buy(current);
    if (!result.ok) continue;
    log.bought.push({ label: ware.label, kind: ware.kind, id: ware.id, price: ware.price, gain: 0 });
    current = result.state;
  }
  return { state: current, log };
}

/**
 * Buy relics and nothing else, any relic the purse allows, at random, until the purse or the picks run
 * out. With a restock habit, a case with no affordable relic is restocked before giving up.
 */
export function shopRelicsRandomly(state: GameState, picks: number, restock?: RestockHabit): { state: GameState; log: ShopLog } {
  const log: ShopLog = { round: state.round, money: state.money, bought: [], appraisals: [], outlook: 0 };
  const next = randomSource((state.seed * 69069) ^ (state.round * 2654435761) ^ 11);
  let current = state;
  for (let pick = 0; pick < picks; pick++) {
    const wares = purchases(current).filter((ware) => ware.kind === 'relic' && current.money >= ware.price);
    if (!wares.length) {
      const fresh = restock ? restocked(current, restock) : null;
      if (!fresh) break;
      log.bought.push({ label: 'restock', kind: 'restock', id: 'restock', price: current.money - fresh.money, gain: 0 });
      current = fresh;
      pick -= 1;
      continue;
    }
    const ware = wares[Math.floor(next() * wares.length)];
    const result = ware.buy(current);
    if (!result.ok) break;
    log.bought.push({ label: ware.label, kind: ware.kind, id: ware.id, price: ware.price, gain: 0 });
    current = result.state;
  }
  return { state: current, log };
}

const NAIVE_ORDER = ['relic', 'inscription', 'stone', 'study', 'engraving'];

/**
 * Shop as a newcomer might, without weighing anything: the first relic on the counter, then
 * inscriptions on strong stones of the main color, then stones, studies and engravings, until the
 * purse is empty. Services are left alone.
 */
export function shopNaively(state: GameState, picks: number, restock?: RestockHabit, engravingsFirst = false): { state: GameState; log: ShopLog } {
  const log: ShopLog = { round: state.round, money: state.money, bought: [], appraisals: [], outlook: 0 };
  let current = state;
  const order = engravingsFirst ? ['engraving', ...NAIVE_ORDER.slice(0, -1)] : NAIVE_ORDER;
  for (let pick = 0; pick < picks; pick++) {
    const wares = purchases(current).filter((entry) => order.includes(entry.kind));
    wares.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
    let bought = false;
    for (const ware of wares) {
      const result = ware.buy(current);
      if (!result.ok) continue;
      log.bought.push({ label: ware.label, kind: ware.kind, id: ware.id, price: ware.price, gain: 0 });
      current = result.state;
      bought = true;
      break;
    }
    if (!bought) {
      const fresh = restock ? restocked(current, restock) : null;
      if (!fresh) break;
      log.bought.push({ label: 'restock', kind: 'restock', id: 'restock', price: current.money - fresh.money, gain: 0 });
      current = fresh;
      pick -= 1;
    }
  }
  return { state: current, log };
}
