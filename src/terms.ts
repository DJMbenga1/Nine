/**
 * The language of the table: one word for each thing, and one meaning for each word.
 *
 * Every rule the player reads (relics, natures, inscriptions, engravings, Auspices, services,
 * Afflictions, Omens, devices, boards, formations, the Codex and the table's labels) uses these
 * words and only these. The Codex prints this list as its Terms page, and tests/language.test.ts
 * reads every rule text against UNSAID, so a vague or second word for something cannot creep back.
 */

export interface Term {
  term: string;
  means: string;
}

export interface TermGroup {
  title: string;
  terms: readonly Term[];
}

export const TERMS: readonly TermGroup[] = [
  {
    title: 'The Attempt',
    terms: [
      { term: 'Attempt', means: 'One try at the nine Measures, from the first stone to the end of the Ninth, or to the Measure that fails.' },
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
      { term: 'Discard pile', means: 'The stones you have discarded this Measure. They go back into the bag when the Measure ends.' },
      { term: 'Burnt out', means: 'An Ember that has scored leaves the board and is out of play until the Measure ends. Then it goes back into the bag.' },
      { term: 'Absorbed', means: 'Taken in by an Eclipse: the stone leaves the board and is out of play until the Measure ends. Then it goes back into the bag.' },
      { term: 'Shattered', means: 'An Unstable stone that scores is lost for the rest of the Attempt, including every inscription on it. All lines and repeats score first. Adjacent stones are safe.' },
    ],
  },
  {
    title: 'The purse',
    terms: [
      { term: 'Purse', means: 'Your money. Amounts are written with a $ sign, as $5.' },
      { term: 'Earn', means: 'Add money to your purse.' },
      { term: 'Price', means: 'What a ware in the Workshop costs. It is paid from your purse.' },
    ],
  },
  {
    title: 'Actions',
    terms: [
      { term: 'Action', means: 'One placement, one move or one discard.' },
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
      { term: 'Ring', means: 'One of the board\'s squares of points: the outer ring, the middle ring, the inner ring.' },
    ],
  },
  {
    title: 'Mills',
    terms: [
      { term: 'Mill', means: 'Three stones of one color on one line. A wild stone counts as any color, but three wild stones alone are not a mill.' },
      { term: 'Form', means: 'An action forms a mill when the mill was not on the board before the action.' },
      { term: 'Direct mill', means: 'A mill you just formed. Stones on older lines can score as part of the formation without forming another direct mill.' },
      { term: 'Standing mill', means: 'A mill on the board right now, whenever it was formed.' },
      { term: 'Break', means: 'A mill breaks when one of its three stones leaves the line.' },
      { term: 'Form again', means: 'Form a mill on a line that has already scored this Measure.' },
      { term: 'Scoring action', means: 'An action that forms at least one mill.' },
    ],
  },
  {
    title: 'Score',
    terms: [
      { term: 'Base value', means: 'A stone\'s own worth. A new stone\'s is 10. A change to a base value lasts for the rest of the Attempt.' },
      { term: 'A stone\'s points', means: 'What one stone adds to its mill: its base value, and every bonus that names that stone.' },
      { term: '+N points', means: 'Added once, to the mill or the stone the rule names.' },
      { term: '×N', means: 'Multiplies the whole mill\'s score, unless the rule says it multiplies one stone\'s points.' },
      { term: 'Score again', means: 'A stone\'s points are counted once more. Eternal repeats every other stone in its formation. Ember, the Echo engraving and The Returning Note can also make a stone score again.' },
      { term: 'Resonance', means: 'When a mill forms on a line that has not yet scored this Measure, it sends resonance along the standing mills that share its stones. Each mill it reaches scores a share of the sender\'s score.' },
      { term: 'Retention', means: 'The share of resonance that passes on from one mill to the next. It starts at 50% and rises 5% for each mastery level of the sender\'s formation above the first, up to 100%. Some relics, engravings and inscriptions raise it further.' },
    ],
  },
  {
    title: 'What a stone is',
    terms: [
      { term: 'Color', means: 'Red, blue, green or prismatic. Red, blue and green are the ordinary colors.' },
      { term: 'Wild', means: 'Counts as any one color in a mill. A prismatic stone is always wild.' },
      { term: 'Nature', means: 'What a stone is: Stone, Gold, Pearl, Ember, Trickster, Mirror, Moonstone, Malachite, Crown, Void, Geode, Chimera, Eternal, Phantom or Eclipse. Every nature but Stone has an ability.' },
      { term: 'Charge', means: 'What a Moonstone gathers from slides that form no mill, two at most. Its next direct mill spends them all.' },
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
      { term: 'Reflection', means: 'What a Looking Glass shows while no stone stands on it and its point is not sealed, closed or under Dormancy: the stone on the point opposite, in its color and base value. It forms mills as a stone does, but it is not a stone you own, nor a Phantom\'s ghost.' },
    ],
  },
  {
    title: 'Relics and the device',
    terms: [
      { term: 'Relic', means: 'An object pinned to the rack beside the board. It acts for the rest of the Attempt.' },
      { term: 'Gain a relic', means: 'Start the Attempt with it, buy it in the Workshop, or be given it by another relic. Some relics change one of your stones when you gain them.' },
      { term: 'Device', means: 'The instrument you choose with your board. It stands beside the board for the whole Attempt.' },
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
      { term: 'Breakthrough', means: 'A ware that multiplies one formation: ×2, then ×3, then ×4, each replacing the last. They come in order, at mastery III, V and VII.' },
    ],
  },
  {
    title: 'Formations',
    terms: [
      { term: 'Formation', means: 'The pattern completed by a mill. Each distinct stone in the pattern scores once before repeats. Each closing line earns one formation.' },
      { term: 'Mastery', means: 'A formation\'s level. It starts at I and has no highest level. Each level adds to the formation\'s bonus.' },
      { term: 'Practice', means: 'Progress toward mastery. Each direct formation earns one practice per action. Spectrum, Reflection and Perfect Ring earn one per award.' },
      { term: 'Formation Ledger', means: 'The notebook beside the board that counts your formations and their mastery.' },
    ],
  },
  {
    title: 'Omens',
    terms: [
      { term: 'Omen', means: 'A phenomenon that changes the rules for one Measure: a Lesser Omen on the Third, a Greater on the Sixth, the Final Omen on the Ninth.' },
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
  { word: /\bcompleted (mill|line)s?\b|\bcomplete[sd]? (a |the |one |two |\w+ )?(line|lines|mill|mills)\b|\bline completed\b/i, say: 'form a mill; a standing mill' },
  { word: /\brefunds?\b|\bgrants?\b/i, say: 'gain (an action), earn (money)' },
  { word: /\breceive \$|\brecover \$|\bdollars?\b/i, say: 'earn $N' },
  { word: /\bconnections?\b/i, say: 'groove' },
];
