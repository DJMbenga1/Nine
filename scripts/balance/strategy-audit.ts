// Reproduce with the commands in docs/strategy-audit.md. No game settings are overridden in live play.
import { isDirectFormation } from '../../src/game/defs';
import { BOARD_IDS } from '../../src/game/boards';
import { INSTRUMENT_IDS } from '../../src/game/instruments';
import { allStones, createRun, endRound, holdsMeasure, leaveShop, moveStone, moveTargets, previewMove, restockShop, setChallenges } from '../../src/game/game';
import { ENGRAVING_TAGS, INSCRIPTION_TAGS, RELIC_TAGS, STOCK_TAGS, STUDY_TAGS } from '../../src/game/tags';
import type { ActionResult, GameState, OrdinaryColor, TagWeights } from '../../src/game/types';
import { greedyAct, planAct, purchases, useRelics } from './bots';

const styles = ['flex', 'red', 'blue', 'green', 'discard', 'wild', 'movement', 'inscription', 'formation'] as const;
type Style = typeof styles[number];
type Ware = ReturnType<typeof purchases>[number];
const colorOf = (style: Style): OrdinaryColor | undefined =>
  style === 'red' || style === 'blue' || style === 'green' ? style : undefined;
const tags: Record<string, Record<string, TagWeights>> = {
  relic: RELIC_TAGS, engraving: ENGRAVING_TAGS, stone: STOCK_TAGS, inscription: INSCRIPTION_TAGS,
};

// 2 = strongly tagged relic or engraving. 1 = supporting material. The waxes pay the
// scoring color, even though the Workshop also tags the color held back in the hand.
function support(style: Style, x: Ware): number {
  if (style === 'flex') return 0;
  const t = tags[x.kind]?.[x.id] ?? {};
  const core = x.kind === 'relic' || x.kind === 'engraving';
  const color = colorOf(style);
  if (color) {
    const wax: Record<string, string> = { 'indigo-seal': 'blue', 'scarlet-seal': 'red', 'jade-seal': 'green' };
    if (core && t[color] && (!wax[x.id] || wax[x.id] === color)) return 2;
    return Number((x.kind === 'stone' && x.label.endsWith(' ' + color)) ||
      (x.kind === 'service' && ['dye', 'carve', 'replicate', 'cull'].includes(x.id)));
  }
  if (style === 'formation' && x.kind === 'study') return 1;
  if (style === 'inscription' && x.kind === 'inscription') return 1;
  if (style === 'wild' && x.kind === 'stone' && x.label.endsWith(' prismatic')) return 1;
  const weight = style === 'formation'
    ? Math.max(t.mastery ?? 0, ...Object.keys(STUDY_TAGS).map(k => t[k as keyof TagWeights] ?? 0))
    : t[style === 'movement' ? 'move' : style === 'inscription' ? 'inscribed' : style as 'wild' | 'discard'] ?? 0;
  return core && weight >= 0.8 ? 2 : Number(weight >= 0.5);
}

// Same budget, opening inventory and RNG for the two observations. Nothing here feeds the buyer.
function opportunities(s: GameState, style: Style) {
  const seen = (state: GameState) => {
    const rich = { ...state, money: 9999 };
    let offered = 0, affordable = 0;
    for (const x of purchases(rich, colorOf(style))) {
      const level = support(style, x);
      if (!level || !x.buy(rich).ok) continue;
      offered = Math.max(offered, level);
      if (x.price <= state.money && x.buy(state).ok) affordable = Math.max(affordable, level);
    }
    return { offered, affordable };
  };
  const reroll = restockShop(s);
  if (!reroll.ok || reroll.state.money !== s.money) throw Error('Expected free reroll');
  return { open: seen(s), roll: seen(reroll.state) };
}

function visit(s: GameState, style: Style, bought: string[]) {
  let supplied = false;
  const rank = (x: Ware) => {
    const base = x.kind === 'relic' ? 9 : x.kind === 'engraving' ? 8 : x.kind === 'study' ? 7 :
      x.kind === 'inscription' ? 6 : x.kind === 'stone' && x.id !== 'stone' ? 5 :
      x.id === 'dye' || x.id === 'cull' ? 4 : 1;
    const level = support(style, x);
    return (level === 1 && supplied ? 0 : level * 20) + base;
  };
  let rolled = false;
  for (let k = 0; k < 40; k++) {
    const offers = purchases(s, colorOf(style)).sort((a,b) => rank(b) - rank(a) || a.price - b.price);
    let next: GameState | undefined;
    for (const x of offers) {
      if (!rolled && rank(x) < (style === 'flex' ? 8 : 20)) break;
      const result = x.buy(s);
      if (result.ok) {
        bought.push([support(style,x), x.kind, x.id].join('/'));
        if (support(style, x) === 1) supplied = true;
        next = result.state;
        break;
      }
    }
    if (next) s = next;
    else if (!rolled) {
      const result = restockShop(s);
      if (!result.ok || result.state.money !== s.money) throw Error('Unexpected reroll fee');
      s = result.state;
      rolled = true;
    } else return s;
  }
  throw Error('Workshop loop');
}

// Sensitivity check. Take a scoring slide over a placement worth up to 25% more.
// Use only the on-board previews and compare against the best slide, not the first found.
function favorSlide(s: GameState, candidate: ActionResult | null) {
  if (candidate?.motion?.kind !== 'place' || candidate.motion.stoneId === 'chalk') return candidate;
  let best = 0;
  let slide: [number, number] | undefined;
  s.board.forEach((stone, from) => {
    if (!stone) return;
    for (const to of moveTargets(s, from)) {
      const points = previewMove(s, from, to)?.points ?? 0;
      if (points > best) { best = points; slide = [from, to]; }
    }
  });
  return slide && best * 1.25 >= (candidate.score?.points ?? 0) ? moveStone(s, ...slide) : candidate;
}

const cleared = (s: GameState) => s.phase === 'shop' || s.phase === 'victory';
function finish(opening: GameState, plan = false) {
  let state = opening;
  const used = new Set<string>();
  const events: Record<string, number> = {};
  const count = (key: string, amount = 1) => { events[key] = (events[key] ?? 0) + amount; };
  const inscribed = new Set(allStones(opening).filter(x => x.type !== 'ordinary' || x.enhancements?.length).map(x => x.id));
  let peak = 0;
  const observe = (a: ActionResult) => {
    if (!a.ok) throw Error('Invalid action');
    if (a.motion?.kind === 'pull') count('pull');
    if (a.discard) count('discard', 1 + (a.additionalDiscards?.length ?? 0));
    for (const d of [a.discard, ...(a.additionalDiscards ?? [])]) d?.relics.forEach(id => used.add(id));
    a.score?.relics.forEach(id => used.add(id));
    for (const award of a.score?.achievements ?? []) count(award.id);
    for (const m of a.score?.mills ?? []) {
      count('mills');
      count(m.color);
      if (isDirectFormation(m.formation)) count(m.formation);
      if (m.parts.some(p => inscribed.has(p.stoneId))) count('inscription');
      if (m.parts.some(p => p.color === 'prismatic' || p.type === 'prism') || m.hits.some(h => h.id === 'prismatic')) count('wild');
      if (m.reformed) count('repeat');
      if (['move','wheel','exchange','procession','pull'].includes(a.motion?.kind ?? '')) count('movement');
      for (const hit of m.hits) used.add(hit.id);
    }
    peak = Math.max(peak, a.score?.points ?? 0);
  };
  for (let step = 0; state.phase === 'playing' && step < 150; step++) {
    state = useRelics(state, observe);
    if (state.phase !== 'playing') break;
    const choice = plan ? planAct(state, 2) : greedyAct(state, true);
    const candidate = slideCheck && state.round > 1 ? favorSlide(state, choice) : choice;
    if (!candidate) break;
    let act: ActionResult = candidate;
    while (act.pyre) {
      const choice = act.pyre;
      const cheapest = [...choice.stones].sort((a,b) => a.baseValue - b.baseValue)[0];
      const paid = choice.sacrifice(choice.lines[0].millId, cheapest.id);
      if (!paid.ok || (paid.score?.points ?? 0) <= (act.score?.points ?? 0)) break;
      act = paid;
      count('pyre');
    }
    const offer = act.investment;
    if (offer) {
      const slots = [...offer.stones].sort((a,b) => b.stone.baseValue - a.stone.baseValue)
        .slice(0, Math.floor(offer.money / offer.price));
      if (slots.length) {
        act = offer.invest(slots.map(x => x.stone.id))!;
        count('invest', slots.length);
      }
    }
    observe(act);
    state = act.state;
  }
  if (state.phase === 'playing' && holdsMeasure(state)) state = endRound(state);
  if (state.phase === 'playing') throw Error('Unfinished ' + JSON.stringify([state.seed,state.round,state.actions,state.relics]));
  for (const id of state.memory.used ?? []) used.add(id);
  return { state, events, peak, used: [...used] };
}

declare const process: { argv: string[] };
const shard = Number(process.argv[2] ?? 0);
const count = Number(process.argv[3] ?? 144);
if (![0,1,2,3].includes(shard) || !Number.isInteger(count) || count < 1) throw Error('Expected shard 0–3 and seed count');
// Optional seed/style pairs restrict replay to nominated VI arrivals, through that Measure only.
const slideCheck = process.argv[4] === '--slide';
const replay = new Set(slideCheck ? [] : process.argv.slice(4));
for (let i = shard; i < count; i += 4) {
  const board = BOARD_IDS[i % BOARD_IDS.length];
  const instrument = INSTRUMENT_IDS[Math.floor(i / BOARD_IDS.length) % INSTRUMENT_IDS.length];
  const seed = 401701 + i;
  for (const style of styles) {
    if (slideCheck && style !== 'movement') continue;
    if (replay.size && !replay.has(seed + '/' + style)) continue;
    let state = createRun(seed, { board, instrument });
    const rows: Record<string, unknown>[] = [];
    let paid: GameState | undefined;
    while (state.phase === 'playing') {
      const opening = state;
      const omens = opening.challenge.measure?.omens ?? [];
      if (replay.size && opening.round === 6 && paid) {
        // Both selected Omens affect play without drawing a board of their own. Keep the
        // generated Afflictions intact, but remove the Omen before determining hand size.
        const upcoming = paid.challenge.upcoming!;
        if (!['broken-serpent', 'fixed-form'].includes(upcoming.omens[0])) throw Error('Unexpected Omen');
        const plain = leaveShop({ ...paid, challenge: { ...paid.challenge,
          upcoming: { ...upcoming, kind: 'affliction', omens: [], tier: null } } });
        const actual = finish(opening).state;
        const noOmen = finish(plain).state;
        const planned = finish(opening, true).state;
        const control = finish(plain, true).state;
        console.log(JSON.stringify({ seed, style, omens, score: actual.score, kept: cleared(actual),
          greedyNoOmen: cleared(noOmen), planned: cleared(planned), control: cleared(control), plannedScore: planned.score, controlScore: control.score }));
        break;
      }
      const { state: end, events, peak, used } = finish(opening);
      const bought: string[] = [];
      const row = { round: opening.round, omens, kept: cleared(end), score: end.score, target: opening.target,
        cash: end.money, actions: end.actions, peak, events, used, bought };
      rows.push(row);
      if (!slideCheck && !replay.size && omens.length && paid) {
        const plain = leaveShop(setChallenges(paid, false));
        if (plain.challenge.measure?.omens.length) throw Error('Control has an Omen');
        const control = finish(plain).state;
        Object.assign(row, { control: cleared(control), controlScore: control.score, plainTarget: plain.target,
          sameHand: opening.hand.map(x => x.id).join() === plain.hand.map(x => x.id).join() });
      }
      state = end;
      if (end.phase !== 'shop') break;
      if (!slideCheck && !replay.size && style !== 'flex') Object.assign(row, opportunities(end, style));
      paid = visit(end, style, bought);
      state = leaveShop(paid);
    }
    if (!replay.size) console.log(JSON.stringify({ style, seed, board, instrument, won: state.phase === 'victory', rows }));
  }
}
