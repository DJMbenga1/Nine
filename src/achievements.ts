/**
 * Steam's achievements, read from what the profile already keeps. Whatever was earned before Steam, or
 * without it, is told to it the next time the game opens. The ids are the API names in Steamworks and
 * must not change once the game is out. docs/steam.md has the list to enter there.
 */
import { desktop } from './desktop';
import { DEEDS, FINDS } from './game/unlocks';
import type { Profile } from './profile';

export interface Achievement {
  id: string;
  name: string;
  /** What Steam says was done. */
  words: string;
  /** A secret: Steam hides the words until it is earned. */
  hidden?: true;
  earned: (profile: Profile) => boolean;
}

const best = ({ marks }: Profile) => Math.max(0, ...Object.values(marks));
const pairs = ({ marks }: Profile, part: 0 | 1) => new Set(Object.keys(marks).map((pair) => pair.split('/')[part])).size;
const deed = (id: typeof DEEDS[number]) => ({ deeds }: Profile) => deeds.includes(id);
const secret = (id: string) => ({ secrets }: Profile) => !!secrets?.includes(id);
const room = (id: string) => ({ rooms }: Profile) => rooms.includes(id);
const omens = ({ secrets }: Profile) => (secrets ?? []).filter((id) => id.startsWith('omen:')).length;

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'MEASURE_VI', name: 'Six of Nine', words: 'Complete Measure VI.', earned: (p) => deed('measure-6')(p) || secret('kept:6')(p) },
  { id: 'LESSER_OMEN', name: 'A Small Bad Sign', words: 'Overcome a Lesser Omen.', earned: (p) => room('orrery')(p) || secret('kept:lesser')(p) },
  { id: 'GREATER_OMEN', name: 'A Larger Bad Sign', words: 'Overcome a Greater Omen.', earned: (p) => room('automaton')(p) || secret('kept:greater')(p) },
  { id: 'THE_NINTH', name: 'The Ninth', words: 'Complete Measure IX.', earned: deed('ninth') },
  { id: 'BEYOND', name: 'And One More', words: 'Complete a Measure Beyond the Ninth.', earned: (p) => room('grimoire')(p) || secret('kept:10')(p) },
  { id: 'DEVICES_3', name: 'Many Instruments', words: 'Win with three different devices.', earned: (p) => pairs(p, 1) >= 3 || p.deeds.includes('devices-3') },
  { id: 'BOARDS_5', name: 'Well Travelled', words: 'Win on five different boards.', earned: (p) => pairs(p, 0) >= 5 },
  { id: 'FINDS_25', name: 'Yours to Keep', words: 'Unlock 25 relics, inscriptions or engravings.', earned: (p) => (p.finds?.length ?? 0) >= 25 },
  { id: 'FINDS_ALL', name: 'Nothing Left Behind the Counter', words: 'Unlock every relic, inscription and engraving.', earned: (p) => (p.finds?.length ?? 0) >= FINDS.length },
  { id: 'OMENS_10', name: 'Ten Bad Signs', words: 'Overcome ten different Omens.', earned: (p) => omens(p) >= 10 },
  { id: 'DEGREE_III', name: 'Three Lamps', words: 'Win at Degree III.', earned: (p) => best(p) >= 3 },
  { id: 'DEGREE_VI', name: 'Six Lamps', words: 'Win at Degree VI.', earned: (p) => best(p) >= 6 },
  { id: 'DEGREE_IX', name: 'The Nine Fires', words: 'Win at Degree IX.', earned: (p) => best(p) >= 9 },
  { id: 'DEGREE_XVIII', name: 'The Last Stone', words: 'Win at Degree XVIII.', earned: (p) => best(p) >= 18 },
  { id: 'DARK_PAGE', name: 'Nobody Won', words: 'Let the ninth fire go out.', hidden: true, earned: deed('black-sun') },
  { id: 'HIS_NAME', name: 'Lamp, Ninth', words: 'Give the Shopkeeper back his name.', hidden: true, earned: secret('named') },
  { id: 'EMPTY_FIGURE', name: 'Drawn from Life', words: 'Find a sitter for the empty figure.', hidden: true, earned: secret('figure') },
  { id: 'UNSIGNED_PAGE', name: 'In Your Own Hand', words: 'Sign the unsigned page.', hidden: true, earned: secret('signed') },
];

/** The Great Mysteries, each kept in a file of its own, not in the profile. */
export const MYSTERIES = [
  { id: 'FOURTH_BELL', name: 'Below Stairs', words: 'Answer the fourth bell.', hidden: true },
  { id: 'THREE_COPYISTS', name: 'A Fourth Hand', words: 'Bind the three copyists’ pages.', hidden: true },
  { id: 'DISPUTES', name: 'Everybody Was Right', words: 'Settle every dispute in the book.', hidden: true },
  { id: 'MISSING_CONSTELLATION', name: 'The Side Nearest You', words: 'Find the seventh board.', hidden: true },
  { id: 'SLEEPING_AUTOMATON', name: 'Would You Like It Read Back?', words: 'Open the Automaton.', hidden: true },
  { id: 'OTHER_PRACTITIONER', name: 'From the Other Side', words: 'Take the second chair.', hidden: true },
  { id: 'TENTH_INK', name: 'He Had Hoped They’d Run Out', words: 'Make the tenth ink.', hidden: true },
  { id: 'LAST_SCHOOL', name: 'Try Moving the Middle Stone Back', words: 'Open the last school.', hidden: true },
  { id: 'LAST_LAMP', name: 'In the Morning', words: 'Light all nine lamps in the schoolroom.', hidden: true },
  { id: 'FIRST_GAME', name: 'I Wondered When You’d Ask', words: 'Sit down to The First Game.', hidden: true },
  { id: 'HIS_LAMP', name: 'Nobody Had Asked Me', words: 'Win five games in a row, and be given the lamp.', hidden: true },
  { id: 'LAST_STONE', name: 'For Me?', words: 'See the last stone laid.', hidden: true },
] as const;
type MysteryId = typeof MYSTERIES[number]['id'];
export const tellMystery = (id: MysteryId, done = true) => { if (done) tellSteam([id]); };

export const earnedIds = (profile: Profile): string[] => ACHIEVEMENTS.filter(({ earned }) => earned(profile)).map(({ id }) => id);

/** Steam must never get in the way of a save. */
export function tellSteam(ids: readonly string[]): void {
  if (!ids.length) return;
  try { desktop()?.achieve(ids); } catch { /* It is told again next time. */ }
}
