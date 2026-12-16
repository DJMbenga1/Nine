import { BALANCE, targetForRound } from './defs';
import type { IntrinsicId, OmenId, OmenTier, Suppression } from './types';

/** The Hollow's word on the Ninth's lowered target, or nothing when the Ninth keeps its standard one. */
export function hollowNinthNote(): string {
  const lowered = BALANCE.hollowNinthTarget;
  return lowered == null ? '' : ` When it falls on the Ninth, that Measure's target is ${lowered} instead of ${targetForRound(9)}.`;
}

/**
 * The Omens: the board's defenses against being read (docs/lore.md). Each one states its rule plainly; the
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
  /** A note left by an earlier practitioner, unsigned: what it was like, and the appetite that let it in. Flavor only. */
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
    observation: 'I lingered over supper, and then over the fire. When I turned the glass, it had already run a little way, and the dawn came early.',
    motif: 'A supper table after a short night: the candle burned down, the glass run out unwatched, and a clock short of some hours.',
    rules: { actions: -3 },
  }),
  'missing-points': omen({
    id: 'missing-points',
    tier: 'lesser',
    name: 'The Unlit Points',
    effect: 'About one point in eight begins the Measure sealed. No stone can be placed or moved onto a sealed point, and its engravings are inactive.',
    affects: ['The board'],
    observation: 'I looked only at the points I meant to use. When I looked again, some of the others would not take a stone, and no light fell on them.',
    motif: 'A walled town at night, its streets laid out as the board, where a few lamps will not light and a lamplighter\'s lantern lights nothing.',
    rules: {},
    board: { kind: 'sealed', fraction: 0.1 },
  }),
  'empty-hand': omen({
    id: 'empty-hand',
    tier: 'lesser',
    name: 'The Empty Hand',
    effect: 'Your hand has room for one stone fewer this Measure. The stones you own are unchanged.',
    affects: ['Your hand'],
    observation: 'I reached for a fourth stone I did not need, and found that my hand would not close around it.',
    motif: 'An anatomical hand, palm up, with stones in it, one more that will not fit, and a key letter that points at nothing.',
    rules: { hand: -1 },
  }),
  severance: omen({
    id: 'severance',
    tier: 'lesser',
    name: 'The Snapped Threads',
    effect: 'About one groove in eight is cut. Stones cannot slide along a cut groove. A mill on a line through it still scores.',
    affects: ['Movement'],
    observation: 'I was in a hurry, and pulled. The groove was still there under my finger, and the stone would not follow it, as a bead will not follow a snapped thread.',
    motif: 'A dewy spider\'s web spun as the board, a few threads snapped; in its shadow on the wall every thread is whole.',
    rules: {},
    board: { kind: 'severance', fraction: 0.1 },
  }),
  fading: omen({
    id: 'fading',
    tier: 'lesser',
    name: 'The Thinning Smoke',
    effect: 'When a mill forms again on a line that has already scored this Measure, it scores half its direct points, after multipliers, rounded down.',
    affects: ['Restoration'],
    observation: 'I made the figure again because it had pleased me. Each time it was a little fainter, like any pleasure taken twice.',
    motif: 'Five prints of one smoker blowing a square smoke ring, each fainter than the last, except the ring.',
    rules: { fading: true },
  }),
  stillness: omen({
    id: 'stillness',
    tier: 'lesser',
    name: 'The Still Air',
    effect: 'A mill formed by moving a stone scores half its direct points, after multipliers, rounded down. Mills formed by placing are not affected.',
    affects: ['Movement scoring', 'Exchange'],
    observation: 'I had grown fond of where everything stood. Whatever I moved arrived tired, and no air moved in the room.',
    motif: 'A study the moment its air stopped: the pendulum, a sparrow, a falling cup, and a practitioner caught half a step from a row.',
    rules: { stillness: true },
  }),
  waning: omen({
    id: 'waning',
    tier: 'lesser',
    name: 'The Waning Moon',
    effect: 'Resonance passes on only half its usual retention, after every bonus to retention. Flat bonuses to resonance are not affected.',
    affects: ['Resonance'],
    observation: 'The Hermetic books say the soul gives back to the moon the power of growing and waning. That night I wanted more of everything, and the sound arrived thinner than it left.',
    motif: 'A night sea under seven moons, each smaller than the last, its swell dying away toward a jetty.',
    rules: { waning: true },
  }),
  'pale-stone': omen({
    id: 'pale-stone',
    tier: 'lesser',
    name: 'The Pale Stone',
    effect: 'One nature, named when this Omen is revealed, loses its ability for the Measure. A Mirror cannot copy the lost ability.',
    affects: ['One nature\'s ability'],
    observation: 'I had envied another student\'s stones all week. Only those of one kind had changed. I could not say why those, and then I could.',
    motif: 'A specimen drawer of twelve stones, one gone pale to its outline, and something looking from the dark at the back.',
    rules: {},
  }),
  'dimmed-instrument': omen({
    id: 'dimmed-instrument',
    tier: 'lesser',
    name: 'The Tarnish',
    effect: 'Every number your device adds is halved, rounded down. The Automaton gives no action back, and still begins each Measure with its penalty. The Prism is not affected. The Reckoner adds half of what it has learned and learns half as much.',
    affects: ['Device'],
    observation: 'I had polished the device to show it off. It worked, but as if from farther away. By morning the brass had darkened, and no polish would lift it.',
    motif: 'An armillary sphere half bright and half tarnished, the tarnish leaving the print of a hand on the table.',
    rules: { instrument: 'dimmed' },
  }),

  /* ───────────── Greater Omens: Measure VI ───────────── */
  'broken-serpent': omen({
    id: 'broken-serpent',
    tier: 'greater',
    name: 'The Broken Serpent',
    effect: 'Each line can score as a direct mill only once this Measure. A mill formed again scores nothing, sends no resonance and is no Restoration. The line can still receive resonance.',
    affects: ['Restoration', 'Mills formed again'],
    observation: 'I wanted the same line to pay twice. What had been accomplished once could not be accomplished again, and the serpent around my board let go of its tail.',
    motif: 'An ouroboros that has let go of its tail, which has grown a small head of its own.',
    rules: { once: true },
  }),
  'great-silence': omen({
    id: 'great-silence',
    tier: 'greater',
    name: 'The Great Silence',
    effect: 'Resonance is inactive. No mill sends, passes on or receives it, and nothing that needs resonance can happen.',
    affects: ['Resonance'],
    observation: 'I talked all evening, mostly about my own work. When at last I stopped, the stones had stopped too. The arrangement was correct, and no sound passed between them.',
    motif: 'A bell tower in section, a talker\'s words rising through it as a blank scroll and tied round the clapper.',
    rules: { resonance: true },
  }),
  erasure: omen({
    id: 'erasure',
    tier: 'greater',
    name: 'The Unread Marks',
    effect: 'Every inscription is inactive. The inscriptions stay cut into their stones, and the stones still count as inscribed.',
    affects: ['Inscriptions'],
    observation: 'I had cut so many marks to be admired that I had stopped reading them. The marks were still there when I turned the stones to the lamp. They had simply stopped meaning anything.',
    motif: 'A black stele whose gilded marks lift from their cuts as moths, while a scholar reads the empty rows.',
    rules: { inscriptions: true },
  }),
  'closed-eye': omen({
    id: 'closed-eye',
    tier: 'greater',
    name: 'The Closed Eye',
    effect: 'Your device is inactive this Measure, for better and for worse. Nothing it has learned is lost.',
    affects: ['Device'],
    observation: 'I had come to trust the device more than my own eyes. The board closed its eye, and I had to open mine. By evening I had found another arrangement.',
    motif: 'An eye in place of the sun, sewn shut and weeping shooting stars over an astronomer who has covered the device.',
    rules: { instrument: 'closed' },
  }),
  'fixed-form': omen({
    id: 'fixed-form',
    tier: 'greater',
    name: 'The Fixed Stars',
    effect: 'Stones cannot be moved once placed. Your hand has room for one extra stone. Placing and discarding are not affected.',
    affects: ['Movement', 'Exchange', 'Your hand'],
    observation: 'I had wished for certainty. Each stone stayed precisely where I set it, like the fixed stars, and I learned what I had wished for.',
    motif: 'A star atlas with every star nailed in place, and a practitioner on a ladder driving in one more.',
    rules: { fixed: true, hand: 1 },
  }),
  'false-geometry': omen({
    id: 'false-geometry',
    tier: 'greater',
    name: 'The False Geometry',
    effect: 'Every formation scores at mastery level I this Measure, and no breakthrough multiplies it. Your mastery and breakthroughs are not lost, and each formation you score still earns practice.',
    affects: ['Formation mastery'],
    observation: 'I was proud of what I had mastered. Every figure came out as a beginner\'s does. My notes were all correct, and none of them agreed.',
    motif: 'A page of Euclid where every figure is Fig. I, the rule is bent, and no shadow agrees with its figure.',
    rules: { formations: 'level-one' },
  }),
  unison: omen({
    id: 'unison',
    tier: 'greater',
    name: 'The Unison',
    effect: 'Spectrum cannot score. Mills of every color still score as usual.',
    affects: ['Spectrum'],
    observation: 'I wanted every color on the board to agree with me. Three colors stood there, and the board heard only one.',
    motif: 'Three colored springs running into a cistern built as the board and leaving it as one gray stream.',
    rules: { spectrum: true },
  }),
  'broken-circle': omen({
    id: 'broken-circle',
    tier: 'greater',
    name: 'The Unclosed Ring',
    effect: 'A Perfect Ring cannot score. Its four mills still score as usual.',
    affects: ['Perfect Ring'],
    observation: 'I wanted the ring more than I had ever wanted anything on the board. I closed the square, and it did not close.',
    motif: 'A cloister seen from above, its three walks like the board, every pier built but the last corner, whose stone never fits.',
    rules: { ring: true },
  }),
  division: omen({
    id: 'division',
    tier: 'greater',
    name: 'The Narrow Door',
    effect: 'When one action forms several mills, only the mill with the highest direct score scores; on a tie, the mill on the lower line. The others still stand, have not scored, and score if they are broken and formed again.',
    affects: ['Double Mills'],
    observation: 'Two lines closed under my hand, and I wanted both. Only one of them answered. The old books all say the door is narrow.',
    motif: 'A plain where every road runs to one narrow door, and the traveler at the front goes through as flat as a page.',
    rules: { division: true },
  }),
  extinguished: omen({
    id: 'extinguished',
    tier: 'greater',
    name: 'The Guttering Fire',
    effect: 'No stone scores more than once in a mill: no Eternal, Ember, Echo, Returning Note or any other second scoring. An Ember still burns out after it scores.',
    affects: ['Scoring again'],
    observation: 'I wanted every stone to give twice. One flame was left. It gave once, and did not catch on anything.',
    motif: 'A nine-light candelabrum with eight candles just out, every smoke leaning toward the one still burning.',
    rules: { retriggers: true },
  }),

  /* ───────────── Final Omens: Measure IX ───────────── */
  'black-sun': omen({
    id: 'black-sun',
    tier: 'final',
    name: 'The Black Sun',
    effect: 'Every nature\'s ability is inactive. Every stone still scores its base value, and still has its inscriptions and its nature.',
    affects: ['Every nature\'s ability'],
    observation: 'At first I believed the stones had been exchanged. Their markings were unchanged; only what I had made of them was gone. The alchemists painted this as a black sun, and called it the beginning.',
    motif: 'A black sun over low country, its stars arranged as the board, birds falling upward and every shadow pointing at it.',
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
    observation: 'I laid each of my devices and relics upon the table. None answered. I had owned them so long that I had come to think they were the work.',
    motif: 'A cabinet of curiosities where every object has gone to a dotted outline, before an owner with empty hands.',
    rules: { relics: true },
  }),
  unwritten: omen({
    id: 'unwritten',
    tier: 'final',
    name: 'The Unwritten',
    effect: 'Every engraving on the board is inactive. The engravings stay cut into their points.',
    affects: ['Engravings'],
    observation: 'I had cut my mark into every point, so that the board would remember me. The surface was smooth wherever I had cut it. By morning the cuts were back, and I was a little wiser.',
    motif: 'An engraver cutting a copper plate that stays smooth, beside blank proofs, in a reflection that leaves him out.',
    rules: { engravings: true },
  }),
  'great-forgetting': omen({
    id: 'great-forgetting',
    tier: 'final',
    name: 'The Great Forgetting',
    effect: 'Every formation bonus is inactive, at every level: no Simple, Double, Linked, Restoration, Exchange or Bridge bonus or penalty, no Spectrum, Equilibrium or Perfect Ring points, no breakthrough, and nothing that grows with mastery. Mills still score their stones, and each formation you score still earns practice.',
    affects: ['Formations', 'Mastery'],
    observation: 'I knew the names of the figures, and could no longer remember why they mattered. I had been busy with other things. The Latin West knew Hermes that way for a thousand years: a great name, and a single book.',
    motif: 'A library too tall to see the top of, every shelf empty, and one reader with one book by one candle.',
    rules: { formations: 'forgotten' },
  }),
  vanishing: omen({
    id: 'vanishing',
    tier: 'final',
    name: 'The Vanishing',
    effect: 'Each direct mill seals one empty point, chosen at random, for the rest of the Measure. No stone is ever removed.',
    affects: ['The board'],
    observation: 'Every time I hurried a mill, a point went dark behind me. I had not anticipated how little of the board would remain.',
    motif: 'A sea chart of an island built as the board, its towers going under one by one behind a hurrying traveler.',
    rules: { vanishing: true },
  }),
  'ninth-seal': omen({
    id: 'ninth-seal',
    tier: 'final',
    name: 'The Ninth Seal',
    effect: 'Nearly a third of the board begins closed: some points are sealed for the Measure, and others carry Seals that open when their conditions are met.',
    affects: ['The board'],
    observation: 'I have copied the markings as faithfully as I am able. The Hermetic books say the soul must give something back at each of the seven spheres before it reaches the Eighth and the Ninth. These are the seals of what I had not given back.',
    motif: 'A diagram of the heavens as a dome, with a ladder up through the seven spheres. Beside each broken seal hangs a piece of clothing given back, and at the top, in a nightshirt, the climber pushes at the two seals still shut.',
    rules: {},
    board: { kind: 'ninth-seal', fraction: 0.25 },
  }),
  unchanging: omen({
    id: 'unchanging',
    tier: 'final',
    name: 'The Unchanging',
    effect: 'Stones cannot be moved once placed, and each line can score as a direct mill only once this Measure.',
    affects: ['Movement', 'Exchange', 'Restoration'],
    observation: 'I asked the board to let things stay as they were. Nothing I had set down could be taken back, and nothing could be done twice.',
    motif: 'A formal garden laid out as the board and turned to stone: the fountain set solid, a gardener whose stream never lands, and clouds carved and propped on columns.',
    rules: { fixed: true, once: true },
  }),
  eclipse: omen({
    id: 'eclipse',
    tier: 'final',
    name: 'The Long Shadow',
    effect: 'Every multiplier on a single stone counts as ×1: from natures, inscriptions, engravings and relics alike. Flat bonuses and multipliers on the whole mill are not affected.',
    affects: ['Stone multipliers'],
    observation: 'My best stones shone no brighter than the rest. I had loved them more than the work, and the light came back to them slowly.',
    motif: 'A jeweler\'s bench at sunset, the sun in the window covered by two dark disks. Four stones of very different sizes cast exactly the same long shadow, and through the loupe the best of them is a pebble.',
    rules: { eclipse: true },
  }),
  dissonance: omen({
    id: 'dissonance',
    tier: 'final',
    name: 'The Dissonance',
    effect: 'Resonance, your device and every second scoring of a stone are inactive together. Natures, inscriptions, engravings and relics still work.',
    affects: ['Resonance', 'Device', 'Scoring again'],
    observation: 'Every note I struck was answered by another, a little wrong. I struck harder, in anger, and it answered louder. Anger is one of the twelve tormentors in the Hermetic books, and the loudest.',
    motif: 'A harpsichordist striking his keys in anger, and at the far end of the instrument a larger player made of the sound coming back, striking it in return.',
    rules: { resonance: true, instrument: 'closed', retriggers: true },
  }),
  'alchemists-folly': omen({
    id: 'alchemists-folly',
    tier: 'final',
    name: 'The Alchemist\'s Folly',
    effect: 'Every inscription is inactive, and every stone scores as if its base value were 10. Base values are unchanged and count again when the Measure ends. Base value gained now lasts.',
    affects: ['Inscriptions', 'Base values'],
    observation: 'Years of preparation had altered the stones considerably. Upon the board, they behaved as on the day I acquired them. I had wanted gold. The alchemists had a name for that kind of worker: a puffer, for the bellows.',
    motif: 'A puffer at a great pair of bellows, cheeks blown out, works a furnace whose crucible glows round a heap of ordinary pebbles. Coins roll across the floor, a toad looks on, and the face painted on the bellows puffs its cheeks too.',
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
export const PALE_TYPES: readonly IntrinsicId[] = ['gold', 'ruby', 'ember', 'mirror', 'crown', 'void', 'eternal', 'trickster', 'phantom', 'moonstone', 'eclipse'];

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
