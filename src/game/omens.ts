import { BALANCE, targetForRound } from './defs';
import type { IntrinsicId, OmenId, OmenTier, Suppression } from './types';

/** The Hollow's word on the Ninth's lowered target, or nothing when the Ninth keeps its standard one. */
export function hollowNinthNote(): string {
  const lowered = BALANCE.hollowNinthTarget;
  return lowered == null ? '' : ` When it falls on the Ninth, that Measure's target is ${lowered} instead of ${targetForRound(9)}.`;
}

/**
 * The Omens: unexplained phenomena met during an Attempt. Each one states its rule plainly; the
 * observation beneath it is flavor and never needed to understand the rule. An Omen suppresses
 * effects for one Measure and never deletes or permanently changes anything the practitioner owns.
 */

/** A physical part of an Omen, laid on the board before the Measure starts. */
export interface OmenBoard {
  kind: 'sealed' | 'severance' | 'ninth-seal';
  /** Share of points (or of movement connections, for a Severance) affected. */
  fraction: number;
}

export interface OmenDef {
  id: OmenId;
  tier: OmenTier;
  name: string;
  /** The rule, stated plainly. This is what the scoring code implements. */
  effect: string;
  /** The systems it touches, for the reveal and the introduction. */
  affects: string[];
  /** A note left by an earlier practitioner, sometimes signed with a name and a school. Flavor only. */
  observation: string;
  /** What its illustration shows, for screen readers and the art bible. */
  motif: string;
  rules: Partial<Suppression>;
  board?: OmenBoard;
}

const omen = (def: OmenDef): OmenDef => def;

export const OMEN_DEFS: Record<OmenId, OmenDef> = {
  /* ───────────── Lesser Omens: Measure III ───────────── */
  'short-measure': omen({
    id: 'short-measure',
    tier: 'lesser',
    name: 'The Short Night',
    effect: 'Begin the Measure with 3 fewer actions.',
    affects: ['Actions'],
    observation: 'I turned the glass at the usual hour. It had already run a little way, and the dawn came early.',
    motif: 'An almost empty hourglass.',
    rules: { actions: -3 },
  }),
  'missing-points': omen({
    id: 'missing-points',
    tier: 'lesser',
    name: 'The Unlit Points',
    effect: 'About one point in eight begins the Measure sealed. No stone can be placed or moved onto a sealed point, and its engravings are inactive.',
    affects: ['The board'],
    observation: 'The diagram was correct, yet some of its intersections would not take a stone. No light fell on them.',
    motif: 'A geometrical diagram with absent intersections.',
    rules: {},
    board: { kind: 'sealed', fraction: 0.1 },
  }),
  'empty-hand': omen({
    id: 'empty-hand',
    tier: 'lesser',
    name: 'The Empty Hand',
    effect: 'Your hand has room for one stone fewer this Measure. The stones you own are unchanged.',
    affects: ['Your hand'],
    observation: 'I reached for the fourth stone and found my hand would not close around it.',
    motif: 'An illustrated hand with one folded finger.',
    rules: { hand: -1 },
  }),
  severance: omen({
    id: 'severance',
    tier: 'lesser',
    name: 'The Snapped Threads',
    effect: 'About one groove in eight is cut. Stones cannot slide along a cut groove. A mill on a line through it still scores.',
    affects: ['Movement'],
    observation: 'The groove was there under my finger. The stone would not follow it, as a bead will not follow a snapped thread.',
    motif: 'A broken engraved line.',
    rules: {},
    board: { kind: 'severance', fraction: 0.1 },
  }),
  fading: omen({
    id: 'fading',
    tier: 'lesser',
    name: 'The Thinning Smoke',
    effect: 'When a mill forms again on a line that has already scored this Measure, it scores half its direct points, after multipliers, rounded down.',
    affects: ['Restoration'],
    observation: 'Each time I repeated the figure it was a little fainter, like the smoke of a fire that has been lit too often.',
    motif: 'A repeating pattern gradually losing its ink.',
    rules: { fading: true },
  }),
  stillness: omen({
    id: 'stillness',
    tier: 'lesser',
    name: 'The Still Air',
    effect: 'A mill formed by moving a stone scores half its direct points, after multipliers, rounded down. Mills formed by placing are not affected.',
    affects: ['Movement scoring', 'Exchange'],
    observation: 'Whatever I moved arrived tired. What I set down fresh was as it always is. No air moved in the room.',
    motif: 'A suspended, motionless pendulum.',
    rules: { stillness: true },
  }),
  waning: omen({
    id: 'waning',
    tier: 'lesser',
    name: 'The Waning Moon',
    effect: 'Resonance passes on only half its usual retention, after every bonus to retention. Flat bonuses to resonance are not affected.',
    affects: ['Resonance'],
    observation: 'The sound passed between the stones, but it arrived thinner than it left. Outside, the moon was in its last quarter.',
    motif: 'A diminishing harmonic wave.',
    rules: { waning: true },
  }),
  'pale-stone': omen({
    id: 'pale-stone',
    tier: 'lesser',
    name: 'The Pale Stone',
    effect: 'One nature, named when this Omen is revealed, loses its ability for the Measure. A Mirror cannot copy the lost ability.',
    affects: ['One nature\'s ability'],
    observation: 'Only those of one kind had changed. I could not say why those.',
    motif: 'A stone drained of its ordinary appearance.',
    rules: {},
  }),
  'dimmed-instrument': omen({
    id: 'dimmed-instrument',
    tier: 'lesser',
    name: 'The Tarnish',
    effect: 'Every number your device adds is halved, rounded down. The Automaton gives no action back, and still begins each Measure with its penalty. The Prism is not affected. The Reckoner adds half of what it has learned and learns half as much.',
    affects: ['Device'],
    observation: 'It worked, but as if from further away. By morning the brass had darkened, and no polish would lift it.',
    motif: 'A device partly obscured by shadow.',
    rules: { instrument: 'dimmed' },
  }),

  /* ───────────── Greater Omens: Measure VI ───────────── */
  'broken-serpent': omen({
    id: 'broken-serpent',
    tier: 'greater',
    name: 'The Broken Serpent',
    effect: 'Each line can score as a direct mill only once this Measure. A mill formed again scores nothing, sends no resonance and is no Restoration. The line can still receive resonance.',
    affects: ['Restoration', 'Mills formed again'],
    observation: 'What had been accomplished once could not be accomplished again. The serpent around my board had let go of its tail. Hesper, of the Serpent.',
    motif: 'An interrupted Ouroboros.',
    rules: { once: true },
  }),
  'great-silence': omen({
    id: 'great-silence',
    tier: 'greater',
    name: 'The Great Silence',
    effect: 'Resonance is inactive. No mill sends, passes on or receives it, and nothing that needs resonance can happen.',
    affects: ['Resonance'],
    observation: 'The arrangement was correct. I repeated it three times, but no sound passed between the stones. We are sworn to silence at the Ninth Gate, and this was another kind. Sister Agathe.',
    motif: 'A silent bell within a harmonic diagram.',
    rules: { resonance: true },
  }),
  erasure: omen({
    id: 'erasure',
    tier: 'greater',
    name: 'The Unread Marks',
    effect: 'Every inscription is inactive. The inscriptions stay cut into their stones, and the stones still count as inscribed.',
    affects: ['Inscriptions'],
    observation: 'The marks were still there when I turned the stones to the lamp. They had simply stopped meaning anything, like a page after the Great Forgetting.',
    motif: 'A stone whose inscriptions are being removed.',
    rules: { inscriptions: true },
  }),
  'closed-eye': omen({
    id: 'closed-eye',
    tier: 'greater',
    name: 'The Closed Eye',
    effect: 'Your device is inactive this Measure, for better and for worse. Nothing it has learned is lost.',
    affects: ['Device'],
    observation: 'I continued without the device. By evening I had discovered another arrangement. Joost, of the Lodge of Wheels.',
    motif: 'A closed eye within an engraved circle.',
    rules: { instrument: 'closed' },
  }),
  'fixed-form': omen({
    id: 'fixed-form',
    tier: 'greater',
    name: 'The Fixed Stars',
    effect: 'Stones cannot be moved once placed. Placing and discarding are not affected.',
    affects: ['Movement', 'Exchange'],
    observation: 'Each stone stayed precisely where I set it, like the fixed stars, which the Magi said are nailed to the outermost wheel.',
    motif: 'A rigid geometric lattice.',
    rules: { fixed: true },
  }),
  'false-geometry': omen({
    id: 'false-geometry',
    tier: 'greater',
    name: 'The False Geometry',
    effect: 'Every formation scores at mastery level I this Measure, and no breakthrough multiplies it. Your mastery and breakthroughs are not lost, and each formation you score still earns practice.',
    affects: ['Formation mastery'],
    observation: 'I checked the figure against my notes, and then against the oldest copy in the House of Lamps. All were correct, and none of them agreed. Samira the Scribe.',
    motif: 'A subtly contradictory mathematical diagram.',
    rules: { formations: 'level-one' },
  }),
  unison: omen({
    id: 'unison',
    tier: 'greater',
    name: 'The Unison',
    effect: 'Spectrum cannot score. Mills of every color still score as usual.',
    affects: ['Spectrum'],
    observation: 'Three colors stood on the board, and the board heard only one.',
    motif: 'Three colored forms converging into one.',
    rules: { spectrum: true },
  }),
  'broken-circle': omen({
    id: 'broken-circle',
    tier: 'greater',
    name: 'The Unclosed Ring',
    effect: 'A Perfect Ring cannot score. Its four mills still score as usual.',
    affects: ['Perfect Ring'],
    observation: 'I closed the square, and it did not close.',
    motif: 'An incomplete square ring engraving.',
    rules: { ring: true },
  }),
  division: omen({
    id: 'division',
    tier: 'greater',
    name: 'The Narrow Door',
    effect: 'When one action forms several mills, only the mill with the highest direct score scores; on a tie, the mill on the lower line. The others still stand, have not scored, and score if they are broken and formed again.',
    affects: ['Double Mills'],
    observation: 'Two lines closed under my hand. Only one of them answered.',
    motif: 'One line highlighted among several interrupted forms.',
    rules: { division: true },
  }),
  extinguished: omen({
    id: 'extinguished',
    tier: 'greater',
    name: 'The Guttering Fire',
    effect: 'No stone scores more than once in a mill: no Eternal, Ember, Echo, Returning Note or any other second scoring. An Ember still burns out after it scores.',
    affects: ['Scoring again'],
    observation: 'One flame was left. It did not catch on anything. The Magi wrote down this sign before any other.',
    motif: 'A single remaining candle flame.',
    rules: { retriggers: true },
  }),

  /* ───────────── Final Omens: Measure IX ───────────── */
  'black-sun': omen({
    id: 'black-sun',
    tier: 'final',
    name: 'The Black Sun',
    effect: 'Every nature\'s ability is inactive. Every stone still scores its base value, and still has its inscriptions and its nature.',
    affects: ['Every nature\'s ability'],
    observation: 'At first I believed the stones had been exchanged. Their markings were unchanged. The Magi saw this sun once, on the night the Nine Fires went out.',
    motif: 'A dark solar disk with a faint surrounding corona.',
    rules: { innate: true },
  }),
  hollow: omen({
    id: 'hollow',
    tier: 'final',
    name: 'The Hollow',
    // Read when shown, so it follows the balance in play.
    get effect() {
      return `Every relic is inactive: no points, multiplier, retention, money, action or protection. You still own them all, and they work again when the Measure ends.${hollowNinthNote()}`;
    },
    affects: ['Relics'],
    observation: 'I laid each of my devices and relics upon the table. None answered, as if the hands that made them had never been.',
    motif: 'An empty geometric vessel.',
    rules: { relics: true },
  }),
  unwritten: omen({
    id: 'unwritten',
    tier: 'final',
    name: 'The Unwritten',
    effect: 'Every engraving on the board is inactive. The engravings stay cut into their points.',
    affects: ['Engravings'],
    observation: 'The surface was smooth wherever I had cut it. By morning the cuts were back. Brother Ivo, of the Ninth Gate.',
    motif: 'A blank engraved surface.',
    rules: { engravings: true },
  }),
  'great-forgetting': omen({
    id: 'great-forgetting',
    tier: 'final',
    name: 'The Great Forgetting',
    effect: 'Every formation bonus is inactive, at every level: no Simple, Double, Linked, Restoration, Exchange or Bridge bonus or penalty, no Spectrum, Equilibrium or Perfect Ring points, no breakthrough, and nothing that grows with mastery. Mills still score their stones, and each formation you score still earns practice.',
    affects: ['Formations', 'Mastery'],
    observation: 'I knew the names of the figures. I could no longer remember why they mattered. So it was in the House of Lamps, the winter every lamp went out at once.',
    motif: 'A manuscript whose text has faded.',
    rules: { formations: 'forgotten' },
  }),
  vanishing: omen({
    id: 'vanishing',
    tier: 'final',
    name: 'The Vanishing',
    effect: 'Each direct mill seals one empty point, chosen at random, for the rest of the Measure. No stone is ever removed.',
    affects: ['The board'],
    observation: 'One by one, the places became inaccessible. I had not anticipated how little of the board would remain. The Anchorite.',
    motif: 'A geometric board progressively disappearing.',
    rules: { vanishing: true },
  }),
  'ninth-seal': omen({
    id: 'ninth-seal',
    tier: 'final',
    name: 'The Ninth Seal',
    effect: 'Nearly a third of the board begins closed: some points are sealed for the Measure, and others carry Seals that open when their conditions are met.',
    affects: ['The board'],
    observation: 'I have copied the markings as faithfully as I am able. They are the seals of the ninth night, and Roshan cut them deepest.',
    motif: 'Nine elaborate interlocking seals.',
    rules: {},
    board: { kind: 'ninth-seal', fraction: 0.25 },
  }),
  unchanging: omen({
    id: 'unchanging',
    tier: 'final',
    name: 'The Unchanging',
    effect: 'Stones cannot be moved once placed, and each line can score as a direct mill only once this Measure.',
    affects: ['Movement', 'Exchange', 'Restoration'],
    observation: 'Nothing I had set down could be taken back, and nothing could be done twice.',
    motif: 'A solidified geometrical arrangement.',
    rules: { fixed: true, once: true },
  }),
  eclipse: omen({
    id: 'eclipse',
    tier: 'final',
    name: 'The Long Shadow',
    effect: 'Every multiplier on a single stone counts as ×1: from natures, inscriptions, engravings and relics alike. Flat bonuses and multipliers on the whole mill are not affected.',
    affects: ['Stone multipliers'],
    observation: 'The light came back slowly. The stones did not.',
    motif: 'Overlapping dark celestial disks.',
    rules: { eclipse: true },
  }),
  dissonance: omen({
    id: 'dissonance',
    tier: 'final',
    name: 'The Dissonance',
    effect: 'Resonance, your device and every second scoring of a stone are inactive together. Natures, inscriptions, engravings and relics still work.',
    affects: ['Resonance', 'Device', 'Scoring again'],
    observation: 'Every note I struck was answered by another, a little wrong. The Order sang the night office against it until morning.',
    motif: 'An interrupted, irregular musical pattern.',
    rules: { resonance: true, instrument: 'closed', retriggers: true },
  }),
  'alchemists-folly': omen({
    id: 'alchemists-folly',
    tier: 'final',
    name: 'The Alchemist\'s Folly',
    effect: 'Every inscription is inactive, and every stone scores as if its base value were 10. Base values are unchanged and count again when the Measure ends. Base value gained now lasts.',
    affects: ['Inscriptions', 'Base values'],
    observation: 'Years of preparation had altered the stones considerably. Yet upon the board, they behaved as they had on the day I acquired them. Every alchemist of the Serpent met this sign once.',
    motif: 'An alchemical vessel with ordinary, untransformed stones inside.',
    rules: { inscriptions: true, base: 10 },
  }),
};

export const OMEN_IDS = Object.keys(OMEN_DEFS) as OmenId[];

export const OMEN_POOLS: Record<OmenTier, OmenId[]> = {
  lesser: OMEN_IDS.filter((id) => OMEN_DEFS[id].tier === 'lesser'),
  greater: OMEN_IDS.filter((id) => OMEN_DEFS[id].tier === 'greater'),
  final: OMEN_IDS.filter((id) => OMEN_DEFS[id].tier === 'final'),
};

export const TIER_NAMES: Record<OmenTier, string> = {
  lesser: 'Lesser Omen',
  greater: 'Greater Omen',
  final: 'Final Omen',
};

/** Natures The Pale Stone can silence. A plain Stone has no innate ability to lose. */
export const PALE_TYPES: readonly IntrinsicId[] = ['gold', 'ruby', 'ember', 'mirror', 'crown', 'void', 'eternal', 'trickster', 'phantom'];

/**
 * Pairs that may share a Measure far Beyond the Ninth. Each pair threatens two different systems;
 * none is redundant (The Dissonance already holds The Great Silence) or contradictory.
 */
export const COMBINED_OMENS: readonly (readonly [OmenId, OmenId])[] = [
  ['hollow', 'fixed-form'],
  ['black-sun', 'great-silence'],
  ['vanishing', 'erasure'],
  ['eclipse', 'broken-serpent'],
  ['unwritten', 'closed-eye'],
  ['hollow', 'division'],
  ['great-forgetting', 'extinguished'],
  ['alchemists-folly', 'great-silence'],
  ['ninth-seal', 'erasure'],
  ['dissonance', 'fixed-form'],
  ['unchanging', 'closed-eye'],
  ['black-sun', 'unison'],
];

export const NO_SUPPRESSION: Suppression = {
  innate: false,
  pale: null,
  inscriptions: false,
  relics: false,
  engravings: false,
  instrument: null,
  resonance: false,
  waning: false,
  retriggers: false,
  formations: null,
  spectrum: false,
  ring: false,
  once: false,
  fixed: false,
  division: false,
  eclipse: false,
  base: null,
  fading: false,
  stillness: false,
  vanishing: false,
  actions: 0,
  hand: 0,
};

/** Everything the given Omens suppress together. Stronger settings win; deltas add. */
export function suppressionOf(omens: readonly OmenId[], pale: IntrinsicId | null = null): Suppression {
  const out: Suppression = { ...NO_SUPPRESSION };
  for (const id of omens) {
    const rules = OMEN_DEFS[id]?.rules ?? {};
    for (const key of ['innate', 'inscriptions', 'relics', 'engravings', 'resonance', 'waning', 'retriggers', 'spectrum', 'ring', 'once', 'fixed', 'division', 'eclipse', 'fading', 'stillness', 'vanishing'] as const) {
      if (rules[key]) out[key] = true;
    }
    if (rules.instrument === 'closed' || (rules.instrument === 'dimmed' && out.instrument !== 'closed')) out.instrument = rules.instrument;
    if (rules.formations === 'forgotten' || (rules.formations === 'level-one' && out.formations !== 'forgotten')) out.formations = rules.formations;
    if (rules.base != null) out.base = rules.base;
    out.actions += rules.actions ?? 0;
    out.hand += rules.hand ?? 0;
    if (id === 'pale-stone') out.pale = pale;
  }
  return out;
}

/** The Omen's rule as written for this Attempt: The Pale Stone names its nature. */
export function omenEffect(id: OmenId, pale: IntrinsicId | null, names: Record<IntrinsicId, string>): string {
  if (id === 'pale-stone' && pale) {
    return `${names[pale]} stones lose their ability for the Measure. Their base values, colors and inscriptions are unchanged, and a Mirror cannot copy the lost ability.`;
  }
  return OMEN_DEFS[id].effect;
}
