import { figureLines } from './ash';
import { TERMS } from './propositions';
import { boardOf, type BoardGeometry } from './boards';
import { ORDINARY_COLORS, alternationColor, effectiveColor, isWildStone } from './color';
import { COMBINED_OMENS, OMEN_DEFS, OMEN_POOLS, PALE_TYPES, suppressionOf } from './omens';
import { nextInt, nextRng, shuffle, streamOf } from './rng';

export { streamOf };
import { linksStanding } from './scoring';
import type {
  ActionScore,
  AfflictionKind,
  BoardId,
  ChallengeReport,
  ChallengeState,
  ColorPoint,
  DegreeMarks,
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
 * Measure's number, and the locked Omen. The Omen draw reads the Attempt before its reveal
 * (omen-draw.ts). Degree gates the pool. A Sacrificial Seal also needs an eligible stone.
 *
 * The physical part of a challenge is a temporary overlay on the board: the board's own geometry,
 * ids and engravings are never changed, and the overlay is replaced when the next Measure begins.
 */

/** One Measure's place in the Affliction schedule. */
export interface AfflictionStep {
  severity: Exclude<Severity, 'endless'>;
  /** Below 1, a seeded roll decides whether the Measure carries it at all. Left out, it always does. */
  chance?: number;
  range?: readonly [number, number];
  tripleChance?: number;
}

/** Provisional values. Everything a balancing pass is likely to touch lives here. */
export const CHALLENGE_CONFIG = {
  // Physical Omens supply their own marks instead of drawing a second overlay.
  afflictions: {
    1: { severity: 'minor', range: [0.08, 0.13] },
    2: { severity: 'minor', range: [0.12, 0.17] },
    3: { severity: 'minor', range: [0.14, 0.18] },
    4: { severity: 'moderate', range: [0.17, 0.22], tripleChance: 0.15 },
    5: { severity: 'moderate', range: [0.19, 0.24], tripleChance: 0.25 },
    6: { severity: 'moderate', range: [0.19, 0.24], tripleChance: 0.25 },
    7: { severity: 'severe', range: [0.23, 0.29], tripleChance: 0.4 },
    8: { severity: 'final', range: [0.27, 0.33], tripleChance: 0.65 },
    9: { severity: 'final', range: [0.29, 0.36], tripleChance: 0.8 },
  } as Partial<Record<number, AfflictionStep>>,
  /** Share of the board's points each severity touches, low to high. */
  budgets: {
    minor: [0.05, 0.1],
    moderate: [0.1, 0.15],
    severe: [0.15, 0.2],
    final: [0.2, 0.3],
  } as Record<'minor' | 'moderate' | 'severe' | 'final', readonly [number, number]>,
  /** Beyond the Ninth, physical challenges grow with the Measure, starting from the Ninth's own range. */
  endless: [
    { from: 10, range: [0.29, 0.36] },
    { from: 16, range: [0.32, 0.39] },
    { from: 22, range: [0.35, 0.42] },
    { from: 28, range: [0.38, 0.45] },
  ] as { from: number; range: readonly [number, number] }[],
  /** Beyond the Ninth, the chance a physical challenge draws three kinds instead of two, as on the Ninth. */
  endlessTriple: 0.8,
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
  /** Additional share carried by every physical challenge from Measure II on. */
  extraShare: 0.04,
  /** Two Omens at once from this Measure on. Held back until single Omens have been played enough. */
  combinedFrom: null as number | null,
  /** Optional kind-specific opening Measures for balance simulations. */
  introduced: {} as Partial<Record<AfflictionKind, number>>,
  /**
   * How often each kind is drawn, against 1 for the older kinds: Stained Glass most, then Color
   * Lock, Discord and Alternation.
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

export const MARK_DEGREE: Partial<Record<AfflictionKind | SealKind, number>> = {
  vigil: 1, offering: 2, ash: 4, capstone: 6, pilgrim: 8,
  undercroft: 10, weir: 12, sacrificial: 14, ratchet: 16, fading: 18,
};

export const POINT_MARKS = ['vigil', 'offering', 'ash', 'capstone', 'undercroft'] as const;
const GROOVES = ['discord', 'severance', 'ratchet'];

export const AFFLICTION_DEFS: Record<AfflictionKind, AfflictionDef> = {
  sealed: {
    kind: 'sealed',
    name: 'Sealed Point',
    effect: 'No stone can be placed or moved here, and no mill can form through this point while it is sealed. Its engravings are inactive until it opens or the Measure ends.',
  },
  severance: {
    kind: 'severance',
    name: 'Severance',
    effect: 'Stones cannot slide along this groove. Placing is not affected, and a mill on a line through it still scores.',
  },
  dormant: {
    kind: 'dormant',
    name: 'Dormancy',
    effect: 'A stone here can help form a mill but adds nothing itself: it scores no points and none of its effects work. Engravings on this point are inactive too. Hematite protects the stone but not the engravings. The rest of the mill scores as usual.',
  },
  binding: {
    kind: 'binding',
    name: 'Binding',
    effect: 'A stone placed or moved here cannot move away for the rest of the Measure. It scores as usual, and an Ember here still burns out.',
  },
  insulated: {
    kind: 'insulated',
    name: 'Insulation',
    effect: 'Resonance cannot pass through this point. Stones here move and score as usual.',
  },
  fracture: {
    kind: 'fracture',
    name: 'Fracture',
    effect: 'Once a stone has scored here, the point seals as soon as it is empty, for the rest of the Measure.',
  },
  seal: {
    kind: 'seal',
    name: 'Seal',
    effect: 'Closed until its condition is met. Then it opens by itself for the rest of the Measure.',
  },
  unstable: {
    kind: 'unstable',
    name: 'Instability',
    effect: 'Alternates between three actions open and three closed. While closed, the point and its stone are inactive. The stone stays in place and cannot move, form mills or score.',
  },
  stained: {
    kind: 'stained',
    name: 'Stained Glass',
    effect: 'A stone here counts as the glass\'s color while it stands here, and is its own color again when it leaves. A wild stone stays wild.',
  },
  locked: {
    kind: 'locked',
    name: 'Color Lock',
    effect: 'Only a stone of the lock\'s color, or a wild stone, may enter this point, by placing or moving. A stone already here is not affected.',
  },
  discord: {
    kind: 'discord',
    name: 'Discord',
    effect: 'A stone cannot enter either end of this groove while the other end has a stone of the same ordinary color. Wild stones are exempt. Stones can still slide along it, and resonance still crosses it.',
  },
  alternating: {
    kind: 'alternating',
    name: 'Alternation',
    effect: 'Only a stone of the color the dial shows, or a wild stone, may enter. The dial turns red, blue, green after every action, discards included. A stone already here is not moved.',
  },
  vigil: { kind: 'vigil', name: 'Vigil', effect: 'A stone contributes nothing on the action it arrives here. It can form a mill and scores normally from the next action.' },
  offering: { kind: 'offering', name: 'The Offering Bowl', effect: 'Discard a stone to open all points marked with a bowl for the rest of the Measure.' },
  ash: { kind: 'ash', name: 'Wet Ash', effect: 'When this point is vacated, it stays closed through your next action.' },
  capstone: { kind: 'capstone', name: 'Capstone', effect: 'A stone may enter only if it forms a mill through this point.' },
  undercroft: { kind: 'undercroft', name: 'Undercroft', effect: 'Only a stone sliding from another point may enter here.' },
  weir: { kind: 'weir', name: 'The Weir', effect: 'Resonance crosses here only toward the line indicated by the arrow.' },
  ratchet: { kind: 'ratchet', name: 'The Ratchet', effect: 'Slide along this groove only in the direction shown. Form a mill along it to reverse the arrow.' },
  fading: { kind: 'fading', name: 'Fading Glass', effect: 'A stone here takes the glass’s color. After a mill scores here, the glass turns red, blue, green, then red again. Wild stones stay wild.' },
};

/** The kinds that read color. Two of them never share a Measure. */
export const COLOR_KINDS: readonly AfflictionKind[] = ['stained', 'locked', 'discord', 'alternating', 'fading'];

/** Whether a kind is eligible in a scheduled draw. */
export function introducedBy(kind: AfflictionKind, round: number, degree = 0): boolean {
  return degree >= (MARK_DEGREE[kind] ?? 0) && round >= (CHALLENGE_CONFIG.introduced[kind] ?? 1);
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
  crimson: { kind: 'crimson', name: 'Crimson Seal', condition: 'Form a red mill.' },
  azure: { kind: 'azure', name: 'Azure Seal', condition: 'Form a blue mill.' },
  jade: { kind: 'jade', name: 'Jade Seal', condition: 'Form a green mill.' },
  harmonic: { kind: 'harmonic', name: 'Harmonic Seal', condition: 'Form a Linked Mill, a Bridge, or an Exchange that joins a standing mill.' },
  royal: { kind: 'royal', name: 'Royal Seal', condition: 'Form two or more mills with one action.' },
  ancient: { kind: 'ancient', name: 'Ancient Seal', condition: 'Score a Restoration.' },
  celestial: { kind: 'celestial', name: 'Celestial Seal', condition: 'Score a Perfect Ring.' },
  resonant: { kind: 'resonant', name: 'Resonant Seal', condition: 'Send resonance to at least two mills with one action.' },
  pilgrim: { kind: 'pilgrim', name: 'Pilgrim’s Seal', condition: 'Slide three different stones this Measure.' },
  sacrificial: { kind: 'sacrificial', name: 'Sacrificial Seal', condition: 'Let a stone burn out, shatter or be absorbed.' },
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

/* ───────────── where Omens fall ───────────── */

/** The Omen tier of a Measure: III, VI and IX, then every third Measure Beyond the Ninth. */
export function tierAt(round: number): OmenTier | null {
  if (round === 3) return 'lesser';
  if (round === 6) return 'greater';
  if (round === 9) return 'final';
  if (round > 9 && (round - 9) % 3 === 0) return 'final';
  return null;
}

/** Unweighted draws for diagnostics and fixtures. Live Attempts lock their Omens at reveal time. */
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
function endlessOmens(seed: number, source: ScheduleSource, round: number): OmenId[] {
  let previous: OmenId[] = source.schedule[2] ? [source.schedule[2]] : [];
  for (let at = 12; at <= round; at += 3) {
    const locked = source.endlessSchedule?.[at];
    if (locked) {
      previous = locked;
      continue;
    }
    const rng = streamOf(seed, STREAM.endless, at);
    if (source.combinedFrom != null && at >= source.combinedFrom) {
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

export type ScheduleSource = Pick<ChallengeState, 'enabled' | 'schedule' | 'pale' | 'combinedFrom' | 'endlessSchedule' | 'second'>;

/** The Omens that fall on a Measure. Empty when none does. */
export function omensAt(source: ScheduleSource, seed: number, round: number): OmenId[] {
  if (!source.enabled) return [];
  if (!tierAt(round)) return [];
  if (round <= 9) {
    const omen = source.schedule[round / 3 - 1];
    return omen ? [omen, ...(round === 9 && source.second ? [source.second] : [])] : [];
  }
  const locked = source.endlessSchedule?.[round];
  return locked ? [...locked] : endlessOmens(seed, source, round);
}

/** How many Omens an Attempt has overcome. Two of them can share a Measure. */
export const overcomeCount = (source: ScheduleSource & Pick<ChallengeState, 'overcome'>, seed: number): number =>
  source.overcome.reduce((sum, round) => sum + Math.max(1, omensAt(source, seed, round).length), 0);

/** Omens due by this Workshop that are still ahead of the player. */
export function revealsAfter(round: number): number[] {
  // The Ninth is visible from the Sixth onward; in Endless, reveal the next Omen after the last.
  if (round >= 9) return [round + 3 - (round % 3)];
  if (round >= 6) return [9];
  if (round >= 4) return [6];
  return tierAt(round + 1) ? [round + 1] : [];
}

/** The Afflictions a Measure up to the Ninth draws. From Degree XIII it takes those of the Measure after it. */
function afflictionsAt(round: number, degree = 0): AfflictionStep | undefined {
  const drawn = degree >= 13 && round < 9 ? round + 1 : round;
  const step = CHALLENGE_CONFIG.afflictions[drawn];
  if (!step || degree < 2) return step;
  // Degree II's odds stay with IV and V, whatever else they draw.
  const least = round === 4 ? 0.35 : round === 5 ? 0.5 : 0;
  return least > (step.tripleChance ?? 0) ? { ...step, tripleChance: least } : step;
}

/** The physical severity scheduled for a Measure, or null for an unrestricted one. */
export function severityAt(seed: number, round: number, enabled = true, degree = 0): Severity | null {
  if (!enabled) return null;
  if (round > 9) return 'endless';
  const step = afflictionsAt(round, degree);
  if (!step) return null;
  if (step.chance != null && step.chance < 1) {
    const roll = nextRng(streamOf(seed, STREAM.chance, round)).value;
    if (roll >= step.chance) return null;
  }
  return step.severity;
}

function budgetRange(severity: Severity, round: number): readonly [number, number] {
  if (severity !== 'endless') return CHALLENGE_CONFIG.budgets[severity];
  let range = CHALLENGE_CONFIG.endless[0].range;
  for (const step of CHALLENGE_CONFIG.endless) if (round >= step.from) range = step.range;
  return range;
}

function extraShare(round: number): number {
  return round >= 2 ? CHALLENGE_CONFIG.extraShare : 0;
}

/** The count range comes from the board's own size, including the additional share. */
export function afflictionBudget(points: number, [low, high]: readonly [number, number], round: number): [number, number] {
  const extra = extraShare(round);
  return budgetCounts(points, [low + extra, high + extra]);
}

/** Affected points for a severity on a board of `points`: low end rounded up, high end down, at least one. */
export function budgetCounts(points: number, range: readonly [number, number]): [number, number] {
  const lo = Math.max(1, Math.ceil(points * range[0] - 1e-9));
  const hi = Math.max(lo, Math.floor(points * range[1] + 1e-9));
  return [lo, hi];
}

/* ───────────── generation ───────────── */

interface Overlay extends DegreeMarks {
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

/** Draw distinct kinds from the eligible pool and divide the budget among them. */
function plan(rng: Rng, severity: Severity, budget: number, sup: Suppression, round: number | null, degree: number, step?: AfflictionStep): { rng: Rng; request: Request } {
  let pool = AFFLICTION_KINDS.filter((kind) => {
    if (!introducedBy(kind, round ?? Infinity, degree)) return false;
    if (sup.fixed && ['undercroft', 'ratchet', 'ash', 'binding', 'severance', 'fracture'].includes(kind)) return false;
    if (sup.resonance && (kind === 'weir' || kind === 'insulated')) return false;
    // The Vanishing already closes points as lines score.
    if (sup.vanishing && ['sealed', 'seal', 'unstable', 'fracture', 'offering', 'ash'].includes(kind)) return false;
    return true;
  });
  const roll = nextRng(rng);
  let cursor = roll.rng;
  const pairChance = round === null ? CHALLENGE_CONFIG.pairChance[severity] : 1;
  const tripleChance = step?.tripleChance ?? (round !== null && severity === 'endless' ? CHALLENGE_CONFIG.endlessTriple : 0);
  const count = Math.min(budget, roll.value < tripleChance ? 3 : roll.value < pairChance ? 2 : 1);
  const kinds: AfflictionKind[] = [];
  for (let index = 0; index < count && pool.length > 0; index++) {
    // Start with a rule that changes where, when or what to play even without a slide or resonance.
    // The second mark can then ask a movement or scoring question on the same board.
    const spatial = index === 0 && round !== null
      ? pool.filter(kind => !['insulated', 'binding', 'fracture', 'severance', 'weir', 'ratchet', 'ash'].includes(kind))
      : [];
    const chosen = pickWeighted(cursor, spatial.length ? spatial : pool, weightOf);
    cursor = chosen.rng;
    kinds.push(chosen.item);
    if (round !== null && GROOVES.includes(chosen.item)) pool = pool.filter(kind => !GROOVES.includes(kind));
    // Keep one color rule per Measure so the board stays readable.
    pool = COLOR_KINDS.includes(chosen.item)
      ? pool.filter((kind) => !COLOR_KINDS.includes(kind))
      : pool.filter((kind) => kind !== chosen.item);
  }
  const parts = kinds.map((kind, index) => ({
    kind,
    units: Math.floor((budget + kinds.length - 1 - index) / kinds.length),
  }));
  return { rng: cursor, request: { severity, parts } };
}

function edgeKey(a: number, b: number): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

/** One draw of positions and connections for a request. Seals get their kinds afterwards. */
function draw(rng: Rng, geometry: BoardGeometry, request: Request, sup: Suppression, source: MeasureSource): { rng: Rng; overlay: Overlay | null } {
  let cursor = rng;
  const overlay = emptyOverlay();
  const used = new Set<number>();
  const take = (candidates: number[], count: number): number[] => {
    const open = candidates.filter((pos) => !used.has(pos));
    const mixed = shuffle(cursor, open);
    cursor = mixed.rng;
    // Let the first mark affect a choice between crossing lines. Shuffle the remaining marks freely.
    if (!used.size && count > 0) {
      const crossing = mixed.items.findIndex(pos => geometry.millsAt[pos].length >= 2);
      if (crossing > 0) [mixed.items[0], mixed.items[crossing]] = [mixed.items[crossing], mixed.items[0]];
    }
    const chosen = mixed.items.slice(0, count).sort((a, b) => a - b);
    for (const pos of chosen) used.add(pos);
    return chosen;
  };
  const everywhere = geometry.points.map((point) => point.id);
  const ratio = geometry.connections.length / Math.max(1, geometry.points.length);
  // Colors for glass and locks, drawn from the same stream and spread evenly: never more of one color
  // than the cap, or than a third of the marks when there are more than three times the cap.
  const tally: Record<OrdinaryColor, number> = { red: 0, blue: 0, green: 0 };
  const marks = request.parts.filter((part) => part.kind === 'stained' || part.kind === 'fading' || part.kind === 'locked').reduce((sum, part) => sum + Math.max(0, part.units), 0);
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
  const ordered = [...request.parts.filter((part) => !GROOVES.includes(part.kind)), ...request.parts.filter((part) => GROOVES.includes(part.kind))];
  for (const part of ordered) {
    if (part.units <= 0) continue;
    if (GROOVES.includes(part.kind)) {
      const count = part.connections ?? Math.max(1, Math.round(part.units * ratio));
      const taken = new Set([...overlay.severed, ...overlay.discord, ...(overlay.ratchet ?? [])].map(([a, b]) => edgeKey(a, b)));
      // A Discord means nothing at a closed end, and never touches a colored point.
      const avoid = new Set<number>(part.kind === 'discord'
        ? [...overlay.sealed, ...(overlay.offering ?? []), ...overlay.seals.map((seal) => seal.pos), ...overlay.stained.map((point) => point.pos), ...overlay.locked.map((point) => point.pos), ...overlay.alternating]
        : part.kind === 'ratchet' ? [...overlay.sealed, ...(overlay.offering ?? []), ...overlay.seals.map(s => s.pos), ...overlay.bound] : []);
      const open = geometry.connections.filter(([a, b]) => !taken.has(edgeKey(a, b)) && !avoid.has(a) && !avoid.has(b)
        && (part.kind !== 'ratchet' || geometry.millsAt[a].some(id => geometry.mills[id].includes(b))));
      if (open.length < count) return { rng: cursor, overlay: null };
      const mixed = shuffle(cursor, open);
      cursor = mixed.rng;
      const chosen = mixed.items.slice(0, count).map(([a, b]) => [a, b] as [number, number]);
      if (part.kind === 'severance') overlay.severed.push(...chosen);
      else if (part.kind === 'ratchet') {
        overlay.ratchet = chosen.map(([a, b]) => {
          const flip = nextInt(cursor, 2);
          cursor = flip.rng;
          return flip.value ? [a, b] : [b, a];
        });
      } else overlay.discord.push(...chosen);
      continue;
    }
    if (part.kind === 'weir') {
      // On the rotating board only arc-to-arc crossings travel with the socket.
      const chosen = take(everywhere.filter(pos => geometry.millsAt[pos].length === 2
        && (geometry.id !== 'firmament' || pos % 2 === 0)), part.units);
      if (chosen.length < part.units) return { rng: cursor, overlay: null };
      overlay.weir = chosen.map(pos => {
        const line = pick(cursor, geometry.millsAt[pos]);
        cursor = line.rng;
        return { pos, to: line.item };
      });
      continue;
    }
    if (part.kind === 'insulated') {
      // Insulation only means something where two lines meet.
      const chosen = take(everywhere.filter((pos) => (geometry.millsAt[pos]?.length ?? 0) >= 2), part.units);
      if (chosen.length < part.units) return { rng: cursor, overlay: null };
      overlay.insulated.push(...chosen);
      continue;
    }
    const chosen = take(everywhere, part.units);
    const pointKind = POINT_MARKS.find(k => k === part.kind);
    if (pointKind) overlay[pointKind] = chosen;
    else if (part.kind === 'fading') overlay.stained.push(...chosen.map(pos => ({ pos, color: colorFor(), fading: true })));
    else if (part.kind === 'sealed') overlay.sealed.push(...chosen);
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
  const closed = new Set<number>([...overlay.sealed, ...(overlay.offering ?? []), ...overlay.seals.map((seal) => seal.pos)]);
  const open = new Set(everywhere.filter((pos) => !closed.has(pos)));
  const order = shuffle(cursor, overlay.seals.map((_, index) => index));
  cursor = order.rng;
  const given: SealKind[] = [];
  for (const index of order.items) {
    const seal = overlay.seals[index];
    const feasible = SEAL_KINDS.filter(kind =>
      (source.degree ?? 0) >= (MARK_DEGREE[kind] ?? 0)
      && (kind !== 'sacrificial' || canSacrifice(source.stones ?? [], sup))
      && sealFeasible(kind, open, geometry, overlay, sup));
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

/** Whether the line can be formed at all: no point of it is closed for good, and some color can take it. */
function formable(geometry: BoardGeometry, millId: number, overlay: Overlay): boolean {
  return !geometry.mills[millId].some((pos) => overlay.sealed.includes(pos))
    && ORDINARY_COLORS.some((color) => lineAccepts(geometry, millId, color, overlay));
}

/**
 * Whether a Seal's condition can be met with these points open. This is structure only: it never
 * asks whether the practitioner's stones happen to suit it.
 */
export function sealFeasible(
  kind: SealKind,
  open: ReadonlySet<number>,
  geometry: BoardGeometry,
  overlay: DegreeMarks & Pick<Overlay, 'severed' | 'bound' | 'insulated' | 'fracture'> & Partial<Pick<Overlay, 'stained' | 'locked' | 'discord'>>,
  sup: Suppression,
): boolean {
  const mills = millsWithin(open, geometry);
  if (kind === 'sacrificial') return mills.some(id => ORDINARY_COLORS.some(color => lineAccepts(geometry, id, color, overlay)));
  if (kind === 'pilgrim') {
    if (sup.fixed) return false;
    const cut = new Set(overlay.severed.map(([a,b]) => edgeKey(a,b)));
    return [...open].filter(pos => !overlay.bound.includes(pos) && geometry.neighbors[pos].some(to =>
      open.has(to) && !cut.has(edgeKey(pos,to)) && !overlay.ratchet?.some(([a,b]) => a === to && b === pos))).length >= 3;
  }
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
      return ORDINARY_COLORS.some((color) => lineAccepts(geometry, id, color, overlay) && line.some((pos) => {
        if (overlay.bound.includes(pos) || overlay.fracture.includes(pos)) return false;
        return geometry.neighbors[pos].some((to) => (
          open.has(to) && !line.includes(to) && !severed.has(edgeKey(pos, to))
          && !overlay.capstone?.includes(to)
          && !overlay.ratchet?.some(([a,b]) => edgeKey(a,b) === edgeKey(pos,to))
          && !overlay.locked?.some((lock) => lock.pos === to && lock.color !== color)
        ));
      }));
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
    for (const start of lines) {
      // With a Weir, the reachable set depends on the source.
      const seen = new Set<number>();
      const stack = [start];
      let size = 0;
      seen.add(start);
      while (stack.length) {
        const current = stack.pop()!;
        size += 1;
        for (const other of lines) {
          if (seen.has(other) || !sharing(current, other, geometry, overlay.insulated)) continue;
          if (overlay.weir?.some(w => w.to !== other && geometry.mills[current].includes(w.pos)
            && geometry.mills[other].includes(w.pos))) continue;
          seen.add(other);
          stack.push(other);
        }
      }
      if (size >= 3) return true;
    }
  }
  return false;
}

function entryFeasible(open: Set<number>, geometry: BoardGeometry, overlay: Overlay, sup: Suppression): boolean {
  const canStart = (p: number) => open.has(p) && !overlay.capstone?.includes(p) && !overlay.undercroft?.includes(p);
  for (const p of overlay.undercroft ?? []) {
    if (sup.fixed || !geometry.neighbors[p].some(from => canStart(from) && !overlay.bound.includes(from)
      && !overlay.severed.some(([a,b]) => edgeKey(a,b) === edgeKey(from,p))
      && !overlay.ratchet?.some(([a,b]) => a === p && b === from))) return false;
  }
  for (const p of overlay.capstone ?? []) {
    if (!geometry.millsAt[p].some(id => geometry.mills[id].every(q => q === p || canStart(q))
      && ORDINARY_COLORS.some(c => lineAccepts(geometry, id, c, overlay)))) return false;
  }
  return true;
}

/** Structural measurements of a configuration: what is usable, what can be opened, what still joins up. */
export function surveyOverlay(geometry: BoardGeometry, overlay: Overlay & Pick<MeasureChallenge, 'offered'>, sup: Suppression): Omit<ChallengeReport, 'budget' | 'attempts' | 'reduced'> & { sealsFeasible: boolean } {
  const all = geometry.points.map((point) => point.id);
  const pending = overlay.seals.filter((seal) => !seal.open);
  const closed = new Set<number>([...overlay.sealed, ...(overlay.offered ? [] : overlay.offering ?? []), ...pending.map((seal) => seal.pos)]);
  const open = new Set(all.filter((pos) => !closed.has(pos)));
  const usable = millsWithin(open, geometry);
  // Open every Seal whose condition can be met, again and again, until nothing more opens.
  const reach = new Set(open);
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
    ...POINT_MARKS.flatMap(kind => overlay[kind] ?? []),
    ...(overlay.weir ?? []).map(w => w.pos),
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
        if (overlay.capstone?.includes(pos) || overlay.undercroft?.includes(pos)) continue;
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
    connections: overlay.severed.length + overlay.discord.length + (overlay.ratchet?.length ?? 0),
    totalMills: geometry.mills.length,
    usableMills: usable.length,
    reachableMills: millsWithin(reach, geometry).length,
    rings: geometry.rings.filter((sides) => sides.every((id) => usableSet.has(id))).length,
    openPositions: open.size,
    largestRegion: largest,
    junctions: [...affected].filter((pos) => (geometry.millsAt[pos]?.length ?? 0) >= 2).length,
    colorMills,
    opening,
    // No circular Capstone prerequisites. A slide into an Undercroft must
    // have a usable origin even before a Seal opens.
    sealsFeasible: pending.length === 0 && entryFeasible(open, geometry, overlay, sup),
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
  source: MeasureSource,
  build: (rng: Rng, budget: number) => { rng: Rng; request: Request },
): { overlay: Overlay; report: ChallengeReport; kinds: AfflictionKind[] } {
  let cursor = rng;
  let attempts = 0;
  for (let units = budget; units >= 1; units--) {
    let planned = build(cursor, units);
    cursor = planned.rng;
    for (let attempt = 0; attempt < CHALLENGE_CONFIG.retries; attempt++) {
      // Try a different mix at this budget if the current one keeps failing validation.
      if (attempt > 0 && attempt % 8 === 0) {
        planned = build(cursor, units);
        cursor = planned.rng;
      }
      attempts += 1;
      const drawn = draw(cursor, geometry, planned.request, sup, source);
      cursor = drawn.rng;
      if (!drawn.overlay) continue;
      const survey = surveyOverlay(geometry, drawn.overlay, sup);
      if (!acceptable(survey, severity)) continue;
      // Check the worst phase too, with every unstable point closed.
      if (drawn.overlay.unstable.length) {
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

export function canSacrifice(stones: readonly Stone[], sup: Suppression): boolean {
  return stones.some(stone => {
    if (stone.spectral) return false;
    const cut = (type: 'unstable' | 'hematite') => stone.type === type || stone.enhancements?.includes(type);
    if (cut('unstable') && (!sup.inscriptions || cut('hematite'))) return true;
    return (stone.intrinsic === 'ember' || stone.intrinsic === 'eclipse')
      && (cut('hematite') || (!sup.innate && stone.intrinsic !== sup.pale));
  });
}

export interface MeasureSource extends ScheduleSource {
  degree?: number;
  stones?: readonly Stone[];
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
 * The Workshop locks this seeded draw before shopping. Only the Sacrificial Seal
 * reads the stones in the Attempt, to avoid offering an impossible condition.
 */
export function prepareMeasure(source: MeasureSource, round: number, force: MeasureForce = {}): MeasureChallenge {
  const geometry = boardOf(source.boardId);
  const omens = force.omens ?? (force.kinds || force.severity !== undefined ? [] : omensAt(source, source.seed, round));
  const pale = omens.includes('pale-stone') ? source.pale : null;
  const sup = suppressionOf(omens, pale);
  let rng = streamOf(source.seed, STREAM.placement, round);
  const tier = omens.length ? tierAt(round) ?? OMEN_DEFS[omens[0]].tier : null;
  const scheduled = force.omens === undefined && force.severity === undefined && !force.kinds;
  const step = scheduled ? afflictionsAt(round, source.degree) : undefined;
  let severity: Severity | null = force.omens !== undefined
    ? null
    : force.severity !== undefined
      ? force.severity
      : force.kinds ? 'moderate' : severityAt(source.seed, round, source.enabled, source.degree);
  let overlay = emptyOverlay();
  let kinds: AfflictionKind[] = [];
  let report: ChallengeReport | null = null;
  const points = geometry.points.length;

  const boards = omens.map((id) => OMEN_DEFS[id].board).filter((board): board is NonNullable<typeof board> => !!board);
  if (boards.length) {
    const board = boards[0];
    severity = board.kind === 'ninth-seal' ? 'final' : 'minor';
    const size = board.kind === 'severance' ? geometry.connections.length : points;
    const fraction = board.fraction + (board.kind === 'ninth-seal' ? extraShare(round) : 0);
    const units = Math.max(1, Math.round(size * fraction));
    const made = generate(rng, geometry, severity, units, sup, source, (cursor, budget) => {
      if (board.kind === 'sealed') return { rng: cursor, request: { severity: 'minor', parts: [{ kind: 'sealed', units: budget }] } };
      if (board.kind === 'severance') {
        return { rng: cursor, request: { severity: 'minor', parts: [{ kind: 'severance', units: budget, connections: budget }] } };
      }
      const sealedUnits = Math.floor(budget * 2 / 3);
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
    const made = generate(rng, geometry, level, counted.count, sup, source, (cursor, budget) => {
      if (!forced?.length) return plan(cursor, level, budget, sup, scheduled ? round : null, source.degree ?? 0, step);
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
    ...(omens.includes('unfinished-figure') ? { figure: figureLines(source.boardId, source.seed + round, (id) => formable(geometry, id, overlay)) } : {}),
    steps: 0,
    rng: streamOf(source.seed, STREAM.dynamic, round),
    report,
  };
}

/** A Measure with nothing on it, for fixtures and Attempts without challenges. */
export function clearMeasure(round: number, boardId: BoardId = 'classic'): MeasureChallenge {
  return prepareMeasure({ seed: 0, boardId, enabled: false, schedule: [], pale: 'gold', combinedFrom: null }, round);
}

/** The Measure with its board measured again, once something on it opens before the first action. */
export function surveyAgain(challenge: MeasureChallenge, boardId: BoardId): MeasureChallenge {
  const { sealsFeasible: _ok, ...measured } = surveyOverlay(boardOf(boardId), challenge, suppressionFor(challenge));
  return { ...challenge, report: { ...challenge.report, ...measured } };
}

/** Whether the Measure's marks are an Omen's own (Missing Points, Severance, The Ninth Seal): The Black Key cannot lift them. */
export function omenMarked(challenge: MeasureChallenge | null | undefined): boolean {
  return !!challenge?.omens.some((id) => !!OMEN_DEFS[id].board);
}

/* ───────────── the effective board ───────────── */

export function suppressionFor(challenge: MeasureChallenge | null | undefined): Suppression {
  const rules = suppressionOf(challenge?.omens ?? [], challenge?.pale ?? null);
  switch (challenge?.bargain) {
    case 'research':
      rules.instrument = 'closed';
      rules.hand += TERMS.research.reward.slots;
      break;
    case 'quiet': rules.resonance = true; break;
    case 'time': rules.actions -= 3; break;
    case 'hand':
      rules.hand--;
      rules.actions += TERMS.hand.reward.actions;
      break;
  }
  return rules;
}

/** Instability turns on every third completed action: open, then sealed, then open again. */
export function instability(challenge: MeasureChallenge): { closed: boolean; left: number } {
  const steps = challenge.steps;
  return { closed: Math.floor(steps / 3) % 2 === 1, left: 3 - (steps % 3) };
}

/** Instability suspends occupied points too. The physical board keeps their stones until reopening. */
export function inactivePoints(challenge: MeasureChallenge | null | undefined): readonly number[] {
  return challenge?.unstable?.length && instability(challenge).closed ? challenge.unstable : [];
}

/** Points that cannot be used right now. */
export function closedPoints(challenge: MeasureChallenge | null | undefined, board: readonly (Stone | null)[]): Set<number> {
  const closed = new Set<number>();
  if (!challenge) return closed;
  if (!challenge.offered) for (const pos of challenge.offering ?? []) closed.add(pos);
  for (const pos of challenge.wet ?? []) closed.add(pos);
  for (const pos of challenge.sealed) closed.add(pos);
  for (const pos of challenge.vanished) closed.add(pos);
  for (const seal of challenge.seals) if (!seal.open) closed.add(seal.pos);
  for (const pos of challenge.cracked) if (!board[pos]) closed.add(pos);
  for (const pos of inactivePoints(challenge)) closed.add(pos);
  return closed;
}

export function isSevered(challenge: MeasureChallenge | null | undefined, a: number, b: number): boolean {
  if (!challenge) return false;
  if (challenge.ratchet?.some(([from, to]) => from === b && to === a)) return true;
  return challenge.severed.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

export function isBound(challenge: MeasureChallenge | null | undefined, pos: number): boolean {
  return !!challenge?.bound.includes(pos);
}

/* ───────────── after an action ───────────── */

/** Seals an action's scoring would open. Pure: previews read it too. */
export function sealsOpenedBy(challenge: MeasureChallenge | null | undefined, score: ActionScore): SealPoint[] {
  if (!challenge) return [];
  const recipients = new Set(score.resonance.map((award) => award.millId)).size;
  return challenge.seals.filter((seal) => {
    if (seal.open) return false;
    if (seal.kind === 'pilgrim') return (challenge.pilgrims?.length ?? 0) >= 3;
    if (seal.kind === 'sacrificial') return score.removed.length > 0 || score.returned.length > 0;
    // A mill kept from scoring is formed all the same.
    if (seal.kind === 'royal') return score.mills.length + score.suppressed.length + (score.held?.length ?? 0) >= 2;
    if (!score.mills.length) return false;
    switch (seal.kind) {
      case 'crimson': return score.mills.some((mill) => mill.color === 'red');
      case 'azure': return score.mills.some((mill) => mill.color === 'blue');
      case 'jade': return score.mills.some((mill) => mill.color === 'green');
      // A Bridge, and an Exchange that lands against a standing mill, are linked in shape.
      case 'harmonic': return score.mills.some(linksStanding);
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
  // An empty seat is no stone: nothing scored on it (The Empty Seat).
  const scored = new Set(score.mills.flatMap((mill) => geometry.mills[mill.millId].filter((pos) => pos !== mill.seat)));
  return challenge.fracture.filter((pos) => scored.has(pos) && !challenge.cracked.includes(pos));
}

/** The Measure once an action's scoring has opened its Seals and cracked its Fractures. */
function scoredMarks(challenge: MeasureChallenge, geometry: BoardGeometry, score: ActionScore): { challenge: MeasureChallenge; opened: SealPoint[]; cracked: number[] } {
  let next = challenge;
  const opened = sealsOpenedBy(challenge, score);
  if (opened.length) {
    const keys = new Set(opened.map((seal) => seal.pos));
    next = { ...next, seals: next.seals.map((seal) => (keys.has(seal.pos) ? { ...seal, open: true } : seal)) };
  }
  const cracked = cracksBy(challenge, score, geometry);
  if (cracked.length) next = { ...next, cracked: [...next.cracked, ...cracked].sort((a, b) => a - b) };
  return { challenge: next, opened, cracked };
}

/** Empty points nothing closes: the points The Vanishing may seal. */
function vacantPoints(challenge: MeasureChallenge, geometry: BoardGeometry, board: readonly (Stone | null)[]): number[] {
  const closed = closedPoints(challenge, board);
  return geometry.points.map((point) => point.id).filter((pos) => !board[pos] && !closed.has(pos));
}

/** Favor points on playable lines with stones already in place. Every vacant point stays in the draw. */
function vanishingWeight(
  pos: number,
  geometry: BoardGeometry,
  board: readonly (Stone | null)[],
  vacant: ReadonlySet<number>,
  challenge: MeasureChallenge,
  inscriptions: boolean,
): number {
  let strongest = 1;
  for (const millId of geometry.millsAt[pos]) {
    const line = geometry.mills[millId];
    if (line.some((point) => !board[point] && !vacant.has(point))) continue;

    let occupied = 0;
    const colors = new Set<OrdinaryColor>();
    for (const point of line) {
      const stone = board[point];
      if (!stone) continue;
      occupied++;
      const color = effectiveColor(stone, point, challenge.stained);
      if (color !== 'prismatic' && !isWildStone(stone, false, false, inscriptions)) colors.add(color);
    }
    if (occupied === 0 || colors.size > 1) continue;
    const candidates = colors.size ? colors : ORDINARY_COLORS;
    if (![...candidates].some((color) => lineAccepts(geometry, millId, color, challenge))) continue;
    strongest = Math.max(strongest, occupied === 2 ? 8 : 3);
  }
  return strongest;
}

/**
 * How many points The Vanishing will seal after an action: one for each mill it scores, while a vacant
 * point remains once the Seals it opens and the Fractures it cracks are read. Each seal takes only the
 * point it seals, so that is the fewer of the two. `board` is the board after any stone has left it, as
 * `settleMeasure` is given. Pure, and nothing is drawn: which points go is drawn when the action is made.
 */
export function vanishingSeals(
  challenge: MeasureChallenge | null | undefined,
  geometry: BoardGeometry,
  board: readonly (Stone | null)[],
  score: ActionScore | null,
): number {
  if (!challenge || !score || score.mills.length === 0 || !suppressionFor(challenge).vanishing) return 0;
  return Math.min(score.mills.length, vacantPoints(scoredMarks(challenge, geometry, score).challenge, geometry, board).length);
}

export function recordSlides(challenge: MeasureChallenge, ids: string[]): MeasureChallenge {
  if (!ids.length || !challenge.seals.some(s => s.kind === 'pilgrim' && !s.open)) return challenge;
  return { ...challenge, pilgrims: [...new Set([...(challenge.pilgrims ?? []), ...ids])].slice(0, 3) };
}

/** A vacancy made by a free step still needs a full action to dry. */
export function wetAsh(challenge: MeasureChallenge, board: readonly (Stone | null)[],
  before: readonly (Stone | null)[], landed: readonly (Stone | null)[], step: boolean): MeasureChallenge {
  if (!challenge.ash?.length) return challenge;
  const wet = challenge.ash.filter(p => !board[p] && (before[p] || landed[p] || (!step && challenge.wet?.includes(p))));
  return { ...challenge, wet };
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
  /** Whether a player action ends here and the instability clock turns. An event turns nothing. */
  step = true,
  change?: { before: readonly (Stone | null)[]; landed: readonly (Stone | null)[]; slides?: string[]; discard?: boolean },
): { challenge: MeasureChallenge; opened: SealPoint[]; vanished: number[]; cracked: number[] } {
  let next: MeasureChallenge = { ...challenge };
  if (change) {
    next = wetAsh(next, board, change.before, change.landed, step);
    if (change.discard && next.offering?.length) next.offered = true;
    if (change.slides) next = recordSlides(next, change.slides);
  }
  let opened: SealPoint[] = [];
  let cracked: number[] = [];
  const vanished: number[] = [];
  if (score) {
    ({ challenge: next, opened, cracked } = scoredMarks(next, geometry, score));
    if (next.ratchet?.length && !score.altarReplay) {
      // A suppressed mill still forms. Replays and resonance do not.
      const formed = [...score.mills.map(m => m.millId), ...score.suppressed, ...(score.held ?? [])];
      next.ratchet = next.ratchet.map(([a, b]) => formed.some(id =>
        geometry.mills[id].includes(a) && geometry.mills[id].includes(b)) ? [b, a] : [a, b]);
    }
    if (!score.altarReplay && score.mills.length && next.stained?.some(p => p.fading)) {
      // Resolve every line in the original colors. Turn each pane once per scoring line.
      next.stained = next.stained.map(mark => {
        if (!mark.fading) return mark;
        const turns = score.mills.filter(m => geometry.mills[m.millId].includes(mark.pos)).length;
        return turns ? { ...mark, color: alternationColor(ORDINARY_COLORS.indexOf(mark.color) + turns) } : mark;
      });
    }
    const rules = suppressionFor(challenge);
    if (rules.vanishing) {
      let rng = next.rng;
      const gone = [...next.vanished];
      for (let i = 0; i < score.mills.length; i++) {
        const vacant = vacantPoints({ ...next, vanished: gone }, geometry, board);
        if (vacant.length === 0) break;
        const available = new Set(vacant);
        const weights = new Map(vacant.map((pos) => [pos, vanishingWeight(pos, geometry, board, available, next, !rules.inscriptions)]));
        const drawn = pickWeighted(rng, vacant, (pos) => weights.get(pos) ?? 1);
        rng = drawn.rng;
        gone.push(drawn.item);
        vanished.push(drawn.item);
      }
      next = { ...next, rng, vanished: gone };
    }
  }
  if (step) next = { ...next, steps: challenge.steps + 1 };
  return { challenge: next, opened, vanished, cracked };
}

/**
 * Points an Omen or Affliction touches, for the board inspector and the debug panel. A Discord is
 * laid on a groove but rules who may enter its two ends, so both ends count; a Severance rules only
 * the slide along it, so its ends do not.
 */
export function affectedPoints(challenge: MeasureChallenge): number[] {
  return [...new Set([
    ...challenge.sealed,
    ...challenge.seals.map((seal) => seal.pos),
    ...challenge.dormant,
    ...challenge.bound,
    ...POINT_MARKS.flatMap(kind => challenge[kind] ?? []),
    ...(challenge.weir ?? []).map(w => w.pos),
    ...challenge.insulated,
    ...challenge.fracture,
    ...challenge.unstable,
    ...(challenge.stained ?? []).map((point) => point.pos),
    ...(challenge.locked ?? []).map((point) => point.pos),
    ...(challenge.alternating ?? []),
    ...(challenge.discord ?? []).flat(),
    ...challenge.vanished,
  ])].sort((a, b) => a - b);
}

/** Rewards for keeping an Omen Measure. The Final Omen at the Ninth is rewarded by the Attempt itself. */
export function omenReward(challenge: MeasureChallenge, degree = 0): { money: number; relics: number } {
  const { money, relics } = fullReward(challenge);
  return { money: Math.max(0, money - (degree >= 14 ? 2 : 0)), relics };
}

function fullReward(challenge: MeasureChallenge): { money: number; relics: number } {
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
