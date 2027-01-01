import { describe, expect, it } from 'vitest';
import { completeMillIds } from '../src/game/board';
import { RELIC_DEFS } from '../src/game/defs';
import {
  allStones, chooseCopy, chooseLiving, createRun, discardStone, editMeasure, grantRelic, leaveShop, moveStone,
  placeStone, previewAltar, previewDiscard, previewPlace, reverseStones, sacrificeStone, setTarget,
} from '../src/game/game';
import type { EngravingId, GameState, RelicId } from '../src/game/types';
import { reckon, totalOf } from '../src/reckoning';
import { asOrdinary, stone } from './helpers';

function table(relics: RelicId[], points = [0, 1]): GameState {
  const state = setTarget(asOrdinary(createRun(23, { challenges: false, keepsakes: false, instrument: 'automaton' })), 999999);
  for (const i of points) state.board[i] = stone({ id: 'p' + i });
  const completedMills = completeMillIds(state.board, state.engravings);
  return {
    ...state, actions: 10, auspices: [], relics, relicsAcquired: relics, completedMills,
    scoredLines: [...completedMills], firstMillScored: !!completedMills.length,
    hand: ['h0', 'h1', 'h2', 'h3'].map(id => stone({ id })),
    bag: ['b0', 'b1', 'b2', 'b3'].map(id => stone({ id })),
  };
}

function close(s: GameState, at = 2) {
  const r = placeStone(s, 0, at);
  expect(r.ok).toBe(true);
  expect(r.score).toEqual(previewPlace(s, 0, at));
  expect(totalOf(reckon(r))).toBe(BigInt(r.score!.exact));
  return r;
}

describe('mill replays', () => {
  it.each([1, 2])('keeps %i Ashen Coin copies for the first direct mill after an Altar replay', count => {
    const s = table(['the-living-board', 'the-sacrificial-altar', ...Array(count).fill('the-ashen-coin')]);
    const win = close(setTarget(s, 10));
    const next = leaveShop(chooseLiving(win.state, 0));
    expect(next.completedMills).toEqual([0]);
    expect(next.scoredLines).toEqual([]);
    next.auspices = [];
    next.hand.forEach(piece => piece.color = 'red');
    const locked = editMeasure(next, m => ({ ...m, locked: [{ pos: 2, color: 'red' }] }));
    const offer = sacrificeStone(locked, 0, 0);
    expect(offer.score).toEqual(previewAltar(locked, 0, 0));
    expect(offer.score).toMatchObject({ altarReplay: true, points: 30 });
    expect(offer.state.memory.used).not.toContain('the-ashen-coin');
    const reform = (state: GameState) => moveStone(moveStone(state, 2, 3).state, 3, 2);
    const first = reform(offer.state);
    expect(first.score?.points).toBe(30 * 2 ** count);
    expect(first.score?.points).toBe(reform(locked).score?.points);
    expect(reform(first.state).score?.relics).not.toContain('the-ashen-coin');
  });

  it.each([1, 2])('keeps the Tripod on the Diptych replay and the Bell on the direct line with %i copies', count => {
    const s = table(['the-silver-diptych', ...Array(count).fill('the-tripod'), ...Array(count).fill('the-ninth-bell')], [0, 1, 2, 4, 5]);
    s.actions = 1;
    const score = close(s, 6).score!;
    expect(score.mills[0].total).toBe(60 * 12 ** count);
    expect(score.achievements[0].points).toBe(300);
    expect(score.diptych?.[0].total).toBe(30 * 3 ** count);
  });
});

describe('bonuses for a direct mill skip its replays', () => {
  const altar = (s: GameState) => {
    const r = sacrificeStone(s, 0, 0);
    expect(r.score).toEqual(previewAltar(s, 0, 0));
    expect(r.score?.altarReplay).toBe(true);
    return r;
  };
  const engraved = (s: GameState, pos: number, id: EngravingId) => ({
    ...s, engravings: s.engravings.map((marks, i) => i === pos ? [id] : marks),
  });

  it.each([[1, 250], [2, 120]])('pays The Midnight Oil once with %i actions left', (actions, bonus) => {
    const score = close({ ...table(['the-first-stone', 'night-shift']), actions }).score!;
    expect(score.mills[0].total).toBe(30 + bonus);
    expect(score.firstStone?.map(mill => mill.total)).toEqual([30, 30]);

    const opposed = table(['the-opposition', 'night-shift'], [0, 1, 4, 5, 6]);
    for (const i of [4, 5, 6]) opposed.board[i]!.color = 'blue';
    const answer = close({ ...opposed, actions }).score!;
    expect(answer.mills[0].total).toBe(30 + bonus);
    expect(answer.opposition?.map(mill => mill.total)).toEqual([30]);
  });

  it('doubles a mill of The Silvered Edge, and neither its First Stone nor its Altar replays', () => {
    const s = table(['the-first-stone', 'silvered-edge'], [0, 1, 4]);
    const twice = moveStone(moveStone(s, 4, 3).state, 3, 2);
    expect(twice.score?.mills[0].total).toBe(60);
    expect(twice.score?.firstStone?.map(mill => mill.total)).toEqual([30, 30]);
    expect(altar({ ...twice.state, relics: ['the-sacrificial-altar', 'silvered-edge'] }).score?.points).toBe(30);
  });

  it.each([['even', [], 150], ['uneven', [23], 75]] as const)('pays The Balance once with %s colors', (_, more, direct) => {
    const s = table(['the-first-stone'], [0, 1, 8, 11, 14, 16, 19, 22, ...more]);
    for (const i of [8, 11, 14]) s.board[i]!.color = 'blue';
    for (const i of [16, 19, 22, ...more]) s.board[i]!.color = 'green';
    s.instrumentId = 'balance';
    const r = close(s);
    expect(r.score?.mills[0].total).toBe(direct);
    expect(r.score?.firstStone?.map(mill => mill.total)).toEqual([30, 30]);
    expect(altar({ ...r.state, relics: ['the-sacrificial-altar'] }).score?.points).toBe(30);
  });

  it('adds The Fallen Step to the direct mill alone', () => {
    const s: GameState = { ...table(['the-first-stone'], [0, 1, 8, 9, 10]), treasures: ['stair'] };
    const r = close(s);
    expect(r.score?.mills[0].total).toBe(90);
    expect(r.score?.firstStone?.map(mill => mill.total)).toEqual([30, 30]);
    expect(altar({ ...r.state, relics: ['the-sacrificial-altar'] }).score?.points).toBe(30);
  });

  it('gives Empowered and Infusion only to the direct mill', () => {
    const first = close(engraved(table(['the-first-stone']), 1, 'empowered'));
    expect(first.score?.mills[0].total).toBe(60);
    expect(first.score?.firstStone?.map(mill => mill.total)).toEqual([30, 30]);
    expect(altar({ ...first.state, relics: ['the-sacrificial-altar'] }).score?.points).toBe(30);

    const infused = close(engraved(table(['the-first-stone']), 1, 'infusion'));
    expect(infused.score?.firstStone).toHaveLength(2);
    expect(infused.state.board[1]?.baseValue).toBe(17);
    expect(altar({ ...infused.state, relics: ['the-sacrificial-altar'] }).state.board[1]?.baseValue).toBe(17);
  });

  it('does not count a replayed Restoration as another one for Infusion', () => {
    const s = engraved(table(['eurydices-farewell']), 0, 'infusion');
    s.board[1] = stone({ id: 'ghost', spectral: true, ghostActions: 1 });
    s.scoredLines = [0];
    s.firstMillScored = true;
    const r = close(s);
    expect(r.score?.mills[0].formation).toBe('restoration');
    expect(r.score?.farewell).toHaveLength(1);
    expect([0, 2].map(i => r.state.board[i]?.baseValue)).toEqual([17, 17]);
  });

  it('lends the base value of Quartz only to the direct mill', () => {
    const s = table(['the-sacrificial-altar'], [0, 1]);
    Object.assign(s.board[1]!, { type: 'quartz', enhancements: ['quartz'], baseValue: 50 });
    const r = close(s);
    expect(r.score?.points).toBe(150);
    expect(altar(r.state).score?.points).toBe(70);
  });
});

describe('Treasury copies unique relics without granting new uses', () => {
  function copied(id: RelicId, points: number[]) {
    const state = grantRelic(table([id], points), 'philosophers-cabinet');
    expect(state.relics.filter(r => r === id)).toHaveLength(2);
    return state;
  }

  it('allows only one Turning Key swap, even with a paid slide between swaps', () => {
    const s = copied('the-reversal', [0, 1, 2, 20]);
    s.board[1]!.color = 'blue';
    const first = reverseStones(s, 1, 20);
    expect(first.ok).toBe(true);
    const slide = moveStone(first.state, 2, 3);
    expect(slide.ok).toBe(true);
    expect(reverseStones(slide.state, 1, 20).ok).toBe(false);
  });

  it('allows only one Mask placement', () => {
    const s = copied('the-doppelganger', [0, 2, 20]);
    s.board[20]!.baseValue = 60;
    const first = close(chooseCopy(s, 20), 1).state;
    expect(first.board[1]?.baseValue).toBe(60);
    expect(close(chooseCopy(first, 20), 4).state.board[4]?.baseValue).toBe(10);
  });

  it('does not draw again when the third Compass side is remade', () => {
    const s = copied('the-compass', [0, 1, 2, 4, 5, 6]);
    const first = close(s, 3);
    expect(first.compass?.drawn).toBe(true);
    const away = moveStone(first.state, 3, 11);
    expect(away.ok).toBe(true);
    const back = moveStone(away.state, 11, 3);
    expect(back.ok).toBe(true);
    expect(back.compass).toBeUndefined();
  });
});

describe('large stacks keep whole inventory values and accurate receipts', () => {
  const max = Number.MAX_SAFE_INTEGER;
  it.each([49, 50, 64, 1024])('returns the stone for %i Pelicans', n => {
    const s = table(Array(n).fill('the-pelican'));
    const r = discardStone(s, 0);
    expect(r).toEqual(previewDiscard(s, 0));
    expect(r.state.discard).toHaveLength(0);
    const expected = n === 49 ? 10 * 2 ** n : max;
    expect(r.state.hand.at(-1)).toMatchObject({ id: 'h0', baseValue: expected });
    expect(r.discard?.pelican?.after).toBe(expected);
  });

  it('banks and scores a returned Pelican stone exactly with the Censer and Brazier', () => {
    const s = table(['the-censer', 'the-pyre', ...Array(50).fill('the-pelican')]);
    const first = discardStone(s, 0).state;
    const second = discardStone(first, first.hand.length - 1).state;
    const third = discardStone(second, 1).state;
    const r = close(third);
    // Three discards bank 10 + max + 10 + 180. Only the last two stay in the pile.
    expect(r.score!.exact).toBe(String(2n * BigInt(max) + 240n));
  });

  it.each([31, 32, 64, 1024])('applies %i Rubedos to a Pearl and reports the actual gain', n => {
    const s = table(Array(n).fill('redoubled'));
    s.hand[0].intrinsic = 'ruby';
    const r = close(s);
    const expected = n === 31 ? 10 + 10 * 3 ** n : max;
    expect(r.state.board[2]?.baseValue).toBe(expected);
    expect(r.score?.rubyGains[0].amount).toBe(expected - 10);
    expect(JSON.parse(JSON.stringify(r.state)).board[2].baseValue).toBe(expected);
  });

  it('shares only the actual gain with another Pearl and scores the full line above the limit', () => {
    const s = table(['royal-blood', ...Array(32).fill('redoubled')]);
    s.hand[0].intrinsic = s.bag[0].intrinsic = 'ruby';
    s.hand[0].baseValue = max - 9;
    const r = close(s);
    expect(r.score!.exact).toBe(String(BigInt(max) + 11n));
    expect(allStones(r.state).find(piece => piece.id === 'h0')?.baseValue).toBe(max);
    expect(allStones(r.state).find(piece => piece.id === 'b0')?.baseValue).toBe(14);
  });

  it.each([0, 5, max])('credits the Patient Purse for only the $%i that fits', room => {
    const s = table(['compound-interest', ...Array(53).fill('gilded-lineage')]);
    s.money = max - room;
    s.interestRemainder = 6;
    s.hand[0].intrinsic = 'gold';
    const r = close(s);
    expect(r.state.money).toBe(max);
    expect(r.state.interestRemainder).toBe(Number((BigInt(room) + 6n) % 10n));
    expect(r.state.relicGrowth?.['compound-interest'] ?? 0).toBe(Number((BigInt(room) + 6n) / 10n * 5n));
  });

  it.each([51, 52, 53, 64, 1024])('pays %i Chrysopoeias without losing the previous purse balance', n => {
    const s = table(Array(n).fill('gilded-lineage'));
    s.money = 1;
    s.hand[0].intrinsic = 'gold';
    const r = close(s);
    const expected = n === 51 ? 1 + 3 * 2 ** n : max;
    expect(r.state.money).toBe(expected);
    expect(r.score?.money.reduce((v, gain) => v + gain.amount, 0)).toBe(expected - 1);
    expect(reckon(r).find(beat => beat.kind === 'money')?.total).toBe(expected - 1);
  });
});

// A replay with three base-10 stones and no relic bonuses pays 30 at mastery I.
// Each row pins the totals before the wording pass for one and two copies.
// For permanent bonuses the final column is the amount already earned per copy.
type ReplayCase = [RelicId, number, number, number?];
const cases: Record<string, ReplayCase[]> = {
  'simple': [
    ['architects-seal', 75, 120],
    ['empty-throne', 90, 270],
    ['isolation', 60, 120],
    ['the-hermit', 72, 114],
    ['the-grand-design', 70, 110],
    ['the-collector', 48, 66],
    ['crownless-fortune', 50, 70],
    ['the-hoarder', 85, 140],
    ['monochrome', 75, 150],
    ['the-unplayed', 60, 90],
    ['glass-house', 90, 270],
    ['bookends', 60, 90],
    ['outer-watch', 130, 230],
    ['scarlet-seal', 90, 150],
    ['mortar', 70, 110],
    ['yardstick', 60, 90],
    ['gambler', 90, 90],
    ['the-plain-habit', 60, 120],
    ['the-tarocchi', 60, 120],
    ['the-full-lamp', 110, 190],
  ],
  'reflection': [
    ['the-tripod', 90, 270],
    ['low-tide', 95, 160],
  ],
  'spectrum': [
    ['the-peacocks-tail', 90, 270],
  ],
  'perfect-ring': [
    ['the-junction', 170, 340],
    ['solomons-circle', 280, 1120],
  ],
  'inscribed': [
    ['brotherhood', 90, 270],
    ['sympathetic-cut', 180, 330],
    ['accord', 60, 90],
    ['the-illuminated-page', 90, 270],
  ],
  'green': [
    ['jade-seal', 90, 150],
    ['the-merchant-king', 90, 270],
  ],
  'wild': [
    ['alchemists-eye', 60, 120],
    ['the-wild-court', 60, 120],
  ],
  'stock': [
    ['the-chisel', 400, 580],
    ['small-fortune', 440, 880],
    ['the-undertaker', 245, 270],
    ['the-chromatic-funeral', 253, 286],
    ['penny-pincher', 275, 330],
    ['counterweight', 320, 420],
    ['architect', 880, 3520],
    ['devils-contract', 660, 1980],
    ['the-stylite', 440, 880],
    ['the-drained-flask', 660, 1980],
    ['the-touchstone', 440, 880],
  ],
  'growth': [
    ['apprentice', 38, 46, 8],
    ['historian', 38, 46, 8],
    ['scavenger', 35, 40, 5],
    ['ashes-to-ashes', 45, 60, 15],
    ['miser', 50, 70, 20],
    ['survivor', 80, 130, 50],
    ['compound-interest', 35, 40, 5],
    ['pilgrim', 36, 42, 6],
    ['bellows', 42, 54, 12],
    ['vault', 38, 46, 8],
    ['timekeeper', 55, 80, 25],
    ['the-memory-glass', 70, 110, 40],
    ['the-mended-vessel', 42, 54, 12],
    ['the-pontifex', 60, 90, 30],
    ['the-iris-glass', 80, 130, 50],
    ['the-black-drop', 50, 70, 20],
    ['the-sounding-board', 34, 38, 4],
  ],
  'different': [
    ['the-menagerie', 90, 270],
  ],
  'void': [
    ['torricellis-tube', 176, 302],
  ],
  'mirror': [
    ['hall-of-mirrors', 50, 70],
  ],
  'trickster': [
    ['sleight-of-hand', 60, 90],
  ],
  'history': [
    ['communion', 60, 120],
    ['empty-sleeve', 120, 210],
    ['the-worn-sandal', 110, 190],
    ['the-tetraktys', 90, 270],
    ['the-taken-men', 50, 70],
  ],
  'crossing': [
    ['spindle', 110, 190],
  ],
  'marriage': [
    ['the-alchemical-marriage', 90, 90],
  ],
  'ghost': [
    ['spirit-lantern', 110, 190],
  ],
  'blue': [
    ['indigo-seal', 90, 150],
  ],
};

function replayTable(shape: string) {
  const positions: Record<string, number[]> = {
    reflection: [0, 1, 2, 4, 5, 6],
    spectrum: [0, 1, 2, 8, 9, 10, 16, 17, 18],
    'perfect-ring': [0, 1, 2, 3, 4, 5, 6, 7],
    crossing: [1, 9, 17],
  };
  const s = table(['the-sacrificial-altar'], positions[shape] ?? [0, 1, 2]);
  s.hand[2].color = 'green';
  s.hand[3].color = 'blue';
  switch (shape) {
    case 'spectrum':
      for (const i of [8, 9, 10, 16, 17, 18]) s.board[i]!.color = i < 16 ? 'blue' : 'green';
      break;
    case 'inscribed':
      for (const i of [0, 1, 2]) Object.assign(s.board[i]!, { type: 'ruby', enhancements: ['ruby'] });
      break;
    case 'blue':
    case 'green':
      for (const piece of [s.board[0]!, s.board[1]!, s.board[2]!, s.hand[0]]) piece.color = shape;
      s.memory.lastSpent = 10;
      break;
    case 'wild': s.board[1]!.type = 'prism'; break;
    case 'different': s.board[1]!.intrinsic = 'ruby'; s.board[2]!.intrinsic = 'gold'; break;
    case 'void':
    case 'mirror':
    case 'trickster': s.board[1]!.intrinsic = shape; break;
    case 'stock':
      s.actions = 1;
      s.money = 2;
      s.board[1]!.baseValue = 60;
      s.bag = [];
      s.memory.tenure[0] = 6;
      s.discard = [stone({ id: 'dead' })];
      s.memory.discards = [{ id: 'dead', color: 'red' }];
      for (const i of [0, 1, 2]) s.engravings[i] = ['royal'];
      break;
    case 'history':
      s.board[5] = stone({ id: 'loose' });
      s.hand[1].color = 'blue';
      s.memory.seen = ['simple', 'linked', 'double', 'bridge'];
      s.memory.sandal = { p0: 80 };
      s.board[1]!.type = 'ruby';
      s.board[2]!.type = 'quartz';
      break;
    case 'marriage':
      s.board[0]!.type = 'onyx';
      s.board[1]!.intrinsic = 'gold';
      s.board[2]!.intrinsic = 'ruby';
      break;
    case 'ghost': s.board[1]!.spectral = true; break;
  }
  return s;
}

describe('replay wording matches the score', () => {
  const rows = Object.entries(cases).flatMap(([shape, entries]) =>
    entries.map(([id, single, double, growth]) => ({ shape, id, single, double, growth })));

  it('covers the 74 replay bonuses and keeps direct-only triggers distinct', () => {
    expect(new Set(rows.map(row => row.id)).size).toBe(74);
    for (const id of ['the-ashen-coin', 'the-ninth-bell', 'the-censer', 'the-pyre', 'ninth-notch', 'night-shift', 'silvered-edge'] as const) {
      expect(RELIC_DEFS[id].effect).toMatch(/direct mill/i);
      expect(RELIC_DEFS[id].effect).not.toMatch(/replay/i);
    }
  });

  it.each(rows)('$id applies on a $shape replay', ({ shape, id, single, double, growth }) => {
    expect(RELIC_DEFS[id].effect).toMatch(/\breplays?\b/i);
    const state = replayTable(shape);
    const line = state.completedMills[0];
    const baseline = previewAltar(state, 0, line)!;
    expect(baseline.points).toBeLessThan(single);
    for (const count of [1, 2]) {
      const s = { ...state, relics: [...state.relics, ...Array(count).fill(id)] };
      if (growth) s.relicGrowth = { [id]: growth * count };
      const r = sacrificeStone(s, 0, line);
      expect(r.score).toEqual(previewAltar(s, 0, line));
      expect(r.score).toMatchObject({ altarReplay: true, points: count === 1 ? single : double });
      expect(totalOf(reckon(r))).toBe(BigInt(r.score!.exact));
      expect(r.practice ?? []).toHaveLength(0);
      expect(r.score?.resonance).toEqual([]);
    }
  });
});
