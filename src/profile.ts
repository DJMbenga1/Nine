/**
 * One file for everything a player keeps between Attempts: the deeds and finds that open
 * the ladder (src/game/unlocks.ts), the Degree marks and the Workshop's rooms.
 *
 * Progress only ever grows, so two copies are always merged by keeping the better of each. That covers
 * a second tab, a synced save and the two files this one replaces, which are still read but no longer
 * written.
 */
import { earnedIds, tellSteam } from './achievements';
import { storage } from './storage';
import { BOARD_IDS, HIDDEN_BOARD_IDS } from './game/boards';
import { HIDDEN_INSTRUMENT_IDS, INSTRUMENT_IDS } from './game/instruments';
import { validDegree } from './game/degrees';
import { DEEDS, FINDS, FINDS_PER_ATTEMPT, type Deed, type FindKey, type Opened, deedsIn, findsIn, openedBy } from './game/unlocks';
import type { BoardId, GameState, InstrumentId } from './game/types';
import type { Book } from './keeperBook';

export type Marks = Partial<Record<`${BoardId}/${InstrumentId}`, number>>;

export interface Profile {
  deeds: Deed[];
  /** Relics, inscriptions and engravings found. Absent in a file from before they were. */
  finds?: FindKey[];
  /** Deeds and finds not shown yet. */
  unseen: (Deed | FindKey)[];
  marks: Marks;
  rooms: string[];
  /** What has been found of the smaller secrets (src/secrets.ts). */
  secrets?: string[];
}

const VERSION = 3;
export const KEY = 'ninefold-profile';
// Marks are kept for every pairing, the hidden ones included.
const BOARDS = [...BOARD_IDS, ...HIDDEN_BOARD_IDS];
const DEVICES = [...INSTRUMENT_IDS, ...HIDDEN_INSTRUMENT_IDS];
const OLD_DEGREES = 'ninefold-degrees-v1';
const OLD_ROOMS = 'ninefold-workshops';

/** Storage that cannot be read throws. A file that can be read but makes no sense counts as empty. */
function parsed(key: string): unknown {
  const raw = storage().getItem(key);
  try { return JSON.parse(raw ?? 'null'); } catch { return null; }
}

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
const findsOf = (value: unknown): FindKey[] => FINDS.map(find => find.key).filter(key => strings(value).includes(key));
const deedsOf = (value: unknown): Deed[] => DEEDS.filter(id => strings(value).includes(id));
const union = <T>(a: readonly T[], b: readonly T[]): T[] => [...new Set([...a, ...b])];

function mergeMarks(into: Marks, from: unknown): void {
  for (const board of BOARDS) for (const device of DEVICES) {
    const pair = `${board}/${device}` as const;
    const best = (from as Marks | null)?.[pair];
    if (validDegree(best)) into[pair] = Math.max(best, into[pair] ?? 0);
  }
}

function read(): { profile: Profile; newer: boolean } {
  const saved = parsed(KEY) as (Partial<Record<keyof Profile, unknown>> & { version?: unknown }) | null;
  const marks: Marks = {};
  mergeMarks(marks, saved?.marks);
  mergeMarks(marks, parsed(OLD_DEGREES));
  return {
    newer: typeof saved?.version === 'number' && saved.version > VERSION,
    profile: {
      deeds: deedsOf(saved?.deeds),
      ...(Array.isArray(saved?.finds) ? { finds: findsOf(saved.finds) } : {}),
      unseen: [...deedsOf(saved?.unseen), ...findsOf(saved?.unseen)],
      marks,
      rooms: union(strings(saved?.rooms), strings(parsed(OLD_ROOMS))),
      ...(strings(saved?.secrets).length ? { secrets: strings(saved?.secrets) } : {}),
    },
  };
}

export function loadProfile(): Profile {
  try { return read().profile; } catch { return { deeds: [], unseen: [], marks: {}, rooms: [] }; }
}

/**
 * Merge progress into the file. `seen` clears the unlocks already shown. A file from a later version
 * of the game is left alone, since writing it back would drop what this version does not know.
 */
export function saveProfile(add: Partial<Profile>, seen: readonly (Deed | FindKey)[] = []): boolean {
  try {
    const { profile, newer } = read();
    if (newer) return false;
    mergeMarks(profile.marks, add.marks);
    const next = {
      deeds: union(profile.deeds, add.deeds ?? []),
      ...(profile.finds || add.finds ? { finds: union(profile.finds ?? [], add.finds ?? []) } : {}),
      unseen: union(profile.unseen, add.unseen ?? []).filter(id => !seen.includes(id)),
      marks: profile.marks,
      rooms: union(profile.rooms, add.rooms ?? []),
      ...(profile.secrets || add.secrets ? { secrets: union(profile.secrets ?? [], add.secrets ?? []) } : {}),
    };
    storage().setItem(KEY, JSON.stringify({ version: VERSION, ...next }));
    tellSteam(earnedIds(next));
    return true;
  } catch { return false; }
}

/** What the Degree marks prove. A win at a Degree covers the ones below it. */
function deedsFromMarks(marks: Marks): Deed[] {
  const won = Object.entries(marks) as [keyof Marks, number][];
  const best = Math.max(-1, ...won.map(([, degree]) => degree));
  const devices = new Set(won.map(([pair]) => pair.split('/')[1])).size;
  return [
    ...(best >= 0 ? ['measure-6', 'ninth'] as const : []),
    ...([2, 3] as const).filter(n => devices >= n).map(n => `devices-${n}` as const),
    ...([2, 3, 5, 7, 8, 9, 12, 15] as const).filter(degree => best >= degree).map(degree => `degree-${degree}` as const),
  ];
}

/** Credit for what a player had already done before the ladder existed. */
export function deedsBefore(profile: Pick<Profile, 'marks' | 'rooms'>, book: Pick<Book, 'wins' | 'marks'>): Deed[] {
  const has = (room: string) => profile.rooms.includes(room);
  const won = book.wins > 0 || has('seance') || has('grimoire');
  return union<Deed>(deedsFromMarks(profile.marks), [
    ...(won || has('automaton') || book.marks.some(mark => mark.round > 6) ? ['measure-6' as const] : []),
    ...(won ? ['ninth' as const] : []),
  ]);
}

/** A player's place on the ladder. It holds for the visit even if storage refuses it. */
export interface Ladder {
  /** Off in the complete edition: progress is still recorded, but nothing is locked. */
  on: boolean;
  deeds: Set<Deed>;
  finds: Set<FindKey>;
  unseen: Set<Deed | FindKey>;
}

/** Steam and desktop builds are on the ladder. The web version is complete, unless asked (`?ladder`). */
export function ladderOn(search: string): boolean {
  return (typeof window !== 'undefined' && !!window.ninefoldStorage) || new URLSearchParams(search).has('ladder');
}

export function loadLadder(on: boolean, book: Pick<Book, 'wins' | 'losses' | 'marks'>): Ladder {
  const profile = loadProfile();
  const deeds = union(profile.deeds, deedsBefore(profile, book));
  // Attempts from before there was anything to find are credited with a full share each, the easiest first.
  const finds = profile.finds ?? FINDS.filter(find => find.feat !== 'name').slice(0, FINDS_PER_ATTEMPT * (book.wins + book.losses)).map(find => find.key);
  if (deeds.length > profile.deeds.length || !profile.finds) saveProfile({ deeds, finds });
  return { on, deeds: new Set(deeds), finds: new Set(finds), unseen: new Set(on ? profile.unseen : []) };
}

/** Record the deeds an Attempt has just done. Returns true if any of them is new. */
export function noteDeeds(ladder: Ladder, game: GameState, marks: Marks): boolean {
  const fresh = union(deedsIn(game), deedsFromMarks(marks)).filter(id => !ladder.deeds.has(id));
  if (!fresh.length) return false;
  for (const id of fresh) ladder.deeds.add(id);
  if (ladder.on) for (const id of fresh) ladder.unseen.add(id);
  saveProfile({ deeds: fresh, unseen: ladder.on ? fresh : [] });
  return true;
}

/** Record what an Attempt that has ended finds, less the `already` it has had. Returns how many are new. */
export function noteFinds(ladder: Ladder, game: GameState, already = 0): number {
  if (game.phase !== 'victory' && game.phase !== 'defeat') return 0;
  const fresh = findsIn(game, ladder.finds, FINDS_PER_ATTEMPT - already);
  if (!fresh.length) return 0;
  for (const id of fresh) ladder.finds.add(id);
  if (ladder.on) for (const id of fresh) ladder.unseen.add(id);
  saveProfile({ finds: fresh, unseen: ladder.on ? fresh : [] });
  return fresh.length;
}

/** Open one ware for a secret found outside an Attempt. */
export function giveFind(ladder: Ladder, id: FindKey): void {
  if (ladder.finds.has(id)) return;
  ladder.finds.add(id);
  if (ladder.on) ladder.unseen.add(id);
  saveProfile({ finds: [id], unseen: ladder.on ? [id] : [] });
}

export function markSeen(ladder: Ladder, id: Deed | FindKey): void {
  if (ladder.unseen.delete(id)) saveProfile({}, [id]);
}

/** What is open, or undefined when everything is. */
export function opened(ladder: Ladder): Opened | undefined {
  return ladder.on ? openedBy(ladder.deeds, ladder.finds) : undefined;
}
