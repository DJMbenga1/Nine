import { roman } from './art/notebook';
import { degreeName } from './degreeView';
import { boardOf } from './game/board';
import { DEGREES } from './game/degrees';
import { INSTRUMENT_DEFS } from './game/instruments';
import type { GameState } from './game/types';
import { leaves } from './keeperBook';
import { THEME_INFO, WORKSHOP_THEMES, type WorkshopTheme } from './themes';

export type Prize = { label: string; title: string; detail: string } & (
  | { kind: 'degree'; level: number }
  | { kind: 'room'; room: WorkshopTheme }
  | { kind: 'page' | 'mastery' | 'beyond' }
);

export interface Finale {
  prizes: Prize[];
  page?: string;
}

// Only the changes made by this Attempt belong on the counter. None of the reveals grant anything.
export function finaleFor(game: Pick<GameState, 'boardId' | 'instrumentId' | 'degree'>, wins: number,
  rooms: readonly WorkshopTheme[], improved: boolean, unlocked?: number): Finale {
  const prizes: Prize[] = [];
  for (const room of WORKSHOP_THEMES) {
    if (room !== 'lab' && rooms.includes(room)) prizes.push({
      kind: 'room', room, label: 'Workshop unlocked', title: THEME_INFO[room].name,
      detail: THEME_INFO[room].place,
    });
  }
  const page = leaves[wins - 1];
  if (page) prizes.push({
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
  if (!prizes.length) prizes.push({
    kind: 'beyond', label: 'The way is open', title: 'Beyond the Ninth',
    detail: 'Take your stones, relics and upgrades into Measure X if you choose to go on.',
  });
  return { prizes, page };
}

/** Milliseconds from the appearance of a medal to the next one, including the flight to its slot. */
export function prizeInterval(prize: Prize): number {
  switch (prize.kind) {
    case 'degree': return 2960;
    case 'room': return prize.room === 'automaton' ? 2680 : 2560;
    case 'page':
    case 'mastery': return 2020;
    case 'beyond': return 0; // No unlock to reveal. Show the invitation immediately.
  }
}
