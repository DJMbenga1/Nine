import { isSecretOmen } from './ash';
import type { IntrinsicId, OmenId, OmenTier, Suppression } from './types';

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
    effect: 'About one point in six begins the Measure sealed. No stone can be placed or moved onto a sealed point, and its engravings are inactive.',
    affects: ['The board'],
    observation: 'I looked only at the points I meant to use. When I looked again, some of the others would not take a stone, and no light fell on them.',
    motif: 'A walled town at night, its streets laid out as the board, where a few lamps will not light and a lamplighter\'s lantern lights nothing.',
    rules: {},
    board: { kind: 'sealed', fraction: 1 / 6 },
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
    effect: 'About one groove in six is cut. Stones cannot slide along a cut groove. A mill on a line through it still scores.',
    affects: ['Movement'],
    observation: 'I was in a hurry, and pulled. The groove was still there under my finger, and the stone would not follow it, as a bead will not follow a snapped thread.',
    motif: 'A dewy spider\'s web spun as the board, a few threads snapped; in its shadow on the wall every thread is whole.',
    rules: {},
    board: { kind: 'severance', fraction: 1 / 6 },
  }),
  fading: omen({
    id: 'fading',
    tier: 'lesser',
    name: 'The Thinning Smoke',
    effect: 'When a mill forms again on a line that has already scored this Measure, it scores half its direct points, after multipliers, rounded down.',
    affects: ['Restoration'],
    observation: 'I broke the mill and slid the stone back. The same line that had scored forty now scored twenty.',
    motif: 'Five prints of one smoker blowing a square smoke ring, each fainter than the last, except the ring.',
    rules: { fading: true },
  }),
  stillness: omen({
    id: 'stillness',
    tier: 'lesser',
    name: 'The Still Air',
    effect: 'A mill formed by moving a stone scores half its direct points, after multipliers, rounded down. Mills formed by placing are not affected.',
    affects: ['Movement scoring', 'Exchange'],
    observation: 'I slid a stone into the gap and scored half the points I expected. On the next line I placed one from my hand and got the full score.',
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
    observation: 'I had marked every stone by its nature. When the Omen came, I crossed out just one name.',
    motif: 'A specimen drawer of twelve stones, one gone pale to its outline, and something looking from the dark at the back.',
    rules: {},
  }),
  'dimmed-instrument': omen({
    id: 'dimmed-instrument',
    tier: 'lesser',
    name: 'The Tarnish',
    effect: 'Your device is inactive this Measure, for better and for worse. Nothing it has learned is lost.',
    affects: ['Device'],
    observation: 'I had polished the device to show it off. It would not answer. By morning the brass had darkened, and no polish would lift it.',
    motif: 'An armillary sphere half bright and half tarnished, the tarnish leaving the print of a hand on the table.',
    rules: { instrument: 'closed' },
  }),

  /* ───────────── Greater Omens: Measure VI ───────────── */
  'broken-serpent': omen({
    id: 'broken-serpent',
    tier: 'greater',
    name: 'The Broken Serpent',
    effect: 'Each line can score once this Measure, either directly or through the Altar. Forming it again earns no points or Restoration and sends no resonance. It can still receive resonance.',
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
    effect: 'Each relic can trigger on one action this Measure. It can affect every mill made by that action. Passive effects stay active.',
    affects: ['Relics'],
    observation: 'Each relic answered once. When I asked again, all I heard was the stone on the board.',
    motif: 'An eye in place of the sun, sewn shut and weeping shooting stars over an astronomer who has covered the device.',
    rules: { relicsOnce: true },
  }),
  'fixed-form': omen({
    id: 'fixed-form',
    tier: 'greater',
    name: 'The Fixed Stars',
    effect: 'Stones cannot be moved once placed. Your hand has room for one extra stone. Placing and discarding are not affected.',
    affects: ['Movement', 'Exchange', 'Your hand'],
    observation: 'My hand had room for one more stone. I tried to slide the first one across the board. It wouldn’t budge.',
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
    effect: 'Spectrum and Reflection cannot score. Mills of every color still score as usual.',
    affects: ['Spectrum', 'Reflection'],
    observation: 'I matched the north to the south and set out all three colors. The spaces beside Spectrum and Reflection stayed blank.',
    motif: 'Three colored springs running into a cistern built as the board and leaving it as one gray stream.',
    rules: { spectrum: true },
  }),
  'broken-circle': omen({
    id: 'broken-circle',
    tier: 'greater',
    name: 'The Unclosed Ring',
    effect: 'A Perfect Ring cannot score. Its four mills still score as usual.',
    affects: ['Perfect Ring'],
    observation: 'I counted all four mills around the square. Four entries in the ledger, and no bonus for the ring.',
    motif: 'A cloister seen from above, its three walks like the board, every pier built but the last corner, whose stone never fits.',
    rules: { ring: true },
  }),
  division: omen({
    id: 'division',
    tier: 'greater',
    name: 'The Narrow Door',
    effect: 'When one action forms several mills, only the mill with the highest direct score scores; on a tie, the mill on the lower line. The others still stand, have not scored, and score if they are broken and formed again.',
    affects: ['Double Mills'],
    observation: 'Two mills at once. I entered both scores, then had to scratch out the smaller one.',
    motif: 'A plain where every road runs to one narrow door, and the traveler at the front goes through as flat as a page.',
    rules: { division: true },
  }),
  extinguished: omen({
    id: 'extinguished',
    tier: 'greater',
    name: 'The Guttering Fire',
    effect: 'No stone scores more than once in a mill: no Eternal, Ember, Echo, Returning Note or any other second scoring. An Ember still burns out after it scores.',
    affects: ['Scoring again'],
    observation: 'I marked three strokes beside the Ember. It scored once and burned out. Two strokes too many.',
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
    effect: 'Every relic is inactive: no points, multiplier, retention, money, action or protection. You still own them all, and they work again when the Measure ends.',
    affects: ['Relics'],
    observation: 'I took every relic off the rack and added up my score again. The totals matched.',
    motif: 'A cabinet of curiosities where every object has gone to a dotted outline, before an owner with empty hands.',
    rules: { relics: true },
  }),
  unwritten: omen({
    id: 'unwritten',
    tier: 'final',
    name: 'The Unwritten',
    effect: 'Every engraving on the board is inactive. The engravings stay cut into their points.',
    affects: ['Engravings'],
    observation: 'I rubbed chalk into the cuts to make sure they were still there. The engravings worked again the next morning.',
    motif: 'An engraver cutting a copper plate that stays smooth, beside blank proofs, in a reflection that leaves him out.',
    rules: { engravings: true },
  }),
  'great-forgetting': omen({
    id: 'great-forgetting',
    tier: 'final',
    name: 'The Great Forgetting',
    effect: 'Every formation bonus is inactive, at every level: no Simple, Double, Linked, Restoration, Exchange or Bridge bonus or penalty, no Spectrum, Reflection or Perfect Ring points, no breakthrough, and nothing that grows with mastery. Mills still score their stones, and each formation you score still earns practice.',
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
    observation: 'After each mill I crossed out one more empty point on my diagram. Soon I had nowhere to place a stone.',
    motif: 'A sea chart of an island built as the board, its towers going under one by one behind a hurrying traveler.',
    rules: { vanishing: true },
  }),
  'ninth-seal': omen({
    id: 'ninth-seal',
    tier: 'final',
    name: 'The Ninth Seal',
    effect: 'Nearly a third of the board begins closed. Most of those points stay sealed for the Measure. The others can be opened by meeting their conditions.',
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
    effect: 'Stones cannot move once placed. Each line can score once this Measure, either directly or through the Altar. It can still receive resonance.',
    affects: ['Movement', 'Exchange', 'Restoration'],
    observation: 'I tried to slide the middle stone back. It was fixed in its socket. I drew a fresh line on the next page.',
    motif: 'A formal garden laid out as the board and turned to stone: the fountain set solid, a gardener whose stream never lands, and clouds carved and propped on columns.',
    rules: { fixed: true, once: true },
  }),
  eclipse: omen({
    id: 'eclipse',
    tier: 'final',
    name: 'The Long Shadow',
    effect: 'Every multiplier on a single stone counts as ×1: from natures, inscriptions, engravings and relics alike. Flat bonuses and multipliers on the whole mill are not affected.',
    affects: ['Stone multipliers'],
    observation: 'I had written ×3 beside my Onyx. I crossed it out. The multiplier for the whole mill stayed.',
    motif: 'A jeweler\'s bench at sunset, the sun in the window covered by two dark disks. Four stones of very different sizes cast exactly the same long shadow, and through the loupe the best of them is a pebble.',
    rules: { eclipse: true },
  }),
  dissonance: omen({
    id: 'dissonance',
    tier: 'final',
    name: 'The Dissonance',
    effect: 'Resonance, your device and every second scoring of a stone are inactive together. Natures, inscriptions, engravings and relics still work.',
    affects: ['Resonance', 'Device', 'Scoring again'],
    observation: 'I heard the first chord clearly. No second note from the stone, no echo from the next mill. Even the device was silent.',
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

  /* ───────────── Never drawn: seen in ash, and asked to come (game/ash.ts) ───────────── */
  afterimage: omen({
    id: 'afterimage',
    tier: 'final',
    name: 'The Afterimage',
    effect: 'Each direct mill scores half. The other half is written on the opposite line, and the next direct mill there collects it. Points not collected are lost when the Measure ends. A line with no opposite scores in full.',
    affects: ['Direct mills'],
    observation: 'I closed my eyes and the mill was still there, the other way round. When I opened them, I had been paid for half of it.',
    motif: 'A figure looking away from a bright window at a bare wall, where the same window hangs dark and turned about.',
    rules: {},
  }),
  'borrowed-shelf': omen({
    id: 'borrowed-shelf',
    tier: 'final',
    name: 'The Borrowed Shelf',
    effect: 'Every relic is out on loan and inactive. The first time each formation scores this Measure, choose one relic to return. It works from then on. Anything it does at the start of a Measure is missed.',
    affects: ['Relics'],
    observation: 'I lent them all. I remember being asked, and I remember saying yes. They came back one at a time, and I had to say which.',
    motif: 'A tall shelf with a paper slip standing in every place, and one jar come back.',
    rules: { lent: true },
  }),
  'unfinished-figure': omen({
    id: 'unfinished-figure',
    tier: 'final',
    name: 'The Unfinished Figure',
    effect: 'The target is half as high again. Three lines are drawn on the board in ash. A direct mill on one lowers the target by a sixth. After the third, a last line is drawn, and a mill there, even an earlier one, lowers it by a sixth more.',
    affects: ['The target'],
    observation: 'Three strokes on the slate, and the chalk laid down beside them. I thought it was a mistake. I thought so until I had drawn over all three.',
    motif: 'An easel with three strokes on it and a gap where they should meet, and a stool pushed back as if somebody has just got up.',
    rules: {},
  }),
};

/** Every Omen the Codex counts and the Attempt can draw. */
export const OMEN_IDS = (Object.keys(OMEN_DEFS) as OmenId[]).filter((id) => !isSecretOmen(id));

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

/** Natures The Pale Stone can silence. A plain Stone has no innate ability to lose, and a
 * Chimera is silenced by the nature it wears. A Geode is still sealed. */
export const PALE_TYPES: readonly IntrinsicId[] = ['gold', 'ruby', 'ember', 'mirror', 'crown', 'void', 'eternal', 'trickster', 'phantom', 'moonstone', 'eclipse', 'malachite'];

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
    for (const key of ['innate', 'inscriptions', 'relics', 'lent', 'relicsOnce', 'engravings', 'resonance', 'waning', 'retriggers', 'spectrum', 'ring', 'once', 'fixed', 'division', 'eclipse', 'fading', 'stillness', 'vanishing'] as const) {
      if (rules[key]) out[key] = true;
    }
    if (rules.instrument === 'closed') out.instrument = 'closed';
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
