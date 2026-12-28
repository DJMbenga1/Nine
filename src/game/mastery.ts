/*
 * Formation mastery: how a practitioner comes to master the formations they use.
 *
 *   Practice increases mastery. Studies accelerate it. Breakthroughs multiply what it is worth.
 *
 * Every formation begins an Attempt at mastery I. Each time it is legitimately completed it earns one
 * practice; `FORMATION_DEFS[id].practice` completions raise it a level, the same number at every level,
 * with no ceiling, and any practice beyond the threshold carries on toward the next. A level reached
 * this way applies from the next action, never to the action that earned it.
 *
 * What counts as a completion (`completionsOf`):
 *   - the one formation an action scores: one practice, however many lines it named, so a Double Mill
 *     (or a Triple) earns one Double Mill practice, and two rings closed at once earn one Perfect Ring.
 *     A line only a relic lets score, such as a crooked one, never adds practice of its own.
 * Resonance, the Returning Note, Mesmer's Harmonica and every other extra activation score points but complete
 * nothing, and earn none. A line an Omen kept from scoring (The Narrow Door, The Broken Serpent), and an
 * award an Omen forbids (The Unison, The Unclosed Ring), completed nothing either. The False Geometry
 * and The Great Forgetting change what a formation is worth, not whether it was made: it still earns
 * its practice.
 *
 * Studies add levels (one, or three for an Advanced Study) and relics may grant them; neither touches
 * the practice already earned, nor the count of completions. Breakthroughs are bought in order, each
 * once its mastery is reached, and each replaces the last multiplier.
 *
 * Everything here is pure: it reads a state and returns a new one.
 */
import { BREAKTHROUGHS, FORMATION_DEFS, FORMATION_IDS, breakthroughFactor, emptyFormationLevels, exactFormationBonus, formationLevels, isDirectFormation, nextBreakthrough, type BreakthroughDef } from './defs';
import type { ActionScore, FormationId, FormationLevels, FormationProgress, GameState, MasteryGrant, PracticeGain, RelicId } from './types';

export function emptyProgress(): FormationProgress {
  return {
    practice: emptyFormationLevels(0),
    practised: emptyFormationLevels(0),
    studied: emptyFormationLevels(0),
    granted: emptyFormationLevels(0),
    breakthroughs: emptyFormationLevels(0),
  };
}

function copyProgress(progress: FormationProgress): FormationProgress {
  return {
    practice: { ...progress.practice },
    practised: { ...progress.practised },
    studied: { ...progress.studied },
    granted: { ...progress.granted },
    breakthroughs: { ...progress.breakthroughs },
  };
}

/**
 * A state's progress, every entry filled. A state from before practice existed has none: whatever
 * mastery it holds above I was studied (or granted, which an older state cannot tell apart).
 */
export function progressOf(state: Pick<GameState, 'progress' | 'mastery'>): FormationProgress {
  const stored = state.progress;
  if (stored) {
    return {
      practice: formationLevels(stored.practice, 0),
      practised: formationLevels(stored.practised, 0),
      studied: formationLevels(stored.studied, 0),
      granted: formationLevels(stored.granted, 0),
      breakthroughs: formationLevels(stored.breakthroughs, 0),
    };
  }
  const progress = emptyProgress();
  const levels = formationLevels(state.mastery, 1);
  for (const id of FORMATION_IDS) progress.studied[id] = Math.max(0, levels[id] - 1);
  return progress;
}

/** Completions a formation needs for each level. */
export function practiceNeeded(id: FormationId): number {
  return Math.max(1, FORMATION_DEFS[id].practice);
}

/** The breakthrough tier a formation holds: 0 to 3. */
export function breakthroughTier(state: Pick<GameState, 'progress' | 'mastery'>, id: FormationId): number {
  const tier = state.progress?.breakthroughs?.[id];
  return Number.isFinite(tier) ? Math.max(0, Math.min(BREAKTHROUGHS.length, tier!)) : 0;
}

/** Normal bonus per line or award for both the Workshop card and receipt.
 * Includes the owned breakthrough, before situational multipliers, Omens and resonance. */
export function studyBonuses(id: FormationId, level: number, nextLevel: number, tier: number, rosetta: boolean | number) {
  const factor = breakthroughFactor(tier);
  const from = exactFormationBonus(id, level, rosetta) * BigInt(factor);
  const to = exactFormationBonus(id, nextLevel, rosetta) * BigInt(factor);
  return { from, to, factor };
}

/** Every formation's breakthrough multiplier as owned: ×1 for none. */
export function breakthroughFactors(state: Pick<GameState, 'progress' | 'mastery'>): FormationLevels {
  const progress = progressOf(state);
  const out = emptyFormationLevels(1);
  for (const id of FORMATION_IDS) out[id] = breakthroughFactor(progress.breakthroughs[id]);
  return out;
}

/**
 * The breakthrough a formation could buy now, or null: it already holds the third, or its owned mastery
 * has not reached the next one's requirement. Breakthroughs are taken in order, so only the next counts.
 */
export function breakthroughReady(state: Pick<GameState, 'progress' | 'mastery'>, id: FormationId): BreakthroughDef | null {
  const next = nextBreakthrough(breakthroughTier(state, id));
  if (!next) return null;
  const level = state.mastery?.[id];
  return (Number.isFinite(level) ? level : 1) >= next.level ? next : null;
}

/** The formations an action completed, with the practice each earns. See the module's note. */
export function completionsOf(score: ActionScore | null | undefined): { id: FormationId; count: number }[] {
  if (!score || score.altarReplay) return [];
  const counts = new Map<FormationId, number>();
  // Board formations earn practice through their award, even when they replace two Restorations.
  for (const mill of score.mills) {
    if (!mill.crooked && isDirectFormation(mill.formation)) counts.set(mill.formation, 1);
  }
  for (const award of score.achievements) counts.set(award.id, (counts.get(award.id) ?? 0) + 1);
  return FORMATION_IDS.filter((id) => counts.has(id)).map((id) => ({ id, count: counts.get(id) ?? 0 }));
}

/**
 * What an action's completions would teach, read without changing anything: the practice each earns
 * and the level it would reach. Previews use it to say an action raises mastery.
 */
export function practiceFrom(state: Pick<GameState, 'progress' | 'mastery'>, score: ActionScore | null | undefined): PracticeGain[] {
  const progress = progressOf(state);
  const levels = formationLevels(state.mastery, 1);
  return completionsOf(score).map(({ id, count }) => {
    if (score?.firstFigure?.id === id) count += score.firstFigure.extra;
    const need = practiceNeeded(id);
    const total = progress.practice[id] + count;
    const reached = Math.floor(total / need);
    return { id, earned: count, practice: total - reached * need, need, from: levels[id], to: levels[id] + reached };
  });
}

/** Apply what an action taught: practice, and the levels it reached. */
export function practise(state: GameState, score: ActionScore | null | undefined): { state: GameState; gains: PracticeGain[] } {
  const gains = practiceFrom(state, score);
  if (!gains.length) return { state, gains };
  const progress = copyProgress(progressOf(state));
  const mastery = formationLevels(state.mastery, 1);
  for (const gain of gains) {
    progress.practice[gain.id] = gain.practice;
    progress.practised[gain.id] += gain.to - gain.from;
    mastery[gain.id] = gain.to;
  }
  return { state: { ...state, mastery, progress }, gains };
}

/**
 * Levels bought in the Workshop. The practice already earned toward the next level is kept, and the
 * count of completions is not touched.
 */
export function study(state: GameState, id: FormationId, levels: number): GameState {
  const progress = copyProgress(progressOf(state));
  const mastery = formationLevels(state.mastery, 1);
  const added = Math.max(0, Math.floor(levels));
  mastery[id] += added;
  progress.studied[id] += added;
  return { ...state, mastery, progress };
}

/** Levels a relic grants, each formation by `levels[id]`. Practice is kept, as for a study. */
export function grant(state: GameState, levels: Partial<Record<FormationId, number>>, relic: RelicId): { state: GameState; grants: MasteryGrant[] } {
  const progress = copyProgress(progressOf(state));
  const mastery = formationLevels(state.mastery, 1);
  const grants: MasteryGrant[] = [];
  for (const id of FORMATION_IDS) {
    const added = Math.max(0, Math.floor(levels[id] ?? 0));
    if (!added) continue;
    grants.push({ id, from: mastery[id], to: mastery[id] + added, relic });
    mastery[id] += added;
    progress.granted[id] += added;
  }
  if (!grants.length) return { state, grants };
  return { state: { ...state, mastery, progress }, grants };
}

/** Take the next breakthrough. The caller has checked it is ready. */
export function breakThrough(state: GameState, id: FormationId): GameState {
  const progress = copyProgress(progressOf(state));
  progress.breakthroughs[id] = Math.min(BREAKTHROUGHS.length, progress.breakthroughs[id] + 1);
  return { ...state, progress };
}

/** Progress as the Measure begins, so what it teaches can be given back if it is begun again. */
export function snapshot(state: GameState): NonNullable<GameState['measureStart']> {
  return { progress: copyProgress(progressOf(state)) };
}

/**
 * The Measure begun again (Last Rites, a forced challenge): what it taught is given back, as its
 * completions are. Only that: the levels practice and relics added since it began, and the practice
 * earned in it. Studies and breakthroughs, bought before it, stay, and so does any level set otherwise.
 */
export function forget(state: GameState): GameState {
  const start = state.measureStart;
  if (!start) return state;
  const now = progressOf(state);
  const then = progressOf({ progress: start.progress, mastery: state.mastery });
  const progress = copyProgress(now);
  const mastery = formationLevels(state.mastery, 1);
  for (const id of FORMATION_IDS) {
    const practised = Math.max(0, now.practised[id] - then.practised[id]);
    const granted = Math.max(0, now.granted[id] - then.granted[id]);
    mastery[id] = Math.max(1, mastery[id] - practised - granted);
    progress.practised[id] -= practised;
    progress.granted[id] -= granted;
    progress.practice[id] = then.practice[id];
  }
  return { ...state, mastery, progress };
}
