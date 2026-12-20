import { hasEnhancement } from './defs';
import type { ColorPoint, Color, EngravingId, MeasureChallenge, MillColor, OrdinaryColor, Stone } from './types';

/**
 * Color, answered in one place.
 *
 * A stone has three separate attributes, and nothing here ever merges them:
 * - its own color, `stone.color`, which only the Workshop changes (a dye, say). No Affliction writes it;
 * - its effective color at a point: the color of Stained Glass while it stands there, else its own;
 * - whether it is wild at a point: by nature (its own color is prismatic), by a Tourmaline inscription, by
 *   the Prismatic engraving under it, or for now (the Prism instrument's grant, The Limner's Brush).
 *
 * A naturally prismatic stone on Stained Glass takes the glass's color for everything that reads
 * color, and it is still wild. Anything that asks whether a stone is naturally prismatic (The
 * The Colorless Crown) reads its own color.
 *
 * Entry rules (Color Lock, Alternation, Discord) are asked of `entryBlock`, and every legality check
 * asks it: placement and movement targets, the actions themselves, the previews, the legal-action
 * test, the practitioners of the balance lab and the table.
 */

export const ORDINARY_COLORS: readonly OrdinaryColor[] = ['red', 'blue', 'green'];

export function isOrdinaryColor(color: string | null | undefined): color is OrdinaryColor {
  return color === 'red' || color === 'blue' || color === 'green';
}

// In-hand color checks leave the stone's own color intact for inventory and discard effects.
export function matchesHandColor(stone: Stone, color: OrdinaryColor): boolean {
  return stone.color === color || stone.color === 'prismatic';
}

export function isWildStone(stone: Stone, positional = false, wildId = false, inscriptions = true): boolean {
  return positional || wildId || stone.color === 'prismatic' || (hasEnhancement(stone, 'prism') && (inscriptions || hasEnhancement(stone, 'hematite')));
}

// Dormancy silences the point and its inscriptions. Natural color and instrument gifts remain.
export function wildAtPoint(
  stone: Stone | null, marks: readonly EngravingId[] | undefined, wildIds: readonly string[],
  inscriptions: boolean, dormant: boolean,
): boolean {
  return !!stone && isWildStone(stone, !dormant && !!marks?.includes('prismatic'), wildIds.includes(stone.id), (inscriptions || !!marks?.includes('sanctuary')) && !dormant);
}

/**
 * A mill scores when every anchor stone shares one color. Prisms are wild. A line of only prisms is
 * not a mill. A wild cannot bridge two different colors. Read it with effective colors: a board
 * tinted by `tintBoard`, and wildness from `wildAtPoint`.
 */
export function winningColor(
  stones: readonly (Stone | null)[],
  wildAt: readonly boolean[] = [],
  trinity = false,
  inscriptions = true,
): MillColor | null {
  if (stones.length !== 3 || stones.some((stone) => stone == null)) return null;
  const present = stones as Stone[];
  const wilds = present.map((stone, index) => isWildStone(stone, wildAt[index] === true, false, inscriptions));
  const anchors = present.filter((_, index) => !wilds[index]);
  if (anchors.length === 0) return null;
  const color = anchors[0].color;
  if (anchors.every((stone) => stone.color === color) && isOrdinaryColor(color)) return color;
  if (
    trinity
    && anchors.length === 3
    && anchors.every((stone) => isOrdinaryColor(stone.color))
    && new Set(anchors.map((stone) => stone.color)).size === 3
  ) {
    return 'trinity';
  }
  return null;
}

/* ───────────── Stained Glass ───────────── */

/** The glass's color at a point, or null where there is none. */
export function stainAt(stain: readonly ColorPoint[] | undefined, pos: number): OrdinaryColor | null {
  return stain?.find((point) => point.pos === pos)?.color ?? null;
}

/** A stone's color for everything that reads color, standing at `pos`. */
export function effectiveColor(stone: Stone, pos: number | null, stain?: readonly ColorPoint[]): Color {
  return pos == null ? stone.color : stainAt(stain, pos) ?? stone.color;
}

/**
 * The board as color reads it: each stone on Stained Glass stands in as a copy in the glass's color,
 * with the same id. The stones themselves are never changed. Without glass under any stone, the board
 * itself is returned.
 */
export function tintBoard(board: readonly (Stone | null)[], stain: readonly ColorPoint[] | undefined): readonly (Stone | null)[] {
  if (!stain?.length) return board;
  let tinted: (Stone | null)[] | null = null;
  for (const { pos, color } of stain) {
    const stone = board[pos];
    if (!stone || stone.color === color) continue;
    tinted ??= board.slice();
    tinted[pos] = { ...stone, color };
  }
  return tinted ?? board;
}

/** Naturally prismatic stones standing on glass: tinted, and still wild. */
export function stainedWilds(board: readonly (Stone | null)[], stain: readonly ColorPoint[] | undefined): string[] {
  if (!stain?.length) return [];
  const ids: string[] = [];
  for (const { pos } of stain) {
    const stone = board[pos];
    if (stone && stone.color === 'prismatic') ids.push(stone.id);
  }
  return ids;
}

/* ───────────── Alternation ───────────── */

/** The color Alternation asks for after `steps` completed actions: red, then blue, then green, and round. */
export function alternationColor(steps: number): OrdinaryColor {
  return ORDINARY_COLORS[((steps % 3) + 3) % 3];
}

/* ───────────── entry rules ───────────── */

/** What an entry check needs to know of the table. The rules build it from the state. */
export interface EntryContext {
  measure: MeasureChallenge | null | undefined;
  board: readonly (Stone | null)[];
  /** The point engravings that answer; left out under The Unwritten. */
  engravings?: readonly (readonly EngravingId[])[];
  /** Stones wild for now: the Prism instrument's grants and The Limner's Brush. */
  wildIds: readonly string[];
  /** The Veil follows the face that enters, even when the stone is absent from the board. */
  wildColor?: OrdinaryColor;
  /** Whether inscriptions answer (The Unread Marks and The Alchemist's Folly silence them). */
  inscriptions: boolean;
}

export type EntryBlockKind = 'locked' | 'alternation' | 'discord';

export interface EntryBlock {
  kind: EntryBlockKind;
  /** The color the point asks for (Color Lock, Alternation), or the color in conflict (Discord). */
  color: OrdinaryColor;
  /** Discord: the point across the connection. */
  across?: number;
  /** One line for the table, the keyboard and screen readers. */
  text: string;
}

/** Whether a stone would be wild standing at `pos`. */
export function wildAt(stone: Stone, pos: number, ctx: EntryContext): boolean {
  if (ctx.wildColor && stone.color === ctx.wildColor) return true;
  const dormant = !!ctx.measure?.dormant.includes(pos);
  return wildAtPoint(stone, ctx.engravings?.[pos], ctx.wildIds, ctx.inscriptions, dormant);
}

/**
 * Why `stone` may not enter `to`, by placing it or (with `from`) moving it there, or null when it may.
 * It reads the stone as it would stand at `to`: its effective color there and whether it would be wild
 * there. A move vacates `from` first, so sliding along a Discord connection never blocks itself.
 * Points that are closed or occupied are the caller's to refuse; this answers only the color rules.
 */
export function entryBlock(ctx: EntryContext, stone: Stone, to: number, from?: number): EntryBlock | null {
  const measure = ctx.measure;
  if (!measure) return null;
  const locked = measure.locked ?? [];
  const alternating = measure.alternating ?? [];
  const discord = measure.discord ?? [];
  if (!locked.length && !alternating.length && !discord.length) return null;
  const wild = wildAt(stone, to, ctx);
  if (wild) return null;
  const color = effectiveColor(stone, to, measure.stained);
  const lock = locked.find((point) => point.pos === to);
  if (lock && color !== lock.color) return { kind: 'locked', color: lock.color, text: `Color Lock: ${lock.color} or wild only` };
  if (alternating.includes(to)) {
    const need = alternationColor(measure.steps);
    if (color !== need) return { kind: 'alternation', color: need, text: `Alternation: ${need} or wild now` };
  }
  if (!isOrdinaryColor(color)) return null;
  for (const [a, b] of discord) {
    if (a !== to && b !== to) continue;
    const across = a === to ? b : a;
    if (across === from) continue;
    const there = ctx.board[across];
    if (!there || wildAt(there, across, ctx)) continue;
    if (effectiveColor(there, across, measure.stained) === color) {
      return { kind: 'discord', color, across, text: `Discord: a ${color} stone stands across it` };
    }
  }
  return null;
}

/** The color marks on a Measure, for readers that only want to know whether any are present. */
export function hasColorMarks(measure: MeasureChallenge | null | undefined): boolean {
  return !!measure && !!(measure.stained?.length || measure.locked?.length || measure.discord?.length || measure.alternating?.length);
}
