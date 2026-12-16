/**
 * The Shopkeeper: what he says, and when.
 *
 * He is warm and sincerely delighted by the practice, and now and then
 * peculiar. He is also the youngest of the Magi, who came west behind Ostanes
 * with the case and an ember of the ninth fire, and has sold the tools of the
 * practice to every school since: Alexandria, Baghdad, Florence, Dr. Dee, the
 * Theosophists, the Golden Dawn (docs/lore.md). His everyday lines say nothing
 * of it; his peculiar lines let it slip; from the Ninth on he says so. Every line is cosmetic. Lines are drawn from shuffle bags with a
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
    'Welcome, welcome. I have the tools of every school there ever was, more or less. Have a look.',
    'Oh, how wonderful. Someone new to the practice.',
    'There you are at last. I lit the lamp hours ago.',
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
    'I found a drawer I had quite forgotten. Alexandrian, I think.',
    'Check the next Measure before you spend. I once sold a man three relics just before The Hollow.',
    'Come and see. I\'ve been unpacking all morning, and I\'m not nearly at the bottom.',
    'Mind the lamp on the counter. It doesn\'t like to be moved.',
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
    'That one came from Alexandria. They made everything to last.',
    'They had a dozen of those in Baghdad. That one is the last.',
    'The Golden Dawn gave me that one when they broke apart. They gave me the whole cupboard.',
    'Signor Ficino had one just like it. He read Hermes to it, I think.',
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
    'Its last owner would be glad.',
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
    'These have come a very long way. Further than you\'d think.',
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
    'I\'ll leave the lamp lit.',
  ],
  early: [
    'You\'ve made a beginning!',
    'Oh, splendid!',
    'It\'s a lovely thing, the first time it works.',
    'Did you hear the stones?',
    'The first true line. I remember mine.',
    'Try sliding the middle stone out and back. Same line, another mill!',
  ],
  third: [
    'The third! Wonderful!',
    'How did you find it?',
    'I\'d very much like to see your board.',
    'Pythagoras liked three: a beginning, a middle and an end.',
  ],
  sixth: [
    'The sixth already?',
    'You\'ve come a long way.',
    'I haven\'t seen many reach the sixth.',
    'Tell me what happened.',
    'The monks rang a bell on the sixth night. I can hum it, if you like.',
    'Whatever it sends you now, it found in you first. That\'s the unkind part.',
  ],
  big: [
    'All that came from your board?',
    'Show me! Show me how you did it!',
    'I\'ve never seen anything like that.',
    'Good heavens!',
    'Oh, listen to it!',
    'I want to see those stones.',
    'Not since Dr. Dee have I heard a board like that!',
  ],
  legendary: [
    'Oh!',
    'May I see it?',
    'I\'ve been looking for one of those.',
    'Carefully, please. Both hands.',
    'Look at it. Isn\'t it extraordinary?',
    'I wonder what you\'ll discover.',
    'I haven\'t seen one of those since... oh, a very long time.',
    'That came west in my case. I never thought to see it on a board again.',
  ],
  ninth: [
    'Will you come back and tell me what you find?',
    'I wish I could go with you.',
    'You\'ve come so far.',
    'Don\'t be frightened.',
    'Listen carefully.',
    'I shall be waiting.',
    'The ninth night is the hard one. It was the hard one for us, too.',
    'We used to say the ninth line is the one the other eight are waiting for.',
    'It will try everything on the ninth night. Want nothing, if you can.',
    'I tended a fire once, on a ninth night. I let it go out. Don\'t you let yours.',
  ],
  beyond: [
    'You came back! Tell me everything.',
    'Further than the manuscripts go. Imagine that.',
    'I left the lamp burning for you. Look how bright it is.',
    'This is past the Ninth sphere, you know. The Hermeticists would have given anything to see it.',
    'Is it very different, out there?',
    'I didn\'t know anyone could go so far.',
    'They called me the Ninth, you know. I was the youngest, and the ninth fire was mine.',
    'I carried an ember of it west, in that lamp. I have waited a long time for someone to finish the rite.',
    'When all nine are lit again, I think I shall go home.',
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
    'Madame Blavatsky smoked in here. I never minded.',
    'Dr. Dee asked for a mirror. I gave him the black one.',
    'Mr. Crowley climbed the stair two at a time. He climbed everything that way.',
    'Pythagoras would not eat beans in here, either.',
    'Mr. Gurdjieff drew nine points on my counter in chalk. It never quite came off.',
    'Signor Ficino read to me once, all night. Hermes, in Latin.',
    'Three wheels, and the little one always slips first.',
    'Maria? No. That was a long time ago.',
    'Was it the Golden Dawn who taught you, or the Theosophists? No, no. You\'re the new one.',
    'It was all mountains, when I was a boy. Or was it?',
    'Ostanes walked too fast. He always walked too fast.',
    'Which century is it? Never mind. It doesn\'t matter.',
    'Nine fires, and only the one left.',
    'It doesn\'t want to be read, you know. Nothing worth reading does.',
  ],
};

/** What of his he sees you handle, behind him in the laboratory (lab-toys.ts): one kind of remark for each. */
export type Touch =
  | 'book' | 'glass' | 'eye' | 'bone' | 'crocodile' | 'flame' | 'time' | 'root' | 'idol' | 'sky' | 'drawer' | 'still' | 'paper' | 'hanging'
  // The things in the glass case under his stand, which he will not sell and does not explain.
  | 'glove' | 'egg' | 'cage' | 'spoon' | 'watch' | 'key' | 'cloud' | 'door';

/**
 * What he says when you take up something of his. He minds, a little, and is delighted that you looked.
 * Every line is cosmetic, like the rest.
 */
export const TOUCH_LINES: Record<Touch, readonly string[]> = {
  book: [
    'Mind the spine. It was rebound in Florence, and badly.',
    'They\'re in order. Not an order you would know, but an order.',
    'I\'ve read that one nine times. It ends differently every time.',
    'Signor Ficino wrote in the margins of that one. In ink!',
    'Put it back just so, would you?',
    'If it hums, put it down.',
  ],
  glass: [
    'Gently! That hasn\'t settled since Alexandria.',
    'Don\'t shake it. It\'s sleeping.',
    'That one isn\'t for sale. Nor for shaking.',
    'I label everything. Everything. Except that one.',
    'He was like that when I found him.',
    'Mind the glass. It remembers fingers.',
  ],
  eye: [
    'It\'s looking at you. It does that.',
    'Don\'t stare back. It always wins.',
    'It never turns round for me, you know.',
  ],
  bone: [
    'That\'s Brother Anselm. He doesn\'t mind.',
    'Careful. He still has opinions.',
    'He was a customer, once. He paid in full.',
  ],
  crocodile: [
    'Every proper laboratory has a crocodile. It\'s in the rules.',
    'His name is Ptolemy. Don\'t set him swinging; he sulks.',
    'I didn\'t stuff him. I only sewed him up again, afterwards.',
  ],
  flame: [
    'Mind the lamp! That flame came a very long way.',
    'Easy, easy. There\'s only the one fire left.',
    'It burns a little lower every time you come. I\'ve noticed.',
  ],
  time: [
    'It\'s quite wrong. I prefer it that way.',
    'Turn it as often as you like. It won\'t help.',
    'It stopped the day I opened. Or started. I forget which.',
  ],
  root: [
    'Don\'t! Oh. Well, now it\'s awake.',
    'Hush, hush. It\'s only the practitioner.',
    'Cover your ears next time. Please.',
  ],
  idol: [
    'Don\'t look it in the eye.',
    'It came with the case. I never asked from where.',
    'It likes you. That isn\'t always good.',
  ],
  sky: [
    'Round and round. Like everything worth doing.',
    'There\'s a star on that one nobody has found yet. Keep it to yourself.',
    'Lovely, isn\'t it? I polish it every century.',
    'Mind the rings. They are older than the stars they carry.',
  ],
  drawer: [
    'Everything has a drawer. Everything.',
    'Not that one! Oh. It\'s empty. It\'s always empty.',
    'That\'s where the little ones go. Gently, now.',
  ],
  still: [
    'Careful, it\'s hot. It\'s always hot.',
    'Not quite ready. Another century or so.',
    'Stir it the other way, if you must stir it.',
  ],
  paper: [
    'My notes. Don\'t read them. Well. You can read them.',
    'I write down every visit. Every one.',
    'Back where it was, please. I know where everything is.',
  ],
  hanging: [
    'Rue, mostly. And something I don\'t remember picking.',
    'He flew in one night and never left. I respect that.',
    'They\'ll be dry by the Ninth.',
  ],
  glove: [
    'The other one is still out there. So, I imagine, is its owner.',
    'Don\'t try it on. The last gentleman who did still waves at me.',
    'Pair wanted. I\'ve been asking for a very long time.',
  ],
  egg: [
    'Whatever it was, it let itself out. Very politely.',
    'It brought the ladder with it. I\'ve no idea from where.',
    'Empty since Tuesday. I look in every Tuesday.',
  ],
  cage: [
    'The bird was sold years ago. The moon stayed on.',
    'It sings, some nights. Mostly out of tune.',
    'Returned. Twice. I\'ve stopped asking why.',
  ],
  spoon: [
    'Don\'t lift the glass. The glass is the only thing stopping it.',
    'It stands on its own. I\'ve never once asked it to.',
    'It stirred tea, once. Not anymore.',
  ],
  watch: [
    'Thirteen o\'clock comes once a day. Very briefly.',
    'Don\'t wind it. It\'s wound quite enough.',
    'It runs perfectly. Just not here.',
  ],
  key: [
    'The spare. Don\'t ask me to what.',
    'I\'ve had the lock looked for. Twice. Nobody came back with an answer.',
    'It fits itself. That ought to be impossible.',
  ],
  cloud: [
    'Weather. Very local weather.',
    'I let it out in summer. It comes home by itself.',
    'Don\'t tap the glass. It thunders.',
  ],
  door: [
    'Don\'t open it. You\'ll let the draft in, from wherever that is.',
    'Not for sale, and not for knocking.',
    'Someone comes to the other side of it every evening. Very punctual.',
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
  'Madame Blavatsky smoked in here. I never minded.': 'ceiling',
  'Dr. Dee asked for a mirror. I gave him the black one.': 'shelf-left',
  'Mr. Crowley climbed the stair two at a time. He climbed everything that way.': 'floor',
  'Pythagoras would not eat beans in here, either.': 'floor',
  'Mr. Gurdjieff drew nine points on my counter in chalk. It never quite came off.': 'shelf-right',
  'Signor Ficino read to me once, all night. Hermes, in Latin.': 'ceiling',
  'Three wheels, and the little one always slips first.': 'ceiling',
  'Maria? No. That was a long time ago.': 'floor',
  'Was it the Golden Dawn who taught you, or the Theosophists? No, no. You\'re the new one.': 'you',
  'It was all mountains, when I was a boy. Or was it?': 'ceiling',
  'Ostanes walked too fast. He always walked too fast.': 'shelf-left',
  'Which century is it? Never mind. It doesn\'t matter.': 'ceiling',
  'Nine fires, and only the one left.': 'shelf-right',
  'It doesn\'t want to be read, you know. Nothing worth reading does.': 'you',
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
  // An Omen overcome comes first; an Omen on the counter next. He is sincere about both. The Omens fall
  // on the Third, the Sixth and the Ninth, so on those visits he speaks to the night as often as to the Omen.
  if (visit.overcame) {
    if (visit.measure === 3 && random() < 0.5) return 'third';
    if (visit.measure === 6 && random() < 0.5) return 'sixth';
    return 'overcome';
  }
  if (!visit.beyond && visit.measure === 8 && visit.omen === 'final-omen' && random() < 0.5) return 'ninth';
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
  /** A remark on something of his you have handled, avoiding anything said recently. */
  about(thing: Touch): string;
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
  const bags = new Map<string, string[]>();
  const recent: string[] = [];
  const draw = (key: string, pool: readonly string[]) => {
    let bag = bags.get(key);
    // A line two pools share (the ninth's and the Final Omen's), said a moment ago from the other one,
    // counts as said here too: a bag left holding only that line starts afresh.
    if (bag?.length === 1 && pool.length > 1 && bag[0] === recent[recent.length - 1]) bag = undefined;
    if (!bag || bag.length === 0) {
      bag = shuffled(pool, random);
      bags.set(key, bag);
    }
    let index = bag.length - 1;
    while (index > 0 && recent.includes(bag[index])) index--;
    // A small pool can be all recent: then the line said longest ago, so never the one just said.
    if (recent.includes(bag[index])) {
      index = bag.reduce((best, line, at) => (recent.lastIndexOf(line) < recent.lastIndexOf(bag[best]) ? at : best), 0);
    }
    const [chosen] = bag.splice(index, 1);
    recent.push(chosen);
    if (recent.length > memory) recent.shift();
    return chosen;
  };
  return {
    line: (occasion) => draw(occasion, LINES[occasion]),
    about: (thing) => draw(`touch:${thing}`, TOUCH_LINES[thing]),
  };
}

/**
 * How his face sets while he says a line: the new look draws each of these (style.css, `data-mood`).
 * Every line has one; most take their occasion's, and the lines that do not are named below. Cosmetic,
 * like everything he says.
 */
export const MOODS = ['curious', 'delighted', 'amused', 'offended', 'suspicious', 'ancient', 'proud', 'concerned'] as const;
export type Mood = (typeof MOODS)[number];

const OCCASION_MOOD: Record<Occasion, Mood> = {
  first: 'delighted',
  greet: 'delighted',
  examine: 'proud',
  bought: 'delighted',
  // A price out of reach: he is already looking at something else he would like to show you.
  short: 'curious',
  restock: 'proud',
  back: 'delighted',
  leave: 'delighted',
  early: 'delighted',
  third: 'delighted',
  sixth: 'curious',
  big: 'delighted',
  legendary: 'delighted',
  ninth: 'concerned',
  beyond: 'delighted',
  peculiar: 'concerned',
  'lesser-omen': 'suspicious',
  'greater-omen': 'concerned',
  'final-omen': 'concerned',
  overcome: 'delighted',
};

const TOUCH_MOOD: Record<Touch, Mood> = {
  book: 'offended',
  glass: 'offended',
  eye: 'suspicious',
  bone: 'amused',
  crocodile: 'amused',
  flame: 'concerned',
  time: 'amused',
  root: 'offended',
  idol: 'suspicious',
  sky: 'proud',
  drawer: 'offended',
  still: 'concerned',
  paper: 'offended',
  hanging: 'ancient',
  glove: 'suspicious',
  egg: 'curious',
  cage: 'ancient',
  spoon: 'concerned',
  watch: 'amused',
  key: 'suspicious',
  cloud: 'proud',
  door: 'concerned',
};

/** The lines whose face is not their occasion's. */
const LINE_MOOD: Readonly<Record<string, Mood>> = {
  // Greetings
  'How are your studies coming along?': 'curious',
  'I\'ve been expecting you.': 'amused',
  'Come closer. I\'ve something to show you.': 'amused',
  'You\'ve been busy, haven\'t you?': 'amused',
  'Let me see what you\'ve brought.': 'curious',
  'I found a drawer I had quite forgotten. Alexandrian, I think.': 'proud',
  'Check the next Measure before you spend. I once sold a man three relics just before The Hollow.': 'ancient',
  'Mind the lamp on the counter. It doesn\'t like to be moved.': 'concerned',
  // Looking at a ware
  'Look at the color of it!': 'delighted',
  'Feel how warm it is!': 'delighted',
  'I do wonder where it came from.': 'curious',
  'There\'s something very unusual about that one.': 'suspicious',
  'Try it on your board. I\'d love to know what happens.': 'curious',
  'Look closely at the markings.': 'curious',
  'Take your time.': 'amused',
  'That one has been in the case a very long time.': 'ancient',
  'That one came from Alexandria. They made everything to last.': 'ancient',
  'They had a dozen of those in Baghdad. That one is the last.': 'ancient',
  'The Golden Dawn gave me that one when they broke apart. They gave me the whole cupboard.': 'amused',
  'Signor Ficino had one just like it. He read Hermes to it, I think.': 'ancient',
  // Bought
  'Take good care of it, please.': 'concerned',
  'I\'ll wrap it for you.': 'proud',
  'Its last owner would be glad.': 'ancient',
  // Restocked
  'I had nearly forgotten these.': 'amused',
  'These have come a very long way. Further than you\'d think.': 'ancient',
  // Back, and leaving
  'Good. I find it helps to look twice.': 'amused',
  'Mind the stairs.': 'concerned',
  'Oh! Don\'t forget your bag.': 'concerned',
  'I\'ll leave the lamp lit.': 'proud',
  // The Measures
  'The first true line. I remember mine.': 'ancient',
  'Try sliding the middle stone out and back. Same line, another mill!': 'amused',
  'Pythagoras liked three: a beginning, a middle and an end.': 'amused',
  'The monks rang a bell on the sixth night. I can hum it, if you like.': 'ancient',
  'Whatever it sends you now, it found in you first. That\'s the unkind part.': 'ancient',
  'Carefully, please. Both hands.': 'concerned',
  'I haven\'t seen one of those since... oh, a very long time.': 'ancient',
  'That came west in my case. I never thought to see it on a board again.': 'ancient',
  'The ninth night is the hard one. It was the hard one for us, too.': 'ancient',
  'We used to say the ninth line is the one the other eight are waiting for.': 'ancient',
  'I tended a fire once, on a ninth night. I let it go out. Don\'t you let yours.': 'ancient',
  'They called me the Ninth, you know. I was the youngest, and the ninth fire was mine.': 'ancient',
  'I carried an ember of it west, in that lamp. I have waited a long time for someone to finish the rite.': 'ancient',
  'When all nine are lit again, I think I shall go home.': 'ancient',
  'Is it very different, out there?': 'curious',
  // Omens
  'Here, have a look at this.': 'curious',
  'I think I\'ve a manuscript concerning that one.': 'proud',
  'Take your time with the arrangement.': 'concerned',
  'I should very much like to hear what happens.': 'curious',
  // Lost in thought
  'Three within three within three...': 'amused',
  'One, two, three. One, two, three.': 'amused',
  'Round and round and round!': 'delighted',
  'No, no. The other way.': 'offended',
  'Not yet. It isn\'t time yet.': 'suspicious',
  'Where have I put the little one?': 'curious',
  'It was here a moment ago.': 'curious',
  'Oh, I\'ve forgotten what I was saying.': 'curious',
  'Nine little stones...': 'amused',
  'I must write that down.': 'delighted',
  'Madame Blavatsky smoked in here. I never minded.': 'ancient',
  'Dr. Dee asked for a mirror. I gave him the black one.': 'ancient',
  'Mr. Crowley climbed the stair two at a time. He climbed everything that way.': 'amused',
  'Pythagoras would not eat beans in here, either.': 'amused',
  'Mr. Gurdjieff drew nine points on my counter in chalk. It never quite came off.': 'offended',
  'Signor Ficino read to me once, all night. Hermes, in Latin.': 'ancient',
  'Three wheels, and the little one always slips first.': 'amused',
  'Maria? No. That was a long time ago.': 'ancient',
  'Was it the Golden Dawn who taught you, or the Theosophists? No, no. You\'re the new one.': 'suspicious',
  'It was all mountains, when I was a boy. Or was it?': 'ancient',
  'Ostanes walked too fast. He always walked too fast.': 'ancient',
  'Which century is it? Never mind. It doesn\'t matter.': 'ancient',
  'Nine fires, and only the one left.': 'ancient',
  'It doesn\'t want to be read, you know. Nothing worth reading does.': 'suspicious',
  // Things of his you take up
  'I\'ve read that one nine times. It ends differently every time.': 'amused',
  'Signor Ficino wrote in the margins of that one. In ink!': 'offended',
  'If it hums, put it down.': 'concerned',
  'That one isn\'t for sale. Nor for shaking.': 'offended',
  'I label everything. Everything. Except that one.': 'suspicious',
  'He was like that when I found him.': 'amused',
  'Mind the glass. It remembers fingers.': 'suspicious',
  'He was a customer, once. He paid in full.': 'amused',
  'Careful. He still has opinions.': 'suspicious',
  'His name is Ptolemy. Don\'t set him swinging; he sulks.': 'offended',
  'I didn\'t stuff him. I only sewed him up again, afterwards.': 'proud',
  'It burns a little lower every time you come. I\'ve noticed.': 'ancient',
  'It stopped the day I opened. Or started. I forget which.': 'ancient',
  'Hush, hush. It\'s only the practitioner.': 'concerned',
  'It came with the case. I never asked from where.': 'ancient',
  'There\'s a star on that one nobody has found yet. Keep it to yourself.': 'suspicious',
  'Lovely, isn\'t it? I polish it every century.': 'proud',
  'Mind the rings. They are older than the stars they carry.': 'ancient',
  'Everything has a drawer. Everything.': 'proud',
  'That\'s where the little ones go. Gently, now.': 'concerned',
  'Not quite ready. Another century or so.': 'amused',
  'I write down every visit. Every one.': 'proud',
  'My notes. Don\'t read them. Well. You can read them.': 'amused',
  'He flew in one night and never left. I respect that.': 'proud',
  'Rue, mostly. And something I don\'t remember picking.': 'curious',
};

/** Which face goes with each line, found by the line itself so every caller gets it for free. */
const MOOD_OF_LINE: ReadonlyMap<string, Mood> = (() => {
  const out = new Map<string, Mood>();
  for (const occasion of Object.keys(LINES) as Occasion[]) for (const line of LINES[occasion]) if (!out.has(line)) out.set(line, OCCASION_MOOD[occasion]);
  for (const thing of Object.keys(TOUCH_LINES) as Touch[]) for (const line of TOUCH_LINES[thing]) if (!out.has(line)) out.set(line, TOUCH_MOOD[thing]);
  for (const [line, mood] of Object.entries(LINE_MOOD)) out.set(line, mood);
  return out;
})();

/** The lines named in LINE_MOOD, for the tests: each must be a line he can actually say. */
export const MOOD_LINES: readonly string[] = Object.keys(LINE_MOOD);

/** His face for a line. Anything he says that is not in his lines (a room's welcome) he says proudly. */
export function moodFor(line: string): Mood {
  return MOOD_OF_LINE.get(line) ?? 'proud';
}
