import { copies, isDirectFormation } from './game/defs';
import { GEODE, INTRINSIC_DEFS } from './game/intrinsic';
/**
 * The reckoning: an action's resolved score, read back as the beats the table plays out.
 *
 * Nothing here scores anything. Every figure comes from the ActionScore and ActionResult the
 * rules already settled; this module only puts them in the order a practitioner can follow and
 * says which relic did what. The points beats always add up to the action's exact total, so
 * the counter never has to correct itself when the sequence ends (tests/reckoning.test.ts).
 */
import { FORMATION_DEFS, RELIC_DEFS, STONE_DEFS } from './game/defs';
import { suppressionFor } from './game/challenge';
import { formatPoints, toBig } from './game/points';
import { RETURNING_NOTE_FACTOR, monochordApplies, simultaneousName, simultaneousShout } from './game/scoring';
import type {
  AuspiceBoon,
  ActionResult,
  ActionScore,
  Color,
  BoardAchievementId,
  DiscardRecord,
  EngravingHit,
  FlatBonus,
  FormationId,
  LedgerEntry,
  MasteryGrant,
  PracticeGain,
  RelicGain,
  FormationLevels,
  MillBoost,
  MillColor,
  Motion,
  Multiplier,
  RelicId,
  SealPoint,
  Stone,
  StonePart,
} from './game/types';

/** Each copy plays the same stone. Sum the actual awards before formatting. */
export function forecastReturningNote(score: ActionScore): string | null {
  if (!score.returning) return null;
  const notes = score.bonuses.filter(bonus => bonus.relic === 'the-returning-note');
  if (!notes.length) return null;
  const amount = formatPoints(score.returning.exact ?? score.returning.amount);
  const total = notes.reduce((sum, bonus) => sum + toBig(bonus.exact ?? bonus.amount), 0n);
  const plays = notes.length > 1 ? ` ×${notes.length}` : '';
  return `${notes[0].label} · ${amount} ×${RETURNING_NOTE_FACTOR}${plays} = ${formatPoints(String(total))}`;
}

/** A product applies to each line independently, even when two relics share a factor. */
export function forecastMultipliers(mills: readonly Pick<ActionScore['mills'][number], 'factor' | 'factorExact'>[]): string[] {
  if (!mills.some(mill => mill.factor > 1)) return [];
  const products = mills.map(mill => `×${formatPoints(mill.factorExact ?? String(mill.factor))}`);
  if (products.length === 1) return products;
  if (mills.every(mill => mill.factor === mills[0].factor && mill.factorExact === mills[0].factorExact)) return [`${products[0]} per line`];
  return products.map((product, i) => `Line ${i + 1} ${product}`);
}

/** One stone's part in a beat: a single activation, or several gathered together. */
export interface Touch {
  stoneId: string;
  position: number;
  amount: bigint;
  /** Activations this touch stands for: one, unless a long run was gathered. */
  count: number;
  /** The one note worth floating: a retrigger, a copy, a stone's own multiplier. */
  mark: string | null;
  royal: boolean;
  color: Color;
  /** The stone completed the line but gave nothing of its own, or an Omen silenced its nature. */
  quiet: boolean;
  notes: string[];
  scales?: StonePart['scales'];
  relicAdds?: StonePart['relicAdds'];
}

export interface MillBeat {
  kind: 'mill';
  millId: number;
  color: MillColor;
  formation: FormationId;
  /** "Linked Mill", or "Triple Mill" when several lines closed at once. */
  name: string;
  shout: string;
  touches: Touch[];
  flats: FlatBonus[];
  multipliers: Multiplier[];
  factor: number;
  penalties: string[];
  /** The Chromatic Funeral's percentage, after the multipliers and before penalties. */
  boost: MillBoost | null;
  /**
   * The formation's mastery as this line was scored: level I under The False Geometry, null when the
   * action does not say (a reckoning read from a bare score).
   */
  mastery: number | null;
  /** The formation's bonus on this line, after the Corpus Hermeticum. 0 when it has none. */
  bonus: number | string;
  /** Its row in flats, even when a replay gives the line a relic's name. */
  bonusIndex?: number;
  /** The formation's breakthrough multiplier on this line: 1 for none. */
  breakthrough: number;
  /** Stones and flats before multipliers. */
  raw: bigint;
  points: bigint;
  hits: EngravingHit[];
  reformed: boolean;
  /** The instrument added to this line from inside it. */
  instrument: boolean;
  /** Supporting lines light with their scoring stones. Exchange also shows the mills left behind. */
  joins: number[];
  leaves: number[];
  relics: RelicId[];
}

export interface InstrumentBeat { kind: 'instrument'; label: string; mills: number[]; points: bigint; relics: RelicId[] }
/** Spectrum and Reflection identify their scoring lines. Perfect Ring identifies its ring. */
export interface FormationBeat {
  kind: 'formation';
  id: BoardAchievementId;
  name: string;
  ring: number | null;
  mills: number[];
  points: bigint;
  /** The award before its breakthrough, and the breakthrough's multiplier: 1 for none. */
  base: bigint;
  breakthrough: number;
  /** The formation's mastery as it was awarded, or null when the action does not say. */
  mastery: number | null;
  relics: RelicId[];
}
export interface ResonanceBeat {
  kind: 'resonance';
  millId: number;
  sourceId: number;
  path: number[];
  color: MillColor;
  distance: number;
  aqueduct?: boolean;
  retention: number;
  position: number;
  points: bigint;
  /** The Long Road's extra, kept apart because it does not travel on. */
  road: bigint;
  rising: boolean;
  relics: RelicId[];
}
export interface AftershockBeat { kind: 'aftershock'; millId: number; color: MillColor; points: bigint; relics: RelicId[] }
export interface BonusBeat {
  page?: LedgerEntry[];
  kind: 'bonus';
  /** The Returning Note repeats this contribution outside the mill multipliers. */
  returningBase?: bigint;
  label: string;
  points: bigint;
  count: number;
  position: number | null;
  relics: RelicId[];
}
export interface Growth {
  temporary?: boolean;
  stoneId: string;
  position: number | null;
  /** A stone in the hand: its slot there. */
  slot?: number | null;
  before: number;
  after: number;
  sources: { label: string; amount: number }[];
}
/**
 * Growth, pinned as a tag and never counted as points: stones' base values, and the relics
 * whose bonus to every later mill and replay grew (`relicGains`, which light in `relics`).
 */
export interface GrowthBeat {
  kind: 'growth';
  stones: Growth[];
  relics: RelicId[];
  relicGains?: RelicGain[];
  investmentPaid?: ActionResult['investmentPaid'];
}
/**
 * What the action taught, said once everything else has resolved: the practice each completed
 * formation earned and the levels it reached, then the levels a relic granted (The Keystone, the
 * Threefold Pact). Levels apply from the next action.
 */
export interface MasteryBeat { kind: 'mastery'; practice: PracticeGain[]; granted: MasteryGrant[]; relics: RelicId[] }
export interface MoneyBeat {
  shownInOffer?: boolean;
  kind: 'money';
  gains: { source: string; amount: number; position: number | null; relic?: RelicId }[];
  total: number;
  relics: RelicId[];
}
export interface Place { stoneId: string; position: number | null }
/**
 * Stones that leave the board after an action: `spent` burnt out, `absorbed` taken in by an Eclipse,
 * or `shattered` by Unstable. The Black Testament can keep shattered stones.
 */
export interface FateBeat { kind: 'fate'; spent: Place[]; absorbed: Place[]; shattered: Place[]; fadedGhosts?: Place[]; spared: Place[]; returned: Place[]; relics: RelicId[] }
export interface SilentBeat { kind: 'silent'; lines: number[]; relics: RelicId[] }
export interface SealBeat { kind: 'seals'; opened: SealPoint[]; relics: RelicId[] }
export interface CrackBeat { kind: 'cracked'; positions: number[]; relics: RelicId[] }
/** Geodes that opened, and what was inside. */
export interface GeodeBeat { kind: 'geodes'; opened: NonNullable<ActionResult['geodes']>; relics: RelicId[] }

export function geodeReward({ nature, gift, cash }: GeodeBeat['opened'][number]): string {
  const name = INTRINSIC_DEFS[nature].name;
  if (!gift) return name;
  return cash === undefined ? name + ' · ' + RELIC_DEFS[gift].name
    : name + ' · $' + cash + ' for duplicate ' + RELIC_DEFS[gift].name;
}
export interface VanishBeat { kind: 'vanished'; positions: number[]; relics: RelicId[] }
export interface ActionBeat { kind: 'action'; source: 'automaton' | 'accompanist' | 'kaleidoscope' | 'relic'; count: number; relics: RelicId[] }
/** The Reed Basket paid for a discard. */
export interface FreeBeat { kind: 'free'; relics: RelicId[] }
/** The Limner's Brush made the drawn stone wild. */
export interface BrushBeat { kind: 'brushed'; stoneId: string; slot: number; relics: RelicId[] }
/** The Phoenix returned the discard pile to the bag. */
/** Auspices the action woke, shown at their points before the lines score. */
export interface AuspiceBeat { kind: 'auspice'; boons: AuspiceBoon[]; relics: RelicId[] }
export interface PhoenixBeat { kind: 'phoenix'; returned: string[]; amount: number; relics: RelicId[] }

export type Beat =
  | MillBeat
  | InstrumentBeat
  | FormationBeat
  | ResonanceBeat
  | AftershockBeat
  | BonusBeat
  | GrowthBeat
  | MasteryBeat
  | MoneyBeat
  | FateBeat
  | SilentBeat
  | SealBeat
  | CrackBeat
  | VanishBeat
  | GeodeBeat
  | ActionBeat
  | FreeBeat
  | { kind: 'equilibrium'; relics: RelicId[] }
  | { kind: 'painted'; stoneId: string; dye: NonNullable<DiscardRecord['dye']>; relics: RelicId[] }
  | BrushBeat
  | { kind: 'circlet' | 'compass'; drawn: boolean; message: string; relics: RelicId[] }
  | PhoenixBeat
  | AuspiceBeat;

export type ScoreBeat = MillBeat | InstrumentBeat | FormationBeat | ResonanceBeat | AftershockBeat | BonusBeat;

const INSTRUMENT_FLATS = new Set(['Astrolabe', 'Balance', 'Reckoner']);
const RESONANCE_RELICS: RelicId[] = ['perpetuity', 'amplifier', 'resonant-wire', 'chromatic-bridge'];

/** Points a beat adds to the score. Zero for growth, money, fates and the challenge. */
export function pointsOf(beat: Beat): bigint {
  switch (beat.kind) {
    case 'mill':
    case 'instrument':
    case 'formation':
    case 'aftershock':
    case 'bonus':
      return beat.points;
    case 'resonance':
      return beat.points + beat.road;
    default:
      return 0n;
  }
}

export function totalOf(beats: readonly Beat[]): bigint {
  return beats.reduce((sum, beat) => sum + pointsOf(beat), 0n);
}

export function scoresPoints(beat: Beat): beat is ScoreBeat {
  return pointsOf(beat) !== 0n;
}

/**
 * Whether an action would score: a mill, or points with no line of their own (The Broken Circle paying
 * for a mill a slide breaks). A mill an Omen silences, scoring nothing, is not counted.
 */
export function paysPoints(score: ActionScore | null | undefined): score is ActionScore {
  return !!score && (score.mills.length > 0 || toBig(score.exact || score.points) > 0n);
}

/** Whether an action is kept for the reckoning sheet: it scored, an Omen silenced it, or it was a discard or woke The Phoenix. */
export function recordsReckoning(result: ActionResult, beats: readonly Beat[]): boolean {
  return !!result.score && beats.length > 0 && (paysPoints(result.score) || beats.some((beat) => beat.kind === 'silent') || !!result.discard || !!result.circlet || !!result.compass || !!result.motion?.compass || !!result.phoenix);
}

function touchOf(part: StonePart): Touch {
  const mark = part.notes.find((note) => (
    note.includes('×') || note.startsWith('Mirrors') || note === 'Ember again' || note === 'Scores again' || note === 'Echo'
  )) ?? null;
  return {
    stoneId: part.stoneId,
    position: part.position,
    amount: toBig(part.exact ?? part.amount),
    count: 1,
    mark,
    royal: part.notes.some((note) => note.startsWith('Royal')),
    color: part.color,
    quiet: part.notes.includes('Dormant') || part.notes.some((note) => note.startsWith('Nature inactive')),
    notes: part.notes.slice(),
    ...(part.scales ? { scales: part.scales } : {}),
    ...(part.relicAdds ? { relicAdds: part.relicAdds } : {}),
  };
}

/** Unwind only factors the scorer applied to this activation. Repeats, suppressed
 * effects and additive notes can also contain a ×, so never parse the prose. */
export function stoneSteps(touch: Touch, limit = Infinity) {
  const steps: { label: string; factor: bigint; before: bigint; value: bigint }[] = [];
  if (!touch.scales || touch.count !== 1 || !touch.amount) return steps;
  let value = touch.amount;
  for (const scale of [...touch.scales].reverse()) {
    const factor = BigInt(scale.factor);
    if (factor < 2n || value % factor) return [];
    const before = value / factor;
    steps.push({ label: scale.label, factor, before, value });
    value = before;
  }
  // Bound pauses across long actions. Earlier effects are included in the
  // opening figure. The sheet always requests every step.
  return steps.slice(0, Math.max(0, limit)).reverse();
}

/** A winning line ends the Measure. Fold routine side effects into its receipt,
 * keeping every original beat for the detailed reckoning and any rank-up on stage. */
export function winReceipt(beats: readonly Beat[]) {
  const folded = new Set<Beat>();
  const details: string[] = [];
  for (const beat of beats) {
    switch (beat.kind) {
      case 'auspice':
        // A Seed is already included in growth. Keep scoring and action boons distinct.
        if (!beat.boons.every(b => b.growth > 0 && b.factor === 1 && !b.actions && !b.money)
          || !beats.some(b => b.kind === 'growth' && b.stones.length)) continue;
        break;
      case 'growth':
        if (beat.investmentPaid) continue;
        const king = beat.stones.flatMap(stone => stone.sources)
          .filter(source => source.label === RELIC_DEFS['the-red-king'].name)
          .reduce((sum, gain) => sum + gain.amount, 0);
        if (king) details.push(`Red King +${king} base value`);
        const ghosts = beat.stones.filter(s => s.temporary).length;
        const stones = beat.stones.length - ghosts;
        if (stones) details.push(stones === 1 ? '1 stone grew' : `${stones} stones grew`);
        if (ghosts) details.push(ghosts === 1 ? '1 ghost grew' : `${ghosts} ghosts grew`);
        if (beat.relicGains?.length) details.push(beat.relicGains.length === 1 ? '1 relic grew' : `${beat.relicGains.length} relics grew`);
        break;
      case 'money':
        if (beat.shownInOffer) continue;
        details.push(`+$${beat.total}`);
        break;
      case 'fate':
        if (beat.fadedGhosts?.length) details.push(beat.fadedGhosts.length === 1 ? '1 ghost shattered' : `${beat.fadedGhosts.length} ghosts shattered`);
        for (const fate of ['spent', 'absorbed', 'shattered', 'spared', 'returned'] as const) {
          if (beat[fate].length) details.push(`${beat[fate].length} ${fate === 'shattered' ? (beat.relics.includes('black-testament') ? 'shattered until next Measure' : 'shattered permanently') : fate}`);
        }
        break;
      case 'geodes':
        details.push(beat.opened.length === 1 ? '1 Geode opened' : `${beat.opened.length} Geodes opened`);
        break;
      case 'vanished':
        details.push(beat.positions.length === 1 ? '1 point vanished' : `${beat.positions.length} points vanished`);
        break;
      case 'mastery':
        if (beat.granted.length || beat.practice.some(gain => gain.to > gain.from)) continue;
        details.push(`+${beat.practice.reduce((sum, gain) => sum + gain.earned, 0)} practice`);
        break;
      default: continue;
    }
    folded.add(beat);
  }
  return { folded, details: details.join(' · ') };
}

/**
 * A long run of activations, gathered to one touch per stone in the order they first played.
 * Totals are kept exactly; only the number of separate floats shrinks.
 */
export function gather(touches: readonly Touch[], limit: number): Touch[] {
  if (touches.length <= limit) return touches.slice();
  const byStone = new Map<string, Touch>();
  for (const touch of touches) {
    const held = byStone.get(touch.stoneId);
    if (!held) {
      byStone.set(touch.stoneId, { ...touch, notes: touch.notes.slice() });
      continue;
    }
    held.amount += touch.amount;
    held.count += touch.count;
    held.royal ||= touch.royal;
    held.quiet &&= touch.quiet;
  }
  return [...byStone.values()].map((touch) => (touch.count > 1 ? { ...touch, mark: `${touch.count} plays` } : touch));
}

function positionOf(board: readonly (Stone | null)[], id: string): number | null {
  const index = board.findIndex((stone) => stone?.id === id);
  return index >= 0 ? index : null;
}

function findStone(state: ActionResult['state'], id: string): Stone | null {
  for (const stone of state.board) if (stone?.id === id) return stone;
  for (const list of [state.hand, state.bag, state.discard, state.ashes]) {
    const found = list.find((stone) => stone.id === id);
    if (found) return found;
  }
  return null;
}

export const STONE_SCORE = 'Stone Score';

function formationName(formation: FormationId, count: number): { name: string; shout: string } {
  // The board award has its own beat. This step shows only the line's points.
  if (!isDirectFormation(formation)) return { name: STONE_SCORE, shout: STONE_SCORE.toUpperCase() };
  if (formation === 'double') return { name: simultaneousName(count), shout: simultaneousShout(count) };
  return { name: FORMATION_DEFS[formation].name, shout: FORMATION_DEFS[formation].shout };
}

/** A single action can close a new line and restore another. Label each line on the sheet. */
export function millHeading(beat: MillBeat): string {
  return beat.formation === 'double' && beat.reformed ? `${beat.name} · Restored` : beat.name;
}

/**
 * Every beat of one resolved action, in the order the rules settled it: the mills stone by stone,
 * Spectrum, Reflection and Perfect Ring, resonance (with The Long Road), Mesmer's Harmonica, the independent bonuses
 * and the instrument, then what was changed for good: growth, mastery, the purse, stones spent or
 * spared, the Measure's challenge, and actions given back.
 */
export function reckon(result: ActionResult): Beat[] {
  const score = result.score;
  const beats: Beat[] = [];
  const before = result.snapshot?.board ?? result.state.board;
  if (score?.boons?.length) beats.push({ kind: 'auspice', boons: score.boons.map((boon) => ({ ...boon, mills: boon.mills.slice() })), relics: [] });
  // Every formation the action completed earned practice, so its gain says the level it was played at.
  const forgotten = suppressionFor(result.state.challenge?.measure ?? null).formations;
  const levelOf = (id: FormationId): number | null => {
    const from = result.practice?.find((gain) => gain.id === id)?.from;
    return from == null ? null : forgotten ? 1 : from;
  };
  if (score && (score.mills.length || score.farewell?.length)) {
    // A Double or Triple Mill is named for the mills formed together; a crooked one beside them is not one.
    const count = score.mills.filter((mill) => !mill.crooked).length;
    const readMill = (mill: ActionScore['mills'][number], replay?: 'three-principles' | 'the-opposition' | 'the-silver-diptych' | 'the-first-stone' | 'weavers-shuttle' | 'ariadnes-spool' | 'eurydices-farewell' | 'the-sacrificial-altar') => {
      const names = formationName(mill.formation, count);
      const bonusIndex = mill.flats.findIndex(flat => !flat.relic && flat.label === names.name);
      const bonus = mill.flats[bonusIndex];
      const touches = mill.parts.map(touchOf);
      const stones = touches.reduce((sum, touch) => sum + touch.amount, 0n);
      const flats = mill.flats.reduce((sum, flat) => sum + toBig(flat.exact ?? flat.amount), 0n);
      const relics = new Set<RelicId>();
      for (const flat of mill.flats) if (flat.relic) relics.add(flat.relic);
      for (const mult of mill.multipliers) if (mult.relic) relics.add(mult.relic);
      if (mill.boost) relics.add(mill.boost.relic);
      if (replay) relics.add(replay);
      beats.push({
        kind: 'mill',
        millId: mill.millId,
        color: mill.color,
        formation: mill.formation,
        name: replay ? RELIC_DEFS[replay].name : names.name,
        shout: replay === 'three-principles' ? 'THREE PRINCIPLES' : replay ? RELIC_DEFS[replay].name.toUpperCase() : names.shout,
        touches,
        flats: mill.flats.slice(),
        multipliers: mill.multipliers.slice(),
        factor: mill.factor,
        penalties: mill.penalties?.slice() ?? [],
        boost: mill.boost ? { ...mill.boost } : null,
        mastery: isDirectFormation(mill.formation) ? levelOf(mill.formation) : null,
        bonus: bonus?.exact ?? bonus?.amount ?? 0,
        ...(bonus && { bonusIndex }),
        breakthrough: mill.multipliers.find((mult) => mult.breakthrough)?.factor ?? 1,
        raw: stones + flats,
        points: toBig(mill.exact ?? mill.total),
        hits: mill.hits.slice(),
        reformed: mill.reformed,
        instrument: mill.flats.some((flat) => INSTRUMENT_FLATS.has(flat.label)),
        joins: mill.joins?.slice() ?? [],
        leaves: mill.leaves?.slice() ?? [],
        relics: [...relics],
      });
    };
    for (const mill of score.mills) readMill(mill, score.altarReplay ? 'the-sacrificial-altar' : undefined);

    for (const award of score.achievements) {
      beats.push({
        kind: 'formation',
        id: award.id,
        name: FORMATION_DEFS[award.id].name,
        ring: award.ring ?? null,
        mills: award.mills?.slice() ?? [],
        points: toBig(award.exact ?? award.points),
        base: toBig(award.baseExact ?? award.base ?? award.exact ?? award.points),
        breakthrough: award.breakthrough ?? 1,
        mastery: levelOf(award.id),
        // Crown of Rings multiplies a Perfect Ring's award and nothing else: it lights with the ring.
        relics: [
          ...(score.relics.includes('the-rosetta-stone') ? ['the-rosetta-stone' as const] : []),
          ...(award.id === 'perfect-ring' && score.relics.includes('crown-of-rings') ? ['crown-of-rings' as const] : []),
          ...(award.id === 'reflection' && award.mixed ? ['the-dichroscope' as const] : []),
        ],
      });
    }

    for (const mill of score.principles ?? []) readMill(mill, 'three-principles');
    for (const mill of score.opposition ?? []) readMill(mill, 'the-opposition');
    for (const mill of score.diptych ?? []) readMill(mill, 'the-silver-diptych');
    for (const mill of score.firstStone ?? []) readMill(mill, 'the-first-stone');
    for (const mill of score.shuttle ?? []) readMill(mill, 'weavers-shuttle');
    for (const mill of score.spool ?? []) readMill(mill, 'ariadnes-spool');
    for (const mill of score.farewell ?? []) readMill(mill, 'eurydices-farewell');

    const resonant = RESONANCE_RELICS.filter((id) => score.relics.includes(id));
    const order = [...score.resonance].sort((a, b) => a.distance - b.distance || a.millId - b.millId);
    for (const award of order) {
      // Different arms can win different recipients. A Bell bypasses the
      // graph and never inherits its multipliers or retention bonuses.
      const source = score.mills.find(mill => mill.millId === award.sourceId);
      const pulse = award.bell ? [] : resonant.slice();
      if (!award.bell && source) {
        if (source.reformed && score.relics.includes('ouroboric-echo')) pulse.push('ouroboric-echo');
        if (monochordApplies(source) && score.relics.includes('harmonic-crown')) pulse.push('harmonic-crown');
      }
      beats.push({
        kind: 'resonance',
        millId: award.millId,
        sourceId: award.sourceId,
        path: award.path.slice(),
        color: award.color,
        distance: award.distance,
        ...(award.aqueduct ? { aqueduct: true } : {}),
        retention: award.retention,
        position: award.position,
        points: toBig(award.exact ?? award.points),
        road: BigInt(award.roadExact ?? award.road),
        rising: award.retention > 100,
        relics: [
          ...pulse,
          ...(award.thread ? ['the-invisible-thread' as const] : []),
          ...(award.road > 0 ? ['the-long-road' as const] : []),
          ...(award.half ? [award.half] : []),
        ],
      });
    }

    const aftershock = toBig(score.aftershockExact ?? score.aftershock);
    if (aftershock > 0n && order.length > 0) {
      const farthest = order.reduce((best, award) => (
        award.distance > best.distance || (award.distance === best.distance && award.millId < best.millId) ? award : best
      ));
      beats.push({ kind: 'aftershock', millId: farthest.millId, color: farthest.color, points: aftershock, relics: ['aftershock'] });
    }

    let pageIndex = 0;
    for (const bonus of score.bonuses) {
      // The final multiplier is shown after the device has contributed.
      if (bonus.relic === 'equilibrium') continue;
      const returning = bonus.label === RELIC_DEFS['the-returning-note'].name ? score.returning : null;
      beats.push({
        kind: 'bonus',
        label: bonus.label,
        ...(bonus.relic === 'shopkeepers-ledger' ? { page: score.ledger?.closed[pageIndex++] } : {}),
        points: toBig(bonus.exact ?? bonus.amount),
        count: 1,
        position: returning?.position ?? null,
        ...(returning ? { returningBase: toBig(returning.exact ?? returning.amount) } : {}),
        relics: bonus.relic ? [bonus.relic] : [],
      });
    }
    if (score.instrument.bonus > 0) {
      beats.push({ kind: 'instrument', label: score.instrument.label, mills: score.instrument.mills.slice(), points: toBig(score.instrument.exact ?? score.instrument.bonus), relics: [] });
    }
  }

  if (score?.aftermath.equilibriumActive) beats.push({ kind: 'equilibrium', relics: ['equilibrium'] });
  if (score?.mills.length || score?.farewell?.length) {
    const bonus = score.bonuses.find(entry => entry.relic === 'equilibrium');
    if (bonus) beats.push({ kind: 'bonus', label: bonus.label, points: toBig(bonus.exact ?? bonus.amount), count: 1, position: null, relics: ['equilibrium'] });
  }

  if (score && (score.mills.length || score.farewell?.length || score.aftermath.amber.length)) {
    // Growth the rules apply after the snapshot: the Pearl, Infusion, Amber, Jasper, the Crucible.
    const grown = new Map<string, Growth>();
    const sources = [
      // Unlabelled growth is the Growth inscription's; "Pearl" (code: ruby) is the stone's own nature.
      ...score.rubyGains.map((gain) => ({ ...gain, label: gain.label ?? STONE_DEFS.ruby.name })),
      ...(score.forge ?? []).map(gain => ({ ...gain, label: 'The Forge' })),
      ...(score.orchardGains ?? []).map((gain) => ({ ...gain, label: 'The Orchard' })),
      ...score.infusionGains.map((gain) => ({ ...gain, label: 'Infusion' })),
      ...score.aftermath.amber.map((gain) => ({ ...gain, label: 'Amber' })),
      ...score.aftermath.jasper.map((gain) => ({ ...gain, label: 'Jasper' })),
      ...score.aftermath.crucible.map((gain) => ({ ...gain, label: 'Crucible' })),
    ];
    // Investments multiply the value after the Forge and every other change.
    if (result.investmentPaid) sources.sort((a, b) => Number(a.label === 'Malachite') - Number(b.label === 'Malachite'));
    for (const gain of sources) {
      if (!gain.amount || (score.shattered?.includes(gain.stoneId) && !score.relics.includes('black-testament'))) continue;
      let entry = grown.get(gain.stoneId);
      if (!entry) {
        const position = positionOf(before, gain.stoneId);
        const temporary = position != null && before[position]?.spectral;
        // A ghost that fades or shatters this action never uses the new base.
        if (temporary && !result.state.board.some(s => s?.id === gain.stoneId)) continue;
        const was = position != null ? before[position]?.baseValue ?? 0 : findStone(result.state, gain.stoneId)?.baseValue ?? 0;
        entry = { stoneId: gain.stoneId, position, before: was, after: was, sources: [], ...(temporary ? { temporary } : {}) };
        grown.set(gain.stoneId, entry);
      }
      entry.after += gain.amount;
      const same = entry.sources.find((source) => source.label === gain.label);
      if (same) same.amount += gain.amount;
      else entry.sources.push({ label: gain.label, amount: gain.amount });
    }
    // Bloodline reaches the hand and The Split Pearl can reach the bag.
    // Off-board values are read after growth, but the drawer shows the snapshot's slots.
    for (const entry of grown.values()) {
      if (entry.position == null) {
        entry.after = entry.before;
        const slot = positionOf(result.snapshot?.hand ?? result.state.hand, entry.stoneId);
        if (slot != null) entry.slot = slot;
        entry.before = entry.after - entry.sources.reduce((sum, source) => sum + source.amount, 0);
      }
    }
    const relicGains = score.mills.length || score.farewell?.length ? result.relicGrowth ?? [] : [];
    if (grown.size > 0 || relicGains.length > 0 || result.investmentPaid) {
      const growth = growthBeat([...grown.values()], [], relicGains);
      if (result.investmentPaid) growth.investmentPaid = result.investmentPaid;
      beats.push(growth);
    }
  }

  if (score && (score.mills.length || score.farewell?.length)) {
    if (score.money.length > 0) {
      const relics = [...new Set(score.money.map((gain) => gain.relic).filter((id): id is RelicId => !!id))];
      beats.push({
        kind: 'money',
        shownInOffer: !!(result.investment || result.investmentPaid),
        gains: score.money.map((gain) => ({
          source: gain.source,
          amount: gain.amount,
          position: gain.position ?? (gain.stoneId ? positionOf(before, gain.stoneId) : null),
          ...(gain.relic ? { relic: gain.relic } : {}),
        })),
        total: score.money.reduce((sum, gain) => sum + gain.amount, 0),
        relics,
      });
    }

    if (score.removed.length || score.spared.length || score.returned.length || score.fadedGhosts?.length) {
      const place = (id: string): Place => ({ stoneId: id, position: positionOf(before, id) });
      const shattered = new Set(score.shattered ?? []);
      const absorbed = new Set((score.absorbed ?? []).filter((id) => !shattered.has(id)));
      const gone = (ids: Set<string>) => score.removed.filter((id) => ids.has(id)).map(place);
      beats.push({
        kind: 'fate',
        spent: score.removed.filter((id) => !absorbed.has(id) && !shattered.has(id)).map(place),
        absorbed: gone(absorbed),
        shattered: gone(shattered),
        ...(score.fadedGhosts?.length ? { fadedGhosts: score.fadedGhosts.map(place) } : {}),
        spared: score.spared.map(place),
        returned: score.returned.map(place),
        relics: [
          ...(score.returned.length ? ['second-life' as const] : []),
          ...(score.relics.includes('black-testament') ? ['black-testament' as const] : []),
        ],
      });
    }

    // A relic that shaped the stones themselves (The Unremarkable, Hall of Mirrors, The Prodigy…)
    // has no beat of its own: it lights with the first line it changed.
    const shown = new Set(beats.flatMap((beat) => beat.relics));
    const rest = score.relics.filter((id) => id !== 'first-figure' && !shown.has(id));
    const first = beats.find((beat): beat is MillBeat => beat.kind === 'mill');
    if (first && rest.length) first.relics = [...first.relics, ...rest];
  }

  // A score with no line of its own (The Broken Circle paying for a mill it breaks) is its bonuses alone.
  if (score && !score.farewell?.length && score.mills.length === 0) {
    for (const bonus of score.bonuses) {
      beats.push({ kind: 'bonus', label: bonus.label, points: toBig(bonus.exact ?? bonus.amount), count: 1, position: null, relics: bonus.relic ? [bonus.relic] : [] });
    }
    // What it grew for good (The Survivor, The Patient Purse); a discard says its own, in its order.
    if (result.relicGrowth?.length && !result.discard) beats.push(growthBeat([], [], result.relicGrowth));
  }
  if (score?.suppressed.length) beats.push({ kind: 'silent', lines: score.suppressed.slice(), relics: [] });
  if (result.geodes?.length) {
    const hammered = result.geodes.some(geode => geode.amount === GEODE.hammered.growth);
    beats.push({ kind: 'geodes', opened: result.geodes.slice(), relics: [
      ...(hammered ? ['the-assayers-hammer' as const] : []),
      ...(result.geodes.some(g => g.gift) ? ['divining-rod' as const] : []),
    ] });
  }
  if (result.opened?.length) beats.push({ kind: 'seals', opened: result.opened.slice(), relics: [] });
  if (result.cracked?.length) beats.push({ kind: 'cracked', positions: result.cracked.slice(), relics: [] });
  if (result.vanished?.length) beats.push({ kind: 'vanished', positions: result.vanished.slice(), relics: [] });
  if (result.refunded) beats.push({ kind: 'action', source: 'automaton', count: 1, relics: [] });
  if (result.accompanied) beats.push({ kind: 'action', source: 'accompanist', count: 3 * Math.max(1, copies(result.state.relics, 'the-accompanist')), relics: ['the-accompanist'] });
  for (const { relic, count } of result.extraActions ?? []) {
    beats.push({ kind: 'action', source: 'relic', count, relics: [relic] });
  }
  if (result.discard) beats.push(...discardBeats(result));
  for (const discard of result.additionalDiscards ?? []) {
    beats.push(...discardBeats({ ...result, discard, relicGrowth: undefined }));
  }
  if (result.circlet) {
    const { color, drawn } = result.circlet;
    const message = drawn ? 'Drew an extra ' + color + ' stone' : 'No ' + color + ' stone left in the bag';
    beats.push({ kind: 'circlet', drawn, message, relics: ['the-circlet'] });
  }
  if (result.compass) {
    const { color, drawn } = result.compass;
    const message = drawn ? 'Drew a ' + color + ' stone to place for free' : 'No ' + color + ' stone left in the bag';
    beats.push({ kind: 'compass', drawn, message, relics: ['the-compass'] });
  }
  if (result.motion?.compass) {
    beats.push({ kind: 'compass', drawn: false, message: 'Placed the drawn stone for free', relics: ['the-compass'] });
  }
  if (result.phoenix) {
    beats.push({ kind: 'phoenix', returned: result.phoenix.returned.slice(), amount: result.phoenix.amount, relics: ['the-phoenix'] });
  }
  // Last, once the action has resolved: what it taught.
  if (result.practice?.length || result.granted?.length) {
    const granted = result.granted?.map((entry) => ({ ...entry })) ?? [];
    beats.push({
      kind: 'mastery',
      practice: result.practice?.map((gain) => ({ ...gain })) ?? [],
      granted,
      relics: [...new Set(granted.map((entry) => entry.relic)), ...(score?.firstFigure ? ['first-figure' as const] : [])],
    });
  }
  return beats;
}

/** One growth beat: the stones that grew, the relics that grew them, and the relics that grew themselves. */
function growthBeat(stones: Growth[], relics: RelicId[], relicGains: readonly RelicGain[]): GrowthBeat {
  return {
    kind: 'growth',
    stones,
    relics: [...new Set([...relics, ...relicGains.map((gain) => gain.relic)])],
    ...(relicGains.length ? { relicGains: relicGains.map((gain) => ({ ...gain })) } : {}),
  };
}

/**
 * A discard's beats, in the order it resolved: its cost, the discarded stone's relics, the drawn
 * stone's relics, then actions given back. The Phoenix follows, from `reckon`. A plain discard has
 * none. The drawn stone is named only by its slot: the beats never say what was drawn.
 */
function discardBeats(result: ActionResult): Beat[] {
  const outcome = result.discard;
  if (!outcome) return [];
  const beats: Beat[] = [];
  if (outcome.relics.includes('the-wastebasket')) beats.push({ kind: 'free', relics: ['the-wastebasket'] });
  if (outcome.money.length) {
    beats.push({
      kind: 'money',
      gains: outcome.money.map((gain) => ({ source: gain.source, amount: gain.amount, position: null, ...(gain.relic ? { relic: gain.relic } : {}) })),
      total: outcome.money.reduce((sum, gain) => sum + gain.amount, 0),
      relics: [...new Set(outcome.money.map((gain) => gain.relic).filter((id): id is RelicId => !!id))],
    });
  }
  if (outcome.dye) beats.push({ kind: 'painted', stoneId: outcome.replacementId, dye: outcome.dye, relics: ['painter'] });
  // The relics the discard grew (The Scavenger, The Patient Purse), with the drawn stone's growth.
  const relicGains = result.relicGrowth ?? [];
  const source = (gain: { label?: string; amount: number }) => ({ label: gain.label ?? 'Growth', amount: gain.amount });
  const pressed = outcome.growth.filter((gain) => gain.stoneId === outcome.stoneId);
  const pressedBy = pressed.reduce((sum, gain) => sum + gain.amount, 0);
  if (pressed.length && !outcome.pelican) beats.push(growthBeat([{
    stoneId: outcome.stoneId, slot: outcome.slot, position: null, before: outcome.base, after: outcome.base + pressedBy,
    sources: pressed.map(source),
  }], ['pressed-flower'], []));
  const drew = outcome.growth.filter((gain) => gain.stoneId !== outcome.stoneId);
  if (drew.length) {
    const drawn = findStone(result.state, outcome.replacementId);
    const after = drawn?.baseValue ?? 0;
    const amount = drew.reduce((sum, gain) => sum + gain.amount, 0);
    beats.push(growthBeat([{
      stoneId: outcome.replacementId,
      position: null,
      slot: outcome.slot,
      before: after - amount,
      after,
      sources: drew.map(source),
    }], drew.map(gain => gain.label === RELIC_DEFS.foundling.name ? 'foundling' : 'the-inkwell'), relicGains));
  } else if (relicGains.length) beats.push(growthBeat([], [], relicGains));
  if (outcome.pelican) {
    const { before, after } = outcome.pelican;
    const slot = result.snapshot?.hand.findIndex(stone => stone.id === outcome.stoneId) ?? -1;
    if (slot >= 0) beats.push(growthBeat([{
      stoneId: outcome.stoneId, slot, position: null, before, after,
      sources: [...pressed.map(source), { label: RELIC_DEFS['the-pelican'].name, amount: after - before - pressedBy }],
    }], [...(pressed.length ? ['pressed-flower' as const] : []), 'the-pelican'], []));
  }
  if (outcome.wild) beats.push({ kind: 'brushed', stoneId: outcome.replacementId, slot: outcome.slot, relics: ['the-limners-brush'] });
  if (outcome.refund > 0) beats.push({ kind: 'action', source: 'kaleidoscope', count: outcome.refund, relics: ['the-kaleidoscope'] });
  return beats;
}

/**
 * The level a formation's practice now counts toward: the one after the level it holds once the
 * action has resolved. A relic's grant comes after the practice and keeps it, so a Bridge The Keystone
 * raised from I to II counts its practice toward III.
 */
export function practiceToward(beat: MasteryBeat, gain: PracticeGain): number {
  return beat.granted.reduce((level, grant) => (grant.id === gain.id ? Math.max(level, grant.to) : level), gain.to) + 1;
}

/** The last action that scored, kept for the reckoning sheet. */
export interface Reckoned {
  beats: Beat[];
  /** The board as the action left it, before growth: the stones as they scored. */
  board: (Stone | null)[];
  /** How The Firmament's rings stood as the action scored. Absent on other boards, and in older records. */
  turns?: readonly number[];
  /** Score before and after, exact. */
  before: string;
  after: string;
  total: string;
  round: number;
  /** The action's number in this Attempt. */
  action: number;
  motion: Motion;
  mastery: FormationLevels;
}

/**
 * One step of a line's multipliers as the table plays them: the subtotal, each factor in the order the
 * rules applied it, the percentage, the Omen's halving. Every value is the exact figure the rules reached
 * at that point, so 60 → ×2 → 120 → ×3 → 360 is the arithmetic itself, never an illustration of it.
 */
export interface CascadeStep {
  kind: 'subtotal' | 'factor' | 'percent' | 'penalty';
  /** "Crown", "Lamp", "The Chromatic Funeral". Empty for the subtotal. */
  label: string;
  /** "×2", "×2 ×2" for two Crowns in a row, "+30%", "×½". */
  mark: string;
  /** The whole factor of this step: 4 for two Crowns, 1.3 for +30%, 0.5 for a halving. */
  factor: number;
  value: bigint;
  relic: RelicId | null;
  /** The formation's own breakthrough: a beat of its own, never merged with another factor. */
  breakthrough?: boolean;
}

function floorDiv(value: bigint, by: bigint): bigint {
  const q = value / by;
  return value < 0n && q * by !== value ? q - 1n : q;
}

function halve(value: bigint): bigint {
  return value >= 0n ? value / 2n : -((-value + 1n) / 2n);
}

/** A multiplier's name without its factor: "Crown ×2" is "Crown". */
export function bareLabel(label: string): string {
  return label.replace(/\s*×\s*[\d½]+$/, '').trim();
}

/**
 * The steps of a line's multipliers, in the order the scorer applied them (`evaluateTransition`:
 * stones and flats, then every whole-mill multiplier, then the percentage rounded down, then the
 * Omen's halvings). Factors of one (a Cardano's Dice's miss) are left out: they change nothing. Repeats of the
 * same multiplier side by side are one step. The last value is always the line's own total; if it ever
 * were not, the cascade is given up for the plain figure rather than show a sum that did not happen.
 */
export function cascadeOf(beat: MillBeat): CascadeStep[] {
  const steps: CascadeStep[] = [{ kind: 'subtotal', label: '', mark: '', factor: 1, value: beat.raw, relic: null }];
  let value = beat.raw;
  for (const mult of beat.multipliers) {
    if (mult.factor === 1) continue;
    value *= BigInt(mult.factor);
    const label = bareLabel(mult.label);
    const last = steps[steps.length - 1];
    if (mult.breakthrough) {
      steps.push({ kind: 'factor', label, mark: `×${mult.factor}`, factor: mult.factor, value, relic: null, breakthrough: true });
      continue;
    }
    if (last.kind === 'factor' && last.label === label && !last.breakthrough) {
      last.mark += ` ×${mult.factor}`;
      last.factor *= mult.factor;
      last.value = value;
      continue;
    }
    steps.push({ kind: 'factor', label, mark: `×${mult.factor}`, factor: mult.factor, value, relic: mult.relic ?? null });
  }
  if (beat.boost) {
    value = floorDiv(value * BigInt(100 + beat.boost.percent), 100n);
    steps.push({ kind: 'percent', label: beat.boost.label.replace(/^The /, ''), mark: `+${beat.boost.percent}%`, factor: (100 + beat.boost.percent) / 100, value, relic: beat.boost.relic });
  }
  for (const penalty of beat.penalties) {
    if (!penalty.includes('½')) return [{ kind: 'subtotal', label: '', mark: '', factor: 1, value: beat.points, relic: null }];
    value = halve(value);
    const label = bareLabel(penalty);
    // Two relics halve the lines they add. Every other penalty is an Omen's.
    const relic = (['the-crooked-rule', 'the-empty-seat'] as const).find(id => RELIC_DEFS[id].name === label) ?? null;
    steps.push({ kind: 'penalty', label, mark: '×½', factor: 0.5, value, relic });
  }
  if (value !== beat.points) return [{ kind: 'subtotal', label: '', mark: '', factor: 1, value: beat.points, relic: null }];
  return steps;
}

/** The whole factor a line's cascade carried: 6 for ×2 then ×3. One when it had none. */
export function cascadeFactor(steps: readonly CascadeStep[]): number {
  return steps.reduce((product, step) => product * (step.kind === 'subtotal' ? 1 : step.factor), 1);
}

/**
 * A line's flat bonuses, gathered for the table: the largest two by name, the rest as one figure.
 * The reckoning sheet keeps every one of them.
 */
export function flatsGist(flats: readonly FlatBonus[], keep = 2): { shown: FlatBonus[]; rest: number; restCount: number } {
  const visible = flats.filter((flat) => flat.label !== 'Movement' && flat.amount !== 0);
  if (visible.length <= keep + 1) return { shown: visible.slice(), rest: 0, restCount: 0 };
  const ranked = visible.slice().sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
  const shown = ranked.slice(0, keep);
  const others = ranked.slice(keep);
  return { shown, rest: others.reduce((sum, flat) => sum + flat.amount, 0), restCount: others.length };
}

/** Activations across the whole action: how long the sequence would be played one by one. */
export function lengthOf(beats: readonly Beat[]): number {
  let n = 0;
  for (const beat of beats) n += beat.kind === 'mill' ? beat.touches.length + 1 : 1;
  return n;
}
