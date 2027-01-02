import type { GameState } from './types';

// The first guided mill scores 60. Original must leave room to break and restore it,
// including when restarting the Measure or resuming a lesson saved before the fix.
export function withLessonTarget(game: GameState): GameState {
  if (!game.lesson || game.phase !== 'playing' || game.round !== 1 || game.target !== 60) return game;
  return { ...game, target: 100, targetExact: '100' };
}

export type LessonStep =
  | { kind: 'ledger'; formation: 'simple' | 'double' }
  | { kind: 'place'; points: number[]; stone?: string }
  | { kind: 'move'; from: number; to: number }
  | { kind: 'discard' };

/** The board is the lesson's progress, including after a save or a replay. The
 * same step supplies the rings, previews and rules for every input method. */
export function lessonStep(g: GameState): LessonStep | null {
  if (!g.lesson || g.phase !== 'playing' || g.round > 2) return null;
  if (g.roundMills) {
    // The first mill stays on the board. Break it once, then restore it.
    if (g.round !== 1 || g.roundMills !== 1 || !g.board[0] || !g.board[2]) return null;
    if (g.board[1] && !g.board[9]) return { kind: 'move', from: 1, to: 9 };
    if (g.board[9] && !g.board[1]) return { kind: 'move', from: 9, to: 1 };
    return null;
  }

  const formation = g.round === 1 ? 'simple' : 'double';
  const start = formation === 'simple' ? [0, 1, 2] : [0, 1, 3, 4];
  const open = start.filter(pos => !g.board[pos]);
  // Older lessons allowed detours. Don't strand an existing save on an
  // occupied corner, a different color or a pattern it can no longer finish.
  if (start.some(pos => g.board[pos] && g.board[pos]?.color !== 'blue')) return null;
  if (formation === 'double' && g.board[2]) return null;
  const needed = open.length + Number(formation === 'double');
  if (!needed || [...g.hand, ...g.bag].filter(s => s.color === 'blue').length < needed) return null;
  if (g.lesson.studied !== formation) return { kind: 'ledger', formation };
  // Ask for the very stone the player marked, even if another has Growth too.
  // In older saves it may still be in the bag. Keep the last point for it.
  const marked = formation === 'double' ? g.lesson.workshop?.stone : undefined;
  const points = open.length ? open : [2];
  if (marked && g.hand.some(s => s.id === marked && s.color === 'blue'))
    return { kind: 'place', points, stone: marked };
  if (marked && !open.length && g.bag.some(s => s.id === marked && s.color === 'blue'))
    return { kind: 'discard' };
  // A purchase or a cull can change the opening hand and the next draws.
  if (!g.hand.some(s => s.color === 'blue')) return { kind: 'discard' };
  return { kind: 'place', points };
}

export function studyFormation(g: GameState): GameState {
  const step = lessonStep(g);
  return step?.kind === 'ledger' ? { ...g, lesson: { ...g.lesson, studied: step.formation } } : g;
}

export function lessonPlacements(g: GameState, hand?: number): number[] | null {
  const step = lessonStep(g);
  if (!step) return null;
  if (step.kind !== 'place' || (hand != null && g.hand[hand]?.color !== 'blue')) return [];
  if (step.stone && hand != null && g.hand[hand]?.id !== step.stone) return [];
  return step.points;
}

export function lessonAllowsDiscard(g: GameState): boolean {
  const step = lessonStep(g);
  return !step || step.kind === 'discard';
}
