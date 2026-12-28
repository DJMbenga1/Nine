/**
 * The language of the table: one word for each thing, and one meaning for each word.
 *
 * Every rule the player reads (relics, natures, inscriptions, engravings, Auspices, services,
 * Afflictions, Omens, devices, boards, formations, the Codex and the table's labels) uses these
 * words and only these. The Codex prints this list as its Terms page, and tests/language.test.ts
 * reads every rule text against UNSAID, so a vague or second word for something cannot creep back.
 */

import { INVENTORY_LIMIT } from './game/inventory';

const inventoryLimit = INVENTORY_LIMIT.toLocaleString('en-US');

export interface Term {
  term: string;
  /** Preserve the original Codex address when a heading changes. */
  entryId?: string;
  means: string;
}

export interface TermGroup {
  title: string;
  terms: readonly Term[];
}

// The two editions use the same examples and scoring order.
export const SCORING_GUIDE = {
  priority: 'When several formations qualify, the highest one scores. A new Perfect Ring comes first, then Spectrum, then Reflection. These board formations pay one board award for the whole pattern. It replaces the formation bonus on every line. Only the winning formation earns practice. Some relics make exceptions.',
  example: 'Add the stones and line bonuses, then apply mill multipliers. Add the board award separately. Six 10-point stones in a Reflection give 60 points. With The Ninth Bell on your last action and mastery I, you score 60 × 4 + 300 = 540.',
  resonance: 'A line’s first direct mill each Measure sends resonance through standing mills that share its stones. The winning formation’s mastery sets standard retention. The board award adds no resonance.',
  replay: 'A mill replay scores the mill and its stones again without another board award, practice or resonance. The Sacrificial Altar replays a standing mill, so it earns no Restoration. The Smaragdine Tablet scores all standing mills directly after the turn. Only newly formed mills can earn a board award.',
} as const;

export const TERMS: readonly TermGroup[] = [
  {
    title: 'The Attempt',
    terms: [
      { term: 'Attempt', means: 'One try at the nine Measures. A victory on the Ninth lets you continue Beyond the Ninth in the same Attempt.' },
      { term: 'Measure', means: 'One stage of an Attempt. Each Measure has a target and a number of actions.' },
      { term: 'Target', means: 'The minimum score needed to complete the Measure.' },
      { term: 'Complete', means: 'Reach the target score to earn the Measure’s reward. Spend it in the Workshop before the next Measure.' },
      { term: 'Fail', means: 'A Measure fails if you cannot reach the target before you run out of legal actions and free slides. The Attempt ends.' },
      { term: 'Beyond the Ninth', means: 'The Measures after the Ninth, if you go on. Targets rise by 50% for X to XII. After that each rise is 5 points steeper than the last (55%, 60% and so on), rounded to the nearest point.' },
    ],
  },
  {
    title: 'Your stones, and where they are',
    terms: [
      { term: 'Stone', means: 'A playing piece. Every stone has a color, a nature, a base value and a rarity, and it may have inscriptions.' },
      { term: 'Your stones', means: 'Every stone you own, wherever it is: in the bag, in your hand, on the board, in the discard pile, or out of play until the Measure ends.' },
      { term: 'Bag', means: 'Where your stones wait to be drawn. Every Measure begins with all your stones in the bag, and between Measures every stone you own is in it.' },
      { term: 'Draw', means: 'Take the top stone of the bag into your hand. After each placement your hand is filled again from the bag.' },
      { term: 'Hand', means: 'The stones you have drawn and not yet placed or discarded.' },
      { term: 'Discard pile', means: 'Stones you discard or give up at the Altar go here until the Measure ends. Only a discard triggers discard effects.' },
      { term: 'Burnt out', means: 'An Ember that has scored leaves the board and is out of play until the Measure ends. Then it goes back into the bag.' },
      { term: 'Absorbed', means: 'Taken in by an Eclipse: the stone leaves the board and is out of play until the Measure ends. Then it goes back into the bag.' },
      { term: 'Shattered', means: 'An Unstable stone that scores is lost for the rest of the Attempt, including every inscription on it. All lines and repeats score first. Adjacent stones are safe.' },
    ],
  },
  {
    title: 'The purse',
    terms: [
      { term: 'Purse', means: 'Your money. Amounts are written with a $ sign, as $5. Your purse can contain up to $' + inventoryLimit + '.' },
      { term: 'Earn', means: 'Add money to your purse.' },
      { term: 'Price', means: 'What a ware in the Workshop costs. It is paid from your purse.' },
    ],
  },
  {
    title: 'Actions',
    terms: [
      { term: 'Action', means: 'A placement, move or discard. Most cost one action. A free move leaves your actions unchanged.' },
      { term: 'Place', means: 'Put a stone from your hand on an empty point.' },
      { term: 'Move', means: 'Shift a stone that is already on the board. Slides, glides, swaps, jumps and crossings are all moves.' },
      { term: 'Slide', means: 'Move a stone along one groove to the neighboring point, which must be empty.' },
      { term: 'Glide', means: 'Slide straight on along the grooves, across any number of empty points, as one move.' },
      { term: 'Discard', means: 'Put a stone from your hand on the discard pile. The top stone of the bag replaces it in your hand.' },
      { term: 'Gain an action', means: 'Add one action to the Measure you are playing, or to the Measure the rule names.' },
    ],
  },
  {
    title: 'The board',
    terms: [
      { term: 'Point', means: 'A place where one stone can stand.' },
      { term: 'Groove', means: 'The cut that joins two neighboring points. Stones slide along grooves.' },
      { term: 'Neighboring points', means: 'Two points joined by one groove.' },
      { term: 'Line', means: 'Three points in a row along the grooves. A mill can form only on a line.' },
      { term: 'Ring', means: 'A loop of four sides around the center. Each side is a line.' },
    ],
  },
  {
    title: 'Mills',
    terms: [
      { term: 'Mill', means: 'Three stones of one color on one line. A wild stone counts as any color, but three wild stones alone are not a mill.' },
      { term: 'Form', means: 'An action forms a mill when the mill was not on the board before the action.' },
      { term: 'Direct mill', means: 'A mill that scores on its own line when you form it. The Smaragdine Tablet also scores standing mills directly. Older mills that supply stones or receive resonance are not extra direct mills.' },
      { term: 'Standing mill', means: 'A mill on the board right now, whenever it was formed.' },
      { term: 'Break', means: 'A mill breaks when its line no longer forms a mill.' },
      { term: 'Form again', means: 'Form a mill on a line that scored directly earlier this Measure. This normally earns Restoration.' },
      { term: 'Mill replay', means: 'Score a mill again, including its stones. A replay earns no practice, sends no resonance and adds no direct mill. Replaying a standing mill does not restore it. A bonus for a mill or replay applies to both. A bonus for a direct mill skips replays.' },
      { term: 'Scoring action', means: 'An action on which at least one direct mill scores. A mill that an Omen prevents from scoring still stands.' },
      { term: 'Last action', means: 'A move, placement or discard that spends the last action in a Measure. A free move leaves it available. If the last action scores nothing, its bonuses do not move to an earlier action.' },
    ],
  },
  {
    title: 'Score',
    terms: [
      { term: 'Base value', means: 'A stone\'s own worth. A new stone normally starts at 10. A change to a base value lasts for the rest of the Attempt. The highest base value is ' + inventoryLimit + '. A mill can score more.' },
      { term: 'A stone\'s points', means: 'What one stone adds to its mill: its base value, and every bonus that names that stone.' },
      { term: '+N points', means: 'Added once, to the mill or the stone the rule names.' },
      { term: 'Stone Score', means: 'The mill total shown beside a board award. It includes the points of the stones, other bonuses on that mill and its multipliers. The award appears separately.' },
      { term: '×N', means: 'Multiply the named score by N. A stone multiplier applies to that stone alone. A mill multiplier applies to its stones and bonuses together. A board award has its own multipliers.' },
      { term: 'Score again', means: 'A stone repeat counts that stone’s points again. A mill replay scores the line again. An effect that copies points alone does neither.' },
      { term: 'Resonance', means: 'When a mill forms on a line that has not yet scored this Measure, it sends resonance along the standing mills that share its stones. Each mill it reaches scores a share of the sender\'s score.' },
      { term: 'Retention', means: 'The share of resonance passed from one mill to the next. Standard retention starts at 50% and rises by 5 percentage points per mastery level above I of the sending formation, up to 100%. Other effects can raise it further.' },
    ],
  },
  {
    title: 'What a stone is',
    terms: [
      { term: 'Color', means: 'Red, blue, green or prismatic. Red, blue and green are the ordinary colors.' },
      { term: 'Wild', means: 'Counts as any one color in a mill. A prismatic stone is always wild.' },
      { term: 'Nature', means: 'What a stone is: Stone, Gold, Pearl, Ember and the rest of the Stones chapter. Every nature but Stone has an ability.' },
      { term: 'Charge', means: 'Each slide that forms no mill gives every Moonstone on the board one charge, up to two. A new mill through it spends them. Unused charges expire after the Measure.' },
      { term: 'Plain Stone', means: 'A stone whose nature is Stone.' },
      { term: 'Changing a nature', means: 'When a relic gives a stone a new nature, choose a plain Stone of an ordinary color. The Undertome also accepts prismatic Stones. A starting relic chooses automatically, favoring a color you have at least three of, then the lowest base value.' },
      { term: 'Rarity', means: 'Common, uncommon, rare or legendary. A stone\'s bezel and a relic\'s rim show it.' },
      { term: 'Inscription', means: 'A mark cut into a stone in the Workshop. It goes wherever the stone goes. A stone can have several.' },
      { term: 'Uninscribed', means: 'Having no inscription.' },
    ],
  },
  {
    title: 'Marks on the board',
    terms: [
      { term: 'Engraving', means: 'A mark cut into a point in the Workshop. It lasts for the rest of the Attempt and acts on whatever stone stands on that point.' },
      { term: 'Auspice', means: 'A small gilt mark beside a point, drawn fresh each Measure. It acts once, for the first mill formed through its point that meets its condition, and is then used up.' },
      { term: 'Affliction', means: 'A mark laid on the board for one Measure: a sealed point, a cut groove, or a point with a condition. It is lifted when the Measure ends.' },
      { term: 'Seal', means: 'An Affliction that closes a point until a condition is met.' },
      { term: 'Looking Glass reflection', entryId: 'Reflection', means: 'An empty Looking Glass shows the stone opposite with its color and base value unless the point is sealed, closed or dormant. The image can form mills. It is neither a stone you own nor a Phantom’s ghost.' },
    ],
  },
  {
    title: 'Relics and the device',
    terms: [
      { term: 'Relic', means: 'An object pinned to the rack beside the board. It acts for the rest of the Attempt.' },
      { term: 'Gain a relic', means: 'Start the Attempt with it, buy it in the Workshop, or be given it by another relic. Some relics change one of your stones when you gain them.' },
      { term: 'Device', means: 'Choose one alongside your board. Its ability lasts for the Attempt.' },
    ],
  },
  {
    title: 'The Workshop',
    terms: [
      { term: 'Workshop', means: 'The Shopkeeper\'s room at the top of the stair. You climb to it after each Measure you complete.' },
      { term: 'Ware', means: 'Anything in the Shopkeeper\'s case: stones, relics, inscriptions, services, engravings and studies.' },
      { term: 'Service', means: 'One job on one stone: Carve, Cull, Dye, Replicate or Polish.' },
      { term: 'Cull', means: 'Remove a stone from your bag for the rest of the Attempt, with everything cut into it.' },
      { term: 'Restock', means: 'Replace the four items for sale. Each visit starts with a free restock. Paid restocks normally cost $2, $4, $6 and so on. Extra free restocks from Shopkeeper’s Favor do not raise the price.' },
      { term: 'Study', means: 'A ware that raises one formation\'s mastery: a Standard Study by one level, an Advanced Study by three. You can buy one study or Breakthrough per visit, even if you restock.' },
      { term: 'Breakthrough', means: 'A Workshop purchase that multiplies each mill of a line formation or the single award of a board formation. At mastery III, V and VII you can buy ×2, ×3 and ×4 in order. Each replaces the last.' },
    ],
  },
  {
    title: 'Formations',
    terms: [
      { term: 'Formation', means: 'A pattern you complete. Normally the highest formation scores, and each distinct stone in the pattern scores once before repeats.' },
      { term: 'Line formation', means: 'Simple Mill, Linked Mill, Double Mill, Restoration, Exchange or Bridge. Each scoring mill gets its formation bonus before mill multipliers.' },
      { term: 'Line bonus', means: 'Points added to a mill before its multipliers. A board award replaces the line formation bonus. Other bonuses, such as points from relics, can still apply.' },
      { term: 'Board formation', means: 'Perfect Ring, Spectrum or Reflection, in that order of priority. The winning pattern earns one board award in place of all line formation bonuses.' },
      { term: 'Board award', means: 'The bonus for a board formation. Its Breakthrough multiplies it once. Mill multipliers and resonance use the mill’s points without this award.' },
      { term: 'Reflection', entryId: 'Reflection (formation)', means: 'Two opposite mills of the same ordinary color. Neither may share a stone with another mill of its own color. Each pair scores once per Measure. The Dichroscope allows different ordinary colors.' },
      { term: 'Mastery', means: 'A formation\'s level. It starts at I and has no highest level. Each level adds to the formation\'s bonus.' },
      { term: 'Practice', means: 'Progress toward a formation’s next mastery level. Normally the winning formation earns one practice, even if several mills score.' },
      { term: 'Formation Ledger', means: 'The notebook beside the board that counts your formations and their mastery.' },
    ],
  },
  {
    title: 'Omens',
    terms: [
      { term: 'Omen', means: 'A rule change for one Measure. The Third has a Lesser Omen, the Sixth a Greater Omen and the Ninth a Final Omen. Omens also appear Beyond the Ninth.' },
      { term: 'Inactive', means: 'Switched off for the Omen\'s Measure. It works again, unchanged, when that Measure ends.' },
      { term: 'Overcome', means: 'Complete an Omen\'s Measure.' },
    ],
  },
];

/**
 * Words a rule never uses, each with the word that says it plainly. Matched whole-word and without
 * regard to case against every rule text; flavor is read against the first group only.
 */
export const UNSAID: readonly { word: RegExp; say: string }[] = [
  { word: /\bhel[dl]\b|\bhold(s|ing)?\b/i, say: 'name where the thing is: in your bag, in your hand, on the board, in your purse' },
  { word: /\bkept\b|\bkeep(s|ing)?\b/i, say: 'name what happens: it lasts, it stays on the point, it is not lost; or complete (a Measure)' },
  { word: /\bcollection\b/i, say: 'your stones (every stone you own)' },
  { word: /\bset aside\b/i, say: 'discard, or the discard pile' },
  { word: /\bon arrival\b/i, say: 'when you gain this relic' },
  { word: /\bretrigger(s|ed)?\b|\bactivat(e|es|ed|ion|ions)\b/i, say: 'score, or score again' },
  { word: /\bcontribution\b/i, say: 'its points (a stone\'s points)' },
  { word: /\boccupying\b/i, say: 'the stone on this point' },
  { word: /\binnate\b|\bintrinsic\b/i, say: 'nature, or the nature\'s ability' },
  { word: /\bcompleted (mill|line)s?\b|\bcomplete[sd]? (a |the |one |two |\w+ )?(new |ordinary )?(line|lines|mill|mills)\b|\bline completed\b/i, say: 'form a mill; a standing mill' },
  { word: /\brefunds?\b|\bgrants?\b/i, say: 'gain (an action), earn (money)' },
  { word: /\breceive \$|\brecover \$|\bdollars?\b/i, say: 'earn $N' },
  { word: /\b(?:re-?roll(?:s|ed|ing)?)\b/i, say: 'restock' },
  { word: /\b(?:re-formed|re-forming)\b/i, say: 'formed again' },
  { word: /(?:\+\d+% retention|retention gains \+\d+%)/i, say: 'add percentage points to retention' },
  { word: /\b\d+ base\b(?! value)/i, say: 'base value' },
  { word: /\bconnections?\b/i, say: 'groove' },
];
