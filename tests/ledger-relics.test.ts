import { describe, expect, it } from 'vitest';
import { completeMillIds } from '../src/game/board';
import { RELIC_IDS, relicPrice, RELIC_DEFS } from '../src/game/defs';
import { createRun, discardStone, editMeasure, leaveShop, placeStone, playGeometry, previewPlace, restartRound, setTarget } from '../src/game/game';
import { practiceFrom } from '../src/game/mastery';
import type { LedgerEntry, RelicId } from '../src/game/types';
import { discardSlip, relicMarks } from '../src/discardview';
import { reckon, totalOf } from '../src/reckoning';
import { asOrdinary, stone } from './helpers';

const additions = ['shopkeepers-ledger', 'ninth-notch', 'first-figure', 'wells-due', 'unwound-watch'] as const;
function table(relics: readonly RelicId[], positions = [0, 1]) {
  const game = setTarget(asOrdinary(createRun(23, { challenges: false, keepsakes: false })), 99999);
  game.auspices = [];
  game.relics = [...relics];
  for (const pos of positions) game.board[pos] = stone({ id: 'b' + pos });
  game.completedMills = completeMillIds(game.board, game.engravings, playGeometry(game));
  game.hand[0] = stone({ id: 'placed' });
  return game;
}
const entries = (count: number): LedgerEntry[] => Array.from({ length: count }, (_, i) =>
  ({ stoneId: 'previous' + i, exact: '20', color: 'blue' }));

describe('the two hundredth relic and the four commons', () => {
  it('keeps No. CC and the four $5 tools in order', () => {
    expect(RELIC_IDS.slice(199, 199 + additions.length)).toEqual(additions);
    expect(additions.map(id => relicPrice(id))).toEqual([15, 5, 5, 5, 5]);
    expect(RELIC_DEFS['unwound-watch'].name).toBe('The Unwound Watch');
  });

  it('uses each stone’s first direct score, with the Notch, before mill multipliers', () => {
    const g = table(['shopkeepers-ledger', 'ninth-notch', 'opening-move']);
    g.ledger = entries(6);
    g.engravings[0] = ['echo'];
    const preview = previewPlace(g, 0, 2)!;
    expect(g.ledger).toHaveLength(6);
    expect(g.memory.notched).toBeUndefined();
    const played = placeStone(g, 0, 2);
    expect(played.score).toEqual(preview);
    expect(preview.mills[0].parts.map(p => p.amount)).toEqual([30, 10, 10, 30, 30]);
    expect(preview.ledger?.closed[0].map(row => row.exact)).toEqual([...Array(6).fill('20'), '30', '30', '30']);
    expect(played.state.ledger).toEqual([]);
    const beats = reckon(played);
    expect(beats).toContainEqual(expect.objectContaining({kind: 'bonus', points: 1890n, page: preview.ledger!.closed[0]}));
    expect(totalOf(beats)).toBe(BigInt(preview.exact));
    expect(played.state.board[0]?.baseValue).toBe(10);
    expect(played.state.memory.notched).toHaveLength(3);
  });

  it('carries a page between Measures, resets common progress and rolls back the page on a restart', () => {
    const g = table(additions);
    const played = placeStone(g, 0, 2).state;
    const next = leaveShop(setTarget(played, 0));
    expect(next.ledger).toHaveLength(3);
    expect(next.memory.firstFigure).toBeUndefined();
    expect(next.memory.notched).toBeUndefined();
    expect(restartRound({...next, ledger: entries(7)}).ledger).toEqual(played.ledger);
    expect(relicMarks(next)['shopkeepers-ledger']?.figure).toBe('3/9');
  });

  it('turns a full page mid-mill and preserves exact scores through a save', () => {
    const g = table(['shopkeepers-ledger']);
    g.ledger = entries(8);
    g.ledger[0].exact = '9007199254740999';
    const result = placeStone(JSON.parse(JSON.stringify(g)), 0, 2);
    expect(result.state.ledger).toHaveLength(2);
    expect(result.score!.bonuses.find(b => b.relic === 'shopkeepers-ledger')!.exact).toBe(String((9007199254740999n + 150n) * 9n));
    expect(totalOf(reckon(result))).toBe(BigInt(result.score!.exact));
  });

  it('ignores dormant stones, already counted stones and relic replays', () => {
    const g = table(['the-opposition', 'shopkeepers-ledger', 'ninth-notch'], [0,1,2,4,5]);
    for (const i of [0,1,2]) g.board[i]!.color = 'blue';
    g.ledger = [{stoneId: 'b4', color: 'red', exact: '5'}];
    g.memory.notched = ['b4'];
    const result = placeStone(editMeasure(g, m => ({...m, dormant: [5]})), 0, 6);
    expect(result.score?.opposition).toHaveLength(1);
    expect(result.state.memory.notched).toEqual(['b4', 'placed']);
    expect(result.state.ledger?.map(row => row.exact)).toEqual(['5','30']);
  });

  it('counts a shared stone once, and grants the first Double Mill one extra practice', () => {
    const g = table(['first-figure', 'shopkeepers-ledger', 'ninth-notch'], [0,1,3,4]);
    const played = placeStone(g, 0, 2);
    expect(played.state.ledger).toHaveLength(5);
    expect(played.state.memory.notched).toHaveLength(5);
    expect(played.score?.mills.flatMap(m => m.parts).filter(p => p.amount === 30)).toHaveLength(5);
    expect(played.practice).toEqual(practiceFrom(g, previewPlace(g, 0, 2)));
    expect(played.practice).toMatchObject([{id: 'double', earned: 2}]);
    expect(played.state.formationCounts.double).toBe(1);
    expect(placeStone({...g, memory: played.state.memory}, 0, 2).practice).toMatchObject([{earned: 1}]);
  });

  it('pays for each receiving line once, caps the Measure at three and respects silence', () => {
    const g = table(['wells-due','the-invisible-thread'], [0,1,2,4,5,6,8,9,10,16,17,18,12,13]);
    const result = placeStone(g, 0, 14);
    expect(result.score!.resonance.length).toBeGreaterThan(3);
    expect(result.state.money - g.money).toBe(3);
    expect(result.state.memory.resonantLines).toHaveLength(3);
    expect(previewPlace({...g, memory: result.state.memory}, 0, 14)?.money).toEqual([]);
    const one = table(['wells-due'], [0,1,2,3]);
    const hit = placeStone(one, 0, 4);
    expect(hit.state.money - one.money).toBe(1);
    expect(previewPlace({...one, memory: hit.state.memory}, 0, 4)?.money).toEqual([]);
    expect(previewPlace(editMeasure(one, m => ({...m, omens: ['great-silence']})), 0, 4)?.money).toEqual([]);
  });

  it('the watch rescues the last action on a discard, then stays unwound', () => {
    const g = table(['unwound-watch'], []);
    g.actions = 3;
    const second = discardStone(placeStone(g, 0, 0).state, 0).state;
    expect(second.actions).toBe(1);
    expect(discardSlip(second, 0)?.lines.some(l => l.relic === 'unwound-watch')).toBe(true);
    expect(second.memory.quietActions).toBe(2);
    const third = discardStone(second, 0);
    expect(third.extraActions).toEqual([{relic: 'unwound-watch', count: 1}]);
    expect(third.state.phase).toBe('playing');
    expect(third.state.actions).toBe(1);
    expect(discardStone(third.state, 0).extraActions).toBeUndefined();
  });

  it('a score breaks the streak and The Hollow silences every new relic', () => {
    const g = table(additions);
    g.memory.quietActions = 2;
    expect(placeStone(g,0,2).state.memory.quietActions).toBe(0);
    const silent = editMeasure(g,m => ({...m, omens: ['hollow']}));
    expect(placeStone(silent,0,2).score?.relics).toEqual([]);
    expect(discardStone(silent,0).extraActions).toBeUndefined();
  });
});
