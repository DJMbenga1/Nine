/**
 * One Attempt, played start to finish by a practitioner, with a record of every Measure.
 */
import { BALANCE, useBalance, type BalanceConfig } from '../../src/game/defs';
import { createRun, forceChallenge, leaveShop, measureOf, setHoldRound, setTarget, type RunOptions } from '../../src/game/game';
import type { MeasureForce } from '../../src/game/challenge';
import type { BoardId, GameState, InstrumentId } from '../../src/game/types';
import { playBeam, playGreedy, shopByOutlook, shopNaively, type Appraisal, type ShopLog } from './bots';

export interface Policy {
  /** Short name used in tables. */
  name: string;
  play: 'greedy' | 'beam';
  /** Lines kept by the beam. */
  width?: number;
  /** none: never; naive: fixed priorities, no weighing; outlook: rate each ware by playing ahead. */
  shop: 'none' | 'naive' | 'outlook';
  /** Shuffles of the bag used to rate a ware. */
  rollouts?: number;
  /** Most wares bought on one visit. */
  picks?: number;
  /** Least gain, as a share of the next Measure's score, worth paying for. */
  threshold?: number;
}

export const POLICIES: Record<string, Policy> = {
  /** Plays well, never shops: the case the balance must defeat. */
  hoarder: { name: 'hoarder', play: 'beam', width: 8, shop: 'none' },
  /** Plays like a newcomer, never shops. */
  'casual-hoarder': { name: 'casual-hoarder', play: 'greedy', shop: 'none' },
  /** Plays like a newcomer, shops like one: relics and inscriptions first, nothing weighed. */
  newcomer: { name: 'newcomer', play: 'greedy', shop: 'naive', picks: 6 },
  /** Plays like a newcomer, shops sensibly. */
  casual: { name: 'casual', play: 'greedy', shop: 'outlook', rollouts: 3, picks: 3, threshold: 0.02 },
  /** Plays well and shops sensibly. */
  expert: { name: 'expert', play: 'beam', width: 8, shop: 'outlook', rollouts: 3, picks: 4, threshold: 0.02 },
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
  bought: string[];
  boughtIds: { kind: string; id: string }[];
  spent: number;
  /** How the rollout shopper rated every ware on arrival, and the next Measure's score without any. */
  appraisals?: Appraisal[];
  outlook?: number;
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

function play(state: GameState, policy: Policy): GameState {
  return policy.play === 'beam' ? playBeam(state, policy.width ?? 8) : playGreedy(state);
}

function shop(state: GameState, policy: Policy): { state: GameState; log: ShopLog } {
  if (policy.shop === 'naive') return shopNaively(state, policy.picks ?? 6);
  return shopByOutlook(state, { rollouts: policy.rollouts ?? 3, picks: policy.picks ?? 3, threshold: policy.threshold ?? 0.02 });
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
  for (let guard = 0; guard < 12; guard++) {
    const target = state.target;
    const actionsGiven = state.actions;
    const challenge = describe(state);
    const measure = measureOf(state);
    const relics = [...state.relics];
    const round = state.round;
    state = play(state, policy);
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
      severity: measure?.kind === 'affliction' ? measure.severity : null,
      afflictions: measure?.kind === 'affliction' ? [...new Set(measure.afflictions)] : [],
      relics,
      money: state.money,
      bought: [],
      boughtIds: [],
      spent: 0,
    };
    measures.push(record);
    if (state.phase !== 'shop') break;
    if (policy.shop !== 'none') {
      const shopped = shop(state, policy);
      record.bought = shopped.log.bought.map((entry) => entry.label);
      record.boughtIds = shopped.log.bought.map((entry) => ({ kind: entry.kind, id: entry.id }));
      if (shopped.log.appraisals.length) {
        record.appraisals = shopped.log.appraisals;
        record.outlook = shopped.log.outlook;
      }
      record.spent = state.money - shopped.state.money;
      state = shopped.state;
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
  for (let round = 1; round <= 9; round++) {
    targets.push(state.target);
    state = setTarget(setHoldRound(state, true), 0);
    state = play(state, policy);
    scores.push(points(state));
    if (state.phase !== 'shop') break;
    if (policy.shop !== 'none') {
      const before = state.money;
      state = shop(state, policy).state;
      spent.push(before - state.money);
    }
    state = leaveShop(state);
  }
  return { seed, board: state.boardId, instrument: state.instrumentId, policy: policy.name, scores, targets, spent, arm: setup?.arm };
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
  for (let round = 1; round <= 9; round++) {
    for (const { arm, force } of arms[round] ?? []) {
      let branch = forceChallenge(state, force);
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

export { BALANCE, useBalance, type BalanceConfig };
