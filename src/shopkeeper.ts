/**
 * The Shopkeeper: what he says, and when.
 *
 * He is warm and sincerely delighted by the practice, and now and then
 * peculiar. Every line is cosmetic. Lines are drawn from shuffle bags with a
 * short memory, using a random source of their own (Math.random by default),
 * so nothing he says can touch or advance the game's seeded generator.
 */

export type Occasion =
  | 'first'
  | 'greet'
  | 'examine'
  | 'bought'
  | 'short'
  | 'restock'
  | 'back'
  | 'leave'
  | 'early'
  | 'third'
  | 'sixth'
  | 'big'
  | 'legendary'
  | 'ninth'
  | 'beyond'
  | 'peculiar'
  | 'lesser-omen'
  | 'greater-omen'
  | 'final-omen'
  | 'overcome';

export const LINES: Record<Occasion, readonly string[]> = {
  first: [
    'Oh! A new practitioner! Come in, come in!',
    'Welcome, welcome. I find a few things for practitioners, and the tide brings me the rest. Have a look.',
    'Oh, how wonderful. Someone new to the practice.',
  ],
  greet: [
    'Oh! Come in, come in!',
    'There you are!',
    'It\'s good to see you again.',
    'How are your studies coming along?',
    'I\'ve been expecting you.',
    'Come closer. I\'ve something to show you.',
    'I\'m so pleased you\'ve come.',
    'Here, have a look!',
    'You\'ve been busy, haven\'t you?',
    'I found something wonderful this morning.',
    'Welcome, practitioner.',
    'Sit a moment, if you like.',
    'Oh, how I\'ve been looking forward to this.',
    'Let me see what you\'ve brought.',
    'I\'ve just finished putting everything out.',
    'The tide was very high this morning. It brought me all sorts.',
    'The diver came up the stair with a sack from the harbor. Come and see.',
    'Wipe your feet. The fog comes right up Candle Street this time of year.',
  ],
  examine: [
    'Beautiful, isn\'t it?',
    'Turn it to the light.',
    'Look at the color of it!',
    'That one has been in the case a very long time.',
    'I thought you might like that.',
    'A lovely little thing.',
    'Feel how warm it is!',
    'I\'ve been studying that one.',
    'Look closely at the markings.',
    'I\'ve never found another quite like it.',
    'I do wonder where it came from.',
    'There\'s something very unusual about that one.',
    'Try it on your board. I\'d love to know what happens.',
    'Take your time.',
    'I should think you\'ll find a use for it.',
    'Oh, that one\'s particularly dear to me.',
    'The rag-picker found that one on Gull Row. I didn\'t ask where on Gull Row.',
    'The tide gave that one back last week. It gives back all sorts.',
    'A pedlar brought that one up from Boston. He wouldn\'t say whose it had been.',
  ],
  bought: [
    'There you are.',
    'It\'s yours.',
    'Very good!',
    'A wonderful choice.',
    'Take good care of it, please.',
    'I hope it serves you well.',
    'I\'d like to hear what you discover.',
    'I\'ll wrap it for you.',
    'Oh, I\'m pleased you\'re taking that one.',
    'Yes, yes! I think you\'ll like it.',
    'Let me know how you get on.',
    'Thank you, my friend.',
  ],
  // When a price is out of reach he never mentions the purse: he simply offers something else.
  // The case drawn again: he goes into the back and brings out other things. Sincere, and never
  // a word about why these, or how they were chosen.
  restock: [
    'There are other things in the cabinet.',
    'Give me a moment. I have some specimens put aside.',
    'Perhaps something here will better suit your work.',
    'I had nearly forgotten these.',
    'Let me see what else I have.',
    'There are a few more at the back.',
    'The knife-grinder brought these round. I never ask him where from.',
    'Here. These have been waiting a while.',
    'Oh, I meant to show you these.',
  ],
  // Back up from the table after looking again at the Measure just completed. Plain and glad, and never
  // a word about what was seen there.
  back: [
    'Welcome back.',
    'Ah, there you are.',
    'Oh, hello again.',
    'I left everything just as it was.',
    'Good. I find it helps to look twice.',
  ],
  short: [
    'Perhaps another time.',
    'There\'s no hurry at all.',
    'I can show you something else.',
    'Something else might suit you today.',
    'Have a look at the others.',
    'Oh, there\'s plenty more to see.',
  ],
  leave: [
    'Good fortune to you.',
    'Come back when you\'re ready.',
    'I hope your studies go well.',
    'I\'ll be here.',
    'Bring me news of your discoveries.',
    'Take care of your stones.',
    'Until next time.',
    'I shall look forward to hearing about it.',
    'Mind the stairs.',
    'Oh! Don\'t forget your bag.',
    'Mind the fog on Candle Street.',
  ],
  early: [
    'You\'ve made a beginning!',
    'Oh, splendid!',
    'It\'s a lovely thing, the first time it works.',
    'Did you hear the stones?',
  ],
  third: [
    'The third! Wonderful!',
    'How did you find it?',
    'I\'d very much like to see your board.',
  ],
  sixth: [
    'The sixth already?',
    'You\'ve come a long way.',
    'I haven\'t seen many reach the sixth.',
    'Tell me what happened.',
  ],
  big: [
    'All that came from your board?',
    'Show me! Show me how you did it!',
    'I\'ve never seen anything like that.',
    'Good heavens!',
    'Oh, listen to it!',
    'I want to see those stones.',
  ],
  legendary: [
    'Oh!',
    'May I see it?',
    'I\'ve been looking for one of those.',
    'Carefully, please. Both hands.',
    'Look at it. Isn\'t it extraordinary?',
    'I wonder what you\'ll discover.',
  ],
  ninth: [
    'Will you come back and tell me what you find?',
    'I wish I could go with you.',
    'You\'ve come so far.',
    'Don\'t be frightened.',
    'Listen carefully.',
    'I shall be waiting.',
    'Listen for the tide while you play. I find it helps.',
    'The oldest copies have nine parts, like a hymn. I have only ever heard the first.',
  ],
  beyond: [
    'You came back! Tell me everything.',
    'Further than the manuscripts go. Imagine that.',
    'I left a candle burning for you.',
    'The last of those old volumes is only ruled lines, you know. Nobody ever wrote in it.',
    'Is it very different, out there?',
    'I didn\'t know anyone could go so far.',
  ],
  // Before an ordinary Omen: he recognizes it, and he has something to show.
  'lesser-omen': [
    'Oh. I have seen that marking before.',
    'Here, have a look at this.',
    'I think I\'ve a manuscript concerning that one.',
    'Take your time with the arrangement.',
  ],
  'greater-omen': [
    'I\'ve read about this. I wonder how you\'ll find it.',
    'Perhaps another arrangement will work.',
    'I should very much like to hear what happens.',
  ],
  'final-omen': [
    'Will you come back and tell me what you find?',
    'I wish I could go with you.',
    'Listen carefully.',
    'Don\'t be frightened.',
    'I shall be waiting.',
  ],
  overcome: [
    'You\'ve done it!',
    'Oh, wonderful!',
    'Come and tell me about it.',
    'I must write this down.',
  ],
  peculiar: [
    'Three within three within three...',
    'One, two, three. One, two, three.',
    'Round and round and round!',
    'No, no. The other way.',
    'Not yet. It isn\'t time yet.',
    'Where have I put the little one?',
    'I heard it again last night.',
    'There! Did you hear it?',
    'Something\'s moving.',
    'Wait. Listen.',
    'Oh, I\'ve forgotten what I was saying.',
    'It was here a moment ago.',
    'Nine little stones...',
    'I must write that down.',
    'What a peculiar sound!',
    'I thought the window was closed.',
    'Shh. Just a moment.',
    'Mrs. Toll used to sit just there, by the stove. Lovely woman.',
    'Mr. Marrow has stopped calling for candles. Three weeks now.',
    'In, and in, and in. It never seems to breathe out.',
    'Long, long, short, and the fall.',
    'We listen, that it need not speak. Now who told me that?',
    'The well behind the chapel was quite dry when I was a boy. Or was it?',
    'Candle Street was longer once. I\'m nearly sure of it.',
  ],
};

/** Where his eyes go while he is lost in thought. Some of these the player can follow, some not. */
export type Gaze = 'shelf-left' | 'shelf-right' | 'floor' | 'ceiling' | 'you';

const PECULIAR_GAZE: Partial<Record<string, Gaze>> = {
  'Where have I put the little one?': 'shelf-left',
  'It was here a moment ago.': 'shelf-right',
  'Something\'s moving.': 'floor',
  'I heard it again last night.': 'ceiling',
  'There! Did you hear it?': 'shelf-right',
  'Wait. Listen.': 'floor',
  'I thought the window was closed.': 'ceiling',
  'Three within three within three...': 'shelf-left',
  'Nine little stones...': 'floor',
  'Shh. Just a moment.': 'ceiling',
  'I must write that down.': 'you',
  'What a peculiar sound!': 'shelf-right',
  'Mrs. Toll used to sit just there, by the stove. Lovely woman.': 'floor',
  'Mr. Marrow has stopped calling for candles. Three weeks now.': 'shelf-right',
  'In, and in, and in. It never seems to breathe out.': 'floor',
  'Long, long, short, and the fall.': 'ceiling',
  'We listen, that it need not speak. Now who told me that?': 'you',
  'The well behind the chapel was quite dry when I was a boy. Or was it?': 'floor',
  'Candle Street was longer once. I\'m nearly sure of it.': 'shelf-left',
};

export function gazeFor(line: string): Gaze {
  return PECULIAR_GAZE[line] ?? 'shelf-left';
}

/** What has actually happened since he last saw the practitioner. Only true facts go in here. */
export interface Visit {
  /** The Measure just completed (1-based). */
  measure: number;
  /** Past the Ninth. */
  beyond: boolean;
  /** Scored in the Measure just completed, and its target. */
  scored: number;
  target: number;
  /** Has he ever met the practitioner before, in any Attempt? */
  met: boolean;
  /** A legendary stone is in the practitioner's collection that he has not yet remarked on. */
  newLegendary: boolean;
  /** The next Measure carries an Omen, and which kind of his lines it calls for. */
  omen?: 'lesser-omen' | 'greater-omen' | 'final-omen' | null;
  /** The Measure just kept was an Omen Measure. */
  overcame?: boolean;
}

/** An unusually large Measure: at least twice the target. */
export function isRemarkable(visit: Pick<Visit, 'scored' | 'target'>): boolean {
  return visit.target > 0 && visit.scored >= visit.target * 2;
}

/** The occasion for his greeting, most specific first. */
export function arrivalOccasion(visit: Visit, random: () => number = Math.random): Occasion {
  if (!visit.met) return 'first';
  if (visit.newLegendary) return 'legendary';
  // An Omen overcome comes first; an Omen on the counter next. He is sincere about both.
  if (visit.overcame) return 'overcome';
  if (visit.omen) return visit.omen;
  if (isRemarkable(visit)) return 'big';
  if (visit.beyond) return 'beyond';
  if (visit.measure === 8) return 'ninth';
  if (visit.measure === 6) return 'sixth';
  if (visit.measure === 3) return 'third';
  if (visit.measure === 1 || (visit.measure === 2 && random() < 0.5)) return 'early';
  return 'greet';
}

/** The occasion for his goodbye. Before the Ninth he is tender; otherwise ordinary. */
export function departureOccasion(visit: Pick<Visit, 'measure' | 'beyond' | 'omen'>): Occasion {
  if (!visit.beyond && visit.measure === 8) return visit.omen === 'final-omen' ? 'final-omen' : 'ninth';
  return visit.omen === 'lesser-omen' ? 'lesser-omen' : visit.omen === 'greater-omen' ? 'greater-omen' : 'leave';
}

export interface Voice {
  /** A line for the occasion, avoiding anything said recently. */
  line(occasion: Occasion): string;
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * One shuffle bag per occasion, refilled when empty, plus a memory of the last
 * few lines across all occasions so a refilled bag does not open with a repeat.
 */
export function createVoice(random: () => number = Math.random, memory = 5): Voice {
  const bags = new Map<Occasion, string[]>();
  const recent: string[] = [];
  return {
    line(occasion) {
      const pool = LINES[occasion];
      let bag = bags.get(occasion);
      if (!bag || bag.length === 0) {
        bag = shuffled(pool, random);
        bags.set(occasion, bag);
      }
      let index = bag.length - 1;
      while (index > 0 && recent.includes(bag[index])) index--;
      const [chosen] = bag.splice(index, 1);
      recent.push(chosen);
      if (recent.length > memory) recent.shift();
      return chosen;
    },
  };
}
