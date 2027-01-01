import { roman } from './art/notebook';
import { degreeName } from './degreeView';
import { boardOf } from './game/board';
import { DEGREES } from './game/degrees';
import { ENGRAVING_DEFS, RELIC_DEFS, STONE_DEFS } from './game/defs';
import { INSTRUMENT_DEFS } from './game/instruments';
import type { EngravingId, GameState, RelicId, StoneType } from './game/types';
import { featWords } from './game/feats';
import { INTRINSIC_DEFS } from './game/intrinsic';
import { FINDS, LADDER, type Find, type Rung } from './game/unlocks';
import { leaves } from './keeperBook';
import { roomKey } from './profile';
import { THEME_INFO, WORKSHOP_THEMES, type WorkshopTheme } from './themes';

export type Prize = { label: string; title: string; detail: string } & (
  | { kind: 'degree'; level: number }
  | { kind: 'room'; room: WorkshopTheme }
  | { kind: 'opened'; rung: Rung }
  | { kind: 'found'; find: Find }
  | { kind: 'page' | 'mastery' | 'beyond' }
);

export interface Finale {
  prizes: Prize[];
  page?: string;
  /** Medals given without a victory. */
  short?: true;
}

const forDoing = (words: string) => `For ${words}`;

/** What one deed on the ladder opened. */
function openedPrize(rung: Rung): Prize {
  const [what, title] = rung.board ? ['Board', boardOf(rung.board).name]
    : rung.device ? ['Device', INSTRUMENT_DEFS[rung.device].name]
    : rung.nature ? ['Nature', INTRINSIC_DEFS[rung.nature].name] : ['Edition', 'The painted edition'];
  return { kind: 'opened', rung, label: `${what} unlocked`, title, detail: forDoing(rung.words) + (rung.painted ? '. Open it from Settings' : '') };
}

function foundPrize(find: Find): Prize {
  const [what, title] = find.kind === 'relics' ? ['Relic', RELIC_DEFS[find.id as RelicId].name]
    : find.kind === 'inscriptions' ? ['Inscription', STONE_DEFS[find.id as StoneType].name] : ['Engraving', ENGRAVING_DEFS[find.id as EngravingId].name];
  return { kind: 'found', find, label: `${what} unlocked`, title, detail: forDoing(featWords(find.feat, find.n)) };
}

/** Finds first, then what the deeds opened, which is rarer. */
const openedPrizes = (ids: readonly string[]): Prize[] => [
  ...FINDS.filter(find => ids.includes(find.key)).map(foundPrize),
  ...LADDER.filter(rung => ids.includes(rung.deed)).map(openedPrize),
];

const roomPrizes = (rooms: readonly WorkshopTheme[]): Prize[] => WORKSHOP_THEMES.filter(room => room !== 'lab' && rooms.includes(room))
  .map(room => ({ kind: 'room', room, label: 'Workshop unlocked', title: THEME_INFO[room].name, detail: THEME_INFO[room].place }));

/** The medals for an Attempt that ended short of the Ninth, if it opened anything. */
export function ladderFinale(deeds: readonly string[], rooms: readonly WorkshopTheme[] = []): Finale | undefined {
  const prizes = [...roomPrizes(rooms), ...openedPrizes(deeds)];
  return prizes.length ? { prizes, short: true } : undefined;
}

/** The way on, when there is no unlock to show. */
const onward: Prize = {
  kind: 'beyond', label: 'The way is open', title: 'Beyond the Ninth',
  detail: 'Take your stones, relics and upgrades into Measure X if you choose to go on.',
};

/** A victory's medals as they are laid out, less any that another tab has shown since it was won. */
export function stillUnseen(finale: Finale, unseen: ReadonlySet<string>): Finale {
  const prizes = finale.prizes.filter(prize => prize.kind === 'room' ? unseen.has(roomKey(prize.room))
    : prize.kind === 'opened' ? unseen.has(prize.rung.deed) : prize.kind !== 'found' || unseen.has(prize.find.key));
  return { ...finale, prizes: prizes.length ? prizes : [onward] };
}

// Only the changes made by this Attempt belong on the counter. None of the reveals grant anything.
// The last page is no longer new once the unsigned page has been signed, which opens it early.
export function finaleFor(game: Pick<GameState, 'boardId' | 'instrumentId' | 'degree'>, wins: number,
  rooms: readonly WorkshopTheme[], improved: boolean, unlocked?: number, deeds: readonly string[] = [], signed = false): Finale {
  const prizes: Prize[] = [...roomPrizes(rooms), ...openedPrizes(deeds)];
  const page = leaves[wins - 1];
  if (page && !(signed && wins === leaves.length)) prizes.push({
    kind: 'page', label: 'New ledger page', title: 'The locked drawer',
    detail: 'Page ' + roman(wins) + ' of ' + roman(leaves.length),
  });
  if (improved) prizes.push({
    kind: 'mastery', label: 'New mastery mark', title: degreeName(game.degree ?? 0),
    detail: boardOf(game.boardId).name + ' · ' + INSTRUMENT_DEFS[game.instrumentId].name,
  });
  if (unlocked) prizes.push({
    kind: 'degree', label: degreeName(unlocked) + ' unlocked', title: DEGREES[unlocked][0],
    detail: DEGREES[unlocked][1], level: unlocked,
  });
  if (!prizes.length) prizes.push(onward);
  return { prizes, page };
}

/** Milliseconds from the appearance of a medal to the next one, including the flight to its slot. */
export function prizeInterval(prize: Prize): number {
  switch (prize.kind) {
    case 'degree':
    case 'opened': return 2960;
    case 'room': return prize.room === 'automaton' ? 2680 : 2560;
    case 'found':
    case 'page':
    case 'mastery': return 2020;
    case 'beyond': return 0; // No unlock to reveal. Show the invitation immediately.
  }
}
