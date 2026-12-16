import { enhancementsOf } from './game/defs';
import type { GameState, Stone } from './game/types';

/**
 * Strain: how much visual and musical detail to add as an Attempt progresses.
 *
 * At first the table is quiet. As relics, engravings, inscriptions, studies and
 * grown stones accumulate, the phenomena grow: the needle trembles, the brass
 * rattles, engravings glow on their own, the music becomes more elaborate. In
 * the world of Ninefold this is a discovery taking shape, not a fault. None of
 * it changes the rules.
 */

export type Tier = 0 | 1 | 2 | 3 | 4;

export interface Strain {
  tier: Tier;
  /** 0 to 1, continuous, for needles and volumes. */
  level: number;
  /** The raw sum the tiers are cut from. */
  power: number;
}

/** Power needed to reach each tier above Minimal. */
export const TIER_AT = [5, 12, 22, 34] as const;

export const TIER_NAMES = ['Minimal', 'Low', 'Medium', 'High', 'Maximum'] as const;

export const TIER_NOTES: Record<Tier, string> = {
  0: 'The needle rests, the cog turns once per action, and the brass catches the candlelight now and then.',
  1: 'The intensity needle starts to tremble. Engravings shimmer when idle. Mill chords add a fifth.',
  2: 'Rivets rattle in their holes. A scoring line carries a current along its groove. Chords become arpeggios, and musical notes rise from the grille.',
  3: 'The sunburst above the name lights. Large actions spin the score needle and lift a rivet. A bass line joins in.',
  4: 'The letters of NINEFOLD come loose. The heart of the board turns. A hairline crack runs through the glaze. The music wavers like a music box wound too tight.',
};

function stonesOf(game: GameState): Stone[] {
  return [...game.bag, ...game.hand, ...game.discard, ...game.board.filter((stone): stone is Stone => !!stone && !stone.spectral)];
}

export function buildPower(game: GameState): number {
  const stones = stonesOf(game);
  const inscriptions = stones.reduce((sum, stone) => sum + enhancementsOf(stone).length, 0);
  const growth = stones.reduce((sum, stone) => sum + Math.max(0, stone.baseValue - 10), 0) / 8;
  const engravings = game.engravings.reduce((sum, marks) => sum + marks.length, 0);
  // Mastery now rises with practice as well as study, so each level weighs a little less than a
  // bought one did; a breakthrough weighs like a relic and a half.
  const mastery = Object.values(game.mastery).reduce((sum, level) => sum + Math.max(0, level - 1), 0);
  const breakthroughs = Object.values(game.progress?.breakthroughs ?? {}).reduce((sum, tier) => sum + Math.max(0, tier), 0);
  return (
    game.relics.length * 2
    + engravings * 1.5
    + inscriptions
    + mastery
    + breakthroughs * 3
    + growth
    + game.millUpgrade / 10
    + Math.max(0, game.round - 1) * 0.4
    + (game.endless ? 4 : 0)
  );
}

export function tierFor(power: number): Tier {
  let tier = 0;
  for (const at of TIER_AT) if (power >= at) tier++;
  return tier as Tier;
}

export function strainOf(game: GameState | null, override: Tier | null = null): Strain {
  const power = game ? buildPower(game) : 0;
  if (override != null) {
    const anchor = override === 0 ? 0 : TIER_AT[override - 1] + 2;
    return { tier: override, power: anchor, level: levelFor(anchor) };
  }
  return { tier: tierFor(power), power, level: levelFor(power) };
}

function levelFor(power: number): number {
  return Math.min(1, power / 42);
}

/** How big one action was, against the round. 1 means the action alone met the target. */
export function surgeOf(points: number, target: number): number {
  if (target <= 0) return 0;
  return points / target;
}

/** The actions a Measure begins with, as the pegboard shows them: the Measure's base, then relics, the instrument and Omens. */
export function startingActions(game: GameState): number {
  return game.openingActions;
}

/** Preserve the existing cadence of margin notes after large scores. */
export function showProgressNote(tier: Tier, salt: number, surge: number): boolean {
  const chance = [0.18, 0.4, 0.65, 0.85, 1][tier] + Math.min(0.4, surge * 0.4);
  const roll = ((salt * 2654435761) >>> 0) / 4294967296;
  return roll <= chance;
}
