import { describe, expect, it } from 'vitest';
import { completeMillIds } from '../src/game/board';
import { clearMeasure, closedPoints } from '../src/game/challenge';
import {
  allStones, answerProposition, boardNow, createRun, descend, editMeasure, grantRelic, invertWorld, leaveShop, moveStone,
  pendingNature, placementTargets, placeStone, previewInvert, previewMove, previewPlace, restartRound, setTarget,
} from '../src/game/game';
import { ORDINARY_COLORS } from '../src/game/color';
import { RELIC_IDS } from '../src/game/defs';
import { INK_STROKES } from '../src/game/instruments';
import { INVENTORY_LIMIT } from '../src/game/inventory';
import type { Proposition } from '../src/game/propositions';
import { nextInt, streamOf } from '../src/game/rng';
import type { Color, GameState, InkMark, MeasureChallenge, OmenId, RelicId, SealKind, Stone } from '../src/game/types';
import { eligibleRelic } from '../src/game/workshop';
import { asOrdinary, stone } from './helpers';

const PURSE = 'compound-interest';

function run(relics: RelicId[], options: Parameters<typeof createRun>[1] = {}): GameState {
  const state = asOrdinary(createRun(101, { keepsakes: false, challenges: false, ...options }));
  return { ...state, relics, relicsAcquired: relics, auspices: [], target: 9e9, targetExact: '9000000000', actions: 20 };
}

/** Exactly these stones on the board and in the hand, with nothing scored yet. */
function lay(state: GameState, board: Record<number, Color>, hand: Color[] = []): GameState {
  const next = {
    ...state,
    board: state.board.map((_, pos) => (board[pos] ? stone({ id: `b${pos}`, color: board[pos] }) : null)),
    hand: hand.map((color, i) => stone({ id: `h${i}`, color })),
  };
  return { ...next, completedMills: completeMillIds(next.board, next.engravings, boardNow(next)) };
}

const visit = (relics: RelicId[], extra: Partial<GameState> = {}): GameState => ({
  ...setTarget(createRun(147, { degree: 5, keepsakes: false }), 0), relics, relicsAcquired: relics, pendingNatures: undefined, ...extra,
});

const counted = (state: GameState) => [state.relicGrowth?.[PURSE] ?? 0, state.interestRemainder ?? 0];

describe('The Patient Purse counts all the money earned', () => {
  it('from a proposition, unless the trade takes the relic', () => {
    const offer = (proposition: Proposition, extra: Partial<GameState> = {}) =>
      answerProposition(visit([PURSE, 'ransom'], { money: 20, interestRemainder: 9, proposition, ...extra }), true);
    expect(counted(offer({ kind: 'collector' }))).toEqual([5, 7]);
    expect(counted(offer({ kind: 'loan' }))).toEqual([10, 1]);
    expect(counted(offer({ kind: 'named', wanted: 'ransom' }))).toEqual([10, 3]);
    expect(counted(offer({ kind: 'hand' }))).toEqual([0, 9]);
    // Only what fits in a full purse is earned.
    expect(counted(offer({ kind: 'collector' }, { money: INVENTORY_LIMIT - 1 }))).toEqual([5, 0]);
    const sold = offer({ kind: 'named', wanted: PURSE });
    expect(sold.money).toBe(34);
    expect(sold.relicGrowth?.[PURSE]).toBeUndefined();
  });

  /** An Attempt whose stone `g` holds King's Decree, which the player has already. */
  const crowned = () => {
    for (let seed = 1; seed < 200; seed++) {
      const state = { ...lay(run(['divining-rod', PURSE, 'kings-decree']), { 0: 'red', 1: 'red' }, ['red']), seed, money: 2 };
      state.hand[0] = { ...state.hand[0], intrinsic: 'geode', rarity: 'rare', cracks: 2 };
      const result = placeStone(state, 0, 2);
      if (result.geodes?.[0].gift === 'kings-decree') return result;
    }
    throw new Error('no Geode held the relic');
  };

  it('from a Geode whose relic is already held', () => {
    const result = crowned();
    const cash = result.geodes![0].cash!;
    expect(cash).toBeGreaterThan(0);
    expect(result.state.money).toBe(2 + cash);
    expect(counted(result.state)).toEqual([Math.floor(cash / 10) * 5, cash % 10]);
    expect(result.relicGrowth).toContainEqual(expect.objectContaining({ relic: PURSE, amount: Math.floor(cash / 10) * 5 }));
  });

  it('from the Geode that comes with The Divining Rod', () => {
    let paid: [GameState, GameState] | undefined;
    for (let seed = 1; seed < 200 && !paid; seed++) {
      const before = { ...visit([PURSE, 'kings-decree'], { money: 4 }), seed };
      const after = grantRelic(before, 'divining-rod');
      if (pendingNature(after)) throw new Error('the gift waits for a choice');
      if (after.money > before.money) paid = [before, after];
    }
    const cash = paid![1].money - paid![0].money;
    expect(counted(paid![1])).toEqual([Math.floor(cash / 10) * 5, cash % 10]);
  });

  it('from The Trinity of Gold, and lists the growth with the action', () => {
    const spectrum = (relics: RelicId[], extra: Partial<GameState> = {}) => placeStone({
      ...lay(run(relics), { 0: 'red', 1: 'red', 2: 'red', 8: 'blue', 9: 'blue', 10: 'blue', 16: 'green', 17: 'green' }, ['green']),
      treasures: ['altars'], money: 0, interestRemainder: 3, roundFormationCounts: run([]).roundFormationCounts, ...extra,
    }, 0, 18);
    const result = spectrum([PURSE]);
    expect(result.score?.achievements.map((award) => award.id)).toContain('spectrum');
    expect(result.state.money).toBe(8);
    expect(counted(result.state)).toEqual([5, 1]);
    expect(result.relicGrowth).toEqual([{ relic: PURSE, amount: 5, total: 5 }]);
    // It pays once a Measure.
    expect(counted(spectrum([PURSE], { power: { gold: true } }).state)).toEqual([0, 3]);
    expect(counted(spectrum([]).state)).toEqual([0, 3]);
  });

  it('from mills that form when the board of a Deeper Measure turns', () => {
    let turned = 0;
    for (let game = 0; game < 12; game++) {
      let state = descend({ ...visit([PURSE, 'honest-work'], { round: 3 }), wager: { round: 3, id: 'hourglass' } }).descent!;
      const stones = allStones(state).map(({ id }, i) => stone({ id, color: ORDINARY_COLORS[(i + game) % 3] }));
      state = { ...state, hand: stones.slice(0, 4), bag: stones.slice(4), auspices: [], target: 9e9, targetExact: '9000000000', actions: 60 };
      let rng = streamOf(game, 1);
      const pick = (n: number) => { const drawn = nextInt(rng, n); rng = drawn.rng; return drawn.value; };
      for (let step = 0; step < 8; step++) {
        const points = placementTargets(state, 0);
        const { score, state: next } = placeStone(state, 0, points[pick(points.length)]);
        const [growth, rest] = counted(next), [grown, left] = counted(state);
        expect((growth - grown) * 2 + rest - left).toBe(next.money - state.money);
        turned += next.money - state.money - score!.money.reduce((sum, gain) => sum + gain.amount, 0);
        state = next;
      }
    }
    expect(turned).toBeGreaterThan(0);
  });
});

it('does not sell The Unfinished Sum in the last Workshop, where its points would come too late', () => {
  const state = visit([], { pool: { relics: [...RELIC_IDS], inscriptions: [], engravings: [], natures: [] } as never });
  const open = (round: number, endless = false) => eligibleRelic({ ...state, round, endless }, 'unfinished-sum');
  expect([6, 7, 8].map((round) => open(round))).toEqual([true, true, false]);
  expect(open(8, true)).toBe(true);
});

it('starts a relic\'s count anew once a trade has taken the relic', () => {
  const before = visit(['the-palimpsest', 'the-ninth-lamp', PURSE, 'ransom'], {
    lineColors: [['red', 'blue']], lampMills: 8, interestRemainder: 6,
  });
  const sell = (wanted: RelicId) => answerProposition({ ...before, proposition: { kind: 'named', wanted } }, true);
  expect(sell('the-palimpsest')).toMatchObject({ lineColors: undefined, lampMills: 8 });
  expect(sell('the-ninth-lamp')).toMatchObject({ lineColors: [['red', 'blue']], lampMills: undefined });
  expect(sell(PURSE)).toMatchObject({ lineColors: [['red', 'blue']], lampMills: 8, interestRemainder: undefined });
  // $14 more is counted while The Patient Purse is held.
  expect(sell('ransom')).toMatchObject({ lineColors: [['red', 'blue']], lampMills: 8, interestRemainder: 0 });
});

describe('a Resonant Seal', () => {
  it('starts open after A Quiet Evening, which leaves no resonance to open it', () => {
    const shop = visit([]);
    const upcoming: MeasureChallenge = { ...shop.challenge.upcoming!, kind: 'affliction', omens: [], afflictions: [], seals: [
      { pos: 9, kind: 'resonant', open: false }, { pos: 20, kind: 'royal', open: false },
    ] };
    const offered: GameState = { ...shop, proposition: { kind: 'quiet' }, challenge: { ...shop.challenge, upcoming } };
    const seals = (state: GameState) => state.challenge.measure!.seals.map((seal) => seal.open);
    expect(seals(leaveShop(answerProposition(offered, false)))).toEqual([false, false]);
    const quiet = leaveShop(answerProposition(offered, true));
    expect(seals(quiet)).toEqual([true, false]);
    expect(seals(restartRound(quiet))).toEqual([true, false]);
  });
});

describe('the count of open lines on a Measure\'s sheet', () => {
  const sheet = (state: GameState) => {
    const { measure } = state.challenge;
    const closed = closedPoints(measure, []);
    const open = boardNow(state).mills.filter((line) => line.every((pos) => !closed.has(pos))).length;
    return { says: measure.report.usableMills, open, reachable: measure.report.reachableMills };
  };

  it('has the line that A Quiet Evening opens with the Resonant Seal', () => {
    const won = (state: GameState) => ({ ...setTarget(state, 0), pendingNatures: undefined });
    let shop = won(createRun(5112, { degree: 1 }));
    while (shop.round < 6) shop = won(leaveShop(shop));
    expect(shop.proposition?.kind).toBe('quiet');
    const declined = leaveShop(answerProposition(shop, false));
    expect(sheet(declined)).toEqual({ says: 7, open: 7, reachable: 12 });
    expect(declined.challenge.measure.report).toEqual(shop.challenge.upcoming!.report);
    const quiet = leaveShop(answerProposition(shop, true));
    expect(sheet(quiet)).toEqual({ says: 8, open: 8, reachable: 12 });
    expect(sheet(restartRound(quiet))).toEqual({ says: 8, open: 8, reachable: 12 });
  });

  it('has the lines of a Sacrificial Seal, or an Offering, that the bag leaves open', () => {
    const shop = visit(['the-wax-seal']);
    const begin = (marks: Partial<MeasureChallenge>, bag: Stone[]) => leaveShop({ ...shop, bag, challenge: {
      ...shop.challenge, upcoming: { ...clearMeasure(shop.round + 1), kind: 'affliction', ...marks },
    } });
    const plain = shop.bag.map((one) => ({ ...one, intrinsic: 'stone' as const }));
    const sacrificial = begin({ seals: [{ pos: 9, kind: 'sacrificial', open: false }, { pos: 20, kind: 'royal', open: false }] }, plain);
    expect(sacrificial.challenge.measure.seals.map((seal) => seal.open)).toEqual([true, false]);
    expect(sheet(sacrificial)).toEqual({ says: 14, open: 14, reachable: 16 });
    // The Letter Opener draws all six stones: none is left to discard.
    const offering = begin({ offering: [1, 9] }, plain.slice(0, 6));
    expect(offering.challenge.measure.offered).toBe(true);
    expect(sheet(offering)).toEqual({ says: 16, open: 16, reachable: 16 });
  });
});

describe('a Capstone on The Firmament', () => {
  const capstone = (state: GameState, ...points: number[]) =>
    editMeasure(state, (m) => ({ ...m, kind: 'affliction', severity: 'minor', afflictions: ['capstone'], capstone: points }));
  const scribe = (board: Record<number, Color>, hand: Color[], ink: InkMark) => {
    const state = lay(run([], { board: 'firmament', instrument: 'scribe' }), board, hand);
    return { ...state, instrument: { ...state.instrument, ink: [ink], strokes: INK_STROKES[0] - 1 } };
  };

  it('takes the Scribe\'s ink when it forms a mill with the rings as they stand', () => {
    // A slide turns no ring: 1, 9 and 17 lie on one line, and so do 0, 1 and 2.
    const slide = capstone(scribe({ 9: 'red', 17: 'red', 4: 'blue' }, [], { pos: 1, color: 'red' }), 1);
    const drawn = moveStone(slide, 4, 3);
    expect(drawn.motion?.ink).toEqual({ pos: 1, color: 'red' });
    expect(drawn.score?.mills).toHaveLength(1);
    expect(previewMove(slide, 4, 3)).toEqual(drawn.score);

    // A placement turns its own ring, and the ink turns none after it: green on 21 brings 16 under 1 and 9.
    const place = capstone(scribe({ 9: 'red', 16: 'red' }, ['green'], { pos: 1, color: 'red' }), 1);
    const placed = placeStone(place, 0, 21);
    expect(placed.motion?.ink).toEqual({ pos: 1, color: 'red' });
    expect(placed.score?.mills).toHaveLength(1);
    expect(previewPlace(place, 0, 21)).toEqual(placed.score);
  });

  it('refuses ink that would form a mill only if its ring turned', () => {
    const slide = capstone(scribe({ 9: 'red', 17: 'red', 4: 'blue' }, [], { pos: 0, color: 'red' }), 0);
    const result = moveStone(slide, 4, 3);
    expect(result.ok).toBe(true);
    expect(result.motion?.ink).toBeUndefined();
    expect(result.score?.mills).toEqual([]);
  });

  it('lets The Smaragdine Tablet turn a mill onto it', () => {
    for (const color of ['red', 'blue', 'green'] as const) for (const pos of [1, 9, 17]) {
      const state = capstone(lay(run(['the-inverted-world'], { board: 'firmament' }), { 5: color, 13: color, 21: color }), pos);
      expect(previewInvert(state).reason, `${color} on ${pos}`).toBeNull();
      expect(invertWorld(state).score?.mills).toHaveLength(1);
    }
    const lone = capstone(lay(run(['the-inverted-world'], { board: 'firmament' }), { 5: 'red', 13: 'red' }), 1);
    expect(previewInvert(lone)).toMatchObject({ reason: 'color', illegal: [1] });
  });
});

describe('a Royal Seal counts every mill an action forms', () => {
  const sealed = (state: GameState, kind: SealKind, omens: OmenId[] = []) => editMeasure(state, (m) => ({
    ...m, kind: omens.length ? 'omen' : 'affliction', omens, severity: 'minor', afflictions: [], seals: [{ pos: 20, kind, open: false }],
  }));
  const open = (state: GameState) => state.challenge.measure!.seals[0].open;

  it('though an Omen keeps one from scoring again', () => {
    for (const omens of [['broken-serpent'], ['unchanging'], ['hollow'], []] as OmenId[][]) {
      // 0, 1 and 2 have scored, and 2, 3 and 4 have not. The corner they share is empty.
      const scored = lay(run([]), { 0: 'red', 1: 'red', 3: 'red', 4: 'red' }, ['red']);
      const state = sealed({ ...scored, scoredLines: [0] }, 'royal', omens);
      const result = placeStone(state, 0, 2);
      const once = omens.some((id) => id !== 'hollow');
      expect(result.score?.mills).toHaveLength(once ? 1 : 2);
      expect(result.score?.suppressed).toEqual(once ? [0] : []);
      expect(open(result.state), omens.join() || 'no Omen').toBe(true);
    }
    const single = lay(run([]), { 0: 'red', 1: 'red' }, ['red']);
    expect(open(placeStone(sealed(single, 'royal'), 0, 2).state)).toBe(false);
  });

  it('though The Crooked Rule holds one back', () => {
    const state = sealed(lay(run(['the-crooked-rule']), { 1: 'red', 7: 'red', 9: 'red' }, ['red']), 'royal');
    const result = placeStone(state, 0, 0);
    expect(result.score?.mills).toHaveLength(1);
    expect(result.score?.held).toHaveLength(1);
    expect(open(result.state)).toBe(true);
  });

  it('but a Seal that asks for a scored mill stays shut', () => {
    const state = sealed({ ...lay(run([]), { 0: 'red', 1: 'red' }, ['red']), scoredLines: [0] }, 'ancient', ['broken-serpent']);
    const result = placeStone(state, 0, 2);
    expect(result.score?.suppressed).toEqual([0]);
    expect(open(result.state)).toBe(false);
  });
});
