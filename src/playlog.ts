/**
 * Playtest notes: a plain record of each Measure of an Attempt (its target, the score, the actions
 * used, what was bought after it), kept as the table is painted and copied from the closing record
 * as a Markdown table. It reads the rules' state and never changes it.
 */
import { BALANCE, BREAKTHROUGHS, ENGRAVING_DEFS, FORMATION_DEFS, RELIC_DEFS, SERVICE_DEFS, STONE_DEFS, balanceId } from './game/defs';
import { breakthroughTier } from './game/mastery';
import { INTRINSIC_DEFS } from './game/intrinsic';
import { measureOf } from './game/game';
import { formatPoints } from './game/points';
import { roman } from './art/notebook';
import type { WorkshopTheme } from './themes';
import type { BoardId, GameState, InstrumentId, OmenId, Phase, RelicId } from './game/types';

export interface PlaylogMeasure {
  round: number;
  challenge: string;
  target: string;
  score: string;
  best?: string;
  mills?: number;
  omens?: OmenId[];
  given: number;
  left: number;
  used: number;
  kept: boolean;
  /** Discards made in the Measure, and the once-a-Measure discard relics that fired. */
  discards: number;
  fired: string[];
  spent: number;
  bought: string[];
}

export interface Playlog {
  ranked?: import('./career').Ranked;
  sample?: import('./analytics').Sample;
  recording?: import("./replay").Recording;
  /** Its own mark, so that an Attempt continued in two tabs is entered in the ledger once (closeBook). */
  attempt?: string;
  /** Rooms not yet announced, in an Attempt saved before the profile kept them. */
  newRooms?: WorkshopTheme[];
  /** What he has yet to mention at the next visit: a room just earned, or a leaf just found. */
  freshRoom?: WorkshopTheme;
  freshLeaf?: 'figure' | 'signed';
  /** How many of the ladder's wares this Attempt has found. */
  finds?: number;
  /** He has called you by another student's name this Attempt. */
  misnamed?: boolean;
  lesson?: boolean;
  remarkedPairs?: string[];
  greatAction?: { round: number; total: string };
  keeperLine?: { round: number; text: string };

  degree?: number;
  seed: number | null;
  board: BoardId | null;
  instrument: InstrumentId | null;
  measures: PlaylogMeasure[];
  /** The Measure being played, its actions at the start, and the last phase seen. */
  round: number;
  given: number;
  phase: Phase | null;
  /** Money when last seen: what goes down in the Workshop was spent there. */
  money: number;
  /** What the rules had counted as paid for wares when last seen (memory.spent). */
  paid: number;
}

export function createPlaylog(): Playlog {
  return { seed: null, board: null, instrument: null, measures: [], round: 0, given: 0, phase: null, money: 0, paid: 0 };
}

function challengeOf(state: GameState): string {
  const measure = measureOf(state);
  if (!measure || measure.kind === 'clear') return 'clear';
  if (measure.kind === 'omen') return [...new Set([...measure.omens, ...measure.afflictions])].join(' + ');
  return `${measure.severity ?? ''} affliction: ${measure.afflictions.join(', ')}`.trim();
}

/** Note what changed since the last look. Called whenever the table is painted. */
export function observe(log: Playlog, state: GameState | null): void {
  if (!state) return;
  if (log.seed !== state.seed || state.round < log.round || (state.round === 1 && log.round > 1)) {
    Object.assign(log, createPlaylog(), { seed: state.seed, degree: state.degree, board: state.boardId, instrument: state.instrumentId });
  }
  if (state.phase === 'playing' && (state.round !== log.round || log.phase !== 'playing')) {
    // A Measure begins (or is begun again from the debug panel).
    log.measures = log.measures.filter((entry) => entry.round < state.round);
    log.round = state.round;
  }
  // Last Rites can restart the same Measure without ever leaving the playing phase.
  if (state.phase === 'playing') {
    log.given = state.openingActions ?? state.actions;
  }
  if (log.phase === 'playing' && state.phase !== 'playing' && state.round === log.round) {
    log.measures.push({
      round: state.round,
      challenge: challengeOf(state),
      target: state.targetExact || String(state.target),
      score: state.scoreExact || String(state.score),
      best: state.roundBestExact,
      mills: state.roundMills,
      omens: measureOf(state)?.omens,
      given: log.given,
      left: state.actions,
      used: measureOf(state)?.steps ?? log.given - state.actions,
      kept: state.phase === 'shop' || state.phase === 'victory',
      // The Measure's memory is still in place until the next one begins.
      discards: state.memory.discards?.length ?? 0,
      fired: [
        ...(state.memory.phoenix ? [RELIC_DEFS['the-phoenix'].name] : []),
        ...(state.memory.kaleidoscope ? [RELIC_DEFS['the-kaleidoscope'].name] : []),
      ],
      spent: 0,
      bought: [],
    });
  }
  const last = log.measures[log.measures.length - 1];
  const paid = state.memory?.spent ?? 0;
  if (last && log.phase === 'shop' && state.phase === 'shop') {
    // What the rules count as paid for wares, which money earned in the same step can hide from the
    // purse (The Ransom's $7 for a cull), and any other fall in money: a restock's fee is not a purchase.
    const price = Math.max(0, paid - (log.paid ?? 0));
    last.spent = (last.spent ?? 0) + Math.max(price, (log.money ?? state.money) - state.money);
  }
  log.money = state.money;
  log.paid = paid;
  log.phase = state.phase;
}

/** What a ware on the counter is called in the notes. Read after it is bought (it stays on the counter, sold). */
export function wareLabel(state: GameState, kind: 'relic' | 'bonus' | 'stone' | 'stock' | 'engraving' | 'mastery' | 'service', offer: number): string {
  const shop = state.shop;
  if (!shop) return kind;
  if (kind === 'relic') return RELIC_DEFS[shop.relics[offer]?.id]?.name ?? 'a relic';
  if (kind === 'bonus') {
    const from = shop.bonus?.[offer]?.lamplit ? 'Lamplight' : shop.bonus?.[offer]?.appraiser ? `${RELIC_DEFS.appraiser.name}'s` : 'the Omen\'s';
    return `${RELIC_DEFS[shop.bonus?.[offer]?.id as RelicId]?.name ?? 'a relic'} (${from})`;
  }
  if (kind === 'stone') return `${STONE_DEFS[shop.stones[offer]?.type]?.name ?? 'an'} inscription`;
  if (kind === 'stock') {
    const stone = shop.stock[offer]?.stone;
    return stone ? `${stone.color} ${INTRINSIC_DEFS[stone.intrinsic ?? 'stone'].name}` : 'a stone';
  }
  if (kind === 'engraving') return `${ENGRAVING_DEFS[shop.engravings[offer]?.id]?.name ?? 'an'} engraving`;
  if (kind === 'mastery') {
    const study = shop.mastery[offer];
    const name = FORMATION_DEFS[study?.id]?.name ?? 'a formation';
    if (study?.type === 'advanced') return `${name} advanced study`;
    if (study?.type === 'breakthrough') {
      // Read once bought: the tier held is the one just taken.
      const tier = breakthroughTier(state, study.id) + (study.sold ? 0 : 1);
      return `${name} ${(BREAKTHROUGHS[tier - 1]?.name ?? 'breakthrough').toLowerCase()}`;
    }
    return `${name} study`;
  }
  return SERVICE_DEFS[shop.services[offer]?.id]?.name ?? 'a service';
}

/** A ware was bought in the Workshop after the last Measure. */
export function notePurchase(log: Playlog, label: string): void {
  log.measures[log.measures.length - 1]?.bought.push(label);
}

/** The notes as a Markdown table, ready to paste into a message or an issue. */
export function playlogText(log: Playlog, names: { board: string; instrument: string }): string {
  const last = log.measures[log.measures.length - 1];
  const won = !!last && last.kept && last.round >= 9;
  const result = won ? 'completed the Ninth' : last ? `ended in Measure ${roman(last.round)}` : 'no Measure finished';
  const lines = [
    `Ninefold playtest · ${BALANCE.label} balance (${balanceId}) · seed ${log.seed ?? '?'} · ${names.board} with ${names.instrument}${log.degree ? ' · Degree ' + roman(log.degree) : ''} · ${result}`,
    '',
    '| Measure | Challenge | Target | Score | Actions used | Discards | Spent after | Bought |',
    '| --- | --- | ---: | ---: | --- | --- | ---: | --- |',
  ];
  for (const entry of log.measures) {
    const bonus = entry.used + entry.left - entry.given;
    const used = `${entry.used} of ${entry.given}${bonus > 0 ? ` (+${bonus} bonus)` : ''}`;
    lines.push(
      `| ${roman(entry.round)}${entry.kept ? '' : ' (lost)'} | ${entry.challenge} | ${formatPoints(entry.target)} | ${formatPoints(entry.score)} | ${used} | ${entry.discards ?? 0}${entry.fired?.length ? ` (${entry.fired.join(', ')})` : ''} | $${entry.spent} | ${entry.bought.join('; ') || '–'} |`,
    );
  }
  return lines.join('\n');
}
