import { enhancementsOf, hasRelic, STARTING_ACTIONS, HOURGLASS_ACTIONS } from './game/defs';
import type { GameState, Stone } from './game/types';

/**
 * Strain: how hard the instrument is working to contain the build.
 *
 * Ninefold starts as a sober piece of brass. As the player stacks relics,
 * cuts engravings, inscribes stones and studies formations, the machine
 * grows visibly less composed: needles tremble, rivets rattle, engravings
 * glow on their own, the music gets ideas above its station. None of this
 * changes the rules. It is the instrument's opinion of what you have built.
 */

export type Tier = 0 | 1 | 2 | 3 | 4;

export interface Strain {
  tier: Tier;
  /** 0 to 1, continuous, for needles and volumes. */
  level: number;
  /** The raw sum the tiers are cut from. */
  power: number;
}

/** Power needed to reach each tier above Calm. */
export const TIER_AT = [5, 12, 22, 34] as const;

export const TIER_NAMES = ['Calm', 'Uneasy', 'Rattled', 'Alarmed', 'Beside itself'] as const;

export const TIER_NOTES: Record<Tier, string> = {
  0: 'A sober instrument. The needle rests, the cog turns once per action, the brass catches the lamp now and then.',
  1: 'The composure needle starts to tremble. Engravings shimmer when idle. Mill chords add a fifth.',
  2: 'Rivets rattle in their holes. A scoring line carries a current along its groove. Chords become arpeggios, and musical notes escape the grille.',
  3: 'The casing shudders on its own. The sunburst above the wordmark lights. Big actions spin the tally needle and pop a rivet. A bass line joins in.',
  4: 'The letters of NINEFOLD come loose. The heart of the dial turns. A hairline crack appears in the glaze. The music warbles like a box wound too tight.',
};

function stonesOf(game: GameState): Stone[] {
  return [...game.bag, ...game.hand, ...game.discard, ...game.board.filter((stone): stone is Stone => !!stone)];
}

export function buildPower(game: GameState): number {
  const stones = stonesOf(game);
  const inscriptions = stones.reduce((sum, stone) => sum + enhancementsOf(stone).length, 0);
  const growth = stones.reduce((sum, stone) => sum + Math.max(0, stone.baseValue - 10), 0) / 8;
  const engravings = game.engravings.reduce((sum, marks) => sum + marks.length, 0);
  const mastery = Object.values(game.mastery).reduce((sum, level) => sum + Math.max(0, level - 1), 0);
  return (
    game.relics.length * 2
    + engravings * 1.5
    + inscriptions
    + mastery * 1.5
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

export function startingActions(game: GameState): number {
  const automaton = game.instrumentId === 'automaton' ? 2 : 0;
  return STARTING_ACTIONS + (hasRelic(game.relics, 'hourglass') ? HOURGLASS_ACTIONS : 0) - automaton;
}

/** The instrument's remarks, scribbled on the dial under each shout. */
export const QUIPS: Record<Tier, string[]> = {
  0: ['Noted.', 'As designed.', 'Very good.', 'Steady hands.', 'Correct.'],
  1: ['A touch warm.', 'The springs hum.', 'Mind the gears.', 'Is it meant to do that?', 'Hm.'],
  2: ['Something is loose.', 'The needle disagrees.', 'Tighten the rivets, please.', 'It was not built for this.', 'A bolt has opinions.'],
  3: ['Hold on to something.', 'Not covered by the warranty.', 'The maker is concerned.', 'Do not look directly at it.', 'Please stop. No, go on.'],
  4: ['Ninefold? Tenfold. Elevenfold.', 'It is singing. It should not sing.', 'The sum exceeds the casing.', 'WHAT HAVE YOU DONE', 'The instrument has notes for you.'],
};

/** Plate under the wordmark. The last word changes as the machine loses its composure. */
export const MAKER_PLATE: Record<Tier, string> = {
  0: 'Model IX · Do not overwind',
  1: 'Model IX · Do not overwind',
  2: 'Model IX · Do not overwind!',
  3: 'Model IX · Do NOT overwind',
  4: 'Model IX · OVERWOUND',
};

export function quipFor(tier: Tier, salt: number, surge: number): string | null {
  // Quiet machines speak rarely. Strained ones cannot stop.
  const chance = [0.18, 0.4, 0.65, 0.85, 1][tier] + Math.min(0.4, surge * 0.4);
  const roll = ((salt * 2654435761) >>> 0) / 4294967296;
  if (roll > chance) return null;
  const pool = QUIPS[tier];
  return pool[(salt >>> 3) % pool.length];
}
