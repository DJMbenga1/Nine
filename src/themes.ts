/**
 * The Workshop's other rooms. The Shopkeeper keeps one shop and many ways of setting it out; the
 * practitioner earns the others by what they survive, once, in any Attempt, and they stay earned in this
 * browser. Each is the same Workshop in another dress: the same four wares, the same panel, the same bar,
 * strip and counter in the same places, and the same keys with the same words. Only the room, the stand's
 * dressing and the way the wares are mounted change. None of it touches the rules.
 */

import { roman } from './art/notebook';
import { tierAt } from './game/challenge';
import { loadProfile, roomKey, saveProfile } from './profile';

export type WorkshopTheme = 'lab' | 'orrery' | 'automaton' | 'seance' | 'grimoire';

export const WORKSHOP_THEMES: readonly WorkshopTheme[] = ['lab', 'orrery', 'automaton', 'seance', 'grimoire'];

/** What the last two rooms ask. */
export const SEANCE_DEGREE = 3;
export const GRIMOIRE_MEASURE = 12;

export interface ThemeInfo {
  name: string;
  /** What the room is, in a line, for Settings. */
  place: string;
  /** What earns it, for Settings while it is not yet earned. */
  earn: string;
  /** What he says on the visit it is earned, in place of his greeting. */
  line: string;
}

export const THEME_INFO: Record<WorkshopTheme, ThemeInfo> = {
  lab: {
    name: 'The Laboratory',
    place: 'His books, his jars and his still, a little more crowded after every visit.',
    earn: '',
    line: '',
  },
  orrery: {
    name: 'The Orrery',
    place: 'An observatory at night, under his great orrery: the wares ride its rings.',
    earn: 'Overcome a Greater Omen.',
    line: 'You overcame the Greater Omen! I\'ve had the orrery brought down for you. Ask for it in Settings, whenever you like.',
  },
  automaton: {
    name: 'The Mechanical Magus',
    place: 'A coin-op cabinet at the fair, with a window for every ware and him in the booth.',
    earn: 'Overcome a Final Omen.',
    line: 'The Final Omen, overcome! For that you may have the cabinet from the fair. It\'s in Settings. Mind the lever.',
  },
  seance: {
    name: 'The Séance',
    place: 'A parlor at midnight, the wares laid round a talking board.',
    earn: `Overcome a Final Omen at Degree ${roman(SEANCE_DEGREE)} or higher.`,
    line: 'The Ninth, and by so little light! Then you may sit at the board with me. It is in Settings. It will spell for you now.',
  },
  grimoire: {
    name: 'The Grimoire',
    place: 'His catalogue, an open book: the wares listed on one leaf, the one you choose illuminated on the other.',
    earn: `Complete Measure ${roman(GRIMOIRE_MEASURE)}, Beyond the Ninth.`,
    line: 'This far Beyond the Ninth. Very well: I shall show you the book. You will find it in Settings. Read it twice.',
  },
};

/** Where an Attempt stands, as far as earning a room goes. */
export interface Progress {
  /** The Measures whose Omens were overcome. */
  overcome: readonly number[];
  round: number;
  phase: string;
  degree?: number;
}

/** The rooms an Attempt as it stands has earned, besides the laboratory. */
export function earnedBy(progress: Progress): WorkshopTheme[] {
  const out: WorkshopTheme[] = [];
  const tiers = new Set(progress.overcome.map(tierAt));
  if (tiers.has('greater')) out.push('orrery');
  // The Final Omen stands at the Ninth and at every third Measure Beyond it: any of them overcome will do.
  if (tiers.has('final')) out.push('automaton');
  if (tiers.has('final') && (progress.degree ?? 0) >= SEANCE_DEGREE) out.push('seance');
  // The Workshop after the twelfth Measure, or any later.
  if (progress.round >= GRIMOIRE_MEASURE && (progress.phase === 'shop' || progress.phase === 'victory')) out.push('grimoire');
  return out;
}

/** Every room earned in this browser; the laboratory always. */
export function loadEarned(): Set<WorkshopTheme> {
  const { rooms } = loadProfile();
  return new Set(WORKSHOP_THEMES.filter(id => id === 'lab' || rooms.includes(id)));
}

/** Add what an Attempt has earned to the rooms held. Returns the ones that are new, to this tab and to the file. */
export function noteRooms(earned: Set<WorkshopTheme>, progress: Progress): WorkshopTheme[] {
  const news = () => earnedBy(progress).filter(id => !earned.has(id));
  if (!news().length) return [];
  for (const id of loadEarned()) earned.add(id);
  const fresh = news();
  for (const id of fresh) earned.add(id);
  if (fresh.length) saveEarned(earned, fresh);
  return fresh;
}

/** Private windows may refuse storage; the room still holds for this visit. The `fresh` ones wait to be announced. */
export function saveEarned(earned: ReadonlySet<WorkshopTheme>, fresh: readonly WorkshopTheme[] = []): void {
  saveProfile({ rooms: WORKSHOP_THEMES.filter(id => id !== 'lab' && earned.has(id)), unseen: fresh.map(roomKey) });
}

/** The rooms among what has not been announced yet. */
export const roomsIn = (unseen: ReadonlySet<string>): WorkshopTheme[] => WORKSHOP_THEMES.filter(id => unseen.has(roomKey(id)));

/** A room asked for in the address (`?workshop=orrery`), to look at it without earning it. */
export function askedTheme(search: string): WorkshopTheme | null {
  const asked = new URLSearchParams(search).get('workshop');
  return WORKSHOP_THEMES.includes(asked as WorkshopTheme) ? (asked as WorkshopTheme) : null;
}

/** The room the Workshop is set out in: the one chosen, if it has been earned; otherwise the laboratory. */
export function themeShown(chosen: WorkshopTheme, earned: ReadonlySet<WorkshopTheme>, asked: WorkshopTheme | null = null): WorkshopTheme {
  if (asked) return asked;
  return earned.has(chosen) ? chosen : 'lab';
}
