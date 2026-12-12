import { boardOf, type BoardGeometry } from './boards';
import { ORDINARY_COLORS, alternationColor } from './color';
import { COMBINED_OMENS, OMEN_DEFS, OMEN_POOLS, PALE_TYPES, suppressionOf } from './omens';
import { nextInt, nextRng, shuffle } from './rng';
import { linksStanding } from './scoring';
import type {
  ActionScore,
  AfflictionKind,
  BoardId,
  ChallengeReport,
  ChallengeState,
  ColorPoint,
  IntrinsicId,
  MeasureChallenge,
  OmenId,
  OmenTier,
  OrdinaryColor,
  Rng,
  SealKind,
  SealPoint,
  Severity,
  Stone,
  Suppression,
} from './types';

/**
 * Omens and Afflictions, as rules.
 *
 * Every challenge is drawn from its own seeded stream, derived from the Attempt's seed and the
 * Measure's number alone. Nothing the practitioner does, buys, previews or inspects can change
 * which Omen falls where or which points an Affliction touches, and nothing here reads the
 * practitioner's collection, relics, engravings or scores.
 *
 * The physical part of a challenge is a temporary overlay on the board: the board's own geometry,
 * ids and engravings are never changed, and the overlay is replaced when the next Measure begins.
 */

/** One Measure's place in the Affliction schedule. */
export interface AfflictionStep {
  severity: Exclude<Severity, 'endless'>;
  /** The only kinds it may draw. Left out, it draws from the severity's own pool. */
  kinds?: readonly AfflictionKind[];
  /** Below 1, a seeded roll decides whether the Measure carries it at all. Left out, it always does. */
  chance?: number;
  range?: readonly [number, number];
  pairChance?: number;
  tripleChance?: number;
}

/** Provisional values. Everything a balancing pass is likely to touch lives here. */
export const CHALLENGE_CONFIG = {
  // Physical Omens supply their own marks instead of drawing a second overlay.
  afflictions: {
    // With the extra unit below: two points on the 16-point Ascetic, three on Classic.
    2: { severity: 'minor', kinds: ['sealed'], range: [0.06, 0.12] },
    3: { severity: 'minor', kinds: ['binding', 'severance', 'stained'], range: [0.08, 0.12] },
    4: { severity: 'moderate', range: [0.12, 0.18], pairChance: 0.55 },
    5: { severity: 'moderate', range: [0.15, 0.20], pairChance: 1 },
    6: { severity: 'moderate', range: [0.15, 0.20], pairChance: 0.65 },
    7: { severity: 'severe', range: [0.20, 0.25], pairChance: 1 },
    8: { severity: 'final', range: [0.25, 0.30], pairChance: 1, tripleChance: 0.5 },
    9: { severity: 'final', range: [0.25, 0.35], pairChance: 1, tripleChance: 0.75 },
  } as Partial<Record<number, AfflictionStep>>,
  /** Share of the board's points each severity touches, low to high. */
  budgets: {
    minor: [0.05, 0.1],
    moderate: [0.1, 0.15],
    severe: [0.15, 0.2],
    final: [0.2, 0.3],
  } as Record<'minor' | 'moderate' | 'severe' | 'final', readonly [number, number]>,
  /** Beyond the Ninth, physical challenges grow with the Measure. */
  endless: [
    { from: 10, range: [0.15, 0.2] },
    { from: 16, range: [0.2, 0.25] },
    { from: 22, range: [0.25, 0.3] },
    { from: 28, range: [0.3, 0.35] },
  ] as { from: number; range: readonly [number, number] }[],
  /** Chance a physical challenge pairs two compatible Affliction kinds under one budget. */
  pairChance: { minor: 0, moderate: 0.3, severe: 0.6, final: 0.6, endless: 0.7 } as Record<Severity, number>,
  /** Lines that must stay usable from the first action, as a share of the board's lines. */
  minUsable: { minor: 0.6, moderate: 0.5, severe: 0.4, final: 0.3, endless: 0.25 } as Record<Severity, number>,
  /** Open points that must stay joined in one movement region. */
  minRegion: 0.5,
  retries: 40,
  rewards: {
    lesser: 3,
    greater: 5,
    endless: 5,
    /** Beyond the Ninth, $1 more for every this many Measures past the Twelfth. */
    endlessStep: 9,
    greaterRelics: 1,
    endlessRelics: 1,
  },
  /**
   * From Measure II on, every Affliction budget carries this many more units at both ends of its range,
   * and a physical Omen this many more points (a Severance about as many connections). Measure I stays clear.
   */
  extraUnits: 1,
  extraFrom: 2,
  /** Two Omens at once from this Measure on. Held back until single Omens have been played enough. */
  combinedFrom: null as number | null,
  /**
   * The first Measure each kind can appear on. Beyond the Ninth every kind can. Kinds left out are
   * as old as the schedule itself.
   */
  introduced: { stained: 3, locked: 4, discord: 5, alternating: 7 } as Partial<Record<AfflictionKind, number>>,
  /**
   * How often each kind is drawn, against 1 for the older kinds: Stained Glass most, then Color
   * Lock, Discord and Alternation. A pair or triple weighs the product of its kinds.
   */
  weights: { stained: 0.9, locked: 0.7, discord: 0.5, alternating: 0.35 } as Partial<Record<AfflictionKind, number>>,
  /** No more than this many marks of one color on a Measure (or a third of them, on a large budget), so no color is singled out. */
  colorCap: 2,
  /** For each color, at every phase, at least this share of the open points must accept it. */
  minOpening: 0.5,
};

/* ───────────── names and rules for the reader ───────────── */

export interface AfflictionDef {
  kind: AfflictionKind;
  name: string;
  effect: string;
}

export const AFFLICTION_DEFS: Record<AfflictionKind, AfflictionDef> = {
  sealed: {
    kind: 'sealed',
    name: 'Sealed Point',
    effect: 'This point cannot be occupied, and no line through it can be completed while it is sealed. Its engravings remain and return when the Measure ends.',
  },
  severance: {
    kind: 'severance',
    name: 'Severance',
    effect: 'Stones cannot slide along this connection. Placing is unaffected, and a line through it still scores.',
  },
  dormant: {
    kind: 'dormant',
    name: 'Dormancy',
    effect: 'A stone here can complete a mill but contributes nothing itself: no points, innate ability, inscription, engraving, multiplier, income, growth or extra activation. The rest of the mill scores as usual.',
  },
  binding: {
    kind: 'binding',
    name: 'Binding',
    effect: 'A stone placed or moved here cannot move away for the rest of the Measure. It scores as usual, and can still be destroyed.',
  },
  insulated: {
    kind: 'insulated',
    name: 'Insulation',
    effect: 'Resonance cannot pass through this point. Stones here move and score as usual.',
  },
  fracture: {
    kind: 'fracture',
    name: 'Fracture',
    effect: 'Once a stone has scored here, the point seals as soon as it is vacated, for the rest of the Measure.',
  },
  seal: {
    kind: 'seal',
    name: 'Seal',
    effect: 'Closed until its condition is met. It then opens by itself for the rest of the Measure.',
  },
  unstable: {
    kind: 'unstable',
    name: 'Instability',
    effect: 'Seals after every third action and opens again after the next three. If a stone is standing here when it would seal, it waits until the stone leaves.',
  },
  stained: {
    kind: 'stained',
    name: 'Stained Glass',
    effect: 'A stone here takes the glass\'s color while it stands here; its own color returns when it leaves. A wild stone stays wild.',
  },
  locked: {
    kind: 'locked',
    name: 'Color Lock',
    effect: 'Only a stone of the lock\'s color, or a wild stone, may enter this point, by placing or moving. A stone already here is unaffected: it scores, resonates and keeps engravings as usual.',
  },
  discord: {
    kind: 'discord',
    name: 'Discord',
    effect: 'A stone cannot enter either end of this connection while the other end holds a stone of the same ordinary color. Wild stones are exempt. Stones can still slide along it, and resonance still crosses it.',
  },
  alternating: {
    kind: 'alternating',
    name: 'Alternation',
    effect: 'Only a stone of the color the turn asks for, or a wild stone, may enter. The color turns red, blue, green after every action, discards included. A stone already here stays.',
  },
};

/** The kinds that read color. Two of them never share a Measure. */
export const COLOR_KINDS: readonly AfflictionKind[] = ['stained', 'locked', 'discord', 'alternating'];

/** Whether a kind may appear on a Measure: the four color kinds arrive one by one. */
export function introducedBy(kind: AfflictionKind, round: number): boolean {
  if (round > 9) return true;
  return round >= (CHALLENGE_CONFIG.introduced[kind] ?? 0);
}

/** The most marks of one color a Measure with `marks` glass and lock points may carry. */
export function colorCapFor(marks: number): number {
  return Math.max(CHALLENGE_CONFIG.colorCap, Math.ceil(marks / 3));
}

function weightOf(kind: AfflictionKind): number {
  return CHALLENGE_CONFIG.weights[kind] ?? 1;
}

export const AFFLICTION_KINDS = Object.keys(AFFLICTION_DEFS) as AfflictionKind[];

export interface SealDef {
  kind: SealKind;
  name: string;
  condition: string;
}

export const SEAL_DEFS: Record<SealKind, SealDef> = {
  crimson: { kind: 'crimson', name: 'Crimson Seal', condition: 'Complete a red mill.' },
  azure: { kind: 'azure', name: 'Azure Seal', condition: 'Complete a blue mill.' },
  jade: { kind: 'jade', name: 'Jade Seal', condition: 'Complete a green mill.' },
  harmonic: { kind: 'harmonic', name: 'Harmonic Seal', condition: 'Complete a Linked Mill, a Bridge, or an Exchange onto a standing mill.' },
  royal: { kind: 'royal', name: 'Royal Seal', condition: 'Complete two or more mills with one action.' },
  ancient: { kind: 'ancient', name: 'Ancient Seal', condition: 'Complete a Restoration.' },
  celestial: { kind: 'celestial', name: 'Celestial Seal', condition: 'Complete a Perfect Ring.' },
  resonant: { kind: 'resonant', name: 'Resonant Seal', condition: 'Send resonance to at least two mills with one action.' },
};

export const SEAL_KINDS = Object.keys(SEAL_DEFS) as SealKind[];

/* ───────────── seeded streams ───────────── */

/** Salts for the separate streams. Each challenge stream depends only on the seed and the Measure. */
export const STREAM = {
  schedule: 0x5c4e1,
  placement: 0x91a73,
  dynamic: 0x3d2f9,
  endless: 0x7b135,
  chance: 0x2e6b7,
} as const;

export function streamOf(seed: number, salt: number, round = 0): Rng {
  let h = (seed ^ Math.imul(salt, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = (h + Math.imul(round + 1, 0xc2b2ae35)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0x27d4eb2f) >>> 0;
  return { state: (h ^ (h >>> 16)) >>> 0 };
}

/* ───────────── where Omens fall ───────────── */

/** The Omen tier of a Measure: III, VI and IX, then every third Measure Beyond the Ninth. */
export function tierAt(round: number): OmenTier | null {
  if (round === 3) return 'lesser';
  if (round === 6) return 'greater';
  if (round === 9) return 'final';
  if (round > 9 && (round - 9) % 3 === 0) return 'final';
  return null;
}

/** The three Omens of the first nine Measures, and the nature The Pale Stone would silence. */
export function drawSchedule(seed: number): { schedule: OmenId[]; pale: IntrinsicId } {
  let rng = streamOf(seed, STREAM.schedule);
  const chosen: OmenId[] = [];
  for (const tier of ['lesser', 'greater', 'final'] as const) {
    // The pools never overlap today; the filter keeps an Omen from repeating if one day they do.
    const pool = OMEN_POOLS[tier].filter((id) => !chosen.includes(id));
    const drawn = nextInt(rng, pool.length);
    rng = drawn.rng;
    chosen.push(pool[drawn.value]);
  }
  const pale = nextInt(rng, PALE_TYPES.length);
  return { schedule: chosen, pale: PALE_TYPES[pale.value] };
}

/** Beyond the Ninth: a Final-tier Omen every third Measure, never the same one twice running. */
function endlessOmens(seed: number, schedule: readonly OmenId[], round: number, combinedFrom: number | null): OmenId[] {
  let previous: OmenId[] = [schedule[2]];
  for (let at = 12; at <= round; at += 3) {
    const rng = streamOf(seed, STREAM.endless, at);
    if (combinedFrom != null && at >= combinedFrom) {
      const pairs = COMBINED_OMENS.filter((pair) => !pair.some((id) => previous.includes(id)));
      const drawn = nextInt(rng, pairs.length);
      previous = [...pairs[drawn.value]];
    } else {
      const pool = OMEN_POOLS.final.filter((id) => !previous.includes(id));
      const drawn = nextInt(rng, pool.length);
      previous = [pool[drawn.value]];
    }
  }
  return previous;
}

export type ScheduleSource = Pick<ChallengeState, 'enabled' | 'schedule' | 'pale' | 'combinedFrom'>;

/** The Omens that fall on a Measure. Empty when none does. */
export function omensAt(source: ScheduleSource, seed: number, round: number): OmenId[] {
  if (!source.enabled) return [];
  if (round === 3) return [source.schedule[0]];
  if (round === 6) return [source.schedule[1]];
  if (round === 9) return [source.schedule[2]];
  if (tierAt(round)) return endlessOmens(seed, source.schedule, round, source.combinedFrom);
  return [];
}

/** Measures whose Omen is revealed when the Workshop opens after `round` is kept. */
export function revealsAfter(round: number): number[] {
  const out: number[] = [];
  if (tierAt(round + 1)) out.push(round + 1);
  // The Final Omen is shown after the Sixth, with three Workshops to prepare; each endless Omen after the last.
  if (round === 6 || (round >= 9 && round % 3 === 0)) out.push(round + 3);
  return out;
}

/** The physical severity scheduled for a Measure, or null for an unrestricted one. */
export function severityAt(seed: number, round: number, enabled = true): Severity | null {
  if (!enabled) return null;
  if (round > 9) return (round - 9) % 3 === 2 ? 'endless' : null;
  const step = CHALLENGE_CONFIG.afflictions[round];
  if (!step) return null;
  if (step.chance != null && step.chance < 1) {
    const roll = nextRng(streamOf(seed, STREAM.chance, round)).value;
    if (roll >= step.chance) return null;
  }
  return step.severity;
}

/** The kinds a scheduled Affliction is limited to, or null to draw from its severity's pool. */
export function kindsAt(round: number): readonly AfflictionKind[] | null {
  if (round > 9) return null;
  const kinds = CHALLENGE_CONFIG.afflictions[round]?.kinds;
  return kinds?.length ? kinds : null;
}

function budgetRange(severity: Severity, round: number): readonly [number, number] {
  if (severity !== 'endless') return CHALLENGE_CONFIG.budgets[severity];
  let range = CHALLENGE_CONFIG.endless[0].range;
  for (const step of CHALLENGE_CONFIG.endless) if (round >= step.from) range = step.range;
  return range;
}

/** The extra units every budget carries on this Measure: none on the first. */
export function extraUnits(round: number): number {
  return round >= CHALLENGE_CONFIG.extraFrom ? CHALLENGE_CONFIG.extraUnits : 0;
}

/**
 * The count range an Affliction draws its budget from on this Measure: the share of the board's points,
 * then the extra units added to both ends, so the draw itself (one roll over the same width) is unchanged.
 */
export function afflictionBudget(points: number, range: readonly [number, number], round: number): [number, number] {
  const [lo, hi] = budgetCounts(points, range);
  const extra = extraUnits(round);
  return [lo + extra, hi + extra];
}

/** Affected points for a severity on a board of `points`: low end rounded up, high end down, at least one. */
export function budgetCounts(points: number, range: readonly [number, number]): [number, number] {
  const lo = Math.max(1, Math.ceil(points * range[0] - 1e-9));
  const hi = Math.max(lo, Math.floor(points * range[1] + 1e-9));
  return [lo, hi];
}

/* ───────────── generation ───────────── */

const POOLS: Record<Severity, AfflictionKind[]> = {
  minor: ['sealed', 'severance', 'binding'],
  moderate: ['sealed', 'severance', 'dormant', 'binding', 'insulated', 'fracture', 'seal', 'stained', 'locked', 'discord'],
  severe: [...AFFLICTION_KINDS],
  final: [...AFFLICTION_KINDS],
  endless: [...AFFLICTION_KINDS],
};

/** Kinds that make one coherent spatial problem together. */
const PAIRS: readonly (readonly [AfflictionKind, AfflictionKind])[] = [
  ['sealed', 'severance'],
  ['seal', 'sealed'],
  ['seal', 'severance'],
  ['fracture', 'binding'],
  ['dormant', 'insulated'],
  ['dormant', 'sealed'],
  ['fracture', 'severance'],
  ['unstable', 'severance'],
  ['unstable', 'seal'],
  ['binding', 'insulated'],
  ['seal', 'dormant'],
  ['unstable', 'binding'],
  // The color kinds, each with the kinds it makes one clear problem with. Never two color kinds, and
  // never a hard restriction stacked on another: no lock with a Sealed Point or a Binding, no Discord
  // across a Severance, no Alternation beside Instability (two clocks), no glass beside a Discord.
  ['stained', 'severance'],
  ['stained', 'binding'],
  ['stained', 'seal'],
  ['stained', 'insulated'],
  ['locked', 'severance'],
  ['locked', 'insulated'],
  ['locked', 'fracture'],
  ['discord', 'binding'],
  ['discord', 'sealed'],
  ['discord', 'dormant'],
  ['alternating', 'dormant'],
  ['alternating', 'insulated'],
];

// Late combinations mix movement, timing and scoring without stacking permanent closures.
const TRIPLES: readonly (readonly AfflictionKind[])[] = [
  ['fracture', 'binding', 'insulated'],
  ['unstable', 'severance', 'seal'],
  ['seal', 'fracture', 'binding'],
  ['binding', 'insulated', 'dormant'],
  ['stained', 'fracture', 'insulated'],
];

interface Overlay {
  sealed: number[];
  severed: [number, number][];
  dormant: number[];
  bound: number[];
  insulated: number[];
  fracture: number[];
  seals: SealPoint[];
  unstable: number[];
  stained: ColorPoint[];
  locked: ColorPoint[];
  discord: [number, number][];
  alternating: number[];
}

function emptyOverlay(): Overlay {
  return {
    sealed: [], severed: [], dormant: [], bound: [], insulated: [], fracture: [], seals: [], unstable: [],
    stained: [], locked: [], discord: [], alternating: [],
  };
}

interface Request {
  severity: Severity;
  /** Kinds, each with its share of the budget in points. A Severance may name its connections directly. */
  parts: { kind: AfflictionKind; units: number; connections?: number }[];
}

function pick<T>(rng: Rng, items: readonly T[]): { rng: Rng; item: T } {
  const drawn = nextInt(rng, items.length);
  return { rng: drawn.rng, item: items[drawn.value] };
}

/** One draw, each item as likely as its weight. Spends one step of the stream, as `pick` does. */
function pickWeighted<T>(rng: Rng, items: readonly T[], weight: (item: T) => number): { rng: Rng; item: T } {
  const drawn = nextRng(rng);
  const total = items.reduce((sum, item) => sum + weight(item), 0);
  let target = drawn.value * total;
  for (const item of items) {
    target -= weight(item);
    if (target < 0) return { rng: drawn.rng, item };
  }
  return { rng: drawn.rng, item: items[items.length - 1] };
}

const groupWeight = (group: readonly AfflictionKind[]) => group.reduce((product, kind) => product * weightOf(kind), 1);

/** Choose a theme and split the budget between its kinds. A scheduled list replaces the severity's pool. */
function plan(rng: Rng, severity: Severity, budget: number, sup: Suppression, round: number, step?: AfflictionStep): { rng: Rng; request: Request } {
  let cursor = rng;
  const pool = (step?.kinds ?? POOLS[severity]).filter((kind) => {
    if (!introducedBy(kind, round)) return false;
    if (sup.fixed && (kind === 'binding' || kind === 'severance' || kind === 'fracture')) return false;
    if (sup.resonance && kind === 'insulated') return false;
    // The Vanishing already closes points as lines score.
    if (sup.vanishing && (kind === 'sealed' || kind === 'seal' || kind === 'unstable' || kind === 'fracture')) return false;
    return true;
  });
  const pairs = PAIRS.filter(([a, b]) => pool.includes(a) && pool.includes(b));
  const roll = nextRng(cursor);
  cursor = roll.rng;
  if (budget >= 3 && roll.value < (step?.tripleChance ?? 0)) {
    const triples = TRIPLES.filter((group) => group.every((kind) => pool.includes(kind)));
    if (triples.length) {
      const chosen = pickWeighted(cursor, triples, groupWeight);
      const parts = chosen.item.map((kind, i) => ({ kind, units: Math.floor((budget + 2 - i) / 3) }));
      return { rng: chosen.rng, request: { severity, parts } };
    }
  }
  if (budget >= 2 && pairs.length > 0 && roll.value < (step?.pairChance ?? CHALLENGE_CONFIG.pairChance[severity])) {
    const chosen = pickWeighted(cursor, pairs, groupWeight);
    cursor = chosen.rng;
    const first = Math.min(budget - 1, Math.ceil(budget * 0.6));
    return {
      rng: cursor,
      request: { severity, parts: [{ kind: chosen.item[0], units: first }, { kind: chosen.item[1], units: budget - first }] },
    };
  }
  const chosen = pickWeighted(cursor, pool, weightOf);
  return { rng: chosen.rng, request: { severity, parts: [{ kind: chosen.item, units: budget }] } };
}

function edgeKey(a: number, b: number): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

/** One draw of positions and connections for a request. Seals get their kinds afterwards. */
function draw(rng: Rng, geometry: BoardGeometry, request: Request, sup: Suppression): { rng: Rng; overlay: Overlay | null } {
  let cursor = rng;
  const overlay = emptyOverlay();
  const used = new Set<number>();
  const take = (candidates: number[], count: number): number[] => {
    const open = candidates.filter((pos) => !used.has(pos));
    const mixed = shuffle(cursor, open);
    cursor = mixed.rng;
    const chosen = mixed.items.slice(0, count).sort((a, b) => a - b);
    for (const pos of chosen) used.add(pos);
    return chosen;
  };
  const everywhere = geometry.points.map((point) => point.id);
  const ratio = geometry.connections.length / Math.max(1, geometry.points.length);
  // Colors for glass and locks, drawn from the same stream and spread evenly: never more of one color
  // than the cap, or than a third of the marks when there are more than three times the cap.
  const tally: Record<OrdinaryColor, number> = { red: 0, blue: 0, green: 0 };
  const marks = request.parts.filter((part) => part.kind === 'stained' || part.kind === 'locked').reduce((sum, part) => sum + Math.max(0, part.units), 0);
  const cap = colorCapFor(marks);
  const colorFor = (): OrdinaryColor => {
    const open = ORDINARY_COLORS.filter((color) => tally[color] < cap);
    const choices = open.length ? open : ORDINARY_COLORS;
    const chosen = pick(cursor, choices);
    cursor = chosen.rng;
    tally[chosen.item] += 1;
    return chosen.item;
  };
  // Points first, then connections, so a Discord can keep clear of closed and colored points.
  const ordered = [...request.parts.filter((part) => part.kind !== 'severance' && part.kind !== 'discord'), ...request.parts.filter((part) => part.kind === 'severance' || part.kind === 'discord')];
  for (const part of ordered) {
    if (part.units <= 0) continue;
    if (part.kind === 'severance' || part.kind === 'discord') {
      const count = part.connections ?? Math.max(1, Math.round(part.units * ratio));
      const taken = new Set([...overlay.severed, ...overlay.discord].map(([a, b]) => edgeKey(a, b)));
      // A Discord means nothing at a closed end, and never touches a colored point.
      const avoid = new Set<number>(part.kind === 'discord'
        ? [...overlay.sealed, ...overlay.seals.map((seal) => seal.pos), ...overlay.stained.map((point) => point.pos), ...overlay.locked.map((point) => point.pos), ...overlay.alternating]
        : []);
      const open = geometry.connections.filter(([a, b]) => !taken.has(edgeKey(a, b)) && !avoid.has(a) && !avoid.has(b));
      const mixed = shuffle(cursor, open);
      cursor = mixed.rng;
      const chosen = mixed.items.slice(0, count).map(([a, b]) => [a, b] as [number, number]);
      if (part.kind === 'severance') overlay.severed.push(...chosen);
      else overlay.discord.push(...chosen);
      continue;
    }
    if (part.kind === 'insulated') {
      // Insulation only means something where two lines meet.
      overlay.insulated.push(...take(everywhere.filter((pos) => (geometry.millsAt[pos]?.length ?? 0) >= 2), part.units));
      continue;
    }
    const chosen = take(everywhere, part.units);
    if (part.kind === 'sealed') overlay.sealed.push(...chosen);
    else if (part.kind === 'dormant') overlay.dormant.push(...chosen);
    else if (part.kind === 'binding') overlay.bound.push(...chosen);
    else if (part.kind === 'fracture') overlay.fracture.push(...chosen);
    else if (part.kind === 'unstable') overlay.unstable.push(...chosen);
    else if (part.kind === 'alternating') overlay.alternating.push(...chosen);
    else if (part.kind === 'stained') overlay.stained.push(...chosen.map((pos) => ({ pos, color: colorFor() })));
    else if (part.kind === 'locked') overlay.locked.push(...chosen.map((pos) => ({ pos, color: colorFor() })));
    else if (part.kind === 'seal') overlay.seals.push(...chosen.map((pos) => ({ pos, kind: 'crimson' as SealKind, open: false })));
  }
  overlay.severed.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  overlay.discord.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (overlay.seals.length === 0) return { rng: cursor, overlay };
  // Give each Seal a condition that can be met with the points open so far, in an order that works.
  const closed = new Set<number>([...overlay.sealed, ...overlay.seals.map((seal) => seal.pos)]);
  const open = new Set(everywhere.filter((pos) => !closed.has(pos)));
  const order = shuffle(cursor, overlay.seals.map((_, index) => index));
  cursor = order.rng;
  const given: SealKind[] = [];
  for (const index of order.items) {
    const seal = overlay.seals[index];
    const feasible = SEAL_KINDS.filter((kind) => sealFeasible(kind, open, geometry, overlay, sup));
    if (feasible.length === 0) return { rng: cursor, overlay: null };
    const fresh = feasible.filter((kind) => !given.includes(kind));
    const chosen = pick(cursor, fresh.length ? fresh : feasible);
    cursor = chosen.rng;
    seal.kind = chosen.item;
    given.push(chosen.item);
    open.add(seal.pos);
  }
  overlay.seals.sort((a, b) => a.pos - b.pos);
  return { rng: cursor, overlay };
}

function millsWithin(open: ReadonlySet<number>, geometry: BoardGeometry): number[] {
  const ids: number[] = [];
  geometry.mills.forEach((mill, id) => {
    if (mill.every((pos) => open.has(pos))) ids.push(id);
  });
  return ids;
}

function sharing(a: number, b: number, geometry: BoardGeometry, insulated: readonly number[] = []): boolean {
  return geometry.mills[a].some((pos) => !insulated.includes(pos) && geometry.mills[b].includes(pos));
}

/**
 * Whether a player with no wild stone could complete this line in `color`: glass forces its own
 * color, a lock admits only its own, and a Discord connection inside the line rules it out (its two
 * ends would hold the same color). Alternation can be met by timing, so it never rules a line out.
 */
export function lineAccepts(
  geometry: BoardGeometry,
  millId: number,
  color: OrdinaryColor,
  overlay: Partial<Pick<Overlay, 'stained' | 'locked' | 'discord'>>,
): boolean {
  const line = geometry.mills[millId];
  for (const pos of line) {
    const glass = overlay.stained?.find((point) => point.pos === pos);
    if (glass && glass.color !== color) return false;
    const lock = overlay.locked?.find((point) => point.pos === pos);
    if (lock && lock.color !== color) return false;
  }
  return !(overlay.discord ?? []).some(([a, b]) => line.includes(a) && line.includes(b));
}

/**
 * Whether a Seal's condition can be met with these points open. This is structure only: it never
 * asks whether the practitioner's stones happen to suit it.
 */
export function sealFeasible(
  kind: SealKind,
  open: ReadonlySet<number>,
  geometry: BoardGeometry,
  overlay: Pick<Overlay, 'severed' | 'bound' | 'insulated' | 'fracture'> & Partial<Pick<Overlay, 'stained' | 'locked' | 'discord'>>,
  sup: Suppression,
): boolean {
  const mills = millsWithin(open, geometry);
  if (kind === 'crimson') return mills.some((id) => lineAccepts(geometry, id, 'red', overlay));
  if (kind === 'azure') return mills.some((id) => lineAccepts(geometry, id, 'blue', overlay));
  if (kind === 'jade') return mills.some((id) => lineAccepts(geometry, id, 'green', overlay));
  // Lines that share a stone share its color. Without a wild stone, every line a Seal of several
  // lines asks for is one color, so those Seals are judged color by color: two lines that only
  // take different colors (two colors of glass, say) can never be joined.
  const ofColor = (color: OrdinaryColor) => mills.filter((id) => lineAccepts(geometry, id, color, overlay));
  const pairs = () => ORDINARY_COLORS.some((color) => {
    const lines = ofColor(color);
    return lines.some((a, i) => lines.slice(i + 1).some((b) => sharing(a, b, geometry)));
  });
  if (kind === 'harmonic') return pairs();
  if (kind === 'royal') return !sup.division && pairs();
  if (kind === 'ancient') {
    if (sup.once || sup.fixed) return false;
    const severed = new Set(overlay.severed.map(([a, b]) => edgeKey(a, b)));
    return mills.some((id) => {
      const line = geometry.mills[id];
      if (!ORDINARY_COLORS.some((color) => lineAccepts(geometry, id, color, overlay))) return false;
      return line.some((pos) => !overlay.bound.includes(pos) && !overlay.fracture.includes(pos) && geometry.neighbors[pos].some((to) => (
        open.has(to) && !line.includes(to) && !severed.has(edgeKey(pos, to))
      )));
    });
  }
  if (kind === 'celestial') {
    if (sup.ring) return false;
    // The four sides meet at the corners, so a ring is one color all round.
    return ORDINARY_COLORS.some((color) => {
      const usable = new Set(ofColor(color));
      return geometry.rings.some((sides) => sides.every((id) => usable.has(id)));
    });
  }
  // Resonant: three usable lines of one color joined through points that still carry resonance.
  if (sup.resonance) return false;
  for (const color of ORDINARY_COLORS) {
    const lines = ofColor(color);
    const seen = new Set<number>();
    for (const start of lines) {
      if (seen.has(start)) continue;
      const stack = [start];
      let size = 0;
      seen.add(start);
      while (stack.length) {
        const current = stack.pop()!;
        size += 1;
        for (const other of lines) {
          if (seen.has(other) || !sharing(current, other, geometry, overlay.insulated)) continue;
          seen.add(other);
          stack.push(other);
        }
      }
      if (size >= 3) return true;
    }
  }
  return false;
}

/** Structural measurements of a configuration: what is usable, what can be opened, what still joins up. */
export function surveyOverlay(geometry: BoardGeometry, overlay: Overlay, sup: Suppression): Omit<ChallengeReport, 'budget' | 'attempts' | 'reduced'> & { sealsFeasible: boolean } {
  const all = geometry.points.map((point) => point.id);
  const closed = new Set<number>([...overlay.sealed, ...overlay.seals.map((seal) => seal.pos)]);
  const open = new Set(all.filter((pos) => !closed.has(pos)));
  const usable = millsWithin(open, geometry);
  // Open every Seal whose condition can be met, again and again, until nothing more opens.
  const reach = new Set(open);
  const pending = overlay.seals.slice();
  let progress = true;
  while (progress && pending.length) {
    progress = false;
    for (let i = pending.length - 1; i >= 0; i--) {
      if (!sealFeasible(pending[i].kind, reach, geometry, overlay, sup)) continue;
      reach.add(pending[i].pos);
      pending.splice(i, 1);
      progress = true;
    }
  }
  const severed = new Set(overlay.severed.map(([a, b]) => edgeKey(a, b)));
  let largest = 0;
  const visited = new Set<number>();
  for (const start of open) {
    if (visited.has(start)) continue;
    let size = 0;
    const stack = [start];
    visited.add(start);
    while (stack.length) {
      const pos = stack.pop()!;
      size += 1;
      for (const to of geometry.neighbors[pos]) {
        if (!open.has(to) || visited.has(to) || severed.has(edgeKey(pos, to))) continue;
        visited.add(to);
        stack.push(to);
      }
    }
    largest = Math.max(largest, size);
  }
  const usableSet = new Set(usable);
  const affected = new Set<number>([
    ...overlay.sealed,
    ...overlay.seals.map((seal) => seal.pos),
    ...overlay.dormant,
    ...overlay.bound,
    ...overlay.insulated,
    ...overlay.fracture,
    ...overlay.unstable,
    ...overlay.stained.map((point) => point.pos),
    ...overlay.locked.map((point) => point.pos),
    ...overlay.alternating,
  ]);
  // Lines each color could complete without a wild stone, from the first action.
  const colorMills = { red: 0, blue: 0, green: 0 } as Record<OrdinaryColor, number>;
  for (const color of ORDINARY_COLORS) colorMills[color] = usable.filter((id) => lineAccepts(geometry, id, color, overlay)).length;
  // The share of open points a stone of each color may enter, at the worst Alternation phase: glass
  // takes any stone, a lock only its own color, an Alternation point only the turn's color.
  let opening = 1;
  const phases = overlay.alternating.length ? [0, 1, 2] : [0];
  for (const phase of phases) {
    const turn = alternationColor(phase);
    for (const color of ORDINARY_COLORS) {
      let accepting = 0;
      for (const pos of open) {
        const lock = overlay.locked.find((point) => point.pos === pos);
        if (lock && lock.color !== color) continue;
        if (overlay.alternating.includes(pos) && turn !== color) continue;
        accepting += 1;
      }
      opening = Math.min(opening, open.size ? accepting / open.size : 0);
    }
  }
  return {
    positions: affected.size,
    connections: overlay.severed.length + overlay.discord.length,
    totalMills: geometry.mills.length,
    usableMills: usable.length,
    reachableMills: millsWithin(reach, geometry).length,
    rings: geometry.rings.filter((sides) => sides.every((id) => usableSet.has(id))).length,
    openPositions: open.size,
    largestRegion: largest,
    junctions: [...affected].filter((pos) => (geometry.millsAt[pos]?.length ?? 0) >= 2).length,
    colorMills,
    opening,
    sealsFeasible: pending.length === 0,
  };
}

function acceptable(survey: ReturnType<typeof surveyOverlay>, severity: Severity): boolean {
  const need = Math.max(2, Math.ceil(survey.totalMills * CHALLENGE_CONFIG.minUsable[severity]));
  // Every color keeps the usable-line floor, so a bag of mostly one color is never stranded; and at
  // every phase each color may enter at least half the open points, so no hand opens on nothing.
  const colors = survey.colorMills ?? { red: survey.usableMills, blue: survey.usableMills, green: survey.usableMills };
  return survey.sealsFeasible
    && survey.usableMills >= need
    && ORDINARY_COLORS.every((color) => colors[color] >= need)
    && (survey.opening ?? 1) >= CHALLENGE_CONFIG.minOpening
    && survey.largestRegion >= Math.ceil(survey.openPositions * CHALLENGE_CONFIG.minRegion);
}

/** Draw, validate, and redraw until a configuration passes; shrink the budget only if none does. */
function generate(
  rng: Rng,
  geometry: BoardGeometry,
  severity: Severity,
  budget: number,
  sup: Suppression,
  build: (rng: Rng, budget: number) => { rng: Rng; request: Request },
): { overlay: Overlay; report: ChallengeReport; kinds: AfflictionKind[] } {
  let cursor = rng;
  let attempts = 0;
  for (let units = budget; units >= 1; units--) {
    const planned = build(cursor, units);
    cursor = planned.rng;
    for (let attempt = 0; attempt < CHALLENGE_CONFIG.retries; attempt++) {
      attempts += 1;
      const drawn = draw(cursor, geometry, planned.request, sup);
      cursor = drawn.rng;
      if (!drawn.overlay) continue;
      const survey = surveyOverlay(geometry, drawn.overlay, sup);
      if (!acceptable(survey, severity)) continue;
      // Check the worst phase too, with every unstable point vacant and closed.
      if (drawn.overlay.unstable.length && severity !== 'endless') {
        const closed = { ...drawn.overlay, sealed: [...drawn.overlay.sealed, ...drawn.overlay.unstable], unstable: [] };
        if (!acceptable(surveyOverlay(geometry, closed, sup), severity)) continue;
      }
      const { sealsFeasible: _ok, ...measured } = survey;
      return {
        overlay: drawn.overlay,
        kinds: planned.request.parts.filter((part) => part.units > 0).map((part) => part.kind),
        report: { ...measured, budget, attempts, reduced: units < budget },
      };
    }
  }
  const empty = emptyOverlay();
  const { sealsFeasible: _ok, ...measured } = surveyOverlay(geometry, empty, sup);
  return { overlay: empty, kinds: [], report: { ...measured, budget, attempts, reduced: true } };
}

function countIn(rng: Rng, [lo, hi]: [number, number]): { rng: Rng; count: number } {
  const drawn = nextInt(rng, hi - lo + 1);
  return { rng: drawn.rng, count: lo + drawn.value };
}

export interface MeasureSource extends ScheduleSource {
  seed: number;
  boardId: BoardId;
}

/** Debug only: a challenge chosen by hand instead of drawn. */
export interface MeasureForce {
  omens?: OmenId[];
  severity?: Severity | null;
  kinds?: AfflictionKind[];
}

/**
 * The challenge of one Measure, generated from the seed, the board and the schedule alone. Calling
 * it twice gives the same result, which is how the Workshop can show the next Measure before it
 * begins.
 */
export function prepareMeasure(source: MeasureSource, round: number, force: MeasureForce = {}): MeasureChallenge {
  const geometry = boardOf(source.boardId);
  const omens = force.omens ?? (force.kinds || force.severity !== undefined ? [] : omensAt(source, source.seed, round));
  const pale = omens.includes('pale-stone') ? source.pale : null;
  const sup = suppressionOf(omens, pale);
  let rng = streamOf(source.seed, STREAM.placement, round);
  const tier = omens.length ? tierAt(round) ?? OMEN_DEFS[omens[0]].tier : null;
  const scheduled = force.omens === undefined && force.severity === undefined && !force.kinds;
  const step = scheduled ? CHALLENGE_CONFIG.afflictions[round] : undefined;
  let severity: Severity | null = force.omens !== undefined
    ? null
    : force.severity !== undefined
      ? force.severity
      : force.kinds ? 'moderate' : severityAt(source.seed, round, source.enabled);
  let overlay = emptyOverlay();
  let kinds: AfflictionKind[] = [];
  let report: ChallengeReport | null = null;
  const points = geometry.points.length;

  const boards = omens.map((id) => OMEN_DEFS[id].board).filter((board): board is NonNullable<typeof board> => !!board);
  if (boards.length) {
    const board = boards[0];
    severity = board.kind === 'ninth-seal' ? 'final' : 'minor';
    // The Severance counts connections; the others count points. The extra unit is a point, or for the
    // Severance as many connections as the board has per point.
    const units = board.kind === 'severance'
      ? Math.max(1, Math.round(geometry.connections.length * board.fraction)) + extraUnits(round) * Math.max(1, Math.round(geometry.connections.length / points))
      : Math.max(1, Math.round(points * board.fraction)) + extraUnits(round);
    const made = generate(rng, geometry, severity, units, sup, (cursor, budget) => {
      if (board.kind === 'sealed') return { rng: cursor, request: { severity: 'minor', parts: [{ kind: 'sealed', units: budget }] } };
      if (board.kind === 'severance') {
        return { rng: cursor, request: { severity: 'minor', parts: [{ kind: 'severance', units: budget, connections: budget }] } };
      }
      const sealedUnits = Math.floor(budget / 2);
      return {
        rng: cursor,
        request: { severity: 'final', parts: [{ kind: 'sealed', units: sealedUnits }, { kind: 'seal', units: budget - sealedUnits }] },
      };
    });
    overlay = made.overlay;
    kinds = made.kinds;
    report = made.report;
  } else if (severity) {
    const counted = countIn(rng, afflictionBudget(points, step?.range ?? budgetRange(severity, round), round));
    rng = counted.rng;
    const level = severity;
    const forced = force.kinds;
    const made = generate(rng, geometry, level, counted.count, sup, (cursor, budget) => {
      if (!forced?.length) return plan(cursor, level, budget, sup, round, step);
      // Debug: split the budget evenly between the chosen kinds, at least one point each.
      const share = Math.max(1, Math.floor(budget / forced.length));
      return { rng: cursor, request: { severity: level, parts: forced.map((kind, index) => ({ kind, units: index === forced.length - 1 ? Math.max(1, budget - share * index) : share })) } };
    });
    overlay = made.overlay;
    kinds = made.kinds;
    report = made.report;
  }
  if (!report) {
    const { sealsFeasible: _ok, ...measured } = surveyOverlay(geometry, overlay, sup);
    report = { ...measured, budget: 0, attempts: 0, reduced: false };
  }

  return {
    round,
    kind: omens.length ? 'omen' : kinds.length ? 'affliction' : 'clear',
    tier,
    severity: kinds.length || omens.length ? severity : null,
    omens,
    pale,
    afflictions: kinds,
    ...overlay,
    cracked: [],
    vanished: [],
    steps: 0,
    rng: streamOf(source.seed, STREAM.dynamic, round),
    report,
  };
}

/** A Measure with nothing on it, for fixtures and Attempts without challenges. */
export function clearMeasure(round: number, boardId: BoardId = 'classic'): MeasureChallenge {
  return prepareMeasure({ seed: 0, boardId, enabled: false, schedule: [], pale: 'gold', combinedFrom: null }, round);
}

/* ───────────── the effective board ───────────── */

export function suppressionFor(challenge: MeasureChallenge | null | undefined): Suppression {
  return suppressionOf(challenge?.omens ?? [], challenge?.pale ?? null);
}

/** Instability turns on every third completed action: open, then sealed, then open again. */
export function instability(challenge: MeasureChallenge): { closed: boolean; left: number } {
  const steps = challenge.steps;
  return { closed: Math.floor(steps / 3) % 2 === 1, left: 3 - (steps % 3) };
}

/** Points that cannot be occupied right now. An occupied point is never closed under its stone. */
export function closedPoints(challenge: MeasureChallenge | null | undefined, board: readonly (Stone | null)[]): Set<number> {
  const closed = new Set<number>();
  if (!challenge) return closed;
  for (const pos of challenge.sealed) closed.add(pos);
  for (const pos of challenge.vanished) closed.add(pos);
  for (const seal of challenge.seals) if (!seal.open) closed.add(seal.pos);
  for (const pos of challenge.cracked) if (!board[pos]) closed.add(pos);
  if (challenge.unstable.length && instability(challenge).closed) {
    for (const pos of challenge.unstable) if (!board[pos]) closed.add(pos);
  }
  return closed;
}

/** Unstable points that would be sealed now but for the stone standing on them. */
export function pendingPoints(challenge: MeasureChallenge, board: readonly (Stone | null)[]): number[] {
  if (!challenge.unstable.length || !instability(challenge).closed) return [];
  return challenge.unstable.filter((pos) => !!board[pos]);
}

export function isSevered(challenge: MeasureChallenge | null | undefined, a: number, b: number): boolean {
  if (!challenge) return false;
  return challenge.severed.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

export function isBound(challenge: MeasureChallenge | null | undefined, pos: number): boolean {
  return !!challenge?.bound.includes(pos);
}

/* ───────────── after an action ───────────── */

/** Seals an action's scoring would open. Pure: previews read it too. */
export function sealsOpenedBy(challenge: MeasureChallenge | null | undefined, score: ActionScore): SealPoint[] {
  if (!challenge || score.mills.length === 0) return [];
  const recipients = new Set(score.resonance.map((award) => award.millId)).size;
  return challenge.seals.filter((seal) => {
    if (seal.open) return false;
    switch (seal.kind) {
      case 'crimson': return score.mills.some((mill) => mill.color === 'red');
      case 'azure': return score.mills.some((mill) => mill.color === 'blue');
      case 'jade': return score.mills.some((mill) => mill.color === 'green');
      // A Bridge, and an Exchange that lands against a standing mill, are linked in shape.
      case 'harmonic': return score.mills.some(linksStanding);
      case 'royal': return score.mills.length >= 2;
      case 'ancient': return score.mills.some((mill) => mill.formation === 'restoration');
      case 'celestial': return score.achievements.some((award) => award.id === 'perfect-ring');
      case 'resonant': return recipients >= 2;
      default: return false;
    }
  });
}

/** Fracture points an action's scoring would crack. */
export function cracksBy(challenge: MeasureChallenge | null | undefined, score: ActionScore, geometry: BoardGeometry): number[] {
  if (!challenge?.fracture.length) return [];
  const scored = new Set(score.mills.flatMap((mill) => geometry.mills[mill.millId]));
  return challenge.fracture.filter((pos) => scored.has(pos) && !challenge.cracked.includes(pos));
}

/**
 * Everything that changes on the board once an action's scoring, income, growth and destruction
 * have all resolved: Seals open, Fractures crack, The Vanishing seals vacant points, and the
 * instability counter turns. `board` is the board after any stone has left it.
 */
export function settleMeasure(
  challenge: MeasureChallenge,
  geometry: BoardGeometry,
  board: readonly (Stone | null)[],
  score: ActionScore | null,
): { challenge: MeasureChallenge; opened: SealPoint[]; vanished: number[]; cracked: number[] } {
  let next: MeasureChallenge = { ...challenge };
  let opened: SealPoint[] = [];
  let cracked: number[] = [];
  const vanished: number[] = [];
  if (score && score.mills.length > 0) {
    opened = sealsOpenedBy(challenge, score);
    if (opened.length) {
      const keys = new Set(opened.map((seal) => seal.pos));
      next = { ...next, seals: next.seals.map((seal) => (keys.has(seal.pos) ? { ...seal, open: true } : seal)) };
    }
    cracked = cracksBy(challenge, score, geometry);
    if (cracked.length) next = { ...next, cracked: [...next.cracked, ...cracked].sort((a, b) => a - b) };
    if (suppressionFor(challenge).vanishing) {
      let rng = next.rng;
      const gone = [...next.vanished];
      for (let i = 0; i < score.mills.length; i++) {
        const closed = closedPoints({ ...next, vanished: gone }, board);
        const vacant = geometry.points.map((point) => point.id).filter((pos) => !board[pos] && !closed.has(pos));
        if (vacant.length === 0) break;
        const drawn = nextInt(rng, vacant.length);
        rng = drawn.rng;
        gone.push(vacant[drawn.value]);
        vanished.push(vacant[drawn.value]);
      }
      next = { ...next, rng, vanished: gone };
    }
  }
  next = { ...next, steps: challenge.steps + 1 };
  return { challenge: next, opened, vanished, cracked };
}

/** Points an Omen or Affliction touches, for the board inspector and the debug panel. */
export function affectedPoints(challenge: MeasureChallenge): number[] {
  return [...new Set([
    ...challenge.sealed,
    ...challenge.seals.map((seal) => seal.pos),
    ...challenge.dormant,
    ...challenge.bound,
    ...challenge.insulated,
    ...challenge.fracture,
    ...challenge.unstable,
    ...(challenge.stained ?? []).map((point) => point.pos),
    ...(challenge.locked ?? []).map((point) => point.pos),
    ...(challenge.alternating ?? []),
    ...challenge.vanished,
  ])].sort((a, b) => a - b);
}

/** Rewards for keeping an Omen Measure. The Final Omen at the Ninth is rewarded by the Attempt itself. */
export function omenReward(challenge: MeasureChallenge): { money: number; relics: number } {
  if (challenge.kind !== 'omen') return { money: 0, relics: 0 };
  const rewards = CHALLENGE_CONFIG.rewards;
  if (challenge.tier === 'lesser') return { money: rewards.lesser, relics: 0 };
  if (challenge.tier === 'greater') return { money: rewards.greater, relics: rewards.greaterRelics };
  if (challenge.round > 9) {
    const extra = Math.floor(Math.max(0, challenge.round - 12) / rewards.endlessStep);
    return { money: rewards.endless + extra, relics: rewards.endlessRelics };
  }
  return { money: 0, relics: 0 };
}
