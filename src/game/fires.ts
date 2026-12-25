import type { Goal } from './composition';
import type { Setting } from './disputes';

/**
 * The Nine Fires: one Measure for each lamp in the schoolroom, each given over to one part of the
 * practice. Everything in them is known from the start. There is no draw, no Omen turned up and no luck.
 */
export interface Fire {
  id: string;
  name: string;
  /** What he says as he hands it over, and once the lamp is lit. */
  given: string;
  lit: string;
  set: Setting;
  goal: Goal;
  /** The eighth is written with somebody else: after the last action, they place one stone. */
  reply?: { stone: string; name: 'perfect-ring' };
}

export const FIRES: readonly Fire[] = [
  {
    id: 'geometry', name: 'Geometry',
    given: 'The first desk by the window. Eight stones and an empty board. She said that anyone could close the square, and that the interest was in what one did on the way.',
    lit: 'She would have made you do it again from another corner. I will not.',
    set: { board: 'classic', at: {}, hand: Array<string>(8).fill('blue'), actions: 8 },
    goal: { names: ['reflection', 'bridge', 'perfect-ring'] },
  },
  {
    id: 'restoration', name: 'Restoration',
    given: 'There is no hand for this one. Everything you need is already on the board, and none of it is where you want it.',
    lit: 'He believed that nothing was ever finished, only put back. He was a very restful person to sit beside.',
    set: { board: 'weaver', at: { 11: 'blue', 13: 'red', 14: 'blue', 17: 'red', 18: 'blue', 21: 'blue', 22: 'blue', 23: 'red' }, actions: 7 },
    goal: { names: ['restoration', 'restoration', 'exchange'] },
  },
  {
    id: 'color', name: 'Color',
    given: 'This desk always had paint on it. The Firmament turns, so the line you are looking at may not be the line you get.',
    lit: 'Three colors on one line. We used to argue about whether that was allowed. They settled it by doing it.',
    set: { board: 'firmament', at: { 7: 'red', 8: 'red', 13: 'green', 18: 'green', 23: 'blue' }, hand: ['red', 'blue', 'blue', 'green', 'red', 'blue'], actions: 6 },
    goal: { names: ['double', 'spectrum'] },
  },
  {
    id: 'transformation', name: 'Transformation',
    given: 'None of these stones will do what an ordinary one does, and four of the points will not either. Read everything first.',
    lit: 'I never saw this one get the same answer twice. They said that was the point of it.',
    set: { board: 'classic', at: { 0: 'red', 9: 'green mirror', 3: 'blue' }, hand: ['blue void', 'prismatic', 'green crown', 'red ember', 'blue eternal'], marks: { 1: 'red', 4: 'green', 12: 'blue', 7: 'red' }, relics: ['the-menagerie'], device: 'astrolabe', actions: 7 },
    goal: { points: 3000 },
  },
  {
    id: 'resonance', name: 'Resonance',
    given: 'She kept her ear to the desk. She could tell from the hum how many lines were standing.',
    lit: 'Listen. You can still hear it, if nobody moves their chair.',
    set: { board: 'nexus', at: {}, hand: ['blue', 'blue', 'blue', 'blue', 'blue', 'blue', 'blue 30', 'blue'], device: 'carillon', relics: ['the-long-road', 'amplifier'], actions: 9 },
    goal: { points: 3800 },
  },
  {
    id: 'sacrifice', name: 'Sacrifice',
    given: 'Embers. They will leave whether you are ready or not. The work is in deciding what they leave behind.',
    lit: 'He gave away everything he was ever handed. I still find his things in other people’s drawers.',
    set: { board: 'fractured', at: { 0: 'red ember', 6: 'blue ember', 8: 'red ember', 13: 'blue', 23: 'red' }, hand: ['red ember', 'blue ember 25', 'blue ember', 'red unstable', 'blue'], relics: ['funeral-urn'], actions: 7 },
    goal: { points: 600 },
  },
  {
    id: 'memory', name: 'Memory',
    given: 'The strip is already written. The ink will come up with your second, fourth and sixth actions, whether or not you have remembered it.',
    lit: 'They could recite every Measure they had ever played. It took them most of an evening, and we let them.',
    set: { board: 'labyrinth', at: { 1: 'blue', 2: 'red', 3: 'blue', 20: 'blue', 23: 'blue' }, hand: ['blue', 'blue', 'red'], strip: ['4 blue', '2 blue', '7 blue'], actions: 6 },
    goal: { names: ['restoration', 'reflection'] },
  },
  {
    id: 'correspondence', name: 'Correspondence',
    given: 'This one is not for you to finish. When your actions are gone there will be one blue stone left, and it is not yours. Leave it somewhere worth going.',
    lit: 'The answer was in blue pencil. I did not see who wrote it. I was looking at the lamp.',
    set: { board: 'ascetic', at: { 1: 'red', 5: 'blue', 12: 'blue', 14: 'blue' }, hand: ['blue', 'blue', 'blue', 'blue'], actions: 7 },
    goal: { names: ['restoration', 'reflection'] },
    reply: { stone: 'blue', name: 'perfect-ring' },
  },
  {
    id: 'practice', name: 'The Complete Practice',
    given: 'This was my desk. The Classic, and all nine of them in one Measure. I was asked to do it on the last night, and I said I would do it in the morning.',
    lit: 'There. That is all of it.',
    set: {
      board: 'classic',
      at: { 16: 'red', 18: 'red', 20: 'green', 21: 'green', 22: 'green', 0: 'blue', 2: 'blue', 4: 'blue', 6: 'blue', 8: 'blue', 10: 'blue', 12: 'blue', 14: 'blue', 19: 'blue' },
      hand: ['red', 'blue', 'blue', 'blue', 'blue', 'blue', 'blue', 'blue'], actions: 10,
    },
    goal: { names: ['simple', 'linked', 'restoration', 'double', 'exchange', 'bridge', 'spectrum', 'reflection', 'perfect-ring'] },
  },
];
