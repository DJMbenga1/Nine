import { afterEach, describe, expect, it } from 'vitest';
import { emptyBoard, emptyEngravings } from '../src/game/board';
import { BALANCE, BALANCE_PRESETS, DEFAULT_BALANCE, RELIC_DEFS, RELIC_IDS, copies, enhancementsOf, stoneTitle, useBalance } from '../src/game/defs';
import { allStones, arrangeBag, buyEngraving, buyRelic, buyStone, createRun, endRound, grantRelic, leaveShop, placeStone, previewPlace, restockShop, setTarget } from '../src/game/game';
import { evaluateTransition, type ScoreQuery } from '../src/game/scoring';
import type { GameState, RelicId } from '../src/game/types';
import { rollBonus } from '../src/game/workshop';
import { stone } from './helpers';

afterEach(() => { useBalance(DEFAULT_BALANCE); });

function visit(relics: RelicId[] = []): GameState {
  const state = setTarget(createRun(137, { keepsakes: false, challenges: false }), 0);
  return { ...state, money: 100, relics, shop: { ...state.shop!,
    stones: [{ type: 'amber', sold: false }, { type: 'amber', sold: false }],
    engravings: [{ id: 'royal', sold: false }, { id: 'royal', sold: false }],
  } };
}

function line(patch: Partial<ScoreQuery> = {}) {
  const board = emptyBoard();
  board[0] = stone({ id: 'a' });
  board[1] = stone({ id: 'b' });
  board[2] = stone({ id: 'c' });
  return evaluateTransition({ board, previousCompleted: [], scoredLines: [], relics: [], millUpgrade: 0,
    firstMillScored: false, action: 'place', movedStoneId: null, ...patch });
}

describe('the Workshop across playtests', () => {
  const earlyTargets = [100, 200, 350, 620, 1000, 1700, 2850, 4000, 5000];
  it.each([
    ['playtest-8', earlyTargets, false],
    ['playtest-9', earlyTargets, false],
    ['playtest-10', [125, 300, 650, 1250, 2200, 3800, 6500, 9500, 12500], true],
    ['playtest-11', [125, 300, 600, 1250, 2200, 3400, 6500, 9500, 12500], true],
  ] as const)('%s preserves rarity rolls and enforces its own pool', (preset, targets, duplicates) => {
    useBalance(preset);
    const state = visit(['hourglass', 'secret-passage']);
    const offers = rollBonus(state, state.rng, RELIC_IDS.length, { ...state.shop!, relics: [] }).map(o => o.id);
    expect(new Set(offers).size).toBe(offers.length);
    expect(offers.includes('hourglass')).toBe(preset !== 'playtest-8');
    expect(offers.includes('secret-passage')).toBe(false);
    for (const id of ['philosophers-cabinet', 'second-creation', 'multiplication', 'master-engraver'] as const)
      expect(offers.includes(id)).toBe(duplicates);
    expect(BALANCE.relicOdds).toEqual(BALANCE_PRESETS['playtest-8'].relicOdds);
    expect(BALANCE.targets).toEqual(targets);
    const first = buyStone(state, 0, state.bag[0].id).state;
    expect(buyStone(first, 1, state.bag[0].id).ok).toBe(preset !== 'playtest-8');
    expect(buyEngraving(buyEngraving(first, 0, 1).state, 1, 1).ok).toBe(preset !== 'playtest-8');
  });

  it('keeps each shelf distinct and grants each Favor and Appraiser its own use', () => {
    const state = visit(['shopkeepers-favor', 'shopkeepers-favor', 'appraiser', 'appraiser']);
    const start = setTarget({ ...createRun(7, { keepsakes: false }), relics: state.relics }, 0);
    expect(start.shop?.bonus?.filter(o => o.appraiser)).toHaveLength(2);
    let shop = start;
    for (let i = 0; i < 4; i++) {
      const ids = [...shop.shop!.relics, ...shop.shop!.bonus!].map(o => o.id);
      expect(new Set(ids).size).toBe(ids.length);
      shop = restockShop(shop).state;
      expect(shop.money).toBe(start.money - (i === 3 ? 2 : 0));
    }
  });
});

describe('Playtest 9 · repeated effects', () => {
  it('stacks Unstable, Empowered and Royal before applying two First Embers', () => {
    const state = createRun(23, { keepsakes: false, challenges: false });
    state.relics = ['opening-move', 'opening-move'];
    state.board[0] = stone({ id: 'a' });
    state.board[2] = stone({ id: 'b' });
    state.hand[0] = stone({ id: 'c', type: 'unstable', enhancements: ['unstable'] });
    state.engravings[1] = ['empowered', 'empowered', 'royal', 'royal'];
    const preview = previewPlace(state, 0, 1)!;
    expect(preview.mills[0].parts.find(p => p.position === 1)?.amount).toBe(70 * 49 * 4);
    expect(preview.mills[0].factor).toBe(9);
    const played = placeStone(state, 0, 1);
    expect(played.score?.exact).toBe(preview.exact);
    expect(played.score?.shattered?.filter(id => id === 'c')).toHaveLength(1);
  });

  it('pays each activation and grows the stone once per Amber per action', () => {
    const board = emptyBoard();
    board[0] = stone({ id: 'a' });
    board[1] = stone({ id: 'b', type: 'golden', enhancements: ['amber', 'amber', 'golden'] });
    board[2] = stone({ id: 'c' });
    const engravings = emptyEngravings();
    engravings[1] = ['echo', 'echo', 'gilded', 'gilded'];
    const score = line({ board, engravings });
    const hits = score.mills[0].parts.filter(p => p.position === 1);
    expect(hits).toHaveLength(5);
    expect(score.aftermath.amber).toContainEqual({ stoneId: 'b', amount: 4, label: 'Amber' });
    expect(score.money.filter(g => g.source === 'Gilded').map(g => g.amount)).toEqual([2, 2, 2, 2, 2]);
    expect(score.money.find(g => g.source === 'Coffer')?.amount).toBe(4);
  });

  it('keeps the exact product well past the safe integer limit', () => {
    expect(line({ relics: Array(40).fill('opening-move') }).exact).toBe(String(30n * 3n ** 40n));
    const repeated = line({ scoredLines: [0], relics: ['ouroboros', 'ouroboros'] });
    expect(repeated.mills[0].factor).toBe(4);
  });

  it('uses charges independently and refreshes at the next Measure', () => {
    const state = leaveShop(visit(['the-open-book', 'the-open-book', 'hourglass', 'hourglass']));
    expect(state.actions).toBe(BALANCE.actions[1] + 4);
    const first = arrangeBag(state, [2, 1, 0]);
    const second = arrangeBag(first.state, [2, 1, 0]);
    expect(first.ok && second.ok).toBe(true);
    expect(arrangeBag(second.state, [2, 1, 0]).reason).toBe('spent');
    const next = leaveShop(setTarget(second.state, 0));
    expect(arrangeBag(next, [2, 1, 0]).ok).toBe(true);
  });
});

describe('Playtest 10 · duplication relics', () => {
  it('cuts additional copies for one price and applies Lapidary per purchase', () => {
    const state = visit(['multiplication', 'multiplication', 'master-engraver', 'the-lapidary', 'the-lapidary']);
    const cut = buyStone(state, 0, state.bag[0].id).state;
    const mark = buyEngraving(cut, 0, 3).state;
    expect(stoneTitle(cut.bag[0])).toBe('Amber ×3');
    expect(cut.bag[0].baseValue).toBe(state.bag[0].baseValue + 30);
    expect(mark.money).toBe(93);
    expect(mark.engravings[3]).toEqual(['royal', 'royal']);
    expect(state.engravings[3]).toEqual([]);
  });

  it('copies every stone with a new identity and no shared inscription array', () => {
    const state = visit();
    state.bag[0].type = 'amber';
    state.bag[0].enhancements = ['amber', 'unstable'];
    const before = allStones(state);
    const next = grantRelic(state, 'second-creation');
    const after = allStones(next);
    expect(new Set(after.map(s => s.id)).size).toBe(before.length * 2);
    const twin = next.bag[state.bag.length];
    expect(twin).toMatchObject({ ...before[0], id: twin.id });
    expect(twin.enhancements).not.toBe(before[0].enhancements);
    expect(enhancementsOf(twin)).toEqual(['amber', 'amber', 'unstable']);
  });

  it('copies repeats and permanent bonuses without triggering either legendary again', () => {
    const state = visit(['apprentice', 'hourglass', 'hourglass', 'second-creation', 'philosophers-cabinet']);
    state.relicGrowth = { apprentice: 12 };
    state.shop!.relics = [{ id: 'philosophers-cabinet', sold: false }];
    const next = buyRelic(state, 0).state;
    expect(next.money).toBe(85);
    expect(next.relics).toHaveLength(11);
    expect(copies(next.relics, 'hourglass')).toBe(4);
    expect(copies(next.relics, 'philosophers-cabinet')).toBe(3);
    expect(next.relicGrowth?.apprentice).toBe(24);
    expect(next.bag).toEqual(state.bag);
    expect(buyRelic(next, 0).reason).toBe('sold');
    expect(state.relics).toHaveLength(5);
  });
});

it('keeps unavailable duplication relics out of the Smuggler draw', () => {
  useBalance('playtest-9');
  const s = createRun(137, { keepsakes: false, challenges: false });
  s.round = 3;
  const rare = RELIC_IDS.filter(id => RELIC_DEFS[id].rarity === 'rare');
  s.relics = ['smuggler', ...rare.filter(id => !['multiplication', 'master-engraver', 'hourglass'].includes(id))];
  for (const state of [1, 2, 3, 4]) {
    expect(endRound(setTarget({ ...s, rng: { state } }, 0)).relics).toContain('hourglass');
  }
});
