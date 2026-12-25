import { tellMystery } from './achievements';
import { bestActions } from './bestActions';
import { FORMATION_IDS } from './game/defs';
import type { FormationId, OrdinaryColor } from './game/types';
import { changedElsewhere, keepStored, storage } from './storage';

/**
 * The Missing Constellation, third of the Great Mysteries (docs/great-mysteries.md). Each of the nine
 * formations lights a star the first time it scores. The nine stand on three circles, and once all are lit
 * a red, blue or green stone turns one circle, as it does on The Firmament. Three lines fill and the
 * fourth, to the south, stays empty: that is where the other person sits. The sky is then drawn as a chart,
 * and the chart fits a disc at the back of the cabinet, behind which is the seventh board.
 *
 * Nothing here depends on luck, the clock or anything that can be missed.
 */

export interface SkyFinds {
  /** The formations that have scored, in the order of the Ledger. */
  stars: FormationId[];
  /** How many of them had been seen from the study. */
  seen: number;
  /** Eighths each circle has turned from true, outer first. */
  turns: [number, number, number];
  /** Every line but the south was filled. The circles stay as they are. */
  solved: boolean;
  /** The sky was drawn on paper. */
  charted: boolean;
  /** The chart was laid on the disc: The Firmament is found. */
  opened: boolean;
  /** The study is hung with stars. */
  celestial: boolean;
}

/** The stars circle by circle, each circle west, north and east. The south has none. */
export const SKY: readonly (readonly [FormationId, FormationId, FormationId])[] = [
  ['simple', 'restoration', 'linked'],
  ['double', 'exchange', 'bridge'],
  ['reflection', 'spectrum', 'perfect-ring'],
];
export const CIRCLES = ['outer', 'middle', 'inner'] as const;
export const SKY_STONES: readonly OrdinaryColor[] = ['red', 'blue', 'green'];
/** Which way each circle turns, as on The Firmament. */
export const SKY_WAY = [1, -1, 1] as const;
/** Eighths of a circle, clockwise from north. */
export const SKY_LINES = { north: 0, east: 2, south: 4, west: 6 } as const;
export type SkyLine = keyof typeof SKY_LINES;
/** Where the stars of a circle stand when it is true. */
const HOME = [6, 0, 2] as const;
/** The points on the stars of each line, so three that belong together look alike. */
export const RAYS = [4, 5, 6] as const;
export const POINTED: Record<number, string> = { 4: 'four-pointed', 5: 'five-pointed', 6: 'six-pointed' };
/** How the sky stands before anybody touches it. */
export const FIRST_TURNS: readonly [number, number, number] = [3, 2, 5];

const KEY = 'ninefold-missing-constellation-v1';
const mod8 = (n: number) => ((n % 8) + 8) % 8;
const fresh = (): SkyFinds => ({ stars: [], seen: 0, turns: [...FIRST_TURNS], solved: false, charted: false, opened: false, celestial: false });
let finds: SkyFinds | null = null;

export interface Star { id: FormationId; ring: number; column: number; rays: number }
export const STARS: readonly Star[] = SKY.flatMap((row, ring) => row.map((id, column) => ({ id, ring, column, rays: RAYS[column] })));

/** The eighth a star stands on. */
export const placeOfStar = ({ ring, column }: Pick<Star, 'ring' | 'column'>, turns: readonly number[]) => mod8(HOME[column] + turns[ring]);

/** The lines with a star on every circle. */
export function filledLines(turns: readonly number[]): SkyLine[] {
  return (Object.keys(SKY_LINES) as SkyLine[]).filter((line) =>
    CIRCLES.every((_, ring) => STARS.some((star) => star.ring === ring && placeOfStar(star, turns) === SKY_LINES[line])));
}
/** The one line left empty when the other three are full. */
export function emptyLine(turns: readonly number[]): SkyLine | null {
  const full = filledLines(turns);
  return full.length === 3 ? (Object.keys(SKY_LINES) as SkyLine[]).find((line) => !full.includes(line))! : null;
}

export function skyFinds(): Readonly<SkyFinds> {
  if (!changedElsewhere(KEY) && finds) return finds;
  finds = fresh();
  try {
    const saved = JSON.parse(storage().getItem(KEY) ?? 'null');
    if (saved && typeof saved === 'object') {
      const opened = saved.opened === true;
      const charted = opened || saved.charted === true;
      const solved = charted || saved.solved === true;
      const stars = STARS.map(({ id }) => id).filter((id) => solved || (Array.isArray(saved.stars) && saved.stars.includes(id)));
      const turns = Array.isArray(saved.turns) && saved.turns.length === 3 && saved.turns.every((n: unknown) => Number.isInteger(n) && Number(n) >= 0 && Number(n) < 8);
      finds = {
        stars,
        seen: Number.isInteger(saved.seen) ? Math.max(0, Math.min(stars.length, saved.seen)) : 0,
        turns: solved ? [0, 0, 0] : turns ? saved.turns : [...FIRST_TURNS],
        solved, charted, opened,
        celestial: opened && saved.celestial === true,
      };
    }
  } catch { /* Without storage the finds last while the game is open. */ }
  // What a player scored before there were stars, as far as it was written down.
  try {
    const before = bestActions().flatMap(({ beats }) => beats.flatMap((beat): string[] => (beat.kind === 'mill' ? [beat.formation] : beat.kind === 'formation' ? [beat.id] : [])));
    noteStars(before.filter((id): id is FormationId => FORMATION_IDS.includes(id as FormationId)));
  } catch { /* No record to read. */ }
  return finds;
}

function keep(change: Partial<SkyFinds>): void {
  finds = { ...skyFinds(), ...change };
  try {
    keepStored(KEY, JSON.stringify(finds));
  } catch { /* As above. */ }
}

/** Light the stars of formations that have scored. Returns the new ones. */
export function noteStars(ids: readonly FormationId[]): FormationId[] {
  const { stars } = skyFinds();
  const more = STARS.map(({ id }) => id).filter((id) => ids.includes(id) && !stars.includes(id));
  if (more.length) keep({ stars: STARS.map(({ id }) => id).filter((id) => stars.includes(id) || more.includes(id)) });
  return more;
}
export const allLit = () => skyFinds().stars.length === STARS.length;

/** Stars lit since the study was last looked at. Looking at them is what `seeStars` records. */
export const newStars = () => skyFinds().stars.length - skyFinds().seen;
export function seeStars(): void {
  if (newStars()) keep({ seen: skyFinds().stars.length });
}

export interface Turned { ring: number; filled: SkyLine[]; empty: SkyLine | null; solved: boolean }

/** Touch a stone: its circle turns one eighth. Nothing turns before all nine are lit, or once it is done. */
export function touchStone(color: string): Turned | null {
  const ring = SKY_STONES.indexOf(color as OrdinaryColor);
  if (ring < 0 || !allLit() || skyFinds().solved) return null;
  const turns = [...skyFinds().turns] as [number, number, number];
  const before = filledLines(turns);
  turns[ring] = mod8(turns[ring] + SKY_WAY[ring]);
  const empty = emptyLine(turns);
  const solved = empty === 'south';
  keep({ turns, solved });
  return { ring, filled: filledLines(turns).filter((line) => !before.includes(line)), empty, solved };
}

export function drawChart(): boolean {
  if (!skyFinds().solved) return false;
  if (!skyFinds().charted) keep({ charted: true });
  return true;
}

/** Lay the chart on the disc, turned so many quarters. Its empty side has to lie to the south, toward you. */
export function layChart(quarters: number): boolean {
  if (!skyFinds().charted || mod8(quarters * 2) !== 0) return false;
  if (!skyFinds().opened) keep({ opened: true });
  tellMystery('MISSING_CONSTELLATION');
  return true;
}

export function hangStars(on: boolean): void {
  if (skyFinds().opened) keep({ celestial: on });
}

/** Read storage again, or forget everything (for tests). */
export function resetSky(erase = false): void {
  finds = null;
  if (erase) try { storage().removeItem(KEY); } catch { /* nothing to erase */ }
}
