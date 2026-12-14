import { describe, expect, it } from 'vitest';
import { boardOf, completeMillIds } from '../src/game/board';
import { prepareMeasure } from '../src/game/challenge';
import { allStones, chooseLiving, createRun, leaveShop, moonCharges, moveStone, openingReserved, placeStone, retortStone } from '../src/game/game';
import type { Color, GameState, RelicId, Stone } from '../src/game/types';
import { NO_CHALLENGE, socketTip, type OmenSocket } from '../src/omenview';
import { handCard, tipHtml, type Model } from '../src/view';
import { asOrdinary, stone } from './helpers';

function run(...relics: RelicId[]): GameState {
  const state = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
  // No instrument, so nothing but the relics acts.
  return { ...state, instrumentId: null as unknown as GameState['instrumentId'], relics, relicsAcquired: relics, auspices: [], target: 99999, targetExact: '99999', actions: 20 };
}

/** Lay stones on the board by point, and the hand by color. Every stone keeps its own identity. */
function lay(state: GameState, board: Record<number, Color | Stone>, hand: Color[] = []): GameState {
  const next = { ...state, board: state.board.map(() => null as Stone | null), hand: state.hand.slice() };
  for (const [pos, entry] of Object.entries(board)) next.board[Number(pos)] = typeof entry === 'string' ? stone({ id: `b${pos}`, color: entry }) : entry;
  hand.forEach((color, index) => { next.hand[index] = { ...next.hand[index], color }; });
  return { ...next, completedMills: completeMillIds(next.board, next.engravings, boardOf(next.boardId)) };
}

/** A stand-in for the element a tip is read from: its data attributes, and no ancestors. */
function host(dataset: Record<string, string>): HTMLElement {
  return { dataset, closest: () => null } as unknown as HTMLElement;
}

/** The data attributes on the opening tag of some markup, as the element's dataset would hold them. */
function datasetOf(markup: string): Record<string, string> {
  const open = markup.match(/<button[^>]*>/)?.[0] ?? '';
  const out: Record<string, string> = {};
  for (const [, name, value] of open.matchAll(/data-([\w-]+)="([^"]*)"/g)) out[name.replace(/-(\w)/g, (_, c: string) => c.toUpperCase())] = value;
  return out;
}

const plain = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('The Pale Stone names its nature on the Measure disc for the whole Attempt (K214)', () => {
  const game = createRun(7);
  const source = { seed: game.seed, boardId: game.boardId, enabled: true, schedule: game.challenge.schedule, pale: 'gold' as const, combinedFrom: null };
  const fourth = prepareMeasure(source, 4, { severity: 'minor' });
  const overcome: OmenSocket = { round: 3, tier: 'lesser', omens: ['pale-stone'], kept: true, now: false };

  it('names the silenced nature on its socket once it is overcome, whatever Measure is in play', () => {
    expect(fourth.pale).toBeNull();
    const tip = plain(socketTip(overcome, 'gold'));
    expect(tip).toContain('Gold stones lose their ability');
    expect(tip).not.toContain('named when this Omen is revealed');
  });

  it('reads the nature from the Attempt, not from the Measure in play, when the disc is hovered', () => {
    const model = { challenge: { ...NO_CHALLENGE, measure: fourth, sockets: [overcome], pale: 'gold' } } as unknown as Model;
    const tip = plain(tipHtml(host({ tip: 'omen', round: '3' }), model));
    expect(tip).toContain('overcome');
    expect(tip).toContain('Gold stones lose their ability');
    // The Measure II record and the Workshop before Measure IV read it the same way.
    const record = { challenge: { ...NO_CHALLENGE, sockets: [{ ...overcome, kept: false }], pale: 'gold' } } as unknown as Model;
    expect(plain(tipHtml(host({ tip: 'omen', round: '3' }), record))).toContain('Gold stones lose their ability');
  });

  it('never names the nature before the Omen is revealed', () => {
    const hidden = plain(socketTip({ ...overcome, omens: null, kept: false }, 'gold'));
    expect(hidden).toContain('not yet revealed');
    expect(hidden).not.toMatch(/gold/i);
  });
});

describe('a stone set aside in the Workshop that The Living Board keeps opens on its point (K222)', () => {
  function kept(): GameState {
    // Measure I is kept with two standing mills; the red one, b0 b1 and the stone placed on 2, comes first.
    const state = { ...lay(run('the-living-board'), { 0: 'red', 1: 'red', 4: 'blue', 5: 'blue', 6: 'blue' }, ['red']), target: 10, targetExact: '10' };
    const done = placeStone(state, 0, 2).state;
    expect(done.phase).toBe('shop');
    return done;
  }

  it('is not shown in hand while the mill is chosen, and is again once none is', () => {
    const shop = kept();
    const chosen = { ...chooseLiving(shop, 0), reserved: ['b0'] };
    expect(chosen.living?.options[0].stoneIds).toContain('b0');
    expect(openingReserved(chosen)).toEqual([]);
    const begun = leaveShop(chosen);
    expect(begun.board[0]?.id).toBe('b0');
    expect(begun.hand.some((entry) => entry.id === 'b0')).toBe(false);
    // Keep no mill, and the stone opens in hand after all.
    const none = chooseLiving(chosen, null);
    expect(openingReserved(none).map((entry) => entry.id)).toEqual(['b0']);
    expect(leaveShop(none).hand.some((entry) => entry.id === 'b0')).toBe(true);
  });

  it('still shows a set-aside stone outside the kept mill in hand', () => {
    const shop = kept();
    const other = allStones(shop).find((entry) => !shop.living?.options[0].stoneIds.includes(entry.id) && !entry.spectral) as Stone;
    const chosen = { ...chooseLiving(shop, 0), reserved: [other.id] };
    expect(openingReserved(chosen).map((entry) => entry.id)).toEqual([other.id]);
    expect(leaveShop(chosen).hand.some((entry) => entry.id === other.id)).toBe(true);
  });
});

describe('a charged Moonstone back in the hand shows its charges (K223)', () => {
  function retorted(): { state: GameState; index: number; moon: Stone } {
    const moon = stone({ id: 'moon', intrinsic: 'moonstone', rarity: 'rare' });
    let state = lay(run('the-retort'), { 20: moon, 9: stone({ id: 'w', color: 'blue' }), 0: stone({ id: 'r0' }), 1: stone({ id: 'r1' }) });
    // Two slides that form no mill charge it twice.
    state = moveStone(state, 9, 10).state;
    state = moveStone(state, 10, 9).state;
    expect(moonCharges(state, 'moon')).toBe(2);
    const back = retortStone(state, 20);
    expect(back.ok).toBe(true);
    // The charges follow the stone into the hand, until the Measure ends.
    expect(moonCharges(back.state, 'moon')).toBe(2);
    const index = back.state.hand.findIndex((entry) => entry.id === 'moon');
    expect(index).toBeGreaterThanOrEqual(0);
    return { state: back.state, index, moon: back.state.hand[index] };
  }

  it('draws its crescents on its card and names them in its tip', () => {
    const { state, index, moon } = retorted();
    const model = { phase: state.phase, animating: false, moon: state.memory.moon ?? {}, challenge: NO_CHALLENGE } as unknown as Model;
    const card = handCard(model, moon, index);
    expect(card).toMatch(/class="card charged"/);
    expect(card.match(/<i class="moon-charge"[^>]*>(.*?)<\/i>/)?.[1]).toBe('<b></b><b></b>');
    const tip = plain(tipHtml(host(datasetOf(card)), model));
    expect(tip).toContain('2 charges: its next direct mill scores ×4');
  });

  it('shows nothing of the kind on an uncharged stone', () => {
    const { state, index, moon } = retorted();
    const model = { phase: state.phase, animating: false, moon: {}, challenge: NO_CHALLENGE } as unknown as Model;
    const card = handCard(model, moon, index);
    expect(card).not.toContain('moon-charge');
    expect(card).not.toContain('charged');
    expect(plain(tipHtml(host(datasetOf(card)), model))).not.toMatch(/\d charges?:/);
  });
});
