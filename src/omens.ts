import { AFFLICTION_DEFS, SEAL_DEFS, MARK_DEGREE, POINT_MARKS, instability, suppressionFor } from './game/challenge';
import { alternationColor, effectiveColor, stainAt, wildAt, type EntryContext } from './game/color';
import { ENGRAVING_DEFS, FORMATION_DEFS, FORMATION_IDS, STONE_DEFS, SAVED_STONE_TYPES, copies, enhancementsOf, stackName } from './game/defs';
import { INSTRUMENT_DEFS } from './game/instruments';
import { INTRINSIC_DEFS } from './game/intrinsic';
import { OMEN_DEFS, OMEN_IDS, TIER_NAMES, omenEffect } from './game/omens';
import { TERMS } from './game/propositions';
import { RELIC_DEFS } from './game/relics';
import { roman } from './art/notebook';
import type {
  AfflictionKind, EngravingId, FormationId, FormationLevels, InstrumentId, IntrinsicId, MeasureChallenge, OmenId, OrdinaryColor, Phase, RelicId, Stone, StoneType, Suppression,
} from './game/types';

/**
 * How the Omens and Afflictions are put into words on the table, in the Workshop and in the
 * margins. The rules themselves live in `game/omens.ts` and `game/challenge.ts`; this file only
 * reads them. Rules are always written plainly; observations are flavor, set apart.
 */

export { OMEN_DEFS, OMEN_IDS, TIER_NAMES };

/** The Measures of the first nine on which an Omen falls. */
export const OMEN_MEASURES: readonly number[] = [3, 6, 9];

const NATURE_NAMES = Object.fromEntries(Object.entries(INTRINSIC_DEFS).map(([id, def]) => [id, def.name])) as Record<IntrinsicId, string>;

/** "The Hollow", or "The Hollow and The Fixed Stars". */
export function omenNames(ids: readonly OmenId[]): string {
  return ids.map((id) => OMEN_DEFS[id].name).join(' and ');
}

/**
 * What an Attempt has in play, so that an Omen's rule can speak of those things and nothing else:
 * the instrument at the board, the natures and inscriptions among its stones, its relics, the
 * engravings cut into its board, and the formations it has studied.
 */
export interface RuleContext {
  instrument: InstrumentId;
  /** Stones of each nature among all your stones: bag, hand and board. */
  natures: Partial<Record<IntrinsicId, number>>;
  /** Acquired inscriptions present, in the Codex's order. */
  inscriptions: StoneType[];
  /** Stones carrying at least one acquired inscription. */
  inscribed: number;
  relics: RelicId[];
  /** Engravings cut into the board, in the Codex's order. */
  engravings: EngravingId[];
  /** Points carrying at least one engraving. */
  engraved: number;
  /** Points carrying an Echo engraving. */
  echoes: number;
  /** Formations studied past the first level. */
  studied: { id: FormationId; level: number }[];
}

export function ruleContext(
  stones: readonly Stone[],
  relics: readonly RelicId[],
  engravings: readonly (readonly EngravingId[])[],
  mastery: FormationLevels,
  instrument: InstrumentId,
): RuleContext {
  const natures: Partial<Record<IntrinsicId, number>> = {};
  const cut = new Set<StoneType>();
  let inscribed = 0;
  for (const stone of stones) {
    const nature = stone.intrinsic ?? 'stone';
    natures[nature] = (natures[nature] ?? 0) + 1;
    const marks = enhancementsOf(stone);
    if (marks.length) inscribed += 1;
    for (const type of marks) cut.add(type);
  }
  const engraved = new Set<EngravingId>();
  for (const marks of engravings) for (const id of marks) engraved.add(id);
  return {
    instrument,
    natures,
    inscriptions: SAVED_STONE_TYPES.filter((type) => cut.has(type)),
    inscribed,
    relics: [...relics],
    engravings: (Object.keys(ENGRAVING_DEFS) as EngravingId[]).filter((id) => engraved.has(id)),
    engraved: engravings.filter((marks) => marks.length > 0).length,
    echoes: engravings.filter((marks) => marks.includes('echo')).length,
    studied: FORMATION_IDS.filter((id) => (mastery[id] ?? 1) > 1).map((id) => ({ id, level: mastery[id] })),
  };
}

/** A key that changes whenever the tailored wording of any rule could. */
export function ruleKey(ctx: RuleContext | null | undefined): string {
  if (!ctx) return '';
  const natures = Object.entries(ctx.natures).map(([id, n]) => `${id}${n}`).join('.');
  return [ctx.instrument, natures, ctx.inscriptions.join('.'), ctx.inscribed, ctx.relics.join('.'), ctx.engravings.join('.'), ctx.engraved, ctx.echoes,
    ctx.studied.map((s) => `${s.id}${s.level}`).join('.')].join('|');
}

const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

function counted(n: number): string {
  return NUMBER_WORDS[n] ?? String(n);
}

function capital(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "A", "A and B", "A, B and C". */
function listed(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** Name a few things outright; past four, count them instead. */
function named(names: readonly string[], noun: string, count = names.length): string {
  return names.length <= 4 ? listed(names) : `all ${counted(count)} of your ${noun}`;
}

function has(ctx: RuleContext, nature: IntrinsicId): boolean {
  return (ctx.natures[nature] ?? 0) > 0;
}

/** Natures in play that have an ability of their own to lose. */
function abledNatures(ctx: RuleContext): string[] {
  return (Object.keys(INTRINSIC_DEFS) as IntrinsicId[]).filter((id) => id !== 'stone' && has(ctx, id)).map((id) => NATURE_NAMES[id]);
}

/** The relics that make a stone score more than once, and those that play a whole mill again. */
const STONE_AGAIN = ['the-returning-note', 'the-last-word', 'crossroads', 'the-collectors-eye', 'the-conjunction'] as const;
const MILL_AGAIN = ['three-principles', 'the-opposition', 'the-silver-diptych', 'the-first-stone', 'weavers-shuttle', 'ariadnes-spool', 'eurydices-farewell', 'sundial'] as const;

/** Those of a few relics that are owned, by name; past four, counted instead. */
function ownedOf(ctx: RuleContext, relics: readonly RelicId[]): string[] {
  const own = relics.filter((relic) => ctx.relics.includes(relic));
  return own.length <= 4 ? own.map((relic) => RELIC_DEFS[relic].name) : [`${counted(own.length)} of your relics`];
}

/** Everything in play that can make a stone score more than once. */
function extraActivations(ctx: RuleContext): string[] {
  const out: string[] = [];
  if (has(ctx, 'eternal')) out.push('your Eternal stones');
  if (has(ctx, 'ember')) out.push('your Ember stones');
  if (ctx.echoes) out.push(ctx.echoes === 1 ? 'the Echo engraving' : `${counted(ctx.echoes)} Echo engravings`);
  return [...out, ...ownedOf(ctx, STONE_AGAIN)];
}

/** "The Opposition makes", "The Opposition and Sundial make": a few names are plural on their own. */
function make(names: readonly string[]): string {
  return `${listed(names)} ${names.length === 1 && !/stones|engravings|Roads|Principles|relics/.test(names[0]) ? 'makes' : 'make'}`;
}

/** Everything in play that multiplies a single stone, which The Long Shadow sets at ×1. */
function stoneMultipliers(ctx: RuleContext): string[] {
  const group = (names: string[], one: string, many: string) => (names.length ? [`${names.length === 1 ? one : many}`.replace('#', listed(names))] : []);
  // The Crown nature's ×2 multiplies the whole mill, so The Long Shadow leaves it be.
  const natures = (['void'] as const).filter((nature) => has(ctx, nature)).map((nature) => NATURE_NAMES[nature]);
  const cuts = (['crown', 'onyx', 'obsidian', 'lapis', 'opal', 'unstable'] as const).filter((type) => ctx.inscriptions.includes(type)).map((type) => STONE_DEFS[type].name);
  const marks = (['royal', 'lens', 'prismatic'] as const).filter((id) => ctx.engravings.includes(id)).map((id) => ENGRAVING_DEFS[id].name.replace(/^The /, ''));
  const relics = (['the-single-cut', 'the-prodigy', 'the-colorless-crown', 'looking-glass'] as const).filter((relic) => ctx.relics.includes(relic)).map((relic) => RELIC_DEFS[relic].name);
  return [
    ...group(natures, 'your # stones', 'your # stones'),
    ...group(cuts, 'the # inscription', 'the # inscriptions'),
    ...group(marks, 'the # engraving', 'the # engravings'),
    ...relics,
  ];
}

const CLOSED: Record<InstrumentId, string> = {
  astrolabe: 'The Astrolabe is inactive this Measure: a mill on a new line earns no bonus.',
  carillon: 'The Carillon is inactive this Measure: it neither counts nor chimes.',
  balance: 'The Balance is inactive this Measure: color sets give no bonus and equal counts do not double mills.',
  automaton: 'The Automaton is inactive this Measure: it takes no actions at the start and gives none back.',
  prism: 'The Prism is inactive this Measure: no stone in your hand turns wild.',
  scribe: 'The Scribe is inactive this Measure: it draws no ink and writes nothing down. The strip already in it is not lost.',
  reckoner: 'The Reckoner is inactive this Measure: it adds nothing and learns nothing. Nothing it has learned is lost.',
};

/** The rule as it bears on this Attempt, or null where the plain wording already says only that. */
function tailored(id: OmenId, pale: IntrinsicId | null, ctx: RuleContext): string | null {
  // Mid-sentence a device is "the Astrolabe"; a relic or an Omen still begins with a capital.
  const instrument = INSTRUMENT_DEFS[ctx.instrument].name.replace(/^The /, 'the ');
  switch (id) {
    case 'missing-points':
      return ctx.engraved ? null : 'About one point in six begins the Measure sealed. No stone can be placed or moved onto a sealed point.';
    case 'pale-stone': {
      if (!pale) return null;
      const name = NATURE_NAMES[pale];
      const n = ctx.natures[pale] ?? 0;
      const mirror = pale !== 'mirror' && has(ctx, 'mirror') ? ' A Mirror cannot copy the lost ability.' : '';
      const yours = n === 0 ? `None of your stones is ${name} at present.` : `${capital(counted(n))} of your stones ${n === 1 ? 'is' : 'are'} ${name}.`;
      return `${name} stones lose their ability for the Measure. Their base values, colors and inscriptions are unchanged.${mirror} ${yours}`;
    }
    case 'dimmed-instrument':
      return CLOSED[ctx.instrument];
    case 'erasure': {
      if (!ctx.inscriptions.length) return 'Every inscription is inactive. None of your stones has one at present.';
      const names = ctx.inscriptions.map((type) => STONE_DEFS[type].name);
      return `Every inscription is inactive: ${named(names, 'inscriptions')}, on ${counted(ctx.inscribed)} of your stones. The stones still count as inscribed.`;
    }
    case 'false-geometry': {
      const lasts = 'Your mastery and breakthroughs are not lost, and each formation you score still earns practice.';
      if (!ctx.studied.length) return `Every formation scores at mastery level I this Measure, and no breakthrough multiplies it. ${lasts}`;
      const names = ctx.studied.map((s) => `${FORMATION_DEFS[s.id].name} (level ${roman(s.level)})`);
      return `Every formation scores at mastery level I this Measure, ${listed(names)} among them, and no breakthrough multiplies any of them. ${lasts}`;
    }
    case 'extinguished': {
      const sources = extraActivations(ctx);
      const ember = has(ctx, 'ember') ? ' An Ember still burns out after it scores.' : '';
      const mills = ownedOf(ctx, MILL_AGAIN);
      const again = mills.length ? ` ${make(mills)} no mill score again${sources.length ? '' : ' this Measure'}.` : '';
      if (!sources.length) return `No stone scores more than once in a mill this Measure.${again}`;
      return `No stone scores more than once in a mill: ${make(sources)} no stone score again this Measure.${again}${ember}`;
    }
    case 'black-sun': {
      const natures = abledNatures(ctx);
      const lost = natures.length ? `, so your ${listed(natures)} stones lose theirs this Measure` : '';
      return `Every nature's ability is inactive${lost}. Every stone still scores its base value, and still has its inscriptions and its nature.`;
    }
    case 'hollow': {
      if (!ctx.relics.length) return 'Every relic is inactive. You have none at present.';
      const names = [...new Set(ctx.relics)].map((relic) => stackName(RELIC_DEFS[relic].name, copies(ctx.relics, relic)));
      return `Every relic is inactive: ${named(names, 'relics', ctx.relics.length)}. No points, multiplier, retention, money, action or protection comes from ${ctx.relics.length === 1 ? 'it' : 'them'}. ${ctx.relics.length === 1 ? 'It works' : 'They work'} again when the Measure ends.`;
    }
    case 'unwritten': {
      if (!ctx.engraved) return 'Every engraving on the board is inactive. None has been cut yet.';
      const names = ctx.engravings.map((mark) => ENGRAVING_DEFS[mark].name);
      return `Every engraving on the board is inactive: ${named(names, 'engravings')}, on ${counted(ctx.engraved)} ${ctx.engraved === 1 ? 'point' : 'points'}. They work again when the Measure ends.`;
    }
    case 'eclipse': {
      const sources = stoneMultipliers(ctx);
      const note = ctx.relics.includes('the-returning-note') ? ' The Returning Note still counts ×5.' : '';
      return `Every multiplier on a single stone counts as ×1${sources.length ? `, including ${listed(sources)}` : ''}.${note} Flat bonuses and multipliers on the whole mill are not affected.`;
    }
    case 'dissonance': {
      const silent = [...STONE_AGAIN, ...MILL_AGAIN].filter((relic) => ctx.relics.includes(relic)).length;
      const others = new Set(ctx.relics).size - silent;
      const working = ['natures', ctx.inscriptions.length ? 'inscriptions' : '', ctx.engraved ? 'engravings' : '', others ? (silent ? 'other relics' : 'relics') : ''].filter(Boolean);
      const sources = extraActivations(ctx);
      const extra = sources.length ? `every second scoring of a stone (${listed(sources)})` : 'every second scoring of a stone';
      return `${listed(['Resonance', instrument, extra, ...ownedOf(ctx, MILL_AGAIN)])} are inactive together. Your ${listed(working)} still work.`;
    }
    case 'alchemists-folly': {
      const erased = ctx.inscriptions.length ? 'Every inscription is inactive, and every' : 'Every';
      return `${erased} stone scores as if its base value were 10. Base values are unchanged and count again when the Measure ends. Base value gained now lasts.`;
    }
    default:
      return null;
  }
}

/**
 * The rule of one Omen. Given what the Attempt has in play, it speaks only of those things: its
 * own instrument, the natures, inscriptions, relics and engravings it owns, the formations it has
 * studied. Without one (the Codex, the art bible) it gives the plain rule for every Attempt.
 */
export function omenRule(id: OmenId, pale: IntrinsicId | null, ctx?: RuleContext | null): string {
  if (ctx) {
    const text = tailored(id, pale, ctx);
    if (text) {
      if (!ctx.inscriptions.includes('hematite')) return text;
      // Avoid listing Hematite itself among the inscriptions the Omen disables.
      if (id === 'erasure') return 'Only stones bearing Hematite can use their inscriptions. The other stones still count as inscribed.';
      if (id === 'alchemists-folly') return 'Stones without Hematite score with a base value of 10 and inactive inscriptions. Permanent base values and gains are preserved.';
      return ['eclipse', 'black-sun', 'pale-stone'].includes(id) ? text + ' Stones bearing Hematite are exempt.' : text;
    }
  }
  return omenEffect(id, pale, NATURE_NAMES);
}

/** The Omen in a Measure that sets a given rule, for naming it beside what it silences. */
function culprit(measure: MeasureChallenge | null | undefined, test: (rules: Partial<Suppression>) => boolean): OmenId | null {
  if (!measure) return null;
  return measure.omens.find((id) => test(OMEN_DEFS[id].rules)) ?? null;
}

function during(id: OmenId | null): string {
  return id ? OMEN_DEFS[id].name : '';
}

/** A relic, still owned, doing nothing this Measure. */
export function relicNote(measure: MeasureChallenge | null | undefined): string | null {
  const id = culprit(measure, (rules) => !!rules.relics);
  return id ? `Inactive during ${during(id)}.` : null;
}

/**
 * Whether The Corpus Hermeticum doubles formation bonuses now: owned, and not silenced by an Omen of the
 * Measure in play (The Hollow silences it with every other relic). In the Workshop it answers again, for
 * the Measures ahead. The Ledger and the table's "Mastery increased" both read it, so they agree.
 */
export function rosettaDoubles(relics: readonly RelicId[], phase: Phase | 'none', measure: MeasureChallenge | null | undefined, spent: readonly RelicId[] = []): boolean {
  return relics.includes('the-rosetta-stone') && !(phase === 'playing' && (relicNote(measure) || (suppressionFor(measure).relicsOnce && spent.includes('the-rosetta-stone'))));
}

/** The inactive device stays on the case. */
export function instrumentNote(measure: MeasureChallenge | null | undefined): string | null {
  const closed = culprit(measure, (rules) => rules.instrument === 'closed');
  if (closed) return `Inactive during ${during(closed)}. Nothing it has learned is lost.`;
  return measure?.bargain === 'research' ? `Inactive this Measure. You traded it in ${TERMS.research.name}. Nothing it has learned is lost.` : null;
}

/** A stone's nature, silenced this Measure. */
export function natureNote(measure: MeasureChallenge | null | undefined, nature: IntrinsicId): string | null {
  if (nature === 'stone') return null;
  const black = culprit(measure, (rules) => !!rules.innate);
  if (black) return `Ability inactive during ${during(black)}.`;
  if (measure?.pale && measure.pale === nature) return `Ability inactive during ${OMEN_DEFS['pale-stone'].name}.`;
  return null;
}

/** Inscriptions, still cut into the stone, doing nothing this Measure. */
export function inscriptionNote(measure: MeasureChallenge | null | undefined): string | null {
  const id = culprit(measure, (rules) => !!rules.inscriptions);
  return id ? `Inscriptions inactive during ${during(id)}. They stay cut into the stone.` : null;
}

/** Engravings, still cut into the board, doing nothing this Measure. */
export function engravingNote(measure: MeasureChallenge | null | undefined): string | null {
  const id = culprit(measure, (rules) => !!rules.engravings);
  return id ? `Inactive during ${during(id)}. The engraving stays cut into the point.` : null;
}

/** Formation mastery as scoring reads it this Measure. */
/**
 * What an Omen does to one formation's mastery, for the Ledger: the effective level against the level
 * owned. Owned mastery and breakthroughs are never lost, and practice is still earned.
 */
export function masteryNote(measure: MeasureChallenge | null | undefined, level: number, breakthrough = 1): string | null {
  const owned = `Your mastery: level ${roman(level)}${breakthrough > 1 ? `, breakthrough ×${breakthrough}` : ''}.`;
  const forgotten = culprit(measure, (rules) => rules.formations === 'forgotten');
  if (forgotten) return `No formation bonus${breakthrough > 1 ? ' or breakthrough' : ''} during ${during(forgotten)}. ${owned} Practice is still earned.`;
  const false1 = culprit(measure, (rules) => rules.formations === 'level-one');
  if (false1 && (level > 1 || breakthrough > 1)) {
    return `Effective mastery: level I${breakthrough > 1 ? ', no breakthrough,' : ''} during ${during(false1)}. ${owned} Practice is still earned.`;
  }
  return null;
}

export function degreeNote(kind: keyof typeof MARK_DEGREE): string {
  const degree = MARK_DEGREE[kind];
  return degree ? ` From Degree ${roman(degree)}.` : '';
}

/** What one Affliction kind does, with its name. */
export function afflictionRule(kind: AfflictionKind): { name: string; effect: string } {
  return AFFLICTION_DEFS[kind];
}

export interface PointNote {
  name: string;
  text: string;
}

/**
 * Everything the Measure's challenge says about one point, for its tooltip. `board` is the board as
 * it stands, so a closed Instability or a cracked Fracture reads correctly.
 */
export function pointNotes(measure: MeasureChallenge | null | undefined, pos: number, board: readonly (Stone | null)[], neighbors: readonly number[] = [],
  engravings?: EntryContext['engravings'], wildIds: readonly string[] = [], mills: readonly (readonly number[])[] = [],
): PointNote[] {
  if (!measure) return [];
  const notes: PointNote[] = [];
  const add = (kind: AfflictionKind, extra = '') => notes.push({ name: AFFLICTION_DEFS[kind].name, text: `${AFFLICTION_DEFS[kind].effect}${extra ? ` ${extra}` : ''}` });
  if (measure.sealed.includes(pos)) {
    const omen = measure.omens.find((id) => OMEN_DEFS[id].board);
    add('sealed', omen ? `Laid by ${OMEN_DEFS[omen].name}.` : '');
  }
  if (measure.vanished.includes(pos)) notes.push({ name: 'Vanished', text: `${OMEN_DEFS.vanishing.name} sealed this point for the rest of the Measure. Its engravings are inactive until the Measure ends.` });
  const seal = measure.seals.find((entry) => entry.pos === pos);
  if (seal) {
    const def = SEAL_DEFS[seal.kind];
    notes.push({ name: def.name, text: seal.open ? `Opened. (${def.condition})` : `Closed. Opens by itself when you ${def.condition.charAt(0).toLowerCase()}${def.condition.slice(1)}` });
  }
  if (measure.dormant.includes(pos)) {
    const stone = board[pos];
    if (stone && enhancementsOf(stone).includes('hematite')) {
      notes.push({ name: AFFLICTION_DEFS.dormant.name, text: 'This stone bears Hematite and stays active. Engravings on this point remain dormant.' });
    } else add('dormant');
  }
  if (measure.bound.includes(pos)) add('binding');
  if (measure.insulated.includes(pos)) add('insulated');
  if (measure.fracture.includes(pos)) {
    const cracked = measure.cracked.includes(pos);
    add('fracture', cracked ? (board[pos] ? 'A stone has scored here: the point seals when it leaves.' : 'It has sealed.') : 'Nothing has scored here yet.');
  }
  if (measure.unstable.includes(pos)) {
    const phase = instability(measure);
    const turn = phase.left === 1 ? 'after the next action' : `after ${phase.left} more actions`;
    const now = phase.closed
      ? `Closed now. It opens ${turn}.`
      : `Open now. It seals ${turn}.`;
    add('unstable', now);
  }
  for (const kind of POINT_MARKS) {
    if (!measure[kind]?.includes(pos)) continue;
    if (kind === 'offering' && measure.offered) notes.push({ name: AFFLICTION_DEFS[kind].name, text: 'Opened by a discard.' });
    else add(kind, kind === 'ash' && measure.wet?.includes(pos) ? 'Closed now.' : '');
  }
  const weir = measure.weir?.find(w => w.pos === pos);
  if (weir) add('weir', mills[weir.to] && `Toward ${mills[weir.to].map(p => roman(p + 1)).join(', ')}.`);
  for (const [a, b] of measure.ratchet ?? []) {
    if (a === pos || b === pos) add('ratchet', `From ${roman(a + 1)} to ${roman(b + 1)}.`);
  }
  const cut = neighbors.filter(to => measure.severed.some(([a,b]) => a === pos && b === to || b === pos && a === to));
  if (cut.length) notes.push({ name: 'Severance', text: `${AFFLICTION_DEFS.severance.effect} (${cut.length === 1 ? 'one groove here' : `${cut.length} grooves here`})` });
  const rules = suppressionFor(measure);
  notes.push(...colorNotes(measure, pos, {
    measure, board, engravings: rules.engravings ? undefined : engravings, wildIds, inscriptions: !rules.inscriptions,
  }));
  return notes;
}

/** What Alternation asks for now and next, in words. */
export function alternationWords(steps: number): string {
  const now = alternationColor(steps);
  const next = alternationColor(steps + 1);
  const after = alternationColor(steps + 2);
  return `Now ${now}. After your next action, ${next}; then ${after}.`;
}

/** The rule of a color mark, with its color named. */
export function colorRule(kind: 'stained' | 'locked', color: OrdinaryColor): string {
  if (kind === 'stained') return `A stone here is ${color} while it stands here. Its own color returns when it leaves. A wild stone stays wild.`;
  return `Only ${color} stones or wild stones may enter this point, by placing or moving. A stone already here is not affected.`;
}

/**
 * Every color mark of a Measure in one line, for the Workshop where a cut is weighed against what is coming:
 * "Color Lock, blue at IV · Stained Glass, red at II, VII · Alternation at V, now red · Discord on I–II".
 * Empty when the Measure carries no color mark.
 */
export function colorMarksLine(measure: MeasureChallenge | null | undefined, label: (pos: number) => string): string {
  if (!measure) return '';
  const parts: string[] = [];
  for (const [kind, points] of [['stained', (measure.stained ?? []).filter(p => !p.fading)], ['fading', (measure.stained ?? []).filter(p => p.fading)], ['locked', measure.locked ?? []]] as const) {
    for (const color of ['red', 'blue', 'green'] as const) {
      const here = points.filter((point) => point.color === color).map((point) => label(point.pos));
      if (here.length) parts.push(`${AFFLICTION_DEFS[kind].name}, ${color} at ${here.join(', ')}`);
    }
  }
  const turn = measure.alternating ?? [];
  if (turn.length) parts.push(`${AFFLICTION_DEFS.alternating.name} at ${turn.map(label).join(', ')}, now ${alternationColor(measure.steps)}`);
  const discord = measure.discord ?? [];
  if (discord.length) parts.push(`${AFFLICTION_DEFS.discord.name} on ${discord.map(([a, b]) => `${label(a)}–${label(b)}`).join(', ')}`);
  return parts.join(' · ');
}

/**
 * What a Prismatic cut would do on a colored point of the coming Measure: a stone on it is wild, so it
 * passes a lock, the turn and Discord, and stays wild on glass. Empty anywhere else.
 */
export function prismaticCutNote(measure: MeasureChallenge | null | undefined, pos: number): string {
  if (!measure) return '';
  const passes: string[] = [];
  if ((measure.locked ?? []).some((point) => point.pos === pos)) passes.push('the Color Lock');
  if ((measure.alternating ?? []).includes(pos)) passes.push('Alternation');
  if ((measure.discord ?? []).some(([a, b]) => a === pos || b === pos)) passes.push('Discord');
  const glass = (measure.stained ?? []).some((point) => point.pos === pos);
  if (!passes.length && !glass) return '';
  const name = ENGRAVING_DEFS.prismatic.name;
  if (measure.dormant.includes(pos)) return `Dormancy disables ${name} here this Measure.`;
  if (suppressionFor(measure).engravings) return '';
  const entry = passes.length ? ` Any stone may enter here past ${passes.join(' and ')}.` : '';
  const tint = glass ? ' The stone stays wild under the glass.' : '';
  return `${name} is active here.${entry}${tint}`;
}

/** The color marks at one point, said plainly: the glass and what it does to the stone on it, a lock, the turn, a Discord. */
function colorNotes(measure: MeasureChallenge, pos: number, context: EntryContext): PointNote[] {
  const notes: PointNote[] = [];
  const stain = measure.stained ?? [];
  const stone = context.board[pos];
  const glass = stainAt(stain, pos);
  if (glass) {
    let now = '';
    if (stone && stone.color === glass) now = ` The stone here is ${glass} already.`;
    // Wild as scoring reads it: by nature, a Tourmaline inscription, the Prismatic engraving or a grant for now.
    else if (stone && wildAt(stone, pos, context)) now = ` The ${stone.color} stone here is tinted ${glass} and stays wild.`;
    else if (stone) now = ` The ${stone.color} stone here counts as ${glass} while it stands here.`;
    if (stain.some(p => p.pos === pos && p.fading)) notes.push({ name: 'Fading Glass', text: `Now ${glass}. ${AFFLICTION_DEFS.fading.effect}${now}` });
    else notes.push({ name: 'Stained Glass', text: `${colorRule('stained', glass)}${now}` });
  }
  const lock = (measure.locked ?? []).find((point) => point.pos === pos);
  if (lock) notes.push({ name: 'Color Lock', text: colorRule('locked', lock.color) });
  if ((measure.alternating ?? []).includes(pos)) {
    notes.push({ name: 'Alternation', text: `${AFFLICTION_DEFS.alternating.effect} ${alternationWords(measure.steps)}` });
  }
  const discord = (measure.discord ?? []).filter(([a, b]) => a === pos || b === pos).map(([a, b]) => (a === pos ? b : a));
  if (discord.length) {
    const facing = discord.flatMap((to) => {
      const other = context.board[to];
      if (!other || wildAt(other, to, context)) return [];
      return [effectiveColor(other, to, stain)];
    });
    const unique = [...new Set(facing)];
    const now = unique.length ? ` Across it now: ${unique.join(' and ')}, so ${unique.join(' and ')} stones cannot enter here unless wild.` : '';
    notes.push({ name: 'Discord', text: `${AFFLICTION_DEFS.discord.effect} (${discord.length === 1 ? 'one groove here' : `${discord.length} grooves here`})${now}` });
  }
  return notes;
}

export interface ChallengeLine {
  name: string;
  text: string;
  count?: number;
}

/** What a Measure carries, as a title and plain lines: for the Workshop notice, the plate and the end record. */
export function challengeSummary(measure: MeasureChallenge, ctx: RuleContext | null = null): { title: string; tier: string; lines: ChallengeLine[] } {
  if (measure.kind === 'omen') {
    const tier = measure.tier ? TIER_NAMES[measure.tier] : 'Omen';
    const lines: ChallengeLine[] = measure.omens.map((id) => ({ name: OMEN_DEFS[id].name, text: omenRule(id, measure.pale, ctx) }));
    return { title: omenNames(measure.omens), tier: measure.omens.length > 1 ? `${tier}s, together` : tier, lines };
  }
  if (measure.kind === 'affliction') {
    const lines: ChallengeLine[] = [];
    const counted = (kind: AfflictionKind, count: number) => {
      if (count > 0) lines.push({ name: AFFLICTION_DEFS[kind].name, text: AFFLICTION_DEFS[kind].effect, count });
    };
    counted('sealed', measure.sealed.length);
    counted('severance', measure.severed.length);
    counted('dormant', measure.dormant.length);
    counted('binding', measure.bound.length);
    counted('insulated', measure.insulated.length);
    counted('fracture', measure.fracture.length);
    if (measure.seals.length) {
      lines.push({
        name: measure.seals.length === 1 ? 'Seal' : 'Seals',
        text: measure.seals.map((seal) => `${SEAL_DEFS[seal.kind].name}: ${SEAL_DEFS[seal.kind].condition}`).join(' '),
        count: measure.seals.length,
      });
    }
    counted('unstable', measure.unstable.length);
    for (const kind of POINT_MARKS) counted(kind, measure[kind]?.length ?? 0);
    counted('weir', measure.weir?.length ?? 0);
    counted('ratchet', measure.ratchet?.length ?? 0);
    counted('stained', measure.stained?.filter(p => !p.fading).length ?? 0);
    counted('fading', measure.stained?.filter(p => p.fading).length ?? 0);
    counted('locked', measure.locked?.length ?? 0);
    counted('discord', measure.discord?.length ?? 0);
    counted('alternating', measure.alternating?.length ?? 0);
    const severity = measure.severity === 'minor' ? 'A minor Affliction' : measure.severity === 'moderate' ? 'A moderate Affliction' : measure.severity === 'final' ? 'A final Affliction' : measure.severity === 'endless' ? 'An endless Affliction' : 'A severe Affliction';
    return { title: severity, tier: 'Affliction', lines };
  }
  return { title: 'An ordinary Measure', tier: '', lines: [{ name: '', text: 'Nothing unusual has been recorded for it.' }] };
}

/** A compact name for the Measure's challenge, for the plate on the table. */
export function challengeLabel(measure: MeasureChallenge): string {
  if (measure.kind === 'omen') return omenNames(measure.omens);
  if (measure.kind === 'affliction') {
    return [...new Set(measure.afflictions)].map((kind) => AFFLICTION_DEFS[kind].name).join(' · ');
  }
  return '';
}
