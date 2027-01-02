import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds, emptyBoard } from '../src/game/board';
import { RELIC_DEFS, RELIC_IDS, canOwn } from '../src/game/defs';
import { HIDDEN_RELICS } from '../src/game/relics';
import { allStones, createRun, editMeasure, forceChallenge, grantRelic, leaveShop, moveStone, placeStone, pendingNature, previewMove, previewPlace, restartRound, setTarget } from '../src/game/game';
import { GEODE, INTRINSIC_DEFS, INTRINSIC_IDS, chimeraNature, geodeNature, natureName, rarityOf } from '../src/game/intrinsic';
import type { ActionResult, ActionScore, Color, GameState, IntrinsicId, OmenId, RelicId, Stone } from '../src/game/types';
import { reckon, totalOf } from '../src/reckoning';
import { asOrdinary, stone } from './helpers';

const paint = { r: 'red', b: 'blue', g: 'green', p: 'prismatic' } as const;
interface Setup { relics?: RelicId[]; scored?: number[]; board?: Record<number, Partial<Stone>>; hand?: Partial<Stone>[]; patch?: Partial<GameState> }

/** A quiet Classic board. `layout` reads "r0 r1 b4": a color and a point for each stone. */
function table(layout: string, { relics = [], scored = [], board = {}, hand = [{}, {}, {}], patch = {} }: Setup = {}): GameState {
  const run = asOrdinary(createRun(7, { challenges: false, keepsakes: false }));
  const geometry = boardOf('classic');
  const cells = emptyBoard(geometry);
  for (const word of layout.split(' ').filter(Boolean)) {
    const pos = Number(word.slice(1));
    cells[pos] = stone({ id: `b${pos}`, color: paint[word[0] as keyof typeof paint], ...board[pos] });
  }
  return {
    ...run, board: cells, hand: hand.map((extra, i) => stone({ id: `h${i}`, ...extra })), relics,
    completedMills: completeMillIds(cells, run.engravings, geometry), scoredLines: scored, auspices: [],
    target: 1_000_000, targetExact: '1000000', actions: 12, ...patch,
  };
}

/** Play it, and check on the way that the preview, the total and the shown beats all agree. */
function settle(state: GameState, preview: ActionScore | null | undefined, result: ActionResult): ActionResult {
  expect(result.ok).toBe(true);
  expect(result.score ?? null).toEqual(preview ?? null);
  expect(totalOf(reckon(result))).toBe(BigInt(result.score?.exact ?? 0));
  expect(allStones(result.state)).toHaveLength(allStones(state).length);
  return result;
}
const place = (state: GameState, pos: number, index = 0) => settle(state, previewPlace(state, index, pos), placeStone(state, index, pos));
const slide = (state: GameState, from: number, to: number) => settle(state, previewMove(state, from, to), moveStone(state, from, to));
const factor = (result: ActionResult, relic: RelicId, mill = 0) => result.score!.mills[mill].multipliers.find(m => m.relic === relic)?.factor;
const flat = (result: ActionResult, relic: RelicId) => result.score!.mills[0].flats.find(f => f.relic === relic)?.amount;
const grown = (result: ActionResult, id: string) => allStones(result.state).find(s => s.id === id)!.baseValue - 10;
const kept = (result: ActionResult, id: RelicId) => result.state.relicGrowth?.[id];
const formation = (result: ActionResult) => result.score!.mills[0].formation;

const LINKED = 'r0 r1 r2 r3';
const BRIDGE = 'r6 r7 r0 r22 r23 r16';
const RING = 'r0 r1 r2 r3 r4 r5 r6';

describe('the 250 relics', () => {
  it('adds twenty-seven, none of them legendary', () => {
    const fresh = RELIC_IDS.filter(id => !HIDDEN_RELICS.includes(id)).slice(223, 250);
    expect(RELIC_IDS).toHaveLength(284);
    expect(fresh).toHaveLength(27);
    expect(fresh.filter(id => RELIC_DEFS[id].rarity === 'legendary')).toEqual([]);
  });

  it('stacks a second copy of each new multiplier, and allows one Hammer and one Bestiary', () => {
    expect(factor(place(table('r0 r1', { relics: ['the-plumb-line', 'the-plumb-line'] }), 2), 'the-plumb-line')).toBeDefined();
    expect(place(table('r0 r1', { relics: ['the-plumb-line', 'the-plumb-line'] }), 2).score!.mills[0].factor).toBe(4);
    for (const id of ['the-assayers-hammer', 'the-bestiary'] as const) expect(canOwn([id], id)).toBe(false);
  });
});

describe('relics that answer a formation', () => {
  it('The Plumb Line doubles a Simple Mill only', () => {
    expect(factor(place(table('r0 r1', { relics: ['the-plumb-line'] }), 2), 'the-plumb-line')).toBe(2);
    expect(factor(place(table(LINKED, { relics: ['the-plumb-line'], scored: [0] }), 4), 'the-plumb-line')).toBeUndefined();
  });

  it('Homer’s Golden Chain triples a Linked Mill only', () => {
    const linked = place(table(LINKED, { relics: ['the-golden-chain'], scored: [0] }), 4);
    expect(formation(linked)).toBe('linked');
    expect(factor(linked, 'the-golden-chain')).toBe(3);
    expect(factor(place(table('r0 r1', { relics: ['the-golden-chain'] }), 2), 'the-golden-chain')).toBeUndefined();
  });

  it('The Grafting Knife grows each stone of the Linked Mill by 5, and no other', () => {
    const linked = place(table(LINKED, { relics: ['the-grafting-knife'], scored: [0] }), 4);
    expect(['b2', 'b3', 'h0', 'b0'].map(id => grown(linked, id))).toEqual([5, 5, 5, 0]);
  });

  it('The Twin Cupels pay 2 actions once a Measure', () => {
    const start = table('r0 r1 r3 r4', { relics: ['the-twin-cupels'] });
    const first = place(start, 2);
    expect(first.score!.double).toBe(true);
    expect(first.state.actions).toBe(start.actions - 1 + 2);
    const spent = place({ ...start, roundFormationCounts: { ...start.roundFormationCounts, double: 1 } }, 2);
    expect(spent.state.actions).toBe(start.actions - 1);
  });

  it('The Rebis grows only the stone two lines share', () => {
    const double = place(table('r0 r1 r3 r4', { relics: ['the-rebis'] }), 2);
    expect(['h0', 'b0', 'b4'].map(id => grown(double, id))).toEqual([15, 0, 0]);
  });

  it('The Moneychanger pays $2 for an Exchange', () => {
    const start = table('r0 r1 r2 r8 r10', { relics: ['the-moneychanger'], scored: [0] });
    const exchange = slide(start, 1, 9);
    expect(formation(exchange)).toBe('exchange');
    expect(exchange.state.money).toBe(start.money + 2);
    expect(place(table('r0 r1', { relics: ['the-moneychanger'] }), 2).score!.money).toEqual([]);
  });

  it.each([
    ['the-mended-vessel', 'restoration', 12, table('r0 r1', { relics: ['the-mended-vessel'], scored: [0] }), 2],
    ['the-pontifex', 'bridge', 30, table(BRIDGE, { relics: ['the-pontifex'], scored: [3, 11] }), 15],
  ] as const)('%s remembers each %s for the rest of the Attempt', (id, kind, points, start, pos) => {
    const first = place(start, pos);
    expect(formation(first)).toBe(kind);
    expect(flat(first, id)).toBeUndefined();
    expect(kept(first, id)).toBe(points);
    const later = place({ ...table('r0 r1', { relics: [id] }), relicGrowth: first.state.relicGrowth }, 2);
    expect(flat(later, id)).toBe(points);
  });

  it('The Iris Glass remembers a Spectrum, and the Peacock’s Tail multiplies while its colors stand', () => {
    const layout = 'r0 r1 r2 b4 b5 b6 g16 g17';
    const green = [{ color: 'green' as Color }, {}, {}];
    const start = table(layout, { relics: ['the-iris-glass', 'the-peacocks-tail'], scored: [0, 2], hand: green });
    const spectrum = place(start, 18);
    expect(spectrum.score!.achievements.map(a => a.id)).toContain('spectrum');
    expect(kept(spectrum, 'the-iris-glass')).toBe(50);
    expect(factor(spectrum, 'the-peacocks-tail')).toBe(3);
    // A later mill still scores ×3: the colors stand, though the Spectrum is already paid.
    const later = place({ ...spectrum.state, board: spectrum.state.board.map((s, i) => (i === 12 || i === 13 ? stone({ id: `n${i}` }) : s)), hand: [stone({ id: 'x' })] }, 14);
    expect(factor(later, 'the-peacocks-tail')).toBe(3);
    expect(kept(later, 'the-iris-glass')).toBe(50);
    const two = place(table('r0 r1 r2 b4 b5', { relics: ['the-peacocks-tail'], scored: [0], hand: [{ color: 'blue' }] }), 6);
    expect(factor(two, 'the-peacocks-tail')).toBeUndefined();
  });

  it('Solomon’s Circle and The Athanor answer the mill that closes a ring', () => {
    const ring = place(table(RING, { relics: ['solomons-circle', 'the-athanor'], scored: [0, 1, 2] }), 7);
    expect(ring.score!.achievements.map(a => a.id)).toContain('perfect-ring');
    expect(factor(ring, 'solomons-circle')).toBe(4);
    expect(['b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'h0'].map(id => grown(ring, id))).toEqual(Array(8).fill(20));
    const elsewhere = place({ ...ring.state, board: ring.state.board.map((s, i) => (i === 16 || i === 17 ? stone({ id: `n${i}` }) : s)), hand: [stone({ id: 'x' })] }, 18);
    expect(factor(elsewhere, 'solomons-circle')).toBe(4);
    expect(grown(elsewhere, 'n16')).toBe(0);
    expect(factor(place(table('r0 r1', { relics: ['solomons-circle'] }), 2), 'solomons-circle')).toBeUndefined();
  });

  it('The Tetraktys counts the mill’s own formation toward four', () => {
    const counts = (kinds: number): GameState => {
      const start = table('r0 r1', { relics: ['the-tetraktys'] });
      const seen = (['linked', 'exchange', 'reflection', 'bridge'] as const).slice(0, kinds);
      return { ...start, memory: { ...start.memory, seen } };
    };
    expect(factor(place(counts(2), 2), 'the-tetraktys')).toBeUndefined();
    expect(factor(place(counts(3), 2), 'the-tetraktys')).toBe(3);
  });
});

describe('relics that open another way to play', () => {
  it('The Stylite’s Pillar needs one stone that has stood for 4 actions', () => {
    const start = (stay: number) => {
      const game = table('r0 r1', { relics: ['the-stylite'] });
      const tenure = game.board.map((_, pos) => (pos === 0 ? stay : 0));
      return { ...game, memory: { ...game.memory, tenure } };
    };
    expect(factor(place(start(3), 2), 'the-stylite')).toBeUndefined();
    expect(factor(place(start(4), 2), 'the-stylite')).toBe(2);
  });

  it('The Plain Habit wants three uninscribed plain Stones', () => {
    const relics: RelicId[] = ['the-plain-habit'];
    expect(factor(place(table('r0 r1', { relics }), 2), 'the-plain-habit')).toBe(2);
    expect(factor(place(table('r0 r1', { relics, board: { 0: { intrinsic: 'gold' } } }), 2), 'the-plain-habit')).toBeUndefined();
    expect(factor(place(table('r0 r1', { relics, board: { 0: { type: 'jasper' } } }), 2), 'the-plain-habit')).toBeUndefined();
    expect(factor(place(table('r0 r1', { relics, board: { 0: { spectral: true } } }), 2), 'the-plain-habit')).toBeUndefined();
  });

  it('The Illuminated Page counts six inscriptions on the line', () => {
    const cut: Partial<Stone> = { type: 'crown', enhancements: ['obsidian'] };
    const page = (extra: Partial<Stone>) => place(table('r0 r1', { relics: ['the-illuminated-page'], board: { 0: cut, 1: cut }, hand: [extra] }), 2);
    expect(factor(page({ type: 'crown' }), 'the-illuminated-page')).toBeUndefined();
    expect(factor(page(cut), 'the-illuminated-page')).toBe(3);
  });

  it('The Drained Flask reads the bag before the draw', () => {
    const start = table('r0 r1', { relics: ['the-drained-flask'] });
    expect(factor(place(start, 2), 'the-drained-flask')).toBeUndefined();
    expect(factor(place({ ...start, bag: [] }, 2), 'the-drained-flask')).toBe(3);
  });

  it('The Tarocchi looks at the stones left in hand', () => {
    const play = (...rest: Color[]) => factor(place(table('r0 r1', { relics: ['the-tarocchi'], hand: ['red' as Color, ...rest].map(color => ({ color })) }), 2), 'the-tarocchi');
    expect(play('red', 'blue', 'green')).toBe(2);
    expect(play('blue', 'green')).toBeUndefined();
    expect(play('prismatic')).toBe(2);
  });

  it('The Touchstone needs a base value of 50', () => {
    const play = (baseValue: number) => factor(place(table('r0 r1', { relics: ['the-touchstone'], board: { 0: { baseValue } } }), 2), 'the-touchstone');
    expect([play(49), play(50)]).toEqual([undefined, 2]);
  });

  it('Torricelli’s Tube counts the empty points once the stone is down', () => {
    const relics: RelicId[] = ['torricellis-tube'];
    const result = place(table('r0 r1', { relics, board: { 0: { intrinsic: 'void', rarity: 'rare' } } }), 2);
    expect(flat(result, 'torricellis-tube')).toBe(6 * 21);
    expect(flat(place(table('r0 r1', { relics }), 2), 'torricellis-tube')).toBeUndefined();
  });

  it('The Full Lamp counts the action being taken', () => {
    expect(flat(place(table('r0 r1', { relics: ['the-full-lamp'] }), 2), 'the-full-lamp')).toBe(8 * 12);
    expect(flat(place(table('r0 r1', { relics: ['the-full-lamp'], patch: { actions: 1 } }), 2), 'the-full-lamp')).toBe(8);
  });

  it('The Lituus triples the mill an Auspice answers, not the next one', () => {
    const start = table('r0 r1 r9 r10', { relics: ['the-lituus'], patch: { auspices: [{ pos: 0, kind: 'purse' }] } });
    const first = place(start, 2);
    expect(factor(first, 'the-lituus')).toBe(3);
    expect(factor(place({ ...first.state, hand: [stone({ id: 'x' })] }, 8), 'the-lituus')).toBeUndefined();
  });

  it('The Black Drop and The Sounding Board remember what an action did', () => {
    const drop = place(table('r0 r1', { relics: ['the-black-drop'], hand: [{ intrinsic: 'eclipse', rarity: 'legendary' }] }), 2);
    expect(drop.score!.absorbed).toHaveLength(2);
    expect(kept(drop, 'the-black-drop')).toBe(40);
    const chain = place(table(RING, { relics: ['the-sounding-board'], scored: [0, 1, 2], board: { 0: { type: 'crown' } } }), 7);
    const lines = new Set(chain.score!.resonance.map(award => award.millId)).size;
    expect(lines).toBeGreaterThan(0);
    expect(kept(chain, 'the-sounding-board')).toBe(4 * lines);
  });

  it('The Moon Almanac charges every Moonstone as the Measure begins', () => {
    const start = table('', { relics: ['the-moon-almanac'], hand: [{ intrinsic: 'moonstone', rarity: 'rare' }, {}] });
    const next = leaveShop(setTarget(start, 0));
    expect(next.round).toBe(2);
    expect(next.memory.moon).toEqual({ h0: 1 });
  });

  it.each([
    ['torricellis-tube', 'void'], ['the-moon-almanac', 'moonstone'], ['the-black-drop', 'eclipse'],
    ['the-assayers-hammer', 'geode'], ['the-bestiary', 'chimera'],
  ] as const)('%s offers a plain Stone the nature %s', (id, nature) => {
    const given = grantRelic(table('', {}), id);
    expect(RELIC_DEFS[id].natureGift).toBe(nature);
    expect(pendingNature(given)?.relic ?? id).toBe(id);
  });
});

describe('Geode', () => {
  const geode: Partial<Stone> = { intrinsic: 'geode', rarity: 'rare' };
  const line = (cracks?: number, setup: Setup = {}) => table('r0 r1', { ...setup, board: { 0: { ...geode, cracks } } });
  const at = (result: ActionResult) => allStones(result.state).find(s => s.id === 'b0')!;

  it('opens after its third scoring action into a rare or legendary nature the seed fixed', () => {
    expect(at(place(line(), 2))).toMatchObject({ intrinsic: 'geode', cracks: 1, baseValue: 10 });
    const opened = place(line(2), 2);
    const nature = geodeNature(7, 'b0');
    expect(at(opened)).toMatchObject({ intrinsic: nature, rarity: rarityOf(nature), baseValue: 10 + GEODE.growth });
    expect(at(opened)).not.toHaveProperty('cracks');
    expect(opened.geodes).toEqual([{ stoneId: 'b0', position: 0, nature, amount: 20 }]);
    expect(reckon(opened).some(beat => beat.kind === 'geodes')).toBe(true);
    // The action that opened it was scored by a sealed stone.
    expect(opened.score!.exact).toBe(place(line(), 2).score!.exact);
  });

  it('counts one crack for an action, however many lines it scores in', () => {
    const start = table('r0 r1 r3 r4', { hand: [geode] });
    expect(allStones(place(start, 2).state).find(s => s.id === 'h0')?.cracks).toBe(1);
  });

  it('opens at once for The Assayer’s Hammer, with twice the base value', () => {
    expect(at(place(line(undefined, { relics: ['the-assayers-hammer'] }), 2))).toMatchObject({ intrinsic: geodeNature(7, 'b0'), baseValue: 50 });
  });

  it('stays sealed while an Omen silences natures, and for a ghost', () => {
    const challenge = forceChallenge(line(2), { omens: ['black-sun'] }).challenge;
    expect(at(place({ ...line(2), challenge }, 2))).toMatchObject({ intrinsic: 'geode', cracks: 2 });
    const calm = forceChallenge(line(2), { omens: [] }).challenge;
    const dormant = editMeasure({ ...line(2), challenge: calm }, m => ({ ...m, dormant: [0] }));
    expect(at(place(dormant, 2))).toMatchObject({ intrinsic: 'geode', cracks: 2 });
    const ghost = table('r0 r1', { board: { 0: { ...geode, cracks: 2, spectral: true, ghostActions: 5 } } });
    expect(placeStone(ghost, 0, 2).geodes).toBeUndefined();
  });

  it('holds every rare and legendary nature somewhere, and never a mystery', () => {
    const found = new Set(Array.from({ length: 600 }, (_, seed) => geodeNature(seed, 's01')));
    const wonders = INTRINSIC_IDS.filter(id => ['rare', 'legendary'].includes(INTRINSIC_DEFS[id].rarity) && !['geode', 'chimera'].includes(id));
    expect([...found].sort()).toEqual(wonders.sort());
  });
});

describe('Chimera', () => {
  const chimera: Partial<Stone> = { intrinsic: 'chimera', rarity: 'rare' };
  const next = (relics: RelicId[] = []) => leaveShop(setTarget(table('', { relics, hand: [chimera, {}] }), 0));
  const beast = (state: GameState) => allStones(state).find(s => s.id === 'h0')!;

  it('wears a nature for the Measure and sheds it in the Workshop', () => {
    const playing = next();
    const guise = chimeraNature(7, 'h0', 2);
    expect(beast(playing)).toMatchObject({ chimera: true, intrinsic: guise, rarity: 'rare' });
    expect(natureName(beast(playing))).toBe(`Chimera (${INTRINSIC_DEFS[guise].name})`);
    const shop = setTarget(playing, 0);
    expect(shop.phase).toBe('shop');
    expect(beast(shop)).toMatchObject({ intrinsic: 'chimera', rarity: 'rare' });
    expect(beast(shop)).not.toHaveProperty('chimera');
    expect(beast(leaveShop(shop)).intrinsic).toBe(chimeraNature(7, 'h0', 3));
  });

  it('has the ability of the nature it wears', () => {
    const worn = (intrinsic: IntrinsicId) => place(table('r0 r1 r3 r4', { hand: [{ intrinsic, chimera: true, rarity: 'rare' }] }), 2).score!.exact;
    const real = (intrinsic: IntrinsicId) => place(table('r0 r1 r3 r4', { hand: [{ intrinsic }] }), 2).score!.exact;
    expect(worn('crown')).toBe(real('crown'));
    expect(BigInt(worn('crown'))).toBeGreaterThan(BigInt(real('stone')));
  });

  it('comes back the same when the Measure is begun again', () => {
    const playing = next();
    expect(beast(restartRound(playing)).intrinsic).toBe(beast(playing).intrinsic);
  });

  it('stays a Chimera when it is copied in the middle of a Measure', () => {
    const doubled = grantRelic(next(), 'second-creation');
    expect(allStones(doubled).filter(s => s.chimera)).toHaveLength(2);
    expect(allStones(setTarget(doubled, 0)).filter(s => s.intrinsic === 'chimera')).toHaveLength(2);
  });

  it('takes a different nature each Measure, and all of them before any returns', () => {
    for (const bestiary of [false, true]) {
      const size = bestiary ? new Set(Array.from({ length: 40 }, (_, i) => chimeraNature(1, 's01', i + 1, true))).size : 12;
      for (let seed = 0; seed < 60; seed++) {
        const worn = Array.from({ length: size * 3 }, (_, i) => chimeraNature(seed, 's01', i + 1, bestiary));
        expect(new Set(worn.slice(0, size)).size).toBe(size);
        worn.forEach((id, i) => { if (i) expect(id).not.toBe(worn[i - 1]); });
        expect(worn).not.toContain('chimera');
        expect(worn).not.toContain('geode');
        expect(worn).not.toContain('stone');
      }
    }
  });

  it('takes only rare and legendary natures with The Bestiary', () => {
    for (let round = 1; round < 30; round++) expect(['rare', 'legendary']).toContain(rarityOf(chimeraNature(3, 's01', round, true)));
    expect(['rare', 'legendary']).toContain(rarityOf(beast(next(['the-bestiary'])).intrinsic!));
  });

  it('ignores The Bestiary while an Omen silences or lends the relics as the Measure begins', () => {
    const start = leaveShop(setTarget(table('', { relics: ['the-bestiary'], hand: Array.from({ length: 6 }, () => chimera) }), 0));
    const worn = (...omens: OmenId[]) => allStones(forceChallenge(start, { omens })).filter(s => s.chimera).map(s => s.intrinsic);
    const faces = (bestiary: boolean) => allStones(start).filter(s => s.chimera).map(s => chimeraNature(7, s.id, 2, bestiary));
    expect(faces(true)).not.toEqual(faces(false));
    for (const omen of ['hollow', 'borrowed-shelf'] as const) expect(worn(omen).sort()).toEqual(faces(false).sort());
    for (const omen of ['closed-eye', 'afterimage'] as const) expect(worn(omen).sort()).toEqual(faces(true).sort());
  });
});
