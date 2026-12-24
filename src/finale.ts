import { roman } from './art/notebook';
import { degreeName } from './degreeView';
import { boardOf } from './game/board';
import { DEGREES } from './game/degrees';
import { ENGRAVING_DEFS, STONE_DEFS, availableRelic } from './game/defs';
import { INSTRUMENT_DEFS } from './game/instruments';
import type { GameState } from './game/types';
import { LADDER, type Deed, type Rung } from './game/unlocks';
import { leaves } from './keeperBook';
import { THEME_INFO, WORKSHOP_THEMES, type WorkshopTheme } from './themes';

export type Prize = { label: string; title: string; detail: string } & (
  | { kind: 'degree'; level: number }
  | { kind: 'room'; room: WorkshopTheme }
  | { kind: 'opened'; rung: Rung }
  | { kind: 'page' | 'mastery' | 'beyond' }
);

export interface Finale {
  prizes: Prize[];
  page?: string;
  /** Medals given without a victory. */
  short?: true;
}

/** What one deed on the ladder opened. */
function openedPrize(rung: Rung): Prize {
  const names = [
    ...(rung.board ? [boardOf(rung.board).name] : []),
    ...(rung.device ? [INSTRUMENT_DEFS[rung.device].name] : []),
    ...(rung.painted ? ['The painted edition'] : []),
  ];
  const wares = [...(rung.inscriptions ?? []).map(id => STONE_DEFS[id].name),
    ...(rung.engravings ?? []).map(id => ENGRAVING_DEFS[id].name)];
  const detail = [
    ...(rung.drawers ?? []).map(({ school, relics }) => `${relics.filter(availableRelic).length} relics from ${school}`),
    ...(wares.length ? [wares.join(', ')] : []),
    ...(rung.painted ? ['Open it from Settings'] : []),
  ].join(' · ');
  const what = rung.board && rung.device ? 'Board and device' : rung.board ? 'Board' : rung.device ? 'Device' : 'Edition';
  return { kind: 'opened', rung, label: `${what} unlocked`, title: names.join(' and '), detail };
}

const openedPrizes = (deeds: readonly Deed[]) => LADDER.filter(rung => deeds.includes(rung.deed)).map(openedPrize);

/** The medals for an Attempt that ended short of the Ninth, if it opened anything. */
export function ladderFinale(deeds: readonly Deed[]): Finale | undefined {
  const prizes = openedPrizes(deeds);
  return prizes.length ? { prizes, short: true } : undefined;
}

// Only the changes made by this Attempt belong on the counter. None of the reveals grant anything.
export function finaleFor(game: Pick<GameState, 'boardId' | 'instrumentId' | 'degree'>, wins: number,
  rooms: readonly WorkshopTheme[], improved: boolean, unlocked?: number, deeds: readonly Deed[] = []): Finale {
  const prizes: Prize[] = [];
  for (const room of WORKSHOP_THEMES) {
    if (room !== 'lab' && rooms.includes(room)) prizes.push({
      kind: 'room', room, label: 'Workshop unlocked', title: THEME_INFO[room].name,
      detail: THEME_INFO[room].place,
    });
  }
  prizes.push(...openedPrizes(deeds));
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
    case 'degree':
    case 'opened': return 2960;
    case 'room': return prize.room === 'automaton' ? 2680 : 2560;
    case 'page':
    case 'mastery': return 2020;
    case 'beyond': return 0; // No unlock to reveal. Show the invitation immediately.
  }
}
