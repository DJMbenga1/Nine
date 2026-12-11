import { actionsForRound, enhancementsOf, hasRelic, HOURGLASS_ACTIONS } from './game/defs';
import { suppressionFor } from './game/challenge';
import type { GameState, Stone } from './game/types';

/**
 * Strain: how much the board is stirring under what the practitioner has built.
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

/** Power needed to reach each tier above Calm. */
export const TIER_AT = [5, 12, 22, 34] as const;

export const TIER_NAMES = ['Quiet', 'Stirring', 'Humming', 'Resounding', 'Inexplicable'] as const;

export const TIER_NOTES: Record<Tier, string> = {
  0: 'The table is still. The needle rests, the cog turns once per action, and the brass catches the candlelight now and then.',
  1: 'The phenomena needle starts to tremble. Engravings shimmer when idle. Mill chords add a fifth.',
  2: 'Rivets rattle in their holes. A scoring line carries a current along its groove. Chords become arpeggios, and musical notes rise from the grille.',
  3: 'The case shudders on its own. The sunburst above the name lights. Large actions spin the score needle and lift a rivet. A bass line joins in.',
  4: 'The letters of NINEFOLD come loose. The heart of the board turns. A hairline crack runs through the glaze. The music wavers like a music box wound too tight.',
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

/** The actions a Measure begins with, as the pegboard shows them: the Measure's base, then relics, the instrument and Omens. */
export function startingActions(game: GameState): number {
  const rules = suppressionFor(game.challenge?.measure);
  const relics = rules.relics ? [] : game.relics;
  const automaton = game.instrumentId === 'automaton' && rules.instrument !== 'closed' ? 2 : 0;
  return Math.max(1, actionsForRound(game.round) + (hasRelic(relics, 'hourglass') ? HOURGLASS_ACTIONS : 0) - automaton + rules.actions);
}

/** The practitioner's notes, written in the margin under a large action. Sincere, short, and more astonished as the board stirs. */
export const QUIPS: Record<Tier, string[]> = {
  0: ['Noted.', 'A clean line.', 'Good.', 'As expected.', 'Steady.'],
  1: ['The stones are warm.', 'A faint hum.', 'Worth writing down.', 'Listen to that.', 'Interesting.'],
  2: ['The lines are ringing.', 'I have not seen this before.', 'Write it down.', 'The board answers.', 'Curious.'],
  3: ['Something is answering.', 'The candle leans toward the board.', 'Listen.', 'Is this in the manuscripts?', 'Careful now.'],
  4: ['No account describes this.', 'The stones are singing.', 'Remarkable.', 'Is this what they meant?', 'Keep going.'],
};

export function quipFor(tier: Tier, salt: number, surge: number): string | null {
  // A quiet board earns a note now and then; a stirring one, nearly every time.
  const chance = [0.18, 0.4, 0.65, 0.85, 1][tier] + Math.min(0.4, surge * 0.4);
  const roll = ((salt * 2654435761) >>> 0) / 4294967296;
  if (roll > chance) return null;
  const pool = QUIPS[tier];
  return pool[(salt >>> 3) % pool.length];
}
