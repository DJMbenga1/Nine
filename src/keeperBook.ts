import { balanceSlot, changedElsewhere, keepStored, storage } from './storage';
import { boardOf, isBoardAvailable } from './game/board';
import { automatonFinds } from './automaton';
import { isInstrumentAvailable } from './game/instruments';
import { roman } from './art/notebook';
import { formatPoints, toBig } from './game/points';
import { DEFAULT_BALANCE, balanceId } from './game/defs';
import { sealSize, validDegree } from './game/degrees';
import { OMEN_DEFS } from './game/omens';
import type { GameState, OmenId, RelicId } from './game/types';
import type { Playlog } from './playlog';
import { millHeading, pointsOf, type Reckoned } from './reckoning';

export const advice: Record<OmenId, string> = {
  'short-measure': 'Set up two lines with one shared gap. Fill it last to score both in a single action.',
  'missing-points': 'Inspect the board first. Look for an open intersection with two unsealed lines through it.',
  'empty-hand': 'Discard the odd stone early if you need room for a matching pair.',
  severance: 'Place across a cut. You can still form a mill on that line.',
  fading: 'Move a stone into a fresh line instead of sliding it straight back.',
  stillness: 'Leave the last gap for a stone from your hand. Placed mills pay in full.',
  waning: 'Look for flat bonuses on direct mills. Long chains lose more with every hop.',
  'pale-stone': 'Check the named nature before buying a stone. Its inscriptions can still help.',
  'dimmed-instrument': 'Build around your most valuable stones. Your device will sit this Measure out.',
  'broken-serpent': 'A line can score once, directly or through the Altar. Build across it on a fresh line to send resonance back.',
  'great-silence': 'Resonance falls silent here. Put your largest bonuses on the three stones that close the line.',
  erasure: 'Shop for natures or engravings. Save the cost of another inscription until this passes.',
  'closed-eye': 'Form two mills at once so a relic can affect both on the one action it works.',
  'fixed-form': 'You cannot move stones. Leave a shared corner open until you have a pair on each side.',
  'false-geometry': 'Spend on stones or direct mill bonuses. Breakthroughs return next Measure.',
  unison: 'Use a shared point for a Double Mill. Opposite lines and three colors earn no extra award.',
  'broken-circle': 'Turn inward at an intersection. Finishing the ring earns only the lines themselves.',
  division: 'Form mills on separate actions. Only the strongest mill scores if you form two at once.',
  extinguished: 'Choose a high base value or a flat bonus. Neither depends on a stone scoring again.',
  'black-sun': 'Check base values and inscriptions before buying. A rare nature gives no advantage here.',
  hollow: 'Relics go quiet. Spend on stones, studies or engravings that work without them.',
  unwritten: 'Build around your hand and relics. Do not count on a bonus from an engraved point.',
  'great-forgetting': 'Play your highest-value trio wherever it fits. Formation bonuses will not carry the score.',
  vanishing: 'Set up intersecting lines before closing the first. Each direct mill costs an empty point.',
  'ninth-seal': 'Inspect which seals can open. Work toward one that frees more than one line.',
  unchanging: 'Place for fresh lines. A stone stays where it lands and a spent line cannot pay twice.',
  eclipse: 'Look for a bonus to the whole mill. Individual stone multipliers fall to ×1.',
  dissonance: 'Favor flat points and direct mill multipliers. Your device is inactive and stones cannot score again in a mill.',
  'alchemists-folly': 'Count each stone from ten. Seek a mill multiplier or a formation you have mastered.',
  afterimage: 'Work two opposite lines together. The second mill collects what the first one left.',
  'borrowed-shelf': 'Score an easy formation first, and ask for the relic that makes the next one easier.',
  'unfinished-figure': 'The three lines all meet a fourth. Build along that one, and you are part of the way on every other.',
};

export const leaves = [
  'The Shopkeeper trims the lamp. “That was my work once. I was the youngest of the nine.” A fleck of ash lands on your receipt.',
  'He puts the receipt beside a clay tablet. The same black fleck lies on both. “I brought one ember out that night,” he says.',
  'He turns the lamp over. Nine little squares are cut into the foot. One is warm. “There were eight more lamps like mine.”',
  'Your receipt has grown a second column. Eight names, eight purchases. Each customer bought a single wick.',
  'A letter comes up the stair in an unfamiliar hand. “We saw your light from here.” He reads it twice and sits down.',
  'He sets eight saucers on the counter and fills them with water. The lamp casts a different reflection in each.',
  'For an instant you can see the other counters. At each one, an old man bends over a saucer. One lifts a hand.',
  'He wraps the clay lamp in his apron. Eight lights still burn on the water. “All this time I thought I was the last.”',
  'Nine flames stand up straight. The Shopkeeper draws a tenth square on the tablet. From the other side, someone draws a door.',
];

const degreeLines = [
  '', 'I know that little purse. I used to mend the bottom with a postage stamp.',
  'I’ve hung another lamp on the stair. The dark has been coming up in pairs.',
  'The first seal. I still have the chalk the masons used to mark it out.',
  'I wish I could show you where the extra dollar goes. It’s a beautiful place.',
  'I woke up with a fleck of gold on each eyelid. How did you sleep?',
  'That second seal was warm when I opened up this morning.',
  'The school sent me two coins. One is dated tomorrow.',
  'I’m missing an hour. Have you seen a small brass key with a seven on it?',
  'The last seal. I thought I’d be taller by the time we got here.',
  'There’s a ring in the dust where the second relic used to stand. I keep reaching for it.',
  'I’ve written new tags for the relics. The ink charged me by the letter.',
  'The clock stopped at eight. I’ve been having the same supper ever since.',
  'The dark came up before I’d lit the lamps. It apologized, but it stayed.',
  'The Omens have been tipping less. I think they’re saving up for something.',
  'I used a whole candle on each seal. The bees sent a letter.',
  'The drawer won’t open this morning. I can hear it laughing.',
  'I counted the stairs again. Ten, for every nine there used to be.',
  'Two shadows on the ninth page, and only one of them is mine. Shall we?',
];

const pairs: [RelicId, RelicId, string][] = [
  ['ouroboros','master-mason','The mason made that serpent a little stone house. A perfect circle.'],
  ['ouroboros','traveler','A traveler with a snake for a compass. Every road leads home.'],
  ['the-prodigy','master-mason','The mason has taken the prodigy on as an apprentice. I’ve ordered a smaller apron.'],
  ['the-living-board','the-wax-seal','A letter from the board itself. Shall I fetch you a paper knife?'],
  ['amplifier','perpetuity','Would you put those two apart? I can still hear yesterday’s mill.'],
  ['second-life','last-rites','I see you’ve made arrangements. Twice.'],
  ['the-phoenix','the-curator','He sorts the ashes by color. The bird puts him to work again.'],
];

export interface Mark {
  seed: number; round: number; degree: number; total: string; target: string; action: number;
  board: GameState['boardId']; device: GameState['instrumentId']; lines: string[]; relics: RelicId[];
}
export interface Book {
  ledgerSigned?: boolean;
  wins: number; losses: number; lastLoss: number; marks: Mark[]; encounters: string[];
  /** The last few Attempts entered (Playlog.attempt). */
  entered?: string[];
  /** Defeats Beyond the Ninth can award remaining finds, but never another loss. */
  beyond?: string[];
}
const ENTERED = 9;
const key = () => 'ninefold-keeper-v1-' + balanceSlot(balanceId, DEFAULT_BALANCE);
export const emptyBook = (): Book => ({ wins: 0, losses: 0, lastLoss: 0, marks: [], encounters: [] });

function validMark(m: Mark): boolean {
  return !!m && isBoardAvailable(m.board, true) && isInstrumentAvailable(m.device, true)
    && Number.isInteger(m.round) && m.round >= 1 && m.round <= 9 && validDegree(m.degree)
    && typeof m.total === 'string' && typeof m.target === 'string' && Number.isInteger(m.seed) && Number.isInteger(m.action) && toBig(m.total) > 0n && toBig(m.target) > 0n
    && Array.isArray(m.lines) && m.lines.every(line => typeof line === 'string') && Array.isArray(m.relics) && m.relics.every(id => typeof id === 'string');
}

// An inaccessible ledger must be distinguished from an empty one before
// writing. Private windows can still use an in-memory book.
function storedBook(): Book | null {
  let raw: string | null;
  try { raw = storage().getItem(key()); } catch { return null; }
  try {
    const saved = JSON.parse(raw ?? 'null');
    if (saved && [saved.wins,saved.losses,saved.lastLoss].every((n: number) => Number.isSafeInteger(n) && n >= 0)
      && saved.lastLoss <= 9 && Array.isArray(saved.marks) && Array.isArray(saved.encounters)) {
      for (const list of ['entered', 'beyond']) {
        if (!Array.isArray(saved[list])) delete saved[list];
        else saved[list] = saved[list].filter((id: unknown) => typeof id === 'string').slice(-ENTERED);
      }
      return { ...saved, marks: saved.marks.filter(validMark),
        encounters: saved.encounters.filter((line: unknown) => typeof line === 'string') };
    }
  } catch { /* Ignore malformed data. */ }
  return emptyBook();
}

export function readBook(): Book {
  return storedBook() ?? emptyBook();
}
/**
 * Take up what another tab has written since: a stale count would open the same page of the drawer again. The
 * counts go together, as a win puts the losses back to nothing.
 */
export function syncBook(book: Book): boolean {
  const saved = storedBook();
  if (!saved) return false;
  const newer = saved.wins > book.wins || (saved.wins === book.wins && saved.losses > book.losses);
  if (newer) {
    book.wins = saved.wins;
    book.losses = saved.losses;
    book.lastLoss = saved.lastLoss;
  }
  if (saved.ledgerSigned) book.ledgerSigned = true;
  for (const list of ['entered', 'beyond'] as const) {
    const recent = saved[list];
    if (!recent) continue;
    // A tab's older entries must not evict the very game that just ended
    // in the other tab. Put whichever list has the newer tail last.
    const here = book[list] ?? [];
    const localLast = !newer && here.length && !recent.includes(here[here.length - 1]);
    book[list] = [...new Set(localLast ? [...recent, ...here] : [...here, ...recent])].slice(-ENTERED);
  }
  if (saved.encounters.length > book.encounters.length) book.encounters = saved.encounters;
  for (const mark of saved.marks) {
    const slot = book.marks.findIndex(m => m.board === mark.board && m.round === mark.round);
    if (slot < 0) book.marks.push(mark);
    else if (toBig(mark.total) > toBig(book.marks[slot].total)) book.marks[slot] = mark;
  }
  return true;
}
let kept: Book | null = null;
/** The ledger in use. Anything else is read or written through this, so it holds what another tab has entered. */
export function keptBook(): Book {
  if (!changedElsewhere(key()) && kept) return kept;
  // What this tab could not write is not in the file, so it is added to, not replaced.
  if (kept) syncBook(kept);
  else kept = readBook();
  return kept;
}
export function saveBook(book: Book): boolean {
  if (!syncBook(book)) return false;
  try { keepStored(key(), JSON.stringify(book)); return true; } catch { return false; }
}

/** Enter how an Attempt ended. False if it is in the ledger already: one continued in two tabs counts as it ended first. */
export function closeBook(book: Book, game: GameState, attempt?: string): boolean {
  if (attempt) {
    const list = game.endless ? 'beyond' : 'entered';
    if (book[list]?.includes(attempt)) return false;
    book[list] = [...book[list] ?? [], attempt].slice(-ENTERED);
  }
  if (game.endless) return true;
  if (game.phase === 'victory') {
    book.wins++;
    book.losses = book.lastLoss = 0;
  } else if (game.phase === 'defeat') {
    book.losses++;
    book.lastLoss = game.round;
  }
  return true;
}

/** Keep the strongest single action for each of the nine Measures on each board. */
export function inscribe(book: Book, game: GameState, record: Reckoned): boolean {
  const target = toBig(game.targetExact);
  if (game.endless || game.round > 9 || target <= 0n || toBig(record.total) < target * 2n) return false;
  const slot = book.marks.findIndex(m => m.board === game.boardId && m.round === game.round);
  if (slot >= 0 && toBig(book.marks[slot].total) >= toBig(record.total)) return false;
  const mark: Mark = {
    seed: game.seed, board: game.boardId, device: game.instrumentId, degree: game.degree ?? 0,
    round: game.round, target: target.toString(), total: record.total, action: record.action,
    lines: record.beats.filter(b => b.kind === 'mill').map(b => {
      const line = boardOf(game.boardId).millNames[b.millId];
      return b.name + (line ? ' · ' + line : '') + ' +' + formatPoints(b.points.toString());
    }),
    relics: [...new Set(record.beats.flatMap(b => b.relics))],
  };
  if (slot >= 0) book.marks.splice(slot, 1);
  book.marks.unshift(mark);
  return true;
}

export function parting(book: Book, game: GameState): string {
  if (game.phase === 'victory') return leaves[Math.min(leaves.length, Math.max(1, book.wins)) - 1];
  if (game.endless) return '“The ninth page is signed. All the rest was yours to write.”';
  if (book.losses >= 4) return '“I’ve stopped sweeping up. You always come back for the same three stones.”';
  if (book.losses >= 2) return '“I saved your seat. Shall I lay the stones out as they were?”';
  return '“Take the page. The place where you stopped is worth a second look.”';
}

export function greeting(book: Book, game: GameState, huge: string | null, seen: string[]): string | null {
  if (huge) {
    const n = formatPoints(huge);
    if (toBig(huge) >= 5n * toBig(game.targetExact)) return 'The ink went through seven pages. I can read ' + n + ' on the counter itself.';
    return 'I had to rule another column. ' + n + ' points in one stroke!';
  }
  if (game.round === 1 && book.losses >= 2) return book.lastLoss === 1
    ? 'There. Past the first at last. I knew the bell still worked.'
    : 'I left a fold at Measure ' + roman(book.lastLoss) + '. We’ll try a different road.';
  const pair = pairs.find(([a,b]) => game.relics.includes(a) && game.relics.includes(b) && !seen.includes(a + '/' + b));
  if (pair) { seen.push(pair[0] + '/' + pair[1]); return pair[2]; }
  // The key with a seven on it has been found, and his hour with it.
  if (game.round === 1 && game.degree === 8 && automatonFinds().opened) return 'I have my hour back, thank you. I slept through most of it.';
  if (game.round === 1 && game.degree) return degreeLines[game.degree];
  if (game.round === 2 && book.wins) return book.wins >= 9
    ? 'There was a knock at the new door. I was hoping it was you.'
    : 'The drawer opened by itself this morning. Another page, perhaps.';
  return null;
}

export const oddities = [
  'Do excuse the bell under the floor. The downstairs Workshop has its own customers.',
  'My reflection has gone to lunch. If you see him on the stair, tell him I want my hat.',
  'That hand in the engraving just straightened my collar. I’d know that ring anywhere.',
];
export const replies = [
  ['Who shops downstairs?', '“Everyone who has ever gone up the stair,” he says. The bell sounds again. “There you are now.”'],
  ['Did he find his hat?', '“Yes, thank you.” The glass is empty. The voice came from inside it.'],
  ['Whose ring was it?', 'He puts his hand against the engraving. The two halves of a brass band meet at the edge of the paper.'],
] as const;

export function encounter(book: Book, game: GameState): string | null {
  // A stable draw for the visit. Opening and closing a sheet cannot reroll it.
  const roll = Math.imul(game.seed ^ Math.imul(game.round, 7919), 2654435761) >>> 0;
  const index = book.encounters.length;
  if (roll % 17 || index >= oddities.length || book.wins < index) return null;
  book.encounters.push(oddities[index]);
  return oddities[index];
}

export function lessonFromLoss(game: GameState, log: Playlog): string {
  const measure = game.challenge.measure;
  const omen = measure.omens[0];
  const last = log.measures.at(-1);
  if (!omen && game.actions > 0) return 'You still had actions. Leave a point open beside a scoring stone so you can slide out and back before the board fills.';
  if (omen) return measure.omens.map(id => OMEN_DEFS[id].name + ' · ' + advice[id]).join(' ');
  if (last && last.discards === 0 && game.roundMills < 2) return 'You made no discards. When two stones match, try discarding an odd color to find the third.';
  if (game.money >= 5 && game.round > 1) return 'You finished with $' + game.money + '. Check the next target before you leave the Workshop and spend on a line you can repeat.';
  return 'Try building two pairs around a shared gap. One stone can close both lines.';
}

export function sealAdvice(round: number, degree: number) {
  const size = sealSize(round, degree);
  return size ? 'The seal doubles the opening target. Score ' + size + ' distinct lines to bring it back down.' : '';
}

/** Disjoint contributions from the very same beats the player saw. */
export function contributions(record: Reckoned) {
  const sums = new Map<string,bigint>();
  for (const beat of record.beats) {
    const value = pointsOf(beat);
    if (!value) continue;
    const name = beat.kind === 'mill' ? millHeading(beat) : beat.kind === 'formation' ? beat.name + ' award' : beat.kind === 'bonus' ? beat.label :
      beat.kind === 'resonance' ? 'Resonance' : beat.kind === 'instrument' ? beat.label :
      beat.kind === 'aftershock' ? 'Aftershock' : 'Other bonuses';
    sums.set(name, (sums.get(name) ?? 0n) + value);
  }
  return [...sums];
}
