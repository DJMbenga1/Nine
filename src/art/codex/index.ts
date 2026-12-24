import { unique } from '../ink';
import { codexSvg, type CodexArt } from './frame';
import { art as headOpening } from './head-opening';
import { art as headLineage } from './head-lineage';
import { art as headPractice } from './head-practice';
import { art as headStones } from './head-stones';
import { art as headInscriptions } from './head-inscriptions';
import { art as headRelics } from './head-relics';
import { art as headBoards } from './head-boards';
import { art as headFormations } from './head-formations';
import { art as headOmens } from './head-omens';
import { art as emblemPhilosophy } from './emblem-philosophy';
import { art as emblemAlchemy } from './emblem-alchemy';
import { art as emblemSpirit } from './emblem-spirit';
import { art as slipMill } from './slip-mill';
import { art as slipTenthBoard } from './slip-tenth-board';
import { art as slipThreeViews } from './slip-three-views';
import { art as closingBell, free as closingBellFree } from './closing-bell';
import { art as closingCandle } from './closing-candle';
import { art as closingFires } from './closing-fires';
import { art as closingLamp } from './closing-lamp';
import { art as headSettings } from './head-settings';
import { art as headArrival } from './head-arrival';

/** Every picture in the practitioner's books (the Codex, and the record of an Attempt), by name. One not yet drawn is null, and the Codex goes without it. */
export const CODEX_ART = {
  'head-opening': headOpening,
  'head-lineage': headLineage,
  'head-practice': headPractice,
  'head-stones': headStones,
  'head-inscriptions': headInscriptions,
  'head-relics': headRelics,
  'head-boards': headBoards,
  'head-formations': headFormations,
  'head-omens': headOmens,
  'emblem-philosophy': emblemPhilosophy,
  'emblem-alchemy': emblemAlchemy,
  'emblem-spirit': emblemSpirit,
  'slip-mill': slipMill,
  'slip-tenth-board': slipTenthBoard,
  'slip-three-views': slipThreeViews,
  /** The record of an Attempt that fell quiet: the bell tied up, the candle out. */
  'closing-bell': closingBell,
  'closing-bell-free': closingBellFree,
  'closing-candle': closingCandle,
  /** The record of an Attempt that completed the Ninth: nine fires lit, and the lamp up the stair. */
  'closing-fires': closingFires,
  'closing-lamp': closingLamp,
  /** The study's other pages: the apparatus of the room over Settings. */
  'head-settings': headSettings,
  /** The opening pages, where the story reaches the reader: the crate at the foot of the stair. */
  'head-arrival': headArrival,
} satisfies Record<string, CodexArt | null>;

export type CodexArtId = keyof typeof CODEX_ART;
export const CODEX_ART_IDS = Object.keys(CODEX_ART) as CodexArtId[];

/** A Codex picture, or nothing if it has not been drawn yet. */
export function codexArt(id: CodexArtId, className = ''): string {
  const art = CODEX_ART[id];
  return art ? unique(codexSvg(id, art, className)) : '';
}
