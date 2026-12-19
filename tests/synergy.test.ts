import { describe, expect, it } from 'vitest';
import { engravingMark, relicSvg, stoneSvg } from '../src/art';
import { boardOf, emptyBoard } from '../src/game/board';
import { ENGRAVING_IDS, FORMATION_IDS, PRICES, RELIC_DEFS, RELIC_IDS, STONE_DEFS, STONE_TYPES, formationBonus, inheritanceBonus, relicOfferWeights } from '../src/game/defs';
import { INTRINSIC_IDS } from '../src/game/intrinsic';
import { INSTRUMENT_IDS } from '../src/game/instruments';
import {
  endRound,
  allStones,
  buyRelic,
  buyService,
  buyStock,
  buyStone,
  createRun,
  grantRelic,
  leaveShop,
  placeStone,
  previewPlace,
  restockShop,
  setTarget,
} from '../src/game/game';
import { NO_SUPPRESSION } from '../src/game/omens';
import { formatPoints, fullPoints } from '../src/game/points';
import { evaluateTransition, type ScoreQuery } from '../src/game/scoring';
import type { EngravingId, FormationId, GameState, RelicId, Stone, StoneType } from '../src/game/types';
import { legacyPool } from './legacyPool';
import { arrange, asOrdinary, colorsBySize } from './helpers';

function piece(id: string, patch: Partial<Stone> = {}): Stone {
  return {
    id,
    color: 'red',
    type: 'ordinary',
    baseValue: 10,
    intrinsic: 'stone',
    rarity: 'common',
    ...patch,
  };
}

function play(entries: [number, Stone][], patch: Partial<ScoreQuery> = {}) {
  const board = emptyBoard(patch.geometry);
  for (const [pos, stone] of entries) board[pos] = stone;
  return evaluateTransition({
    board,
    previousCompleted: [],
    scoredLines: [],
    relics: [],
    millUpgrade: 0,
    firstMillScored: true,
    action: 'place',
    movedStoneId: null,
    ...patch,
  });
}

const reds = (ids: string[], patch: Partial<Stone> = {}): [number, Stone][] =>
  ids.map((id, index) => [index, piece(id, patch)]);

describe('synergy inventory', () => {
  it('includes thirteen intrinsics and adds the new relics, enhancements, and engravings', () => {
    expect(INTRINSIC_IDS).toHaveLength(13);
    expect(STONE_TYPES.filter((type) => type !== 'ordinary')).toHaveLength(19);
    expect(ENGRAVING_IDS).toHaveLength(26);
    expect(RELIC_IDS).toHaveLength(216);
    expect(FORMATION_IDS).toHaveLength(9);
    expect(INSTRUMENT_IDS).toHaveLength(6);
    const rarities = { common: 0, uncommon: 0, rare: 0, legendary: 0 };
    for (const id of RELIC_IDS) {
      expect(RELIC_DEFS[id].effect.length).toBeGreaterThan(12);
      rarities[RELIC_DEFS[id].rarity] += 1;
    }
    expect(rarities).toEqual({ common: 56, uncommon: 74, rare: 63, legendary: 23 });
    for (const id of ENGRAVING_IDS) expect(engravingMark(id)).toContain('<svg');
    for (const type of STONE_TYPES) {
      if (type === 'ordinary') continue;
      expect(STONE_DEFS[type].ability.length).toBeGreaterThan(8);
      expect(stoneSvg({ color: 'blue', type, intrinsic: 'stone' })).toContain('data-mark');
    }
    const seals = new Set(RELIC_IDS.map((id) => relicSvg(id)));
    expect(seals.size).toBe(RELIC_IDS.length);
  });
});

describe('formation and identity relics', () => {
  it('applies The Compasses at 30 per Simple mastery level and excludes Doubles', () => {
    const simple = play(reds(['a', 'b', 'c']), { relics: ['first-principles'] });
    expect(simple.mills[0]?.multipliers).toEqual([]);
    expect(simple.mills[0]?.flats).toEqual([{ label: 'The Compasses', amount: 30, relic: 'first-principles' }]);
    // 30 from the stones, 30 for Simple mastery I.
    expect(simple.points).toBe(60);

    // At Simple III the flat is 90. It comes before the formation's own bonus
    // (Simple III: 0 + 2 × 30 = 60).
    const studied = play(reds(['a', 'b', 'c']), { relics: ['master-mason', 'first-principles'], mastery: { simple: 3 } });
    expect(studied.mills[0]?.flats.map((flat) => [flat.label, flat.amount])).toEqual([
      ['The Compasses', 90],
      ['Simple Mill', 60],
    ]);
    expect(studied.points).toBe(30 + 90 + 60);

    const both = play([
      [0, piece('a')], [1, piece('b')], [2, piece('c')],
      [3, piece('d')], [4, piece('e')],
    ], { relics: ['first-principles'] });
    expect(both.double).toBe(true);
    expect(both.mills.every((mill) => mill.formation === 'double')).toBe(true);
    expect(both.relics).not.toContain('first-principles');
    // 30 from the stones and the Double Mill's 55 on each line.
    expect(both.mills.every((mill) => mill.total === 85)).toBe(true);
  });

  it('counts the current formation exactly once for The Grand Design', () => {
    const first = play(reds(['a', 'b', 'c']), { relics: ['the-grand-design'], seen: [] });
    expect(first.points).toBe(70);
    const later = play(reds(['a', 'b', 'c']), { relics: ['the-grand-design'], seen: ['simple', 'linked'] });
    // 40 for each of the two formations seen.
    expect(later.mills[0]?.flats.find((flat) => flat.relic === 'the-grand-design')?.amount).toBe(80);
    expect(later.aftermath.seen).toContain('simple');
  });

  it('multiplies a direct mill ×4 for The Ninth Bell only on the Measure\'s last action', () => {
    const last = play(reds(['a', 'b', 'c']), {
      relics: ['the-ninth-bell', 'first-principles'],
      finalAction: true,
    });
    expect(last.mills[0]?.multipliers).toEqual([{ label: 'The Ninth Bell', factor: 4, relic: 'the-ninth-bell' }]);
    // (30 + The Compasses 30) × 4. The bell is a mill multiplier now, not a separate award.
    expect(last.mills[0]?.total).toBe(240);
    expect(last.points).toBe(240);
    expect(last.bonuses).toHaveLength(0);
    expect(last.relics).toContain('the-ninth-bell');

    // Every mill the last action completes rings: a Double Mill is ×4 on each line, (30 + Double 55) × 4.
    const pair = play([
      [0, piece('a')], [1, piece('b')], [2, piece('c')],
      [3, piece('d')], [4, piece('e')],
    ], { relics: ['the-ninth-bell'], finalAction: true });
    expect(pair.mills.map((mill) => mill.total)).toEqual([340, 340]);

    // Any earlier action, however many lines the Measure has already scored, is not the last.
    const earlier = play(reds(['a', 'b', 'c']), { relics: ['the-ninth-bell'], finalAction: false, scoredLines: [1, 2, 3, 4, 5] });
    expect(earlier.mills[0]?.factor).toBe(1);
    expect(earlier.bonuses).toHaveLength(0);
    expect(earlier.relics).not.toContain('the-ninth-bell');
    expect(play(reds(['a', 'b', 'c']), { relics: ['the-ninth-bell'] }).mills[0]?.factor).toBe(1);
  });

  it('grants The Anchorite\'s Cell, like Onyx, to a mill that shares no point with another completed mill', () => {
    const only = play([[0, piece('a', { type: 'onyx' })], [1, piece('b')], [2, piece('c')]], { relics: ['isolation'] });
    expect(only.mills[0]?.multipliers.map((mult) => mult.label)).toEqual(['The Anchorite\'s Cell']);
    // Onyx 10 × 3, plus 10 and 10, then The Anchorite's Cell ×2.
    expect(only.points).toBe(100);

    // Mill 4 stands on the middle square and shares no point with the new mill 0: another completed
    // mill elsewhere on the board no longer keeps The Anchorite's Cell out.
    const apart = play([
      [0, piece('a', { type: 'onyx' })], [1, piece('b')], [2, piece('c')],
      [8, piece('d')], [9, piece('e')], [10, piece('f')],
    ], { relics: ['isolation'], previousCompleted: [4] });
    expect(apart.mills.map((mill) => mill.millId)).toEqual([0]);
    expect(apart.mills[0]?.multipliers).toEqual([{ label: 'The Anchorite\'s Cell', factor: 2, relic: 'isolation' }]);
    expect(apart.relics).toContain('isolation');
    expect(apart.mills[0]?.parts.find((part) => part.stoneId === 'a')?.notes).toContain('Onyx ×3');
    expect(apart.points).toBe(100);

    // Mill 3 stands through point 0 and touches the new mill 0: neither The Anchorite's Cell nor Onyx answers.
    // 30 from the stones and the Linked Mill's 40.
    const touching = play([
      [0, piece('a', { type: 'onyx' })], [1, piece('b')], [2, piece('c')],
      [6, piece('d')], [7, piece('e')],
    ], { relics: ['isolation'], previousCompleted: [3] });
    expect(touching.mills.map((mill) => mill.millId)).toEqual([0]);
    expect(touching.mills[0]?.multipliers).toEqual([]);
    expect(touching.relics).not.toContain('isolation');
    expect(touching.mills[0]?.parts.find((part) => part.stoneId === 'a')?.notes.some((note) => note.includes('Onyx'))).toBe(false);
    expect(touching.mills[0]?.total).toBe(70);
  });

  it('doubles the mastery bonus at every level and leaves resonance retention alone', () => {
    const standing = [0, 1, 2].map((pos) => [pos, piece(String(pos))] as [number, Stone]);
    const fresh = [[2, piece('2')], [3, piece('d')], [4, piece('e')]] as [number, Stone][];
    const query = {
      previousCompleted: [0],
      mastery: { linked: 3 } as Partial<Record<FormationId, number>>,
    };
    const plain = play([...standing, ...fresh], query);
    const doubled = play([...standing, ...fresh], { ...query, relics: ['the-rosetta-stone'] });
    // Linked III pays 40 + 2 × 55 = 150, doubled to 300.
    expect(formationBonus('linked', 3, true)).toBe(300);
    expect(formationBonus('linked', 1, true)).toBe(80);
    expect(formationBonus('restoration', 1, true)).toBe(30);
    expect(doubled.mills[0]?.flats.find((flat) => flat.label.startsWith('Linked'))?.amount).toBe(300);
    // Both kept at Linked III's 60%: (30 + 150) and (30 + 300).
    expect(plain.resonance[0]?.points).toBe(108);
    expect(doubled.resonance[0]?.points).toBe(198);
    expect(doubled.resonance[0]?.retention).toBe(plain.resonance[0]?.retention);
  });

  it('triples a restored mill only when a participating stone changed', () => {
    const stones = reds(['a', 'b', 'c']);
    const same = play(stones, {
      relics: ['the-second-draft'],
      scoredLines: [0],
      cast: ['a,b,c'],
    });
    const changed = play([[0, piece('a')], [1, piece('b')], [2, piece('d')]], {
      relics: ['the-second-draft'],
      scoredLines: [0],
      cast: ['a,b,c'],
    });
    expect(same.relics).not.toContain('the-second-draft');
    expect(changed.mills[0]?.factor).toBe(3);
    expect(changed.mills[0]?.reformed).toBe(true);
  });

  it('multiplies each new Perfect Ring by one more than its completion order', () => {
    const board: [number, Stone][] = [];
    for (let pos = 0; pos < 24; pos++) board.push([pos, piece(`s${pos}`)]);
    const crowned = play(board, { relics: ['crown-of-rings'] });
    const rings = crowned.achievements.filter((award) => award.id === 'perfect-ring');
    expect(rings.map((award) => award.points)).toEqual([2000, 3000, 4000]);
    const later = play(reds(['a', 'b', 'c']).concat([[3, piece('d')], [4, piece('e')], [5, piece('f')], [6, piece('g')], [7, piece('h')]]), {
      relics: ['crown-of-rings'],
      rings: [1],
      ringsAwarded: [false, true, false],
    });
    expect(later.achievements.find((award) => award.id === 'perfect-ring')?.points).toBe(3000);
  });

  it('gives Threefold Pact to the earliest lowest direct mastery after Spectrum', () => {
    const scored = play([
      [0, piece('r1')], [1, piece('r2')], [2, piece('r3')],
      [8, piece('b1', { color: 'blue' })], [9, piece('b2', { color: 'blue' })], [10, piece('b3', { color: 'blue' })],
      [16, piece('g1', { color: 'green' })], [17, piece('g2', { color: 'green' })], [18, piece('g3', { color: 'green' })],
    ], {
      relics: ['threefold-pact'],
      previousCompleted: [0, 4],
      mastery: { simple: 4, double: 2, linked: 2, restoration: 3 },
    });
    expect(scored.achievements.some((award) => award.id === 'spectrum')).toBe(true);
    expect(scored.aftermath.pact).toBe('double');
    expect(scored.mills[0]?.parts.some((part) => part.notes.includes('Scores again'))).toBe(false);
  });
});

describe('intrinsic and enhancement relics', () => {
  it('lets Brotherhood, Communion, and The Menagerie fire together', () => {
    const scored = play([
      [0, piece('a', { type: 'mercury', enhancements: ['golden'], intrinsic: 'crown', rarity: 'rare' })],
      [1, piece('b', { type: 'mercury', enhancements: ['ruby'], intrinsic: 'gold' })],
      [2, piece('c', { type: 'mercury', enhancements: ['crown'], intrinsic: 'ruby' })],
    ], { relics: ['brotherhood', 'communion', 'the-menagerie'] });
    // Brotherhood ×3 (all three carry Mercury), Communion ×2, The Menagerie ×3.
    expect(scored.mills[0]?.factor).toBe(18);
    expect(scored.points).toBe(540);

    // Plain Stone counts as one nature, regardless of its inscriptions.
    const plain = play([
      [0, piece('a', { type: 'mercury', enhancements: ['golden'], intrinsic: 'stone' })],
      [1, piece('b', { type: 'mercury', enhancements: ['ruby'], intrinsic: 'gold' })],
      [2, piece('c', { type: 'mercury', enhancements: ['crown'], intrinsic: 'ruby' })],
    ], { relics: ['the-menagerie'] });
    expect(plain.relics).toContain('the-menagerie');
    expect(plain.mills[0]?.factor).toBe(3);
  });

  it('The Menagerie requires three distinct natures and never counts a ghost or reflection as Stone', () => {
    for (const third of [piece('c', { intrinsic: 'gold' }), piece('c', { spectral: true }),
      piece('c', { spectral: true, reflection: true })]) {
      const scored = play([
        [0, piece('a', { intrinsic: 'ruby' })],
        [1, piece('b', { intrinsic: 'gold' })],
        [2, third],
      ], { relics: ['the-menagerie'] });
      expect(scored.mills).toHaveLength(1);
      expect(scored.relics).not.toContain('the-menagerie');
    }
  });

  it('pays The Unremarkable and The Unadorned on ordinary stones, enhanced or not', () => {
    const bare = play([
      [0, piece('a')],
      [1, piece('b')],
      [2, piece('c', { intrinsic: 'eternal', rarity: 'legendary' })],
    ], { relics: ['the-unremarkable', 'the-unadorned'] });
    // 10 + The Unremarkable 10 + The Unadorned 12; the Eternal is no Stone, so only The Unadorned.
    expect(bare.mills[0]?.parts.find((part) => part.stoneId === 'a')?.amount).toBe(32);
    expect(bare.mills[0]?.parts.find((part) => part.stoneId === 'c')?.amount).toBe(22);
    const cut = play(reds(['a', 'b', 'c'], { type: 'ruby' }), { relics: ['the-unremarkable', 'the-unadorned'] });
    expect(cut.mills[0]?.parts[0]?.notes.some((note) => note.startsWith('The Unremarkable'))).toBe(true);
    expect(cut.mills[0]?.parts[0]?.notes.some((note) => note.startsWith('The Unadorned'))).toBe(false);
  });

  it('returns the first two real Embers and lets Sanctuary take priority', () => {
    const embers = [0, 1, 2].map((pos) => [pos, piece(String(pos), { intrinsic: 'ember', rarity: 'uncommon' })] as [number, Stone]);
    const lived = play(embers, { relics: ['second-life'] });
    expect(lived.returned).toEqual(["0", "1"]);
    expect(lived.removed).toEqual(["2"]);
    expect(lived.aftermath.secondLife).toBe(2);

    const marks: EngravingId[][] = Array.from({ length: 24 }, () => []);
    marks[0] = ['sanctuary'];
    const spared = play(embers, { relics: ['second-life'], engravings: marks });
    expect(spared.spared).toEqual(['0']);
    expect(spared.returned).toEqual(["1", "2"]);
    expect(spared.removed).toEqual([]);
    expect(spared.aftermath.secondLife).toBe(2);
  });

  it('lets a Mirror copy the following stone when nothing precedes it, refuse another Mirror, and borrow inscriptions in the Hall', () => {
    const hall = play([
      [0, piece('m1', { intrinsic: 'mirror', rarity: 'rare' })],
      [1, piece('m2', { intrinsic: 'mirror', rarity: 'rare' })],
      [2, piece('g', { intrinsic: 'gold', rarity: 'uncommon' })],
    ], { relics: ['hall-of-mirrors', 'gilded-lineage'] });
    const notes = hall.mills[0]?.parts.map((part) => part.notes.join(' ')) ?? [];
    expect(notes[0]).not.toContain('Mirrors');
    expect(notes[1]).toContain('Mirrors Gold');
    expect(hall.money.filter((gain) => gain.source === 'Gold')).toHaveLength(2);
    expect(hall.money.filter((gain) => gain.source === 'The Chrysopoeia')).toHaveLength(1);

    // No Hall is needed to look ahead: a plain Stone before the Mirror has no nature, so it copies the Gold after it.
    const gilded = (relics: RelicId[]) => play([
      [0, piece('a')],
      [1, piece('m', { intrinsic: 'mirror', rarity: 'rare' })],
      [2, piece('g', { intrinsic: 'gold', rarity: 'uncommon', type: 'golden' })],
    ], { relics });
    const plain = gilded(['gilded-lineage']);
    expect(plain.mills[0]?.parts.find((part) => part.stoneId === 'm')?.notes).toContain('Mirrors Gold');
    expect(plain.money.filter((gain) => gain.source === 'Gold').map((gain) => gain.stoneId)).toEqual(['m', 'g']);
    expect(plain.money.filter((gain) => gain.source === 'The Chrysopoeia')).toHaveLength(1);
    // Without the Hall the Mirror copies the nature only; the Gilded cut stays with the Gold.
    expect(plain.money.filter((gain) => gain.source === 'Gilded').map((gain) => gain.stoneId)).toEqual(['g']);
    // Hall of Mirrors lends the copied stone's inscriptions too, so the Mirror is Gilded as well.
    const lent = gilded(['hall-of-mirrors']);
    expect(lent.money.filter((gain) => gain.source === 'Gilded').map((gain) => gain.stoneId)).toEqual(['m', 'g']);
  });

  it('triples only innate Pearl growth to +30 in both Simple Mills and Restorations and adds lineage only for a real Gold stone', () => {
    const rubyLine: [number, Stone][] = [
      [0, piece('r', { intrinsic: 'ruby', rarity: 'rare', type: 'ruby' })],
      [1, piece('b')],
      [2, piece('c')],
    ];
    const innate = (result: ReturnType<typeof play>) => result.rubyGains.filter((gain) => gain.label === 'Pearl').reduce((sum, gain) => sum + gain.amount, 0);
    const growth = (result: ReturnType<typeof play>) => result.rubyGains.filter((gain) => gain.label !== 'Pearl').reduce((sum, gain) => sum + gain.amount, 0);
    // The Pearl earns 10 × 3. Its Growth inscription still earns 6.
    const ruby = play(rubyLine, { relics: ['redoubled'] });
    expect(innate(ruby)).toBe(30);
    expect(growth(ruby)).toBe(6);
    const restored = play(rubyLine, { relics: ['redoubled'], scoredLines: [0] });
    expect(restored.mills[0]?.formation).toBe('restoration');
    expect(innate(restored)).toBe(30);
    expect(growth(restored)).toBe(6);

    const gilded = play(reds(['a', 'b', 'c'], { type: 'golden' }), { relics: ['gilded-lineage'] });
    expect(gilded.money.some((gain) => gain.source === 'The Chrysopoeia')).toBe(false);
  });

  it('gives The Last Word two extra activations per neighbor and stops there', () => {
    const eternals = [0, 1, 2].map((pos) => [pos, piece(String(pos), { intrinsic: 'eternal', rarity: 'legendary' })] as [number, Stone]);
    const plain = play(eternals);
    const last = play(eternals, { relics: ['the-last-word'] });
    expect(plain.mills[0]?.parts).toHaveLength(9);
    expect(last.mills[0]?.parts).toHaveLength(15);
    expect(last.mills[0]?.parts.filter((part) => part.notes.includes('Scores again'))).toHaveLength(12);
    const marks: EngravingId[][] = Array.from({ length: 24 }, () => []);
    marks[0] = ['echo', 'crucible'];
    const echoed = play(eternals, { relics: ['the-last-word'], engravings: marks });
    expect(echoed.mills[0]?.parts).toHaveLength(16);
    expect(echoed.mills[0]?.parts.filter((part) => part.notes.includes('Echo'))).toHaveLength(1);
    // Five extra activations at point 0 (its Echo and two from each other Eternal), +5 each.
    expect(echoed.aftermath.crucible.find((gain) => gain.stoneId === '0')?.amount).toBe(40);
    // Echo is not spent for the Measure: a later action that has seen it answer still echoes once.
    const later = play(eternals, { relics: ['the-last-word'], engravings: marks, echo: [true] });
    expect(later.mills[0]?.parts).toHaveLength(16);
    expect(later.mills[0]?.parts.filter((part) => part.notes.includes('Echo'))).toHaveLength(1);
  });
});

describe('acquired enhancements', () => {
  it('stacks Onyx, Obsidian, Quartz, and Opal on the stone rather than the mill', () => {
    const isolated = play([
      [0, piece('a', { type: 'onyx' })],
      [1, piece('b', { type: 'opal' })],
      [2, piece('c', { type: 'quartz' })],
    ], { mastery: { simple: 10 } });
    // Onyx 10 × 3; Quartz 10 + 15 × 10; Opal 10 + 10 + 20 for each of the two other inscriptions, doubled.
    expect(isolated.mills[0]?.parts.find((part) => part.stoneId === 'a')?.amount).toBe(30);
    expect(isolated.mills[0]?.parts.find((part) => part.stoneId === 'c')?.amount).toBe(160);
    expect(isolated.mills[0]?.parts.find((part) => part.stoneId === 'b')?.amount).toBe(120);

    const joined = play([
      [0, piece('a', { type: 'onyx' })], [1, piece('b')], [2, piece('c')],
      [3, piece('d')], [4, piece('e')],
    ]);
    expect(joined.mills.flatMap((mill) => mill.parts).find((part) => part.stoneId === 'a')?.notes.some((note) => note.includes('Onyx'))).toBe(false);

    const restored = play([
      [0, piece('a', { type: 'obsidian' })],
      [1, piece('b')],
      [2, piece('c')],
    ], { scoredLines: [0] });
    // Obsidian 10 × 3 on a line already scored this Measure.
    expect(restored.mills[0]?.parts.find((part) => part.stoneId === 'a')?.amount).toBe(30);
  });

  it('grows Amber and Jasper after the action, once per allowed event', () => {
    const amber = play([
      [0, piece('a', { type: 'amber' })],
      [1, piece('b', { type: 'jasper' })],
      [2, piece('c')],
    ], { tenure: [5] });
    expect(amber.aftermath.amber).toEqual([{ stoneId: 'a', amount: 2, label: 'Amber' }]);
    expect(amber.aftermath.jasper).toEqual([{ stoneId: 'b', amount: 15, label: 'Jasper', key: 'b:simple' }]);
    expect(amber.mills[0]?.parts.find((part) => part.stoneId === 'a')?.amount).toBe(10);
    const again = play([
      [0, piece('a', { type: 'amber' })],
      [1, piece('b', { type: 'jasper' })],
      [2, piece('c')],
    ], { jasper: ['b:simple'] });
    expect(again.aftermath.amber).toEqual(amber.aftermath.amber);
    expect(again.aftermath.jasper).toHaveLength(0);
  });

  it('banks 15 per Jasper copy for a new formation after scoring the line', () => {
    const result = play([
      [0, piece('a')], [1, piece('b', { type: 'jasper', enhancements: ['jasper'] })], [2, piece('c')],
    ], { jasper: ['b:linked'] });
    expect(result.mills[0].parts.find(part => part.stoneId === 'b')?.amount).toBe(10);
    expect(result.aftermath.jasper).toEqual([{ stoneId: 'b', amount: 30, label: 'Jasper', key: 'b:simple' }]);
  });

  it('pays Topaz once when a mill receives resonance and does not retrigger Gold', () => {
    const scored = play([
      [0, piece('a')], [1, piece('b')], [2, piece('c', { type: 'topaz', intrinsic: 'gold', rarity: 'uncommon' })],
      [6, piece('d', { type: 'topaz' })], [7, piece('e')],
    ], { previousCompleted: [3] });
    expect(scored.money.filter((gain) => gain.source === 'Topaz')).toMatchObject([{ amount: 2 }]);
    expect(scored.money.filter((gain) => gain.source === 'Gold')).toHaveLength(1);
    const quiet = play([
      [0, piece('a')], [1, piece('b')], [2, piece('c', { type: 'topaz' })],
      [6, piece('d')], [7, piece('e')],
    ], { previousCompleted: [3], topaz: ['c'] });
    expect(quiet.money.some((gain) => gain.source === 'Topaz')).toBe(false);
  });

  it('raises resonance retention for Amethyst and Conductor on that hop, and for The Painted Span by color', () => {
    const marks: EngravingId[][] = Array.from({ length: 24 }, () => []);
    marks[2] = ['conductor'];
    const hopped = play([
      [0, piece('r1')],
      [1, piece('r2')],
      [2, piece('wild', { color: 'prismatic', type: 'amethyst' })],
      [3, piece('b2', { color: 'blue' })],
      [4, piece('b3', { color: 'blue' })],
    ], { previousCompleted: [0], relics: ['chromatic-bridge'], engravings: marks });
    // 50 base, Conductor 30, Amethyst 30, The Painted Span 30 for each of red and blue.
    expect(hopped.resonance[0]?.retention).toBe(170);
    expect(hopped.resonance[0]?.amethyst).toBe(true);
    expect(hopped.resonance[0]?.conductor).toBe(true);
    // The Linked Mill's 70 kept at 170%.
    expect(hopped.resonance[0]?.points).toBe(119);
    expect(hopped.relics).toContain('chromatic-bridge');
  });
});

describe('engravings and resonance relics', () => {
  it('adds Convergence to each scoring line at a shared corner', () => {
    const scored = play([...reds(['a', 'b', 'c']), [6, piece('d')], [7, piece('e')]], {
      engravings: [['convergence']],
    });
    expect(scored.mills.map(m => m.parts.find(p => p.stoneId === 'a')?.amount)).toEqual([60, 60]);
  });

  it('scores the new position engravings from the board that is actually in play', () => {
    const marks: EngravingId[][] = Array.from({ length: 24 }, () => []);
    marks[0] = ['anchor', 'keystone'];
    marks[1] = ['reservoir', 'lens'];
    marks[2] = ['convergence', 'chromatic-seal', 'palimpsest'];
    const classic = play([
      [0, piece('a', { baseValue: 50 })],
      [1, piece('b', { baseValue: 50 })],
      [2, piece('c')],
      [6, piece('d')],
      [7, piece('e')],
    ], {
      previousCompleted: [3],
      scoredLines: [0],
      engravings: marks,
      tenure: [4],
      reservoir: [0, 3],
      seal: [null, null, 'blue'],
    });
    const mill = classic.mills.find((entry) => entry.millId === 0);
    expect(mill?.reformed).toBe(true);
    // Anchor 10 × 4 actions stayed, Keystone 20 × 2 neighbors.
    expect(mill?.parts.find((part) => part.stoneId === 'a')?.amount).toBe(50 + 40 + 40);
    // Reservoir 20 + 25 × 3 earlier activations, then Lens ×2 (base 50 is at least 30, under 60).
    expect(mill?.parts.find((part) => part.stoneId === 'b')?.amount).toBe((50 + 95) * 2);
    // Chromatic Seal 60. Palimpsest no longer adds to the stone: it raises the re-formed line ×2, whole.
    expect(mill?.parts.find((part) => part.stoneId === 'c')?.amount).toBe(10 + 60);
    expect(mill?.multipliers).toEqual([{ label: 'Palimpsest ×2', factor: 2 }]);
    // The three stones and the Restoration's 15, doubled.
    expect(mill?.total).toBe((130 + 290 + 70 + 15) * 2);
    expect(classic.aftermath.reservoir[0]).toBe(1);
    expect(classic.aftermath.seal[2]).toBe('red');

    const weaverMarks: EngravingId[][] = Array.from({ length: boardOf('weaver').points.length }, () => []);
    weaverMarks[0] = ['keystone'];
    const woven = play([
      [0, piece('a')], [1, piece('b')], [2, piece('c')], [8, piece('d')],
    ], { geometry: boardOf('weaver'), engravings: weaverMarks });
    const plainWeaver = play([
      [0, piece('a')], [1, piece('b')], [2, piece('c')], [8, piece('d')],
    ], { geometry: boardOf('weaver') });
    expect(woven.mills[0]?.parts.find((part) => part.stoneId === 'a')?.amount).toBe(10 + 40);
    expect(plainWeaver.mills[0]?.parts.find((part) => part.stoneId === 'a')?.amount).toBe(10);
  });

  it('keeps The Long Road and Mesmer\'s Harmonica apart and lets The Monochord triple a legal pulse', () => {
    const entries: [number, Stone][] = [
      [0, piece('a')], [1, piece('b')], [2, piece('c')],
      [3, piece('d')], [4, piece('e')],
      [6, piece('f')], [7, piece('g')],
    ];
    const plain = play(entries, { previousCompleted: [3], relics: ['aftershock', 'the-long-road'] });
    const crowned = play(entries, { previousCompleted: [3], relics: ['aftershock', 'the-long-road', 'harmonic-crown'] });
    // The Monochord triples the 85-point pulse before the 50% retention rounds down.
    expect(plain.resonance[0]?.points).toBe(42);
    expect(crowned.resonance[0]?.points).toBe(127);
    expect(crowned.resonance[0]?.road).toBe(plain.resonance[0]?.road);
    expect(crowned.aftershock).toBe((crowned.resonance[0]?.points ?? 0) * 2);
    expect(crowned.resonance[0]?.road).toBe(60);
    expect(crowned.relics).toContain('harmonic-crown');

    const restored = play(reds(['a', 'b', 'c']).concat([[6, piece('d')], [7, piece('e')]]), {
      previousCompleted: [3],
      scoredLines: [0, 3],
      relics: ['harmonic-crown'],
    });
    expect(restored.resonance).toHaveLength(0);
    const echoed = play(reds(['a', 'b', 'c']).concat([[6, piece('d')], [7, piece('e')]]), {
      previousCompleted: [3],
      scoredLines: [0, 3],
      relics: ['ouroboric-echo', 'harmonic-crown'],
    });
    // The Restoration sends twice its 45 points, retained at 50%.
    expect(echoed.resonance[0]?.points).toBe(45);
    expect(echoed.relics).not.toContain('harmonic-crown');
  });

  it('lets The Monochord triple a Linked Mill\'s pulse, and lights it only when that pulse lands', () => {
    // Mill 0 stands; d and e close mill 1 through point 2, a Linked Mill on its own.
    const linked: [number, Stone][] = [[0, piece('a')], [1, piece('b')], [2, piece('c')], [3, piece('d')], [4, piece('e')]];
    const plain = play(linked, { previousCompleted: [0] });
    const crowned = play(linked, { previousCompleted: [0], relics: ['harmonic-crown'] });
    expect(crowned.double).toBe(false);
    expect(crowned.mills.map((mill) => mill.formation)).toEqual(['linked']);
    // The mill still scores 30 + Linked 40; only the pulse it sends is tripled, then kept at 50%.
    expect(crowned.mills[0]?.total).toBe(70);
    expect(plain.resonance.map((award) => [award.millId, award.points])).toEqual([[0, 35]]);
    expect(crowned.resonance.map((award) => [award.millId, award.points])).toEqual([[0, 105]]);
    expect(crowned.points).toBe(70 + 105);
    expect(crowned.relics).toContain('harmonic-crown');

    // A Simple Mill is neither a Double nor a Linked Mill.
    expect(play(reds(['a', 'b', 'c']), { relics: ['harmonic-crown'] }).relics).not.toContain('harmonic-crown');
    // Insulation on the shared point: the Linked Mill's pulse reaches no one, so the crown stays dark.
    const insulated = play(linked, {
      previousCompleted: [0],
      relics: ['harmonic-crown'],
      challenge: { suppression: NO_SUPPRESSION, insulated: [2] },
    });
    expect(insulated.mills[0]?.formation).toBe('linked');
    expect(insulated.resonance).toEqual([]);
    expect(insulated.relics).not.toContain('harmonic-crown');
  });

  it('adds 30 retention for each different ordinary color among completed mills, for The Painted Span', () => {
    // Mill 0 (red) stands; mill 1 (blue) is new and linked to it through the prismatic stone at point 2.
    const linked: [number, Stone][] = [
      [0, piece('r1')], [1, piece('r2')],
      [2, piece('wild', { color: 'prismatic' })],
      [3, piece('b1', { color: 'blue' })], [4, piece('b2', { color: 'blue' })],
    ];
    // Mill 8 on the inner square stands apart: it sends and receives nothing, but its color counts.
    const greens: [number, Stone][] = [16, 17, 18].map((pos) => [pos, piece(`g${pos}`, { color: 'green' })]);
    const extraReds: [number, Stone][] = [16, 17, 18].map((pos) => [pos, piece(`x${pos}`)]);
    const hop = (result: ReturnType<typeof play>) => result.resonance.map((award) => [award.millId, award.retention, award.points]);

    // Spectrum sends the 30 stone points. A two-color Linked Mill sends 70.
    expect(hop(play([...linked, ...greens], { previousCompleted: [0, 8] }))).toEqual([[0, 50, 15]]);
    // Red and blue: +60.
    const two = play(linked, { previousCompleted: [0], relics: ['chromatic-bridge'] });
    expect(hop(two)).toEqual([[0, 110, 77]]);
    expect(two.relics).toContain('chromatic-bridge');
    // Red, blue and green: +90, though the green mill is nowhere on the path.
    const three = play([...linked, ...greens], { previousCompleted: [0, 8], relics: ['chromatic-bridge'] });
    expect(hop(three)).toEqual([[0, 140, 42]]);
    // A second red mill adds no color.
    expect(hop(play([...linked, ...extraReds], { previousCompleted: [0, 8], relics: ['chromatic-bridge'] }))).toEqual([[0, 110, 77]]);

    // With no recipient the bridge carries nothing and does not light.
    const lone = play(reds(['a', 'b', 'c']), { relics: ['chromatic-bridge'] });
    expect(lone.resonance).toEqual([]);
    expect(lone.relics).not.toContain('chromatic-bridge');
  });

  it('retriggers one stone from the first resonance recipient and does not start another pulse', () => {
    const scored = play([
      [0, piece('a', { baseValue: 40, intrinsic: 'ruby', rarity: 'rare' })],
      [1, piece('b', { baseValue: 12 })],
      [2, piece('c')],
      [3, piece('d')],
      [4, piece('e')],
    ], { previousCompleted: [0], relics: ['the-returning-note'] });
    expect(scored.bonuses.map((bonus) => bonus.label)).toEqual(['The Returning Note']);
    expect(scored.returning?.stoneId).toBe('a');
    expect(scored.returning?.amount).toBe(40);
    // Five times the retriggered stone's 40.
    expect(scored.bonuses.map((bonus) => bonus.amount)).toEqual([200]);
    expect(scored.removed).toHaveLength(0);
    expect(scored.resonance).toHaveLength(1);
    expect(scored.rubyGains.some((gain) => gain.stoneId === 'a' && gain.label === 'Pearl' && gain.amount === 10)).toBe(true);

    // An Ember plays again, three times as it always does, each play worth five times its score; then it burns out.
    const ember = play([
      [0, piece('ember', { baseValue: 40, intrinsic: 'ember', rarity: 'uncommon' })],
      [1, piece('b', { baseValue: 12 })],
      [2, piece('c')],
      [3, piece('d')],
      [4, piece('e')],
    ], { previousCompleted: [0], relics: ['the-returning-note'] });
    expect(ember.returning?.stoneId).toBe('ember');
    expect(ember.returning?.amount).toBe(120);
    expect(ember.bonuses.map((bonus) => bonus.amount)).toEqual([5 * 40 + 5 * 40 + 5 * 40]);
    expect(ember.removed).toEqual(['ember']);
  });

  it('gives Echo one extra activation an action and Crucible one spark for each extra activation', () => {
    const marks: EngravingId[][] = Array.from({ length: 24 }, () => []);
    marks[0] = ['echo', 'crucible'];
    const ember = play([
      [0, piece('e', { intrinsic: 'ember', rarity: 'uncommon' })],
      [1, piece('b')],
      [2, piece('c')],
    ], { engravings: marks });
    // The Ember burns three times, and its Echo burns three times again.
    expect(ember.mills[0]?.parts.filter((part) => part.stoneId === 'e')).toHaveLength(6);
    expect(ember.mills[0]?.parts.filter((part) => part.notes.includes('Echo'))).toHaveLength(1);
    expect(ember.mills[0]?.parts.filter((part) => part.notes.includes('Ember again from Echo'))).toHaveLength(2);
    expect(ember.removed).toEqual(['e']);
    // Five extra activations (two Ember burns, the Echo, and its two burns), +5 each.
    expect(ember.aftermath.crucible.find((gain) => gain.stoneId === 'e')?.amount).toBe(40);

    // Once an action: a stone on the Echo that scores in two lines at once is echoed in the first only.
    const twice = play([
      [0, piece('a')], [1, piece('b')], [2, piece('c')],
      [6, piece('d')], [7, piece('e')],
    ], { engravings: marks });
    expect(twice.mills.map((mill) => mill.millId)).toEqual([0, 3]);
    expect(twice.mills.map((mill) => mill.parts.filter((part) => part.notes.includes('Echo')).length)).toEqual([1, 0]);
    expect(twice.aftermath.crucible).toEqual([{ stoneId: 'a', amount: 8, label: 'Crucible' }]);
  });
});

describe('economy, color, and movement', () => {
  it('snapshots money, collection, and hand before the action pays out', () => {
    const scored = play([
      [0, piece('g', { intrinsic: 'gold', rarity: 'uncommon' })],
      [1, piece('b')],
      [2, piece('c')],
    ], {
      relics: ['crownless-fortune', 'the-collector', 'the-hoarder', 'small-fortune', 'monochrome', 'the-unplayed', 'the-mint'],
      money: 4,
      hand: [piece('h1'), piece('h2', { color: 'blue' }), piece('wild', { type: 'prism' })],
      collection: [
        piece('g', { intrinsic: 'gold' }),
        piece('b', { intrinsic: 'ruby' }),
        piece('c'),
        ...Array.from({ length: 12 }, (_, index) => piece(`x${index}`)),
      ],
    });
    expect(scored.mills[0]?.flats.find((flat) => flat.relic === 'crownless-fortune')?.amount).toBe(20);
    expect(scored.mills[0]?.flats.find((flat) => flat.relic === 'the-collector')?.amount).toBe(54);
    // 5 for each of the 15 stones in the collection.
    expect(scored.mills[0]?.flats.find((flat) => flat.relic === 'the-hoarder')?.amount).toBe(75);
    // Fifteen red stones: past Monochrome's nine, and the mill is heavy enough that doubling beats adding 45.
    expect(scored.mills[0]?.flats.some((flat) => flat.relic === 'monochrome')).toBe(false);
    expect(scored.mills[0]?.multipliers).toEqual([{ label: 'Monochrome', factor: 2, relic: 'monochrome' }]);
    expect(scored.mills[0]?.flats.find((flat) => flat.relic === 'the-unplayed')?.amount).toBe(30);
    expect(scored.mills[0]?.factor).toBe(2);
    expect(scored.money.filter((gain) => gain.source === 'The Mint')).toHaveLength(1);
    // The Enneagram doubles at ten stones or fewer.
    const small = play(reds(['a', 'b', 'c']), {
      relics: ['small-fortune'],
      collection: Array.from({ length: 10 }, (_, index) => piece(String(index))),
    });
    const large = play(reds(['a', 'b', 'c']), {
      relics: ['small-fortune'],
      collection: Array.from({ length: 11 }, (_, index) => piece(String(index))),
    });
    expect(small.mills[0]?.factor).toBe(2);
    expect(large.mills[0]?.factor).toBe(1);
  });

  it('adds up to a threshold, and from it doubles instead when that is more: Crownless Fortune, The Hoarder, Monochrome and The Meeting Stone', () => {
    const collection = (n: number, color: Stone['color'] = 'blue') => Array.from({ length: n }, (_, index) => piece(`x${index}`, { color }));
    // A plain mill of 30, and a heavy one of 300.
    const small = (patch: Partial<ScoreQuery>) => play(reds(['a', 'b', 'c']), patch).mills[0]!;
    const heavy = (patch: Partial<ScoreQuery>) => play(reds(['a', 'b', 'c'], { baseValue: 100 }), patch).mills[0]!;
    const flat = (mill: ReturnType<typeof small>, relic: string) => mill.flats.find((entry) => entry.relic === relic)?.amount;
    const doubled = (mill: ReturnType<typeof small>, relic: string) => mill.multipliers.some((mult) => mult.relic === relic && mult.factor === 2);
    // Crownless Fortune: $5 a dollar up to $15.
    expect(flat(small({ relics: ['crownless-fortune'], money: 14 }), 'crownless-fortune')).toBe(70);
    expect(heavy({ relics: ['crownless-fortune'], money: 14 }).factor).toBe(1);
    // From $15 a small mill keeps adding (30 + 75 beats 60); a heavy one doubles (600 beats 375).
    const saved = small({ relics: ['crownless-fortune'], money: 15 });
    expect([flat(saved, 'crownless-fortune'), saved.factor]).toEqual([75, 1]);
    expect(flat(small({ relics: ['crownless-fortune'], money: 95 }), 'crownless-fortune')).toBe(75);
    const rich = heavy({ relics: ['crownless-fortune'], money: 15 });
    expect([flat(rich, 'crownless-fortune'), doubled(rich, 'crownless-fortune'), rich.exact]).toEqual([undefined, true, '600']);
    // The Hoarder: 5 a stone up to 16.
    expect(flat(small({ relics: ['the-hoarder'], collection: collection(15) }), 'the-hoarder')).toBe(75);
    expect(flat(small({ relics: ['the-hoarder'], collection: collection(30) }), 'the-hoarder')).toBe(80);
    const hoard = heavy({ relics: ['the-hoarder'], collection: collection(16) });
    expect([flat(hoard, 'the-hoarder'), hoard.factor]).toEqual([undefined, 2]);
    expect(heavy({ relics: ['the-hoarder'], collection: collection(15) }).factor).toBe(1);
    // Monochrome counts only the mill's own color: eight red stones add 40, nine double a heavy mill.
    expect(flat(small({ relics: ['monochrome'], collection: [...collection(8, 'red'), ...collection(6)] }), 'monochrome')).toBe(40);
    expect(flat(small({ relics: ['monochrome'], collection: [...collection(9, 'red'), ...collection(3)] }), 'monochrome')).toBe(45);
    const nine = heavy({ relics: ['monochrome'], collection: [...collection(9, 'red'), ...collection(3)] });
    expect([flat(nine, 'monochrome'), nine.factor]).toEqual([undefined, 2]);
    // The Meeting Stone: one standing mill sharing a point adds 50; with two, a plain mill adds 100 and a heavy one doubles.
    const linked = play([...reds(['a', 'b', 'c']), [3, piece('d')], [4, piece('e')]], { relics: ['the-junction'], previousCompleted: [1] });
    const first = linked.mills.find((mill) => mill.millId === 0)!;
    expect([flat(first, 'the-junction'), doubled(first, 'the-junction')]).toEqual([50, false]);
    const hub = (patch: Partial<Stone>) => play([...reds(['a', 'b', 'c'], patch), [3, piece('d')], [4, piece('e')], [6, piece('f')], [7, piece('g')]], { relics: ['the-junction'], previousCompleted: [1, 3] }).mills.find((mill) => mill.millId === 0)!;
    // A plain Bridge: 30 + 150 doubles to 360, beating the flat +100.
    expect(hub({}).exact).toBe('360');
    expect([flat(hub({ baseValue: 100 }), 'the-junction'), doubled(hub({ baseValue: 100 }), 'the-junction')]).toEqual([undefined, true]);
  });

  it('never scores a mill less for having more: the threshold relics rise at every step', () => {
    const collection = (n: number, color: Stone['color'] = 'red') => Array.from({ length: n }, (_, index) => piece(`x${index}`, { color }));
    const rising = (values: bigint[]) => values.every((value, index) => index === 0 || value >= values[index - 1]);
    const span = Array.from({ length: 30 }, (_, n) => n);
    for (const baseValue of [10, 25, 40, 100]) {
      const points = (patch: Partial<ScoreQuery>) => BigInt(play(reds(['a', 'b', 'c'], { baseValue }), patch).mills[0]!.exact ?? '0');
      expect(rising(span.map((money) => points({ relics: ['crownless-fortune'], money })))).toBe(true);
      expect(rising(span.map((n) => points({ relics: ['the-hoarder'], collection: collection(n, 'blue') })))).toBe(true);
      expect(rising(span.map((n) => points({ relics: ['monochrome'], collection: collection(n) })))).toBe(true);
      expect(rising(span.map((n) => points({ relics: ['the-hoarder', 'monochrome', 'crownless-fortune'], money: n, collection: collection(n) })))).toBe(true);
    }
  });

  it('accepts a Trinity of three ordinary colors, scores it ×3, and keeps it out of Spectrum and The Mint', () => {
    // Red has already been minted, so any further ordinary color would pay.
    const scored = play([
      [0, piece('r')],
      [1, piece('b', { color: 'blue' })],
      [2, piece('g', { color: 'green' })],
    ], { relics: ['trinity', 'the-mint', 'monochrome'], mint: ['red'] });
    expect(scored.mills[0]?.color).toBe('trinity');
    expect(scored.mills[0]?.factor).toBe(3);
    expect(scored.points).toBe(90);
    expect(scored.achievements).toHaveLength(0);
    expect(scored.money).toHaveLength(0);
    expect(scored.aftermath.mint).toEqual(['red']);
    expect(scored.mills[0]?.flats.some((flat) => flat.relic === 'monochrome')).toBe(false);
    expect(scored.aftermath.seal[0]).toBeNull();
    const wilds = play([
      [0, piece('r', { color: 'prismatic' })],
      [1, piece('b', { color: 'blue' })],
      [2, piece('g', { color: 'green' })],
    ], { relics: ['trinity'] });
    expect(wilds.points).toBe(0);
  });

  it('pays $2 for each distinct ordinary color per Measure with The Mint', () => {
    const mint = { source: 'The Mint', amount: 2, relic: 'the-mint' };
    const blues = (ids: string[]) => reds(ids, { color: 'blue' });
    const greens = (ids: string[]) => reds(ids, { color: 'green' });

    const first = play(reds(['a', 'b', 'c']), { relics: ['the-mint'] });
    expect(first.money).toEqual([mint]);
    expect(first.relics).toContain('the-mint');
    expect(first.aftermath.mint).toEqual(['red']);
    // Each new color after it pays $2; a color already minted pays nothing again.
    const second = play(blues(['a', 'b', 'c']), { relics: ['the-mint'], mint: ['red'] });
    expect(second.money).toEqual([mint]);
    expect(second.relics).toContain('the-mint');
    expect(second.aftermath.mint).toEqual(['red', 'blue']);
    expect(play(reds(['a', 'b', 'c']), { relics: ['the-mint'], mint: ['red', 'blue'] }).money).toEqual([]);
    const third = play(greens(['a', 'b', 'c']), { relics: ['the-mint'], mint: ['red', 'blue'] });
    expect(third.money).toEqual([mint]);
    expect(third.aftermath.mint).toEqual(['red', 'blue', 'green']);

    // Both colors pay when a wild completes two lines at once.
    const pair = play([
      [0, piece('r1')], [1, piece('r2')],
      [2, piece('wild', { color: 'prismatic' })],
      [3, piece('b1', { color: 'blue' })], [4, piece('b2', { color: 'blue' })],
    ], { relics: ['the-mint'] });
    expect(pair.mills.map((mill) => mill.color)).toEqual(['red', 'blue']);
    expect(pair.money).toEqual([mint, mint]);
    expect(pair.aftermath.mint).toEqual(['red', 'blue']);
  });

  it('quadruples two wilds and doubles one, and triples a natural prism and an alternating scoring action', () => {
    const court = play([
      [0, piece('w1', { color: 'prismatic' })],
      [1, piece('w2', { type: 'prism' })],
      [2, piece('r')],
    ], { relics: ['the-wild-court', 'the-colorless-crown'] });
    expect(court.mills[0]?.factor).toBe(4);
    expect(court.mills[0]?.parts.find((part) => part.stoneId === 'w1')?.amount).toBe(30);
    expect(court.mills[0]?.parts.find((part) => part.stoneId === 'w2')?.amount).toBe(10);
    const single = play([
      [0, piece('w1', { color: 'prismatic' })],
      [1, piece('b')],
      [2, piece('r')],
    ], { relics: ['the-wild-court'] });
    expect(single.mills[0]?.multipliers).toEqual([{ label: 'The Wild Court', factor: 2, relic: 'the-wild-court' }]);
    const swung = play(reds(['a', 'b', 'c']), { relics: ['the-pendulum'], action: 'move', lastAction: 'place' });
    const repeated = play(reds(['a', 'b', 'c']), { relics: ['the-pendulum'], action: 'place', lastAction: 'place' });
    expect(swung.mills[0]?.factor).toBe(3);
    expect(repeated.mills[0]?.factor).toBe(1);
  });

  it('multiplies one stone by every individual factor and then by every mill factor', () => {
    const marks: EngravingId[][] = Array.from({ length: 24 }, () => []);
    marks[0] = ['lens'];
    const scored = play([
      [0, piece('void', { baseValue: 100, intrinsic: 'void', rarity: 'legendary', type: 'onyx' })],
      [1, piece('b')],
      [2, piece('c')],
    ], { engravings: marks, relics: ['isolation', 'small-fortune'] });
    // 100 × Void 3 × Onyx 3 × Lens 3 (base 100 is at least 60).
    expect(scored.mills[0]?.parts.find((part) => part.stoneId === 'void')?.amount).toBe(2700);
    // The Anchorite's Cell ×2 and The Enneagram ×2: (2700 + 10 + 10) × 4.
    expect(scored.mills[0]?.factor).toBe(4);
    expect(scored.mills[0]?.exact).toBe('10880');
    // The Prodigy wants one highest stone: a tie for highest gives none.
    const tied = play([
      [0, piece('void', { baseValue: 100, intrinsic: 'void', rarity: 'legendary', type: 'onyx' })],
      [1, piece('b', { baseValue: 100 })],
      [2, piece('c')],
    ], { relics: ['the-prodigy'] });
    expect(tied.mills[0]?.parts.filter((part) => part.notes.some((note) => note.includes('The Prodigy')))).toHaveLength(0);
    const prodigy = play([
      [0, piece('void', { baseValue: 100, intrinsic: 'void', rarity: 'legendary', type: 'onyx' })],
      [1, piece('b', { baseValue: 99 })],
      [2, piece('c')],
    ], { relics: ['the-prodigy'] });
    expect(prodigy.mills[0]?.parts.filter((part) => part.notes.some((note) => note.includes('The Prodigy'))).map((part) => part.stoneId)).toEqual(['void']);
    // A bag of untouched stones, all at 10, has no The Prodigy.
    const plain = play(reds(['a', 'b', 'c']), { relics: ['the-prodigy'] });
    expect(plain.mills[0]?.parts.some((part) => part.notes.some((note) => note.includes('The Prodigy')))).toBe(false);
  });

  it('keeps a huge product exact when the published score is capped', () => {
    const base = Number.MAX_SAFE_INTEGER;
    const scored = play([
      [0, piece('a', { baseValue: base, type: 'onyx' })],
      [1, piece('b')],
      [2, piece('c')],
    ]);
    // Onyx ×3 on the huge base, plus the other two stones' 10 each.
    const expected = (BigInt(base) * 3n + 20n).toString();
    expect(scored.exact).toBe(expected);
    expect(scored.points).toBe(Number.MAX_SAFE_INTEGER);
    expect(scored.exact).not.toContain('NaN');
    expect(formatPoints(scored.exact)).toMatch(/e\d+$/);
    expect(fullPoints('1000000000000')).toBe('1,000,000,000,000');
    expect(formatPoints('1000000000000')).toBe('1T');
  });
});

describe('shop, services, and a played action', () => {
  function shopOf(seed: number, relics: RelicId[] = []) {
    let state = asOrdinary(createRun(seed, { challenges: false, keepsakes: false }));
    const ids = colorsBySize(state)[0].ids;
    state = arrange(state, {
      hand: [ids[2]],
      board: { 0: ids[0], 1: ids[1] },
      relics,
      target: 1,
      actions: 3,
    });
    const placed = placeStone(state, 0, 2);
    // The Unclosed Door holds a reached Measure open until it is ended.
    const kept = placed.state.phase === 'playing' ? endRound(placed.state) : placed.state;
    expect(kept.phase).toBe('shop');
    return kept;
  }

  it('weights relic offers and still offers every remaining rarity', () => {
    const counts = { common: 0, uncommon: 0, rare: 0, legendary: 0 };
    for (let seed = 1; seed <= 180; seed++) {
      let state = shopOf(seed);
      // The case holds one relic, or two when the fourth bay holds one; each restock draws again by the same rarity weights.
      for (let restock = 0; restock < 3; restock++) {
        expect(state.shop?.relics).toHaveLength((state.shop?.bays ?? []).filter((bay) => bay.kind === 'relic').length);
        for (const offer of state.shop?.relics ?? []) counts[RELIC_DEFS[offer.id].rarity] += 1;
        state = restockShop({ ...state, money: 99 }).state;
      }
    }
    // Offers follow the preset's odds: the likelier rarity turns up more often, and none is left out.
    const likeliest = [...relicOfferWeights(shopOf(1).round)].sort((a, b) => b.weight - a.weight).map((row) => row.rarity);
    for (let index = 0; index + 1 < likeliest.length; index++) {
      expect(counts[likeliest[index]]).toBeGreaterThan(counts[likeliest[index + 1]]);
    }
    expect(counts.legendary).toBeGreaterThan(0);

    legacyPool();
    const owned = RELIC_IDS.filter((id) => RELIC_DEFS[id].rarity !== 'legendary');
    const legendary = shopOf(9, owned).shop?.relics ?? [];
    expect(legendary.length).toBeGreaterThanOrEqual(1);
    expect(legendary.every((offer) => RELIC_DEFS[offer.id].rarity === 'legendary')).toBe(true);
    expect(shopOf(4, ['opening-move']).shop?.relics.some((offer) => offer.id === 'opening-move')).toBe(false);
  });

  it('draws relic offers by the odds of the Measure just kept', () => {
    const rarer = (round: number) => {
      let rare = 0;
      let all = 0;
      for (let seed = 1; seed <= 120; seed++) {
        let state = { ...shopOf(seed), round };
        for (let restock = 0; restock < 3; restock++) {
          state = restockShop({ ...state, money: 99 }).state;
          for (const offer of state.shop?.relics ?? []) {
            all += 1;
            if (RELIC_DEFS[offer.id].rarity === 'rare' || RELIC_DEFS[offer.id].rarity === 'legendary') rare += 1;
          }
        }
      }
      return rare / all;
    };
    const share = (round: number) => {
      const rows = relicOfferWeights(round);
      const total = rows.reduce((sum, row) => sum + row.weight, 0);
      return rows.filter((row) => row.rarity === 'rare' || row.rarity === 'legendary').reduce((sum, row) => sum + row.weight, 0) / total;
    };
    // Under Playtest 5 a rare or legendary is 20% of offers after the First and 35% after the Ninth.
    expect(share(9)).toBeGreaterThan(share(1));
    const early = rarer(1);
    const late = rarer(9);
    expect(late).toBeGreaterThan(early + 0.08);
    expect(Math.abs(early - share(1))).toBeLessThan(0.06);
    expect(Math.abs(late - share(9))).toBeLessThan(0.06);
  });

  it('makes the first workshop service free and turns spent money into later actions', () => {
    const run = asOrdinary(createRun(5));
    const stoneId = run.bag[0].id;
    const shopping = {
      ...run,
      phase: 'shop' as const,
      money: 10,
      relics: ['the-bargain', 'the-dividend'] as RelicId[],
      shop: {
        stones: [],
        stock: [],
        relics: [],
        engravings: [],
        mastery: [],
        services: [{ id: 'polish' as const, sold: false }],
      },
    };
    const refused = buyService(shopping, 0, null, null);
    expect(refused.ok).toBe(false);
    expect(refused.state.money).toBe(10);
    expect(refused.state.memory.bargain).toBe(false);
    const polished = buyService(refused.state, 0, stoneId, null);
    expect(polished.ok).toBe(true);
    expect(polished.state.money).toBe(10);
    expect(polished.state.memory.bargain).toBe(true);
    expect(polished.state.bag.find((entry) => entry.id === stoneId)?.baseValue).toBe(20);
    // A second polish waits for the next visit; another service the same visit is charged.
    const again = buyService({
      ...polished.state,
      shop: { ...polished.state.shop!, services: [{ id: 'polish', sold: false }] },
    }, 0, polished.state.bag.find((entry) => entry.id !== stoneId)?.id ?? stoneId, null);
    expect(again.reason).toBe('sold');
    const charged = buyService({
      ...polished.state,
      shop: { ...polished.state.shop!, services: [{ id: 'replicate', sold: false }] },
    }, 0, polished.state.bag.find((entry) => entry.id !== stoneId)?.id ?? stoneId, null);
    expect(charged.ok).toBe(true);
    expect(charged.state.money).toBe(10 - PRICES.replicate);

    const next = leaveShop({ ...shopping, memory: { ...shopping.memory, spent: 12 } });
    const unpaid = leaveShop({ ...run, phase: 'shop' });
    expect(next.actions).toBe(unpaid.actions + 1);
    expect(next.memory.spent).toBe(0);
  });

  it('inherits value for a new stone and not for a copy, and the lapidary pays for a purchased cut', () => {
    const run = asOrdinary(createRun(6));
    const rich = run.bag.map((entry, index) => (index === 0 ? { ...entry, baseValue: 100 } : entry));
    const offered = piece('stock', { baseValue: 10 });
    const bought = buyStock({
      ...run,
      bag: rich,
      phase: 'shop',
      money: 30,
      relics: ['the-inheritance'],
      shop: {
        stones: [],
        stock: [{ stone: offered, price: 4, sold: false }],
        relics: [],
        engravings: [],
        mastery: [],
        services: [{ id: 'replicate', sold: false }],
      },
    }, 0);
    expect(bought.state.bag.at(-1)?.baseValue).toBe(60);
    // The Workshop's label reads the same helper the purchase does.
    expect(10 + inheritanceBonus(['the-inheritance'], rich)).toBe(60);
    expect(inheritanceBonus([], rich)).toBe(0);
    const copied = buyService(bought.state, 0, rich[0].id, null);
    expect(copied.state.bag.at(-1)?.baseValue).toBe(100);
    expect(copied.state.bag.at(-1)?.id).not.toBe(rich[0].id);

    const cut = buyStone({
      ...run,
      phase: 'shop',
      money: 20,
      relics: ['the-lapidary'],
      shop: {
        stones: [{ type: 'amber' as StoneType, sold: false }],
        stock: [],
        relics: [],
        engravings: [],
        mastery: [],
        services: [],
      },
    }, 0, run.bag[1].id);
    const inscribed = cut.state.bag.find((entry) => entry.id === run.bag[1].id);
    expect(inscribed?.type).toBe('amber');
    // The starting 10 and The Lapidary's 15.
    expect(inscribed?.baseValue).toBe(25);
    expect(cut.state.money).toBe(20 - PRICES.stone);
    const repeated = buyStone({
      ...cut.state,
      shop: { ...cut.state.shop!, stones: [{ type: 'amber', sold: false }] },
    }, 0, run.bag[1].id);
    expect(repeated.ok).toBe(true);
    expect(repeated.state.money).toBe(cut.state.money - PRICES.stone);
    expect(repeated.state.bag.find(s => s.id === inscribed?.id)).toMatchObject({ baseValue: 40, enhancements: ['amber'] });
  });

  it('matches the preview and grants The Accompanist once', () => {
    let state = asOrdinary(createRun(8, { instrument: 'reckoner' }));
    const ids = colorsBySize(state)[0].ids;
    state = arrange(state, {
      hand: [ids[0], ids[1], ids[2]],
      relics: ['the-accompanist', 'first-principles'],
      target: 500,
      actions: 6,
    });
    const preview = previewPlace(state, 0, 0);
    const placed = placeStone(state, 0, 0);
    expect(preview?.points).toBe(placed.score?.points);
    const second = placeStone(placed.state, placed.state.hand.findIndex((entry) => entry.id === ids[1]), 1);
    const thirdIndex = second.state.hand.findIndex((entry) => entry.id === ids[2]);
    const before = second.state.actions;
    const third = placeStone(second.state, thirdIndex, 2);
    // 30 from the stones and The Compasses' 30 at Simple I.
    expect(third.score?.points).toBe(60);
    expect(third.state.actions).toBe(before + 2);
    expect(third.state.memory.accompanist).toBe(true);
    expect(third.state.instrument.knowledge).toBe(5);
  });

  it('rings The Ninth Bell on the action that spends the Measure\'s last action, and not before', () => {
    const run = asOrdinary(createRun(8));
    const ids = colorsBySize(run)[0].ids;
    const ready = (actions: number) => arrange(run, {
      hand: [ids[2]],
      board: { 0: ids[0], 1: ids[1] },
      relics: ['the-ninth-bell'],
      target: 500,
      actions,
    });
    const early = placeStone(ready(2), 0, 2);
    expect(early.score?.mills[0]?.factor).toBe(1);
    expect(early.score?.points).toBe(30);
    expect(early.score?.relics).not.toContain('the-ninth-bell');

    const last = placeStone(ready(1), 0, 2);
    expect(previewPlace(ready(1), 0, 2)?.points).toBe(120);
    expect(last.score?.mills[0]?.multipliers.map((mult) => [mult.label, mult.factor])).toEqual([['The Ninth Bell', 4]]);
    expect(last.score?.points).toBe(120);
    expect(last.state.score).toBe(120);
    expect(last.state.memory.bell).toBe(true);

    // Once a Measure: an action given back after the Bell has rung does not ring it again.
    const base = ready(1);
    const rung = { ...base, memory: { ...base.memory, bell: true } };
    const again = placeStone(rung, 0, 2);
    expect(again.score?.mills[0]?.factor).toBe(1);
    expect(again.score?.points).toBe(30);
  });

  it('turns the plainest stone prismatic when The Colorless Crown arrives, granted or bought', () => {
    const run = createRun(5);
    const clear = (state: GameState) => allStones(state).filter((entry) => entry.color === 'prismatic').map((entry) => entry.id);
    const reshape = (state: GameState, fn: (entry: Stone) => Stone): GameState => ({
      ...state,
      bag: state.bag.map(fn),
      hand: state.hand.map(fn),
      discard: state.discard.map(fn),
      ashes: state.ashes.map(fn),
      board: state.board.map((entry) => (entry ? fn(entry) : null)),
    });
    expect(clear(run)).toEqual([]);
    // Every starting stone is worth 10, so the tie goes to the first id.
    const firstId = allStones(run).map((entry) => entry.id).sort()[0];
    const granted = grantRelic(run, 'the-colorless-crown');
    expect(clear(granted)).toEqual([firstId]);
    expect(allStones(granted).find((entry) => entry.id === firstId)?.baseValue).toBe(10);
    expect(allStones(granted)).toHaveLength(allStones(run).length);
    // Another relic leaves the colors alone.
    expect(clear(grantRelic(run, 'brotherhood'))).toEqual([]);

    // The lowest base wins over the id, and a stone that is already prismatic is passed over.
    const lastId = allStones(run).map((entry) => entry.id).sort().at(-1)!;
    const shaped = reshape(run, (entry) => {
      if (entry.id === firstId) return { ...entry, color: 'prismatic', baseValue: 2 };
      if (entry.id === lastId) return { ...entry, baseValue: 4 };
      return entry;
    });
    expect(clear(grantRelic(shaped, 'the-colorless-crown')).sort()).toEqual([firstId, lastId].sort());

    // Bought in the Workshop, it does the same.
    const shop = setTarget(run, 0);
    expect(shop.phase).toBe('shop');
    const bought = buyRelic({
      ...shop,
      money: 20,
      shop: { ...shop.shop!, relics: [{ id: 'the-colorless-crown', sold: false }] },
    }, 0);
    expect(bought.ok).toBe(true);
    expect(bought.state.relics).toContain('the-colorless-crown');
    expect(clear(bought.state)).toEqual([firstId]);
  });
});

describe('extreme builds', () => {
  it('plays the Infinite Choir as a finite retrigger engine', () => {
    const marks: EngravingId[][] = Array.from({ length: 24 }, () => []);
    marks[0] = ['echo', 'crucible'];
    marks[1] = ['crucible'];
    const scored = play([
      [0, piece('a', { intrinsic: 'eternal', rarity: 'legendary', type: 'ruby' })],
      [1, piece('b', { intrinsic: 'eternal', rarity: 'legendary' })],
      [2, piece('c', { intrinsic: 'ruby', rarity: 'rare', type: 'ruby' })],
    ], { relics: ['the-last-word', 'redoubled'], engravings: marks });
    expect(scored.mills[0]?.parts.length).toBeGreaterThan(9);
    expect(scored.mills[0]?.parts.length).toBeLessThan(40);
    expect(scored.aftermath.crucible.reduce((sum, gain) => sum + gain.amount, 0)).toBeGreaterThan(0);
    expect(scored.rubyGains.reduce((sum, gain) => sum + gain.amount, 0)).toBeGreaterThan(10);
    expect(Number.isFinite(scored.points)).toBe(true);
  });

  it('plays the Restoration Engine with independent conditions', () => {
    const marks: EngravingId[][] = Array.from({ length: 24 }, () => []);
    marks[2] = ['momentum', 'palimpsest'];
    const base = {
      scoredLines: [0],
      cast: ['a,b,old'],
      action: 'move' as const,
      movedStoneId: 'c',
      lastAction: 'place' as const,
    };
    const full = play([
      [0, piece('a', { type: 'mercury', enhancements: ['obsidian'] })],
      [1, piece('b')],
      [2, piece('c', { type: 'mercury' })],
    ], {
      ...base,
      relics: ['ouroboros', 'the-second-draft', 'the-pendulum', 'ouroboric-echo'],
      engravings: marks,
    });
    // Ouroboros ×2, The Second Draft ×3, The Pendulum ×3, then the engraved point raises the whole line:
    // Momentum ×2 for the stone slid onto it and Palimpsest ×2 for the line formed again.
    expect(full.mills[0]?.multipliers.map((mult) => [mult.label, mult.factor])).toEqual([
      ['Ouroboros', 2],
      ['The Second Draft', 3],
      ['The Pendulum', 3],
      ['Momentum ×2', 2],
      ['Palimpsest ×2', 2],
    ]);
    expect(full.mills[0]?.factor).toBe(72);
    // Only Mercury's 80 for restoring the line is added to the stone itself.
    expect(full.mills[0]?.parts.find((part) => part.stoneId === 'c')?.amount).toBe(10 + 80);
    const quiet = play([
      [0, piece('a')], [1, piece('b')], [2, piece('c')],
    ], { ...base, cast: ['a,b,c'], lastAction: 'move' });
    expect(quiet.mills[0]?.factor).toBe(1);
    expect(quiet.resonance).toHaveLength(0);
  });

  it('lets the Celestial Network grow and then stop', () => {
    const geometry = boardOf('weaver');
    const marks: EngravingId[][] = Array.from({ length: geometry.points.length }, () => []);
    marks[2] = ['conductor', 'amplifying-seal'];
    const scored = play([
      [0, piece('a', { type: 'amethyst' })],
      [1, piece('b')],
      [2, piece('c', { color: 'prismatic', type: 'amethyst' })],
      [3, piece('d', { color: 'blue' })],
      [4, piece('e', { color: 'blue' })],
      [6, piece('f')],
      [7, piece('g')],
      [9, piece('h')],
      [17, piece('i')],
    ], {
      geometry,
      previousCompleted: [0, 3],
      engravings: marks,
      relics: ['perpetuity', 'amplifier', 'harmonic-crown', 'chromatic-bridge', 'the-long-road', 'aftershock'],
    });
    expect(scored.resonance.length).toBeGreaterThan(0);
    expect(scored.resonance.length).toBeLessThan(8);
    expect(new Set(scored.resonance.map((award) => award.millId)).size).toBe(scored.resonance.length);
    expect(Math.max(...scored.resonance.map((award) => award.retention))).toBeGreaterThan(100);
    const farthest = scored.resonance.reduce((best, award) => (
      award.distance > best.distance || (award.distance === best.distance && award.millId < best.millId) ? award : best
    ));
    expect(scored.aftershock).toBe(farthest.points * 2);
    expect(scored.points).toBeGreaterThan(farthest.points);
    const loop = play([
      [0, piece('a')], [1, piece('b')], [2, piece('c')],
      [3, piece('d')], [4, piece('e')],
      [5, piece('f')], [6, piece('g')], [7, piece('h')],
    ], { previousCompleted: [0, 1, 3], relics: ['perpetuity'] });
    expect(loop.resonance).toHaveLength(3);
    expect(loop.resonance.every((award) => award.millId !== 2)).toBe(true);
  });

  it('lets the Purist, the Collector, and the Merchant satisfy their own rules', () => {
    const purist = play(reds(['a', 'b', 'c']), {
      relics: ['brotherhood', 'the-unremarkable', 'the-unadorned', 'first-principles'],
    });
    // Each plain stone is 10 + The Unremarkable 10 (its base again) + The Unadorned 12, plus The Compasses 30. Uncut
    // stones share no inscription, so Brotherhood stays out.
    expect(purist.relics).not.toContain('brotherhood');
    expect(purist.points).toBe(3 * 32 + 30);
    // One shared cut brings Brotherhood ×3 and costs The Unadorned: (3 × 20 + 30) × 3.
    const sworn = play(reds(['a', 'b', 'c'], { type: 'ruby' }), {
      relics: ['brotherhood', 'the-unremarkable', 'the-unadorned', 'first-principles'],
    });
    expect(sworn.relics).toContain('brotherhood');
    expect(sworn.relics).not.toContain('the-unadorned');
    expect(sworn.points).toBe(270);

    const collector = play([
      [0, piece('a', { type: 'mercury', enhancements: ['golden'], intrinsic: 'crown', rarity: 'rare' })],
      [1, piece('b', { type: 'mercury', enhancements: ['ruby'], intrinsic: 'gold' })],
      [2, piece('c', { type: 'mercury', enhancements: ['crown'], intrinsic: 'void', rarity: 'legendary' })],
    ], { relics: ['the-menagerie', 'brotherhood', 'communion', 'the-collector', 'the-collectors-eye', 'sympathetic-cut'] });
    expect(collector.relics).toEqual(expect.arrayContaining([
      'the-menagerie', 'brotherhood', 'communion', 'the-collector', 'the-collectors-eye', 'sympathetic-cut',
    ]));
    // The Menagerie ×3, Brotherhood ×3 on the shared Mercury, Communion ×2.
    expect(collector.mills[0]?.factor).toBe(18);

    const merchant = play([
      [0, piece('g', { intrinsic: 'gold', rarity: 'uncommon', type: 'golden' })],
      [1, piece('b')],
      [2, piece('c')],
    ], { relics: ['gilded-lineage', 'crownless-fortune'], money: 7 });
    expect(merchant.money.filter((gain) => gain.source === 'The Chrysopoeia')).toHaveLength(1);
    expect(merchant.money.filter((gain) => gain.source === 'Gilded')).toHaveLength(1);
    expect(merchant.mills[0]?.flats.find((flat) => flat.relic === 'crownless-fortune')?.amount).toBe(35);
  });

  it('lets the Mason\'s Mark grow from formations without retriggering the stones', () => {
    const scored = play(reds(['a', 'b', 'c'], { type: 'quartz', enhancements: ['jasper'] }), {
      relics: ['the-rosetta-stone', 'the-grand-design'],
      mastery: { simple: 4 },
      seen: ['double', 'linked'],
    });
    // Quartz 15 × Simple IV.
    expect(scored.mills[0]?.parts[0]?.amount).toBe(10 + 60);
    // Simple IV is 0 + 3 × 30 = 90, doubled by The Corpus Hermeticum; The Grand Design 40 × three formations including Simple.
    expect(scored.mills[0]?.flats.find((flat) => flat.label.startsWith('Simple'))?.amount).toBe(180);
    expect(scored.mills[0]?.flats.find((flat) => flat.relic === 'the-grand-design')?.amount).toBe(120);
    expect(scored.mills[0]?.parts.every((part) => !part.notes.includes('Scores again'))).toBe(true);
    expect(scored.aftermath.jasper).toHaveLength(3);
  });
});
