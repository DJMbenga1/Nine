/**
 * One Attempt, played start to finish by a practitioner, with a record of every Measure.
 */
import { BALANCE, FORMATION_IDS, STUDY_LEVELS, isDirectFormation, useBalance, type BalanceConfig } from '../../src/game/defs';
import { progressOf } from '../../src/game/mastery';
import { actionFormationName } from '../../src/game/scoring';
import { createRun, endRound, forceChallenge, holdsMeasure, leaveShop, measureOf, setHoldRound, setTarget, type RunOptions } from '../../src/game/game';
import { drawSchedule, type MeasureForce } from '../../src/game/challenge';
import { drawPaleNature } from '../../src/game/omen-draw';
import type { ActionResult, BoardId, FormationId, GameState, InstrumentId } from '../../src/game/types';
import { playBeam, playGreedy, playPlanner, playRandom, setRecorder, shopByOutlook, shopNaively, shopRandomly, shopRelicsRandomly, type Appraisal, type RestockHabit, type ShopLog } from './bots';

export interface Policy {
  /** Short name used in tables. */
  name: string;
  play: 'greedy' | 'beam' | 'random' | 'planner';
  /** A greedy player who weighs each stone's fit before discarding it, and what the discard relics pay. */
  discards?: boolean;
  /** Lines kept by the beam. */
  width?: number;
  /** none: never; naive: fixed priorities, no weighing; outlook: rate each ware by playing ahead; random: anything. */
  shop: 'none' | 'naive' | 'outlook' | 'random' | 'relics';
  /** Shuffles of the bag used to rate a ware. */
  rollouts?: number;
  /** Most wares bought on one visit. */
  picks?: number;
  /** Least gain, as a share of the next Measure's score, worth paying for. */
  threshold?: number;
  /** Restocks the case when nothing in it is worth buying: at most `most` a visit, keeping `reserve`. Omit to never restock. */
  restock?: RestockHabit;
}

export const POLICIES: Record<string, Policy> = {
  /** Plays well, never shops: the case the balance must defeat. */
  hoarder: { name: 'hoarder', play: 'beam', width: 8, shop: 'none' },
  /** Plays like a newcomer, never shops. */
  'casual-hoarder': { name: 'casual-hoarder', play: 'greedy', shop: 'none' },
  /** Plays like a newcomer, shops like one: relics and inscriptions first, nothing weighed. */
  engraver: { name: 'engraver', play: 'greedy', shop: 'naive', picks: 6, restock: { most: 4, reserve: 3 } },
  newcomer: { name: 'newcomer', play: 'greedy', shop: 'naive', picks: 6, restock: { most: 4, reserve: 3 } },
  /** Plays like a newcomer, shops sensibly. */
  casual: { name: 'casual', play: 'greedy', shop: 'outlook', rollouts: 3, picks: 3, threshold: 0.02, restock: { most: 4, reserve: 3 } },
  /** Plays well and shops sensibly. */
  expert: { name: 'expert', play: 'beam', width: 8, shop: 'outlook', rollouts: 3, picks: 4, threshold: 0.02, restock: { most: 4, reserve: 3 } },
  /** Plans two actions ahead with only what a person sees (never the bag), and shops sensibly. */
  planner: { name: 'planner', play: 'planner', shop: 'outlook', rollouts: 3, picks: 4, threshold: 0.02, restock: { most: 4, reserve: 3 } },
  /** Does anything: a random legal action, a random ware. Should never keep the Ninth. */
  random: { name: 'random', play: 'random', shop: 'random', picks: 6 },
  /** Plays well, shops like a newcomer: every relic, then inscriptions, nothing weighed. */
  tactician: { name: 'tactician', play: 'beam', width: 8, shop: 'naive', picks: 6, restock: { most: 4, reserve: 3 } },
  /** Plays well, shops at random: whatever ware comes to hand, restocking when the case is bare. No build. */
  drifter: { name: 'drifter', play: 'beam', width: 8, shop: 'random', picks: 6, restock: { most: 4, reserve: 3 } },
  /** Plays well, buys random relics and nothing else, restocking to find more: no stones, inscriptions or studies. */
  collector: { name: 'collector', play: 'beam', width: 8, shop: 'relics', picks: 6, restock: { most: 4, reserve: 3 } },
  /** Plays like a newcomer, buys random relics and nothing else: the ordinary player who shops without a plan. */
  'casual-collector': { name: 'casual-collector', play: 'greedy', shop: 'relics', picks: 6, restock: { most: 4, reserve: 3 } },
  /** Plays like a newcomer who discards with care: weighs each stone's fit, and what the discard relics pay. Never shops. */
  discarder: { name: 'discarder', play: 'greedy', discards: true, shop: 'none' },
  /** Plays well and shops for the build: weighs every ware against what it holds and spends more freely than the expert. */
  builder: { name: 'builder', play: 'beam', width: 8, shop: 'outlook', rollouts: 3, picks: 6, threshold: 0.005, restock: { most: 4, reserve: 3 } },
};

export interface MeasureRecord {
  round: number;
  target: number;
  actionsGiven: number;
  score: number;
  actionsLeft: number;
  kept: boolean;
  challenge: string;
  omens: string[];
  severity: string | null;
  afflictions: string[];
  /** Relics owned while the Measure was played. */
  relics: string[];
  /** Money on reaching the Workshop, before spending. */
  money: number;
  engravingOffers?: string[];
  bought: string[];
  boughtIds: { kind: string; id: string }[];
  spent: number;
  /** Mastery levels and breakthroughs held after the Measure and its Workshop: practice, studies and grants alike. */
  mastery: Record<string, number>;
  breakthroughs: Record<string, number>;
  /** How the rollout shopper rated every ware on arrival, and the next Measure's score without any. */
  appraisals?: Appraisal[];
  outlook?: number;
}

/**
 * How an Attempt was actually played: every committed action, every formation scored and what its
 * bonus was worth, and the studies the case held. Keyed by the formation's own id, so the same
 * tally reads any set of formations.
 */
export interface PlayStats {
  /** Every committed action by kind, the relic abilities (exchange, procession, altar…) included. */
  actions: Record<string, number>;
  /** Actions that scored at least one line, by how the stone arrived. */
  scoring: { place: number; move: number };
  /**
   * Per formation: lines (or board awards) scored, the formation bonus they carried, and the points
   * of those lines. A Double Mill counts each of its lines.
   */
  formations: Record<string, { count: number; bonus: number; points: number; breakthrough: number }>;
  /** The most times each formation scored in a single Measure. */
  peak: Record<string, number>;
  /** Studies on the case when a Workshop opened, and studies bought. */
  studiesOffered: Record<string, number>;
  studiesBought: Record<string, number>;
  /** Workshops visited, and the share of them that opened with a study in the case. */
  visits: number;
  visitsWithStudy: number;
  /** Practice earned per formation (one per completion, a Perfect Ring per award), and the levels it reached. */
  practice: Record<string, number>;
  practised: Record<string, number>;
  /** Levels a relic granted per formation. */
  granted: Record<string, number>;
  /** Workshop purchases by kind, the levels studies bought, and the money spent on all three. */
  bought: { study: number; advanced: number; breakthrough: number };
  studiedLevels: number;
  masterySpend: number;
  /** Each breakthrough bought: its formation, its tier and the Measure whose Workshop sold it. */
  breakthroughsAt: { id: string; tier: number; round: number }[];
}

export function emptyStats(): PlayStats {
  return {
    actions: { place: 0, move: 0, discard: 0 },
    scoring: { place: 0, move: 0 },
    formations: {},
    peak: {},
    studiesOffered: {},
    studiesBought: {},
    visits: 0,
    visitsWithStudy: 0,
    practice: {},
    practised: {},
    granted: {},
    bought: { study: 0, advanced: 0, breakthrough: 0 },
    studiedLevels: 0,
    masterySpend: 0,
    breakthroughsAt: [],
  };
}

/** Count one committed action into the Attempt's tally and the Measure's. */
export function tally(stats: PlayStats, measure: Record<string, number>, result: ActionResult): void {
  const motion = result.motion?.kind;
  if (motion) stats.actions[motion] = (stats.actions[motion] ?? 0) + 1;
  for (const gain of result.practice ?? []) {
    stats.practice[gain.id] = (stats.practice[gain.id] ?? 0) + gain.earned;
    stats.practised[gain.id] = (stats.practised[gain.id] ?? 0) + gain.to - gain.from;
  }
  for (const grant of result.granted ?? []) stats.granted[grant.id] = (stats.granted[grant.id] ?? 0) + grant.to - grant.from;
  const score = result.score;
  if (!score) return;
  if (score.mills.length > 0 && (motion === 'place' || motion === 'move')) stats.scoring[motion] += 1;
  const note = (key: string, bonus: number, points: number, secret = 0) => {
    const entry = (stats.formations[key] ??= { count: 0, bonus: 0, points: 0, breakthrough: 0 });
    entry.count += 1;
    entry.bonus += bonus;
    entry.points += points;
    entry.breakthrough += secret;
    measure[key] = (measure[key] ?? 0) + 1;
    stats.peak[key] = Math.max(stats.peak[key] ?? 0, measure[key]);
  };
  // Count each board award once, including any stone points from lines it took over.
  for (const award of score.achievements) note(award.id, award.base ?? award.points, award.points, award.breakthrough ? award.points - (award.base ?? award.points) : 0);
  for (const mill of score.mills) {
    if (!isDirectFormation(mill.formation)) {
      stats.formations[mill.formation].points += Number(mill.exact ?? mill.total);
      continue;
    }
    // The flat named for its formation: a crooked mill beside a Double is not one of its lines.
    const label = actionFormationName(score.mills, mill.formation);
    const bonus = mill.flats.filter((flat) => flat.label === label && !flat.relic).reduce((sum, flat) => sum + flat.amount, 0);
    const total = Number(mill.exact ?? mill.total);
    // The breakthrough is the line's first multiplier: what it added is the line less the line without it.
    const factor = mill.multipliers.find((entry) => entry.breakthrough)?.factor ?? 1;
    note(mill.formation, bonus, total, factor > 1 ? total - total / factor : 0);
  }
}

export interface AttemptRecord {
  seed: number;
  board: BoardId;
  instrument: InstrumentId;
  policy: string;
  won: boolean;
  /** Measures kept. 9 is a won Attempt. */
  kept: number;
  measures: MeasureRecord[];
  play: PlayStats;
}

export interface CeilingRecord {
  seed: number;
  board: BoardId;
  instrument: InstrumentId;
  policy: string;
  spent: number[];
  /** The most the practitioner scored in each Measure, playing every action. */
  scores: number[];
  targets: number[];
  /** What was changed at the start, for a trial: a relic granted, or nothing. */
  arm?: string;
  /** Per Measure, the score after each action: how many actions any target would have needed. */
  trails?: number[][];
}

/** One Measure of a challenge trial, played with every action under one forced challenge. */
export interface ChallengeArm {
  round: number;
  arm: string;
  score: number;
  target: number;
  given: number;
}

export interface ChallengeTrialRecord {
  seed: number;
  board: BoardId;
  instrument: InstrumentId;
  policy: string;
  arms: ChallengeArm[];
}

const points = (state: GameState) => Number(state.scoreExact || state.score);

function play(state: GameState, policy: Policy, trail?: number[]): GameState {
  if (policy.play === 'random') return playRandom(state, 1, trail);
  if (policy.play === 'planner') return playPlanner(state, trail);
  return policy.play === 'beam' ? playBeam(state, policy.width ?? 8, trail) : playGreedy(state, trail, !!policy.discards);
}

function shop(state: GameState, policy: Policy): { state: GameState; log: ShopLog } {
  if (policy.shop === 'naive') return shopNaively(state, policy.picks ?? 6, policy.restock, policy.name === 'engraver');
  if (policy.shop === 'random') return shopRandomly(state, policy.picks ?? 6, policy.restock);
  if (policy.shop === 'relics') return shopRelicsRandomly(state, policy.picks ?? 6, policy.restock);
  return shopByOutlook(state, { rollouts: policy.rollouts ?? 3, picks: policy.picks ?? 3, threshold: policy.threshold ?? 0.02, restock: policy.restock });
}


/** The levels and breakthroughs a state holds, as plain numbers. */
function masteryOf(state: GameState): { mastery: Record<string, number>; breakthroughs: Record<string, number> } {
  const progress = progressOf(state);
  const mastery: Record<string, number> = {};
  const breakthroughs: Record<string, number> = {};
  for (const id of FORMATION_IDS) {
    mastery[id] = state.mastery[id] ?? 1;
    breakthroughs[id] = progress.breakthroughs[id] ?? 0;
  }
  return { mastery, breakthroughs };
}

function describe(state: GameState): string {
  const measure = measureOf(state);
  if (!measure || measure.kind === 'clear') return 'clear';
  if (measure.kind === 'omen') return `omen:${measure.omens.join('+')}`;
  return `affliction:${measure.severity ?? '?'}`;
}

export function runAttempt(seed: number, options: RunOptions, policy: Policy): AttemptRecord {
  let state = createRun(seed, options);
  const measures: MeasureRecord[] = [];
  const stats = emptyStats();
  for (let guard = 0; guard < 12; guard++) {
    const target = state.target;
    const actionsGiven = state.actions;
    const challenge = describe(state);
    const measure = measureOf(state);
    const relics = [...state.relics];
    const round = state.round;
    const inMeasure: Record<string, number> = {};
    setRecorder((result) => tally(stats, inMeasure, result));
    try {
      state = play(state, policy);
    } finally {
      setRecorder(null);
    }
    // The Unclosed Door holds a Measure open past its target: a practitioner who stopped there keeps it.
    if (state.phase === 'playing' && !state.holdRound && holdsMeasure(state)) state = endRound(state);
    if (state.phase === 'playing') {
      throw new Error(`${policy.name} stopped during Measure ${round} on seed ${seed} with ${state.actions} actions left`);
    }
    const kept = state.phase === 'shop' || state.phase === 'victory';
    const record: MeasureRecord = {
      round,
      target,
      actionsGiven,
      score: points(state),
      actionsLeft: state.actions,
      kept,
      challenge,
      omens: measure?.omens ?? [],
      severity: measure?.severity ?? null,
      afflictions: [...new Set(measure?.afflictions ?? [])],
      relics,
      money: state.money,
      engravingOffers: state.shop?.engravings.map(o => o.id),
      bought: [],
      boughtIds: [],
      spent: 0,
      ...masteryOf(state),
    };
    measures.push(record);
    if (state.phase !== 'shop') break;
    stats.visits += 1;
    const studies = state.shop?.mastery ?? [];
    if (studies.length) stats.visitsWithStudy += 1;
    for (const offer of studies) stats.studiesOffered[offer.id] = (stats.studiesOffered[offer.id] ?? 0) + 1;
    if (policy.shop !== 'none') {
      const shopped = shop(state, policy);
      for (const entry of shopped.log.bought) {
        if (entry.kind !== 'study') continue;
        // A study's id is its formation; an advanced study or a breakthrough adds its kind after a colon.
        const [formation, type = 'study'] = entry.id.split(':') as [string, 'study' | 'advanced' | 'breakthrough' | undefined];
        stats.studiesBought[formation] = (stats.studiesBought[formation] ?? 0) + 1;
        stats.bought[type] += 1;
        stats.masterySpend += entry.price;
        if (type === 'breakthrough') stats.breakthroughsAt.push({ id: formation, tier: progressOf(shopped.state).breakthroughs[formation as FormationId], round });
        else stats.studiedLevels += STUDY_LEVELS[type];
      }
      record.bought = shopped.log.bought.map((entry) => entry.label);
      record.boughtIds = shopped.log.bought.map((entry) => ({ kind: entry.kind, id: entry.id }));
      if (shopped.log.appraisals.length) {
        record.appraisals = shopped.log.appraisals;
        record.outlook = shopped.log.outlook;
      }
      record.spent = state.money - shopped.state.money;
      state = shopped.state;
      Object.assign(record, masteryOf(state));
    }
    state = leaveShop(state);
  }
  return {
    seed,
    board: state.boardId,
    instrument: state.instrumentId,
    policy: policy.name,
    won: state.phase === 'victory',
    kept: measures.filter((entry) => entry.kept).length,
    measures,
    play: stats,
  };
}

/**
 * Play all nine Measures with every action, whatever the target, and record the most each one
 * scored: how far the stones can go. A practitioner who shops still shops between Measures, on the
 * keeping money alone (no unused actions are left to pay for).
 */
export function runCeiling(seed: number, options: RunOptions, policy: Policy, setup?: { arm: string; apply: (state: GameState) => GameState }): CeilingRecord {
  let state = createRun(seed, options);
  if (setup) state = setup.apply(state);
  const scores: number[] = [];
  const targets: number[] = [];
  const spent: number[] = [];
  const trails: number[][] = [];
  for (let round = 1; round <= 9; round++) {
    targets.push(state.target);
    state = setTarget(setHoldRound(state, true), 0);
    const trail: number[] = [];
    state = play(state, policy, trail);
    trails.push(trail);
    scores.push(points(state));
    if (state.phase !== 'shop') break;
    if (policy.shop !== 'none') {
      const before = state.money;
      state = shop(state, policy).state;
      spent.push(before - state.money);
    }
    state = leaveShop(state);
  }
  return { seed, board: state.boardId, instrument: state.instrumentId, policy: policy.name, scores, targets, spent, arm: setup?.arm, trails: setup ? undefined : trails };
}

/**
 * Play an Attempt as runCeiling does, and at the start of each listed Measure branch off: play that
 * Measure once under each forced challenge (an Omen, an Affliction, a clear board), from the same
 * build and the same draw, and record the score and the target. The Attempt itself goes on under
 * the challenge it drew.
 */
export function runChallengeTrial(
  seed: number,
  options: RunOptions,
  policy: Policy,
  arms: Record<number, { arm: string; force: MeasureForce }[]>,
): ChallengeTrialRecord {
  let state = createRun(seed, options);
  const results: ChallengeArm[] = [];
  const neutral = drawSchedule(seed);
  for (let round = 1; round <= 9; round++) {
    for (const { arm, force } of arms[round] ?? []) {
      let source = state;
      if (arm === 'neutral draw') {
        source = { ...state, challenge: { ...state.challenge, ...neutral } };
      } else if (force.omens?.includes('pale-stone') && !state.challenge.measure.omens.includes('pale-stone')) {
        const pale = drawPaleNature(state, round);
        if (!pale) continue;
        source = { ...state, challenge: { ...state.challenge, pale } };
      }
      let branch = forceChallenge(source, force);
      const target = branch.target;
      const given = branch.actions;
      branch = play(setHoldRound(branch, true), policy);
      results.push({ round, arm, score: points(branch), target, given });
    }
    state = setTarget(setHoldRound(state, true), 0);
    state = play(state, policy);
    if (state.phase !== 'shop') break;
    if (policy.shop !== 'none') state = shop(state, policy).state;
    state = leaveShop(state);
  }
  return { seed, board: state.boardId, instrument: state.instrumentId, policy: policy.name, arms: results };
}

/** One Measure of a skill trial: the same position played by the search, the one-action player and at random. */
export interface SkillRound {
  round: number;
  target: number;
  given: number;
  /** Scores playing every action. */
  beam: number;
  greedy: number;
  random: number;
  /** Actions spent before the target was reached, playing to keep it; null when it was not reached. */
  beamUsed: number | null;
  greedyUsed: number | null;
}

export interface SkillTrialRecord {
  seed: number;
  board: BoardId;
  instrument: InstrumentId;
  policy: string;
  rounds: SkillRound[];
}

function usedToKeep(state: GameState, given: number): number | null {
  return state.phase === 'shop' || state.phase === 'victory' ? given - state.actions : null;
}

/**
 * Follow a practitioner's build as runCeiling does, and at the start of each Measure play that same
 * position three ways: the search, the one-action player and at random. How far apart they land says
 * how much the Measure asks of decisions; how many actions the search needs to reach the target says
 * how tight the Measure is.
 */
export function runSkillTrial(seed: number, options: RunOptions, policy: Policy): SkillTrialRecord {
  let state = createRun(seed, options);
  const rounds: SkillRound[] = [];
  for (let round = 1; round <= 9; round++) {
    const target = state.target;
    const given = state.actions;
    // The main line is played held; each branch says for itself whether it plays to keep or to the end.
    const live = setHoldRound(state, false);
    const held = setHoldRound(state, true);
    rounds.push({
      round,
      target,
      given,
      beam: points(playBeam(held, 8)),
      greedy: points(playGreedy(held)),
      random: points(playRandom(held)),
      beamUsed: usedToKeep(playBeam(live, 8), given),
      greedyUsed: usedToKeep(playGreedy(live), given),
    });
    state = setTarget(held, 0);
    state = play(state, policy);
    if (state.phase !== 'shop') break;
    if (policy.shop !== 'none') state = shop(state, policy).state;
    state = leaveShop(state);
  }
  return { seed, board: state.boardId, instrument: state.instrumentId, policy: policy.name, rounds };
}

export { BALANCE, useBalance, type BalanceConfig };
